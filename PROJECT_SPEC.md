# MAT-CUT SOLUTIONS (matcut_web) — Master Client Specification

## 1. Company Profile & Reference UX
- Legal / Brand Name: MAT-CUT SOLUTIONS (Founded in 2006 as SV Tools; renamed MAT-CUT SOLUTIONS in 2021).
- Certification: ISO 9001:2015 certified standardized management system.
- Core Guarantee: All services and products provided are always sold as advertised, backed by technical support.
- Plant & Infrastructure: Approx. 20 Cr INR invested in plant installation, building infrastructure, and machinery; 1,750 sq.mtr construction area / 28,500 sq.ft RCC construction area; all-new machines installed across PCD, Carbide & Tool Holder, Gauges, and Fixture sections.
- Key Metrics: Founded 2006 | ~1,000 Products | ~2,600 Customers | 60-70 Employees | Over 23 States | Revenue 50-80 Lakh/month (SEED AS is_published = 0 / HIDDEN BY DEFAULT).
- Contact Details: Leave address, phone, WhatsApp, email, and map embed URL BLANK in Matcut Website Settings for now. Frontend must cleanly hide any blank contact field until populated in Desk.
- Reference UX (cutmac.com): Industrial B2B catalogue (top utility bar, brand header + mega-menu, hero slider, trust stats bar, filterable product catalogue by category/diameter/industry/search, product detail with dynamic specs table + gallery + datasheet PDF + RFQ, side-by-side Spec Compare, Shortlist/Wishlist multi-item RFQ drawer, department-wise Machinery & QC Lab showcase, Reconditioning Services with step diagrams, Industries Served, Major Clients logo strip, Downloads library, About & Contact/Engineer Inquiry).

## 2. Complete Custom DocTypes (Module: Matcut Web)
Every section on the website must come from a Frappe DocType (zero hardcoded UI content):

1. Matcut Website Settings (Single)
   - company_name, former_name, founded_year, rebranded_year, tagline, about_intro, quality_guarantee_text, iso_certification_label, iso_certificate_pdf (Attach), brand_logo (Attach Image)
   - plant_investment_text, construction_area_sqmtr, rcc_area_sqft
   - contact_phone, whatsapp_number, contact_email, factory_address, working_hours, google_maps_embed_url (all optional / blank by default)
   - footer_tagline, seo_title, seo_description

2. Matcut Hero Banner
   - slide_title, eyebrow_label, subtitle, cta_primary_label, cta_primary_route, cta_secondary_label, cta_secondary_route, background_image (Attach Image), display_order (Int), is_published (Check)

3. Matcut Company Highlight
   - label, value_display, sublabel, highlight_type (Select: Metric, Milestone, Guarantee), icon_name, display_order (Int), is_published (Check)
   - Note: Seed "Monthly Revenue (50-80 Lakh)" with is_published = 0 so admin can toggle it later if desired.

4. Matcut Product Category
   - category_name, slug (Data, unique), item_group (Link: Item Group), diameter_range_label, short_description, banner_image (Attach Image), display_order (Int), is_published (Check)

5. Matcut Product
   - product_name, slug (Data, unique), item_code (Link: Item), category (Link: Matcut Product Category), tool_material (Data), short_summary, full_description (Text Editor), primary_image (Attach Image), datasheet_pdf (Attach), min_diameter_mm (Float), max_diameter_mm (Float), moq (Data), lead_time (Data), is_featured (Check), is_published (Check)
   - Child Table 1: Matcut Product Spec (parameter, value, unit, sort_order)
   - Child Table 2: Matcut Product Image (image Attach Image, caption)
   - Child Table 3: Matcut Product Industry (industry Link: Matcut Industry)

6. Matcut Department
   - department_name, slug (unique), summary, machine_count_label, banner_image (Attach Image), display_order (Int), is_published (Check)

7. Matcut Machine
   - machine_name, department (Link: Matcut Department), make, model, origin_country, quantity (Int, default 1), serial_number, application (Small Text), photo (Attach Image), display_order (Int), is_published (Check)
   - Child Table: Matcut Machine Spec (parameter, value, unit, sort_order)

8. Matcut Service
   - service_name, slug (unique), summary, full_description (Text Editor), primary_image (Attach Image), process_diagram_image (Attach Image), display_order (Int), is_published (Check)
   - Child Table: Matcut Service Step (step_no Int, title, detail Small Text, image Attach Image)

9. Matcut Industry
   - industry_name, slug (unique), summary, full_description (Text Editor), banner_image (Attach Image), is_primary_sector (Check), display_order (Int), is_published (Check)

10. Matcut Client
    - client_name, logo (Attach Image), industry (Link: Matcut Industry), display_order (Int), is_published (Check)

11. Matcut Download
    - title, doc_type (Select: Product Datasheet, Company Profile, General Catalogue, ISO Certificate, Technical Guide), file (Attach), category (Link: Matcut Product Category), product (Link: Matcut Product), display_order (Int), is_published (Check)

