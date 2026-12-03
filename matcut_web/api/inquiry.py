import json
import os
import re
import frappe
from frappe.utils import cint, validate_email_address
from frappe.utils.file_manager import save_file
from matcut_web.api.sync_engine import create_lead_for_quote_request
from matcut_web.matcut_web.doctype.matcut_catalog_sync_rule.matcut_catalog_sync_rule import (
	validate_sync_rule_safety,
)

ALLOWED_EXTENSIONS = {
	".pdf",
	".step",
	".stp",
	".iges",
	".igs",
	".dxf",
	".dwg",
	".png",
	".jpg",
	".jpeg",
}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_RFQ_ITEMS = 25
RATE_LIMIT_MAX = 15
RATE_LIMIT_WINDOW_SEC = 600
IDEMPOTENCY_TTL_SEC = 86400

ALLOWED_REQUEST_TYPES = {
	"Product RFQ",
	"Wishlist Batch RFQ",
	"Contact an Engineer",
	"Service Inquiry",
}

PHONE_PATTERN = re.compile(r"^[0-9+\-\s().]{7,30}$")
IDEMPOTENCY_KEY_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,64}$")

FORBIDDEN_MAGIC_PREFIXES = (
	b"MZ",
	b"\x7fELF",
	b"#!",
)

FORBIDDEN_TEXT_MARKERS = (
	b"<script",
	b"<!doctype html",
	b"<html",
	b"<?php",
	b"<svg",
)


def _check_rate_limit():
	ip = getattr(frappe.local, "request_ip", None) or "unknown"
	rkey = frappe.cache.make_key(f"matcut_rfq_rl:{ip}")
	count = cint(frappe.cache.incr(rkey))
	if count == 1 or frappe.cache.ttl(rkey) == -1:
		frappe.cache.expire(rkey, RATE_LIMIT_WINDOW_SEC)
	if count > RATE_LIMIT_MAX:
		frappe.throw(
			"Too many quote requests submitted recently. Please wait a few minutes and try again.",
			frappe.RateLimitExceededError,
		)


def _validate_uploaded_file(file_name: str, file_bytes: bytes) -> None:
	_, ext = os.path.splitext(file_name.lower())
	if ext not in ALLOWED_EXTENSIONS:
		frappe.throw(
			f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
			frappe.ValidationError,
		)

	if not file_bytes:
		frappe.throw("Uploaded drawing file is empty.", frappe.ValidationError)

	if len(file_bytes) > MAX_UPLOAD_BYTES:
		frappe.throw("Drawing file exceeds the 10 MB size limit.", frappe.ValidationError)

	head_2048 = file_bytes[:2048]
	head_lower = head_2048.lstrip().lower()

	for prefix in FORBIDDEN_MAGIC_PREFIXES:
		if file_bytes.startswith(prefix):
			frappe.throw("Executable or script files are not allowed.", frappe.ValidationError)

	for marker in FORBIDDEN_TEXT_MARKERS:
		if marker in head_lower:
			frappe.throw("HTML, SVG, or script content is not allowed in drawing uploads.", frappe.ValidationError)

	if ext == ".pdf":
		if b"%PDF-" not in file_bytes[:1024]:
			frappe.throw("Invalid PDF file signature.", frappe.ValidationError)
	elif ext == ".png":
		if not file_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
			frappe.throw("Invalid PNG file signature.", frappe.ValidationError)
	elif ext in {".jpg", ".jpeg"}:
		if not file_bytes.startswith(b"\xff\xd8\xff"):
			frappe.throw("Invalid JPEG file signature.", frappe.ValidationError)
	elif ext == ".dwg":
		if not file_bytes.startswith(b"AC10"):
			frappe.throw("Invalid DWG file signature.", frappe.ValidationError)
	elif ext in {".step", ".stp"}:
		if b"ISO-10303-21" not in file_bytes[:1024]:
			frappe.throw("Invalid STEP file signature.", frappe.ValidationError)
	elif ext in {".iges", ".igs"}:
		if b"\x00" in file_bytes[:4096]:
			frappe.throw("Invalid IGES file content.", frappe.ValidationError)
	elif ext == ".dxf":
		if b"\x00" in file_bytes[:4096] or (
			b"SECTION" not in file_bytes[:4096].upper() and b"EOF" not in file_bytes[-1024:].upper()
		):
			frappe.throw("Invalid DXF file content.", frappe.ValidationError)


def _is_product_category_published(category: str | None) -> bool:
	if not category:
		return True
	return frappe.db.get_value("Matcut Product Category", category, "is_published") == 1


