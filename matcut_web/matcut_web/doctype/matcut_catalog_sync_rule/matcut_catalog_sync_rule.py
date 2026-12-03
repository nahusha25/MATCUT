# Copyright (c) 2026, MAT-CUT SOLUTIONS and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document

BLOCKED_SYNC_DOCTYPES = frozenset({
	"User",
	"Role",
	"Has Role",
	"Role Profile",
	"Module Profile",
	"File",
	"Communication",
	"Comment",
	"Error Log",
	"Activity Log",
	"Access Log",
	"Route History",
	"Webhook",
	"OAuth Client",
	"OAuth Bearer Token",
	"Server Script",
	"Client Script",
	"System Settings",
	"Website Settings",
	"Matcut Website Settings",
	"Matcut Catalog Sync Rule",
	"Matcut Product",
	"Matcut Quote Request",
	"Matcut Quote Item",
	"Lead",
	"Opportunity",
	"Customer",
	"Supplier",
	"Sales Invoice",
	"Sales Order",
	"Delivery Note",
	"Quotation",
	"Payment Entry",
	"Journal Entry",
	"GL Entry",
	"Stock Ledger Entry",
	"Bin",
	"DocType",
	"Custom Field",
	"Property Setter",
})

BLOCKED_SYNC_DOCTYPE_PREFIXES = (
	"Salary",
	"Account",
	"Purchase",
	"Payroll",
	"Tax",
	"Bank",
	"Employee",
	"Leave",
	"Attendance",
	"Expense",
	"Loan",
)

BLOCKED_SYNC_FIELDS = frozenset({
	"valuation_rate",
	"standard_rate",
	"last_purchase_rate",
	"incoming_rate",
	"outgoing_rate",
	"price_list_rate",
	"buying_price_list",
	"base_rate",
	"rate",
	"stock_qty",
	"actual_qty",
	"projected_qty",
	"reserved_qty",
	"ordered_qty",
	"password",
	"api_key",
	"api_secret",
	"reset_password_key",
	"new_password",
	"owner",
	"modified_by",
})

BLOCKED_SYNC_FIELD_SUBSTRINGS = (
	"password",
	"secret",
	"token",
	"api_key",
	"valuation",
	"purchase_rate",
	"incoming_rate",
	"salary",
	"cost",
	"stock_qty",
	"actual_qty",
	"gstin",
	"bank_account",
)


def is_doctype_allowed_for_sync(doctype: str | None) -> bool:
	if not doctype:
		return False
	if doctype in BLOCKED_SYNC_DOCTYPES:
		return False
	for prefix in BLOCKED_SYNC_DOCTYPE_PREFIXES:
		if doctype.startswith(prefix):
			return False
	return True


def is_field_allowed_for_sync(fieldname: str | None) -> bool:
	if not fieldname:
		return True
	lower = fieldname.strip().lower()
	if lower in BLOCKED_SYNC_FIELDS:
		return False
	for sub in BLOCKED_SYNC_FIELD_SUBSTRINGS:
		if sub in lower:
			return False
	return True


def validate_sync_rule_safety(
	source_doctype: str | None,
	published_field: str | None,
	mapped_fields: list[str] | None = None,
	*,
	child_mappings: list[tuple[str, list[str]]] | None = None,
	raise_error: bool = True,
) -> bool:
	def _fail(msg: str) -> bool:
		if raise_error:
			frappe.throw(msg, frappe.ValidationError)
		return False

	if not is_doctype_allowed_for_sync(source_doctype):
		return _fail(_("DocType '{0}' is not permitted for public catalog sync.").format(source_doctype or ""))

	if not source_doctype or not frappe.db.exists("DocType", source_doctype):
		return _fail(_("Source DocType '{0}' does not exist.").format(source_doctype or ""))

	meta = frappe.get_meta(source_doctype)
	if meta.issingle:
		return _fail(_("Single DocType '{0}' cannot be synced into the public catalog.").format(source_doctype))

	pub_field = (published_field or "").strip()
	if not pub_field:
		return _fail(_("Published Field (Check) is mandatory on every active Catalog Sync Rule."))

	pub_df = meta.get_field(pub_field)
	if not pub_df or pub_df.fieldtype != "Check":
		return _fail(
			_("Published Field '{0}' must be a Check field on DocType '{1}'.").format(
				pub_field, source_doctype
			)
		)

	for fname in mapped_fields or []:
		if not fname:
			continue
		if not is_field_allowed_for_sync(fname):
			return _fail(
				_("Field '{0}' is blocked from public catalog sync for security reasons.").format(fname)
			)
		if fname != "name" and not meta.has_field(fname):
			return _fail(
				_("Mapped field '{0}' does not exist on DocType '{1}'.").format(fname, source_doctype)
			)

	for table_field, cols in child_mappings or []:
		if not table_field:
			continue
		if not is_field_allowed_for_sync(table_field):
			return _fail(
				_("Child table field '{0}' is blocked from public catalog sync.").format(table_field)
			)
		tdf = meta.get_field(table_field)
		if not tdf or tdf.fieldtype not in ("Table", "Table MultiSelect") or not tdf.options:
			return _fail(
				_("Child table '{0}' does not exist or is not a Table field on '{1}'.").format(
					table_field, source_doctype
				)
			)
		if not frappe.db.exists("DocType", tdf.options):
			return _fail(_("Child DocType '{0}' does not exist.").format(tdf.options))
		cmeta = frappe.get_meta(tdf.options)
		for col in cols:
			if not col:
				continue
			if not is_field_allowed_for_sync(col):
				return _fail(
					_("Child column '{0}' is blocked from public catalog sync.").format(col)
				)
			if not cmeta.has_field(col):
				return _fail(
					_("Child column '{0}' does not exist on '{1}'.").format(col, tdf.options)
				)

	return True


class MatcutCatalogSyncRule(Document):
	def validate(self):
		if not self.enabled:
			return

		dup = frappe.db.exists(
			"Matcut Catalog Sync Rule",
			{
				"source_doctype": self.source_doctype,
				"enabled": 1,
				"name": ["!=", self.name],
			},
		)
		if dup:
			frappe.throw(
				_("An active Catalog Sync Rule ('{0}') already exists for DocType '{1}'.").format(
					dup, self.source_doctype
				),
				frappe.ValidationError,
			)

		mapped = [
			self.title_field,
			self.slug_field,
			self.summary_field,
			self.image_field,
			self.datasheet_field,
			self.get("tool_material_field"),
			self.get("min_dia_field"),
			self.get("max_dia_field"),
		]
		cat_val = (self.category_field_or_label or "").strip()
		if cat_val and self.source_doctype and frappe.db.exists("DocType", self.source_doctype):
			smeta = frappe.get_meta(self.source_doctype)
			if smeta.has_field(cat_val):
				mapped.append(cat_val)

		child_mappings = []
		if self.get("specs_child_table"):
			child_mappings.append((
				self.specs_child_table,
				[c for c in (self.specs_param_col, self.specs_value_col, self.specs_unit_col) if c],
			))
		if self.get("industries_child_table"):
			child_mappings.append((
				self.industries_child_table,
				[c for c in (self.get("industries_col"),) if c],
			))
		if self.get("gallery_child_table"):
			child_mappings.append((
				self.gallery_child_table,
				[c for c in (self.get("gallery_image_col"), self.get("gallery_caption_col")) if c],
			))

		validate_sync_rule_safety(
			self.source_doctype,
			self.published_field,
			[f for f in mapped if f],
			child_mappings=child_mappings,
			raise_error=True,
		)
