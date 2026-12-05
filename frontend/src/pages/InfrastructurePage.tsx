import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Cog, Factory, ShieldCheck } from "lucide-react";
import { fetchInfrastructurePage } from "../api/client";
import type { InfrastructurePageData } from "../types";

export const InfrastructurePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<InfrastructurePageData | null>(null);
  const [loading, setLoading] = useState(true);

  const activeDept = searchParams.get("dept") || "all";

  useEffect(() => {
    fetchInfrastructurePage()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#475569]">
        Loading Plant & QC Lab Directory...
      </div>
    );
  }

  if (!data) return null;

  const visibleDepartments =
    activeDept === "all"
      ? data.departments
      : data.departments.filter((d) => d.slug === activeDept);

  return (
    <div>
      {/* Plant Overview Banner */}
      <section className="relative bg-gradient-to-br from-[#141B24] to-[#1C2533] text-white border-b border-slate-800 py-12 overflow-hidden">
        <div className="absolute inset-0 bg-cad-grid pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="border-l-2 border-[#F5C542] pl-3 text-[11px] font-bold uppercase tracking-widest text-[#F5C542]">
            Manufacturing &amp; Quality Assurance Infrastructure
          </div>
          <h1 className="text-3xl font-bold tracking-tight mt-2">
            Machinery &amp; Quality Check Lab ({data.total_machines} Systems)
          </h1>
          <p className="text-sm text-slate-300 mt-2 max-w-3xl">
            All-new precision CNC grinding, wire-cut EDM, 5-axis VMC, and German/Japanese
            optical metrology equipment across 5 dedicated plant sections.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 max-w-2xl">
            <div className="p-3.5 bg-[#0F1620] border border-white/15 rounded-sm">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Plant Investment</div>
              <div className="text-base font-bold font-mono text-[#F5C542] tabular-nums mt-0.5">
                {data.plant_summary.plant_investment_text || "Approx. 20 Cr INR"}
              </div>
            </div>
            <div className="p-3.5 bg-[#0F1620] border border-white/15 rounded-sm">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Construction Area</div>
              <div className="text-base font-bold font-mono tabular-nums mt-0.5">
                {data.plant_summary.construction_area_sqmtr || "1,750 sq.mtr"}
              </div>
            </div>
            <div className="p-3.5 bg-[#0F1620] border border-white/15 rounded-sm">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">RCC Facility</div>
              <div className="text-base font-bold font-mono tabular-nums mt-0.5">
                {data.plant_summary.rcc_area_sqft || "28,500 sq.ft"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Department Tabs */}
      <div className="bg-[#F5F1E9] border-b border-[#D8E0EA] sticky top-[136px] z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-nowrap sm:flex-wrap overflow-x-auto items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className={`shrink-0 px-3 py-1.5 text-xs font-semibold rounded-sm border transition-colors ${
              activeDept === "all"
                ? "bg-[#1B365D] text-white border-[#1B365D]"
                : "bg-[#F5F1E9] text-[#475569] border-[#E2E8F0] hover:border-[#1B365D]"
            }`}
          >
            All Departments ({data.total_machines})
          </button>
          {data.departments.map((dept) => (
            <button
              key={dept.slug}
              type="button"
              onClick={() => setSearchParams({ dept: dept.slug })}
              className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors ${
                activeDept === dept.slug
                  ? "bg-[#1B365D] text-white border-[#1B365D]"
                  : "bg-[#F5F1E9] text-[#475569] border-[#E2E8F0] hover:border-[#1B365D]"
              }`}
            >
              {dept.department_name} ({dept.machines.length})
            </button>
          ))}
        </div>
      </div>

      {/* Department Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        {visibleDepartments.map((dept) => (
          <section key={dept.slug} className="space-y-4">
            <div className="pb-3 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#264385]">
                  <Factory className="w-3.5 h-3.5" />
                  <span>{dept.machine_count_label}</span>
                </div>
                <h2 className="text-xl font-bold text-[#0F172A] mt-0.5">
                  {dept.department_name}
                </h2>
                {dept.summary && (
                  <p className="text-xs text-[#475569] mt-1 max-w-3xl">{dept.summary}</p>
                )}
              </div>
            </div>

            {dept.machines.length === 0 ? (
              <div className="bg-[#F5F1E9] border border-[#E2E8F0] rounded-sm p-6 text-xs text-[#475569] flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#1B365D] shrink-0" />
                <span>{dept.summary}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {dept.machines.map((m) => (
                  <div
                    key={m.name}
                    className="bg-[#F5F1E9] border border-[#E2E8F0] rounded-sm overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-48 h-48 sm:h-auto bg-slate-100 border-b sm:border-b-0 sm:border-r border-[#E2E8F0] shrink-0 flex items-center justify-center">
                      {m.photo ? (
                        <img
                          src={m.photo}
                          alt={m.machine_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Cog className="w-8 h-8 text-slate-400" />
                      )}
                    </div>
                    <div className="p-4 flex-1 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0F172A]">
                          {m.machine_name}
                        </h3>
                        {m.quantity > 1 && (
                          <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#1B365D] text-white rounded-sm tabular-nums">
                            Qty: {m.quantity}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[#475569]">
                        {m.make && <span>Make: <strong className="text-[#0F172A]">{m.make}</strong></span>}
                        {m.origin_country && <span>• Origin: <strong className="text-[#0F172A]">{m.origin_country}</strong></span>}
                        {m.serial_number && <span>• S/N: {m.serial_number}</span>}
                      </div>

                      {m.application && (
                        <p className="text-xs text-[#475569]">{m.application}</p>
                      )}

                      {m.specs && m.specs.length > 0 && (
                        <div className="pt-2 border-t border-[#E2E8F0] space-y-1">
                          {m.specs.map((s, idx) => (
                            <div key={idx} className="flex justify-between gap-2 text-[11px]">
                              <span className="text-[#475569]">{s.parameter}</span>
                              <span className="font-mono font-semibold text-[#0F172A] tabular-nums text-right">
                                {s.value} {s.unit}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
