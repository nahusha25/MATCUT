import json
import os
import frappe
from matcut_web.api.website import get_site_bootstrap

no_cache = 1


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

	context.no_cache = 1
	context.csrf_token = csrf_token
	context.entry_js = assets["entry_js"]
	context.entry_css = assets["entry_css"]
	context.seo_title = settings.get("seo_title") or "MAT-CUT SOLUTIONS | Precision Cutting Tools"
	context.seo_description = settings.get("seo_description") or ""
	raw_json = json.dumps(
		{
			"csrf_token": csrf_token,
			"bootstrap": bootstrap,
		},
		default=str,
	)
	# Escape script-breaking characters for safe embedding inside <script>
	context.boot_json = (
		raw_json.replace("&", "\\u0026")
		.replace("<", "\\u003c")
		.replace(">", "\\u003e")
		.replace("\u2028", "\\u2028")
		.replace("\u2029", "\\u2029")
	)
