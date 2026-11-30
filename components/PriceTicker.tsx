"use client";

import React from "react";
import {
  TrendingDown,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Minus,
} from "lucide-react";
import { MarketDataPayload } from "@/data/market-data";
import { track } from "@vercel/analytics";

interface PriceTickerProps {
  data: MarketDataPayload;
}

export default function PriceTicker({ data }: PriceTickerProps) {
  const isSpotPositive = data.spotPrice.changePercent >= 0;
  const isForecastLower = data.agroiaForecast.expectedChangePercent < 0;

  const sentimentConfig = {
    alcista: {
      label: "Sesgo Alcista",
      classes: "text-emerald-400 bg-emerald-950/70 border-emerald-700/50",
      icon: <TrendingUp size={11} />,
    },
    bajista: {
      label: "Sesgo Bajista",
      classes: "text-amber-400 bg-amber-950/70 border-amber-700/50",
      icon: <TrendingDown size={11} />,
    },
    lateral: {
      label: "Sesgo Lateral",
      classes: "text-gray-300 bg-gray-800/80 border-gray-700",
      icon: <Minus size={11} />,
    },
  }[data.agroiaForecast.sentiment || "lateral"];

  const handleDirectInquiry = () => {
    track("prd_direct_cta_clicked");
    const waNumber = (data.directTradingBenefit.whatsappNumber || "").replace(/\D/g, "");
    if (waNumber) {
      const msg = encodeURIComponent(
        `Hola equipo de AgroIA, vi la cotización de referencia ($${data.spotPrice.value.toLocaleString(
          "es-AR"
        )}) y quiero consultar por operación directa (PRD).`
      );
      window.open(`https://wa.me/${waNumber}?text=${msg}`, "_blank");
    } else {
      const el = document.getElementById("whatsapp-alerts-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  return (
    <div className="space-y-3">
      {/* CARD PRINCIPAL SPOT & PRONÓSTICO */}
      <div className="bg-[#111827] rounded-2xl p-5 border border-gray-800 shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#00A8FF]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-[#10B981]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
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
            {data.spotPrice.commercialTerms && (
              <p className="text-[11px] text-emerald-400/90 font-medium mt-1">
                {data.spotPrice.commercialTerms}
              </p>
            )}
            <p className="text-[10px] text-gray-500 mt-0.5">
              Ref: <span className="text-gray-400">{data.spotPrice.source}</span>
            </p>
          </div>

          <div className="text-right flex flex-col items-end shrink-0">
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                isSpotPositive
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                  : "bg-red-500/15 text-red-400 border border-red-500/30"
              }`}
            >
              {isSpotPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              <span>
                {isSpotPositive ? "+" : ""}
                {data.spotPrice.changePercent}%
              </span>
            </div>
            <span className="text-[10px] text-gray-500 mt-1">
              vs. ant. ({isSpotPositive ? "+" : "-"}$
              {Math.abs(data.spotPrice.changeAmount).toLocaleString("es-AR")})
            </span>
          </div>
        </div>

        {/* PRONÓSTICO AGROIA (BANDA + TENDENCIA) */}
        <div className="mt-4 pt-3.5 border-t border-gray-800/80 bg-gray-900/60 -mx-5 -mb-5 p-4 rounded-b-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <div className="p-1 rounded bg-[#00A8FF]/20 text-[#00A8FF]">
                <Sparkles size={13} />
              </div>
              <span className="text-xs font-bold text-white tracking-wide">
                Proyección AgroIA ({data.agroiaForecast.horizon || "7 días"})
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-semibold border px-2 py-0.5 rounded-full ${sentimentConfig.classes}`}
            >
              {sentimentConfig.icon}
              {sentimentConfig.label}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2 flex-wrap gap-1">
            <div className="flex items-baseline flex-wrap gap-x-2">
              <span className="text-xl font-extrabold text-[#38BDF8] font-mono">
                ${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")}
              </span>
              <span className="text-[11px] text-gray-400">
                Banda: ${data.agroiaForecast.priceRange.min.toLocaleString("es-AR")} – $
                {data.agroiaForecast.priceRange.max.toLocaleString("es-AR")}
              </span>
            </div>
            <span
              className={`text-xs font-bold ${
                isForecastLower ? "text-amber-400" : "text-emerald-400"
              }`}
            >
              {data.agroiaForecast.expectedChangePercent > 0 ? "+" : ""}
              {data.agroiaForecast.expectedChangePercent}% est.
            </span>
          </div>

          <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
            {data.agroiaForecast.sentimentSummary}
          </p>
        </div>
      </div>

      {/* CARD DE EFICIENCIA DIRECTA / DESINTERMEDIACIÓN (PUENTE A AGROIA) */}
      <div className="bg-gradient-to-r from-emerald-950/35 via-gray-900 to-teal-950/35 rounded-xl p-3.5 border border-emerald-900/50 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg shrink-0">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap font-semibold text-gray-200">
                <span>Referencia Directa (PRD):</span>
                <span className="text-emerald-400 font-bold font-mono">
                  ${data.directTradingBenefit.suggestedDirectPrice.toLocaleString("es-AR")}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Ahorro est. de{" "}
                <strong className="text-white">
                  ${data.directTradingBenefit.estimatedSavingsPerBag.toLocaleString("es-AR")}
                </strong>{" "}
                / bolsa operando directo sin intermediación
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded font-semibold block">
              -${data.directTradingBenefit.estimatedSavingsPerTruckload.toLocaleString("es-AR")}
              /equipo
            </span>
          </div>
        </div>

        <button
          onClick={handleDirectInquiry}
          className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 rounded-lg py-2 transition-colors"
        >
          <span>¿Querés operar directo al precio PRD en AgroIA? Consultar</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}
