"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Header from "@/components/Header";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import PriceTicker, { ForecastAndWalletCards } from "@/components/PriceTicker";
import TrendChart from "@/components/TrendChart";
import MacroIndicators from "@/components/MacroIndicators";
import InternationalMarkets from "@/components/InternationalMarkets";
import MarketRationale from "@/components/MarketRationale";
import WhatsAppAlerts from "@/components/WhatsAppAlerts";
import { MarketDataPayload } from "@/data/market-data";
import { Image as ImageIcon, Bell, ArrowUpRight } from "lucide-react";
import { track } from "@vercel/analytics";

const PlacaWhatsApp = dynamic(() => import("@/components/PlacaWhatsApp"), {
  ssr: false,
});

interface TickerClientProps {
  initialData: MarketDataPayload;
}

function formatCompactDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Actualizado";
  return d.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    timeZone: "America/Argentina/Buenos_Aires",
  });
}

function formatFullDate(iso: string): string {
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
      setTimeout(() => setIsRefreshing(false), 350);
    }
  };

  const handleShare = () => {
    track("ticker_link_shared");
    const updatedStr = formatFullDate(data.lastUpdated);
    const text =
      `📊 *Agro-IA | Cotización del Azúcar*\n` +
      `🗓️ Ref. al ${updatedStr}\n\n` +
      `📍 *Spot:* $${data.spotPrice.value.toLocaleString("es-AR")} / ${data.spotPrice.unit} (${data.spotPrice.changePercent >= 0 ? "+" : ""}${data.spotPrice.changePercent}%)\n` +
      `📋 ${data.spotPrice.commercialTerms}\n` +
      `📈 *Proyección 7d:* $${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")} (Banda $${data.agroiaForecast.priceRange.min.toLocaleString("es-AR")}–$${data.agroiaForecast.priceRange.max.toLocaleString("es-AR")})\n` +
      `💡 *Directo (PRD):* $${data.directTradingBenefit.suggestedDirectPrice.toLocaleString("es-AR")} (-$${data.directTradingBenefit.estimatedSavingsPerBag}/bolsa)\n\n` +
      `🌐 NY #11: ${data.internationalContracts[0]?.price} ${data.internationalContracts[0]?.unit} · Londres #5: ${data.internationalContracts[1]?.price} · Dólar: $${data.internationalContracts[2]?.price}\n\n` +
      `Consultá la cotización en vivo:`;

    if (navigator.share) {
      navigator
        .share({
          title: "Agro-IA · Precio del Azúcar",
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

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="flex flex-col min-h-screen pb-28">
      {/* STICKY TRANSLUCENT APPLE HEADER */}
      <Header
        onShare={handleShare}
        onRefresh={refreshData}
        isRefreshing={isRefreshing}
        updatedLabel={formatFullDate(data.lastUpdated)}
      />

      {/* PWA INSTALL BANNER */}
      <PWAInstallBanner />

      <main className="space-y-4">
        {/* 1. HERO PRICE DIRECTLY ON CANVAS */}
        <PriceTicker data={data} updatedLabel={formatCompactDate(data.lastUpdated)} />

        {/* 2. APPLE STOCKS BORDERLESS CHART */}
        <TrendChart data={data.history} />

        {/* 3. PROJECTION + APPLE WALLET PRD PASS */}
        <ForecastAndWalletCards data={data} />

        {/* 4. GROUPED IOS LIST: LIVE INTERNATIONAL MARKETS & DOLLAR */}
        <InternationalMarkets contracts={data.internationalContracts} />

        {/* 5. COLLAPSED NATIVE ACCORDION: MARKET RATIONALE */}
        <MarketRationale
          headline={data.marketRationale.headline}
          executiveSummary={data.marketRationale.executiveSummary}
          localFactors={data.marketRationale.localFactors}
          globalFactors={data.marketRationale.globalFactors}
        />

        {/* 6. WHATSAPP DAILY PLACA (CUPERTINO EDITION) */}
        <PlacaWhatsApp data={data} />

        {/* 7. USDA GLOBAL FUNDAMENTALS */}
        <MacroIndicators indicators={data.macroIndicators} />

        {/* 8. WHATSAPP ALERTS LEAD CAPTURE (POSTGRES) */}
        <WhatsAppAlerts />

        {/* ECOSYSTEM FOOTER */}
        <footer className="px-5 pt-4 pb-6 text-center space-y-3">
          <div className="flex items-center justify-center gap-4 text-[12px] font-medium text-[#0071E3]">
            <a
              href="https://www.agro-ia.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 hover:underline"
            >
              <span>www.agro-ia.com</span>
              <ArrowUpRight size={12} />
            </a>
            <span className="text-black/15">·</span>
            <a
              href="https://dashboard.agro-ia.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 hover:underline"
            >
              <span>Inteligencia Comercial</span>
              <ArrowUpRight size={12} />
            </a>
          </div>
          <p className="text-[11px] text-[#86868B] leading-relaxed">
            Agro-IA © {new Date().getFullYear()} · Infraestructura inteligente para el agro de LATAM.
            <br />
            Valores informativos de referencia. NY #11 y Dólar actualizados vía feeds de mercado.
          </p>
        </footer>
      </main>

      {/* FLOATING LIQUID GLASS ACTION DOCK */}
      <div className="fixed bottom-4 left-0 right-0 z-30 flex justify-center px-5 pointer-events-none">
        <div className="w-full max-w-[420px] glass-dock rounded-[20px] p-1.5 flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => scrollToSection("placa-whatsapp-section")}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-[14px] bg-[#0071E3] hover:bg-[#0062C8] text-white text-[13px] font-semibold transition-all active:scale-[0.98]"
          >
            <ImageIcon size={15} />
            <span>Placa WhatsApp</span>
          </button>

          <button
            onClick={() => scrollToSection("whatsapp-alerts-section")}
            className="flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-[14px] bg-[#E8E8ED] hover:bg-[#DCDCE2] text-[#1D1D1F] text-[13px] font-semibold transition-all active:scale-[0.98]"
          >
            <Bell size={14} />
            <span>Alertas</span>
          </button>
        </div>
      </div>
    </div>
  );
}
