"use client";

import React from "react";

interface MarketRationaleProps {
  headline: string;
  executiveSummary: string;
  localFactors: string[];
  globalFactors: string[];
}

export default function MarketRationale({
  headline,
  executiveSummary,
  localFactors,
  globalFactors,
}: MarketRationaleProps) {
  return (
    <section className="px-5">
      <div className="apple-surface rounded-[22px] px-4 py-3.5">
        <details className="apple-disclosure">
          <summary className="text-[14px] font-semibold text-[#1D1D1F] py-0.5">
            <div className="min-w-0 flex-1">
              <span className="block">¿Por qué se mueve el precio?</span>
              {headline && (
                <span className="block text-[11px] font-normal text-[#6E6E73] truncate mt-0.5">
                  {headline}
                </span>
              )}
            </div>
          </summary>

          <div className="pt-3.5 mt-3 border-t border-black/[0.06] space-y-4 text-[13px] leading-relaxed">
            <p className="text-[#3A3A3C]">{executiveSummary}</p>

            <div className="space-y-3">
              <div className="rounded-2xl bg-[#F5F5F7] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#137333] mb-2">
                  🇦🇷 Factores Locales · Zafra NOA
                </p>
                <ul className="space-y-1.5 text-[12px] text-[#3A3A3C]">
                  {localFactors.map((factor, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#137333] font-bold">·</span>
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl bg-[#F5F5F7] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#0071E3] mb-2">
                  🌐 Factores Globales · USDA / ICE
                </p>
                <ul className="space-y-1.5 text-[12px] text-[#3A3A3C]">
                  {globalFactors.map((factor, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#0071E3] font-bold">·</span>
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
