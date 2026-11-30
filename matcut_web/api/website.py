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
