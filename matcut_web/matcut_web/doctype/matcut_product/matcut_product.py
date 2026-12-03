# Copyright (c) 2026, MAT-CUT SOLUTIONS and contributors
# For license information, please see license.txt

import re
import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import flt


class MatcutProduct(Document):
	def before_validate(self):
		if not self.slug and self.get("product_name"):
			self.slug = re.sub(r"[^a-z0-9]+", "-", self.get("product_name").lower()).strip("-")
		if not self.item_code or not str(self.item_code).strip():
			self.item_code = None
		else:
			self.item_code = str(self.item_code).strip()

	def validate(self):
		min_d = flt(self.min_diameter_mm)
		max_d = flt(self.max_diameter_mm)
		if min_d < 0 or max_d < 0:
			frappe.throw(_("Diameter values cannot be negative."), frappe.ValidationError)
		if min_d > 0 and max_d > 0 and min_d > max_d:
			frappe.throw(
				_("Min Diameter ({0} mm) cannot be greater than Max Diameter ({1} mm).").format(min_d, max_d),
				frappe.ValidationError,
			)
