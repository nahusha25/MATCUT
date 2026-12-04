import io
import json
import os
import uuid
from unittest.mock import patch

import frappe
from frappe.tests.utils import FrappeTestCase
from pypdf import PdfWriter

from matcut_web.api import inquiry as inquiry_mod
from matcut_web.api.catalog import get_catalog, get_product_detail
from matcut_web.api.sync_engine import (
	CATALOG_CACHE_KEY,
	SYNC_RULES_CACHE_KEY,
	reconcile_catalog,
)
from matcut_web.api.website import get_site_bootstrap


class TestMatcutWebSecurityAndSync(FrappeTestCase):
	def setUp(self):
		self._cleanup_leads = []
		self._cleanup_qrs = []
		self._cleanup_files = []
		self._cleanup_rules = []
		self._cleanup_prods = []
		self._cleanup_cats = []
		self._cleanup_items = []
		self._cleanup_redis_keys = [
			frappe.cache.make_key("matcut_rfq_rl:unknown"),
			frappe.cache.make_key("matcut_rfq_rl:127.0.0.1"),
		]

	def tearDown(self):
		for fname in self._cleanup_files:
			if frappe.db.exists("File", fname):
				frappe.delete_doc("File", fname, ignore_permissions=True, force=True)
		for lead in self._cleanup_leads:
			if frappe.db.exists("Lead", lead):
				frappe.delete_doc("Lead", lead, ignore_permissions=True, force=True)
		for qr in self._cleanup_qrs:
			if frappe.db.exists("Matcut Quote Request", qr):
				frappe.delete_doc("Matcut Quote Request", qr, ignore_permissions=True, force=True)
		for rule in self._cleanup_rules:
			if frappe.db.exists("Matcut Catalog Sync Rule", rule):
				frappe.delete_doc("Matcut Catalog Sync Rule", rule, ignore_permissions=True, force=True)
		for prod in self._cleanup_prods:
			if frappe.db.exists("Matcut Product", prod):
				frappe.delete_doc("Matcut Product", prod, ignore_permissions=True, force=True)
		for cat in self._cleanup_cats:
			if frappe.db.exists("Matcut Product Category", cat):
				frappe.delete_doc("Matcut Product Category", cat, ignore_permissions=True, force=True)
		for item in self._cleanup_items:
			if frappe.db.exists("Item", item):
				frappe.delete_doc("Item", item, ignore_permissions=True, force=True)

		frappe.cache().delete_value(CATALOG_CACHE_KEY)
		frappe.cache().delete_value(SYNC_RULES_CACHE_KEY)
		for rkey in self._cleanup_redis_keys:
			frappe.cache.delete(rkey)
		frappe.db.commit()

	def test_sync_rule_denylist_and_validation(self):
		for bad_dt in ("User", "Salary Slip", "Matcut Website Settings", "Matcut Product"):
			with self.assertRaises(frappe.ValidationError):
				frappe.get_doc({
					"doctype": "Matcut Catalog Sync Rule",
					"rule_name": f"Bad-{bad_dt}-{uuid.uuid4().hex[:5]}",
					"source_doctype": bad_dt,
					"published_field": "is_published",
					"enabled": 1,
				}).validate()

		with self.assertRaises(frappe.ValidationError):
			frappe.get_doc({
				"doctype": "Matcut Catalog Sync Rule",
				"rule_name": f"BadField-{uuid.uuid4().hex[:5]}",
				"source_doctype": "Item",
				"published_field": "is_stock_item",
				"title_field": "valuation_rate",
				"enabled": 1,
			}).validate()

		with self.assertRaises(frappe.ValidationError):
			frappe.get_doc({
				"doctype": "Matcut Catalog Sync Rule",
				"rule_name": f"BadChild-{uuid.uuid4().hex[:5]}",
				"source_doctype": "Matcut Machine",
				"published_field": "is_published",
				"specs_child_table": "specs",
				"specs_param_col": "nonexistent_col",
				"enabled": 1,
			}).validate()

	def test_rfq_validation_escaping_idempotency_and_rollback(self):
		# Honeypot
		with self.assertRaises(frappe.ValidationError):
			inquiry_mod.submit_quote_request(
				contact_name="Bot",
				request_type="Contact an Engineer",
				email="bot@example.com",
				website="http://spam.example.com",
			)

		# Invalid email
		with self.assertRaises(frappe.ValidationError):
			inquiry_mod.submit_quote_request(
				contact_name="Bad Email",
				request_type="Contact an Engineer",
				email="not-an-email",
			)

		# Phone must be exact 10 digits when provided
		for bad_phone in ("123456789", "12345678901", "+919876543210"):
			with self.assertRaises(frappe.ValidationError):
				inquiry_mod.submit_quote_request(
					contact_name="Bad Phone",
					request_type="Contact an Engineer",
					phone=bad_phone,
				)

		# Fake PDF rejected
		with self.assertRaises(frappe.ValidationError):
			inquiry_mod._validate_uploaded_file("evil.pdf", b"<script>alert(1)</script>")

		# Valid PDF + published product + HTML escaping + idempotency
		pub_prod = frappe.db.get_value(
			"Matcut Product", {"is_published": 1}, ["name", "product_name"], as_dict=True
		)
		self.assertIsNotNone(pub_prod)

		pdf_buf = io.BytesIO()
		writer = PdfWriter()
		writer.add_blank_page(width=200, height=200)
		writer.write(pdf_buf)
		valid_pdf = pdf_buf.getvalue()
		inquiry_mod._validate_uploaded_file("drawing.pdf", valid_pdf)

		idem_key = f"ut-idem-{uuid.uuid4().hex[:10]}"
		self._cleanup_redis_keys.append(frappe.cache.make_key(f"matcut_rfq_idem:{idem_key}"))

		res1 = inquiry_mod.submit_quote_request(
			contact_name="Unit Test Engineer",
			request_type="Product RFQ",
			email="ut@example.com",
			message="Need 5 < 10 & 20 > 15mm tool",
			items=json.dumps([
				{
					"product": pub_prod.name,
					"source_doctype": "Matcut Product",
					"source_name": pub_prod.name,
					"product_title": pub_prod.product_name,
					"quantity": 3,
				}
			]),
			idempotency_key=idem_key,
		)
		self._cleanup_qrs.append(res1["request_id"])
		qr = frappe.get_doc("Matcut Quote Request", res1["request_id"])
		if qr.lead:
			self._cleanup_leads.append(qr.lead)
			lead = frappe.get_doc("Lead", qr.lead)
			note_html = lead.notes[0].note if lead.notes else ""
			self.assertNotIn("<script>", note_html)
			self.assertTrue("&lt; 10" in note_html or "&amp;lt; 10" in note_html)

		res2 = inquiry_mod.submit_quote_request(
			contact_name="Unit Test Engineer",
			request_type="Product RFQ",
			email="ut@example.com",
			idempotency_key=idem_key,
		)
		self.assertTrue(res2.get("deduplicated"))
		self.assertEqual(res1["request_id"], res2["request_id"])

		# Savepoint rollback on Lead failure
		pre_count = frappe.db.count("Matcut Quote Request")
		with patch.object(
			inquiry_mod, "create_lead_for_quote_request", side_effect=RuntimeError("Simulated failure")
		):
			with self.assertRaises(RuntimeError):
				inquiry_mod.submit_quote_request(
					contact_name="Rollback Test",
					request_type="Contact an Engineer",
					email="rb@example.com",
					idempotency_key=f"ut-rb-{uuid.uuid4().hex[:8]}",
				)
		self.assertEqual(frappe.db.count("Matcut Quote Request"), pre_count)
		self.assertFalse(frappe.flags.get("defer_lead_creation"))

	def test_item_to_product_sync_lifecycle_and_reconcile(self):
		# Diameter validation on Item
		with self.assertRaises(frappe.ValidationError):
			frappe.get_doc({
				"doctype": "Item",
				"item_code": f"UT-DIA-{uuid.uuid4().hex[:6]}",
				"item_name": "Bad Dia Item",
				"item_group": "All Item Groups",
				"stock_uom": "Nos",
				"matcut_min_dia": 25,
				"matcut_max_dia": 10,
			}).insert(ignore_permissions=True)

		# Create Item -> Matcut Product
		cat_name = frappe.db.get_value("Matcut Product Category", {"is_published": 1}, "name")
		ic = f"UT-SYNC-{uuid.uuid4().hex[:6]}"
		item = frappe.get_doc({
			"doctype": "Item",
			"item_code": ic,
			"item_name": "UT Sync Reamer",
			"item_group": "All Item Groups",
			"stock_uom": "Nos",
			"description": "Unit test reamer",
			"matcut_publish": 1,
			"matcut_category": cat_name,
			"matcut_min_dia": 2.0,
			"matcut_max_dia": 8.0,
			"matcut_specs": [{"parameter": "Flutes", "value": "4", "unit": "nos", "sort_order": 1}],
		}).insert(ignore_permissions=True)
		self._cleanup_items.append(item.name)
		frappe.db.commit()

		mp_name = frappe.db.get_value("Matcut Product", {"item_code": item.name}, "name")
		self.assertIsNotNone(mp_name)
		self._cleanup_prods.append(mp_name)

		# Clear specs & disable Item
		item.reload()
		item.set("matcut_specs", [])
		item.disabled = 1
		item.save(ignore_permissions=True)
		frappe.db.commit()

		mp = frappe.get_doc("Matcut Product", mp_name)
		self.assertEqual(mp.is_published, 0)

		# Re-enable, introduce drift, reconcile
		item.reload()
		item.disabled = 0
		item.save(ignore_permissions=True)
		frappe.db.set_value("Matcut Product", mp_name, "product_name", "Drifted UT Name")
		frappe.db.commit()

		dry = reconcile_catalog(dry_run=1)
		self.assertGreaterEqual(len(dry["issues"]), 1)
		fix = reconcile_catalog(dry_run=0)
		self.assertGreaterEqual(fix["repaired"], 1)
		self.assertEqual(frappe.db.get_value("Matcut Product", mp_name, "product_name"), "UT Sync Reamer")

		# Delete Item cleanly without LinkExistsError
		frappe.delete_doc("Item", item.name, ignore_permissions=True, force=True)
		self._cleanup_items.remove(item.name)
		frappe.db.commit()

		mp.reload()
		self.assertEqual(mp.is_published, 0)
		self.assertIsNone(mp.item_code)

	def test_unpublished_category_and_dynamic_sync_rule(self):
		# Unpublished category hides product
		tcat = frappe.get_doc({
			"doctype": "Matcut Product Category",
			"category_name": f"UT Hidden Cat {uuid.uuid4().hex[:5]}",
			"slug": f"ut-hidden-cat-{uuid.uuid4().hex[:6]}",
			"is_published": 0,
		}).insert(ignore_permissions=True)
		self._cleanup_cats.append(tcat.name)

		tprod = frappe.get_doc({
			"doctype": "Matcut Product",
			"product_name": f"UT Hidden Tool {uuid.uuid4().hex[:5]}",
			"slug": f"ut-hidden-tool-{uuid.uuid4().hex[:6]}",
			"category": tcat.name,
			"is_published": 1,
		}).insert(ignore_permissions=True)
		self._cleanup_prods.append(tprod.name)
		frappe.cache().delete_value(CATALOG_CACHE_KEY)

		slugs = {p["slug"] for p in get_catalog()["products"]}
		self.assertNotIn(tprod.slug, slugs)
		with self.assertRaises(frappe.DoesNotExistError):
			get_product_detail(tprod.slug)

		# Dynamic sync rule end-to-end
		rule = frappe.get_doc({
			"doctype": "Matcut Catalog Sync Rule",
			"rule_name": f"UT Machine Rule {uuid.uuid4().hex[:5]}",
			"source_doctype": "Matcut Machine",
			"published_field": "is_published",
			"category_field_or_label": "UT Machines",
			"title_field": "machine_name",
			"enabled": 1,
		}).insert(ignore_permissions=True)
		self._cleanup_rules.append(rule.name)
		frappe.db.commit()

		dyn_items = [p for p in get_catalog()["products"] if p.get("source_doctype") == "Matcut Machine"]
		self.assertGreater(len(dyn_items), 0)
		boot = get_site_bootstrap()
		self.assertTrue(any(c["slug"] == "ut-machines" for c in boot["categories"]))
