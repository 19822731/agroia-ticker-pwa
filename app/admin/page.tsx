"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Lock,
  LogOut,
  Save,
  Users,
  TrendingUp,
  Download,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { MarketDataPayload } from "@/data/market-data";
import AdminSyncAndBalancePanel from "@/components/AdminSyncAndBalancePanel";

interface LeadRow {
  id: number;
  name: string;
  phone: string;
  role: string;
  source: string;
  created_at: string;
  updated_at: string;
}

const ROLE_LABELS: Record<string, string> = {
  productor: "Productor / Cañero",
  ingenio: "Ingenio / Molino",
  distribuidor: "Distribuidor / Mayorista",
  industria: "Industria Alimenticia",
  otro: "Otro",
};

const INPUT_CLASS =
  "w-full bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white rounded-xl px-3 py-2 text-[13px] text-[#1D1D1F] placeholder-[#86868B] focus:outline-none transition-colors";

export default function AdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"market" | "leads">("market");
  const [market, setMarket] = useState<MarketDataPayload | null>(null);
  const [localFactorsText, setLocalFactorsText] = useState("");
  const [globalFactorsText, setGlobalFactorsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [leadsTotal, setLeadsTotal] = useState(0);
  const [leadsByRole, setLeadsByRole] = useState<Record<string, number>>({});
  const [loadingLeads, setLoadingLeads] = useState(false);

  const loadAdminData = async () => {
    setLoadingLeads(true);
    try {
      const [mRes, lRes] = await Promise.all([
        fetch("/api/admin/market", { cache: "no-store" }),
        fetch("/api/admin/leads", { cache: "no-store" }),
      ]);
      if (mRes.ok) {
        const mJson: MarketDataPayload = await mRes.json();
        setMarket(mJson);
        setLocalFactorsText((mJson.marketRationale.localFactors || []).join("\n"));
        setGlobalFactorsText((mJson.marketRationale.globalFactors || []).join("\n"));
      }
      if (lRes.ok) {
        const lJson = await lRes.json();
        setLeads(lJson.leads || []);
        setLeadsTotal(lJson.total || 0);
        setLeadsByRole(lJson.byRole || {});
      }
    } finally {
      setLoadingLeads(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        const json = await res.json();
        if (json.authenticated) {
          setAuthenticated(true);
          await loadAdminData();
        }
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setAuthError(j.error || "Clave incorrecta.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await loadAdminData();
    } catch {
      setAuthError("Error de conexión. Intentá de nuevo.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setMarket(null);
  };

  const handleSaveMarket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!market) return;
    setSaving(true);
    setSaveMessage(null);

    try {
      const spotVal = Number(market.spotPrice.value) || 0;
      const forecastVal = Number(market.agroiaForecast.nextWeekPrice) || spotVal;
      const expectedPct =
        spotVal > 0 ? Number((((forecastVal - spotVal) / spotVal) * 100).toFixed(2)) : 0;

      const savingsBag = Math.max(
        0,
        Math.round(spotVal - Number(market.directTradingBenefit.suggestedDirectPrice))
      );

      const payload: MarketDataPayload = {
        ...market,
        agroiaForecast: {
          ...market.agroiaForecast,
          expectedChangePercent: expectedPct,
        },
        directTradingBenefit: {
          ...market.directTradingBenefit,
          estimatedSavingsPerBag: savingsBag,
          estimatedSavingsPerTruckload: savingsBag * 600,
        },
        marketRationale: {
          ...market.marketRationale,
          localFactors: localFactorsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          globalFactors: globalFactorsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      };

      const res = await fetch("/api/admin/market", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setSaveMessage({ type: "err", text: json.error || "No se pudo guardar." });
      } else {
        setMarket(json.data);
        setSaveMessage({
          type: "ok",
          text: "¡Cotización publicada! Ya está visible en vivo en la app.",
        });
      }
    } catch {
      setSaveMessage({ type: "err", text: "Error de red al guardar." });
    } finally {
      setSaving(false);
    }
  };

  const exportLeadsCsv = () => {
    const header = ["ID", "Nombre/Empresa", "Telefono", "Rol", "Origen", "Fecha"];
    const rows = leads.map((l) => [
      l.id,
      `"${(l.name || "").replace(/"/g, '""')}"`,
      `"${l.phone}"`,
      ROLE_LABELS[l.role] || l.role,
      l.source,
      new Date(l.updated_at).toLocaleString("es-AR"),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Agro-IA_Leads_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateLondonContract = (field: "price" | "change", value: string) => {
    if (!market) return;
    const contracts = market.internationalContracts.map((c) =>
      c.code.toUpperCase().includes("LSU") || c.name.includes("#5")
        ? {
            ...c,
            [field]: value,
            trend: value.startsWith("-") ? ("down" as const) : ("up" as const),
          }
        : c
    );
    setMarket({ ...market, internationalContracts: contracts });
  };

  const londonContract = market?.internationalContracts.find(
    (c) => c.code.toUpperCase().includes("LSU") || c.name.includes("#5")
  );

  if (checkingAuth) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-[#6E6E73] gap-2 text-sm px-5">
        <Loader2 size={18} className="animate-spin text-[#0071E3]" />
        <span>Verificando acceso...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-[80vh] flex flex-col justify-center px-5">
        <div className="apple-surface rounded-[24px] p-6 space-y-5">
          <div className="space-y-3">
            <img
              src="/icons/agroia-wordmark.png"
              alt="Agro-IA"
              className="h-7 w-auto object-contain"
            />
            <div className="flex items-center gap-2 text-[#1D1D1F]">
              <Lock size={16} className="text-[#6E6E73]" />
              <h1 className="text-[16px] font-bold">Panel de Administración</h1>
            </div>
            <p className="text-[12px] text-[#6E6E73]">
              Ingresá tu clave para actualizar precios, pronósticos y descargar leads de WhatsApp.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Clave de administrador"
              className={`${INPUT_CLASS} py-3`}
            />

            {authError && (
              <div className="flex items-center gap-2 text-[12px] text-[#B91C1C] bg-[#FEE2E2] rounded-xl px-3 py-2">
                <AlertCircle size={14} />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full bg-[#0071E3] hover:bg-[#0062C8] text-white font-semibold text-[14px] py-3 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loggingIn && <Loader2 size={15} className="animate-spin" />}
              <span>Ingresar</span>
            </button>
          </form>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6E6E73] hover:text-[#1D1D1F]"
          >
            <ArrowLeft size={13} />
            <span>Volver al ticker público</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 py-5 space-y-4 pb-12">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-black/[0.08] pb-3.5">
        <div>
          <img
            src="/icons/agroia-wordmark.png"
            alt="Agro-IA"
            className="h-5 w-auto object-contain mb-1"
          />
          <p className="text-[11px] text-[#6E6E73]">
            NY #11 y Dólar se actualizan automáticamente en vivo.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href="/"
            className="text-[12px] font-semibold px-3 py-1.5 rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] hover:bg-black/[0.03] flex items-center gap-1"
          >
            <ArrowLeft size={13} />
            <span>App</span>
          </Link>
          <button
            onClick={handleLogout}
            className="text-[12px] font-semibold px-3 py-1.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] flex items-center gap-1"
          >
            <LogOut size={13} />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* Segmented Control (Apple iOS style) */}
      <div className="grid grid-cols-2 gap-1 bg-black/[0.06] p-1 rounded-xl">
        <button
          onClick={() => setActiveTab("market")}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12px] font-semibold transition-all ${
            activeTab === "market"
              ? "bg-white text-[#1D1D1F] shadow-sm"
              : "text-[#6E6E73] hover:text-[#1D1D1F]"
          }`}
        >
          <TrendingUp size={14} />
          <span>Cotización</span>
        </button>
        <button
          onClick={() => setActiveTab("leads")}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12px] font-semibold transition-all ${
            activeTab === "leads"
              ? "bg-white text-[#1D1D1F] shadow-sm"
              : "text-[#6E6E73] hover:text-[#1D1D1F]"
          }`}
        >
          <Users size={14} />
          <span>Leads ({leadsTotal})</span>
        </button>
      </div>

      {/* TAB 1: MARKET EDITOR */}
      {activeTab === "market" && market && (
        <div className="space-y-4">
          <AdminSyncAndBalancePanel
            market={market}
            onChange={setMarket}
            onSynced={loadAdminData}
          />
          <form onSubmit={handleSaveMarket} className="space-y-4">
          {saveMessage && (
            <div
              className={`rounded-2xl px-4 py-3 text-[12px] font-semibold flex items-center gap-2 ${
                saveMessage.type === "ok"
                  ? "bg-[#E6F4EA] text-[#137333]"
                  : "bg-[#FEE2E2] text-[#B91C1C]"
              }`}
            >
              {saveMessage.type === "ok" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              <span>{saveMessage.text}</span>
            </div>
          )}

          {/* Spot */}
          <section className="apple-surface rounded-[22px] p-4 space-y-3">
            <h2 className="text-[11px] font-bold text-[#86868B] uppercase tracking-wider">
              1. Precio Spot Local
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Precio Spot (ARS / 50kg)
                </label>
                <input
                  type="number"
                  value={market.spotPrice.value}
                  onChange={(e) =>
                    setMarket({
                      ...market,
                      spotPrice: { ...market.spotPrice, value: Number(e.target.value) },
                    })
                  }
                  className={`${INPUT_CLASS} font-bold tabular-nums-strict`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Variación vs ant. ($)
                </label>
                <input
                  type="number"
                  value={market.spotPrice.changeAmount}
                  onChange={(e) => {
                    const diff = Number(e.target.value);
                    const prev = market.spotPrice.value - diff;
                    const pct = prev > 0 ? Number(((diff / prev) * 100).toFixed(2)) : 0;
                    setMarket({
                      ...market,
                      spotPrice: { ...market.spotPrice, changeAmount: diff, changePercent: pct },
                    });
                  }}
                  className={`${INPUT_CLASS} tabular-nums-strict`}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                Condiciones Comerciales
              </label>
              <input
                type="text"
                value={market.spotPrice.commercialTerms}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    spotPrice: { ...market.spotPrice, commercialTerms: e.target.value },
                  })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                Fuente / Referencia
              </label>
              <input
                type="text"
                value={market.spotPrice.source}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    spotPrice: { ...market.spotPrice, source: e.target.value },
                  })
                }
                className={INPUT_CLASS}
              />
            </div>
          </section>

          {/* Forecast */}
          <section className="apple-surface rounded-[22px] p-4 space-y-3">
            <h2 className="text-[11px] font-bold text-[#0071E3] uppercase tracking-wider">
              2. Proyección Agro-IA (7 Días)
            </h2>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Proyección ($)
                </label>
                <input
                  type="number"
                  value={market.agroiaForecast.nextWeekPrice}
                  onChange={(e) =>
                    setMarket({
                      ...market,
                      agroiaForecast: {
                        ...market.agroiaForecast,
                        nextWeekPrice: Number(e.target.value),
                      },
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums-strict`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Banda Mín ($)
                </label>
                <input
                  type="number"
                  value={market.agroiaForecast.priceRange.min}
                  onChange={(e) =>
                    setMarket({
                      ...market,
                      agroiaForecast: {
                        ...market.agroiaForecast,
                        priceRange: {
                          ...market.agroiaForecast.priceRange,
                          min: Number(e.target.value),
                        },
                      },
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums-strict`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Banda Máx ($)
                </label>
                <input
                  type="number"
                  value={market.agroiaForecast.priceRange.max}
                  onChange={(e) =>
                    setMarket({
                      ...market,
                      agroiaForecast: {
                        ...market.agroiaForecast,
                        priceRange: {
                          ...market.agroiaForecast.priceRange,
                          max: Number(e.target.value),
                        },
                      },
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums-strict`}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                Tendencia / Sesgo
              </label>
              <select
                value={market.agroiaForecast.sentiment}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    agroiaForecast: {
                      ...market.agroiaForecast,
                      sentiment: e.target.value as "alcista" | "bajista" | "lateral",
                    },
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="alcista">Alcista (Presión al alza)</option>
                <option value="bajista">Bajista (Corrección / presión a la baja)</option>
                <option value="lateral">Lateral (Estabilidad)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                Resumen del pronóstico
              </label>
              <textarea
                rows={2}
                value={market.agroiaForecast.sentimentSummary}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    agroiaForecast: { ...market.agroiaForecast, sentimentSummary: e.target.value },
                  })
                }
                className={INPUT_CLASS}
              />
            </div>
          </section>

          {/* PRD & London #5 */}
          <section className="apple-surface rounded-[22px] p-4 space-y-3">
            <h2 className="text-[11px] font-bold text-[#137333] uppercase tracking-wider">
              3. Precio Directo (PRD) & Londres #5
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Precio Directo ($)
                </label>
                <input
                  type="number"
                  value={market.directTradingBenefit.suggestedDirectPrice}
                  onChange={(e) =>
                    setMarket({
                      ...market,
                      directTradingBenefit: {
                        ...market.directTradingBenefit,
                        suggestedDirectPrice: Number(e.target.value),
                      },
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums-strict`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  WhatsApp Comercial
                </label>
                <input
                  type="tel"
                  value={market.directTradingBenefit.whatsappNumber || ""}
                  onChange={(e) =>
                    setMarket({
                      ...market,
                      directTradingBenefit: {
                        ...market.directTradingBenefit,
                        whatsappNumber: e.target.value,
                      },
                    })
                  }
                  placeholder="Ej: 5493815551234"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {londonContract && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-black/[0.06]">
                <div>
                  <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                    Londres #5 (USD/Ton)
                  </label>
                  <input
                    type="text"
                    value={londonContract.price}
                    onChange={(e) => updateLondonContract("price", e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums-strict`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                    Variación Londres #5
                  </label>
                  <input
                    type="text"
                    value={londonContract.change}
                    onChange={(e) => updateLondonContract("change", e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums-strict`}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Rationale */}
          <section className="apple-surface rounded-[22px] p-4 space-y-3">
            <h2 className="text-[11px] font-bold text-[#86868B] uppercase tracking-wider">
              4. Análisis Ejecutivo
            </h2>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                Titular breve
              </label>
              <input
                type="text"
                value={market.marketRationale.headline}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    marketRationale: { ...market.marketRationale, headline: e.target.value },
                  })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                Resumen ejecutivo
              </label>
              <textarea
                rows={3}
                value={market.marketRationale.executiveSummary}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    marketRationale: {
                      ...market.marketRationale,
                      executiveSummary: e.target.value,
                    },
                  })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Factores Locales (uno por línea)
                </label>
                <textarea
                  rows={4}
                  value={localFactorsText}
                  onChange={(e) => setLocalFactorsText(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6E6E73] mb-1">
                  Factores Globales (uno por línea)
                </label>
                <textarea
                  rows={4}
                  value={globalFactorsText}
                  onChange={(e) => setGlobalFactorsText(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#0071E3] hover:bg-[#0062C8] text-white font-semibold text-[14px] py-3.5 rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            <span>{saving ? "Publicando..." : "Publicar Cotización Ahora"}</span>
          </button>
          </form>
        </div>
      )}

      {/* TAB 2: LEADS */}
      {activeTab === "leads" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {["productor", "ingenio", "distribuidor", "industria"].map((roleKey) => (
              <div key={roleKey} className="apple-surface rounded-2xl p-3 text-center">
                <p className="text-[22px] font-bold text-[#1D1D1F] tabular-nums-strict">
                  {leadsByRole[roleKey] || 0}
                </p>
                <p className="text-[11px] text-[#6E6E73] capitalize">{roleKey}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={loadAdminData}
              disabled={loadingLeads}
              className="text-[12px] font-semibold px-3 py-1.5 rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] flex items-center gap-1.5"
            >
              <RefreshCw size={13} className={loadingLeads ? "animate-spin" : ""} />
              <span>Actualizar</span>
            </button>

            <button
              onClick={exportLeadsCsv}
              disabled={leads.length === 0}
              className="text-[12px] font-semibold px-3.5 py-1.5 rounded-full bg-[#1D1D1F] text-white flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download size={13} />
              <span>Exportar CSV</span>
            </button>
          </div>

          <div className="apple-surface rounded-[22px] divide-y divide-black/[0.06] overflow-hidden">
            {leads.length === 0 ? (
              <div className="p-8 text-center text-[12px] text-[#86868B]">
                Todavía no hay suscriptores registrados. Cuando alguien deje su número en la app,
                aparecerá aquí en tiempo real.
              </div>
            ) : (
              leads.map((lead) => {
                const digits = lead.phone.replace(/\D/g, "");
                return (
                  <div key={lead.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#1D1D1F] truncate">
                        {lead.name || "Sin nombre"}
                      </p>
                      <p className="text-[13px] font-medium text-[#0071E3] tabular-nums-strict">
                        {lead.phone}
                      </p>
                      <p className="text-[11px] text-[#86868B] mt-0.5">
                        {ROLE_LABELS[lead.role] || lead.role} ·{" "}
                        {new Date(lead.updated_at).toLocaleString("es-AR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>

                    <a
                      href={`https://wa.me/${digits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 bg-[#E6F4EA] hover:bg-[#D4ECD9] text-[#137333] px-3 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1"
                    >
                      <MessageCircle size={13} />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
