app_name = "matcut_web"
app_title = "Matcut Web"
app_publisher = "MAT-CUT SOLUTIONS"
app_description = "Custom ERPNext B2B website and product catalogue for MAT-CUT SOLUTIONS"
app_email = "info@matcut.com"
app_license = "mit"

# Apps
# ------------------

required_apps = ["erpnext"]

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "matcut_web",
# 		"logo": "/assets/matcut_web/logo.png",
# 		"title": "Matcut Web",
# 		"route": "/matcut_web",
# 		"has_permission": "matcut_web.api.permission.has_app_permission"
# 	}
# ]

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/matcut_web/css/matcut_web.css"
# app_include_js = "/assets/matcut_web/js/matcut_web.js"

# include js, css files in header of web template
# web_include_css = "/assets/matcut_web/css/matcut_web.css"
# web_include_js = "/assets/matcut_web/js/matcut_web.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "matcut_web/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "matcut_web/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
home_page = "matcut"

website_route_rules = [
	{"from_route": "/matcut/<path:app_path>", "to_route": "matcut"},
	{"from_route": "/products", "to_route": "matcut"},
	{"from_route": "/products/<path:slug>", "to_route": "matcut"},
	{"from_route": "/infrastructure", "to_route": "matcut"},
	{"from_route": "/services", "to_route": "matcut"},
	{"from_route": "/industries", "to_route": "matcut"},
	{"from_route": "/about", "to_route": "matcut"},
	{"from_route": "/contact", "to_route": "matcut"},
]

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# automatically load and sync documents of this doctype from downstream apps
# importable_doctypes = [doctype_1]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "matcut_web.utils.jinja_methods",
# 	"filters": "matcut_web.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "matcut_web.install.before_install"
# after_install = "matcut_web.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "matcut_web.uninstall.before_uninstall"
# after_uninstall = "matcut_web.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "matcut_web.utils.before_app_install"
# after_app_install = "matcut_web.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "matcut_web.utils.before_app_uninstall"
# after_app_uninstall = "matcut_web.utils.after_app_uninstall"

# Build
# ------------------
# To hook into the build process

# after_build = "matcut_web.build.after_build"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "matcut_web.notifications.get_notification_config"

# Awesome Bar
# -----------
# Extra search results: list of dicts with label, description, route, index.
# route: ["List", "ToDo"], "/desk/docs/some/page", or "https://example.com"
# awesomebar_search = ["matcut_web.search.awesomebar_results"]

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# Document Events
# ---------------
# Hook on document methods and events

doc_events = {
	"Item": {
		"validate": "matcut_web.api.sync_engine.validate_item_matcut_fields",
		"after_insert": "matcut_web.api.sync_engine.on_item_save",
		"on_update": "matcut_web.api.sync_engine.on_item_save",
		"on_trash": "matcut_web.api.sync_engine.on_item_trash",
		"after_rename": "matcut_web.api.sync_engine.on_item_rename",
	},
	"Item Group": {
		"on_update": "matcut_web.api.sync_engine.on_item_group_update",
		"on_trash": "matcut_web.api.sync_engine.on_item_group_trash",
		"after_rename": "matcut_web.api.sync_engine.on_item_group_rename",
	},
	"Matcut Product Category": {
		"after_rename": "matcut_web.api.sync_engine.on_category_rename",
	},
	"Matcut Quote Request": {
		"after_insert": "matcut_web.api.sync_engine.on_quote_request_insert",
	},
	"*": {
		"after_insert": "matcut_web.api.sync_engine.on_any_doc_change",
		"on_update": "matcut_web.api.sync_engine.on_any_doc_change",
		"on_trash": "matcut_web.api.sync_engine.on_any_doc_change",
		"after_rename": "matcut_web.api.sync_engine.on_any_doc_change",
	},
}

fixtures = [
	{
		"dt": "Custom Field",
		"filters": [["module", "=", "Matcut Web"]],
	}
]

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"matcut_web.tasks.all"
# 	],
# 	"daily": [
# 		"matcut_web.tasks.daily"
# 	],
# 	"hourly": [
# 		"matcut_web.tasks.hourly"
# 	],
# 	"weekly": [
# 		"matcut_web.tasks.weekly"
# 	],
# 	"monthly": [
# 		"matcut_web.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "matcut_web.install.before_tests"

# Extend DocType Class
# ------------------------------
#
# Specify custom mixins to extend the standard doctype controller.
# extend_doctype_class = {
# 	"Task": "matcut_web.custom.task.CustomTaskMixin"
# }

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "matcut_web.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "matcut_web.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

ignore_links_on_delete = ["Matcut Product"]

# Request Events
# ----------------
# before_request = ["matcut_web.utils.before_request"]
# after_request = ["matcut_web.utils.after_request"]

# Job Events
# ----------
# before_job = ["matcut_web.utils.before_job"]
# after_job = ["matcut_web.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"matcut_web.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

# Translation
# ------------
# List of apps whose translatable strings should be excluded from this app's translations.
# ignore_translatable_strings_from = []

