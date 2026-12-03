import re
import frappe
from frappe.utils import cint, escape_html, strip_html

CATALOG_CACHE_KEY = "matcut_catalog_v1"
SYNC_RULES_CACHE_KEY = "matcut_sync_rule_doctypes_v1"

MATCUT_CATALOG_DOCTYPES = {
	"Matcut Website Settings",
	"Matcut Hero Banner",
	"Matcut Company Highlight",
	"Matcut Product Category",
	"Matcut Product",
	"Matcut Department",
	"Matcut Machine",
	"Matcut Service",
	"Matcut Industry",
	"Matcut Client",
	"Matcut Catalog Sync Rule",
}


def slugify(text: str) -> str:
	"""Return a clean URL-safe lowercase slug."""
	return re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-") or "item"


def clear_catalog_cache():
	"""Invalidate the cached catalog payload in Redis."""
	frappe.cache().delete_value(CATALOG_CACHE_KEY)


def get_active_sync_doctypes() -> set[str]:
	"""Return cached set of enabled Matcut Catalog Sync Rule source_doctypes."""
	cached = frappe.cache().get_value(SYNC_RULES_CACHE_KEY)
	if cached is not None:
		return set(cached)

	if not frappe.db.table_exists("Matcut Catalog Sync Rule"):
		return set()

	rows = frappe.get_all(
		"Matcut Catalog Sync Rule",
		filters={"enabled": 1},
		pluck="source_doctype",
	)
	doctypes = list({r for r in rows if r})
	frappe.cache().set_value(SYNC_RULES_CACHE_KEY, doctypes, expires_in_sec=300)
	return set(doctypes)


def _unique_product_slug(base_text: str, item_code: str) -> str:
	base = slugify(base_text)
	if not frappe.db.exists("Matcut Product", base):
		return base
	candidate = slugify(f"{base}-{item_code}")
	if not frappe.db.exists("Matcut Product", candidate):
		return candidate
	idx = 2
	while frappe.db.exists("Matcut Product", f"{candidate}-{idx}"):
		idx += 1
	return f"{candidate}-{idx}"


def _resolve_category(item_doc) -> str | None:
	cat = item_doc.get("matcut_category")
	if cat and frappe.db.exists("Matcut Product Category", cat):
		return cat
	if item_doc.get("item_group"):
		matched = frappe.db.get_value(
			"Matcut Product Category",
			{"item_group": item_doc.item_group},
			"name",
		)
		if matched:
			return matched
	return None


def on_item_save(doc, method=None):
	"""Auto-upsert or unpublish Matcut Product when an ERPNext Item is saved."""
	if frappe.flags.get("in_matcut_sync"):
		return

	frappe.flags.in_matcut_sync = True
	try:
		existing_name = frappe.db.get_value("Matcut Product", {"item_code": doc.name}, "name")
		publish = cint(doc.get("matcut_publish"))

		if publish:
			if existing_name:
				product = frappe.get_doc("Matcut Product", existing_name)
			else:
				product = frappe.new_doc("Matcut Product")
				product.slug = _unique_product_slug(doc.item_name or doc.name, doc.name)
				product.item_code = doc.name

			product.product_name = doc.item_name or doc.name
			category = _resolve_category(doc)
			if category:
				product.category = category

			if doc.get("matcut_min_dia") is not None:
				product.min_diameter_mm = doc.get("matcut_min_dia") or 0
			if doc.get("matcut_max_dia") is not None:
				product.max_diameter_mm = doc.get("matcut_max_dia") or 0
			if doc.get("matcut_datasheet"):
				product.datasheet_pdf = doc.get("matcut_datasheet")
			if doc.get("image") and not product.primary_image:
				product.primary_image = doc.image

			desc = doc.get("description") or ""
			if desc:
				if not product.short_summary:
					product.short_summary = strip_html(desc).strip()[:240]
				if not product.full_description:
					product.full_description = desc

			product.is_published = 1

			# Sync technical specifications child table if provided on Item
			item_specs = doc.get("matcut_specs")
			if item_specs:
				product.set("specs", [])
				for row in item_specs:
					product.append(
						"specs",
						{
							"parameter": row.parameter,
							"value": row.value,
							"unit": row.unit,
							"sort_order": row.sort_order or 0,
						},
					)

			# Sync target industries child table if provided on Item
			item_industries = doc.get("matcut_industries")
			if item_industries:
				product.set("industries", [])
				for row in item_industries:
					product.append("industries", {"industry": row.industry})

			product.save(ignore_permissions=True)
			clear_catalog_cache()

		elif existing_name:
			if cint(frappe.db.get_value("Matcut Product", existing_name, "is_published")) == 1:
				frappe.db.set_value("Matcut Product", existing_name, "is_published", 0)
				clear_catalog_cache()
	finally:
		frappe.flags.in_matcut_sync = False


