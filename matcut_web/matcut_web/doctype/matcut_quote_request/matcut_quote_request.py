# Copyright (c) 2026, MAT-CUT SOLUTIONS and contributors
# For license information, please see license.txt

from frappe.model.document import Document


class MatcutQuoteRequest(Document):
	def before_validate(self):
		if not self.idempotency_key or not str(self.idempotency_key).strip():
			self.idempotency_key = None
		else:
			self.idempotency_key = str(self.idempotency_key).strip()
