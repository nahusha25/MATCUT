from urllib.parse import quote
from xml.sax.saxutils import escape
import frappe
from frappe.utils import get_url
from matcut_web.api.catalog import get_catalog
from matcut_web.api.website import get_site_bootstrap

no_cache = 1


def get_context(context):
	context.no_cache = 1
	urls = []

	for path in ("/", "/products", "/infrastructure", "/services", "/industries", "/about", "/contact"):
		urls.append({"loc": escape(get_url(path)), "priority": "1.0" if path == "/" else "0.8"})

	boot = get_site_bootstrap()
	for cat in boot.get("categories") or []:
		slug = cat.get("slug") or cat.get("name")
		if slug:
			urls.append({
				"loc": escape(get_url(f"/products?category={quote(str(slug))}")),
				"priority": "0.7",
			})

	for prod in get_catalog().get("products") or []:
		slug = prod.get("slug")
		if slug:
			urls.append({
				"loc": escape(get_url(f"/products/{quote(str(slug))}")),
				"priority": "0.7",
			})

	context.urls = urls
