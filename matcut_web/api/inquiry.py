import json
import os
import frappe
from frappe.utils import cint
from frappe.utils.file_manager import save_file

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
ALLOWED_REQUEST_TYPES = {
	"Product RFQ",
	"Wishlist Batch RFQ",
	"Contact an Engineer",
	"Service Inquiry",
}


def _check_rate_limit():
	ip = getattr(frappe.local, "request_ip", None) or "unknown"
	key = f"matcut_rfq_rl:{ip}"
	cache = frappe.cache()
	count = cint(cache.get_value(key) or 0)
	if count >= 15:
		frappe.throw(
			"Too many quote requests submitted recently. Please wait a few minutes and try again.",
			frappe.RateLimitExceededError,
		)
	cache.set_value(key, count + 1, expires_in_sec=600)


@frappe.whitelist(allow_guest=True)
def submit_quote_request(
	contact_name: str,
	request_type: str = "Product RFQ",
	company_name: str = "",
	email: str = "",
	phone: str = "",
	city_state: str = "",
	message: str = "",
	items: str | list | None = None,
):
	"""Create a Matcut Quote Request (auto-creating an ERPNext Lead) with optional CAD/drawing upload."""
	_check_rate_limit()

	contact_name = (contact_name or "").strip()
	if not contact_name:
		frappe.throw("Contact name is required.", frappe.ValidationError)

	if request_type not in ALLOWED_REQUEST_TYPES:
		frappe.throw("Invalid request type.", frappe.ValidationError)

	if not (email or phone):
		frappe.throw("Please provide at least an email address or phone number.", frappe.ValidationError)

	parsed_items = []
	if items:
		if isinstance(items, str):
			try:
				parsed_items = json.loads(items)
			except Exception:
				parsed_items = []
		elif isinstance(items, list):
			parsed_items = items

	# Validate optional uploaded drawing file before inserting doc
	uploaded_file = None
	if getattr(frappe, "request", None) and frappe.request.files:
		uploaded_file = frappe.request.files.get("drawing") or frappe.request.files.get("file")

	file_bytes = None
	file_name = None
	if uploaded_file and uploaded_file.filename:
		file_name = os.path.basename(uploaded_file.filename)
		_, ext = os.path.splitext(file_name.lower())
		if ext not in ALLOWED_EXTENSIONS:
			frappe.throw(
				f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
				frappe.ValidationError,
			)
		file_bytes = uploaded_file.read()
		if len(file_bytes) > MAX_UPLOAD_BYTES:
			frappe.throw("Drawing file exceeds the 10 MB size limit.", frappe.ValidationError)

	doc = frappe.new_doc("Matcut Quote Request")
	doc.request_type = request_type
	doc.contact_name = contact_name
	doc.company_name = (company_name or "").strip()
	doc.email = (email or "").strip()
	doc.phone = (phone or "").strip()
	doc.city_state = (city_state or "").strip()
	doc.message = (message or "").strip()
	doc.status = "New"

	for row in parsed_items:
		if not isinstance(row, dict):
			continue
		doc.append(
			"items",
			{
				"product": row.get("product") if frappe.db.exists("Matcut Product", row.get("product")) else None,
				"item_code": (row.get("item_code") or "")[:140],
				"product_title": (row.get("product_title") or row.get("product") or "Custom Tool")[:140],
				"quantity": max(1, cint(row.get("quantity") or 1)),
				"notes": (row.get("notes") or "")[:500],
			},
		)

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
		doc.db_set("drawing_attachment", saved.file_url, update_modified=False)

	frappe.db.commit()
	return {
		"ok": True,
		"request_id": doc.name,
		"status": frappe.db.get_value("Matcut Quote Request", doc.name, "status"),
	}
