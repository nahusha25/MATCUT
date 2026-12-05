import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Calendar,
  Wrench,
  Building2,
  Users,
  MapPin,
  Factory,
  TrendingUp,
  Award,
  Plus,
  Check,
  FileText,
  Scale,
  X,
  Cog,
  ShieldCheck,
  Layers,
} from "lucide-react";
import {
  getShortlistItemKey,
  type CatalogProduct,
  type ShortlistItem,
  type SiteBootstrap,
} from "../types";
import { ClientMarquee } from "./ClientMarquee";
import { SafeImage } from "./SafeImage";

interface HomePageProps {
  bootstrap: SiteBootstrap;
  products: CatalogProduct[];
  shortlist: ShortlistItem[];
  onAddToShortlist: (product: CatalogProduct) => void;
  onOpenQuickRfq: (type?: string, product?: CatalogProduct) => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Calendar,
  Wrench,
  Building2,
  Users,
  MapPin,
  Factory,
  TrendingUp,
  Award,
};

function resolveCtaRoute(route?: string): string {
  if (!route) return "/products";
  if (route === "/catalog") return "/products";
  if (route === "/machinery") return "/infrastructure";
  if (route === "/rfq") return "/contact";
  return route;
}

function renderSplitHeadline(title: string) {
  if (title.includes("Plant-Floor Tolerances")) {
    const [before, after] = title.split("Plant-Floor Tolerances");
    return (
      <>
        {before}
        <span className="text-[#1c4e80]">Plant-Floor Tolerances{after}</span>
      </>
    );
  }
  const words = title.trim().split(/\s+/);
  if (words.length <= 3) {
    return title;
  }
  const splitIdx = Math.max(2, words.length - 3);
  const lead = words.slice(0, splitIdx).join(" ");
  const accent = words.slice(splitIdx).join(" ");
  return (
    <>
      {lead} <span className="text-[#1c4e80]">{accent}</span>
    </>
  );
}

