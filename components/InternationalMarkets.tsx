"use client";

import React from "react";
import { InternationalContract } from "@/data/market-data";

interface InternationalMarketsProps {
  contracts: InternationalContract[];
}

export default function InternationalMarkets({ contracts }: InternationalMarketsProps) {
  const hasLive = contracts.some((c) => c.isLive);

  return (
    <section className="px-5">
      <div className="apple-surface rounded-[22px] overflow-hidden">
        {/* Section Header */}
        <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B]">
            Mercados Externos & Dólar
          </h3>
          {hasLive && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#137333]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#137333] animate-pulse" />
              En vivo
            </span>
          )}
        </div>

        {/* Continuous iOS Grouped List */}
        <div className="divide-y divide-black/[0.06]">
          {contracts.map((item) => {
            const isUp = item.trend === "up" || item.change.startsWith("+");
            const isDown = item.trend === "down" || item.change.startsWith("-");

            return (
              <div
                key={item.code}
                className="px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-semibold text-[#1D1D1F] truncate">
                      {item.name}
                    </span>
                    {item.isLive && (
                      <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#E6F4EA] text-[#137333] shrink-0">
                        LIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#86868B] mt-0.5 truncate">
                    {item.market} · {item.unit}
                  </p>
                </div>

                <div className="text-right tabular-nums-strict shrink-0">
                  <p className="text-[16px] font-semibold text-[#1D1D1F] tracking-tight">
                    {item.price}
                  </p>
                  <p
                    className={`text-[11px] font-semibold mt-0.5 ${
                      isUp
                        ? "text-[#137333]"
                        : isDown
                        ? "text-[#B91C1C]"
                        : "text-[#86868B]"
                    }`}
                  >
                    {item.change}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
