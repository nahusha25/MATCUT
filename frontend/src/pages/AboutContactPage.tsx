import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageSquare,
  ArrowRight,
  Factory,
} from "lucide-react";
import { generateIdempotencyKey, submitQuoteRequest } from "../api/client";
import type { SiteBootstrap } from "../types";

interface AboutContactPageProps {
  bootstrap: SiteBootstrap;
  mode: "about" | "contact";
}

export const AboutContactPage: React.FC<AboutContactPageProps> = ({
  bootstrap,
  mode,
}) => {
  const { settings, highlights } = bootstrap;

  const [requestType, setRequestType] = useState("Contact an Engineer");
  const [contactName, setContactName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cityState, setCityState] = useState("");
  const [message, setMessage] = useState("");
  const [drawing, setDrawing] = useState<File | null>(null);
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successId, setSuccessId] = useState("");
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const hasAnyContact = Boolean(
    settings.contact_phone ||
      settings.whatsapp_number ||
      settings.contact_email ||
      settings.factory_address ||
      settings.working_hours ||
      settings.google_maps_embed_url
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (phone && !/^\d{10}$/.test(phone)) {
      setError("Phone number must be exactly 10 digits.");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("request_type", requestType);
      fd.append("contact_name", contactName);
      fd.append("company_name", companyName);
      fd.append("email", email);
      fd.append("phone", phone);
      fd.append("city_state", cityState);
      fd.append("message", message);
      if (drawing) fd.append("drawing", drawing);
      fd.append("idempotency_key", idempotencyKeyRef.current);
      fd.append("website", website);
      const res = await submitQuoteRequest(fd);
      setSuccessId(res.request_id);
      idempotencyKeyRef.current = generateIdempotencyKey();
      setContactName("");
      setCompanyName("");
      setEmail("");
      setPhone("");
      setCityState("");
      setMessage("");
      setDrawing(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === "about") {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Header */}
        <div className="pb-4 border-b border-[#D8E0EA] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
              Company Heritage &amp; Quality
            </div>
            <h1 className="text-3xl font-bold text-[#111827] tracking-tight mt-1">
              About {settings.company_name}
            </h1>
            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm text-xs font-semibold text-[#1E3A6E]">
              <ShieldCheck className="w-4 h-4 text-[#F5C542]" />
              <span>{settings.iso_certification_label}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/infrastructure"
              className="px-4 py-2 bg-[#F5F1E9] border border-[#D8E0EA] hover:border-[#1E3A6E] text-[#111827] text-xs font-semibold uppercase tracking-wider rounded-sm inline-flex items-center gap-1.5"
            >
              <Factory className="w-3.5 h-3.5 text-[#1E3A6E]" />
              <span>Machinery &amp; QC Lab</span>
            </Link>
            <Link
              to="/contact"
              className="px-4 py-2 bg-[#F5C542] hover:bg-[#EAB308] text-[#111827] text-xs font-bold uppercase tracking-wider rounded-sm inline-flex items-center gap-1.5"
            >
              <span>Contact an Engineer</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Intro & Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            {settings.about_intro && (
              <div
                className="prose prose-sm max-w-none text-[#475569] leading-relaxed bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm p-6"
                dangerouslySetInnerHTML={{ __html: settings.about_intro }}
              />
            )}

            {settings.quality_guarantee_text && (
              <div className="bg-[#161D27] text-white rounded-sm p-5 border border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#F5C542]">
                  MATCUT Quality Guarantee
                </div>
                <p className="text-sm mt-1 text-slate-200">
                  {settings.quality_guarantee_text}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm p-5">
              <div className="text-xs font-mono font-bold text-[#1E3A6E] tabular-nums">
                {settings.founded_year || 2006}
              </div>
              <div className="text-sm font-bold text-[#111827] mt-0.5">
                Founded as {settings.former_name || "SV Tools"}
              </div>
              <p className="text-xs text-[#475569] mt-1">
                Established precision cutting tool manufacturing operations.
              </p>
            </div>
            <div className="bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm p-5">
              <div className="text-xs font-mono font-bold text-[#1E3A6E] tabular-nums">
                {settings.rebranded_year || 2021}
              </div>
              <div className="text-sm font-bold text-[#111827] mt-0.5">
                Rebranded as {settings.company_name}
              </div>
              <p className="text-xs text-[#475569] mt-1">
                Expanded into {settings.rcc_area_sqft || "28,500 sq.ft"} RCC facility
                ({settings.construction_area_sqmtr || "1,750 sq.mtr"}) with{" "}
                {settings.plant_investment_text || "20 Cr INR"} plant investment.
              </p>
            </div>
          </div>
        </div>

        {/* Plant Metrics */}
        <section className="pt-4">
          <h2 className="text-lg font-bold text-[#111827] mb-3">
            Company Scale &amp; Capabilities
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {highlights.map((h) => (
              <div
                key={h.name}
                className="bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm p-4"
              >
                <div className="text-lg font-bold font-mono text-[#1E3A6E] tabular-nums">
                  {h.value_display}
                </div>
                <div className="text-[11px] font-bold uppercase text-[#111827] mt-0.5">
                  {h.label}
                </div>
                {h.sublabel && (
                  <div className="text-[11px] text-[#475569] mt-0.5 truncate">
                    {h.sublabel}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // mode === "contact"
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="pb-4 border-b border-[#D8E0EA]">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
          Engineering Support &amp; RFQ
        </div>
        <h1 className="text-3xl font-bold text-[#111827] tracking-tight mt-1">
          Contact {settings.company_name}
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Submit part drawings, diameter tolerances, or custom tooling inquiries directly to
          our engineering desk.
        </p>
      </div>

        {/* Right: Contact an Engineer Form + Dynamic Plant Contact Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Plant & Contact Details */}
        <div className="lg:col-span-5 space-y-5">
          {hasAnyContact ? (
            <div className="bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#1E3A6E]">
                Plant &amp; Direct Contact
              </h2>
              <ul className="space-y-3 text-xs text-[#475569]">
                {settings.factory_address && (
                  <li className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#1E3A6E] shrink-0 mt-0.5" />
                    <span>{settings.factory_address}</span>
                  </li>
                )}
                {settings.contact_phone && (
                  <li className="flex items-center gap-2.5 tabular-nums">
                    <Phone className="w-4 h-4 text-[#1E3A6E] shrink-0" />
                    <a href={`tel:${settings.contact_phone}`} className="hover:underline font-medium text-[#111827]">
                      {settings.contact_phone}
                    </a>
                  </li>
                )}
                {settings.whatsapp_number && (
                  <li className="flex items-center gap-2.5 tabular-nums">
                    <MessageSquare className="w-4 h-4 text-[#1E3A6E] shrink-0" />
                    <a
                      href={`https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline font-medium text-[#111827]"
                    >
                      {settings.whatsapp_number}
                    </a>
                  </li>
                )}
                {settings.contact_email && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#1E3A6E] shrink-0" />
                    <a href={`mailto:${settings.contact_email}`} className="hover:underline font-medium text-[#111827]">
                      {settings.contact_email}
                    </a>
                  </li>
                )}
                {settings.working_hours && (
                  <li className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-[#1E3A6E] shrink-0" />
                    <span>{settings.working_hours}</span>
                  </li>
                )}
              </ul>
              {settings.google_maps_embed_url && (
                <div className="pt-2">
                  <iframe
                    src={settings.google_maps_embed_url}
                    title="MATCUT Factory Location"
                    className="w-full h-52 border border-[#D8E0EA] rounded-sm"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#161D27] text-white border border-slate-800 rounded-sm p-6 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5C542]">
                <ShieldCheck className="w-4 h-4" />
                <span>{settings.iso_certification_label || "ISO 9001:2015 Certified"}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {settings.quality_guarantee_text ||
                  "All services and products provided are always sold as advertised, backed by technical support."}
              </p>
              <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-slate-300">
                Facility: {settings.rcc_area_sqft || "28,500 sq.ft"} RCC •{" "}
                {settings.plant_investment_text || "Approx. 20 Cr INR"}
              </div>
            </div>
          )}

          <div className="bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm p-5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#111827]">
              Quick Navigation
            </div>
            <div className="flex flex-col gap-1.5 text-xs">
              <Link to="/products" className="text-[#1E3A6E] hover:underline font-medium">
                Browse 8 Tooling Categories →
              </Link>
              <Link to="/services" className="text-[#1E3A6E] hover:underline font-medium">
                Re-lapping, Re-tipping &amp; Re-grinding Services →
              </Link>
              <Link to="/infrastructure" className="text-[#1E3A6E] hover:underline font-medium">
                Machinery &amp; Quality Check Lab →
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Contact an Engineer / Technical RFQ Form */}
        <div className="lg:col-span-7">
          <div className="bg-[#F5F1E9] border border-[#D8E0EA] rounded-sm overflow-hidden">
            <div className="px-6 py-4 bg-[#161D27] text-white border-b border-slate-800">
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Contact an Application Engineer / Technical RFQ
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Attach CAD/drawing files (.pdf, .step, .stp, .iges, .dxf, .dwg) up to 10 MB
              </p>
            </div>

            <div className="p-6">
              {successId ? (
                <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-sm space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Inquiry Submitted</span>
                  </div>
                  <p className="text-xs text-emerald-700">
                    Reference ID: <span className="font-mono font-bold">{successId}</span>.
                    Our engineering team will review your request and respond shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSuccessId("")}
                    className="mt-2 px-3.5 py-1.5 bg-[#1E3A6E] text-white text-xs font-semibold rounded-sm"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <input
                    type="text"
                    name="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                  />
                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-sm flex items-start gap-2 text-xs text-red-700">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                      Inquiry Type
                    </label>
                    <select
                      value={requestType}
                      onChange={(e) => setRequestType(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm bg-[#F5F1E9] focus:border-[#1E3A6E] focus:outline-none"
                    >
                      <option value="Contact an Engineer">Contact an Engineer</option>
                      <option value="Product RFQ">Product RFQ</option>
                      <option value="Service Inquiry">Service Inquiry</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                        Contact Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1E3A6E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                        Company Name
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1E3A6E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required={!phone}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1E3A6E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                        Phone / Mobile
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        title="Enter a valid 10-digit phone number"
                        placeholder="10-digit mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1E3A6E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                      City / State
                    </label>
                    <input
                      type="text"
                      value={cityState}
                      onChange={(e) => setCityState(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1E3A6E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                      Tooling / Part Details
                    </label>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Specify tool material (PCD, Solid Carbide, HSS, CBN), diameter range, tolerance, or workpiece material..."
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1E3A6E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-[#CBD5E1] rounded-sm text-xs text-[#475569] hover:border-[#1E3A6E] cursor-pointer">
                      <Upload className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {drawing ? drawing.name : "Attach CAD / Drawing (max 10 MB)"}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.step,.stp,.iges,.igs,.dxf,.dwg,.png,.jpg,.jpeg"
                        className="hidden"
                        onChange={(e) => setDrawing(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 bg-[#1E3A6E] hover:bg-[#254785] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors"
                  >
                    {submitting ? "Submitting..." : "Submit Technical Inquiry"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
