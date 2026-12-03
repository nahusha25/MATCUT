import frappe
from frappe.utils import get_url

no_cache = 1


def get_context(context):
	context.no_cache = 1
	context.sitemap_url = get_url("/sitemap.xml")
