"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
import { MarketDataPayload } from "@/data/market-data";
import { track } from "@vercel/analytics";

interface PriceTickerProps {
  data: MarketDataPayload;
  updatedLabel: string;
}

export default function PriceTicker({ data, updatedLabel }: PriceTickerProps) {
  const isSpotPositive = data.spotPrice.changePercent >= 0;

  return (
    <section className="px-5 pt-5 pb-1">
      {/* Eyebrow: Variety & Date */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6E6E73]">
          {data.spotPrice.variety} · {data.spotPrice.unit}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6E6E73] shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#137333]" />
          {updatedLabel}
        </span>
      </div>

      {/* Hero Price — Direct on #F5F5F7 canvas (No enclosing box!) */}
      <div className="flex items-baseline justify-between gap-3 mt-1.5">
        <div className="flex items-baseline gap-0.5 tabular-nums-strict">
          <span className="text-[28px] sm:text-[32px] font-semibold text-[#86868B] tracking-tight">
            $
          </span>
          <span className="text-[48px] sm:text-[56px] font-bold tracking-[-0.04em] leading-none text-[#1D1D1F]">
            {data.spotPrice.value.toLocaleString("es-AR")}
          </span>
        </div>

        <div className="text-right shrink-0">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums-strict ${
              isSpotPositive
                ? "bg-[#E6F4EA] text-[#137333]"
                : "bg-[#FEE2E2] text-[#B91C1C]"
            }`}
          >
            {isSpotPositive ? "+" : ""}
            {data.spotPrice.changePercent.toFixed(2).replace(".", ",")}%
          </span>
          <p className="text-[11px] text-[#86868B] mt-1 tabular-nums-strict">
            {isSpotPositive ? "+" : "-"}$
            {Math.abs(data.spotPrice.changeAmount).toLocaleString("es-AR")} vs. ant.
          </p>
        </div>
      </div>

      {/* Commercial terms & Source */}
      <div className="mt-2.5 space-y-0.5">
        {data.spotPrice.commercialTerms && (
          <p className="text-[13px] font-medium text-[#3A3A3C]">
            {data.spotPrice.commercialTerms}
          </p>
        )}
        <p className="text-[11px] text-[#86868B]">
          Referencia: {data.spotPrice.source}
        </p>
      </div>
    </section>
  );
}

export function ForecastAndWalletCards({ data }: { data: MarketDataPayload }) {
  const isForecastLower = data.agroiaForecast.expectedChangePercent < 0;

  const sentimentConfig = {
    alcista: {
      label: "Sesgo Alcista",
      classes: "bg-[#E6F4EA] text-[#137333]",
    },
    bajista: {
      label: "Sesgo Bajista",
      classes: "bg-[#FEF3C7] text-[#B45309]",
    },
    lateral: {
      label: "Sesgo Lateral",
      classes: "bg-black/[0.06] text-[#515154]",
    },
  }[data.agroiaForecast.sentiment || "lateral"];

  const handleDirectInquiry = () => {
    track("prd_direct_cta_clicked");
    const waNumber = (data.directTradingBenefit.whatsappNumber || "").replace(/\D/g, "");
    if (waNumber) {
      const msg = encodeURIComponent(
        `Hola equipo de Agro-IA, vi la referencia de $${data.spotPrice.value.toLocaleString(
          "es-AR"
        )} y quiero consultar por operación directa (PRD).`
      );
      window.open(`https://wa.me/${waNumber}?text=${msg}`, "_blank");
    } else {
      window.open("https://www.agro-ia.com", "_blank");
    }
  };

  return (
    <section className="px-5 space-y-3">
      {/* Clean Pure White Apple Card: 7-Day Projection */}
      <div className="apple-surface rounded-[22px] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-[#1D1D1F]">
            Proyección Agro-IA · {data.agroiaForecast.horizon || "7 días"}
          </span>
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${sentimentConfig.classes}`}
          >
            {sentimentConfig.label}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2 mt-2.5 flex-wrap">
          <div className="flex items-baseline gap-2.5 flex-wrap tabular-nums-strict">
            <span className="text-[28px] font-bold tracking-[-0.03em] text-[#1D1D1F]">
              ${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")}
            </span>
            <span className="text-[12px] font-medium text-[#6E6E73]">
              Banda ${data.agroiaForecast.priceRange.min.toLocaleString("es-AR")} – $
              {data.agroiaForecast.priceRange.max.toLocaleString("es-AR")}
            </span>
          </div>
          <span
            className={`text-[12px] font-semibold tabular-nums-strict ${
              isForecastLower ? "text-[#B45309]" : "text-[#137333]"
            }`}
          >
            {data.agroiaForecast.expectedChangePercent > 0 ? "+" : ""}
            {data.agroiaForecast.expectedChangePercent}% est.
          </span>
        </div>

        <p className="text-[12px] text-[#6E6E73] mt-2 leading-relaxed">
          {data.agroiaForecast.sentimentSummary}
        </p>
      </div>

      {/* Apple Wallet Pass: Direct Trading (PRD) */}
      <div className="wallet-pass rounded-[22px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A1A1A6]">
            Precio Directo Sugerido · PRD
          </span>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#34D399]/15 text-[#34D399] tabular-nums-strict">
            -${data.directTradingBenefit.estimatedSavingsPerTruckload.toLocaleString("es-AR")}
            /equipo
          </span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-[30px] font-bold tracking-[-0.03em] leading-none text-white tabular-nums-strict">
              ${data.directTradingBenefit.suggestedDirectPrice.toLocaleString("es-AR")}
            </div>
            <p className="text-[12px] text-[#A1A1A6] mt-1.5">
              Ahorro estimado de{" "}
              <span className="text-white font-semibold">
                ${data.directTradingBenefit.estimatedSavingsPerBag.toLocaleString("es-AR")}
              </span>{" "}
              / bolsa sin intermediación
            </p>
          </div>

          <button
            onClick={handleDirectInquiry}
            className="shrink-0 inline-flex items-center gap-1 bg-white hover:bg-[#F5F5F7] text-[#1D1D1F] font-semibold text-[12px] px-3.5 py-2 rounded-full transition-all active:scale-95"
          >
            <span>Operar</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
