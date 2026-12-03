import json
import os
import frappe
from frappe.utils import get_url
from matcut_web.api.catalog import get_catalog
from matcut_web.api.website import get_site_bootstrap

no_cache = 1


def _safe_json_for_script(data: dict) -> str:
	raw_json = json.dumps(data, default=str)
	return (
		raw_json.replace("&", "\\u0026")
		.replace("<", "\\u003c")
		.replace(">", "\\u003e")
		.replace("\u2028", "\\u2028")
		.replace("\u2029", "\\u2029")
	)


def _get_vite_assets():
	frontend_dir = frappe.get_app_path("matcut_web", "public", "frontend")
	manifest_candidates = [
		os.path.join(frontend_dir, ".vite", "manifest.json"),
		os.path.join(frontend_dir, "manifest.json"),
	]
	manifest = {}
	for path in manifest_candidates:
		if os.path.exists(path):
			with open(path) as fp:
				manifest = json.load(fp)
			break

	entry = manifest.get("index.html") or next(iter(manifest.values()), {})
	js_file = entry.get("file", "")
	css_files = entry.get("css", [])
	base_url = "/assets/matcut_web/frontend/"
	return {
		"entry_js": f"{base_url}{js_file}" if js_file else "",
		"entry_css": [f"{base_url}{c}" for c in css_files],
	}


def get_context(context):
	csrf_token = frappe.sessions.get_csrf_token()
	frappe.db.commit()
	assets = _get_vite_assets()
	bootstrap = get_site_bootstrap()
	settings = bootstrap.get("settings") or {}
	company_name = settings.get("company_name") or "MAT-CUT SOLUTIONS"

	req = getattr(frappe, "request", None)
	req_path = (getattr(req, "path", None) or "/").strip()
	if not req_path.startswith("/"):
		req_path = f"/{req_path}"

	canonical_url = get_url(req_path)
	seo_title = settings.get("seo_title") or f"{company_name} | Precision Cutting Tools"
	seo_description = settings.get("seo_description") or ""
	og_type = "website"
	og_image = get_url(settings["brand_logo"]) if settings.get("brand_logo") else ""
	robots_meta = ""
	json_ld_data: dict | None = None

	slug = (getattr(frappe.local, "form_dict", None) or {}).get("slug")
	if not slug and req_path.startswith("/products/"):
		slug = req_path[len("/products/"):].strip("/")

	if slug:
		catalog_items = get_catalog().get("products", [])
		prod = next((p for p in catalog_items if p.get("slug") == slug), None)
		if prod:
			seo_title = f"{prod.get('product_name')} | {company_name}"
			seo_description = (prod.get("short_summary") or seo_description)[:160]
			og_type = "product"
			if prod.get("primary_image"):
				og_image = get_url(prod["primary_image"])
			json_ld_data = {
				"@context": "https://schema.org",
				"@type": "Product",
				"name": prod.get("product_name"),
				"description": prod.get("short_summary") or seo_description,
				"category": prod.get("category_name") or "",
				"brand": {"@type": "Brand", "name": company_name},
				"url": canonical_url,
			}
			if prod.get("item_code"):
				json_ld_data["sku"] = prod["item_code"]
			if og_image:
				json_ld_data["image"] = og_image
		else:
			seo_title = f"Product Not Found | {company_name}"
			robots_meta = "noindex, nofollow"
	else:
		json_ld_data = {
			"@context": "https://schema.org",
			"@type": "Organization",
			"name": company_name,
			"url": get_url("/"),
			"description": seo_description,
		}
		if og_image:
			json_ld_data["logo"] = og_image
		if settings.get("contact_phone"):
			json_ld_data["telephone"] = settings["contact_phone"]
		if settings.get("contact_email"):
			json_ld_data["email"] = settings["contact_email"]

	context.no_cache = 1
	context.csrf_token = csrf_token
	context.entry_js = assets["entry_js"]
	context.entry_css = assets["entry_css"]
	context.seo_title = seo_title
	context.seo_description = seo_description
	context.canonical_url = canonical_url
	context.og_type = og_type
	context.og_image = og_image
	context.robots_meta = robots_meta
	context.json_ld_str = _safe_json_for_script(json_ld_data) if json_ld_data else ""
	context.boot_json = _safe_json_for_script(
		{
			"csrf_token": csrf_token,
			"bootstrap": bootstrap,
		}
	)
