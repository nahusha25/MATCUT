---
name: matcut-frappe
description: Strict client-grade Frappe v16 + ERPNext architecture, zero-code future DocType sync, and precision industrial B2B UI standards for MAT-CUT SOLUTIONS (matcut_web).
---

# MAT-CUT SOLUTIONS — Engineering & Design Rules

## 1. Frappe v16 & Bench Discipline
- Always run bench commands from ~/frappe-bench targeting --site matcut.localhost (port 8001).
- Run `cd ~/frappe-bench && bench --site matcut.localhost migrate` after every DocType or fixture change.
- Export Custom Fields on ERPNext Item and Item Group via fixtures in hooks.py under module "Matcut Web".
- Zero hardcoded website content: every banner, company metric, product category, product, department, machine, service, industry, client, download, and footer item must be stored in and served from Frappe DocTypes.
- Graceful blanks: if optional fields in Matcut Website Settings (address, phone, WhatsApp, email, maps URL) are blank, the frontend must omit those UI elements cleanly without rendering empty labels or broken links.

## 2. Zero-Code Future Product & DocType Auto-Sync
- All technical specifications use a dynamic key-value child table (parameter, value, unit, sort_order) so new tool lines require zero schema or frontend edits.
- ERPNext Item and Item Group doc_events auto-upsert/unpublish Matcut Product and Matcut Product Category and invalidate Redis cache key "matcut_catalog_v1".
- Any future custom product DocType registered in Matcut Catalog Sync Rule must be dynamically queried and normalized by matcut_web.api.catalog.get_catalog and auto-invalidate "matcut_catalog_v1" on after_insert, on_update, and on_trash.

## 3. Guest API Security (allow_guest=True)
- Explicitly whitelist public fields only; never expose valuation_rate, buying rates, margins, or private ERP stock levels to guests.
- Validate all RFQ / Engineer Inquiry file uploads (only .pdf, .step, .stp, .iges, .igs, .dxf, .dwg, .png, .jpg, .jpeg; max 10 MB) and enforce basic IP rate limiting.

## 4. Anti-"Vibe-Coded" Industrial UI Standards (Modeled on cutmac.com)
- Brand Palette: Precision engineering aesthetic using MAT-CUT deep industrial navy (#1B365D) and cobalt (#264385), machined steel neutrals (#F4F6F8 surface, #E2E8F0 borders, #0F172A primary ink, #475569 muted ink), pure white (#FFFFFF) technical cards, and one restrained industrial accent (#D97706 or #B91C1C) reserved strictly for primary RFQ/Quote CTAs.
- Strictly Banned Patterns: NO neon/purple/pink gradients, NO glassmorphism blur cards, NO floating glowing orbs, NO oversized rounded pill blobs, NO generic SaaS startup hero templates, NO emoji icons anywhere in UI chrome, NO fake placeholder stock illustrations where real PDF photos exist.
- Typography & Layout: Use IBM Plex Sans or Inter with crisp uppercase technical micro-labels (tracking-wider), tabular-nums for all diameters, tolerances, and machine travel axes, sharp 1px architectural borders (rounded-sm or rounded-md max), dense scannable B2B spec tables, and Lucide technical line icons.
- Real Client Media First: Extract and clean real tool photos, service process diagrams, and plant/QC machine photos from reference_assets/MATCUT Profile-1.pdf into public Frappe files and link them to the seeded DocTypes.

## 5. Frontend Build & SPA Routing
- React + Vite + Tailwind SPA lives in apps/matcut_web/frontend and builds into apps/matcut_web/matcut_web/public/frontend with base "/assets/matcut_web/frontend/" and manifest enabled.
- matcut_web/www/matcut.py must set no_cache = 1 and inject csrf_token = frappe.sessions.get_csrf_token().
