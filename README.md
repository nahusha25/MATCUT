# MAT-CUT SOLUTIONS (`matcut_web`)

Custom Frappe v16 + ERPNext B2B website, dynamic product catalogue, and RFQ portal for **MAT-CUT SOLUTIONS** (`matcut.localhost`).

---

## Client Staff Handoff Guide (ERPNext Desk)

All website content is managed from the **MAT-CUT Website** workspace in ERPNext Desk (`/desk/mat-cut-website`) with zero code changes required.

### 1. Updating Contact Details, Address & Google Maps
1. Open **Matcut Website Settings** (`/desk/matcut-website-settings`).
2. Fill in **Contact Phone**, **WhatsApp Number**, **Contact Email**, **Factory Address**, **Working Hours**, and **Google Maps Embed URL** under the **Contact & Location** section.
3. Click **Save**. Blank fields are automatically hidden on the website until populated.

### 2. Toggling Monthly Revenue Visibility
1. Open **Matcut Company Highlight** (`/desk/matcut-company-highlight`).
2. Select **Monthly Revenue** (`50-80 Lakh`).
3. Check **Is Published** (`1`) to show it in the homepage metrics bar, or uncheck (`0`) to keep it hidden.

### 3. Adding New Cutting Tools via ERPNext `Item` (Auto-Sync)
1. Open **Item** (`/desk/item`) and create or edit an item.
2. Under the **MAT-CUT Website** section:
   - Check **Publish on MAT-CUT Website** (`matcut_publish`).
   - Select **MAT-CUT Category**, **Min Diameter (mm)**, **Max Diameter (mm)**, and optional **Datasheet PDF**.
   - Add key-value rows to **Technical Specifications** (`parameter`, `value`, `unit`, `sort_order`) and **Target Industries**.
3. Save the **Item** — `matcut_web` automatically upserts the linked **Matcut Product** and clears the catalog cache immediately. Unchecking `matcut_publish` unpublishes it from the website.

### 4. Managing Machines, Services & Client Logos
Use the **MAT-CUT Website** workspace cards:
- **Hero Banners** (`Matcut Hero Banner`): Update homepage slider copy, images, and CTAs.
- **Product Categories** (`Matcut Product Category`): Manage the 8 tooling categories and banner images.
- **Machines & QC Lab** (`Matcut Department` & `Matcut Machine`): Add or update plant machinery, quantities, photos, and technical specs.
- **Services** (`Matcut Service`): Manage Re-lapping, Re-tipping, and Re-grinding descriptions, diagrams, and process steps.
- **Clients** (`Matcut Client`): Add new customers and upload their logos; they appear automatically in the scrolling Major Customers marquee.
- **Quote Requests** (`Matcut Quote Request`): Review incoming RFQs, CAD/drawing attachments, and auto-created ERPNext **Leads**.

### 5. Zero-Code Future Custom Product DocTypes (`Matcut Catalog Sync Rule`)
If you add a new custom product DocType in the future:
1. Open **Matcut Catalog Sync Rule** (`/desk/matcut-catalog-sync-rule`) and click **Add Matcut Catalog Sync Rule**.
2. Set **Source DocType**, check **Enabled**, and map `published_field`, `category_field_or_label`, `title_field`, `slug_field`, `summary_field`, `image_field`, `datasheet_field`, and `specs_child_table`.
3. Published records from that DocType will automatically appear in the website catalogue and invalidate the Redis cache whenever created, updated, or deleted.

---

## Developer Quick Commands
```bash
# Fresh app install on a new ERPNext v16 site
cd ~/frappe-bench
bench get-app https://github.com/<your-org>/matcut_web.git
bench --site <your-site> install-app matcut_web
bench --site <your-site> migrate

# Non-destructive initial seed (safe to re-run; pass overwrite=1 only to reset defaults)
bench --site matcut.localhost execute matcut_web.setup.seed.run
# bench --site matcut.localhost execute matcut_web.setup.seed.run --kwargs "{'overwrite': 1}"

# Build React + Vite frontend
cd ~/frappe-bench/apps/matcut_web/frontend && npm run build

# Migrate DocTypes & clear Frappe/Redis cache
cd ~/frappe-bench && bench --site matcut.localhost migrate && bench --site matcut.localhost clear-cache

# Run automated security & sync test suite
cd ~/frappe-bench && bench --site matcut.localhost run-tests --app matcut_web

# Reconcile ERPNext Item <-> Matcut Product drift (dry_run=1 first, then dry_run=0)
cd ~/frappe-bench && bench --site matcut.localhost execute matcut_web.api.sync_engine.reconcile_catalog --kwargs "{'dry_run': 1}"
cd ~/frappe-bench && bench --site matcut.localhost execute matcut_web.api.sync_engine.reconcile_catalog --kwargs "{'dry_run': 0}"
```

## Frappe Cloud Deployment Notes
- `matcut_web` declares `required_apps = ["erpnext"]` in `hooks.py` and targets Python `>=3.14` / Frappe v16.
- Commit the compiled `matcut_web/public/frontend/` assets (via `npm run build` inside `frontend/`) before pushing to your deployment branch so Frappe Cloud serves the latest bundle immediately after `bench migrate`.
- After deploying to a fresh site, run `bench --site <site> execute matcut_web.setup.seed.run` once to populate initial website records and media.
