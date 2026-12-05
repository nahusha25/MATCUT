import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Plus,
  Check,
  Scale,
  FileText,
  X,
  Wrench,
} from "lucide-react";
import { getShortlistItemKey, type CatalogProduct, type ShortlistItem, type SiteBootstrap } from "../types";
import { SafeImage } from "../components/SafeImage";

interface ProductsPageProps {
  bootstrap: SiteBootstrap;
  products: CatalogProduct[];
  shortlist: ShortlistItem[];
  onAddToShortlist: (product: CatalogProduct) => void;
  onOpenQuickRfq: (type?: string, product?: CatalogProduct) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  bootstrap,
  products,
  shortlist,
  onAddToShortlist,
  onOpenQuickRfq,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [sortBy, setSortBy] = useState<"featured" | "name" | "diameter">("featured");
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeCategory = searchParams.get("category") || "";
  const activeIndustry = searchParams.get("industry") || "";
  const minDiaParam = searchParams.get("min_dia") || "";
  const maxDiaParam = searchParams.get("max_dia") || "";
  const searchQuery = searchParams.get("search") || "";

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const filtered = useMemo(() => {
    let list = [...products];
    if (activeCategory) {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (activeIndustry) {
      list = list.filter((p) =>
        p.industries.some((ind) => ind.toLowerCase() === activeIndustry.toLowerCase())
      );
    }
    if (minDiaParam !== "") {
      const minV = parseFloat(minDiaParam);
      if (!isNaN(minV)) {
        list = list.filter(
          (p) => !p.max_diameter_mm || p.max_diameter_mm >= minV
        );
      }
    }
    if (maxDiaParam !== "") {
      const maxV = parseFloat(maxDiaParam);
      if (!isNaN(maxV)) {
        list = list.filter(
          (p) => !p.min_diameter_mm || p.min_diameter_mm <= maxV
        );
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.product_name.toLowerCase().includes(q) ||
          (p.item_code || "").toLowerCase().includes(q) ||
          (p.short_summary || "").toLowerCase().includes(q) ||
          (p.category_name || "").toLowerCase().includes(q) ||
          (p.tool_material || "").toLowerCase().includes(q) ||
          (p.specs || []).some((s) =>
            `${s.parameter} ${s.value}`.toLowerCase().includes(q)
          )
      );
    }

    if (sortBy === "name") {
      list.sort((a, b) => a.product_name.localeCompare(b.product_name));
    } else if (sortBy === "diameter") {
      list.sort((a, b) => (a.min_diameter_mm || 0) - (b.min_diameter_mm || 0));
    } else {
      list.sort((a, b) => (b.is_featured || 0) - (a.is_featured || 0));
    }
    return list;
  }, [products, activeCategory, activeIndustry, minDiaParam, maxDiaParam, searchQuery, sortBy]);

  const shortlistSet = new Set(shortlist.map((s) => getShortlistItemKey(s)));
  const compareProducts = products.filter((p) => compareSlugs.includes(p.slug));

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length >= 4
          ? prev
          : [...prev, slug]
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Page Header */}
      <div className="mb-6 pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
            MATCUT Engineering Catalogue
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight mt-1">
            Precision Cutting Tools, Gauges & Fixtures
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onOpenQuickRfq("Product RFQ")}
          className="px-4 py-2 bg-[#F5C542] hover:bg-[#EAB308] text-[#111827] text-xs font-bold uppercase tracking-wider rounded-sm shrink-0"
        >
          Custom Tool / Drawing RFQ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Mobile Filter Toggle */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="w-full py-2.5 px-4 bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1B365D]"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter Catalogue</span>
            </span>
            <span>{mobileFiltersOpen ? "Hide" : "Show"}</span>
          </button>
        </div>

        {/* Left Sticky Filter Sidebar */}
        <aside
          className={`${
            mobileFiltersOpen ? "block" : "hidden"
          } lg:block lg:sticky lg:top-28 bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm p-4 space-y-5`}
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0]">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1B365D]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter Catalogue</span>
            </span>
            {(activeCategory || activeIndustry || minDiaParam || maxDiaParam || searchQuery) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[11px] text-[#D97706] font-semibold hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          {/* Keyword / SKU Search */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
              Keyword / SKU
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#475569] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => updateParam("search", e.target.value)}
                placeholder="PCD, Carbide, MC-PCD..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          </div>

          {/* Categories */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-2">
              Categories ({bootstrap.categories.length})
            </div>
            <div className="space-y-1.5">
              {bootstrap.categories.map((cat) => (
                <label
                  key={cat.slug}
                  className="flex items-center justify-between gap-2 text-xs cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={activeCategory === cat.slug}
                      onChange={() =>
                        updateParam(
                          "category",
                          activeCategory === cat.slug ? "" : cat.slug
                        )
                      }
                      className="rounded-sm border-[#CBD5E1] text-[#1B365D]"
                    />
                    <span className="truncate text-[#0F172A]">{cat.category_name}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#475569] tabular-nums">
                    {cat.product_count}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Diameter Range */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
              Diameter Range (mm)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Min Ø"
                value={minDiaParam}
                onChange={(e) => updateParam("min_dia", e.target.value)}
                className="px-2.5 py-1.5 text-xs font-mono border border-[#CBD5E1] rounded-sm tabular-nums focus:border-[#1B365D] focus:outline-none"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Max Ø"
                value={maxDiaParam}
                onChange={(e) => updateParam("max_dia", e.target.value)}
                className="px-2.5 py-1.5 text-xs font-mono border border-[#CBD5E1] rounded-sm tabular-nums focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          </div>

          {/* Industries */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
              Industry Sector
            </div>
            <select
              value={activeIndustry}
              onChange={(e) => updateParam("industry", e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-sm bg-[#EBE4D5] focus:border-[#1B365D] focus:outline-none"
            >
              <option value="">All Industries ({bootstrap.industries.length})</option>
              {bootstrap.industries.map((ind) => (
                <option key={ind.slug} value={ind.slug}>
                  {ind.industry_name}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* Right Results Pane */}
        <div className="lg:col-span-3 space-y-4">
          {/* Toolbar */}
          <div className="bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#475569] tabular-nums">
              Showing <span className="font-bold text-[#0F172A]">{filtered.length}</span> of{" "}
              {products.length} products
            </div>

            <div className="flex items-center gap-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "featured" | "name" | "diameter")}
                className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-sm bg-[#EBE4D5]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="diameter">Sort: Diameter</option>
              </select>

              <div className="flex border border-[#CBD5E1] rounded-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 ${
                    viewMode === "grid" ? "bg-[#1B365D] text-white" : "bg-[#EBE4D5] text-[#475569]"
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 ${
                    viewMode === "table" ? "bg-[#1B365D] text-white" : "bg-[#EBE4D5] text-[#475569]"
                  }`}
                  aria-label="Table view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0F172A]">
                No tooling items match the selected filters.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 bg-[#1B365D] text-white text-xs font-semibold uppercase tracking-wider rounded-sm"
              >
                Clear All Filters
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((p) => {
                const inShortlist = shortlistSet.has(getShortlistItemKey(p));
                const inCompare = compareSlugs.includes(p.slug);
                return (
                  <div
                    key={p.slug}
                    className="bg-[#EBE4D5] border border-[#E2E8F0] hover:border-[#1B365D] rounded-sm flex flex-col overflow-hidden transition-colors"
                  >
                    <Link
                      to={`/products/${p.slug}`}
                      className="h-44 bg-[#EBE4D5] border-b border-[#E2E8F0] p-4 flex items-center justify-center relative"
                    >
                      <SafeImage
                        src={p.primary_image}
                        alt={p.product_name}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain"
                        fallbackClassName="flex items-center justify-center text-slate-300"
                      />
                      {p.tool_material && (
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase bg-[#1B365D] text-white rounded-sm">
                          {p.tool_material}
                        </span>
                      )}
                    </Link>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-[11px] font-medium text-[#264385] uppercase tracking-wider truncate">
                          {p.category_name}
                        </div>
                        <Link
                          to={`/products/${p.slug}`}
                          className="block text-sm font-bold text-[#0F172A] hover:text-[#1B365D] mt-0.5"
                        >
                          {p.product_name}
                        </Link>
                        {(p.min_diameter_mm || p.max_diameter_mm) ? (
                          <div className="mt-1.5 text-xs font-mono text-[#0F172A] bg-[#EBE4D5] border border-[#E2E8F0] px-2 py-0.5 rounded-sm inline-block tabular-nums">
                            Ø {p.min_diameter_mm} – {p.max_diameter_mm} mm
                          </div>
                        ) : null}
                        {p.short_summary && (
                          <p className="mt-2 text-xs text-[#475569] line-clamp-2">
                            {p.short_summary}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAddToShortlist(p)}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${
                            inShortlist
                              ? "bg-emerald-700 text-white"
                              : "bg-[#1E3A6E] hover:bg-[#254785] text-white"
                          }`}
                        >
                          {inShortlist ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          <span>{inShortlist ? "Shortlisted" : "Add to RFQ"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.slug)}
                          className={`px-2.5 py-1.5 text-[11px] font-semibold border rounded-sm ${
                            inCompare
                              ? "bg-[#1B365D] text-white border-[#1B365D]"
                              : "bg-[#EBE4D5] text-[#475569] border-[#CBD5E1]"
                          }`}
                          title="Compare Specs"
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#EBE4D5] border-b border-[#E2E8F0] text-left">
                    <th className="p-3 font-semibold uppercase tracking-wider text-[#475569]">Tool</th>
                    <th className="p-3 font-semibold uppercase tracking-wider text-[#475569]">Category</th>
                    <th className="p-3 font-semibold uppercase tracking-wider text-[#475569]">Material</th>
                    <th className="p-3 font-semibold uppercase tracking-wider text-[#475569]">Diameter</th>
                    <th className="p-3 font-semibold uppercase tracking-wider text-[#475569] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filtered.map((p) => {
                    const inShortlist = shortlistSet.has(getShortlistItemKey(p));
                    return (
                      <tr key={p.slug} className="hover:bg-[#EBE4D5]">
                        <td className="p-3 font-semibold text-[#0F172A]">
                          <Link to={`/products/${p.slug}`} className="hover:text-[#1B365D] hover:underline">
                            {p.product_name}
                          </Link>
                          {p.item_code && (
                            <div className="text-[10px] font-mono text-[#475569]">{p.item_code}</div>
                          )}
                        </td>
                        <td className="p-3 text-[#475569]">{p.category_name}</td>
                        <td className="p-3 font-mono">{p.tool_material || "—"}</td>
                        <td className="p-3 font-mono tabular-nums">
                          {p.max_diameter_mm ? `Ø ${p.min_diameter_mm}–${p.max_diameter_mm} mm` : "Custom"}
                        </td>
                        <td className="p-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => onAddToShortlist(p)}
                            className={`px-2.5 py-1 text-[11px] font-semibold uppercase rounded-sm ${
                              inShortlist ? "bg-emerald-700 text-white" : "bg-[#D97706] text-white"
                            }`}
                          >
                            {inShortlist ? "Added" : "+ RFQ"}
                          </button>
                          {p.datasheet_pdf && (
                            <a
                              href={p.datasheet_pdf}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#1B365D] hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Compare Bar & Modal */}
      {compareProducts.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-[#1B365D] text-white border border-slate-600 shadow-xl rounded-sm px-4 py-2.5 flex items-center justify-between gap-4">
          <span className="text-xs font-semibold tabular-nums">
            {compareProducts.length} selected for Compare
          </span>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="px-3 py-1 bg-[#D97706] text-white text-xs font-semibold uppercase rounded-sm"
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

      {compareOpen && compareProducts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="w-full max-w-4xl bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm shadow-xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="px-5 py-3.5 bg-[#1B365D] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Side-by-Side Technical Spec Comparison
              </h3>
              <button type="button" onClick={() => setCompareOpen(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto p-5">
              <table className="w-full text-xs border-collapse border border-[#E2E8F0]">
                <thead>
                  <tr className="bg-[#EBE4D5]">
                    <th className="border border-[#E2E8F0] p-2.5 text-left">Parameter</th>
                    {compareProducts.map((p) => (
                      <th key={p.slug} className="border border-[#E2E8F0] p-2.5 text-left font-bold">
                        {p.product_name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#E2E8F0] p-2.5 font-medium">Diameter</td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#E2E8F0] p-2.5 font-mono tabular-nums">
                        {p.max_diameter_mm ? `Ø ${p.min_diameter_mm} – ${p.max_diameter_mm} mm` : "Custom"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-[#E2E8F0] p-2.5 font-medium">Specs</td>
                    {compareProducts.map((p) => (
                      <td key={p.slug} className="border border-[#E2E8F0] p-2.5">
                        {p.specs.map((s, i) => (
                          <div key={i} className="font-mono text-[11px]">
                            {s.parameter}: <strong>{s.value} {s.unit}</strong>
                          </div>
                        ))}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
