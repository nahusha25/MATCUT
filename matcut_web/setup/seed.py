import json
import os
import shutil
import frappe
from matcut_web.api.sync_engine import clear_catalog_cache, slugify
from matcut_web.setup.extract_media import extract_pdf_media
from matcut_web.setup.fetch_client_logos import LOCAL_LOGOS_DIR, fetch_and_sync_logos


def _ensure_item_group(name: str, publish: int = 1, order: int = 0, overwrite: bool = False) -> str:
	parent_group = "All Item Groups"
	if not frappe.db.exists("Item Group", parent_group):
		parent_group = frappe.db.get_value("Item Group", {"is_group": 1}, "name") or "All Item Groups"

	if not frappe.db.exists("Item Group", name):
		doc = frappe.new_doc("Item Group")
		doc.item_group_name = name
		doc.parent_item_group = parent_group
		doc.is_group = 0
		doc.matcut_publish_category = publish
		doc.matcut_category_order = order
		doc.insert(ignore_permissions=True)
		return doc.name
	if overwrite:
		doc = frappe.get_doc("Item Group", name)
		doc.matcut_publish_category = publish
		doc.matcut_category_order = order
		doc.save(ignore_permissions=True)
	return name


def _ensure_uom(uom: str = "Nos") -> str:
	if not frappe.db.exists("UOM", uom):
		doc = frappe.new_doc("UOM")
		doc.uom_name = uom
		doc.insert(ignore_permissions=True)
	return uom


def _seed_website_settings(overwrite: bool = False):
	ws = frappe.get_single("Matcut Website Settings")
	defaults = {
		"company_name": "MAT-CUT SOLUTIONS",
		"former_name": "SV Tools",
		"founded_year": 2006,
		"rebranded_year": 2021,
		"tagline": "Precision Cutting Tools, Special Gauges, Jigs & Fixtures — ISO 9001:2015 Certified",
		"about_intro": (
			"<p>Founded in 2006 under the name <strong>SV Tools</strong> and rebranded as "
			"<strong>MAT-CUT SOLUTIONS</strong> in 2021, we are an ISO 9001:2015 certified precision "
			"cutting tool, special gauge, and fixture manufacturer serving over 2,600 industrial "
			"customers across 23+ Indian states.</p>"
			"<p>With approximately 20 Cr INR invested in plant installation, building infrastructure, "
			"and all-new CNC machinery across our 1,750 sq.mtr (28,500 sq.ft RCC) facility, we deliver "
			"high-accuracy PCD, Solid Carbide, HSS, CBN, and brazed tooling backed by a full "
			"quality-check metrology lab.</p>"
		),
		"quality_guarantee_text": (
			"All services and products provided are always sold as advertised, backed by technical support."
		),
		"iso_certification_label": "ISO 9001:2015 Certified Standardized Management System",
		"brand_logo": "/files/matcut_media/matcut_logo.png",
		"plant_investment_text": "Approx. 20 Cr INR",
		"construction_area_sqmtr": "1,750 sq.mtr",
		"rcc_area_sqft": "28,500 sq.ft",
		"footer_tagline": "Precision Cutting Tooling & Engineering Solutions Since 2006",
		"seo_title": "MAT-CUT SOLUTIONS | Precision PCD, Solid Carbide, HSS, CBN Cutting Tools & Gauges",
		"seo_description": (
			"ISO 9001:2015 certified manufacturer of PCD, Solid Carbide, HSS, CBN cutting tools, "
			"tool holders, special gauges, jigs & fixtures."
		),
	}
	changed = False
	for k, v in defaults.items():
		if overwrite or not ws.get(k):
			ws.set(k, v)
			changed = True

	if overwrite:
		for cfield in ("contact_phone", "whatsapp_number", "contact_email", "factory_address", "working_hours", "google_maps_embed_url"):
			ws.set(cfield, "")
		changed = True

	if changed:
		ws.save(ignore_permissions=True)


def _seed_hero_banners(overwrite: bool = False):
	banners = [
		{
			"slide_title": "Engineered for Micron-Level Precision.",
			"eyebrow_label": "ISO 9001:2015 CERTIFIED • EST. 2006",
			"subtitle": "From SV Tools (2006) to MAT-CUT SOLUTIONS—we manufacture PCD, Solid Carbide (Φ0.1–25 mm), HSS, CBN, Tool Holders, Special Gauges & Fixtures backed by a ₹20 Cr CNC facility.",
			"cta_primary_label": "Explore 8 Product Lines",
			"cta_primary_route": "/products",
			"cta_secondary_label": "Request Technical Quote",
			"cta_secondary_route": "/contact",
			"background_image": "/files/matcut_media/hero_tools_studio.jpg",
			"display_order": 1,
			"is_published": 1,
		},
		{
			"slide_title": "5-Axis CNC Grinding & Wire-Cut Infrastructure",
			"eyebrow_label": "20 Cr INR Plant • 28,500 sq.ft RCC Facility",
			"subtitle": "Equipped with FANUC ROBOCUT, ANCA MX5 Linear, Rollomatic, Widma, and ZOLLER smartCheck 450 metrology.",
			"cta_primary_label": "View Machinery & QC Lab",
			"cta_primary_route": "/machinery",
			"cta_secondary_label": "Contact an Engineer",
			"cta_secondary_route": "/contact",
			"background_image": "/files/matcut_media/p25_img02_960x636.jpeg",
			"display_order": 2,
			"is_published": 1,
		},
		{
			"slide_title": "Tool Re-lapping, Re-tipping & CNC Re-grinding",
			"eyebrow_label": "Precision Tool Life Extension",
			"subtitle": "Restore original cutting geometry and edge accuracy on PCD, CBN, and Carbide tooling.",
			"cta_primary_label": "Explore Services",
			"cta_primary_route": "/services",
			"cta_secondary_label": "Request Service Quote",
			"cta_secondary_route": "/contact",
			"background_image": "/files/matcut_media/p14_img02_938x426.jpeg",
			"display_order": 3,
			"is_published": 1,
		},
	]
	for b in banners:
		existing = frappe.db.get_value("Matcut Hero Banner", {"slide_title": b["slide_title"]}, "name")
		if existing and not overwrite:
			continue
		doc = frappe.get_doc("Matcut Hero Banner", existing) if existing else frappe.new_doc("Matcut Hero Banner")
		doc.update(b)
		doc.save(ignore_permissions=True)


