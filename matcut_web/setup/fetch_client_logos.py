import io
import json
import os
import re
import shutil
import xml.etree.ElementTree as ET
import requests
from PIL import Image

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LOCAL_LOGOS_DIR = os.path.join(REPO_ROOT, "reference_assets", "client_logos")
DEFAULT_SITE_CLIENTS_DIR = os.path.expanduser(
	"~/frappe-bench/sites/matcut.localhost/public/files/matcut_media/clients"
)

HEADERS = {
	"User-Agent": (
		"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
		"(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
	)
}


def _wikimedia_file_url(file_title: str) -> str:
	"""Resolve a Wikimedia Commons File: title to its direct original URL."""
	r = requests.get(
		"https://commons.wikimedia.org/w/api.php",
		params={
			"action": "query",
			"titles": file_title,
			"prop": "imageinfo",
			"iiprop": "url",
			"format": "json",
		},
		headers={"User-Agent": "MatcutWebAssetFetcher/1.0"},
		timeout=15,
	)
	r.raise_for_status()
	pages = r.json().get("query", {}).get("pages", {})
	for page in pages.values():
		info = page.get("imageinfo", [])
		if info:
			return info[0]["url"]
	raise RuntimeError(f"Could not resolve Wikimedia file URL for {file_title}")


CLIENT_SOURCES = [
	{
		"client_name": "HL Mando",
		"slug": "hl-mando",
		"type": "wikimedia",
		"source": "File:HL Mando RGB.svg",
	},
	{
		"client_name": "Tata Electronics",
		"slug": "tata-electronics-logo",
		"type": "url",
		"source": "https://www.tataelectronics.com/documents/60635/2186116/TEPL+logo+top+nav.svg/c5be7715-8a06-cfb9-d17e-ff7d32cf6a68?t=1750081906559",
		"ext": "svg",
	},
	{
		"client_name": "Salcomp",
		"slug": "salcomp",
		"type": "url",
		"source": "https://salcomp.com/wp-content/uploads/2020/10/cropped-salcomp_logo.png",
		"ext": "png",
	},
	{
		"client_name": "PMI Engineering",
		"slug": "pmi-engineering",
		"type": "url",
		"source": "https://www.pmieng.com/wp-content/uploads/sites/57/2023/02/logo-med.png",
		"ext": "png",
	},
	{
		"client_name": "Eaton",
		"slug": "eaton",
		"type": "wikimedia",
		"source": "File:Eaton Corporation Logo.svg",
	},
	{
		"client_name": "ZF Rane",
		"slug": "zf-rane",
		"type": "url",
		"source": "https://www.zf.com/master/media/toolbox/assets/img/ZF_logo_STD_Blue_3C.svg",
		"ext": "svg",
	},
	{
		"client_name": "Delphi TVS",
		"slug": "delphi-tvs-logo",
		"type": "url",
		"source": "https://delphitvs.com/img/logo/logo.png",
		"ext": "png",
	},
	{
		"client_name": "SFL",
		"slug": "sfl",
		"type": "url",
		"source": "https://www.sundram.com/images/logo.png",
		"ext": "png",
	},
	{
		"client_name": "PSA Avtec",
		"slug": "psa-avtec",
		"type": "url",
		"source": "https://www.avtec.in/images/logo-new.png",
		"ext": "png",
	},
	{
		"client_name": "Yamaha",
		"slug": "yamaha",
		"type": "url",
		"source": "https://www.yamaha-motor-india.com/theme/v4/images/yamaha_logo-black.webp?v=5",
		"ext": "png",  # convert webp to crisp PNG
	},
	{
		"client_name": "Titan Aerospace",
		"slug": "titan-aerospace",
		"type": "url",
		"source": "https://www.titanteal.com/sites/default/files/Logo.png",
		"ext": "png",
	},
]


def _validate_and_save_svg(raw_bytes: bytes, dest_path: str, slug: str = "") -> str:
	text = raw_bytes.decode("utf-8", errors="replace").strip()
	if "<svg" not in text.lower() or "<html" in text.lower()[:300]:
		raise ValueError("Response is not a valid SVG")
	# Tata Electronics header SVG uses white fill for dark navbar; recolor to Tata corporate blue for white backgrounds
	if "tata-electronics" in slug:
		text = re.sub(r'fill=["\']white["\']', 'fill="#1B4E9B"', text, flags=re.I)
		raw_bytes = text.encode("utf-8")
	root = ET.fromstring(text)
	vb = root.attrib.get("viewBox") or root.attrib.get("viewbox")
	w = root.attrib.get("width", "")
	h = root.attrib.get("height", "")
	dims = f"viewBox={vb}" if vb else f"{w}x{h}"
	with open(dest_path, "wb") as fp:
		fp.write(raw_bytes)
	return dims or "SVG"


def _validate_and_save_raster(raw_bytes: bytes, dest_path: str) -> str:
	if raw_bytes[:15].lstrip().lower().startswith((b"<!doctype", b"<html")):
		raise ValueError("Response is HTML, not an image")
	im = Image.open(io.BytesIO(raw_bytes))
	im.load()
	w, h = im.size
	if w < 120:
		raise ValueError(f"Image width {w}px is below 120px minimum")
	# Save as PNG to guarantee clean Frappe / browser support
	if im.mode not in ("RGB", "RGBA"):
		im = im.convert("RGBA")
	im.save(dest_path, "PNG")
	return f"{w}x{h}"


def fetch_and_sync_logos(site_clients_dir: str = DEFAULT_SITE_CLIENTS_DIR) -> list[dict]:
	os.makedirs(LOCAL_LOGOS_DIR, exist_ok=True)
	os.makedirs(site_clients_dir, exist_ok=True)

	results = []
	for entry in CLIENT_SOURCES:
		slug = entry["slug"]
		if entry["type"] == "wikimedia":
			url = _wikimedia_file_url(entry["source"])
			ext = "svg" if url.split("?")[0].lower().endswith(".svg") else "png"
		else:
			url = entry["source"]
			ext = entry["ext"]

		fname = f"{slug}.{ext}"
		local_path = os.path.join(LOCAL_LOGOS_DIR, fname)
		site_path = os.path.join(site_clients_dir, fname)

		req_headers = (
			{"User-Agent": "MatcutWebAssetFetcher/1.0 (https://matcut.com; contact@matcut.com)"}
			if "wikimedia.org" in url
			else HEADERS
		)
		r = requests.get(url, headers=req_headers, timeout=20, allow_redirects=True)
		r.raise_for_status()

		if ext == "svg":
			dims = _validate_and_save_svg(r.content, local_path, slug=slug)
		else:
			dims = _validate_and_save_raster(r.content, local_path)

		shutil.copy2(local_path, site_path)
		results.append({
			"client_name": entry["client_name"],
			"slug": slug,
			"filename": fname,
			"format": ext.upper(),
			"dimensions": dims,
			"source_url": url,
			"file_url": f"/files/matcut_media/clients/{fname}",
			"local_path": local_path,
			"site_path": site_path,
		})

	manifest_path = os.path.join(LOCAL_LOGOS_DIR, "manifest.json")
	with open(manifest_path, "w") as fp:
		json.dump(results, fp, indent=2)

	return results


if __name__ == "__main__":
	rows = fetch_and_sync_logos()
	print(f"Downloaded & validated {len(rows)} official client logos:")
	for row in rows:
		print(f"  {row['client_name']:18s} | {row['format']:4s} | {row['dimensions']:24s} | {row['file_url']}")
