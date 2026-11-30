import React, { useEffect, useState } from "react";
import { FileText, Download } from "lucide-react";
import { fetchDownloadsPage } from "../api/client";
import type { MatcutDownload } from "../types";

export const DownloadsPage: React.FC = () => {
  const [downloads, setDownloads] = useState<MatcutDownload[]>([]);
  const [docTypeFilter, setDocTypeFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDownloadsPage()
      .then((res) => setDownloads(res.downloads))
      .finally(() => setLoading(false));
  }, []);

  const types = ["All", ...Array.from(new Set(downloads.map((d) => d.doc_type)))];
  const filtered =
    docTypeFilter === "All"
      ? downloads
      : downloads.filter((d) => d.doc_type === docTypeFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[#264385]">
            Technical Documentation
          </div>
          <h1 className="text-3xl font-bold text-[#0F172A] tracking-tight mt-1">
            Catalogues, Profile & Datasheets
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setDocTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm border ${
                docTypeFilter === t
                  ? "bg-[#1B365D] text-white border-[#1B365D]"
                  : "bg-white text-[#475569] border-[#E2E8F0]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#475569]">Loading documents...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-sm p-8 text-center text-sm text-[#475569]">
          No downloadable documents match this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((dl) => (
            <div
              key={dl.name}
              className="bg-white border border-[#E2E8F0] rounded-sm p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-[#F4F6F8] border border-[#E2E8F0] rounded-sm text-[#1B365D] shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 text-[10px] font-mono uppercase bg-[#F4F6F8] border border-[#E2E8F0] text-[#264385] rounded-sm">
                    {dl.doc_type}
                  </span>
                  <h2 className="text-sm font-bold text-[#0F172A] mt-1.5">
                    {dl.title}
                  </h2>
                  {dl.category_name && (
                    <div className="text-xs text-[#475569] mt-0.5">{dl.category_name}</div>
                  )}
                </div>
              </div>

              <a
                href={dl.file}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center justify-center gap-2 py-2 px-3 bg-[#1B365D] hover:bg-[#122643] text-white text-xs font-semibold uppercase tracking-wider rounded-sm transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