def _seed_highlights(overwrite: bool = False):
	highlights = [
		("Year Founded", "2006", "As SV Tools (Rebranded 2021)", "Milestone", "Calendar", 1, 1),
		("Products", "~1,000", "Precision Tooling SKUs", "Metric", "Wrench", 2, 1),
		("Customers", "~2,600", "Industrial Clients Served", "Metric", "Building2", 3, 1),
		("Employees", "60-70", "Skilled Engineers & Technicians", "Metric", "Users", 4, 1),
		("States Covered", "23+ States", "Pan-India Supply Network", "Metric", "MapPin", 5, 1),
		("Plant Area", "28,500 sq.ft", "1,750 sq.mtr RCC Construction", "Milestone", "Factory", 6, 1),
		("Monthly Revenue", "50-80 Lakh", "INR / Month", "Metric", "TrendingUp", 7, 0),  # Hidden by default
	]
	for label, val, sub, htype, icon, order, pub in highlights:
		existing = frappe.db.get_value("Matcut Company Highlight", {"label": label}, "name")
		if existing and not overwrite:
			continue
		doc = (
			frappe.get_doc("Matcut Company Highlight", existing)
			if existing
			else frappe.new_doc("Matcut Company Highlight")
		)
		doc.update({
			"label": label,
			"value_display": val,
			"sublabel": sub,
			"highlight_type": htype,
			"icon_name": icon,
			"display_order": order,
			"is_published": pub,
		})
		doc.save(ignore_permissions=True)


def _seed_industries(overwrite: bool = False) -> dict[str, str]:
	industries = [
		("Automotive Industry", 1, 1, "Precision PCD, CBN, and Solid Carbide tooling for powertrain, braking, and chassis components."),
		("Defence Sector", 1, 2, "High-reliability custom cutting tools and gauges for defence manufacturing."),
		("Aerospace Industry", 1, 3, "Tight-tolerance tools for aerospace alloys, composites, and structural parts."),
		("Energy Sector", 1, 4, "Heavy-duty tooling solutions for power generation and energy equipment."),
		("Jewellery Products", 1, 5, "Ultra-fine PCD and diamond-tipped tooling for precision jewellery machining."),
		("Medical Commercial", 1, 6, "Micro-diameter solid carbide drills and endmills for medical components."),
		("Agriculture Sector", 1, 7, "Durable HSS, carbide, and brazed tools for agricultural machinery."),
		("Mold and Die", 0, 8, "High-precision profile cutters, endmills, and gauges for mold and die makers."),
		("Small Part Machining", 0, 9, "Micro-tooling from 0.1 mm diameter for Swiss-type and small-part machining."),
	]
	out = {}
	for name, is_primary, order, summary in industries:
		slug = slugify(name)
		if frappe.db.exists("Matcut Industry", slug) and not overwrite:
			out[name] = slug
			continue
		doc = (
			frappe.get_doc("Matcut Industry", slug)
			if frappe.db.exists("Matcut Industry", slug)
			else frappe.new_doc("Matcut Industry")
		)
		doc.update({
			"industry_name": name,
			"slug": slug,
			"summary": summary,
			"is_primary_sector": is_primary,
			"display_order": order,
			"is_published": 1,
		})
		doc.save(ignore_permissions=True)
		out[name] = doc.name
	return out


def _seed_categories(overwrite: bool = False) -> dict[str, str]:
	categories = [
		("PCD - Poly-Crystalline Diamond", "Custom Profiles", "High-wear PCD reamers, inserts, endmills, drills, and VSR-Bite tools.", "/files/matcut_media/p06_img01_431x431.jpeg", 1),
		("Solid Carbide", "Min Dia 0.1 to Max 25 mm", "Precision solid carbide drills, endmills, dovetail and T-slot cutters.", "/files/matcut_media/p07_img01_883x542.jpeg", 2),
		("HSS - High Speed Steel", "Standard & Custom", "HSS drills, end mills, reamers, center drills, woodruff, trepanning & side face cutters.", "/files/matcut_media/p10_img04_620x210.jpeg", 3),
		("CBN - Cubic Boron Nitride", "Hardened Steel Machining", "CBN inserts, VSR Bite (CBN), and CBN reamers for hardened ferrous materials.", "/files/matcut_media/p11_img04_584x409.jpeg", 4),
		("CT Brazed Tools", "Custom Tipped", "Brazed carbide tip tooling engineered for rigid industrial machining.", "/files/matcut_media/p12_img01_499x332.jpeg", 5),
		("Tool Holder & Cutter", "ISO / Custom Shank", "Indexable tool holders, special tools, boring bars, and cutting tool holders.", "/files/matcut_media/p13_img01_522x313.jpeg", 6),
		("Special Gauges", "Custom Tolerances", "Precision custom-manufactured special gauges for dimensional verification.", "/files/matcut_media/p29_img01_960x1280.jpeg", 7),
		("Jigs and Fixtures", "Automation & Production", "Custom machining jigs and fixtures for production lines and automation.", "/files/matcut_media/p27_img01_656x437.jpeg", 8),
	]
	out = {}
	for name, dia_label, desc, img, order in categories:
		slug = slugify(name)
		cat_existed_before = bool(frappe.db.exists("Matcut Product Category", slug))
		ig_name = _ensure_item_group(name, publish=1, order=order, overwrite=overwrite)
		if cat_existed_before and not overwrite:
			# Backfill banner_image / metadata if missing on an auto-created category
			existing_banner = frappe.db.get_value("Matcut Product Category", slug, "banner_image")
			if existing_banner:
				out[name] = slug
				continue
		doc = (
			frappe.get_doc("Matcut Product Category", slug)
			if frappe.db.exists("Matcut Product Category", slug)
			else frappe.new_doc("Matcut Product Category")
		)
		doc.update({
			"category_name": name,
			"slug": slug,
			"item_group": ig_name,
			"diameter_range_label": dia_label,
			"short_description": desc,
			"banner_image": img,
			"display_order": order,
			"is_published": 1,
		})
		doc.save(ignore_permissions=True)
		out[name] = doc.name
	return out