export const HomePage: React.FC<HomePageProps> = ({
  bootstrap,
  products,
  shortlist,
  onAddToShortlist,
  onOpenQuickRfq,
}) => {
  const {
    settings,
    banners,
    highlights,
    categories,
    services,
    industries,
    departments,
    clients,
  } = bootstrap;

  const [selectedCategory, setSelectedCategory] = useState("");
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const activeBanner = banners[0];

  const displayedProducts = selectedCategory
    ? products.filter((p) => p.category === selectedCategory)
    : products.filter((p) => p.is_featured === 1).length > 0
      ? products.filter((p) => p.is_featured === 1)
      : products.slice(0, 8);

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 4) return prev;
      return [...prev, slug];
    });
  };

  const compareProducts = products.filter((p) => compareSlugs.includes(p.slug));
  const shortlistSet = new Set(shortlist.map((s) => getShortlistItemKey(s)));

  const primaryIndustries = industries.filter((i) => i.is_primary_sector === 1);
  const secondaryIndustries = industries.filter((i) => i.is_primary_sector !== 1);

  return (
    <main>
      {/* 1. HIGH-IMPACT ASYMMETRIC SPLIT HERO */}
      <section className="relative overflow-hidden border-b border-[#b8bec5] bg-[#F5F1E9]">
        {/* Diagonal Navy Block */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] bg-[#1c4e80] lg:block"
          style={{ clipPath: "polygon(14% 0, 100% 0, 100% 100%, 0% 100%)" }}
        />
        {/* Gold Corner Triangle */}
        <div
          className="pointer-events-none absolute bottom-0 right-0 hidden h-40 w-40 xl:h-48 xl:w-48 bg-[#f4cb63] lg:block"
          style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 lg:py-9 xl:py-12">
          <div className="grid items-center gap-8 lg:gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="space-y-4 lg:space-y-5 lg:col-span-6">
              <div className="inline-flex items-center gap-2 border-l-4 border-[#1c4e80] pl-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[#1c4e80]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  {activeBanner?.eyebrow_label ||
                    `${settings.iso_certification_label || "ISO 9001:2015 Certified"} · ${
                      settings.former_name || "SV Tools"
                    } (${settings.founded_year || 2006}) → ${settings.company_name}`}
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-[#1e2126] sm:text-3xl lg:text-[40px] xl:text-[44px] lg:leading-[1.1]">
                {renderSplitHeadline(
                  activeBanner?.slide_title ||
                    "Precision Cutting Tools, Gauges & Fixtures Built to Plant-Floor Tolerances."
                )}
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[#3b3f45] sm:text-base">
                {activeBanner?.subtitle ||
                  `Serving ~2,600 customers across 23+ Indian states with ~1,000 standard and custom tools—backed by ${
                    settings.plant_investment_text || "₹20 Cr"
                  } in all-new CNC machinery across a ${
                    settings.rcc_area_sqft || "28,500 sq.ft"
                  } RCC facility.`}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={resolveCtaRoute(activeBanner?.cta_primary_route || "/products")}
                  className="inline-flex items-center gap-2 rounded-md bg-[#1c4e80] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#153b61]"
                >
                  <span>
                    {activeBanner?.cta_primary_label || "Explore Interactive Catalogue"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => onOpenQuickRfq("Product RFQ")}
                  className="inline-flex items-center gap-2 rounded-md border-2 border-[#1c4e80] bg-transparent px-5 py-2.5 text-sm font-bold text-[#1c4e80] transition-colors hover:bg-[#1c4e80] hover:text-white"
                >
                  {activeBanner?.cta_secondary_label || "Request Quote"}
                </button>
              </div>
            </div>

            {/* Right Standard Static Black Tooling Showcase */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-[#153b61] bg-[#1e2126] shadow-2xl">
                <div className="relative">
                  <img
                    src="/assets/matcut_web/images/hero-tools.jpg"
                    alt={`${settings.company_name} Precision Cutting Tools`}
                    className="h-56 w-full object-cover object-center sm:h-64 lg:h-[280px] xl:h-[310px]"
                    loading="eager"
                  />
                  <span className="absolute left-4 top-4 rounded bg-[#f4cb63] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1e2126]">
                    Φ0.1 – 25 mm Carbide &amp; PCD
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-4 text-xs font-semibold text-[#1e2126] lg:text-white">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#f4cb63]" />
                  All products sold as advertised
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#f4cb63]" />
                  Zoller 450 &amp; Nikon QC
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TRUST & PLANT SCALE METRICS STRIP (DARK GRAPHITE) */}
      <section className="bg-[#161D27] border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-x divide-y lg:divide-y-0 divide-white/10">
            {highlights.map((h, idx) => (
              <div key={h.name} className="py-3.5 px-3 sm:py-4 sm:px-4">
                <div
                  className={`text-lg sm:text-xl font-bold tabular-nums leading-tight ${
                    idx === 0 ? "text-[#F5C542]" : "text-white"
                  }`}
                >
                  {h.value_display}
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1">
                  {h.label}
                </div>
                {h.sublabel && (
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    {h.sublabel}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. SCROLLING MAJOR CUSTOMERS MARQUEE */}
      <section className="py-10 bg-[#F5F1E9] border-b border-[#D8E0EA] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-5 pb-2.5 border-b border-[#D8E0EA] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
              Proven Industrial Trust
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
              Major Customers
            </h2>
          </div>
          <span className="text-xs text-[#475569]">
            Serving ~2,600 industrial clients across 23+ states
          </span>
        </div>

        <ClientMarquee clients={clients} />
      </section>

      {/* 4. PRECISION TOOLING CATEGORIES (8 CARDS) */}
      <section className="py-12 sm:py-14 bg-[#F5F1E9] border-b border-[#D8E0EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#D8E0EA]">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
                Product Portfolio
              </div>
              <h2 className="text-2xl font-bold text-[#111827] tracking-tight mt-1">
                Precision Tooling &amp; Engineering Categories
              </h2>
            </div>
            <Link
              to="/products"
              className="text-xs font-semibold text-[#1E3A6E] hover:underline inline-flex items-center gap-1 tabular-nums"
            >
              <span>
                Browse All {categories.length} Categories ({products.length} SKUs)
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/products?category=${encodeURIComponent(cat.slug)}`}
                className="group text-left bg-[#F5F1E9] border border-[#D8E0EA] hover:border-[#1E3A6E] hover:shadow-md rounded-sm overflow-hidden transition-all flex flex-col"
              >
                <div className="h-36 bg-[#F5F1E9] border-b border-[#D8E0EA] p-3 flex items-center justify-center overflow-hidden">
                  {cat.banner_image ? (
                    <img
                      src={cat.banner_image}
                      alt={cat.category_name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <Layers className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#111827] group-hover:text-[#1E3A6E]">
                        {cat.category_name}
                      </h3>
                      <span className="shrink-0 text-[11px] font-mono font-bold px-1.5 py-0.5 bg-[#F5F1E9] border border-[#D8E0EA] text-[#1E3A6E] rounded-sm tabular-nums">
                        {cat.product_count}
                      </span>
                    </div>
                    {cat.diameter_range_label && (
                      <div className="mt-1.5 inline-block text-[11px] font-mono font-semibold text-[#1E3A6E] bg-[#F5F1E9] border border-[#D8E0EA] px-1.5 py-0.5 rounded-sm tabular-nums">
                        {cat.diameter_range_label}
                      </div>
                    )}
                    {cat.short_description && (
                      <p className="mt-2 text-xs text-[#475569] line-clamp-2">
                        {cat.short_description}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#D8E0EA] flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#1E3A6E]">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FEATURED PRECISION CUTTING TOOLS */}
      <section className="py-12 sm:py-14 bg-[#F5F1E9] border-b border-[#D8E0EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#D8E0EA]">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
                Technical Catalogue
              </div>
              <h2 className="text-2xl font-bold text-[#111827] tracking-tight mt-1">
                {selectedCategory
                  ? categories.find((c) => c.slug === selectedCategory)?.category_name ||
                    "Filtered Tooling"
                  : "Featured Precision Cutting Tools"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                className={`px-2.5 py-1 text-xs font-semibold rounded-sm border transition-colors ${
                  selectedCategory === ""
                    ? "bg-[#1E3A6E] text-white border-[#1E3A6E]"
                    : "bg-[#F5F1E9] text-[#475569] border-[#D8E0EA] hover:border-[#1E3A6E]"
                }`}
              >
                Featured
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm border transition-colors ${
                    selectedCategory === cat.slug
                      ? "bg-[#1E3A6E] text-white border-[#1E3A6E]"
                      : "bg-[#F5F1E9] text-[#475569] border-[#D8E0EA] hover:border-[#1E3A6E]"
                  }`}
                >
                  {cat.category_name.split(" - ")[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayedProducts.map((p) => {
              const inShortlist = shortlistSet.has(getShortlistItemKey(p));
              const inCompare = compareSlugs.includes(p.slug);
              return (
                <div
                  key={p.slug}
                  className="bg-[#F5F1E9] border border-[#D8E0EA] hover:border-[#1E3A6E] hover:shadow-md rounded-sm flex flex-col overflow-hidden transition-all"
                >
                  <Link
                    to={`/products/${p.slug}`}
                    className="h-44 bg-[#F5F1E9] border-b border-[#D8E0EA] p-4 flex items-center justify-center relative"
                  >
                    <SafeImage
                      src={p.primary_image}
                      alt={p.product_name}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain"
                      fallbackClassName="flex items-center justify-center text-slate-300"
                    />
                    {p.tool_material && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase bg-[#161D27] text-[#F5C542] rounded-sm">
                        {p.tool_material}
                      </span>
                    )}
                  </Link>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] font-semibold text-[#1E3A6E] uppercase tracking-wider truncate">
                        {p.category_name}
                      </div>
                      <Link
                        to={`/products/${p.slug}`}
                        className="block text-sm font-bold text-[#111827] hover:text-[#1E3A6E] mt-0.5"
                      >
                        {p.product_name}
                      </Link>
                      {p.min_diameter_mm || p.max_diameter_mm ? (
                        <div className="mt-1.5 text-xs font-mono font-semibold text-[#111827] bg-[#F5F1E9] border border-[#D8E0EA] px-2 py-0.5 rounded-sm inline-block tabular-nums">
                          Ø {p.min_diameter_mm} – {p.max_diameter_mm} mm
                        </div>
                      ) : null}
                      {p.short_summary && (
                        <p className="mt-2 text-xs text-[#475569] line-clamp-2">
                          {p.short_summary}
                        </p>
                      )}

                      {p.specs && p.specs.length > 0 && (
                        <div className="mt-3 border-t border-[#D8E0EA] pt-2 space-y-1">
                          {p.specs.slice(0, 2).map((s, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-[11px] gap-2"
                            >
                              <span className="text-[#475569] truncate">
                                {s.parameter}
                              </span>
                              <span className="font-mono font-semibold text-[#111827] tabular-nums shrink-0">
                                {s.value}
                                {s.unit ? ` ${s.unit}` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#D8E0EA] space-y-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAddToShortlist(p)}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${
                            inShortlist
                              ? "bg-emerald-700 text-white"
                              : "bg-[#1E3A6E] hover:bg-[#254785] text-white"
                          }`}
                        >
                          {inShortlist ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Shortlisted</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add to RFQ</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.slug)}
                          className={`px-2.5 py-1.5 text-[11px] font-semibold border rounded-sm transition-colors ${
                            inCompare
                              ? "bg-[#161D27] text-[#F5C542] border-[#161D27]"
                              : "bg-[#F5F1E9] text-[#475569] border-[#CBD5E1] hover:border-[#1E3A6E]"
                          }`}
                          title="Compare Specs"
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {p.datasheet_pdf && (
                        <a
                          href={p.datasheet_pdf}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 py-1 text-[11px] font-semibold text-[#1E3A6E] hover:underline"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Download Datasheet PDF</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. DARK GRAPHITE CONTRAST BAND: PLANT INFRASTRUCTURE & QC LAB */}
      <section className="relative py-12 sm:py-14 bg-[#141B24] text-white border-b border-slate-800 overflow-hidden">
        <div className="absolute inset-0 bg-cad-grid pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8 pb-4 border-b border-white/10">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#F5C542]">
                Plant &amp; Metrology Infrastructure
              </div>
              <h2 className="text-2xl font-bold tracking-tight mt-1">
                {settings.plant_investment_text || "Approx. 20 Cr INR"} Plant •{" "}
                {settings.rcc_area_sqft || "28,500 sq.ft"} RCC Facility
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Equipped with FANUC ROBOCUT Wire EDM, ANCA MX5 Linear, Rollomatic, Widma,
                BFW 5-Axis VMC, and ZOLLER smartCheck 450 + Nikon + Keyence optical QC.
              </p>
            </div>
            <Link
              to="/infrastructure"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F5C542] hover:bg-[#EAB308] text-[#111827] text-xs font-bold uppercase tracking-wider rounded-sm transition-colors shrink-0"
            >
              <span>Explore Machinery Directory (26)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {departments.map((dept) => (
              <Link
                key={dept.slug}
                to={`/infrastructure?dept=${encodeURIComponent(dept.slug)}`}
                className="bg-[#0F1620] border border-white/15 hover:border-[#F5C542] rounded-sm overflow-hidden flex flex-col transition-colors"
              >
                <div className="h-36 bg-slate-900 overflow-hidden">
                  {dept.banner_image ? (
                    <img
                      src={dept.banner_image}
                      alt={dept.department_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Cog className="w-8 h-8 text-slate-600" />
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#F5C542] tabular-nums">
                      {dept.machine_count_label}
                    </div>
                    <h3 className="text-sm font-bold text-white mt-1">
                      {dept.department_name}
                    </h3>
                    {dept.summary && (
                      <p className="mt-1.5 text-xs text-slate-300 line-clamp-3">
                        {dept.summary}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. RE-LAPPING, RE-TIPPING & RE-GRINDING SERVICES STRIP */}
      <section className="py-12 sm:py-14 bg-[#F5F1E9] border-b border-[#D8E0EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#D8E0EA]">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
                Tool Life Extension
              </div>
              <h2 className="text-2xl font-bold text-[#111827] tracking-tight mt-1">
                Precision Re-lapping, Re-tipping &amp; Re-grinding
              </h2>
            </div>
            <Link
              to="/services"
              className="text-xs font-bold uppercase tracking-wider text-[#1E3A6E] hover:underline inline-flex items-center gap-1"
            >
              <span>Explore Process Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {services.map((srv) => (
              <div
                key={srv.slug}
                className="bg-[#F5F1E9] border border-[#D8E0EA] hover:border-[#1E3A6E] rounded-sm overflow-hidden flex flex-col transition-colors"
              >
                <div className="h-44 bg-[#F5F1E9] border-b border-[#D8E0EA] p-3 flex items-center justify-center">
                  <img
                    src={srv.process_diagram_image || srv.primary_image}
                    alt={srv.service_name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#111827]">
                      {srv.service_name}
                    </h3>
                    {srv.summary && (
                      <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
                        {srv.summary}
                      </p>
                    )}

                    {srv.steps && srv.steps.length > 0 && (
                      <ol className="mt-4 space-y-2 border-t border-[#D8E0EA] pt-3">
                        {srv.steps.map((st) => (
                          <li key={st.step_no} className="flex items-start gap-2.5 text-xs">
                            <span className="inline-flex items-center justify-center w-5 h-5 bg-[#161D27] text-[#F5C542] font-mono text-[10px] font-bold rounded-sm shrink-0 tabular-nums">
                              {st.step_no}
                            </span>
                            <div>
                              <div className="font-semibold text-[#111827]">
                                {st.title}
                              </div>
                              {st.detail && (
                                <div className="text-[11px] text-[#475569]">
                                  {st.detail}
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenQuickRfq("Service Inquiry")}
                    className="mt-4 w-full py-2 bg-[#1E3A6E] hover:bg-[#254785] text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors"
                  >
                    Inquire About {srv.service_name}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. INDUSTRIES SERVED GRID */}
      <section className="py-12 sm:py-14 bg-[#F5F1E9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#D8E0EA]">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
                Application Sectors
              </div>
              <h2 className="text-2xl font-bold text-[#111827] tracking-tight mt-1">
                Industries &amp; Machining Capabilities
              </h2>
            </div>
            <Link
              to="/industries"
              className="text-xs font-semibold text-[#1E3A6E] hover:underline inline-flex items-center gap-1 tabular-nums"
            >
              <span>
                {primaryIndustries.length} Primary Sectors • {secondaryIndustries.length}{" "}
                Specialties
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {industries.map((ind) => (
              <Link
                key={ind.slug}
                to={`/products?industry=${encodeURIComponent(ind.slug)}`}
                className="bg-[#F5F1E9] border border-[#D8E0EA] hover:border-[#1E3A6E] hover:bg-[#F5F1E9] rounded-sm p-4 flex items-start gap-3 transition-colors"
              >
                <div className="p-2 bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm text-[#1E3A6E] shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#111827]">
                      {ind.industry_name}
                    </h3>
                    {ind.is_primary_sector === 1 && (
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#F5F1E9] border border-[#D8E0EA] text-[#1E3A6E] rounded-sm">
                        Primary
                      </span>
                    )}
                  </div>
                  {ind.summary && (
                    <p className="mt-1 text-xs text-[#475569]">{ind.summary}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FLOATING SPEC COMPARE BAR */}
      {compareProducts.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-[#161D27] text-white border border-slate-700 shadow-xl rounded-sm px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs">
            <Scale className="w-4 h-4 text-[#F5C542]" />
            <span className="font-semibold tabular-nums">
              {compareProducts.length} selected for Compare
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-3 py-1 bg-[#F5C542] hover:bg-[#EAB308] text-[#111827] text-xs font-bold uppercase tracking-wider rounded-sm"
            >
              Compare
            </button>
            <button
              type="button"
              onClick={() => setCompareSlugs([])}
              className="text-xs text-slate-300 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* SPEC COMPARE MODAL */}
      {compareOpen && compareProducts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="w-full max-w-4xl bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm shadow-xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="px-5 py-3.5 bg-[#161D27] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Side-by-Side Technical Spec Comparison
              </h3>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto p-5">
              <table className="w-full text-xs border-collapse border border-[#D8E0EA]">
                <thead>
                  <tr className="bg-[#F5F1E9]">
                    <th className="border border-[#D8E0EA] p-2.5 text-left font-semibold text-[#475569] uppercase tracking-wider">
                      Parameter
                    </th>
                    {compareProducts.map((p) => (
                      <th
                        key={p.slug}
                        className="border border-[#D8E0EA] p-2.5 text-left font-bold text-[#111827]"
                      >
                        {p.product_name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#D8E0EA] p-2.5 font-medium text-[#475569]">
                      Category
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#D8E0EA] p-2.5">
                        {p.category_name}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-[#D8E0EA] p-2.5 font-medium text-[#475569]">
                      Material
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#D8E0EA] p-2.5">
                        {p.tool_material || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-[#D8E0EA] p-2.5 font-medium text-[#475569]">
                      Diameter Range
                    </td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.slug}
                        className="border border-[#D8E0EA] p-2.5 font-mono tabular-nums"
                      >
                        {p.max_diameter_mm
                          ? `Ø ${p.min_diameter_mm} – ${p.max_diameter_mm} mm`
                          : "Custom"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-[#D8E0EA] p-2.5 font-medium text-[#475569]">
                      Key Specs
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#D8E0EA] p-2.5">
                        <ul className="space-y-1">
                          {p.specs.map((s, i) => (
                            <li key={i} className="font-mono text-[11px]">
                              <span className="text-[#475569]">{s.parameter}:</span>{" "}
                              <span className="font-semibold text-[#111827]">
                                {s.value} {s.unit}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
