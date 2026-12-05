import React, { useEffect, useRef, useState } from "react";
import { X, Trash2, Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { getShortlistItemKey, type ShortlistItem } from "../types";
import { generateIdempotencyKey, submitQuoteRequest } from "../api/client";

interface RfqDrawerProps {
  open: boolean;
  items: ShortlistItem[];
  onClose: () => void;
  onUpdateQty: (product: string, qty: number) => void;
  onRemoveItem: (product: string) => void;
  onClearAll: () => void;
}

export const RfqDrawer: React.FC<RfqDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearAll,
}) => {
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

  useEffect(() => {
    if (open) {
      idempotencyKeyRef.current = generateIdempotencyKey();
      setError("");
      setSuccessId("");
    }
  }, [open]);

  if (!open) return null;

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
      fd.append("request_type", items.length > 1 ? "Wishlist Batch RFQ" : "Product RFQ");
      fd.append("contact_name", contactName);
      fd.append("company_name", companyName);
      fd.append("email", email);
      fd.append("phone", phone);
      fd.append("city_state", cityState);
      fd.append("message", message);
      fd.append(
        "items",
        JSON.stringify(
          items.map((i) => ({
            product: i.product,
            source_doctype: i.source_doctype || "Matcut Product",
            source_name: i.source_name || i.product,
            item_code: i.item_code || "",
            product_title: i.product_title,
            quantity: i.quantity,
            notes: i.notes || "",
          }))
        )
      );
      if (drawing) {
        fd.append("drawing", drawing);
      }
      fd.append("idempotency_key", idempotencyKeyRef.current);
      fd.append("website", website);
      const res = await submitQuoteRequest(fd);
      setSuccessId(res.request_id);
      idempotencyKeyRef.current = generateIdempotencyKey();
      onClearAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit RFQ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
      <div className="w-full max-w-lg bg-[#F5F1E9] h-full flex flex-col border-l border-[#E2E8F0] shadow-xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-[#161D27] text-white">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              RFQ Shortlist ({items.length})
            </h2>
            <p className="text-[11px] text-slate-300">
              Submit batch tooling inquiry directly to MATCUT Engineering
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-[#264385] rounded-sm transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {successId ? (
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-sm space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>RFQ Submitted Successfully</span>
              </div>
              <p className="text-xs text-emerald-700">
                Reference ID:{" "}
                <span className="font-mono font-bold">{successId}</span>. Our
                engineering team will review your specifications and respond shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSuccessId("");
                  onClose();
                }}
                className="mt-2 px-3 py-1.5 bg-[#1B365D] text-white text-xs font-semibold rounded-sm"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {/* Shortlisted Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Selected Tooling Items
                  </span>
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearAll}
                      className="text-[11px] text-red-600 hover:underline"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {items.length === 0 ? (
                  <div className="p-4 border border-dashed border-[#CBD5E1] rounded-sm text-center text-xs text-[#475569]">
                    No tools in your shortlist yet. Click &ldquo;+ Add to RFQ&rdquo; on
                    any product card, or submit a custom drawing inquiry below.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-sm">
                    {items.map((item) => {
                      const itemKey = getShortlistItemKey(item);
                      return (
                      <div
                        key={itemKey}
                        className="p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#0F172A] truncate">
                            {item.product_title}
                          </div>
                          {item.category_name && (
                            <div className="text-[11px] text-[#475569] truncate">
                              {item.category_name}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              onUpdateQty(
                                itemKey,
                                Math.max(1, parseInt(e.target.value || "1", 10))
                              )
                            }
                            className="w-16 px-2 py-1 text-xs font-mono border border-[#CBD5E1] rounded-sm text-center tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveItem(itemKey)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Contact Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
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
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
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
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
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
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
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
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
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
                    placeholder="e.g., Chennai, Tamil Nadu"
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                    Technical Requirements / Tolerances
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Specify workpiece material, diameter, tolerance, or coating requirements..."
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                    Attach Part Drawing / CAD (Optional, max 10 MB)
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-[#CBD5E1] rounded-sm text-xs text-[#475569] hover:border-[#1B365D] cursor-pointer">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {drawing
                        ? drawing.name
                        : "PDF, STEP, IGES, DXF, DWG, PNG, JPG"}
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
                  {submitting ? "Submitting RFQ..." : "Submit Quote Request"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