def _seed_products(cats: dict[str, str], inds: dict[str, str], overwrite: bool = False):
	uom = _ensure_uom("Nos")
	auto_ind = inds["Automotive Industry"]
	aero_ind = inds["Aerospace Industry"]
	mold_ind = inds["Mold and Die"]

	products = [
		# PCD (5)
		("MC-PCD-001", "PCD Reamer", "PCD - Poly-Crystalline Diamond", "PCD", 3.0, 32.0, "/files/matcut_media/p06_img01_431x431.jpeg", 1,
		 "High-precision Poly-Crystalline Diamond reamer for non-ferrous and automotive bore finishing.",
		 [("Material", "PCD (Poly-Crystalline Diamond)", "", 1), ("Diameter Range", "3.0 - 32.0", "mm", 2), ("Application", "High-speed bore finishing", "", 3)],
		 [auto_ind, aero_ind]),
		("MC-PCD-002", "PCD Inserts", "PCD - Poly-Crystalline Diamond", "PCD", 0.0, 0.0, "/files/matcut_media/p06_img03_472x446.jpeg", 1,
		 "Brazed and indexable PCD inserts for aluminium, composites, and non-ferrous turning.",
		 [("Material", "PCD", "", 1), ("Edge Preparation", "Laser / Wire-Cut Ground", "", 2)],
		 [auto_ind, aero_ind]),
		("MC-PCD-003", "PCD Endmill", "PCD - Poly-Crystalline Diamond", "PCD", 2.0, 25.0, "/files/matcut_media/p06_pcd_endmill.png", 1,
		 "Precision PCD endmill for high-RPM milling of aluminium alloys and abrasive composites.",
		 [("Material", "PCD", "", 1), ("Diameter Range", "2.0 - 25.0", "mm", 2)],
		 [auto_ind, aero_ind]),
		("MC-PCD-004", "PCD Drills", "PCD - Poly-Crystalline Diamond", "PCD", 2.0, 20.0, "/files/matcut_media/p06_img06_479x314.jpeg", 0,
		 "Long-life PCD drills engineered for CFRP, aluminium-silicon, and non-ferrous drilling.",
		 [("Material", "PCD", "", 1), ("Diameter Range", "2.0 - 20.0", "mm", 2)],
		 [aero_ind, auto_ind]),
		("MC-PCD-005", "VSR-Bite (PCD)", "PCD - Poly-Crystalline Diamond", "PCD", 0.0, 0.0, "/files/matcut_media/p06_img12_379x261.jpeg", 0,
		 "Precision VSR-Bite PCD tooling for specialized grooving and facing operations.",
		 [("Material", "PCD", "", 1), ("Grade", "Fine Grain Diamond", "", 2)],
		 [auto_ind]),
		# Solid Carbide (3)
		("MC-SC-001", "Solid Carbide Drills", "Solid Carbide", "Solid Carbide", 0.1, 25.0, "/files/matcut_media/p07_img01_883x542.jpeg", 1,
		 "Micro to standard Solid Carbide drills covering 0.1 mm to 25 mm diameter range.",
		 [("Material", "Solid Carbide", "", 1), ("Min Diameter", "0.1", "mm", 2), ("Max Diameter", "25.0", "mm", 3)],
		 [auto_ind, aero_ind, inds["Medical Commercial"]]),
		("MC-SC-002", "Solid Carbide Endmills", "Solid Carbide", "Solid Carbide", 0.2, 25.0, "/files/matcut_media/p08_img01_878x552.jpeg", 1,
		 "5-axis CNC ground Solid Carbide endmills from 0.2 mm to 25 mm diameter.",
		 [("Material", "Solid Carbide", "", 1), ("Min Diameter", "0.2", "mm", 2), ("Max Diameter", "25.0", "mm", 3)],
		 [auto_ind, mold_ind]),
		("MC-SC-003", "Solid Carbide Dovetail & T-Slot Cutter", "Solid Carbide", "Solid Carbide", 0.5, 25.0, "/files/matcut_media/p09_img01_900x562.jpeg", 0,
		 "Precision Solid Carbide dovetail and T-slot cutters from 0.5 mm to 25 mm diameter.",
		 [("Material", "Solid Carbide", "", 1), ("Min Diameter", "0.5", "mm", 2), ("Max Diameter", "25.0", "mm", 3)],
		 [mold_ind, auto_ind]),
		# HSS (7)
		("MC-HSS-001", "HSS Drill", "HSS - High Speed Steel", "HSS", 1.0, 32.0, "/files/matcut_media/p10_img01_274x64.jpeg", 0,
		 "Precision ground High Speed Steel drills for general and industrial machining.",
		 [("Material", "HSS", "", 1), ("Diameter Range", "1.0 - 32.0", "mm", 2)],
		 [auto_ind, inds["Agriculture Sector"]]),
		("MC-HSS-002", "HSS End Mill", "HSS - High Speed Steel", "HSS", 2.0, 40.0, "/files/matcut_media/p10_img03_282x106.jpeg", 0,
		 "High Speed Steel end mills for slotting, profiling, and heavy roughing.",
		 [("Material", "HSS", "", 1), ("Diameter Range", "2.0 - 40.0", "mm", 2)],
		 [mold_ind]),
		("MC-HSS-003", "HSS Reamer", "HSS - High Speed Steel", "HSS", 2.0, 35.0, "/files/matcut_media/p10_img04_620x210.jpeg", 0,
		 "Straight and helical flute HSS reamers for accurate hole sizing.",
		 [("Material", "HSS", "", 1), ("Diameter Range", "2.0 - 35.0", "mm", 2)],
		 [auto_ind]),
		("MC-HSS-004", "Center Drill", "HSS - High Speed Steel", "HSS", 1.0, 10.0, "/files/matcut_media/p10_img05_266x200.jpeg", 0,
		 "Standard and custom HSS center drills for accurate workpiece centering.",
		 [("Material", "HSS", "", 1), ("Point Angle", "60", "deg", 2)],
		 [auto_ind]),
		("MC-HSS-005", "Woodruff Cutter", "HSS - High Speed Steel", "HSS", 10.0, 50.0, "/files/matcut_media/p10_img06_244x247.jpeg", 0,
		 "HSS Woodruff keyseat cutters for precision shaft keyways.",
		 [("Material", "HSS", "", 1), ("Diameter Range", "10.0 - 50.0", "mm", 2)],
		 [auto_ind, inds["Agriculture Sector"]]),
		("MC-HSS-006", "Trepanning Cutter", "HSS - High Speed Steel", "HSS", 15.0, 100.0, "/files/matcut_media/p10_img07_349x159.jpeg", 0,
		 "Heavy-duty HSS trepanning cutters for large-diameter annular hole cutting.",
		 [("Material", "HSS", "", 1), ("Diameter Range", "15.0 - 100.0", "mm", 2)],
		 [inds["Energy Sector"]]),
		("MC-HSS-007", "Side Face Cutter", "HSS - High Speed Steel", "HSS", 40.0, 160.0, "/files/matcut_media/p10_img12_313x303.jpeg", 0,
		 "Staggered-tooth and straight-tooth HSS side and face milling cutters.",
		 [("Material", "HSS", "", 1), ("Diameter Range", "40.0 - 160.0", "mm", 2)],
		 [auto_ind]),
		# CBN (3)
		("MC-CBN-001", "CBN Insert", "CBN - Cubic Boron Nitride", "CBN", 0.0, 0.0, "/files/matcut_media/p11_img01_357x253.jpeg", 1,
		 "Cubic Boron Nitride inserts for hard turning of hardened steels and cast iron.",
		 [("Material", "CBN", "", 1), ("Workpiece Hardness", "45 - 68", "HRC", 2)],
		 [auto_ind, inds["Defence Sector"]]),
		("MC-CBN-002", "VSR Bite (CBN)", "CBN - Cubic Boron Nitride", "CBN", 0.0, 0.0, "/files/matcut_media/p11_img03_234x166.jpeg", 0,
		 "Precision VSR Bite CBN tools for hardened steel grooving and finishing.",
		 [("Material", "CBN", "", 1)],
		 [auto_ind]),
		("MC-CBN-003", "CBN Reamer", "CBN - Cubic Boron Nitride", "CBN", 4.0, 30.0, "/files/matcut_media/p11_img02_313x254.jpeg", 0,
		 "High-precision CBN reamers for hardened ferrous bore finishing.",
		 [("Material", "CBN", "", 1), ("Diameter Range", "4.0 - 30.0", "mm", 2)],
		 [auto_ind]),
		# CT Brazed Tools (1)
		("MC-CT-001", "Brazed Carbide Tip", "CT Brazed Tools", "Brazed Carbide", 0.0, 0.0, "/files/matcut_media/p12_img01_499x332.jpeg", 0,
		 "Custom brazed carbide tip tools for turning, boring, and special form profiles.",
		 [("Material", "Carbide Tipped (Brazed)", "", 1)],
		 [auto_ind, inds["Agriculture Sector"]]),
		# Tool Holder & Cutter (3)
		("MC-TH-001", "Indexable Tool Holder (Shop Grade)", "Tool Holder & Cutter", "Alloy Steel", 0.0, 0.0, "/files/matcut_media/p13_img01_522x313.jpeg", 1,
		 "Precision-machined indexable tool holders manufactured on 5-axis VMC.",
		 [("Material", "Hardened Alloy Steel", "", 1), ("Machining", "5-Axis CNC VMC", "", 2)],
		 [auto_ind, mold_ind]),
		("MC-TH-002", "Special Tools & Boring Bar", "Tool Holder & Cutter", "Alloy Steel / Carbide", 6.0, 80.0, "/files/matcut_media/p13_img02_473x312.jpeg", 0,
		 "Custom special tools and rigid boring bars engineered to customer part drawings.",
		 [("Diameter Range", "6.0 - 80.0", "mm", 1)],
		 [auto_ind, aero_ind]),
		("MC-TH-003", "Cutting Tool Holder", "Tool Holder & Cutter", "Alloy Steel", 0.0, 0.0, "/files/matcut_media/p13_img03_576x310.jpeg", 0,
		 "High-rigidity cutting tool holders for CNC milling and turning centers.",
		 [("Runout Tolerance", "< 0.005", "mm", 1)],
		 [auto_ind]),
		# Special Gauges (2)
		("MC-SG-001", "Precision Special Gauges (Custom Manufactured)", "Special Gauges", "Tool Steel / Carbide", 0.0, 0.0, "/files/matcut_media/p29_img01_960x1280.jpeg", 1,
		 "Custom-manufactured special gauges verified on ZOLLER and Nikon optical metrology.",
		 [("Verification", "ZOLLER smartCheck & Nikon Profile Projector", "", 1)],
		 [auto_ind, aero_ind, inds["Defence Sector"]]),
		("MC-SG-002", "Go / No-Go Plug & Ring Gauges", "Special Gauges", "Carbide / Tool Steel", 1.0, 150.0, "/files/matcut_media/p29_img03_697x709.jpeg", 0,
		 "High-wear carbide and tool steel Go/No-Go plug and ring gauges for production QC.",
		 [("Diameter Range", "1.0 - 150.0", "mm", 1)],
		 [auto_ind]),
		# Jigs and Fixtures (1)
		("MC-JF-001", "Custom Machining Jigs & Fixtures", "Jigs and Fixtures", "Tool Steel / Alloy", 0.0, 0.0, "/files/matcut_media/p27_img01_656x437.jpeg", 1,
		 "Custom machining jigs and fixtures designed for production line automation and repeatability.",
		 [("Application", "Production Line Automation & CNC Clamping", "", 1)],
		 [auto_ind, inds["Energy Sector"]]),
	]

	for code, name, cat_name, material, min_d, max_d, img, featured, summary, specs, ind_list in products:
		cat_docname = cats[cat_name]
		if frappe.db.exists("Item", code) and not overwrite:
			continue
		if not frappe.db.exists("Item", code):
			item = frappe.new_doc("Item")
			item.item_code = code
			item.item_name = name
			item.item_group = cat_name
			item.stock_uom = uom
			item.is_stock_item = 0
		else:
			item = frappe.get_doc("Item", code)
			item.item_name = name
			item.item_group = cat_name

		item.description = summary
		item.image = img
		item.matcut_publish = 1
		item.matcut_category = cat_docname
		item.matcut_min_dia = min_d
		item.matcut_max_dia = max_d

		item.set("matcut_specs", [])
		for p, v, u, s_ord in specs:
			item.append("matcut_specs", {"parameter": p, "value": v, "unit": u, "sort_order": s_ord})

		item.set("matcut_industries", [])
		for ind in ind_list:
			item.append("matcut_industries", {"industry": ind})

		item.save(ignore_permissions=True)

		# Enrich Matcut Product fields not on standard Item
		mp_name = frappe.db.get_value("Matcut Product", {"item_code": code}, "name")
		if mp_name:
			frappe.db.set_value(
				"Matcut Product",
				mp_name,
				{
					"tool_material": material,
					"is_featured": featured,
					"primary_image": img,
				},
			)


