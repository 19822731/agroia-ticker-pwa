"use client";

import React from "react";
import { Globe, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { MacroIndicator } from "@/data/market-data";

interface MacroIndicatorsProps {
  indicators: MacroIndicator[];
}

export default function MacroIndicators({ indicators }: MacroIndicatorsProps) {
  const getImpactBadge = (impact: "alcista" | "bajista" | "neutral") => {
    switch (impact) {
      case "alcista":
        return {
          label: "Impulso Alcista",
          classes: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
          icon: <ArrowUpRight size={12} />,
        };
      case "bajista":
        return {
          label: "Presión Bajista",
          classes: "bg-red-500/15 text-red-400 border-red-500/30",
          icon: <ArrowDownRight size={12} />,
        };
      default:
        return {
          label: "Impacto Neutral",
          classes: "bg-gray-500/15 text-gray-400 border-gray-500/30",
          icon: <Minus size={12} />,
        };
    }
  };

  return (
    <div className="bg-[#111827] rounded-2xl p-4 border border-gray-800 shadow-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <Globe size={15} className="text-emerald-400" />
          <h3 className="text-xs font-bold text-gray-200">
            Fundamentos Globales (Reportes USDA)
          </h3>
        </div>
        <span className="text-[10px] text-gray-500 font-mono">Oferta & Zafra Mundial</span>
      </div>

      <p className="text-[11px] text-gray-400 mb-3 leading-relaxed">
        Datos oficiales del Departamento de Agricultura de EE.UU. (USDA) y cámaras azucareras que fundamentan la tendencia del precio local:
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {indicators.map((item) => {
          const badge = getImpactBadge(item.marketImpact);
          return (
            <div
              key={item.country}
              className="bg-gray-900/80 rounded-xl p-3 border border-gray-800/80 flex flex-col justify-between hover:border-gray-700 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base leading-none">{item.flag}</span>
                    <span className="text-xs font-bold text-white">{item.country}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${badge.classes}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 mb-1.5">
                  <span className="text-sm font-bold text-gray-100 font-mono">
                    {item.productionEstimate}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      item.changeYoY.startsWith("+") ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    ({item.changeYoY} YoY)
                  </span>
                </div>

                <p className="text-[11px] text-gray-400 leading-snug">
                  {item.keyDriver}
                </p>
              </div>

              <div className="mt-2 pt-1.5 border-t border-gray-800/60 text-[9px] text-gray-500 flex justify-between items-center">
                <span>Fuente: {item.source}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
