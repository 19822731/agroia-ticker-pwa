"use client";

import React from "react";
import { TrendingDown, TrendingUp, Sparkles, ShieldCheck, ArrowRight, DollarSign } from "lucide-react";
import { MarketDataPayload } from "@/data/market-data";

interface PriceTickerProps {
  data: MarketDataPayload;
  onOpenSavingsModal?: () => void;
}

export default function PriceTicker({ data, onOpenSavingsModal }: PriceTickerProps) {
  const isSpotPositive = data.spotPrice.changePercent >= 0;
  const isForecastLower = data.agroiaForecast.expectedChangePercent < 0;

  return (
    <div className="space-y-3">
      {/* CARD PRINCIPAL SPOT & PRD */}
      <div className="bg-[#111827] rounded-2xl p-5 border border-gray-800 shadow-xl relative overflow-hidden">
        {/* Glow ambient decoration */}
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#00A8FF]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-[#10B981]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {data.spotPrice.variety}
          </span>
          <span className="text-[11px] text-gray-400 font-mono">
            {data.spotPrice.unit}
          </span>
        </div>

        {/* PRECIO SPOT OBSERVADO */}
        <div className="flex items-baseline justify-between gap-2 mt-1">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-gray-400 text-xl font-bold">$</span>
              <span className="text-4xl sm:text-5xl font-black tracking-tight text-white font-mono">
                {data.spotPrice.value.toLocaleString("es-AR")}
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Ref: <span className="text-gray-300 font-medium">{data.spotPrice.source}</span>
            </p>
          </div>

          <div className="text-right flex flex-col items-end">
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                isSpotPositive
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                  : "bg-red-500/15 text-red-400 border border-red-500/30"
              }`}
            >
              {isSpotPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              <span>{isSpotPositive ? "+" : ""}{data.spotPrice.changePercent}%</span>
            </div>
            <span className="text-[10px] text-gray-500 mt-1">
              vs cierre anterior ({isSpotPositive ? "+" : ""}${data.spotPrice.changeAmount})
            </span>
          </div>
        </div>

        {/* PRONÓSTICO AGROIA (AI ENGINE) */}
        <div className="mt-4 pt-3.5 border-t border-gray-800/80 bg-gray-900/60 -mx-5 -mb-5 p-4 rounded-b-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="p-1 rounded bg-[#00A8FF]/20 text-[#00A8FF]">
                <Sparkles size={13} />
              </div>
              <span className="text-xs font-bold text-white tracking-wide">
                Pronóstico AgroIA (Próx. Semana)
              </span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/70 border border-emerald-800/50 px-2 py-0.5 rounded-full">
              {data.agroiaForecast.confidenceLevel}% confianza
            </span>
          </div>

          <div className="flex items-center justify-between mt-2">
            <div>
              <span className="text-xl font-extrabold text-[#38BDF8] font-mono">
                ${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")}
              </span>
              <span className="text-[11px] text-gray-400 ml-1.5">
                (Rango: ${data.agroiaForecast.priceRange.min.toLocaleString("es-AR")} - ${data.agroiaForecast.priceRange.max.toLocaleString("es-AR")})
              </span>
            </div>
            <span
              className={`text-xs font-bold ${
                isForecastLower ? "text-amber-400" : "text-emerald-400"
              }`}
            >
              {data.agroiaForecast.expectedChangePercent}% est.
            </span>
          </div>

          <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
            {data.agroiaForecast.sentimentSummary}
          </p>
        </div>
      </div>

      {/* CARD DE EFICIENCIA DIRECTA / DESINTERMEDIACIÓN */}
      <div className="bg-gradient-to-r from-emerald-950/30 via-gray-900 to-teal-950/30 rounded-xl p-3.5 border border-emerald-900/40 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg shrink-0">
            <ShieldCheck size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1 font-semibold text-gray-200">
              <span>Precio Directo Sugerido (PRD):</span>
              <span className="text-emerald-400 font-bold font-mono">
                ${data.directTradingBenefit.suggestedDirectPrice.toLocaleString("es-AR")}
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Ahorro de <strong className="text-white">${data.directTradingBenefit.estimatedSavingsPerBag}</strong> por bolsa sin sobrecosto de intermediación
            </p>
          </div>
        </div>
        <div className="text-right shrink-0 ml-2">
          <span className="text-[10px] text-emerald-400/80 bg-emerald-500/10 px-2 py-1 rounded font-medium">
            -${data.directTradingBenefit.estimatedSavingsPerTruckload.toLocaleString("es-AR")}/equipo
          </span>
        </div>
      </div>
    </div>
  );
}