def _seed_services(overwrite: bool = False):
	services = [
		{
			"service_name": "Re-lapping",
			"slug": "re-lapping",
			"summary": "Precision lapping process to restore ultra-smooth surface finish and razor-sharp cutting edges.",
			"primary_image": "/files/matcut_media/p14_img01_618x389.jpeg",
			"process_diagram_image": "/files/matcut_media/p14_img02_938x426.jpeg",
			"display_order": 1,
			"steps": [
				(1, "Surface Conditioning & Slurry Prep", "Precision lapping plate prepared with free rolling particles and controlled abrasive slurry.", "/files/matcut_media/p14_img02_938x426.jpeg"),
				(2, "Workpiece & Conditional Ring Alignment", "Workpiece positioned within conditional rings for uniform flatness and edge geometry.", None),
				(3, "Embedded Charged Particle Finishing", "Embedded charged particles achieve mirror-grade cutting edge finish and dimensional accuracy.", None),
			],
		},
		{
			"service_name": "Re-tipping",
			"slug": "re-tipping",
			"summary": "3-stage PCD & CBN re-tipping process to restore worn tools to OEM geometry at reduced cost.",
			"primary_image": "/files/matcut_media/p14_img04_549x510.jpeg",
			"process_diagram_image": "/files/matcut_media/p14_img05_636x209.jpeg",
			"display_order": 2,
			"steps": [
				(1, "A - Used Tip Inspection", "Incoming inspection of worn PCD/CBN tool body, pocket integrity, and runout.", None),
				(2, "B - Worn Tip Removed", "Controlled thermal de-brazing and precision pocket cleaning.", None),
				(3, "C - New Tip Brazed & Precision Ground", "Fresh PCD/CBN blank brazed and CNC ground + inspected on ZOLLER smartCheck.", "/files/matcut_media/p14_img05_636x209.jpeg"),
			],
		},
		{
			"service_name": "Re-grinding",
			"slug": "re-grinding",
			"summary": "5-axis CNC tool & cutter re-grinding to restore original flute geometry and cutting edge life.",
			"primary_image": "/files/matcut_media/p14_img06_708x274.jpeg",
			"process_diagram_image": "/files/matcut_media/p14_img03_300x168.jpeg",
			"display_order": 3,
			"steps": [
				(1, "Incoming Tool Metrology", "Measure wear, concentricity, and flute geometry before re-grinding.", None),
				(2, "5-Axis CNC Re-grinding", "Precision re-grinding on ANCA MX5 Linear, Rollomatic, or EWAG RS15.", None),
				(3, "Final Optical QC Sign-off", "100% dimensional verification on ZOLLER smartCheck 450 & Nikon microscope.", None),
			],
		},
	]
	for s in services:
		slug = s["slug"]
		if frappe.db.exists("Matcut Service", slug) and not overwrite:
			continue
		doc = (
			frappe.get_doc("Matcut Service", slug)
			if frappe.db.exists("Matcut Service", slug)
			else frappe.new_doc("Matcut Service")
		)
		doc.service_name = s["service_name"]
		doc.slug = slug
		doc.summary = s["summary"]
		doc.primary_image = s["primary_image"]
		doc.process_diagram_image = s["process_diagram_image"]
		doc.display_order = s["display_order"]
		doc.is_published = 1
		doc.set("steps", [])
		for step_no, title, detail, img in s["steps"]:
			doc.append("steps", {"step_no": step_no, "title": title, "detail": detail, "image": img})
		doc.save(ignore_permissions=True)