def _resolve_published_catalog_item(row: dict) -> dict | None:
	"""Validate an RFQ item against live published Matcut Product or active Sync Rule records."""
	source_doctype = str(row.get("source_doctype") or "").strip()
	source_name = str(row.get("source_name") or "").strip()
	prod_id = source_name or str(row.get("product") or "").strip()
	item_code = str(row.get("item_code") or "").strip()
	title = str(row.get("product_title") or "").strip()

	# 1. Check live published Matcut Product (when source_doctype is Matcut Product or unspecified)
	if not source_doctype or source_doctype == "Matcut Product":
		match = None
		if prod_id:
			match = frappe.db.get_value(
				"Matcut Product",
				{"name": prod_id, "is_published": 1},
				["name", "product_name", "item_code", "category"],
				as_dict=True,
			) or frappe.db.get_value(
				"Matcut Product",
				{"slug": prod_id, "is_published": 1},
				["name", "product_name", "item_code", "category"],
				as_dict=True,
			)
		elif item_code:
			match = frappe.db.get_value(
				"Matcut Product",
				{"item_code": item_code, "is_published": 1},
				["name", "product_name", "item_code", "category"],
				as_dict=True,
			)
		elif title:
			match = frappe.db.get_value(
				"Matcut Product",
				{"product_name": title, "is_published": 1},
				["name", "product_name", "item_code", "category"],
				as_dict=True,
			)
		if match:
			if not _is_product_category_published(match.get("category")):
				return None
			return {
				"product": match.name,
				"source_doctype": "Matcut Product",
				"source_name": match.name,
				"item_code": match.item_code or item_code,
				"product_title": match.product_name,
			}

	# 2. Check active, validated Matcut Catalog Sync Rules
	rules = frappe.get_all(
		"Matcut Catalog Sync Rule",
		filters={"enabled": 1},
		fields=["source_doctype", "published_field", "title_field", "slug_field"],
	)
	for rule in rules:
		dt = rule.get("source_doctype")
		if source_doctype and source_doctype != "Matcut Product" and dt != source_doctype:
			continue
		pub_field = (rule.get("published_field") or "").strip()
		if not validate_sync_rule_safety(
			dt,
			pub_field,
			[f for f in (rule.get("title_field"), rule.get("slug_field")) if f],
			raise_error=False,
		):
			continue

		title_field = rule.get("title_field")
		slug_field = rule.get("slug_field")

		candidates = []
		if prod_id:
			candidates.append({"name": prod_id, pub_field: 1})
			if slug_field:
				candidates.append({slug_field: prod_id, pub_field: 1})
		elif title and title_field:
			candidates.append({title_field: title, pub_field: 1})

		for filt in candidates:
			fields = ["name"] + ([title_field] if title_field else [])
			found = frappe.db.get_value(dt, filt, fields, as_dict=True)
			if found:
				return {
					"product": None,
					"source_doctype": dt,
					"source_name": found.name,
					"item_code": item_code or found.name,
					"product_title": (found.get(title_field) if title_field else None) or found.name,
				}

	return None


