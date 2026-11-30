# Copyright (c) 2026, MAT-CUT SOLUTIONS and contributors
# For license information, please see license.txt

import re
import frappe
from frappe.model.document import Document


class MatcutIndustry(Document):
	def before_validate(self):
		if not self.slug and self.get("industry_name"):
			self.slug = re.sub(r"[^a-z0-9]+", "-", self.get("industry_name").lower()).strip("-")