def _seed_departments_and_machines(overwrite: bool = False):
	depts = [
		("PCD Department", "6 Machines", "/files/matcut_media/p18_img01_640x731.jpeg", 1,
		 "Wire-cut EDM, surface, cylindrical, and precision PCD/CBN tool grinding infrastructure."),
		("Carbide Section", "8 Machine Lines", "/files/matcut_media/p23_img01_598x724.jpeg", 2,
		 "Multi-axis CNC tool & cutter grinders including ANCA MX5 Linear, Rollomatic, Widma, and CNC TGT."),
		("Tool Holder Section", "2 Machines", "/files/matcut_media/p27_img01_656x437.jpeg", 3,
		 "5-Axis Vertical Machining Centre (BFW Agni+ BMV 45 TC 24) and Universal Milling."),
		("Gauges & Fixtures Section", "Dedicated Facility", "/files/matcut_media/p29_img01_960x1280.jpeg", 4,
		 "Dedicated facility equipped with all-new precision machinery for Special Gauges, Jigs, Fixtures, and Production Line Automation."),
		("Quality Check Lab", "10 Inspection Systems", "/files/matcut_media/p30_img01_690x960.jpeg", 5,
		 "ISO 9001:2015 metrology lab featuring ZOLLER smartCheck 450, Nikon optical systems, Keyence micrometers, and laser marking."),
	]
	dept_map = {}
	for name, cnt, img, order, summary in depts:
		slug = slugify(name)
		if frappe.db.exists("Matcut Department", slug) and not overwrite:
			dept_map[name] = slug
			continue
		doc = (
			frappe.get_doc("Matcut Department", slug)
			if frappe.db.exists("Matcut Department", slug)
			else frappe.new_doc("Matcut Department")
		)
		doc.update({
			"department_name": name,
			"slug": slug,
			"machine_count_label": cnt,
			"banner_image": img,
			"display_order": order,
			"summary": summary,
			"is_published": 1,
		})
		doc.save(ignore_permissions=True)
		dept_map[name] = doc.name

	machines = [
		# PCD Department (1-6)
		("FANUC ROBOCUT Alpha-C400iB", "PCD Department", "FANUC", "Alpha-C400iB", "Japan", 1, "",
		 "High Precision Wire Cut Machine for cutting PCD & CBN blanks as per profile.",
		 "/files/matcut_media/p18_img01_640x731.jpeg", 1,
		 [("Controller", "FANUC Series 31i-WB", "", 1), ("Wire Size", "0.2", "mm", 2), ("Features", "AWF2 Auto Wire Feeding, Submerged 5-Axis", "", 3)]),
		("Sparkonix EDM", "PCD Department", "Sparkonix", "EDM Drill", "India", 1, "",
		 "EDM Drilling with deformation-free stability & accuracy.",
		 "/files/matcut_media/p19_img01_640x720.jpeg", 2,
		 [("Electrode Pipe Dia", "0.3 - 3.0", "mm", 1), ("Max Drilling Depth", "300", "mm", 2), ("Shut Height", "80", "mm", 3)]),
		("Okamoto ACC-450DXA", "PCD Department", "Okamoto", "ACC-450DXA", "Japan", 1, "",
		 "Tight Tolerance Surface Grinder for precision flat grinding.",
		 "/files/matcut_media/p20_img01_640x720.jpeg", 3,
		 [("Table Size", "450 x 150", "mm", 1), ("Control", "Full Automatic 3-Axes", "", 2), ("Power", "415V, 50Hz, 3PH AC", "", 3)]),
		("Micrometric GCE/U350", "PCD Department", "Micrometric", "GCE/U350", "India", 1, "",
		 "Precision Cylindrical Grinding Machine.",
		 "/files/matcut_media/p21_img01_640x720.jpeg", 4,
		 [("Swing Dia", "350", "mm", 1), ("Admit Between Centres", "500/800/1200 (ABC 630)", "mm", 2), ("Max Wheel x Width", "400(500) x 50(80)", "mm", 3), ("Wheel Surface Speed", "33(45)", "m/sec", 4), ("OD / ID Range", "6 - 160 OD / 6 - 140 ID", "mm", 5)]),
		("EWAG RS15", "PCD Department", "EWAG", "RS15", "Switzerland", 1, "",
		 "Precision PCD Tool Grinding.", "/files/matcut_media/machines/ewag_rs15.jpg", 5,
		 [("Origin", "Switzerland", "", 1)]),
		("OD Grinding Machine", "PCD Department", "Standard", "OD Grinder", "", 1, "",
		 "Outer diameter precision grinding in PCD Department.", "/files/matcut_media/machines/od_grinding_machine.jpg", 6, []),

		# Carbide Section (7-14)
		("ANCA MX5 Linear", "Carbide Section", "ANCA", "MX5 Linear", "Australia", 2, "152429",
		 "CNC Tool & Cutter Grinder with Robocut Accessories (Facet, Radial relief, Multi-facet drill points, Multiple flutes).",
		 "/files/matcut_media/p23_img01_598x724.jpeg", 7,
		 [("Serial No", "152429", "", 1), ("Accessories", "Robocut Accessories", "", 2), ("Capabilities", "Facet, Radial relief, Multi-facet, Multiple flutes", "", 3)]),
		("Rollomatic CNC Grinding Machine", "Carbide Section", "Rollomatic", "CNC Grinder", "Switzerland", 4, "",
		 "High-precision Swiss CNC tool grinding.", "/files/matcut_media/machines/rollomatic_cnc_grinder.jpg", 8, [("Quantity", "4", "Units", 1)]),
		("Widma CNC Grinding Machine", "Carbide Section", "Widma", "CNC Grinder", "India", 1, "",
		 "CNC tool and cutter grinding in Carbide Section.", "/files/matcut_media/machines/widma_cnc_grinder.jpg", 9, []),
		("CNC TGT 6-Axis Genius", "Carbide Section", "TGT", "6-Axis Genius", "", 1, "",
		 "6-Axis CNC tool grinding.",
		 "/files/matcut_media/p24_img01_640x720.jpeg", 10,
		 [("Control", "6-Axis CNC", "", 1), ("Diameter Range", "2 - 55", "mm", 2)]),
		("Micrometric GCU 350x500 & ECO 200 E", "Carbide Section", "Micrometric", "GCU 350x500 / ECO 200 E", "India", 1, "",
		 "Precision cylindrical grinding for carbide blanks and shanks.",
		 "/files/matcut_media/p25_img01_580x353.jpeg", 11,
		 [("Min OD / ID", "6 / 6", "mm", 1), ("Max ID / OD", "140 / 160", "mm", 2), ("ABC", "630", "mm", 3)]),
		("Koebau Multimat Centerless Grinding Machine", "Carbide Section", "Koebau", "Multimat", "Germany", 1, "",
		 "Precision centerless grinding for carbide rods and blanks.",
		 "/files/matcut_media/p26_img01_640x377.jpeg", 12,
		 [("Length Range", "50 - 300", "mm", 1)]),
		("Machinnomation Parting Semiautomatic", "Carbide Section", "Machinnomation", "Semiautomatic", "", 1, "",
		 "Semiautomatic carbide rod parting machine.",
		 "/files/matcut_media/p26_img02_572x343.jpeg", 13,
		 [("Diameter Range", "1.0 - 50", "mm", 1), ("Length Range", "5 - 300", "mm", 2)]),
		("Optical Profile Grinder", "Carbide Section", "Standard", "Optical Profile", "", 1, "",
		 "Precision optical profile grinding.", "/files/matcut_media/machines/optical_profile_grinder.jpg", 14, []),

		# Tool Holder Section (15-16)
		("BFW Agni+ BMV 45 TC 24 (5-Axis VMC)", "Tool Holder Section", "BFW", "Agni+ BMV 45 TC 24", "India", 1, "",
		 "5-Axis Vertical Machining Centre with U Cam 5-axis rotary table.",
		 "/files/matcut_media/p27_img01_656x437.jpeg", 15,
		 [("5-Axis Rotary Make", "U Cam", "", 1), ("Table Size", "800 x 500", "mm", 2), ("X-Axis Travel", "600", "mm", 3), ("Y-Axis Travel", "500", "mm", 4), ("Z-Axis Travel", "500", "mm", 5), ("A-Axis", "360", "Degrees", 6), ("B-Axis", "-90 to +15", "Degrees", 7)]),
		("Bharat Fritz Werner (BFW) Universal Milling Machine", "Tool Holder Section", "BFW", "Universal Milling", "India", 1, "",
		 "Universal milling machine for tool holder and fixture bodies.", "/files/matcut_media/machines/bfw_universal_milling.jpg", 16, []),

		# Quality Check Lab (17-26)
		("ZOLLER smartCheck 450", "Quality Check Lab", "ZOLLER", "smartCheck 450", "Germany", 1, "",
		 "Universal tool inspection, presetting & high-precision measurement.",
		 "/files/matcut_media/p30_img02_850x960.jpeg", 17,
		 [("Application", "Universal tool inspection & presetting", "", 1)]),
		("DynaScan Horizontal Profile Projector", "Quality Check Lab", "DynaScan", "Horizontal", "India", 1, "",
		 "Optical horizontal profile inspection.", "/files/matcut_media/p29_img01_960x1280.jpeg", 18, []),
		("Nikon Profile Projector", "Quality Check Lab", "Nikon", "Profile Projector", "Japan", 1, "",
		 "Precision optical profile measurement.", "", 19, []),
		("Nikon E-Max", "Quality Check Lab", "Nikon", "E-Max", "Japan", 1, "",
		 "Optical measurement system.", "/files/matcut_media/p29_img03_697x709.jpeg", 20, []),
		("Nikon Measuring Microscope", "Quality Check Lab", "Nikon", "Measuring Microscope", "Japan", 1, "",
		 "High-magnification cutting edge inspection.", "/files/matcut_media/p30_img01_690x960.jpeg", 21, []),
		("Keyence Optical Micrometer Suite", "Quality Check Lab", "Keyence", "LS-7601 / LS-7070M / LS-C3A / LS-C3AM / LS-H1W CCD", "Japan", 1, "",
		 "High-speed optical laser micrometer suite.", "", 22,
		 [("Models", "LS-7601, LS-7070M, LS-C3A, LS-C3AM, LS-H1W CCD", "", 1)]),
		("Angel Fibre Laser Marking Machine", "Quality Check Lab", "Angel Machines", "Fibre Laser", "India", 1, "",
		 "Permanent precision tool marking & traceability.", "/files/matcut_media/p29_img02_728x960.jpeg", 23, []),
		("Dial & Carbide Slip Gauge Set", "Quality Check Lab", "Standard", "Slip Gauge Set", "", 1, "",
		 "Dimensional verification.", "/files/matcut_media/machines/slip_gauge_set.jpg", 24, []),
		("Bench Center", "Quality Check Lab", "Standard", "Bench Center", "", 1, "",
		 "Runout and concentricity inspection.", "/files/matcut_media/p30_img04_585x469.jpeg", 25, []),
		("Hardness Tester", "Quality Check Lab", "Standard", "Hardness Tester", "", 1, "",
		 "Material and carbide/HSS hardness validation.", "/files/matcut_media/p30_img03_248x172.jpeg", 26, []),
	]

	for m_name, dept, make, model, origin, qty, serial, app, photo, order, specs in machines:
		existing = frappe.db.get_value("Matcut Machine", {"machine_name": m_name}, "name")
		if existing and not overwrite:
			continue
		doc = frappe.get_doc("Matcut Machine", existing) if existing else frappe.new_doc("Matcut Machine")
		doc.update({
			"machine_name": m_name,
			"department": dept_map[dept],
			"make": make,
			"model": model,
			"origin_country": origin,
			"quantity": qty,
			"serial_number": serial,
			"application": app,
			"photo": photo,
			"display_order": order,
			"is_published": 1,
		})
		doc.set("specs", [])
		for p, v, u, s_ord in specs:
			doc.append("specs", {"parameter": p, "value": v, "unit": u, "sort_order": s_ord})
		doc.save(ignore_permissions=True)


