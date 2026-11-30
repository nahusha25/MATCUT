from collections import Counter
import frappe

PUBLIC_SETTING_FIELDS = [
	"company_name",
	"former_name",
	"founded_year",
	"rebranded_year",
	"tagline",
	"about_intro",
	"quality_guarantee_text",
	"iso_certification_label",
	"iso_certificate_pdf",
	"brand_logo",
	"plant_investment_text",
	"construction_area_sqmtr",
	"rcc_area_sqft",
	"footer_tagline",
	"seo_title",
	"seo_description",
]

OPTIONAL_CONTACT_FIELDS = [
	"contact_phone",
	"whatsapp_number",
	"contact_email",
	"factory_address",
	"working_hours",
	"google_maps_embed_url",
]


@frappe.whitelist(allow_guest=True)
def get_site_bootstrap():
	"""Return all public website settings, banners, highlights, categories, services, industries, departments, and clients."""
	ws = frappe.get_single("Matcut Website Settings")
	settings = {field: ws.get(field) for field in PUBLIC_SETTING_FIELDS}
	for field in OPTIONAL_CONTACT_FIELDS:
		val = (ws.get(field) or "").strip()
		if val:
			settings[field] = val

	banners = frappe.get_all(
		"Matcut Hero Banner",
		filters={"is_published": 1},
		fields=[
			"name",
			"slide_title",
			"eyebrow_label",
			"subtitle",
			"cta_primary_label",
			"cta_primary_route",
			"cta_secondary_label",
			"cta_secondary_route",
			"background_image",
			"display_order",
		],
		order_by="display_order asc",
	)

	highlights = frappe.get_all(
		"Matcut Company Highlight",
		filters={"is_published": 1},
		fields=[
			"name",
			"label",
			"value_display",
			"sublabel",
			"highlight_type",
			"icon_name",
			"display_order",
		],
		order_by="display_order asc",
	)

	categories = frappe.get_all(
		"Matcut Product Category",
		filters={"is_published": 1},
		fields=[
			"name",
			"category_name",
			"slug",
			"diameter_range_label",
			"short_description",
			"banner_image",
			"display_order",
		],
		order_by="display_order asc",
	)

	# Attach published product counts per category
	product_cats = frappe.get_all(
		"Matcut Product",
		filters={"is_published": 1},
		pluck="category",
	)
	count_map = Counter(product_cats)
	for cat in categories:
		cat["product_count"] = count_map.get(cat["name"], 0)

	services_raw = frappe.get_all(
		"Matcut Service",
		filters={"is_published": 1},
		fields=[
			"name",
			"service_name",
			"slug",
			"summary",
			"primary_image",
			"process_diagram_image",
			"display_order",
		],
		order_by="display_order asc",
	)
	services = []
	for srv in services_raw:
		steps = frappe.get_all(
			"Matcut Service Step",
			filters={"parent": srv["name"], "parenttype": "Matcut Service"},
			fields=["step_no", "title", "detail", "image"],
			order_by="step_no asc",
		)
		srv["steps"] = steps
		services.append(srv)

	industries = frappe.get_all(
		"Matcut Industry",
		filters={"is_published": 1},
		fields=[
			"name",
			"industry_name",
			"slug",
			"summary",
			"banner_image",
			"is_primary_sector",
			"display_order",
		],
		order_by="display_order asc",
	)

	departments = frappe.get_all(
		"Matcut Department",
		filters={"is_published": 1},
		fields=[
			"name",
			"department_name",
			"slug",
			"summary",
			"machine_count_label",
			"banner_image",
			"display_order",
		],
		order_by="display_order asc",
	)

	clients = frappe.get_all(
		"Matcut Client",
		filters={"is_published": 1},
		fields=["name", "client_name", "logo", "industry", "display_order"],
		order_by="display_order asc",
	)

	return {
		"settings": settings,
		"banners": banners,
		"highlights": highlights,
		"categories": categories,
		"services": services,
		"industries": industries,
		"departments": departments,
		"clients": clients,
	}


@frappe.whitelist(allow_guest=True)
def get_infrastructure_page():
	"""Return all published departments with grouped machines and technical specs."""
	ws = frappe.get_single("Matcut Website Settings")
	departments = frappe.get_all(
		"Matcut Department",
		filters={"is_published": 1},
		fields=[
			"name",
			"department_name",
			"slug",
			"summary",
			"machine_count_label",
			"banner_image",
			"display_order",
		],
		order_by="display_order asc",
	)

	machines = frappe.get_all(
		"Matcut Machine",
		filters={"is_published": 1},
		fields=[
			"name",
			"machine_name",
			"department",
			"make",
			"model",
			"origin_country",
			"quantity",
			"serial_number",
			"application",
			"photo",
			"display_order",
		],
		order_by="display_order asc, machine_name asc",
	)

	machine_names = [m["name"] for m in machines]
	specs_by_machine: dict[str, list[dict]] = {}
	if machine_names:
		for row in frappe.get_all(
			"Matcut Machine Spec",
			filters={"parent": ["in", machine_names], "parenttype": "Matcut Machine"},
			fields=["parent", "parameter", "value", "unit", "sort_order"],
			order_by="sort_order asc, idx asc",
		):
			specs_by_machine.setdefault(row["parent"], []).append({
				"parameter": row["parameter"],
				"value": row["value"],
				"unit": row["unit"] or "",
				"sort_order": row["sort_order"] or 0,
			})

	machines_by_dept: dict[str, list[dict]] = {}
	for m in machines:
		m["specs"] = specs_by_machine.get(m["name"], [])
		machines_by_dept.setdefault(m["department"], []).append(m)

	for dept in departments:
		dept["machines"] = machines_by_dept.get(dept["name"], [])

	return {
		"plant_summary": {
			"plant_investment_text": ws.get("plant_investment_text") or "",
			"construction_area_sqmtr": ws.get("construction_area_sqmtr") or "",
			"rcc_area_sqft": ws.get("rcc_area_sqft") or "",
		},
		"departments": departments,
		"total_machines": len(machines),
	}


@frappe.whitelist(allow_guest=True)
def get_downloads_page():
	"""Return all published downloads with linked category/product metadata."""
	downloads = frappe.get_all(
		"Matcut Download",
		filters={"is_published": 1},
		fields=[
			"name",
			"title",
			"doc_type",
			"file",
			"category",
			"product",
			"display_order",
		],
		order_by="display_order asc, title asc",
	)

	cat_map = {
		c["name"]: c["category_name"]
		for c in frappe.get_all("Matcut Product Category", fields=["name", "category_name"])
	}
	prod_map = {
		p["name"]: {"product_name": p["product_name"], "slug": p["slug"]}
		for p in frappe.get_all("Matcut Product", fields=["name", "product_name", "slug"])
	}

	for dl in downloads:
		dl["category_name"] = cat_map.get(dl.get("category"), "")
		pinfo = prod_map.get(dl.get("product"), {})
		dl["product_name"] = pinfo.get("product_name", "")
		dl["product_slug"] = pinfo.get("slug", "")

	return {"downloads": downloads}
