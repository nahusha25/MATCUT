import React, { useState } from "react";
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
} from "lucide-react";
import { submitQuoteRequest } from "../api/client";
import { ClientMarquee } from "../components/ClientMarquee";
import type { SiteBootstrap } from "../types";

interface AboutContactPageProps {
  bootstrap: SiteBootstrap;
  mode: "about" | "contact";
}

export const AboutContactPage: React.FC<AboutContactPageProps> = ({
  bootstrap,
  mode,
}) => {
  const { settings, highlights, clients } = bootstrap;

  const [requestType, setRequestType] = useState("Contact an Engineer");
  const [contactName, setContactName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cityState, setCityState] = useState("");
  const [message, setMessage] = useState("");
  const [drawing, setDrawing] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successId, setSuccessId] = useState("");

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
      const res = await submitQuoteRequest(fd);
      setSuccessId(res.request_id);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Heritage & Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
              {mode === "about" ? "Company Heritage & Quality" : "Engineering Support & RFQ"}
            </div>
            <h1 className="text-3xl font-bold text-[#0F172A] tracking-tight mt-1">
              {settings.company_name}
            </h1>
            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-white border border-[#E2E8F0] rounded-sm text-xs font-semibold text-[#1B365D]">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>{settings.iso_certification_label}</span>
            </div>
          </div>

          {settings.about_intro && (
            <div
              className="prose prose-sm max-w-none text-[#475569] leading-relaxed bg-white border border-[#E2E8F0] rounded-sm p-6"
              dangerouslySetInnerHTML={{ __html: settings.about_intro }}
            />
          )}

          {/* Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-sm p-4">
              <div className="text-xs font-mono font-bold text-[#264385] tabular-nums">
                {settings.founded_year || 2006}
              </div>
              <div className="text-sm font-bold text-[#0F172A] mt-0.5">
                Founded as {settings.former_name || "SV Tools"}
              </div>
              <p className="text-xs text-[#475569] mt-1">
                Established precision cutting tool manufacturing operations.
              </p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-sm p-4">
              <div className="text-xs font-mono font-bold text-[#264385] tabular-nums">
                {settings.rebranded_year || 2021}
              </div>
              <div className="text-sm font-bold text-[#0F172A] mt-0.5">
                Rebranded as {settings.company_name}
              </div>
              <p className="text-xs text-[#475569] mt-1">
                Expanded into {settings.rcc_area_sqft || "28,500 sq.ft"} RCC facility with{" "}
                {settings.plant_investment_text || "20 Cr INR"} plant investment.
              </p>
            </div>
          </div>

          {settings.quality_guarantee_text && (
            <div className="bg-[#161D27] text-white rounded-sm p-5 border border-slate-800">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#F5C542]">
                MAT-CUT Quality Guarantee
              </div>
              <p className="text-sm mt-1 text-slate-200">{settings.quality_guarantee_text}</p>
            </div>
          )}

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {highlights.map((h) => (
              <div key={h.name} className="bg-white border border-[#E2E8F0] rounded-sm p-3.5">
                <div className="text-lg font-bold font-mono text-[#1B365D] tabular-nums">
                  {h.value_display}
                </div>
                <div className="text-[11px] font-semibold uppercase text-[#0F172A]">
                  {h.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Contact an Engineer Form + Dynamic Plant Contact Info */}
        <div className="lg:col-span-5 space-y-5">
          {hasAnyContact && (
            <div className="bg-white border border-[#E2E8F0] rounded-sm p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#1B365D]">
                Plant & Direct Contact
              </h2>
              <ul className="space-y-2.5 text-xs text-[#475569]">
                {settings.factory_address && (
                  <li className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />
                    <span>{settings.factory_address}</span>
                  </li>
                )}
                {settings.contact_phone && (
                  <li className="flex items-center gap-2 tabular-nums">
                    <Phone className="w-4 h-4 text-[#1B365D] shrink-0" />
                    <a href={`tel:${settings.contact_phone}`} className="hover:underline">
                      {settings.contact_phone}
                    </a>
                  </li>
                )}
                {settings.whatsapp_number && (
                  <li className="flex items-center gap-2 tabular-nums">
                    <MessageSquare className="w-4 h-4 text-[#1B365D] shrink-0" />
                    <span>{settings.whatsapp_number}</span>
                  </li>
                )}
                {settings.contact_email && (
                  <li className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#1B365D] shrink-0" />
                    <a href={`mailto:${settings.contact_email}`} className="hover:underline">
                      {settings.contact_email}
                    </a>
                  </li>
                )}
                {settings.working_hours && (
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#1B365D] shrink-0" />
                    <span>{settings.working_hours}</span>
                  </li>
                )}
              </ul>
            </div>
          )}

          <div className="bg-white border border-[#D8E0EA] rounded-sm overflow-hidden">
            <div className="px-5 py-4 bg-[#161D27] text-white border-b border-slate-800">
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Contact an Application Engineer / Technical RFQ
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Attach CAD/drawing files (.pdf, .step, .stp, .iges, .dxf, .dwg) up to 10 MB
              </p>
            </div>

            <div className="p-5">
              {successId ? (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-sm space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Inquiry Submitted</span>
                  </div>
                  <p className="text-xs text-emerald-700">
                    Reference ID: <span className="font-mono font-bold">{successId}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSuccessId("")}
                    className="px-3 py-1.5 bg-[#1B365D] text-white text-xs font-semibold rounded-sm"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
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
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm bg-white"
                    >
                      <option value="Contact an Engineer">Contact an Engineer</option>
                      <option value="Product RFQ">Product RFQ</option>
                      <option value="Service Inquiry">Service Inquiry</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                        Contact Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm"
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
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required={!phone}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                        Phone / Mobile
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm"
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
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                      Tooling / Part Details
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-[#CBD5E1] rounded-sm text-xs text-[#475569] hover:border-[#1B365D] cursor-pointer">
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
                    className="w-full py-2.5 bg-[#1E3A6E] hover:bg-[#254785] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider rounded-sm"
                  >
                    {submitting ? "Submitting..." : "Submit Technical Inquiry"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Major Customers Scrolling Marquee */}
      <section className="pt-8 border-t border-[#E2E8F0] bg-white p-6 rounded-sm border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4 pb-3 border-b border-[#E2E8F0]">
          <h2 className="text-xl font-bold text-[#0F172A]">
            Major Customers
          </h2>
          <span className="text-xs text-[#475569]">
            Serving ~2,600 industrial clients across 23+ states
          </span>
        </div>
        <ClientMarquee clients={clients} />
      </section>
    </div>
  );
};
