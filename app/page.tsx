"use client";

import React, { useState, useEffect } from "react";
import Header from "@/components/Header";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import PriceTicker from "@/components/PriceTicker";
import TrendChart from "@/components/TrendChart";
import MacroIndicators from "@/components/MacroIndicators";
import InternationalMarkets from "@/components/InternationalMarkets";
import MarketRationale from "@/components/MarketRationale";
import WhatsAppAlerts from "@/components/WhatsAppAlerts";
import PlacaWhatsApp from "@/components/PlacaWhatsApp";
import { CURRENT_MARKET_DATA, MarketDataPayload } from "@/data/market-data";
import { RefreshCw, Calendar } from "lucide-react";

export default function Home() {
  const [data, setData] = useState<MarketDataPayload>(CURRENT_MARKET_DATA);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshData = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/market-data");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Error refreshing data:", e);
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleShare = () => {
    const text = 
`📊 *AGRO-IA | Cotización del Azúcar*
🗓️ ${new Date().toLocaleDateString("es-AR")}

📍 *Spot Mercado:* $${data.spotPrice.value.toLocaleString("es-AR")} / bolsa 50kg (${data.spotPrice.changePercent >= 0 ? "+" : ""}${data.spotPrice.changePercent}%)
🤖 *Pronóstico AgroIA:* $${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")} (${data.agroiaForecast.expectedChangePercent}%)
💡 *Precio Directo Sugerido (PRD):* $${data.directTradingBenefit.suggestedDirectPrice.toLocaleString("es-AR")} (-$${data.directTradingBenefit.estimatedSavingsPerBag}/bolsa)

🌐 *Mercado Internacional:*
• NY Contrato #11: ${data.internationalContracts[0]?.price} ${data.internationalContracts[0]?.unit}
• Londres Contrato #5: ${data.internationalContracts[1]?.price} ${data.internationalContracts[1]?.unit}

Analítica y fundamentos de mercado USDA disponibles en AgroIA:`;

    if (navigator.share) {
      navigator.share({
        title: "AgroIA - Precio y Pronóstico del Azúcar",
        text: text,
        url: window.location.href,
      }).catch(() => {});
    } else {
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text + "\n" + window.location.href)}`;
      window.open(waUrl, "_blank");
    }
  };

  return (
    <main className="space-y-4">
      {/* HEADER & INSTALL ACTION */}
      <Header onShare={handleShare} />

      {/* PWA INSTALL BANNER */}
      <PWAInstallBanner />

      {/* TIMESTAMP & REFRESH BAR */}
      <div className="flex items-center justify-between text-[11px] text-gray-400 px-1">
        <div className="flex items-center gap-1.5 font-medium">
          <Calendar size={13} className="text-gray-500" />
          <span>Cotización actualizada al {new Date().toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })}</span>
        </div>
        <button
          onClick={refreshData}
          disabled={isRefreshing}
          className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
          title="Actualizar datos"
        >
          <RefreshCw size={12} className={isRefreshing ? "animate-spin text-[#00A8FF]" : ""} />
          <span>{isRefreshing ? "Actualizando..." : "Refrescar"}</span>
        </button>
      </div>

      {/* 1. TICKER PRINCIPAL & BENEFICIO DIRECTO */}
      <PriceTicker data={data} />

      {/* 2. GRÁFICO DE TENDENCIA & PROYECCIÓN */}
      <TrendChart data={data.history} />

      {/* 3. POR QUÉ SE MUEVE EL PRECIO (ANALÍTICA EJECUTIVA) */}
      <MarketRationale
        headline={data.marketRationale.headline}
        executiveSummary={data.marketRationale.executiveSummary}
        localFactors={data.marketRationale.localFactors}
        globalFactors={data.marketRationale.globalFactors}
      />

      {/* 4. FUNDAMENTOS GLOBALES (USDA / BRASIL / INDIA / ARGENTINA) */}
      <MacroIndicators indicators={data.macroIndicators} />

      {/* 5. MERCADOS INTERNACIONALES (CONTRATOS 11 & 5 + DÓLAR) */}
      <InternationalMarkets contracts={data.internationalContracts} />

      {/* 6. PLACA DE COTIZACIÓN PARA WHATSAPP */}
      <PlacaWhatsApp data={data} />

      {/* 7. CAPTURA DE LEADS (ALERTAS WHATSAPP GRATIS) */}
      <WhatsAppAlerts onShare={handleShare} />

      {/* FOOTER */}
      <footer className="pt-6 pb-2 text-center text-[10px] text-gray-500 space-y-1">
        <p>AgroIA © {new Date().getFullYear()} — Plataforma de Inteligencia y Estabilización del Mercado Agroindustrial.</p>
        <p>Los precios son informativos y calculados bajo el modelo de Referencia Dinámica y Redes Neuronales de AgroIA.</p>
      </footer>
    </main>
  );
}