12. Matcut Quote Request
    - request_type (Select: Product RFQ, Wishlist Batch RFQ, Contact an Engineer, Service Inquiry), contact_name, company_name, email, phone, city_state, message (Small Text), drawing_attachment (Attach), lead (Link: Lead), status (Select: New, Lead Created, Quoted, Closed)
    - Child Table: Matcut Quote Item (product Link: Matcut Product, item_code, product_title, quantity Int, notes)

13. Matcut Catalog Sync Rule
    - rule_name, source_doctype (Link: DocType), enabled (Check), published_field (Data), category_field_or_label (Data), title_field (Data), slug_field (Data), summary_field (Data), image_field (Data), datasheet_field (Data), specs_child_table (Data), specs_param_col (Data), specs_value_col (Data), specs_unit_col (Data)

## 3. ERPNext Auto-Sync Architecture
- Custom Fields on ERPNext Item (module: Matcut Web, exported via fixtures):
  - matcut_section_break (Section Break: MAT-CUT Website)
  - matcut_publish (Check)
  - matcut_category (Link: Matcut Product Category)
  - matcut_min_dia (Float)
  - matcut_max_dia (Float)
  - matcut_datasheet (Attach)
  - matcut_specs (Table: Matcut Product Spec)
  - matcut_industries (Table: Matcut Product Industry)
- Custom Fields on ERPNext Item Group (module: Matcut Web, exported via fixtures):
  - matcut_publish_category (Check), matcut_category_order (Int)
- doc_events in hooks.py:
  - Item (after_insert, on_update, on_trash): Auto-upsert/unpublish Matcut Product, generate clean slug, sync child specs/industries, and clear Redis cache key "matcut_catalog_v1".
  - Item Group (on_update): Sync linked Matcut Product Category and clear cache.
  - Wildcard "*" (after_insert, on_update, on_trash): Check cached list of enabled Matcut Catalog Sync Rule source_doctypes; if matched, invalidate "matcut_catalog_v1" immediately.
  - Matcut Quote Request (after_insert): Auto-create an ERPNext Lead with contact details, requested items summary, and drawing attachment link.

## 4. Complete Seed Data From reference_assets/MATCUT Profile-1.pdf
Seed script path: matcut_web/setup/seed.py (idempotent, runnable via bench --site matcut.localhost execute matcut_web.setup.seed.run).
PDF Media Extraction: Extract real embedded images from reference_assets/MATCUT Profile-1.pdf (pages 6-14 product/service visuals, pages 18-21 & 23-30 plant and QC machine photos, page 1/3/14 logo) into public/files/matcut_media/ using pymupdf (fitz) or pypdf and attach them to their exact DocTypes. Also register MATCUT Profile-1.pdf as a Matcut Download (Company Profile).

### 4.1 Product Categories (8) & Seeded Products (24+)
1. PCD - Poly-Crystalline Diamond: PCD Reamer, PCD Inserts, PCD Endmill, PCD Drills, VSR-Bite (PCD) [PDF p.6]
2. Solid Carbide (Min Dia 0.1 to Max 25 mm): Solid Carbide Drills (Dia 0.1 - 25mm) [p.7], Solid Carbide Endmills (Dia 0.2 - 25mm) [p.8], Solid Carbide Dovetail & T-Slot Cutter (Dia 0.5 - 25mm) [p.9]
3. HSS - High Speed Steel: HSS Drill, HSS End Mill, HSS Reamer, Center Drill, Woodruff Cutter, Trepanning Cutter, Side Face Cutter [p.10]
4. CBN - Cubic Boron Nitride: CBN Insert, VSR Bite (CBN), CBN Reamer [p.11]
5. CT Brazed Tools: Brazed Carbide Tip [p.12]
6. Tool Holder & Cutter: Indexable Tool Holder (Shop Grade), Special Tools & Boring Bar, Cutting Tool Holder [p.13]
7. Special Gauges: Precision Special Gauges (Custom Manufactured) [p.2, p.5]
8. Jigs and Fixtures: Custom Machining Jigs & Fixtures (Automation & Production Lines) [p.2, p.5]

### 4.2 Services (3) [PDF p.14]
1. Re-lapping: Precision lapping process (Lapping Plate, Free Rolling Particles, Work Piece, Embedded Charged Particles, Conditional Rings, Slurry).
2. Re-tipping: 3-stage process — Step 1: A - Used Tip Inspection; Step 2: B - Worn Tip Removed; Step 3: C - New Tip Brazed & Precision Ground.
3. Re-grinding: CNC tool & cutter re-grinding to restore original geometry and cutting edge life.

### 4.3 Industries Served (9) [PDF p.2, p.15]
Primary Sectors (7): Automotive Industry, Defence Sector, Aerospace Industry, Energy Sector, Jewellery Products, Medical Commercial, Agriculture Sector.
Additional Capabilities (2): Mold and Die, Small Part Machining.

