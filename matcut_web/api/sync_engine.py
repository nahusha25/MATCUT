import re
import frappe
from frappe import _
from frappe.utils import cint, escape_html, flt, strip_html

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
	frappe.flags.matcut_cache_clear_queued = False


def clear_sync_rules_cache():
	"""Invalidate both active sync rules cache and catalog cache in Redis."""
	frappe.cache().delete_value(SYNC_RULES_CACHE_KEY)
	frappe.cache().delete_value(CATALOG_CACHE_KEY)
	frappe.flags.matcut_sync_rules_clear_queued = False
	frappe.flags.matcut_cache_clear_queued = False


def schedule_catalog_cache_clear(*, clear_sync_rules: bool = False):
	"""Queue a deduplicated after_commit cache clear so stale reads never repopulate Redis."""
	if clear_sync_rules:
		if not frappe.flags.get("matcut_sync_rules_clear_queued"):
			frappe.flags.matcut_sync_rules_clear_queued = True
			frappe.flags.matcut_cache_clear_queued = True
			frappe.db.after_commit.add(clear_sync_rules_cache)
		return

	if not frappe.flags.get("matcut_cache_clear_queued"):
		frappe.flags.matcut_cache_clear_queued = True
		frappe.db.after_commit.add(clear_catalog_cache)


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
			{"item_group": item_doc.item_group, "is_published": 1},
			"name",
		)
		if matched:
			return matched
	return None


def validate_item_matcut_fields(doc, method=None):
	"""Validate MAT-CUT diameter fields on ERPNext Item."""
	min_d = flt(doc.get("matcut_min_dia"))
	max_d = flt(doc.get("matcut_max_dia"))
	if min_d < 0 or max_d < 0:
		frappe.throw(_("MAT-CUT diameter values cannot be negative."), frappe.ValidationError)
	if min_d > 0 and max_d > 0 and min_d > max_d:
		frappe.throw(
			_("MAT-CUT Min Dia ({0} mm) cannot exceed Max Dia ({1} mm).").format(min_d, max_d),
			frappe.ValidationError,
		)


def on_item_save(doc, method=None):
	"""Auto-upsert or unpublish Matcut Product when an ERPNext Item is saved."""
	if frappe.flags.get("in_matcut_sync"):
		return

	frappe.flags.in_matcut_sync = True
	try:
		existing_name = frappe.db.get_value("Matcut Product", {"item_code": doc.name}, "name")
		publish = cint(doc.get("matcut_publish")) and not cint(doc.get("disabled"))

		if publish:
			if existing_name:
				product = frappe.get_doc("Matcut Product", existing_name)
			else:
				product = frappe.new_doc("Matcut Product")
				product.slug = _unique_product_slug(doc.item_name or doc.name, doc.name)
				product.item_code = doc.name

			product.product_name = doc.item_name or doc.name
			product.category = _resolve_category(doc)
			product.min_diameter_mm = flt(doc.get("matcut_min_dia"))
			product.max_diameter_mm = flt(doc.get("matcut_max_dia"))
			product.datasheet_pdf = doc.get("matcut_datasheet") or ""
			product.primary_image = doc.get("image") or ""

			desc = doc.get("description") or ""
			product.full_description = desc
			if desc:
				if not product.short_summary or doc.has_value_changed("description"):
					product.short_summary = strip_html(desc).strip()[:240]
			else:
				product.short_summary = ""

			product.is_published = 1

			# Always sync child tables from Item (clearing if empty on Item)
			product.set("specs", [])
			for row in doc.get("matcut_specs") or []:
				product.append(
					"specs",
					{
						"parameter": row.parameter,
						"value": row.value,
						"unit": row.unit,
						"sort_order": row.sort_order or 0,
					},
				)

			product.set("industries", [])
			for row in doc.get("matcut_industries") or []:
				product.append("industries", {"industry": row.industry})

			product.save(ignore_permissions=True)
			schedule_catalog_cache_clear()

		elif existing_name:
			if cint(frappe.db.get_value("Matcut Product", existing_name, "is_published")) == 1:
				frappe.db.set_value("Matcut Product", existing_name, "is_published", 0)
				schedule_catalog_cache_clear()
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
		schedule_catalog_cache_clear()