def _ensure_client_logos() -> dict[str, str]:
	site_clients_dir = frappe.get_site_path("public", "files", "matcut_media", "clients")
	os.makedirs(site_clients_dir, exist_ok=True)
	manifest_path = os.path.join(LOCAL_LOGOS_DIR, "manifest.json")

	if os.path.exists(manifest_path):
		with open(manifest_path) as fp:
			rows = json.load(fp)
		for row in rows:
			src = os.path.join(LOCAL_LOGOS_DIR, row["filename"])
			dst = os.path.join(site_clients_dir, row["filename"])
			if os.path.exists(src):
				shutil.copy2(src, dst)
	else:
		rows = fetch_and_sync_logos(site_clients_dir=site_clients_dir)

	return {row["client_name"]: row["file_url"] for row in rows}


def _seed_clients(inds: dict[str, str], overwrite: bool = False):
	logo_map = _ensure_client_logos()
	clients = [
		("HL Mando", "Automotive Industry"),
		("Tata Electronics", "Automotive Industry"),
		("Salcomp", "Small Part Machining"),
		("PMI Engineering", "Automotive Industry"),
		("Eaton", "Energy Sector"),
		("ZF Rane", "Automotive Industry"),
		("Delphi TVS", "Automotive Industry"),
		("SFL", "Automotive Industry"),
		("PSA Avtec", "Automotive Industry"),
		("Yamaha", "Automotive Industry"),
		("Titan Aerospace", "Aerospace Industry"),
	]
	for idx, (name, ind_name) in enumerate(clients, start=1):
		if frappe.db.exists("Matcut Client", name) and not overwrite:
			continue
		doc = (
			frappe.get_doc("Matcut Client", name)
			if frappe.db.exists("Matcut Client", name)
			else frappe.new_doc("Matcut Client")
		)
		doc.update({
			"client_name": name,
			"logo": logo_map.get(name, ""),
			"industry": inds.get(ind_name),
			"display_order": idx,
			"is_published": 1,
		})
		doc.save(ignore_permissions=True)