@frappe.whitelist(allow_guest=True, methods=["POST"])
def submit_quote_request(
	contact_name: str,
	request_type: str = "Product RFQ",
	company_name: str = "",
	email: str = "",
	phone: str = "",
	city_state: str = "",
	message: str = "",
	items: str | list | None = None,
	idempotency_key: str = "",
	website: str = "",
):
	"""Create a Matcut Quote Request (auto-creating an ERPNext Lead) with optional CAD/drawing upload."""
	_check_rate_limit()

	if (website or "").strip():
		frappe.throw("Invalid submission.", frappe.ValidationError)

	contact_name = (contact_name or "").strip()
	if not contact_name or len(contact_name) > 140:
		frappe.throw("Contact name is required (max 140 characters).", frappe.ValidationError)

	if request_type not in ALLOWED_REQUEST_TYPES:
		frappe.throw("Invalid request type.", frappe.ValidationError)

	email = (email or "").strip()
	phone = (phone or "").strip()
	if not (email or phone):
		frappe.throw("Please provide at least an email address or phone number.", frappe.ValidationError)

	if email:
		if len(email) > 140 or not validate_email_address(email, throw=False):
			frappe.throw("Please provide a valid email address.", frappe.ValidationError)

	if phone and not PHONE_PATTERN.match(phone):
		frappe.throw("Please provide a valid phone number.", frappe.ValidationError)

	company_name = (company_name or "").strip()
	city_state = (city_state or "").strip()
	message = (message or "").strip()
	if len(company_name) > 140 or len(city_state) > 140:
		frappe.throw("Company name and city/state must be 140 characters or fewer.", frappe.ValidationError)
	if len(message) > 2000:
		frappe.throw("Message must be 2000 characters or fewer.", frappe.ValidationError)

	idem_key = (idempotency_key or "").strip()
	if idem_key:
		if not IDEMPOTENCY_KEY_PATTERN.match(idem_key):
			frappe.throw("Invalid idempotency key format.", frappe.ValidationError)
		idem_cache_key = frappe.cache.make_key(f"matcut_rfq_idem:{idem_key}")
		cached = frappe.cache.get_value(idem_cache_key)
		if cached and isinstance(cached, dict) and cached.get("request_id"):
			return {**cached, "deduplicated": True}
		existing = frappe.db.get_value(
			"Matcut Quote Request",
			{"idempotency_key": idem_key},
			["name", "status"],
			as_dict=True,
		)
		if existing:
			resp = {"ok": True, "request_id": existing.name, "status": existing.status}
			frappe.cache.set_value(idem_cache_key, resp, expires_in_sec=IDEMPOTENCY_TTL_SEC)
			return {**resp, "deduplicated": True}

	parsed_items = []
	if items:
		if isinstance(items, str):
			try:
				parsed_items = json.loads(items)
			except Exception:
				frappe.throw("Invalid items payload.", frappe.ValidationError)
		elif isinstance(items, list):
			parsed_items = items
		else:
			frappe.throw("Invalid items payload.", frappe.ValidationError)

		if not isinstance(parsed_items, list):
			frappe.throw("Items must be a list.", frappe.ValidationError)

	if len(parsed_items) > MAX_RFQ_ITEMS:
		frappe.throw(f"Maximum {MAX_RFQ_ITEMS} items allowed per quote request.", frappe.ValidationError)

	validated_items = []
	for row in parsed_items:
		if not isinstance(row, dict):
			frappe.throw("Malformed item entry in quote request.", frappe.ValidationError)
		raw_qty = row.get("quantity", 1)
		if isinstance(raw_qty, bool) or isinstance(raw_qty, float):
			frappe.throw("Item quantity must be a positive integer.", frappe.ValidationError)
		try:
			qty = int(raw_qty)
		except (TypeError, ValueError):
			frappe.throw("Item quantity must be a positive integer.", frappe.ValidationError)
		if qty < 1 or qty > 1000000:
			frappe.throw("Item quantity must be between 1 and 1,000,000.", frappe.ValidationError)

		resolved = _resolve_published_catalog_item(row)
		if not resolved:
			frappe.throw(
				"One or more selected products are not available in the published catalog.",
				frappe.ValidationError,
			)

		validated_items.append({
			"product": resolved["product"],
			"source_doctype": resolved["source_doctype"],
			"source_name": resolved["source_name"],
			"item_code": (resolved["item_code"] or "")[:140],
			"product_title": (resolved["product_title"] or "Custom Tool")[:140],
			"quantity": qty,
			"notes": str(row.get("notes") or "")[:500],
		})

	# Validate optional uploaded drawing file before touching DB
	uploaded_file = None
	if getattr(frappe, "request", None) and frappe.request.files:
		uploaded_file = frappe.request.files.get("drawing") or frappe.request.files.get("file")

	file_bytes = None
	file_name = None
	if uploaded_file and uploaded_file.filename:
		file_name = os.path.basename(uploaded_file.filename)
		file_bytes = uploaded_file.read()
		_validate_uploaded_file(file_name, file_bytes)

	doc = frappe.new_doc("Matcut Quote Request")
	doc.request_type = request_type
	doc.contact_name = contact_name
	doc.company_name = company_name
	doc.email = email
	doc.phone = phone
	doc.city_state = city_state
	doc.message = message
	doc.idempotency_key = idem_key or None
	doc.status = "New"

	for item in validated_items:
		doc.append("items", item)

	frappe.db.savepoint("matcut_rfq_submit")
	saved_file_path = None
	try:
		frappe.flags.defer_lead_creation = True
		doc.insert(ignore_permissions=True)

		if file_bytes and file_name:
			saved = save_file(
				file_name,
				file_bytes,
				"Matcut Quote Request",
				doc.name,
				is_private=1,
				df="drawing_attachment",
			)
			saved_file_path = saved.get_full_path()
			doc.db_set("drawing_attachment", saved.file_url, update_modified=False)
			doc.drawing_attachment = saved.file_url

		create_lead_for_quote_request(doc)
	except Exception:
		frappe.db.rollback(save_point="matcut_rfq_submit")
		if saved_file_path and os.path.exists(saved_file_path):
			try:
				os.remove(saved_file_path)
			except OSError:
				pass
		raise
	finally:
		frappe.flags.defer_lead_creation = False

	frappe.db.commit()
	resp = {
		"ok": True,
		"request_id": doc.name,
		"status": frappe.db.get_value("Matcut Quote Request", doc.name, "status"),
	}
	if idem_key:
		idem_cache_key = frappe.cache.make_key(f"matcut_rfq_idem:{idem_key}")
		frappe.cache.set_value(idem_cache_key, resp, expires_in_sec=IDEMPOTENCY_TTL_SEC)
	return resp