### 4.4 Departments (5) & Complete Machinery + Quality Check Lab Inventory [PDF p.16-30]
- Department 1: PCD Department
  1. FANUC ROBOCUT Alpha-C400iB (High Precision Wire Cut Machine) — Make: FANUC Japan | Controller: FANUC Series 31i-WB | Wire Size: 0.2 mm | Features: AWF2 Auto Wire Feeding, Submerged 5-Axis Standard Machine | Application: Cutting of PCD & CBN blanks as per profile [p.16, p.18]
  2. Sparkonix EDM — Make: Sparkonix | Application: EDM Drilling (deformation-free stability & accuracy) | Electrode Pipe Dia: 0.3 to 3.0 mm | Max Drilling Depth: 300 mm | Shut Height: 80 mm [p.19]
  3. Okamoto ACC-450DXA (Tight Tolerance Surface Grinder) — Make: Okamoto Japan | Size: 450 x 150 mm | Control: Full Automatic 3-Axes | Power: 415V, 50Hz, 3PH AC | Application: Surface grinding in tight tolerances [p.16, p.20]
  4. Micrometric GCE/U350 (Cylindrical Grinding Machine) — Make: Micrometric | Swing Dia: 350 mm | Admit Between Centres: 500/800/1200 mm (ABC 630 mm) | Max Wheel x Width: 400(500) x 50(80) mm | Wheel Surface Speed: 33(45) m/sec | Min OD: 6 mm | Min ID: 6 mm | Max ID: 140 mm | Max OD: 160 mm [p.21]
  5. EWAG RS15 — Make: EWAG Switzerland | Application: Precision PCD Tool Grinding [p.16]
  6. OD Grinding Machine — Department: PCD Department [p.17]

- Department 2: Carbide Section
  7. ANCA MX5 Linear (CNC Tool & Cutter Grinder, Qty: 2) — Make: ANCA | Serial No: 152429 | Accessories: Robocut Accessories | Capabilities: Facet drill point, Radial relief drill point, Multi-facet drill points, Multiple flutes [p.16, p.22, p.23]
  8. Rollomatic CNC Grinding Machine (Qty: 4) — Make: Rollomatic | Section: Carbide [p.22]
  9. Widma CNC Grinding Machine (Qty: 1) — Make: Widma | Section: Carbide [p.22]
  10. CNC TGT 6-Axis Genius — Make: TGT | Control: 6-Axis CNC | Range: Dia 2 mm to 55 mm [p.16, p.24]
  11. Micrometric GCU 350x500 & ECO 200 E — Make: Micrometric | Min OD: 6 mm | Min ID: 6 mm | Max ID: 140 mm | Max OD: 160 mm | ABC: 630 mm [p.22, p.25]
  12. Koebau Multimat Centerless Grinding Machine — Make: Koebau Multimat | Length Range: 50 mm to 300 mm [p.16, p.22, p.26]
  13. Machinnomation Parting Semiautomatic — Make: Machinnomation | Diameter Range: 1.0 mm to 50 mm | Length Range: 5 mm to 300 mm [p.22, p.26]
  14. Optical Profile Grinder — Application: Precision profile grinding [p.16]

- Department 3: Tool Holder Section
  15. BFW Agni+ BMV 45 TC 24 (5-Axis VMC) — Make: BFW | 5-Axis Rotary Make: U Cam | Table Size: 800 x 500 mm | X-Axis Travel: 600 mm | Y-Axis Travel: 500 mm | Z-Axis Travel: 500 mm | A-Axis: 360 Degrees | B-Axis: -90 to +15 Degrees [p.27]
  16. Bharat Fritz Werner (BFW) Universal Milling Machine — Make: BFW [p.16]

- Department 4: Gauges & Fixtures Section
  - Dedicated facility equipped with all-new precision machinery for Special Gauges, Jigs, Fixtures, and Production Line Automation [p.2]

- Department 5: Quality Check Lab
  17. ZOLLER smartCheck 450 — Make: ZOLLER Germany | Application: Universal tool inspection, presetting & high-precision measurement [p.16, p.28, p.30]
  18. DynaScan Horizontal Profile Projector — Make: DynaScan India [p.16, p.28]
  19. Nikon Profile Projector — Make: Nikon Japan [p.16, p.28]
  20. Nikon E-Max — Make: Nikon Japan | Application: Optical measurement system [p.28]
  21. Nikon Measuring Microscope — Make: Nikon Japan | Application: High-magnification cutting edge inspection [p.16, p.28, p.29, p.30]
  22. Keyence Optical Micrometer Suite — Make: Keyence Japan | Models: LS-7601, LS-7070M, LS-C3A, LS-C3AM, LS-H1W CCD [p.16, p.28]
  23. Angel Fibre Laser Marking Machine — Make: Angel Machines India | Application: Permanent precision tool marking & traceability [p.16, p.28]
  24. Dial & Carbide Slip Gauge Set — Application: Dimensional verification [p.28]
  25. Bench Center — Application: Runout and concentricity inspection [p.28]
  26. Hardness Tester — Application: Material and carbide/HSS hardness validation [p.28]

### 4.5 Major Customers (11) [PDF p.4]
HL Mando, Tata Electronics, Salcomp, PMI Engineering, Eaton, ZF Rane, Delphi TVS, SFL, PSA Avtec, Yamaha, Titan Aerospace.