def run(overwrite: int = 0):
	"""Idempotent seed script for MAT-CUT SOLUTIONS (non-destructive by default)."""
	is_overwrite = bool(frappe.utils.cint(overwrite))
	media_dir = frappe.get_site_path("public", "files", "matcut_media")
	media_res = extract_pdf_media(out_dir=media_dir)
	hero_src = os.path.join(os.path.dirname(LOCAL_LOGOS_DIR), "hero_tools_studio.jpg")
	if os.path.exists(hero_src):
		shutil.copy2(hero_src, os.path.join(media_dir, "hero_tools_studio.jpg"))
	machines_src = os.path.join(os.path.dirname(LOCAL_LOGOS_DIR), "machines")
	if os.path.isdir(machines_src):
		machines_dst = os.path.join(media_dir, "machines")
		os.makedirs(machines_dst, exist_ok=True)
		for fname in os.listdir(machines_src):
			shutil.copy2(os.path.join(machines_src, fname), os.path.join(machines_dst, fname))

	_seed_website_settings(overwrite=is_overwrite)
	_seed_hero_banners(overwrite=is_overwrite)
	_seed_highlights(overwrite=is_overwrite)
	inds = _seed_industries(overwrite=is_overwrite)
	cats = _seed_categories(overwrite=is_overwrite)
	_seed_products(cats, inds, overwrite=is_overwrite)
	_seed_services(overwrite=is_overwrite)
	_seed_departments_and_machines(overwrite=is_overwrite)
	_seed_clients(inds, overwrite=is_overwrite)

	clear_catalog_cache()
	frappe.db.commit()
	return {
		"status": "ok",
		"overwrite": is_overwrite,
		"extracted_images": media_res["count"],
	}


def seed_all(overwrite: int = 0):
	"""Alias for run(overwrite=...)."""
	return run(overwrite=overwrite)
