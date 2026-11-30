import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  CheckCircle2,
  Phone,
  Mail,
  MessageSquare,
  ChevronDown,
  Search,
  ClipboardList,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";
import type { CatalogProduct, ProductCategory, WebsiteSettings } from "../types";
import { fetchCatalog } from "../api/client";

interface HeaderProps {
  settings: WebsiteSettings;
  categories: ProductCategory[];
  shortlistCount: number;
  onOpenShortlist: () => void;
  onOpenQuickRfq: (type?: string, product?: CatalogProduct) => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  categories,
  shortlistCount,
  onOpenShortlist,
  onOpenQuickRfq,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CatalogProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!searchOpen || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetchCatalog({ search: searchQuery.trim() });
        setSearchResults(res.products.slice(0, 6));
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const hasContactInfo = Boolean(
    settings.contact_phone || settings.whatsapp_number || settings.contact_email
  );

  const navLinkClass = (path: string) =>
    `px-1.5 py-2 text-[13px] whitespace-nowrap border-b-2 transition-colors focus:outline-none ${
      location.pathname === path
        ? "border-[#1B365D] text-[#1B365D] font-semibold"
        : "border-transparent text-[#0F172A] font-medium hover:text-[#1B365D]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
      {/* Top Utility Bar */}
      <div className="bg-[#122643] text-slate-200 text-xs border-b border-[#1B365D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-medium text-white shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span className="tracking-wide uppercase text-[11px]">
                {settings.iso_certification_label || "ISO 9001:2015 Certified"}
              </span>
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-slate-300 truncate">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                Sold as Advertised • Technical Support Backed
              </span>
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {hasContactInfo && (
              <div className="hidden sm:flex items-center gap-4">
                {settings.contact_phone && (
                  <a
                    href={`tel:${settings.contact_phone}`}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors tabular-nums"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{settings.contact_phone}</span>
                  </a>
                )}
                {settings.whatsapp_number && (
                  <a
                    href={`https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors tabular-nums"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {settings.contact_email && (
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    <Mail className="w-3 h-3" />
                    <span>{settings.contact_email}</span>
                  </a>
                )}
              </div>
            )}
            <Link
              to="/contact"
              className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 hover:text-amber-300 transition-colors"
            >
              Contact an Engineer
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          {settings.brand_logo && (
            <img
              src={settings.brand_logo}
              alt={settings.company_name}
              className="h-11 w-auto object-contain"
            />
          )}
          <div className="leading-tight">
            <div className="text-base sm:text-lg font-bold tracking-tight text-[#1B365D]">
              {settings.company_name || "MAT-CUT SOLUTIONS"}
            </div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-[#475569] tabular-nums">
              Precision Tooling • Est. {settings.founded_year || 2006}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-4">
          <Link to="/" className={navLinkClass("/")}>
            Home
          </Link>
          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <Link
              to="/products"
              className={`inline-flex items-center gap-1 px-1.5 py-2 text-[13px] whitespace-nowrap border-b-2 transition-colors focus:outline-none ${
                location.pathname.startsWith("/products")
                  ? "border-[#1B365D] text-[#1B365D] font-semibold"
                  : "border-transparent text-[#0F172A] font-medium hover:text-[#1B365D]"
              }`}
            >
              <span>Products</span>
              <ChevronDown className="w-4 h-4 text-[#475569]" />
            </Link>

            {megaOpen && (
              <div className="absolute left-0 top-full pt-1 w-[640px] z-50">
                <div className="bg-white border border-[#E2E8F0] shadow-lg rounded-sm p-4">
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#E2E8F0]">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                      Tooling & Engineering Categories ({categories.length})
                    </span>
                    <Link
                      to="/products"
                      onClick={() => setMegaOpen(false)}
                      className="text-xs font-semibold text-[#264385] hover:underline inline-flex items-center gap-1"
                    >
                      <span>View Full Catalogue</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {categories.map((cat) => (
                      <Link
                        key={cat.name}
                        to={`/products?category=${encodeURIComponent(cat.slug)}`}
                        onClick={() => setMegaOpen(false)}
                        className="flex items-start justify-between gap-3 p-2.5 text-left rounded-sm border border-transparent hover:border-[#E2E8F0] hover:bg-[#F4F6F8] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0F172A] truncate">
                            {cat.category_name}
                          </div>
                          {cat.diameter_range_label && (
                            <div className="text-[11px] font-mono text-[#475569] tabular-nums mt-0.5">
                              {cat.diameter_range_label}
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] font-mono font-medium px-1.5 py-0.5 bg-[#F4F6F8] border border-[#E2E8F0] text-[#1B365D] rounded-sm tabular-nums">
                          {cat.product_count}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link to="/infrastructure" className={navLinkClass("/infrastructure")}>
            Infrastructure & QC Lab
          </Link>
          <Link to="/services" className={navLinkClass("/services")}>
            Services
          </Link>
          <Link to="/industries" className={navLinkClass("/industries")}>
            Industries
          </Link>
          <Link to="/downloads" className={navLinkClass("/downloads")}>
            Downloads
          </Link>
          <Link to="/about" className={navLinkClass("/about")}>
            About
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2" ref={searchRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search tooling catalog"
              className="p-2 border border-[#E2E8F0] rounded-sm text-[#475569] hover:text-[#1B365D] hover:border-[#CBD5E1] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            {searchOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white border border-[#E2E8F0] shadow-lg rounded-sm p-3 z-50">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (searchQuery.trim()) {
                      setSearchOpen(false);
                      navigate(
                        `/products?search=${encodeURIComponent(searchQuery.trim())}`
                      );
                    }
                  }}
                  className="flex items-center gap-2 border border-[#CBD5E1] rounded-sm px-2.5 py-1.5 focus-within:border-[#1B365D]"
                >
                  <Search className="w-4 h-4 text-[#475569] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search PCD, Carbide, HSS, CBN, Gauges..."
                    autoFocus
                    className="w-full text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>

                {searchQuery.trim() && (
                  <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                    {searching ? (
                      <div className="py-4 text-center text-xs text-[#475569]">
                        Searching catalogue...
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="py-4 text-center text-xs text-[#475569]">
                        No matching tools found.
                      </div>
                    ) : (
                      searchResults.map((p) => (
                        <button
                          key={p.slug}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`/products/${p.slug}`);
                          }}
                          className="w-full py-2 px-1 flex items-center gap-3 text-left hover:bg-[#F4F6F8] transition-colors"
                        >
                          {p.primary_image && (
                            <img
                              src={p.primary_image}
                              alt={p.product_name}
                              className="w-10 h-10 object-contain bg-white border border-[#E2E8F0] rounded-sm shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#0F172A] truncate">
                              {p.product_name}
                            </div>
                            <div className="text-[11px] text-[#475569] truncate">
                              {p.category_name}
                              {p.max_diameter_mm
                                ? ` • Ø${p.min_diameter_mm}–${p.max_diameter_mm} mm`
                                : ""}
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#264385] shrink-0">
                            Specs →
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenShortlist}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E2E8F0] rounded-sm text-xs font-semibold text-[#1B365D] hover:bg-[#F4F6F8] transition-colors whitespace-nowrap shrink-0"
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">RFQ Shortlist</span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-mono font-bold bg-[#1B365D] text-white rounded-sm tabular-nums">
              {shortlistCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickRfq("Product RFQ")}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors whitespace-nowrap shrink-0"
          >
            <span>Request Quote</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 border border-[#E2E8F0] rounded-sm text-[#0F172A]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-2">
          <Link to="/" className="block py-1.5 text-sm font-semibold text-[#0F172A]">
            Home
          </Link>
          <Link to="/products" className="block py-1.5 text-sm font-semibold text-[#0F172A]">
            Products ({categories.length} Categories)
          </Link>
          <Link to="/infrastructure" className="block py-1.5 text-sm font-medium text-[#0F172A]">
            Infrastructure & QC Lab
          </Link>
          <Link to="/services" className="block py-1.5 text-sm font-medium text-[#0F172A]">
            Reconditioning Services
          </Link>
          <Link to="/industries" className="block py-1.5 text-sm font-medium text-[#0F172A]">
            Industries Served
          </Link>
          <Link to="/downloads" className="block py-1.5 text-sm font-medium text-[#0F172A]">
            Downloads Library
          </Link>
          <Link to="/about" className="block py-1.5 text-sm font-medium text-[#0F172A]">
            About MAT-CUT
          </Link>
          <Link to="/contact" className="block py-1.5 text-sm font-medium text-[#0F172A]">
            Contact an Engineer
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenQuickRfq("Product RFQ");
            }}
            className="w-full mt-2 py-2 bg-[#D97706] text-white text-xs font-semibold uppercase tracking-wider rounded-sm"
          >
            Request Quote
          </button>
        </div>
      )}
    </header>
  );
};
