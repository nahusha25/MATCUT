export interface WebsiteSettings {
  company_name: string;
  former_name?: string;
  founded_year?: number;
  rebranded_year?: number;
  tagline?: string;
  about_intro?: string;
  quality_guarantee_text?: string;
  iso_certification_label?: string;
  iso_certificate_pdf?: string;
  brand_logo?: string;
  plant_investment_text?: string;
  construction_area_sqmtr?: string;
  rcc_area_sqft?: string;
  contact_phone?: string;
  whatsapp_number?: string;
  contact_email?: string;
  factory_address?: string;
  working_hours?: string;
  google_maps_embed_url?: string;
  footer_tagline?: string;
  seo_title?: string;
  seo_description?: string;
}

export interface HeroBanner {
  name: string;
  slide_title: string;
  eyebrow_label?: string;
  subtitle?: string;
  cta_primary_label?: string;
  cta_primary_route?: string;
  cta_secondary_label?: string;
  cta_secondary_route?: string;
  background_image?: string;
  display_order: number;
}

export interface CompanyHighlight {
  name: string;
  label: string;
  value_display: string;
  sublabel?: string;
  highlight_type: string;
  icon_name?: string;
  display_order: number;
}

export interface ProductCategory {
  name: string;
  category_name: string;
  slug: string;
  diameter_range_label?: string;
  short_description?: string;
  banner_image?: string;
  display_order: number;
  product_count: number;
}

export interface ProductSpec {
  parameter: string;
  value: string;
  unit?: string;
  sort_order?: number;
}

export interface CatalogProduct {
  source_doctype: string;
  name: string;
  product_name: string;
  slug: string;
  item_code?: string;
  category: string;
  category_name: string;
  tool_material?: string;
  short_summary?: string;
  primary_image?: string;
  datasheet_pdf?: string;
  min_diameter_mm?: number;
  max_diameter_mm?: number;
  moq?: string;
  lead_time?: string;
  is_featured: number;
  specs: ProductSpec[];
  industries: string[];
  gallery: { image: string; caption?: string }[];
}

export interface ServiceStep {
  step_no: number;
  title: string;
  detail?: string;
  image?: string;
}

export interface MatcutService {
  name: string;
  service_name: string;
  slug: string;
  summary?: string;
  full_description?: string;
  primary_image?: string;
  process_diagram_image?: string;
  display_order: number;
  steps: ServiceStep[];
}

export interface MatcutIndustry {
  name: string;
  industry_name: string;
  slug: string;
  summary?: string;
  full_description?: string;
  banner_image?: string;
  is_primary_sector: number;
  display_order: number;
}

export interface MatcutDepartment {
  name: string;
  department_name: string;
  slug: string;
  summary?: string;
  machine_count_label?: string;
  banner_image?: string;
  display_order: number;
}

export interface MatcutClient {
  name: string;
  client_name: string;
  logo?: string;
  industry?: string;
  display_order: number;
}

export interface SiteBootstrap {
  settings: WebsiteSettings;
  banners: HeroBanner[];
  highlights: CompanyHighlight[];
  categories: ProductCategory[];
  services: MatcutService[];
  industries: MatcutIndustry[];
  departments: MatcutDepartment[];
  clients: MatcutClient[];
}

export interface ShortlistItem {
  product: string;
  source_doctype?: string;
  source_name?: string;
  item_code?: string;
  product_title: string;
  category_name?: string;
  primary_image?: string;
  quantity: number;
  notes?: string;
}

export function getShortlistItemKey(item: {
  source_doctype?: string;
  source_name?: string;
  product?: string;
  name?: string;
}): string {
  const dt = item.source_doctype || "Matcut Product";
  const nm = item.source_name || item.name || item.product || "";
  return `${dt}::${nm}`;
}

export interface ProductDetail extends CatalogProduct {
  full_description?: string;
}

export interface MachineSpec {
  parameter: string;
  value: string;
  unit?: string;
  sort_order?: number;
}

export interface MatcutMachine {
  name: string;
  machine_name: string;
  department: string;
  make?: string;
  model?: string;
  origin_country?: string;
  quantity: number;
  serial_number?: string;
  application?: string;
  photo?: string;
  display_order: number;
  specs: MachineSpec[];
}

export interface InfrastructureDepartment extends MatcutDepartment {
  machines: MatcutMachine[];
}

export interface InfrastructurePageData {
  plant_summary: {
    plant_investment_text: string;
    construction_area_sqmtr: string;
    rcc_area_sqft: string;
  };
  departments: InfrastructureDepartment[];
  total_machines: number;
}
