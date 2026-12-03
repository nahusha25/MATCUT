import { useEffect } from "react";

interface DocumentSeoOptions {
  title: string;
  description?: string;
  canonicalPath?: string;
  ogType?: string;
  ogImage?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | null;
}

function upsertMeta(attr: "name" | "property", key: string, content?: string) {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function useDocumentSeo({
  title,
  description,
  canonicalPath,
  ogType = "website",
  ogImage,
  noindex = false,
  jsonLd = null,
}: DocumentSeoOptions) {
  useEffect(() => {
    document.title = title;
    upsertMeta("name", "description", description || "");
    upsertMeta("name", "robots", noindex ? "noindex, nofollow" : "");

    const canonicalHref = canonicalPath
      ? new URL(canonicalPath, window.location.origin).toString()
      : window.location.href.split("#")[0];

    let linkEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!linkEl) {
      linkEl = document.createElement("link");
      linkEl.setAttribute("rel", "canonical");
      document.head.appendChild(linkEl);
    }
    linkEl.setAttribute("href", canonicalHref);

    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description || "");
    upsertMeta("property", "og:type", ogType);
    upsertMeta("property", "og:url", canonicalHref);
    upsertMeta("property", "og:image", ogImage ? new URL(ogImage, window.location.origin).toString() : "");

    const scriptId = "matcut-dynamic-jsonld";
    const existingScript = document.getElementById(scriptId);
    if (jsonLd) {
      const script = existingScript || document.createElement("script");
      script.id = scriptId;
      script.setAttribute("type", "application/ld+json");
      script.textContent = JSON.stringify(jsonLd);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, canonicalPath, ogType, ogImage, noindex, jsonLd]);
}
