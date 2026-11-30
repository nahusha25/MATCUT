---
name: matcut-frappe
description: Enforces Frappe v16 + ERPNext DocType conventions, dynamic catalog sync, guest API security, and React SPA build verification for the MAT-CUT SOLUTIONS website (matcut_web).
---

# MAT-CUT Frappe + React Build Rules

1. Bench & Site Target: Always run bench commands from ~/frappe-bench targeting --site matcut.localhost.
2. Database & Schema Changes: After creating or modifying any DocType JSON, run `cd ~/frappe-bench && bench --site matcut.localhost migrate`.
3. Custom Fields on ERPNext DocTypes (Item, Item Group): Export via fixtures in hooks.py so schema changes persist across migrations.
4. Guest API Security (allow_guest=True):
   - Never expose raw frappe.get_all(..., fields=["*"]) on ERPNext Item, Lead, or Customer. Explicitly whitelist safe public fields only (never expose valuation_rate, last_purchase_rate, standard_rate unless explicitly marked public, or internal stock quantities).
   - Validate file uploads on RFQ/Engineer Inquiry forms (allow only .pdf, .step, .stp, .iges, .igs, .dxf, .dwg, .png, .jpg, .jpeg; max 10 MB) and enforce rate limits per IP.
5. Zero-Code Future Product & DocType Sync:
   - All product specs use a key-value child table (parameter, value, unit) so new tool families require zero schema changes.
   - matcut_web.api.catalog.get_catalog must read both Matcut Product and any active Matcut Catalog Sync Rule DocTypes, normalize them to a unified JSON shape, and invalidate Redis cache (frappe.cache().delete_value("matcut_catalog_v1")) on after_insert, on_update, and on_trash.
6. Frontend Build & SPA Routing:
   - Vite builds from apps/matcut_web/frontend into apps/matcut_web/matcut_web/public/frontend/ with base "/assets/matcut_web/frontend/" and manifest enabled.
   - matcut_web/www/matcut.py must set no_cache = 1 and inject csrf_token = frappe.sessions.get_csrf_token().
