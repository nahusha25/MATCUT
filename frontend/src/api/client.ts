import type {
  CatalogProduct,
  InfrastructurePageData,
  MatcutDownload,
  ProductDetail,
  SiteBootstrap,
} from "../types";

declare global {
  interface Window {
    frappe?: { csrf_token?: string };
    __MATCUT_BOOT__?: {
      csrf_token?: string;
      bootstrap?: SiteBootstrap;
    };
  }
}

function getCsrfToken(): string {
  return window.frappe?.csrf_token || window.__MATCUT_BOOT__?.csrf_token || "";
}

export async function fetchBootstrap(): Promise<SiteBootstrap> {
  if (window.__MATCUT_BOOT__?.bootstrap) {
    return window.__MATCUT_BOOT__.bootstrap;
  }
  const res = await fetch("/api/method/matcut_web.api.website.get_site_bootstrap", {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("Failed to load site bootstrap");
  const json = await res.json();
  return json.message;
}

export async function fetchCatalog(params?: {
  category?: string;
  industry?: string;
  featured_only?: number;
  search?: string;
}): Promise<{ products: CatalogProduct[]; total: number }> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.industry) qs.set("industry", params.industry);
  if (params?.featured_only) qs.set("featured_only", String(params.featured_only));
  if (params?.search) qs.set("search", params.search);

  const url = `/api/method/matcut_web.api.catalog.get_catalog${qs.toString() ? `?${qs}` : ""}`;
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error("Failed to load catalog");
  const json = await res.json();
  return json.message;
}

export async function fetchProductDetail(slug: string): Promise<ProductDetail> {
  const res = await fetch(
    `/api/method/matcut_web.api.catalog.get_product_detail?slug=${encodeURIComponent(slug)}`,
    { credentials: "same-origin" }
  );
  if (!res.ok) throw new Error("Failed to load product detail");
  const json = await res.json();
  return json.message;
}

export async function fetchInfrastructurePage(): Promise<InfrastructurePageData> {
  const res = await fetch("/api/method/matcut_web.api.website.get_infrastructure_page", {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("Failed to load infrastructure data");
  const json = await res.json();
  return json.message;
}

export async function fetchDownloadsPage(): Promise<{ downloads: MatcutDownload[] }> {
  const res = await fetch("/api/method/matcut_web.api.website.get_downloads_page", {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("Failed to load downloads");
  const json = await res.json();
  return json.message;
}

export async function submitQuoteRequest(formData: FormData): Promise<{
  ok: boolean;
  request_id: string;
  status: string;
}> {
  const res = await fetch("/api/method/matcut_web.api.inquiry.submit_quote_request", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "X-Frappe-CSRF-Token": getCsrfToken(),
    },
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || json.exc) {
    const msg = json._server_messages
      ? JSON.parse(JSON.parse(json._server_messages)[0]).message
      : json.message || "Failed to submit quote request.";
    throw new Error(msg);
  }
  return json.message;
}
