import frappe
from frappe.utils import cint, flt, strip_html
from matcut_web.api.sync_engine import CATALOG_CACHE_KEY, slugify
from matcut_web.matcut_web.doctype.matcut_catalog_sync_rule.matcut_catalog_sync_rule import (
	is_field_allowed_for_sync,
	validate_sync_rule_safety,
)

PUBLIC_PRODUCT_FIELDS = [
	"name",
	"product_name",
	"slug",
	"item_code",
	"category",
	"tool_material",
	"short_summary",
	"primary_image",
	"datasheet_pdf",
	"min_diameter_mm",
	"max_diameter_mm",
	"moq",
	"lead_time",
	"is_featured",
]


def _build_catalog_cache() -> list[dict]:
	"""Build unified normalized catalog from Matcut Product + any enabled Matcut Catalog Sync Rule DocTypes."""
	items: list[dict] = []

	# Only published categories are exposed on the public website
	cat_map = {
		c["name"]: c["category_name"]
		for c in frappe.get_all(
			"Matcut Product Category",
			filters={"is_published": 1},
			fields=["name", "category_name"],
		)
	}

	products = frappe.get_all(
		"Matcut Product",
		filters={"is_published": 1},
		fields=PUBLIC_PRODUCT_FIELDS,
		order_by="is_featured desc, product_name asc",
	)

	product_names = [p["name"] for p in products]
	specs_by_parent: dict[str, list[dict]] = {}
	inds_by_parent: dict[str, list[str]] = {}
	gallery_by_parent: dict[str, list[dict]] = {}

	if product_names:
		for row in frappe.get_all(
			"Matcut Product Spec",
			filters={"parent": ["in", product_names], "parenttype": "Matcut Product"},
			fields=["parent", "parameter", "value", "unit", "sort_order"],
			order_by="sort_order asc, idx asc",
		):
			specs_by_parent.setdefault(row["parent"], []).append({
				"parameter": row["parameter"],
				"value": row["value"],
				"unit": row["unit"] or "",
				"sort_order": row["sort_order"] or 0,
			})

		for row in frappe.get_all(
			"Matcut Product Industry",
			filters={"parent": ["in", product_names], "parenttype": "Matcut Product"},
			fields=["parent", "industry"],
		):
			inds_by_parent.setdefault(row["parent"], []).append(row["industry"])

		for row in frappe.get_all(
			"Matcut Product Image",
			filters={"parent": ["in", product_names], "parenttype": "Matcut Product"},
			fields=["parent", "image", "caption"],
			order_by="idx asc",
		):
			gallery_by_parent.setdefault(row["parent"], []).append({
				"image": row["image"],
				"caption": row["caption"] or "",
			})

	seen_slugs: set[str] = set()
	for p in products:
		if p.get("category") and p["category"] not in cat_map:
			continue
		pname = p["name"]
		if p.get("slug"):
			seen_slugs.add(p["slug"])
		items.append({
			"source_doctype": "Matcut Product",
			"name": pname,
			"product_name": p["product_name"],
			"slug": p["slug"],
			"item_code": p["item_code"] or "",
			"category": p["category"] or "",
			"category_name": cat_map.get(p["category"], p["category"] or ""),
			"tool_material": p["tool_material"] or "",
			"short_summary": p["short_summary"] or "",
			"primary_image": p["primary_image"] or "",
			"datasheet_pdf": p["datasheet_pdf"] or "",
			"min_diameter_mm": flt(p["min_diameter_mm"]),
			"max_diameter_mm": flt(p["max_diameter_mm"]),
			"moq": p["moq"] or "",
			"lead_time": p["lead_time"] or "",
			"is_featured": cint(p["is_featured"]),
			"specs": specs_by_parent.get(pname, []),
			"industries": inds_by_parent.get(pname, []),
			"gallery": gallery_by_parent.get(pname, []),
		})

	# Zero-code future DocType support via Matcut Catalog Sync Rule
	rules = frappe.get_all(
		"Matcut Catalog Sync Rule",
		filters={"enabled": 1},
		fields=[
			"name",
			"source_doctype",
			"published_field",
			"category_field_or_label",
			"title_field",
			"slug_field",
			"summary_field",
			"image_field",
			"datasheet_field",
			"tool_material_field",
			"min_dia_field",
			"max_dia_field",
			"specs_child_table",
			"specs_param_col",
			"specs_value_col",
			"specs_unit_col",
			"industries_child_table",
			"industries_col",
			"gallery_child_table",
			"gallery_image_col",
			"gallery_caption_col",
		],
	)

	for rule in rules:
		try:
			dt = rule["source_doctype"]
			pub_field = (rule.get("published_field") or "").strip()
			mapped_candidates = []
			for fkey in (
				"title_field",
				"slug_field",
				"summary_field",
				"image_field",
				"datasheet_field",
				"tool_material_field",
				"min_dia_field",
				"max_dia_field",
			):
				fname = rule.get(fkey)
				if fname:
					mapped_candidates.append(fname)

			child_mappings = []
			if rule.get("specs_child_table"):
				child_mappings.append((
					rule["specs_child_table"],
					[c for c in (rule.get("specs_param_col"), rule.get("specs_value_col"), rule.get("specs_unit_col")) if c],
				))
			if rule.get("industries_child_table"):
				child_mappings.append((
					rule["industries_child_table"],
					[c for c in (rule.get("industries_col"),) if c],
				))
			if rule.get("gallery_child_table"):
				child_mappings.append((
					rule["gallery_child_table"],
					[c for c in (rule.get("gallery_image_col"), rule.get("gallery_caption_col")) if c],
				))

			if not validate_sync_rule_safety(
				dt,
				pub_field,
				mapped_candidates,
				child_mappings=child_mappings,
				raise_error=False,
			):
				continue

			meta = frappe.get_meta(dt)
			filters = {pub_field: 1}

			# Only query explicitly mapped & allowlisted fields (never private/rate fields)
			mapped_fields = ["name"]
			for fkey in (
				"title_field",
				"slug_field",
				"summary_field",
				"image_field",
				"datasheet_field",
				"tool_material_field",
				"min_dia_field",
				"max_dia_field",
				"category_field_or_label",
			):
				fname = rule.get(fkey)
				if fname and meta.has_field(fname) and is_field_allowed_for_sync(fname) and fname not in mapped_fields:
					mapped_fields.append(fname)

			rows = frappe.get_all(dt, filters=filters, fields=mapped_fields)
			for row in rows:
				title = row.get(rule["title_field"]) if rule.get("title_field") else row["name"]
				base_slug = row.get(rule["slug_field"]) if rule.get("slug_field") else slugify(f"{dt}-{row['name']}")
				base_slug = slugify(str(base_slug or f"{dt}-{row['name']}"))
				slug_val = base_slug
				idx = 2
				while slug_val in seen_slugs:
					slug_val = f"{base_slug}-{idx}"
					idx += 1
				seen_slugs.add(slug_val)

				cat_field = rule.get("category_field_or_label")
				cat_val = (
					row.get(cat_field)
					if cat_field and meta.has_field(cat_field) and is_field_allowed_for_sync(cat_field)
					else (cat_field or dt)
				)

				specs_list = []
				child_field = rule.get("specs_child_table")
				if child_field and meta.has_field(child_field):
					child_dt = meta.get_field(child_field).options
					if child_dt and frappe.db.exists("DocType", child_dt):
						child_meta = frappe.get_meta(child_dt)
						p_col = rule.get("specs_param_col") or "parameter"
						v_col = rule.get("specs_value_col") or "value"
						u_col = rule.get("specs_unit_col") or "unit"
						c_fields = [
							c for c in (p_col, v_col, u_col)
							if c and child_meta.has_field(c) and is_field_allowed_for_sync(c)
						]
						if c_fields:
							for crow in frappe.get_all(
								child_dt,
								filters={"parent": row["name"], "parenttype": dt},
								fields=c_fields,
								order_by="idx asc",
							):
								specs_list.append({
									"parameter": crow.get(p_col, ""),
									"value": crow.get(v_col, ""),
									"unit": crow.get(u_col, "") if u_col in c_fields else "",
									"sort_order": 0,
								})

				industries_list = []
				ind_field = rule.get("industries_child_table")
				if ind_field and meta.has_field(ind_field):
					ind_dt = meta.get_field(ind_field).options
					ind_col = rule.get("industries_col") or "industry"
					if ind_dt and frappe.db.exists("DocType", ind_dt):
						ind_meta = frappe.get_meta(ind_dt)
						if ind_meta.has_field(ind_col) and is_field_allowed_for_sync(ind_col):
							for irow in frappe.get_all(
								ind_dt,
								filters={"parent": row["name"], "parenttype": dt},
								fields=[ind_col],
								order_by="idx asc",
							):
								if irow.get(ind_col):
									industries_list.append(str(irow[ind_col]))

				gallery_list = []
				gal_field = rule.get("gallery_child_table")
				if gal_field and meta.has_field(gal_field):
					gal_dt = meta.get_field(gal_field).options
					img_col = rule.get("gallery_image_col") or "image"
					cap_col = rule.get("gallery_caption_col") or "caption"
					if gal_dt and frappe.db.exists("DocType", gal_dt):
						gal_meta = frappe.get_meta(gal_dt)
						g_fields = [
							c for c in (img_col, cap_col)
							if c and gal_meta.has_field(c) and is_field_allowed_for_sync(c)
						]
						if img_col in g_fields:
							for grow in frappe.get_all(
								gal_dt,
								filters={"parent": row["name"], "parenttype": dt},
								fields=g_fields,
								order_by="idx asc",
							):
								if grow.get(img_col):
									gallery_list.append({
										"image": grow[img_col],
										"caption": grow.get(cap_col, "") if cap_col in g_fields else "",
									})

				items.append({
					"source_doctype": dt,
					"name": row["name"],
					"product_name": title or row["name"],
					"slug": slug_val,
					"item_code": "",
					"category": slugify(str(cat_val)),
					"category_name": str(cat_val),
					"tool_material": str(row.get(rule.get("tool_material_field") or "") or ""),
					"short_summary": strip_html(row.get(rule.get("summary_field") or "") or "")[:240],
					"primary_image": row.get(rule.get("image_field") or "") or "",
					"datasheet_pdf": row.get(rule.get("datasheet_field") or "") or "",
					"min_diameter_mm": flt(row.get(rule.get("min_dia_field") or "")),
					"max_diameter_mm": flt(row.get(rule.get("max_dia_field") or "")),
					"moq": "",
					"lead_time": "",
					"is_featured": 0,
					"specs": specs_list,
					"industries": industries_list,
					"gallery": gallery_list,
				})
		except Exception:
			frappe.log_error(
				title=f"Matcut Catalog Sync Rule Error: {rule.get('name') or rule.get('source_doctype')}",
				message=frappe.get_traceback(),
			)

	frappe.cache().set_value(CATALOG_CACHE_KEY, items, expires_in_sec=3600)
	return items


