import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Phone, Mail, MapPin, Clock, MessageSquare } from "lucide-react";
import type { ProductCategory, WebsiteSettings } from "../types";

interface FooterProps {
  settings: WebsiteSettings;
  categories: ProductCategory[];
  onOpenQuickRfq: (type?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  categories,
  onOpenQuickRfq,
}) => {
  const hasAnyContact = Boolean(
    settings.contact_phone ||
      settings.whatsapp_number ||
      settings.contact_email ||
      settings.factory_address ||
      settings.working_hours
  );

  return (
    <footer className="bg-[#1B365D] text-slate-200 border-t border-[#122643]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand & Guarantee */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            {settings.brand_logo && (
              <div className="bg-white p-1.5 rounded-sm">
                <img
                  src={settings.brand_logo}
                  alt={settings.company_name}
                  className="h-10 w-auto object-contain"
                />
              </div>
            )}
            <div>
              <div className="text-base font-bold text-white tracking-tight">
                {settings.company_name}
              </div>
              <div className="text-[11px] text-slate-300 uppercase tracking-wider tabular-nums">
                Est. {settings.founded_year || 2006}
                {settings.former_name ? ` • Formerly ${settings.former_name}` : ""}
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-4">
            {settings.footer_tagline ||
              "Precision Cutting Tooling & Engineering Solutions."}
          </p>
          <div className="inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#122643] border border-slate-700 rounded-sm text-xs text-slate-100">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{settings.iso_certification_label || "ISO 9001:2015 Certified"}</span>
          </div>
        </div>

        {/* Product Categories */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3 pb-2 border-b border-slate-700">
            Product Categories
          </h3>
          <ul className="space-y-1.5">
            {categories.map((cat) => (
              <li key={cat.slug}>
                <Link
                  to={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className="text-xs text-slate-300 hover:text-white transition-colors"
                >
                  {cat.category_name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3 pb-2 border-b border-slate-700">
            Engineering & Support
          </h3>
          <ul className="space-y-2 text-xs text-slate-300">
            <li>
              <Link to="/infrastructure" className="hover:text-white transition-colors">
                Machinery & QC Lab
              </Link>
            </li>
            <li>
              <Link to="/services" className="hover:text-white transition-colors">
                Re-lapping, Re-tipping & Re-grinding
              </Link>
            </li>
            <li>
              <Link to="/industries" className="hover:text-white transition-colors">
                Industries Served
              </Link>
            </li>
            <li>
              <Link to="/downloads" className="hover:text-white transition-colors">
                Technical Downloads & Profile PDF
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About MAT-CUT SOLUTIONS
              </Link>
            </li>
            <li>
              <Link
                to="/contact"
                className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
              >
                Contact an Application Engineer
              </Link>
            </li>
          </ul>
        </div>

        {/* Dynamic Contact Block */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3 pb-2 border-b border-slate-700">
            {hasAnyContact ? "Plant & Contact" : "Technical Inquiries"}
          </h3>
          {hasAnyContact ? (
            <ul className="space-y-2.5 text-xs text-slate-300">
              {settings.factory_address && (
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{settings.factory_address}</span>
                </li>
              )}
              {settings.contact_phone && (
                <li className="flex items-center gap-2 tabular-nums">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`tel:${settings.contact_phone}`} className="hover:text-white">
                    {settings.contact_phone}
                  </a>
                </li>
              )}
              {settings.whatsapp_number && (
                <li className="flex items-center gap-2 tabular-nums">
                  <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
                  <a
                    href={`https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white"
                  >
                    {settings.whatsapp_number}
                  </a>
                </li>
              )}
              {settings.contact_email && (
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`mailto:${settings.contact_email}`} className="hover:text-white">
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings.working_hours && (
                <li className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{settings.working_hours}</span>
                </li>
              )}
            </ul>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                {settings.quality_guarantee_text ||
                  "All services and products provided are always sold as advertised, backed by technical support."}
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickRfq("Product RFQ")}
                className="inline-flex items-center px-3.5 py-2 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors"
              >
                Submit Technical RFQ
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#122643] border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            © {new Date().getFullYear()} {settings.company_name}. All rights reserved.
          </span>
          <span>
            Plant Infrastructure: {settings.plant_investment_text || "20 Cr INR"} •{" "}
            {settings.rcc_area_sqft || "28,500 sq.ft"} RCC
          </span>
        </div>
      </div>
    </footer>
  );
};