def on_item_rename(doc, method=None, old_name=None, new_name=None, merge=False):
	"""Invalidate catalog cache when a linked Item is renamed."""
	if frappe.db.exists("Matcut Product", {"item_code": doc.name}):
		schedule_catalog_cache_clear()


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
			schedule_catalog_cache_clear()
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
			schedule_catalog_cache_clear()
	finally:
		frappe.flags.in_matcut_sync = False


def on_item_group_trash(doc, method=None):
	"""Unlink and unpublish Matcut Product Category when its Item Group is trashed."""
	cat_name = frappe.db.get_value("Matcut Product Category", {"item_group": doc.name}, "name")
	if cat_name:
		frappe.db.set_value(
			"Matcut Product Category",
			cat_name,
			{"item_group": None, "is_published": 0},
		)
		schedule_catalog_cache_clear()


def on_item_group_rename(doc, method=None, old_name=None, new_name=None, merge=False):
	schedule_catalog_cache_clear()


def on_category_rename(doc, method=None, old_name=None, new_name=None, merge=False):
	schedule_catalog_cache_clear()


def on_any_doc_change(doc, method=None, *args, **kwargs):
	"""Wildcard hook: invalidate catalog cache after commit for catalog & sync-rule DocTypes."""
	dt = doc.doctype
	if dt == "Matcut Catalog Sync Rule":
		schedule_catalog_cache_clear(clear_sync_rules=True)
		return

	if dt in MATCUT_CATALOG_DOCTYPES or dt in get_active_sync_doctypes():
		schedule_catalog_cache_clear()


@frappe.whitelist()
def reconcile_catalog(dry_run: int = 1) -> dict:
	"""Detect and optionally repair drifted, stale, or orphaned Item <-> Matcut Product links."""
	is_dry = bool(cint(dry_run))
	issues = []
	repaired = 0

	products = frappe.get_all(
		"Matcut Product",
		fields=["name", "item_code", "product_name", "category", "is_published", "primary_image"],
	)
	for p in products:
		if not p.item_code:
			continue
		if not frappe.db.exists("Item", p.item_code):
			issues.append({"type": "orphaned_item", "product": p.name, "item_code": p.item_code})
			if not is_dry:
				frappe.db.set_value("Matcut Product", p.name, {"item_code": None, "is_published": 0})
				repaired += 1
			continue

		item = frappe.get_doc("Item", p.item_code)
		should_pub = cint(item.get("matcut_publish")) and not cint(item.get("disabled"))
		drift = []
		if cint(p.is_published) != cint(should_pub):
			drift.append("is_published")
		if should_pub:
			if (p.product_name or "") != (item.item_name or item.name):
				drift.append("product_name")
			if (p.primary_image or "") != (item.get("image") or ""):
				drift.append("primary_image")
			expected_cat = _resolve_category(item)
			if (p.category or None) != expected_cat:
				drift.append("category")

		if drift:
			issues.append({"type": "drift", "product": p.name, "item_code": p.item_code, "fields": drift})
			if not is_dry:
				on_item_save(item)
				repaired += 1

	# Check published Items missing a Matcut Product
	pub_items = frappe.get_all(
		"Item",
		filters={"matcut_publish": 1, "disabled": 0},
		pluck="name",
	)
	linked_codes = {p.item_code for p in products if p.item_code}
	for ic in pub_items:
		if ic not in linked_codes:
			issues.append({"type": "missing_product", "item_code": ic})
			if not is_dry:
				on_item_save(frappe.get_doc("Item", ic))
				repaired += 1

	if not is_dry and repaired:
		schedule_catalog_cache_clear()

	return {
		"dry_run": is_dry,
		"checked_products": len(products),
		"issues": issues,
		"repaired": repaired,
	}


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