@frappe.whitelist(allow_guest=True)
def get_catalog(
	category: str | None = None,
	industry: str | None = None,
	min_dia: float | None = None,
	max_dia: float | None = None,
	search: str | None = None,
	featured_only: int = 0,
):
	"""Return filtered public product catalog from Redis cache or rebuild."""
	items = frappe.cache().get_value(CATALOG_CACHE_KEY)
	if items is None:
		items = _build_catalog_cache()

	filtered = items
	if category:
		cat_norm = category.strip().lower()
		filtered = [
			i for i in filtered
			if (i.get("category") or "").lower() == cat_norm
			or (i.get("category_name") or "").lower() == cat_norm
		]

	if industry:
		ind_norm = industry.strip().lower()
		filtered = [
			i for i in filtered
			if any(ind.lower() == ind_norm for ind in (i.get("industries") or []))
		]

	if min_dia is not None and str(min_dia).strip() != "":
		min_val = flt(min_dia)
		filtered = [
			i for i in filtered
			if flt(i.get("max_diameter_mm")) == 0 or flt(i.get("max_diameter_mm")) >= min_val
		]

	if max_dia is not None and str(max_dia).strip() != "":
		max_val = flt(max_dia)
		filtered = [
			i for i in filtered
			if flt(i.get("min_diameter_mm")) == 0 or flt(i.get("min_diameter_mm")) <= max_val
		]

	if cint(featured_only):
		filtered = [i for i in filtered if cint(i.get("is_featured")) == 1]

	if search and search.strip():
		q = search.strip().lower()
		filtered = [
			i for i in filtered
			if q in (i.get("product_name") or "").lower()
			or q in (i.get("short_summary") or "").lower()
			or q in (i.get("category_name") or "").lower()
			or q in (i.get("tool_material") or "").lower()
			or q in (i.get("item_code") or "").lower()
			or any(q in (s.get("parameter", "") + " " + s.get("value", "")).lower() for s in (i.get("specs") or []))
		]

	return {
		"products": filtered,
		"total": len(filtered),
	}


@frappe.whitelist(allow_guest=True)
def get_product_detail(slug: str):
	"""Return full public detail for a single product by slug."""
	if not slug:
		frappe.throw("Product slug is required.", frappe.ValidationError)

	items = frappe.cache().get_value(CATALOG_CACHE_KEY)
	if items is None:
		items = _build_catalog_cache()

	match = next((i for i in items if i.get("slug") == slug), None)
	if not match:
		frappe.throw("Product not found.", frappe.DoesNotExistError)

	detail = dict(match)
	if detail.get("source_doctype") == "Matcut Product":
		detail["full_description"] = (
			frappe.db.get_value("Matcut Product", detail["name"], "full_description") or ""
		)
	else:
		detail["full_description"] = detail.get("short_summary", "")

	return detail
