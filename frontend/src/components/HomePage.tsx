import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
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
import type {
  CatalogProduct,
  ShortlistItem,
  SiteBootstrap,
} from "../types";

interface HomePageProps {
  bootstrap: SiteBootstrap;
  products: CatalogProduct[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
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

export const HomePage: React.FC<HomePageProps> = ({
  bootstrap,
  products,
  selectedCategory,
  onSelectCategory,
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

  const [slideIdx, setSlideIdx] = useState(0);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    if (banners.length <= 1) return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => clearInterval(id);
  }, [banners.length]);

  const activeBanner = banners[slideIdx] || banners[0];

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
  const shortlistSet = new Set(shortlist.map((s) => s.product));

  const primaryIndustries = industries.filter((i) => i.is_primary_sector === 1);
  const secondaryIndustries = industries.filter((i) => i.is_primary_sector !== 1);

  return (
    <main id="top">
      {/* 1. PRECISION INDUSTRIAL HERO SLIDER */}
      {activeBanner && (
        <section className="relative bg-[#122643] border-b border-[#1B365D] overflow-hidden">
          {activeBanner.background_image && (
            <img
              src={activeBanner.background_image}
              alt={activeBanner.slide_title}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#122643] via-[#1B365D]/90 to-[#1B365D]/65" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24">
            <div className="max-w-3xl">
              {activeBanner.eyebrow_label && (
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#122643]/90 border border-slate-600 rounded-sm text-[11px] font-semibold uppercase tracking-widest text-amber-400 mb-4">
                  <span>{activeBanner.eyebrow_label}</span>
                </div>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.12] mb-4">
                {activeBanner.slide_title}
              </h1>

              {activeBanner.subtitle && (
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl mb-7">
                  {activeBanner.subtitle}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {activeBanner.cta_primary_label && (
                  <a
                    href="#categories"
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors"
                  >
                    <span>{activeBanner.cta_primary_label}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                )}
                {activeBanner.cta_secondary_label && (
                  <button
                    type="button"
                    onClick={() => onOpenQuickRfq("Product RFQ")}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 border border-slate-400/50 text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors"
                  >
                    <span>{activeBanner.cta_secondary_label}</span>
                  </button>
                )}
              </div>
            </div>

            {banners.length > 1 && (
              <div className="mt-10 flex items-center justify-between border-t border-slate-700/70 pt-4">
                <div className="flex items-center gap-2">
                  {banners.map((b, idx) => (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 transition-all rounded-sm ${
                        idx === slideIdx
                          ? "w-8 bg-amber-400"
                          : "w-4 bg-slate-500 hover:bg-slate-400"
                      }`}
                    />
                  ))}
                  <span className="ml-2 text-[11px] font-mono text-slate-300 tabular-nums">
                    {String(slideIdx + 1).padStart(2, "0")} /{" "}
                    {String(banners.length).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIdx((prev) => (prev - 1 + banners.length) % banners.length)
                    }
                    className="p-1.5 border border-slate-600 text-slate-200 hover:bg-white/10 rounded-sm"
                    aria-label="Previous slide"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % banners.length)}
                    className="p-1.5 border border-slate-600 text-slate-200 hover:bg-white/10 rounded-sm"
                    aria-label="Next slide"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. TRUST & PLANT SCALE METRICS BAR */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
            {highlights.map((h) => {
              const IconComp = (h.icon_name && ICON_MAP[h.icon_name]) || Award;
              return (
                <div key={h.name} className="py-5 px-4 flex items-start gap-3">
                  <div className="p-2 bg-[#F4F6F8] border border-[#E2E8F0] rounded-sm text-[#1B365D] shrink-0">
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg sm:text-xl font-bold text-[#1B365D] tabular-nums leading-tight">
                      {h.value_display}
                    </div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A] mt-0.5">
                      {h.label}
                    </div>
                    {h.sublabel && (
                      <div className="text-[11px] text-[#475569] truncate">
                        {h.sublabel}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. TOOLING CATEGORIES GRID */}
      <section id="categories" className="py-12 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
              Product Portfolio
            </div>
            <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
              Precision Tooling & Engineering Categories
            </h2>
          </div>
          <span className="text-xs font-mono text-[#475569] tabular-nums">
            {categories.length} Categories • {products.length} Active SKUs
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  onSelectCategory(isActive ? "" : cat.slug);
                  document
                    .getElementById("featured-tools")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`group text-left bg-white border rounded-sm overflow-hidden transition-colors flex flex-col ${
                  isActive
                    ? "border-[#1B365D] ring-1 ring-[#1B365D]"
                    : "border-[#E2E8F0] hover:border-[#1B365D]"
                }`}
              >
                <div className="h-36 bg-white border-b border-[#E2E8F0] p-3 flex items-center justify-center overflow-hidden">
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
                      <h3 className="text-sm font-bold text-[#0F172A] group-hover:text-[#1B365D]">
                        {cat.category_name}
                      </h3>
                      <span className="shrink-0 text-[11px] font-mono font-semibold px-1.5 py-0.5 bg-[#F4F6F8] border border-[#E2E8F0] text-[#1B365D] rounded-sm tabular-nums">
                        {cat.product_count}
                      </span>
                    </div>
                    {cat.diameter_range_label && (
                      <div className="mt-1 inline-block text-[11px] font-mono font-medium text-[#264385] bg-slate-50 border border-[#E2E8F0] px-1.5 py-0.5 rounded-sm tabular-nums">
                        {cat.diameter_range_label}
                      </div>
                    )}
                    {cat.short_description && (
                      <p className="mt-2 text-xs text-[#475569] line-clamp-2">
                        {cat.short_description}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#1B365D]">
                    <span>{isActive ? "Showing Category" : "Filter Tools"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. FEATURED PRECISION CUTTING TOOLS SHOWCASE */}
      <section
        id="featured-tools"
        className="py-12 sm:py-14 bg-white border-y border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#E2E8F0]">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
                Technical Catalogue
              </div>
              <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
                {selectedCategory
                  ? categories.find((c) => c.slug === selectedCategory)?.category_name ||
                    "Filtered Tooling"
                  : "Featured Precision Cutting Tools"}
              </h2>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectCategory("")}
                className={`px-2.5 py-1 text-xs font-semibold rounded-sm border transition-colors ${
                  selectedCategory === ""
                    ? "bg-[#1B365D] text-white border-[#1B365D]"
                    : "bg-[#F4F6F8] text-[#475569] border-[#E2E8F0] hover:border-[#1B365D]"
                }`}
              >
                Featured
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm border transition-colors ${
                    selectedCategory === cat.slug
                      ? "bg-[#1B365D] text-white border-[#1B365D]"
                      : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#1B365D]"
                  }`}
                >
                  {cat.category_name.split(" - ")[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayedProducts.map((p) => {
              const inShortlist = shortlistSet.has(p.name);
              const inCompare = compareSlugs.includes(p.slug);
              return (
                <div
                  key={p.slug}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-sm flex flex-col overflow-hidden hover:border-[#1B365D] transition-colors"
                >
                  <div className="h-44 bg-white border-b border-[#E2E8F0] p-4 flex items-center justify-center relative">
                    {p.primary_image ? (
                      <img
                        src={p.primary_image}
                        alt={p.product_name}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <Wrench className="w-8 h-8 text-slate-300" />
                    )}
                    {p.tool_material && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase bg-[#1B365D] text-white rounded-sm">
                        {p.tool_material}
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] font-medium text-[#264385] uppercase tracking-wider truncate">
                        {p.category_name}
                      </div>
                      <h3 className="text-sm font-bold text-[#0F172A] mt-0.5">
                        {p.product_name}
                      </h3>
                      {(p.min_diameter_mm || p.max_diameter_mm) ? (
                        <div className="mt-1.5 text-xs font-mono text-[#0F172A] bg-white border border-[#E2E8F0] px-2 py-1 rounded-sm inline-block tabular-nums">
                          Ø {p.min_diameter_mm} – {p.max_diameter_mm} mm
                        </div>
                      ) : null}
                      {p.short_summary && (
                        <p className="mt-2 text-xs text-[#475569] line-clamp-2">
                          {p.short_summary}
                        </p>
                      )}

                      {/* Mini Spec Table */}
                      {p.specs && p.specs.length > 0 && (
                        <div className="mt-3 border-t border-[#E2E8F0] pt-2 space-y-1">
                          {p.specs.slice(0, 2).map((s, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-[11px] gap-2"
                            >
                              <span className="text-[#475569] truncate">
                                {s.parameter}
                              </span>
                              <span className="font-mono font-medium text-[#0F172A] tabular-nums shrink-0">
                                {s.value}
                                {s.unit ? ` ${s.unit}` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] space-y-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAddToShortlist(p)}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider rounded-sm transition-colors ${
                            inShortlist
                              ? "bg-emerald-700 text-white"
                              : "bg-[#D97706] hover:bg-[#B45309] text-white"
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
                              ? "bg-[#1B365D] text-white border-[#1B365D]"
                              : "bg-white text-[#475569] border-[#CBD5E1] hover:border-[#1B365D]"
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
                          className="w-full inline-flex items-center justify-center gap-1.5 py-1 text-[11px] font-semibold text-[#1B365D] hover:underline"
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

      {/* 5. RECONDITIONING & TOOL LIFE EXTENSION STRIP */}
      <section id="services" className="py-12 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
              Tool Life Extension
            </div>
            <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
              Precision Re-lapping, Re-tipping & Re-grinding Services
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenQuickRfq("Service Inquiry")}
            className="text-xs font-semibold uppercase tracking-wider text-[#D97706] hover:underline"
          >
            Request Service Quote →
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {services.map((srv) => (
            <div
              key={srv.slug}
              className="bg-white border border-[#E2E8F0] rounded-sm overflow-hidden flex flex-col"
            >
              <div className="h-44 bg-white border-b border-[#E2E8F0] p-3 flex items-center justify-center">
                <img
                  src={srv.process_diagram_image || srv.primary_image}
                  alt={srv.service_name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#1B365D]">
                    {srv.service_name}
                  </h3>
                  {srv.summary && (
                    <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
                      {srv.summary}
                    </p>
                  )}

                  {srv.steps && srv.steps.length > 0 && (
                    <ol className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-3">
                      {srv.steps.map((st) => (
                        <li key={st.step_no} className="flex items-start gap-2.5 text-xs">
                          <span className="inline-flex items-center justify-center w-5 h-5 bg-[#1B365D] text-white font-mono text-[10px] font-bold rounded-sm shrink-0 tabular-nums">
                            {st.step_no}
                          </span>
                          <div>
                            <div className="font-semibold text-[#0F172A]">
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
                  className="mt-4 w-full py-2 border border-[#1B365D] text-[#1B365D] hover:bg-[#1B365D] hover:text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Inquire About {srv.service_name}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. PLANT INFRASTRUCTURE & QUALITY LAB PREVIEW */}
      <section
        id="infrastructure"
        className="py-12 sm:py-14 bg-[#1B365D] text-white border-y border-[#122643]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8 pb-4 border-b border-slate-700">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-amber-400">
                Plant & Metrology Infrastructure
              </div>
              <h2 className="text-2xl font-bold tracking-tight mt-1">
                {settings.plant_investment_text || "Approx. 20 Cr INR"} Plant •{" "}
                {settings.rcc_area_sqft || "28,500 sq.ft"} RCC Facility
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                All-new CNC machinery across PCD, Carbide, Tool Holder, and Gauges &
                Fixtures departments, backed by ZOLLER smartCheck 450, Nikon, and Keyence
                optical metrology.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <div className="px-3 py-2 bg-[#122643] border border-slate-700 rounded-sm">
                <div className="text-[10px] text-slate-400 uppercase">Construction</div>
                <div className="font-bold text-white">
                  {settings.construction_area_sqmtr || "1,750 sq.mtr"}
                </div>
              </div>
              <div className="px-3 py-2 bg-[#122643] border border-slate-700 rounded-sm">
                <div className="text-[10px] text-slate-400 uppercase">Departments</div>
                <div className="font-bold text-white">{departments.length} Sections</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {departments.map((dept) => (
              <div
                key={dept.slug}
                className="bg-[#122643] border border-slate-700 rounded-sm overflow-hidden flex flex-col"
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
                    <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400 tabular-nums">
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
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. INDUSTRIES SERVED STRIP */}
      <section id="industries" className="py-12 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
              Application Sectors
            </div>
            <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
              Industries & Machining Capabilities
            </h2>
          </div>
          <span className="text-xs font-mono text-[#475569] tabular-nums">
            {primaryIndustries.length} Primary Sectors • {secondaryIndustries.length}{" "}
            Specialties
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {industries.map((ind) => (
            <div
              key={ind.slug}
              className="bg-white border border-[#E2E8F0] rounded-sm p-4 flex items-start gap-3"
            >
              <div className="p-2 bg-[#F4F6F8] border border-[#E2E8F0] rounded-sm text-[#1B365D] shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    {ind.industry_name}
                  </h3>
                  {ind.is_primary_sector === 1 && (
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#F4F6F8] border border-[#E2E8F0] text-[#264385] rounded-sm">
                      Primary
                    </span>
                  )}
                </div>
                {ind.summary && (
                  <p className="mt-1 text-xs text-[#475569]">{ind.summary}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. MAJOR CUSTOMERS LOGO WALL */}
      <section
        id="clients"
        className="py-12 sm:py-14 bg-white border-t border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-[#E2E8F0]">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
                Proven Industrial Trust
              </div>
              <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
                Major Customers ({clients.length})
              </h2>
            </div>
            <span className="text-xs text-[#475569]">
              Serving ~2,600 industrial clients across 23+ states
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {clients.map((client) => (
              <div
                key={client.name}
                className="bg-white border border-[#E2E8F0] rounded-sm p-4 h-24 flex flex-col items-center justify-center gap-1.5 hover:border-[#1B365D] transition-colors"
                title={client.client_name}
              >
                {client.logo ? (
                  <img
                    src={client.logo}
                    alt={client.client_name}
                    className="max-h-11 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-bold text-[#1B365D]">
                    {client.client_name}
                  </span>
                )}
                <span className="text-[10px] font-medium text-[#475569] truncate max-w-full">
                  {client.client_name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FLOATING SPEC COMPARE BAR */}
      {compareProducts.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-[#1B365D] text-white border border-slate-600 shadow-xl rounded-sm px-4 py-2.5 flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <Scale className="w-4 h-4 text-amber-400" />
            <span className="font-semibold tabular-nums">
              {compareProducts.length} selected for Spec Compare
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="px-3 py-1 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider rounded-sm"
          >
            Compare Specs
          </button>
          <button
            type="button"
            onClick={() => setCompareSlugs([])}
            className="text-xs text-slate-300 hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {/* SPEC COMPARE MODAL */}
      {compareOpen && compareProducts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="w-full max-w-4xl bg-white border border-[#E2E8F0] rounded-sm shadow-xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="px-5 py-3.5 bg-[#1B365D] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Side-by-Side Technical Spec Comparison
              </h3>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1 hover:bg-[#264385] rounded-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto p-5">
              <table className="w-full text-xs border-collapse border border-[#E2E8F0]">
                <thead>
                  <tr className="bg-[#F4F6F8]">
                    <th className="border border-[#E2E8F0] p-2.5 text-left font-semibold text-[#475569] uppercase tracking-wider">
                      Parameter
                    </th>
                    {compareProducts.map((p) => (
                      <th
                        key={p.slug}
                        className="border border-[#E2E8F0] p-2.5 text-left font-bold text-[#0F172A]"
                      >
                        {p.product_name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#E2E8F0] p-2.5 font-medium text-[#475569]">
                      Category
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#E2E8F0] p-2.5">
                        {p.category_name}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-[#E2E8F0] p-2.5 font-medium text-[#475569]">
                      Material
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#E2E8F0] p-2.5">
                        {p.tool_material || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-[#E2E8F0] p-2.5 font-medium text-[#475569]">
                      Diameter Range
                    </td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.slug}
                        className="border border-[#E2E8F0] p-2.5 font-mono tabular-nums"
                      >
                        {p.max_diameter_mm
                          ? `Ø ${p.min_diameter_mm} – ${p.max_diameter_mm} mm`
                          : "Custom"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-[#E2E8F0] p-2.5 font-medium text-[#475569]">
                      Key Specs
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#E2E8F0] p-2.5">
                        <ul className="space-y-1">
                          {p.specs.map((s, i) => (
                            <li key={i} className="font-mono text-[11px]">
                              <span className="text-[#475569]">{s.parameter}:</span>{" "}
                              <span className="font-semibold text-[#0F172A]">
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
