"use client";

import React, { useState } from "react";
import Header from "@/components/Header";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import PriceTicker from "@/components/PriceTicker";
import TrendChart from "@/components/TrendChart";
import MacroIndicators from "@/components/MacroIndicators";
import InternationalMarkets from "@/components/InternationalMarkets";
import MarketRationale from "@/components/MarketRationale";
import WhatsAppAlerts from "@/components/WhatsAppAlerts";
import PlacaWhatsApp from "@/components/PlacaWhatsApp";
import { MarketDataPayload } from "@/data/market-data";
import { RefreshCw, Calendar } from "lucide-react";
import { track } from "@vercel/analytics";

interface TickerClientProps {
  initialData: MarketDataPayload;
}

function formatUpdatedDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Actualización reciente";
  return d.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  });
}

export default function TickerClient({ initialData }: TickerClientProps) {
  const [data, setData] = useState<MarketDataPayload>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshData = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/market-data", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Error refreshing data:", e);
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  const handleShare = () => {
    track("ticker_link_shared");
    const updatedStr = formatUpdatedDate(data.lastUpdated);
    const text =
      `📊 *AGRO-IA | Cotización del Azúcar*\n` +
      `🗓️ Ref. al ${updatedStr}\n\n` +
      `📍 *Spot Mercado:* $${data.spotPrice.value.toLocaleString("es-AR")} / ${data.spotPrice.unit} (${data.spotPrice.changePercent >= 0 ? "+" : ""}${data.spotPrice.changePercent}%)\n` +
      `📋 ${data.spotPrice.commercialTerms}\n` +
      `🤖 *Proyección 7d:* $${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")} (Banda $${data.agroiaForecast.priceRange.min.toLocaleString("es-AR")}–$${data.agroiaForecast.priceRange.max.toLocaleString("es-AR")})\n` +
      `💡 *Referencia Directa (PRD):* $${data.directTradingBenefit.suggestedDirectPrice.toLocaleString("es-AR")} (-$${data.directTradingBenefit.estimatedSavingsPerBag}/bolsa)\n\n` +
      `🌐 *Mercados Internacionales:*\n` +
      `• NY Contrato #11: ${data.internationalContracts[0]?.price} ${data.internationalContracts[0]?.unit}\n` +
      `• Londres Contrato #5: ${data.internationalContracts[1]?.price} ${data.internationalContracts[1]?.unit}\n` +
      `• Dólar: $${data.internationalContracts[2]?.price}\n\n` +
      `Analítica completa y placa descargable en AgroIA:`;

    if (navigator.share) {
      navigator
        .share({
          title: "AgroIA - Precio y Pronóstico del Azúcar",
          text,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
        text + "\n" + window.location.href
      )}`;
      window.open(waUrl, "_blank");
    }
  };

  return (
    <main className="space-y-4">
      {/* HEADER & INSTALL ACTION */}
      <Header onShare={handleShare} />

      {/* PWA INSTALL BANNER */}
      <PWAInstallBanner />

      {/* REAL UPDATE TIMESTAMP & REFRESH BAR */}
      <div className="flex items-center justify-between text-[11px] text-gray-400 px-1 gap-2">
        <div className="flex items-center gap-1.5 font-medium min-w-0">
          <Calendar size={13} className="text-gray-500 shrink-0" />
          <span className="truncate">
            Ref. local al {formatUpdatedDate(data.lastUpdated)}
          </span>
        </div>
        <button
          onClick={refreshData}
          disabled={isRefreshing}
          className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors shrink-0"
          title="Actualizar datos"
        >
          <RefreshCw
            size={12}
            className={isRefreshing ? "animate-spin text-[#00A8FF]" : ""}
          />
          <span>{isRefreshing ? "Actualizando..." : "Refrescar"}</span>
        </button>
      </div>

      {/* 1. TICKER PRINCIPAL & REFERENCIA DIRECTA PRD */}
      <PriceTicker data={data} />

      {/* 2. GRÁFICO DE TENDENCIA & PROYECCIÓN */}
      <TrendChart data={data.history} />

      {/* 3. MERCADOS INTERNACIONALES EN VIVO (NY #11, LONDRES #5, DÓLAR) */}
      <InternationalMarkets contracts={data.internationalContracts} />

      {/* 4. PLACA DE COTIZACIÓN PARA WHATSAPP */}
      <PlacaWhatsApp data={data} />

      {/* 5. POR QUÉ SE MUEVE EL PRECIO (COLAPSADO POR DEFECTO) */}
      <MarketRationale
        headline={data.marketRationale.headline}
        executiveSummary={data.marketRationale.executiveSummary}
        localFactors={data.marketRationale.localFactors}
        globalFactors={data.marketRationale.globalFactors}
      />

      {/* 6. FUNDAMENTOS GLOBALES (USDA / BRASIL / INDIA / ARGENTINA) */}
      <MacroIndicators indicators={data.macroIndicators} />

      {/* 7. CAPTURA DE LEADS REAL (POSTGRES) */}
      <WhatsAppAlerts onShare={handleShare} />

      {/* FOOTER */}
      <footer className="pt-6 pb-2 text-center text-[10px] text-gray-500 space-y-1">
        <p>
          AgroIA © {new Date().getFullYear()} — Inteligencia de Mercado Azucarero.
        </p>
        <p>
          Precios informativos de referencia. NY #11 y Dólar actualizados vía feeds de mercado; precio local y banda PRD gestionados por AgroIA.
        </p>
      </footer>
    </main>
  );
}
