import os
import shutil
import numpy as np
import pymupdf
from PIL import Image
import io

PDF_PATH = os.path.abspath(
	os.path.join(os.path.dirname(__file__), "..", "..", "reference_assets", "MATCUT Profile-1.pdf")
)
DEFAULT_MEDIA_DIR = os.path.expanduser(
	"~/frappe-bench/sites/matcut.localhost/public/files/matcut_media"
)

# Repeated template corner/header graphics across all pages
TEMPLATE_XREFS = {12, 14, 49, 279, 449}


def _is_blank_or_mask(img_bytes: bytes) -> bool:
	try:
		im = Image.open(io.BytesIO(img_bytes)).convert("RGB")
		arr = np.array(im)
		return bool(arr.max() < 15 or arr.std() < 3)
	except Exception:
		return False


def extract_pdf_media(pdf_path: str = PDF_PATH, out_dir: str = DEFAULT_MEDIA_DIR) -> dict:
	"""Extract embedded real client photos & diagrams from MATCUT Profile-1.pdf into site public files."""
	os.makedirs(out_dir, exist_ok=True)

	# Clean any previous blank mask files if re-running
	for stale in ("p01_img02_509x222.png", "p30_img03_331x278.png"):
		stale_path = os.path.join(out_dir, stale)
		if os.path.exists(stale_path):
			os.remove(stale_path)

	doc = pymupdf.open(pdf_path)

	seen_xrefs = set()
	extracted = []

	# Render crisp 300-DPI MAT-CUT SOLUTIONS emblem logo (blue M+T mark + lavender triangle + text) from Page 2
	logo_clip = pymupdf.Rect(884, 434, 952, 526)
	dpi_scale = 300 / 72
	logo_pix = doc[1].get_pixmap(clip=logo_clip, matrix=pymupdf.Matrix(dpi_scale, dpi_scale), alpha=False)
	logo_img = Image.frombytes("RGB", [logo_pix.width, logo_pix.height], logo_pix.samples)
	# Trim outer white margin cleanly with a small 12px padding
	bg = Image.new("RGB", logo_img.size, (255, 255, 255))
	diff = np.abs(np.array(logo_img, dtype=np.int16) - np.array(bg, dtype=np.int16)).max(axis=2)
	ys, xs = np.where(diff > 8)
	if len(xs) and len(ys):
		pad = 12
		x0 = max(0, int(xs.min()) - pad)
		y0 = max(0, int(ys.min()) - pad)
		x1 = min(logo_img.width, int(xs.max()) + pad + 1)
		y1 = min(logo_img.height, int(ys.max()) + pad + 1)
		logo_img = logo_img.crop((x0, y0, x1, y1))
	logo_path = os.path.join(out_dir, "matcut_logo.png")
	logo_img.save(logo_path, "PNG")
	extracted.append({
		"page": 2,
		"index": 0,
		"xref": 0,
		"width": logo_img.width,
		"height": logo_img.height,
		"filename": "matcut_logo.png",
		"url": "/files/matcut_media/matcut_logo.png",
		"path": logo_path,
	})

	for page_num, page in enumerate(doc, start=1):
		imgs = page.get_images(full=True)
		img_idx = 0
		for info in imgs:
			xref = info[0]
			width, height = info[2], info[3]
			if xref in TEMPLATE_XREFS or xref in seen_xrefs:
				continue
			if width < 40 or height < 40:
				continue

			seen_xrefs.add(xref)
			pix = doc.extract_image(xref)
			if _is_blank_or_mask(pix["image"]):
				continue

			img_idx += 1
			ext = pix.get("ext", "png")
			fname = f"p{page_num:02d}_img{img_idx:02d}_{width}x{height}.{ext}"
			fpath = os.path.join(out_dir, fname)
			with open(fpath, "wb") as fp:
				fp.write(pix["image"])

			extracted.append({
				"page": page_num,
				"index": img_idx,
				"xref": xref,
				"width": width,
				"height": height,
				"filename": fname,
				"url": f"/files/matcut_media/{fname}",
				"path": fpath,
			})

	# Render crisp composite of PCD Endmill group (5 tools on Page 6 top-right)
	endmill_clip = pymupdf.Rect(728, 110, 926, 244)
	endmill_pix = doc[5].get_pixmap(clip=endmill_clip, matrix=pymupdf.Matrix(3, 3), alpha=False)
	endmill_path = os.path.join(out_dir, "p06_pcd_endmill.png")
	endmill_pix.save(endmill_path)
	extracted.append({
		"page": 6,
		"index": 99,
		"xref": 0,
		"width": endmill_pix.width,
		"height": endmill_pix.height,
		"filename": "p06_pcd_endmill.png",
		"url": "/files/matcut_media/p06_pcd_endmill.png",
		"path": endmill_path,
	})

	# Copy the Company Profile PDF into matcut_media
	pdf_dest = os.path.join(out_dir, "MATCUT_Profile.pdf")
	if os.path.exists(pdf_path):
		shutil.copy2(pdf_path, pdf_dest)

	return {
		"count": len(extracted),
		"files": extracted,
		"pdf_url": "/files/matcut_media/MATCUT_Profile.pdf",
	}


if __name__ == "__main__":
	res = extract_pdf_media()
	print(f"Extracted {res['count']} real images + MATCUT_Profile.pdf")
