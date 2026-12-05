import React, { useEffect, useRef, useState } from "react";
import { X, Upload, CheckCircle2, AlertCircle } from "lucide-react";
import type { CatalogProduct } from "../types";
import { generateIdempotencyKey, submitQuoteRequest } from "../api/client";

interface QuickRfqModalProps {
  open: boolean;
  requestType: string;
  product?: CatalogProduct | null;
  onClose: () => void;
}

export const QuickRfqModal: React.FC<QuickRfqModalProps> = ({
  open,
  requestType,
  product,
  onClose,
}) => {
  const [contactName, setContactName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cityState, setCityState] = useState("");
  const [quantity, setQuantity] = useState(1);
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
  }, [open, product?.name]);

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
      fd.append("request_type", requestType);
      fd.append("contact_name", contactName);
      fd.append("company_name", companyName);
      fd.append("email", email);
      fd.append("phone", phone);
      fd.append("city_state", cityState);
      fd.append("message", message);
      if (product) {
        fd.append(
          "items",
          JSON.stringify([
            {
              product: product.name,
              source_doctype: product.source_doctype || "Matcut Product",
              source_name: product.name,
              item_code: product.item_code || "",
              product_title: product.product_name,
              quantity,
            },
          ])
        );
      }
      if (drawing) fd.append("drawing", drawing);
      fd.append("idempotency_key", idempotencyKeyRef.current);
      fd.append("website", website);
      const res = await submitQuoteRequest(fd);
      setSuccessId(res.request_id);
      idempotencyKeyRef.current = generateIdempotencyKey();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="w-full max-w-lg bg-[#F5F1E9] border border-[#E2E8F0] rounded-sm shadow-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#161D27] text-white flex items-center justify-between border-b border-slate-800">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              {requestType}
            </h2>
            {product && (
              <p className="text-xs text-slate-300 mt-0.5">
                {product.product_name} ({product.category_name})
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-[#264385] rounded-sm"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {successId ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-sm space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Inquiry Received</span>
              </div>
              <p className="text-xs text-emerald-700">
                Reference ID: <span className="font-mono font-bold">{successId}</span>.
                An application engineer will contact you shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSuccessId("");
                  onClose();
                }}
                className="px-3 py-1.5 bg-[#1B365D] text-white text-xs font-semibold rounded-sm"
              >
                Close
              </button>
            </div>
          ) : (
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                    City / State
                  </label>
                  <input
                    type="text"
                    value={cityState}
                    onChange={(e) => setCityState(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
                  />
                </div>
                {product && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                      Estimated Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(Math.max(1, parseInt(e.target.value || "1", 10)))
                      }
                      className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-sm tabular-nums focus:border-[#1B365D] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                  Specifications / Application Notes
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-sm focus:border-[#1B365D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1">
                  Part Drawing / CAD (Optional, max 10 MB)
                </label>
                <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-[#CBD5E1] rounded-sm text-xs text-[#475569] hover:border-[#1B365D] cursor-pointer">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {drawing ? drawing.name : "PDF, STEP, IGES, DXF, DWG, PNG, JPG"}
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
                {submitting ? "Submitting..." : "Submit Request"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
