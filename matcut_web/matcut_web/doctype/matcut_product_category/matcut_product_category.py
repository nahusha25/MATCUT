# Copyright (c) 2026, MAT-CUT SOLUTIONS and contributors
# For license information, please see license.txt

import re
import frappe
from frappe.model.document import Document


class MatcutProductCategory(Document):
	def before_validate(self):
		if not self.slug and self.get("category_name"):
			self.slug = re.sub(r"[^a-z0-9]+", "-", self.get("category_name").lower()).strip("-")
