import React from "react";
import type { MatcutClient } from "../types";

interface ClientMarqueeProps {
  clients: MatcutClient[];
}

export const ClientMarquee: React.FC<ClientMarqueeProps> = ({ clients }) => {
  if (!clients || clients.length === 0) return null;

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-24 bg-gradient-to-r from-[#EBE4D5] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-24 bg-gradient-to-l from-[#EBE4D5] to-transparent z-10" />

      <div className="matcut-marquee-track py-1">
        {[0, 1].map((dupIdx) => (
          <div key={dupIdx} className="flex flex-nowrap gap-4 pr-4 shrink-0">
            {clients.map((client) => (
              <div
                key={`${dupIdx}-${client.name}`}
                className="w-48 shrink-0 bg-[#EBE4D5] border border-[#E2E8F0] hover:border-[#1B365D] rounded-sm p-4 h-24 flex flex-col items-center justify-center gap-1.5 transition-colors"
                title={client.client_name}
              >
                {client.logo ? (
                  <img
                    src={client.logo}
                    alt={client.client_name}
                    className="max-h-11 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-bold text-[#1B365D]">
                    {client.client_name}
                  </span>
                )}
                <span className="text-[10px] font-medium text-[#475569] truncate max-w-full">
                  {client.client_name}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
