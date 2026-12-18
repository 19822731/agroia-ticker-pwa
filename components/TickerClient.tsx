"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Header from "@/components/Header";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import TrendChart from "@/components/TrendChart";
import MacroIndicators from "@/components/MacroIndicators";
import MarketRationale from "@/components/MarketRationale";
import WhatsAppAlerts from "@/components/WhatsAppAlerts";
import { MarketDataPayload } from "@/data/market-data";
import { Image as ImageIcon, Bell, ArrowUpRight, ChevronDown } from "lucide-react";
import { track } from "@vercel/analytics";

const PlacaWhatsApp = dynamic(() => import("@/components/PlacaWhatsApp"), {
  ssr: false,
});

interface TickerClientProps {
  initialData: MarketDataPayload;
}

const fmtArs = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

const fmtPct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

function formatFullDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "America/Argentina/Buenos_Aires",
    });
  } catch {
    return iso;
  }
}

function CollapsibleSection({
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="apple-surface rounded-[22px] bg-white border border-black/[0.06] shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#F5F5F7]/70 transition-colors"
      >
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[12px] text-[#86868B] mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#86868B] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && (
        <div className="border-t border-black/[0.05] px-5 py-4">{children}</div>
      )}
    </section>
  );
}

export default function TickerClient({ initialData }: TickerClientProps) {
  const [data, setData] = useState<MarketDataPayload>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const updatedLabel = formatFullDate(data.cactuWeekly?.fecha || data.lastUpdated);

  // Valores normalizados con fallback retrocompatible al payload anterior
  const cactuArs = data.cactuWeekly?.ars_50kg_iva_incl ?? data.spotPrice.value;
  const cactuUsd = data.cactuWeekly?.usd_50kg_sin_iva ?? null;
  const cactuTc = data.cactuWeekly?.tc_aplicado ?? null;
  const varArs = data.cactuWeekly?.var_semanal_ars_pct ?? data.spotPrice.changePercent;
  const varUsd = data.cactuWeekly?.var_semanal_usd_pct ?? null;

  const sig = data.agroiaSignal;
  const activePosition =
    sig?.override_mode && sig.override_mode !== "AUTO"
      ? sig.override_mode
      : sig?.posicion ??
        (data.agroiaForecast.sentiment === "alcista"
          ? "ALCISTA"
          : data.agroiaForecast.sentiment === "bajista"
          ? "BAJISTA"
          : "NEUTRA");

  const posBadgeClass =
    activePosition === "ALCISTA"
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : activePosition === "BAJISTA"
      ? "bg-rose-100 text-rose-800 border-rose-200"
      : "bg-amber-100 text-amber-800 border-amber-200";

  // Fallback FOB si aún no corrió agroia_sync_and_models.py
  const fob = data.fobComparison;
  const bal = data.globalBalance;

  async function refreshData() {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/market-data", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as MarketDataPayload;
        setData(json);
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleShare() {
    track("share_ticker");
    const text = [
      `Agro-IA · Azúcar Tucumán (${updatedLabel})`,
      `CACTU (50 kg IVA incl.): ${fmtArs(cactuArs)}${cactuUsd ? ` · USD ${cactuUsd.toFixed(2)} s/IVA` : ""}`,
      `Presión Agro-IA (USD): ${activePosition}${sig ? ` (Mod A ${sig.prob_modelo_a_corto}% · Mod B ${sig.prob_modelo_b_4s}%)` : ""}`,
      fob
        ? `Londres #5: ${fmtArs(fob.londres_5_blanco.ars_50kg)}/50kg | NY #11: ${fmtArs(fob.ny_11_crudo.ars_50kg)}/50kg (sin descontar flete ni costos a puerto)`
        : "",
      "https://agroia-ticker-pwa.vercel.app/",
    ]
      .filter(Boolean)
      .join("\n");

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Agro-IA | Mercado Azucarero", text });
        return;
      } catch {
        // Fallback a portapapeles
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
    }
  }

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="flex flex-col min-h-screen pb-28 bg-[#F5F5F7]">
      <Header
        onShare={handleShare}
        onRefresh={refreshData}
        isRefreshing={isRefreshing}
        updatedLabel={updatedLabel}
      />

      <main className="mx-auto w-full max-w-[540px] px-4 pt-4 space-y-4">
        <PWAInstallBanner />

        {/* 1. HERO: PRECIO SEMANAL OBSERVADO CACTU (SIN RECARGOS) */}
        <section className="rounded-[22px] bg-[#1D1D1F] text-white p-5 shadow-md">
          <div className="flex items-center justify-between text-[11px] text-[#A1A1A6]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Relevamiento semanal · CACTU
            </span>
            <span>{updatedLabel}</span>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-3 flex-wrap">
            <div>
              <p className="text-[34px] leading-none font-bold tracking-tight">
                {fmtArs(cactuArs)}
              </p>
              <p className="text-[12px] text-[#A1A1A6] mt-1.5">
                Azúcar Común Tipo A · Bolsa 50 kg (IVA incl.)
              </p>
            </div>
            {cactuUsd !== null && (
              <div className="text-right">
                <p className="text-[20px] font-semibold text-emerald-400">
                  USD {cactuUsd.toFixed(2)}
                </p>
                <p className="text-[11px] text-[#A1A1A6]">
                  s/IVA{cactuTc ? ` · T/C ${fmtArs(cactuTc)}` : ""}
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-full bg-white/10 px-2.5 py-1">
              Var. sem ARS: <strong>{fmtPct(varArs)}</strong>
            </span>
            {varUsd !== null && (
              <span className="rounded-full bg-white/10 px-2.5 py-1">
                Var. sem USD: <strong>{fmtPct(varUsd)}</strong>
              </span>
            )}
          </div>
        </section>

        {/* 2. INDICADOR DIRECCIONAL AGRO-IA (REEMPLAZA PROYECCIÓN PUNTUAL Y PRD NUMÉRICO) */}
        <section className="apple-surface rounded-[22px] bg-white border border-black/[0.06] p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Indicador de Presión Agro-IA (USD)
              </p>
              <p className="text-[12px] text-[#86868B] mt-0.5">
                Consenso Modelo A (1–2 sem) + Modelo B (4 sem)
              </p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-[11px] font-bold shrink-0 ${posBadgeClass}`}>
              {activePosition}
              {sig?.conviccion && sig.conviccion !== "NEUTRA" ? ` · ${sig.conviccion}` : ""}
            </span>
          </div>

          {sig && (
            <div className="mt-3.5 grid grid-cols-2 gap-3">
              <div className="rounded-[14px] bg-[#F5F5F7] p-3">
                <p className="text-[11px] text-[#86868B]">Modelo A · Corto (1–2 sem)</p>
                <p className="text-[17px] font-bold text-[#1D1D1F] mt-0.5">
                  {sig.prob_modelo_a_corto.toFixed(1)}%{" "}
                  <span className="text-[11px] font-normal text-[#86868B]">alza</span>
                </p>
              </div>
              <div className="rounded-[14px] bg-[#F5F5F7] p-3">
                <p className="text-[11px] text-[#86868B]">Modelo B · Macro (4 sem)</p>
                <p className="text-[17px] font-bold text-[#1D1D1F] mt-0.5">
                  {sig.prob_modelo_b_4s.toFixed(1)}%{" "}
                  <span className="text-[11px] font-normal text-[#86868B]">alza</span>
                </p>
              </div>
            </div>
          )}

          {sig?.manual_override_note && (
            <p className="mt-3 text-[12px] text-[#1D1D1F] bg-[#F5F5F7] rounded-[12px] px-3 py-2">
              {sig.manual_override_note}
            </p>
          )}
        </section>

        {/* 3. ACORDEÓN: FOB TUCUMÁN VS. FOB PUERTO */}
        <CollapsibleSection
          title={fob?.titulo || "FOB Tucumán vs. FOB Puerto"}
          subtitle="Londres N.º 5 (Blanco) y NY N.º 11 (Crudo) en ARS / 50 kg"
        >
          {fob ? (
            <div className="space-y-3">
              <div className="rounded-[14px] bg-[#F5F5F7] p-3.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-[#1D1D1F]">Londres N.º 5 (Azúcar Blanco)</span>
                  <span className="text-[#86868B]">USD {fob.londres_5_blanco.usd_tn.toFixed(2)} / tn</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-[18px] font-bold text-[#1D1D1F]">
                    {fmtArs(fob.londres_5_blanco.ars_50kg)} / 50 kg
                  </span>
                  <span className="text-[12px] font-medium text-[#1D1D1F]">
                    Brecha vs. CACTU: {fmtArs(fob.londres_5_blanco.brecha_vs_cactu_ars)} (
                    {fmtPct(fob.londres_5_blanco.brecha_vs_cactu_pct)})
                  </span>
                </div>
              </div>

              <div className="rounded-[14px] bg-[#F5F5F7] p-3.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-[#1D1D1F]">NY N.º 11 (Azúcar Crudo)</span>
                  <span className="text-[#86868B]">
                    {fob.ny_11_crudo.cents_lb.toFixed(2)} c/lb · USD {fob.ny_11_crudo.usd_tn.toFixed(2)} / tn
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-[18px] font-bold text-[#1D1D1F]">
                    {fmtArs(fob.ny_11_crudo.ars_50kg)} / 50 kg
                  </span>
                  <span className="text-[12px] font-medium text-[#1D1D1F]">
                    Brecha vs. CACTU: {fmtArs(fob.ny_11_crudo.brecha_vs_cactu_ars)} (
                    {fmtPct(fob.ny_11_crudo.brecha_vs_cactu_pct)})
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-[12px] px-3 py-2">
                <strong>Aclaración:</strong> {fob.aclaracion}
              </p>
            </div>
          ) : (
            <p className="text-[12px] text-[#86868B]">
              Ejecutá la sincronización desde /admin para calcular las paridades FOB en ARS / 50 kg.
            </p>
          )}
        </CollapsibleSection>

        {/* 4. ACORDEÓN: BALANCE GLOBAL (INTELIGENCIA COMERCIAL) + FUNDAMENTOS */}
        <CollapsibleSection
          title="Balance Global y Fundamentos"
          subtitle={
            bal
              ? `Stock inicial, consumo y remanente · Sesgo ${bal.sesgo}`
              : "Oferta y demanda mundial (Inteligencia Comercial + USDA)"
          }
        >
          <div className="space-y-4">
            {bal && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                  <div className="rounded-[14px] bg-[#F5F5F7] p-3">
                    <p className="text-[#86868B]">Stock inicial mundial</p>
                    <p className="text-[16px] font-bold text-[#1D1D1F] mt-0.5">
                      {bal.stock_inicial_mtn !== null ? `${bal.stock_inicial_mtn} Mt` : "—"}
                    </p>
                  </div>
                  <div className="rounded-[14px] bg-[#F5F5F7] p-3">
                    <p className="text-[#86868B]">Producción estimada</p>
                    <p className="text-[16px] font-bold text-[#1D1D1F] mt-0.5">
                      {bal.produccion_estimada_mtn !== null ? `${bal.produccion_estimada_mtn} Mt` : "—"}
                    </p>
                  </div>
                  <div className="rounded-[14px] bg-[#F5F5F7] p-3">
                    <p className="text-[#86868B]">Consumo esperado</p>
                    <p className="text-[16px] font-bold text-[#1D1D1F] mt-0.5">
                      {bal.consumo_esperado_mtn !== null ? `${bal.consumo_esperado_mtn} Mt` : "—"}
                    </p>
                  </div>
                  <div className="rounded-[14px] bg-[#F5F5F7] p-3">
                    <p className="text-[#86868B]">Stock final proyectado</p>
                    <p className="text-[16px] font-bold text-[#1D1D1F] mt-0.5">
                      {bal.stock_final_estimado_mtn !== null ? `${bal.stock_final_estimado_mtn} Mt` : "—"}
                    </p>
                  </div>
                </div>
                {bal.nota && <p className="text-[12px] text-[#6E6E73]">{bal.nota}</p>}
              </div>
            )}
            <MacroIndicators indicators={data.macroIndicators} />
          </div>
        </CollapsibleSection>

        {/* 5. ACORDEÓN: ¿POR QUÉ SE MUEVE EL PRECIO? (DRIVERS A+B + RATIONALE) */}
        <CollapsibleSection
          title="¿Por qué se mueve el precio?"
          subtitle="Drivers cuantitativos (Modelos A/B) y factores locales"
        >
          <div className="space-y-4">
            {sig && (
              <div className="space-y-2 text-[12px]">
                <p className="font-semibold text-[#1D1D1F]">Corto plazo (Modelo A · 1–2 sem)</p>
                {sig.drivers_corto_plazo.map((d) => (
                  <div key={d.feature} className="flex items-center justify-between bg-[#F5F5F7] rounded-[12px] px-3 py-2">
                    <span className="text-[#1D1D1F]">{d.label}</span>
                    <span
                      className={`font-semibold text-[11px] ${
                        d.direction === "ALCISTA"
                          ? "text-emerald-700"
                          : d.direction === "BAJISTA"
                          ? "text-rose-700"
                          : "text-[#86868B]"
                      }`}
                    >
                      {d.direction}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <MarketRationale
              headline={data.marketRationale.headline}
              executiveSummary={data.marketRationale.executiveSummary}
              localFactors={data.marketRationale.localFactors}
              globalFactors={data.marketRationale.globalFactors}
            />
          </div>
        </CollapsibleSection>

        {/* 6. ACORDEÓN: EVOLUCIÓN SEMANAL */}
        <CollapsibleSection
          title="Evolución Semanal CACTU"
          subtitle="Serie histórica reciente en plaza Tucumán"
        >
          <TrendChart data={data.history} />
        </CollapsibleSection>

        {/* 7. COMPONENTES COMERCIALES CONSERVADOS (PLACA PNG HD + ALERTAS WHATSAPP) */}
        <div id="placa-whatsapp-section">
          <PlacaWhatsApp data={data} />
        </div>

        <div id="whatsapp-alerts-section">
          <WhatsAppAlerts />
        </div>

        {/* 8. TARJETAS CTA DESCRIPTIVAS (CON URLS REALES DE AGRO-IA) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <a
            href="https://agroia-dashboard.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("cta_inteligencia_comercial")}
            className="rounded-[20px] bg-white border border-black/[0.06] p-4 hover:bg-[#FAFAFC] transition-colors shadow-sm block"
          >
            <div className="flex items-center justify-between text-[13px] font-semibold text-[#0071E3]">
              <span>Inteligencia Comercial</span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <p className="mt-1.5 text-[12px] text-[#6E6E73] leading-relaxed">
              Balance mundial, proyección de stocks, paridades y reportes estratégicos del mercado azucarero.
            </p>
          </a>

          <a
            href="https://www.agro-ia.com/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("cta_app_agroia")}
            className="rounded-[20px] bg-white border border-black/[0.06] p-4 hover:bg-[#FAFAFC] transition-colors shadow-sm block"
          >
            <div className="flex items-center justify-between text-[13px] font-semibold text-[#1D1D1F]">
              <span>App Agro-IA</span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <p className="mt-1.5 text-[12px] text-[#6E6E73] leading-relaxed">
              Seguimiento operativo, alertas personalizadas y herramientas comerciales para productores e ingenios.
            </p>
          </a>
        </section>

        <footer className="text-center text-[11px] text-[#86868B] pt-2 pb-4">
          Agro-IA © 2026 · Valores informativos de referencia. Relevamiento semanal CACTU, mercados externos y dólar actualizados automáticamente.
        </footer>
      </main>

      {/* DOCK FLOTANTE INFERIOR CONSERVADO */}
      <div className="fixed bottom-4 inset-x-0 px-4 flex justify-center pointer-events-none z-40">
        <div className="w-full max-w-[420px] glass-dock rounded-[20px] p-1.5 flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => scrollToSection("placa-whatsapp-section")}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[14px] bg-[#0071E3] hover:bg-[#0062C8] text-white text-[13px] font-semibold py-2.5 transition-colors"
          >
            <ImageIcon className="w-4 h-4" />
            Placa WhatsApp
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("whatsapp-alerts-section")}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[14px] bg-[#E8E8ED] hover:bg-[#DCDCE2] text-[#1D1D1F] text-[13px] font-semibold py-2.5 transition-colors"
          >
            <Bell className="w-4 h-4" />
            Alertas
          </button>
        </div>
      </div>
    </div>
  );
}
