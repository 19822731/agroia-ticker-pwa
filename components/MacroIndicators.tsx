"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
import { MacroIndicator } from "@/data/market-data";

interface MacroIndicatorsProps {
  indicators: MacroIndicator[];
}

export default function MacroIndicators({ indicators }: MacroIndicatorsProps) {
  const getImpactPill = (impact: "alcista" | "bajista" | "neutral") => {
    switch (impact) {
      case "alcista":
        return { label: "Alcista", classes: "bg-[#E6F4EA] text-[#137333]" };
      case "bajista":
        return { label: "Bajista", classes: "bg-[#FEE2E2] text-[#B91C1C]" };
      default:
        return { label: "Neutral", classes: "bg-black/[0.06] text-[#6E6E73]" };
    }
  };

  return (
    <section className="px-5">
      <div className="apple-surface rounded-[22px] overflow-hidden">
        <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B]">
            Fundamentos Globales · USDA
          </h3>
          <a
            href="https://agroia-dashboard.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#0071E3] hover:underline"
          >
            <span>Inteligencia</span>
            <ArrowUpRight size={12} />
          </a>
        </div>

        <div className="divide-y divide-black/[0.06]">
          {indicators.map((item) => {
            const pill = getImpactPill(item.marketImpact);
            return (
              <div key={item.country} className="px-4 py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[17px] leading-none">{item.flag}</span>
                    <span className="text-[14px] font-semibold text-[#1D1D1F] truncate">
                      {item.country}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${pill.classes}`}
                    >
                      {pill.label}
                    </span>
                  </div>

                  <div className="text-right tabular-nums-strict shrink-0">
                    <span className="text-[13px] font-semibold text-[#1D1D1F]">
                      {item.productionEstimate}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ml-1.5 ${
                        item.changeYoY.startsWith("+")
                          ? "text-[#137333]"
                          : "text-[#B45309]"
                      }`}
                    >
                      {item.changeYoY}
                    </span>
                  </div>
                </div>

                <p className="text-[12px] text-[#6E6E73] leading-snug pl-7">
                  {item.keyDriver}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
