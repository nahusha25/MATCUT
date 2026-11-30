# MAT-CUT SOLUTIONS (matcut_web) — Project Specification

## 1. Overview & Reference UX
- Company: MAT-CUT SOLUTIONS (Founded 2006 as SV Tools; renamed MAT-CUT SOLUTIONS in 2021).
- Certification & Scale: ISO 9001:2015 certified; ~1,000 products; ~2,600 customers; 60–70 employees; 23+ states; ~20 Cr INR plant/machinery investment; 1,750 sq.mtr construction / 28,500 sq.ft RCC area.
- Reference UX (cutmac.com): Industrial B2B catalogue with top utility bar, hero banner, trust metrics, filterable product catalogue (category, diameter, industry, search), product detail specs & datasheet download, side-by-side spec compare, shortlist/wishlist multi-item RFQ, machinery & quality lab directory, services, industries served, client marquee, and technical downloads.

## 2. Custom DocTypes (Module: Matcut Web)
1. Matcut Website Settings (Single): Company tagline, hero slides (child table), stats counters, ISO badge/certificate PDF, phone, WhatsApp, email, factory address, social links.
2. Matcut Product Category: category_name, slug (unique), item_group (Link: Item Group), short_description, banner_image, display_order, is_published.
3. Matcut Product: product_name, slug (unique), item_code (Link: Item), category (Link: Matcut Product Category), short_summary, full_description, primary_image, datasheet_pdf, min_diameter_mm (Float), max_diameter_mm (Float), moq, lead_time, is_featured (Check), is_published (Check), plus child tables:
   - Matcut Product Spec (parameter, value, unit, sort_order)
   - Matcut Product Image (image, caption)
   - Matcut Product Industry (industry Link: Matcut Industry)
4. Matcut Service: service_name (Re-lapping, Re-tipping, Re-grinding), slug, summary, description, before_after_image, process_steps (child table: step_no, title, detail, image), is_published.
5. Matcut Machine: machine_name, department (Select: PCD Department, Carbide Section, Tool Holder Section, Quality Check), make, model, photo, application, specs (child table: parameter, value, unit), display_order, is_published.
6. Matcut Industry: industry_name, slug, summary, banner_image, display_order, is_published.
7. Matcut Client: client_name, logo, industry (Link: Matcut Industry), display_order, is_published.
8. Matcut Download: title, doc_type (Select: Product Datasheet, General Catalogue, ISO Certificate, Technical Guide), file, category (Link: Matcut Product Category), product (Link: Matcut Product), is_published.
9. Matcut Quote Request: request_type (Select: Product RFQ, Wishlist Batch RFQ, Contact an Engineer, Service Inquiry), contact_name, company_name, email, phone, city_state, message, drawing_attachment (Attach), items (child table: product Link, item_code, quantity, notes), lead (Link: Lead), status (Select: New, Lead Created, Quoted, Closed).
10. Matcut Catalog Sync Rule: Enables zero-code publishing of any future custom product DocType:
    - rule_name, source_doctype (Link: DocType), enabled (Check), published_field, category_label, title_field, slug_field, summary_field, image_field, datasheet_field, specs_child_table, specs_param_col, specs_value_col, specs_unit_col.

## 3. ERPNext Integration & Auto-Sync
- Custom Fields on Item: matcut_publish (Check), matcut_category (Link: Matcut Product Category), matcut_min_dia (Float), matcut_max_dia (Float), matcut_datasheet (Attach), matcut_specs (Table: Matcut Product Spec), matcut_industries (Table: Matcut Product Industry).
- doc_events in hooks.py:
  - Item (after_insert, on_update, on_trash): Upserts/unpublishes Matcut Product and clears catalog cache.
  - Item Group (on_update): Syncs linked Matcut Product Category.
  - Wildcard "*" (after_insert, on_update, on_trash): Checks if doc.doctype is registered in Matcut Catalog Sync Rule; if active, invalidates matcut_catalog_v1 Redis cache.
- Matcut Quote Request (after_insert): Creates an ERPNext Lead automatically with contact info, requested items summary, and attached drawing link.

## 4. Seed Data (matcut_web/setup/seed.py)
- Categories (8): PCD - Poly-Crystalline Diamond, Solid Carbide, HSS - High Speed Steel, CBN - Cubic Boron Nitride, CT Brazed Tools, Tool Holder & Cutter, Special Gauges, Jigs and Fixtures.
- Sample Products: PCD Reamer, PCD Inserts, PCD Endmill, PCD Drills, VSR-Bite; Solid Carbide Drills (0.1-25mm), Solid Carbide Endmills (0.2-25mm), Solid Carbide Dovetail & T-Slot Cutter (0.5-25mm); HSS Drill, HSS End Mill, HSS Reamer, Center Drill, Woodruff Cutter, Trepanning Cutter, Side Face Cutter; CBN Insert, VSR Bite (CBN), CBN Reamer; Brazed Carbide Tip; Indexable Tool Holder, Special Tools & Boring Bar, Cutting Tool Holder, Indexable Tool Holders Shop Grade.
- Services (3): Re-lapping, Re-tipping (Used Tip -> Tip Removed -> New Tip), Re-grinding.
- Industries (7): Automotive Industry, Defence Sector, Aerospace Industry, Energy Sector, Jewellery Products, Medical Commercial, Agriculture Sector.
- Machinery & QC:
  - PCD Department: FANUC ROBOCUT Alpha-C400iB (0.2mm wire, 5-axis AWF2), Sparkonix EDM (0.3-3.0mm pipe, 300mm depth), Okamoto ACC-450DXA Surface Grinder (450x150mm, 3-axis), Micrometric GCE/U350 Cylindrical Grinder (350mm swing, 630mm ABC).
  - Carbide Section: CNC ANCA MX5 Linear (2), Rollomatic Machine (4), Widma (1), CNC TGT 6-Axis Genius (2-55mm), Micrometric GCU 350x500 & ECO 200 E, Koebau Multimat Centerless Grinder (50-300mm), Machinnomation Semiautomatic Parting Machine (1.0-50mm).
  - Tool Holder Section: BFW Agni+ BMV 45 TC 24 (5-Axis VMC, U Cam, 800x500mm table, X600/Y500/Z500, A360 deg, B-90/+15 deg).
  - Quality Check: Zoller smartCheck 450, DynaScan Horizontal Profile Projector, Nikon Profile Projector, Nikon E-Max, Nikon Measuring Microscope, Dial & Carbide Slip Gauge, Angel Fibre Laser Marking Machine, Keyence (LS-7601, LS-7070M, LS-C3A, LS-C3AM, LS-H1W CCD), Bench Center, Hardness Tester.
- Major Customers (11): HL Mando, Tata Electronics, Salcomp, PMI Engineering, Eaton, ZF Rane, Delphi TVS, SFL, PSA Avtec, Yamaha, Titan Aerospace.
