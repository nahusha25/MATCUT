import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ChevronRight,
  Plus,
  Check,
  FileText,
  Wrench,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { fetchProductDetail } from "../api/client";
import { getShortlistItemKey, type CatalogProduct, type ProductDetail, type ShortlistItem } from "../types";
import { SafeImage } from "../components/SafeImage";
import { useDocumentSeo } from "../utils/seo";

interface ProductDetailPageProps {
  shortlist: ShortlistItem[];
  onAddToShortlist: (product: CatalogProduct) => void;
  onOpenQuickRfq: (type?: string, product?: CatalogProduct) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  shortlist,
  onAddToShortlist,
  onOpenQuickRfq,
}) => {
  const { slug } = useParams<{ slug: string }>();
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [activeImg, setActiveImg] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDetail = useCallback(() => {
    if (!slug) return;
    setLoading(true);
    setError("");
    fetchProductDetail(slug)
      .then((res) => {
        setDetail(res);
        setActiveImg(res.primary_image || res.gallery?.[0]?.image || "");
      })
      .catch(() => {
        setDetail(null);
        setError("Product not found.");
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const jsonLd = useMemo(() => {
    if (!detail) return null;
    const data: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: detail.product_name,
      description: detail.short_summary || detail.product_name,
      category: detail.category_name,
      brand: { "@type": "Brand", name: "MATCUT SOLUTIONS" },
      url: `${window.location.origin}/products/${detail.slug}`,
    };
    if (detail.item_code) data.sku = detail.item_code;
    if (detail.primary_image) {
      data.image = new URL(detail.primary_image, window.location.origin).toString();
    }
    return data;
  }, [detail]);

  useDocumentSeo({
    title: detail
      ? `${detail.product_name} | MATCUT SOLUTIONS`
      : error
        ? "Product Not Found | MATCUT SOLUTIONS"
        : "Loading Tool Specifications | MATCUT SOLUTIONS",
    description: detail?.short_summary || undefined,
    canonicalPath: detail ? `/products/${detail.slug}` : undefined,
    ogType: detail ? "product" : "website",
    ogImage: detail?.primary_image,
    noindex: Boolean(!loading && (error || !detail)),
    jsonLd,
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#475569]">
        Loading technical specifications...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center space-y-3">
        <p className="text-base font-bold text-[#0F172A]">{error || "Product not found."}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={loadDetail}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#EBE4D5] border border-[#CBD5E1] hover:border-[#1B365D] text-[#0F172A] text-xs font-semibold uppercase rounded-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
          <Link
            to="/products"
            className="inline-block px-4 py-2 bg-[#1B365D] text-white text-xs font-semibold uppercase rounded-sm"
          >
            Back to Catalogue
          </Link>
        </div>
      </div>
    );
  }

  const allImages = [
    ...(detail.primary_image ? [{ image: detail.primary_image, caption: detail.product_name }] : []),
    ...(detail.gallery || []),
  ];
  const inShortlist = shortlist.some((s) => getShortlistItemKey(s) === getShortlistItemKey(detail));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-[#475569] mb-6">
        <Link to="/" className="hover:text-[#1B365D]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/products" className="hover:text-[#1B365D]">Products</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          to={`/products?category=${encodeURIComponent(detail.category)}`}
          className="hover:text-[#1B365D]"
        >
          {detail.category_name}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-[#0F172A] truncate">{detail.product_name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Image Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm h-80 sm:h-96 p-6 flex items-center justify-center">
            <SafeImage
              src={activeImg}
              alt={detail.product_name}
              loading="eager"
              className="max-h-full max-w-full object-contain"
              fallbackClassName="flex items-center justify-center text-slate-300"
            />
          </div>
          {allImages.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto">
              {allImages.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImg(img.image)}
                  className={`w-16 h-16 bg-[#EBE4D5] border rounded-sm p-1 shrink-0 ${
                    activeImg === img.image ? "border-[#1B365D] ring-1 ring-[#1B365D]" : "border-[#E2E8F0]"
                  }`}
                >
                  <SafeImage
                    src={img.image}
                    alt={`${detail.product_name} view ${i + 1}`}
                    loading="lazy"
                    className="w-full h-full object-contain"
                    fallbackClassName="flex items-center justify-center text-slate-300 w-full h-full"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Specs & Actions */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-[#EBE4D5] border border-[#E2E8F0] text-[#264385] rounded-sm">
                {detail.category_name}
              </span>
              {detail.tool_material && (
                <span className="px-2 py-0.5 text-[11px] font-mono font-semibold uppercase bg-[#1B365D] text-white rounded-sm">
                  {detail.tool_material}
                </span>
              )}
              {detail.item_code && (
                <span className="px-2 py-0.5 text-[11px] font-mono text-[#475569] bg-slate-50 border border-[#E2E8F0] rounded-sm">
                  SKU: {detail.item_code}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {detail.product_name}
            </h1>

            {detail.short_summary && (
              <p className="text-sm text-[#475569] leading-relaxed">{detail.short_summary}</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {(detail.min_diameter_mm || detail.max_diameter_mm) ? (
                <div className="p-3 bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                    Diameter Range
                  </div>
                  <div className="text-sm font-mono font-bold text-[#1B365D] tabular-nums mt-0.5">
                    Ø {detail.min_diameter_mm} – {detail.max_diameter_mm} mm
                  </div>
                </div>
              ) : null}
              {detail.moq && (
                <div className="p-3 bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                    MOQ
                  </div>
                  <div className="text-sm font-mono font-bold text-[#0F172A] mt-0.5">
                    {detail.moq}
                  </div>
                </div>
              )}
              {detail.lead_time && (
                <div className="p-3 bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                    Lead Time
                  </div>
                  <div className="text-sm font-mono font-bold text-[#0F172A] mt-0.5">
                    {detail.lead_time}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenQuickRfq("Product RFQ", detail)}
                className="px-5 py-2.5 bg-[#F5C542] hover:bg-[#EAB308] text-[#111827] text-xs font-bold uppercase tracking-wider rounded-sm transition-colors"
              >
                Request Quote for This Tool
              </button>
              <button
                type="button"
                onClick={() => onAddToShortlist(detail)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border rounded-sm transition-colors ${
                  inShortlist
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-[#EBE4D5] text-[#1B365D] border-[#1B365D] hover:bg-[#EBE4D5]"
                }`}
              >
                {inShortlist ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{inShortlist ? "In RFQ Shortlist" : "Add to RFQ Shortlist"}</span>
              </button>
              {detail.datasheet_pdf && (
                <a
                  href={detail.datasheet_pdf}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border border-[#CBD5E1] text-[#0F172A] hover:border-[#1B365D] rounded-sm"
                >
                  <FileText className="w-4 h-4" />
                  <span>Datasheet PDF</span>
                </a>
              )}
            </div>
          </div>

          {/* Technical Specs Table */}
          {detail.specs && detail.specs.length > 0 && (
            <div className="bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm overflow-hidden">
              <div className="px-5 py-3 bg-[#EBE4D5] border-b border-[#E2E8F0] text-xs font-bold uppercase tracking-wider text-[#1B365D]">
                Technical Specifications
              </div>
              <table className="w-full text-xs border-collapse">
                <tbody className="divide-y divide-[#E2E8F0]">
                  {detail.specs.map((s, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-medium text-[#475569] w-1/2 bg-[#EBE4D5]">
                        {s.parameter}
                      </td>
                      <td className="p-3 font-mono font-semibold text-[#0F172A] tabular-nums">
                        {s.value}
                        {s.unit ? ` ${s.unit}` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Applicable Industries */}
          {detail.industries && detail.industries.length > 0 && (
            <div className="bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#1B365D] mb-3">
                Applicable Industries
              </div>
              <div className="flex flex-wrap gap-2">
                {detail.industries.map((ind) => (
                  <Link
                    key={ind}
                    to={`/products?industry=${encodeURIComponent(ind)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EBE4D5] border border-[#E2E8F0] hover:border-[#1B365D] rounded-sm text-xs font-medium text-[#0F172A]"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1B365D]" />
                    <span className="capitalize">{ind.replace(/-/g, " ")}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
