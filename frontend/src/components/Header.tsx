import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Phone,
  Mail,
  MessageSquare,
  Clock,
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
  const [searchQuery, setSearchQuery] = useState("");
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<CatalogProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
    setSearchDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!searchQuery.trim()) {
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
  }, [searchQuery]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const hasContactInfo = Boolean(
    settings.contact_phone ||
      settings.whatsapp_number ||
      settings.contact_email ||
      settings.working_hours
  );

  const navLinkClass = (path: string) =>
    `px-1 py-2.5 text-[13px] whitespace-nowrap border-b-2 transition-colors focus:outline-none ${
      location.pathname === path
        ? "border-[#1E3A6E] text-[#1E3A6E] font-semibold"
        : "border-transparent text-[#111827] font-medium hover:text-[#1E3A6E]"
    }`;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchDropdownOpen(false);
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/products");
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#EBE4D5] shadow-sm">
      {/* Tier 0: Slim Dark Utility Bar */}
      <div className="bg-[#161D27] text-slate-300 text-xs border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F5C542] shrink-0" />
            <span className="truncate font-medium text-slate-200 tracking-wide text-[11px]">
              ISO 9001:2015 Certified • Precision Tooling Manufacturer Since{" "}
              {settings.founded_year || 2006}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {hasContactInfo && (
              <div className="hidden md:flex items-center gap-4 text-[11px]">
                {settings.contact_phone && (
                  <a
                    href={`tel:${settings.contact_phone}`}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors tabular-nums"
                  >
                    <Phone className="w-3 h-3 text-[#F5C542]" />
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
                    <MessageSquare className="w-3 h-3 text-[#F5C542]" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {settings.contact_email && (
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    <Mail className="w-3 h-3 text-[#F5C542]" />
                    <span>{settings.contact_email}</span>
                  </a>
                )}
                {settings.working_hours && (
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{settings.working_hours}</span>
                  </span>
                )}
              </div>
            )}
            <Link
              to="/contact"
              className="text-[11px] font-semibold uppercase tracking-wider text-[#F5C542] hover:text-[#EAB308] transition-colors whitespace-nowrap"
            >
              Contact &amp; Inquiry
            </Link>
          </div>
        </div>
      </div>

      {/* Tier 1: Main Brand, Prominent B2B Search & RFQ Actions */}
      <div className="bg-[#EBE4D5] border-b border-[#D8E0EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Emblem + Stacked Brand */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            {settings.brand_logo && (
              <img
                src={settings.brand_logo}
                alt={settings.company_name}
                className="h-10 w-auto object-contain"
              />
            )}
            <div className="leading-none">
              <div className="text-base font-extrabold tracking-tight text-[#1E3A6E] whitespace-nowrap">
                MATCUT
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#475569] mt-0.5 whitespace-nowrap">
                SOLUTIONS
              </div>
            </div>
          </Link>

          {/* Center: Prominent B2B Search Bar */}
          <div className="hidden md:block flex-1 max-w-2xl relative" ref={searchRef}>
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-stretch border border-[#CBD5E1] focus-within:border-[#1E3A6E] rounded-sm overflow-hidden bg-[#EBE4D5]"
            >
              <div className="flex items-center pl-3 text-[#475569]">
                <Search className="w-4 h-4 shrink-0" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                placeholder="Search PCD, Solid Carbide (Φ0.1–25mm), HSS, ANCA, Zoller..."
                className="flex-1 px-3 py-2 text-xs text-[#111827] bg-transparent placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="px-2 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="px-4 bg-[#1E3A6E] hover:bg-[#254785] text-white text-[11px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </form>

            {searchDropdownOpen && searchQuery.trim() && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-[#EBE4D5] border border-[#D8E0EA] shadow-xl rounded-sm z-50 max-h-80 overflow-y-auto divide-y divide-[#D8E0EA]">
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
                        setSearchDropdownOpen(false);
                        navigate(`/products/${p.slug}`);
                      }}
                      className="w-full py-2.5 px-3 flex items-center gap-3 text-left hover:bg-[#EBE4D5] transition-colors"
                    >
                      {p.primary_image && (
                        <img
                          src={p.primary_image}
                          alt={p.product_name}
                          className="w-10 h-10 object-contain bg-[#EBE4D5] border border-[#D8E0EA] rounded-sm shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#111827] truncate">
                          {p.product_name}
                        </div>
                        <div className="text-[11px] text-[#475569] truncate">
                          {p.category_name}
                          {p.max_diameter_mm
                            ? ` • Ø${p.min_diameter_mm}–${p.max_diameter_mm} mm`
                            : ""}
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A6E] shrink-0">
                        View Specs →
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right: Shortlist (when items added) + Request Quote */}
          <div className="flex items-center gap-2 shrink-0">
            {shortlistCount > 0 && (
              <button
                type="button"
                onClick={onOpenShortlist}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D8E0EA] hover:border-[#1E3A6E] rounded-md text-xs font-semibold text-[#111827] hover:bg-[#EBE4D5] transition-colors whitespace-nowrap shrink-0"
              >
                <ClipboardList className="w-4 h-4 text-[#1E3A6E] shrink-0" />
                <span className="hidden sm:inline">Shortlist</span>
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-mono font-bold bg-[#1E3A6E] text-white rounded-sm tabular-nums">
                  {shortlistCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenQuickRfq("Product RFQ")}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E3A6E] hover:bg-[#254785] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <span>Request Quote</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 border border-[#D8E0EA] rounded-sm text-[#111827]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Dedicated Navigation Bar */}
      <div className="hidden lg:block bg-[#EBE4D5] border-b border-[#D8E0EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <nav className="flex items-center gap-6">
            <Link to="/" className={navLinkClass("/")}>
              Home
            </Link>
            <Link to="/about" className={navLinkClass("/about")}>
              About
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <Link
                to="/products"
                className={`inline-flex items-center gap-1 px-1 py-2.5 text-[13px] whitespace-nowrap border-b-2 transition-colors focus:outline-none ${
                  location.pathname.startsWith("/products")
                    ? "border-[#1E3A6E] text-[#1E3A6E] font-semibold"
                    : "border-transparent text-[#111827] font-medium hover:text-[#1E3A6E]"
                }`}
              >
                <span>Products</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#475569]" />
              </Link>

              {megaOpen && (
                <div className="absolute left-0 top-full pt-0.5 w-[640px] z-50">
                  <div className="bg-[#EBE4D5] border border-[#D8E0EA] shadow-xl rounded-sm p-4">
                    <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#D8E0EA]">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                        Tooling &amp; Engineering Categories ({categories.length})
                      </span>
                      <Link
                        to="/products"
                        onClick={() => setMegaOpen(false)}
                        className="text-xs font-semibold text-[#1E3A6E] hover:underline inline-flex items-center gap-1"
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
                          className="flex items-start justify-between gap-3 p-2.5 text-left rounded-sm border border-transparent hover:border-[#D8E0EA] hover:bg-[#EBE4D5] transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#111827] truncate">
                              {cat.category_name}
                            </div>
                            {cat.diameter_range_label && (
                              <div className="text-[11px] font-mono text-[#475569] tabular-nums mt-0.5">
                                {cat.diameter_range_label}
                              </div>
                            )}
                          </div>
                          <span className="shrink-0 text-[11px] font-mono font-semibold px-1.5 py-0.5 bg-[#EBE4D5] border border-[#D8E0EA] text-[#1E3A6E] rounded-sm tabular-nums">
                            {cat.product_count}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link to="/services" className={navLinkClass("/services")}>
              Services
            </Link>
            <Link to="/infrastructure" className={navLinkClass("/infrastructure")}>
              Machinery &amp; QC
            </Link>
            <Link to="/industries" className={navLinkClass("/industries")}>
              Sectors
            </Link>
            <Link to="/contact" className={navLinkClass("/contact")}>
              Contact
            </Link>
          </nav>

          <div className="text-[11px] font-mono text-[#475569] tabular-nums whitespace-nowrap">
            ISO 9001:2015 • {settings.rcc_area_sqft || "28,500 sq.ft"} RCC Plant
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-b border-[#D8E0EA] bg-[#EBE4D5] px-4 py-3 space-y-2.5">
          <form onSubmit={handleSearchSubmit} className="flex gap-1.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PCD, Carbide, HSS, CBN..."
              className="flex-1 px-3 py-1.5 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1E3A6E] focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#1E3A6E] text-white text-xs font-semibold uppercase rounded-sm"
            >
              Search
            </button>
          </form>

          <div className="divide-y divide-[#D8E0EA]">
            <Link to="/" className="block py-2 text-sm font-semibold text-[#111827]">
              Home
            </Link>
            <Link to="/products" className="block py-2 text-sm font-semibold text-[#111827]">
              Products ({categories.length} Categories)
            </Link>
            <Link to="/infrastructure" className="block py-2 text-sm font-medium text-[#111827]">
              Machinery &amp; QC
            </Link>
            <Link to="/services" className="block py-2 text-sm font-medium text-[#111827]">
              Services
            </Link>
            <Link to="/industries" className="block py-2 text-sm font-medium text-[#111827]">
              Industries
            </Link>
            <Link to="/about" className="block py-2 text-sm font-medium text-[#111827]">
              About
            </Link>
            <Link to="/contact" className="block py-2 text-sm font-medium text-[#111827]">
              Contact
            </Link>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenQuickRfq("Product RFQ");
            }}
            className="w-full py-2.5 bg-[#1E3A6E] text-white text-xs font-semibold uppercase tracking-wider rounded-sm"
          >
            Request Quote
          </button>
        </div>
      )}
    </header>
  );
};