def on_item_trash(doc, method=None):
	"""Unpublish and unlink Matcut Product when its ERPNext Item is trashed."""
	existing_name = frappe.db.get_value("Matcut Product", {"item_code": doc.name}, "name")
	if existing_name:
		frappe.db.set_value(
			"Matcut Product",
			existing_name,
			{"is_published": 0, "item_code": None},
		)
		clear_catalog_cache()


def on_item_group_update(doc, method=None):
	"""Sync linked Matcut Product Category when an ERPNext Item Group is updated."""
	if frappe.flags.get("in_matcut_sync"):
		return

	frappe.flags.in_matcut_sync = True
	try:
		cat_name = frappe.db.get_value("Matcut Product Category", {"item_group": doc.name}, "name")
		publish_cat = cint(doc.get("matcut_publish_category"))
		order_val = cint(doc.get("matcut_category_order"))

		if cat_name:
			cat = frappe.get_doc("Matcut Product Category", cat_name)
			if doc.get("matcut_publish_category") is not None:
				cat.is_published = publish_cat
			if doc.get("matcut_category_order") is not None:
				cat.display_order = order_val
			cat.save(ignore_permissions=True)
			clear_catalog_cache()
		elif publish_cat:
			cat = frappe.new_doc("Matcut Product Category")
			cat.category_name = doc.item_group_name or doc.name
			cat.slug = slugify(cat.category_name)
			if frappe.db.exists("Matcut Product Category", cat.slug):
				cat.slug = slugify(f"{cat.slug}-{doc.name}")
			cat.item_group = doc.name
			cat.display_order = order_val
			cat.is_published = 1
			cat.save(ignore_permissions=True)
			clear_catalog_cache()
	finally:
		frappe.flags.in_matcut_sync = False


def on_any_doc_change(doc, method=None):
	"""Wildcard hook: invalidate catalog cache when any registered sync rule DocType or website DocType changes."""
	dt = doc.doctype
	if dt == "Matcut Catalog Sync Rule":
		frappe.cache().delete_value(SYNC_RULES_CACHE_KEY)
		clear_catalog_cache()
		return

	if dt in MATCUT_CATALOG_DOCTYPES:
		clear_catalog_cache()
		return

	if dt in get_active_sync_doctypes():
		clear_catalog_cache()


def on_quote_request_insert(doc, method=None):
	"""Auto-create an ERPNext Lead from a Matcut Quote Request unless deferred."""
	if frappe.flags.get("defer_lead_creation"):
		return
	create_lead_for_quote_request(doc)


def create_lead_for_quote_request(doc):
	"""Create an ERPNext Lead linked to a Matcut Quote Request with escaped HTML notes."""
	if doc.lead:
		return

	lead = frappe.new_doc("Lead")
	lead.first_name = doc.contact_name
	lead.lead_name = doc.contact_name
	if doc.company_name:
		lead.company_name = doc.company_name
	if doc.email:
		lead.email_id = doc.email
	if doc.phone:
		lead.mobile_no = doc.phone
		lead.phone = doc.phone
	if doc.city_state:
		lead.city = doc.city_state
	lead.status = "Lead"

	# Build structured inquiry summary with all guest text HTML-escaped
	lines = [
		f"<b>MAT-CUT Website Inquiry ({escape_html(doc.request_type or '')})</b>",
		f"<b>Quote Request:</b> {escape_html(doc.name or '')}",
	]
	if doc.city_state:
		lines.append(f"<b>Location:</b> {escape_html(doc.city_state)}")
	if doc.message:
		lines.append(f"<b>Message:</b> {escape_html(doc.message)}")
	if doc.drawing_attachment:
		lines.append(f"<b>Drawing Attachment:</b> {escape_html(doc.drawing_attachment)}")

	if doc.items:
		lines.append("<b>Requested Items:</b>")
		for item in doc.items:
			title = escape_html(item.product_title or item.product or item.item_code or "Item")
			qty = cint(item.quantity or 1)
			note_txt = f" — {escape_html(item.notes)}" if item.notes else ""
			lines.append(f"• {title} (Qty: {qty}){note_txt}")

	note_html = "<br>".join(lines)
	lead.append("notes", {"note": note_html})
	lead.insert(ignore_permissions=True)

	doc.db_set("lead", lead.name, update_modified=False)
	doc.db_set("status", "Lead Created", update_modified=False)
	doc.lead = lead.name
	doc.status = "Lead Created"
