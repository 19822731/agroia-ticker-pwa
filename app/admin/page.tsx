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
  const [saveMessage, setSaveMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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

      const savingsBag = Math.max(0, Math.round(spotVal - Number(market.directTradingBenefit.suggestedDirectPrice)));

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
    a.download = `AgroIA_Leads_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateLondonContract = (field: "price" | "change", value: string) => {
    if (!market) return;
    const contracts = market.internationalContracts.map((c) =>
      c.code.toUpperCase().includes("LSU") || c.name.includes("#5")
        ? { ...c, [field]: value, trend: value.startsWith("-") ? ("down" as const) : ("up" as const) }
        : c
    );
    setMarket({ ...market, internationalContracts: contracts });
  };

  const londonContract = market?.internationalContracts.find(
    (c) => c.code.toUpperCase().includes("LSU") || c.name.includes("#5")
  );

  if (checkingAuth) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-400 gap-2 text-sm">
        <Loader2 size={18} className="animate-spin text-emerald-400" />
        <span>Verificando acceso...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-[75vh] flex flex-col justify-center">
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Lock size={20} />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-white">Panel Admin · AgroIA</h1>
              <p className="text-xs text-gray-400">Gestión de precios, pronósticos y leads</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Clave de administrador
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Ingresá tu clave"
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-xs text-red-400 bg-red-950/50 border border-red-800/60 rounded-lg px-3 py-2">
                <AlertCircle size={14} />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loggingIn && <Loader2 size={15} className="animate-spin" />}
              <span>Ingresar al Panel</span>
            </button>
          </form>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white pt-1"
          >
            <ArrowLeft size={13} />
            <span>Volver al ticker público</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-3">
        <div>
          <h1 className="text-base font-extrabold text-white flex items-center gap-2">
            <span>Panel Admin AgroIA</span>
          </h1>
          <p className="text-[11px] text-gray-400">
            NY #11 y Dólar Mayorista se actualizan automáticamente en vivo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="text-xs px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 flex items-center gap-1"
          >
            <ArrowLeft size={13} />
            <span>Ver App</span>
          </Link>
          <button
            onClick={handleLogout}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-900/50 flex items-center gap-1"
          >
            <LogOut size={13} />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 bg-gray-900/80 p-1 rounded-xl border border-gray-800">
        <button
          onClick={() => setActiveTab("market")}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors ${
            activeTab === "market"
              ? "bg-emerald-500 text-black"
              : "text-gray-400 hover:text-white"
          }`}
        >
          <TrendingUp size={14} />
          <span>Cotización y Pronóstico</span>
        </button>
        <button
          onClick={() => setActiveTab("leads")}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors ${
            activeTab === "leads"
              ? "bg-emerald-500 text-black"
              : "text-gray-400 hover:text-white"
          }`}
        >
          <Users size={14} />
          <span>Leads WhatsApp ({leadsTotal})</span>
        </button>
      </div>

      {/* TAB 1: MARKET EDITOR */}
      {activeTab === "market" && market && (
        <form onSubmit={handleSaveMarket} className="space-y-4">
          {saveMessage && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 border ${
                saveMessage.type === "ok"
                  ? "bg-emerald-950/70 border-emerald-600/50 text-emerald-300"
                  : "bg-red-950/70 border-red-700/50 text-red-300"
              }`}
            >
              {saveMessage.type === "ok" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              <span>{saveMessage.text}</span>
            </div>
          )}

          {/* Spot */}
          <section className="bg-[#111827] border border-gray-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              1. Precio Spot Local
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">Precio Spot (ARS / 50kg)</label>
                <input
                  type="number"
                  value={market.spotPrice.value}
                  onChange={(e) =>
                    setMarket({
                      ...market,
                      spotPrice: { ...market.spotPrice, value: Number(e.target.value) },
                    })
                  }
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">Variación vs anterior ($)</label>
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
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Condiciones Comerciales</label>
              <input
                type="text"
                value={market.spotPrice.commercialTerms}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    spotPrice: { ...market.spotPrice, commercialTerms: e.target.value },
                  })
                }
                placeholder="Ej: Puesto en Ingenio (Tucumán) · Contado s/IVA"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Fuente / Referencia</label>
              <input
                type="text"
                value={market.spotPrice.source}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    spotPrice: { ...market.spotPrice, source: e.target.value },
                  })
                }
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </section>

          {/* Forecast */}
          <section className="bg-[#111827] border border-gray-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-[#38BDF8] uppercase tracking-wider">
              2. Pronóstico AgroIA (7 Días)
            </h2>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">Proyección ($)</label>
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
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-2 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">Banda Mín ($)</label>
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
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-2 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">Banda Máx ($)</label>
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
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-2 text-sm font-mono text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Tendencia / Sesgo</label>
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
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="alcista">Alcista (Presión al alza)</option>
                <option value="bajista">Bajista (Corrección / presión a la baja)</option>
                <option value="lateral">Lateral (Estabilidad)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Resumen del pronóstico</label>
              <textarea
                rows={2}
                value={market.agroiaForecast.sentimentSummary}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    agroiaForecast: { ...market.agroiaForecast, sentimentSummary: e.target.value },
                  })
                }
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </section>

          {/* PRD & London #5 */}
          <section className="bg-[#111827] border border-gray-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
              3. Precio Directo (PRD) & Londres #5
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">
                  Precio Directo Sugerido ($)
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
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">
                  WhatsApp Comercial AgroIA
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
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {londonContract && (
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-gray-800">
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Londres Contrato #5 (USD/Ton)
                  </label>
                  <input
                    type="text"
                    value={londonContract.price}
                    onChange={(e) => updateLondonContract("price", e.target.value)}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Variación Londres #5
                  </label>
                  <input
                    type="text"
                    value={londonContract.change}
                    onChange={(e) => updateLondonContract("change", e.target.value)}
                    placeholder="+0.42%"
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Rationale */}
          <section className="bg-[#111827] border border-gray-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-gray-200 uppercase tracking-wider">
              4. Análisis Ejecutivo (¿Por qué se mueve?)
            </h2>

            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Titular breve</label>
              <input
                type="text"
                value={market.marketRationale.headline}
                onChange={(e) =>
                  setMarket({
                    ...market,
                    marketRationale: { ...market.marketRationale, headline: e.target.value },
                  })
                }
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-gray-400 mb-1">Resumen ejecutivo</label>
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
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">
                  Factores Locales (uno por línea)
                </label>
                <textarea
                  rows={4}
                  value={localFactorsText}
                  onChange={(e) => setLocalFactorsText(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">
                  Factores Globales (uno por línea)
                </label>
                <textarea
                  rows={4}
                  value={globalFactorsText}
                  onChange={(e) => setGlobalFactorsText(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-sm py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            <span>{saving ? "Publicando en vivo..." : "Publicar Cotización Ahora"}</span>
          </button>
        </form>
      )}

      {/* TAB 2: LEADS */}
      {activeTab === "leads" && (
        <div className="space-y-3">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {["productor", "ingenio", "distribuidor", "industria"].map((roleKey) => (
              <div
                key={roleKey}
                className="bg-[#111827] border border-gray-800 rounded-xl p-3 text-center"
              >
                <p className="text-xl font-black text-white font-mono">
                  {leadsByRole[roleKey] || 0}
                </p>
                <p className="text-[10px] text-gray-400 capitalize">{roleKey}</p>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <button
              onClick={loadAdminData}
              disabled={loadingLeads}
              className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 flex items-center gap-1.5"
            >
              <RefreshCw size={13} className={loadingLeads ? "animate-spin" : ""} />
              <span>Actualizar lista</span>
            </button>

            <button
              onClick={exportLeadsCsv}
              disabled={leads.length === 0}
              className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download size={13} />
              <span>Exportar CSV</span>
            </button>
          </div>

          {/* Leads list */}
          <div className="bg-[#111827] border border-gray-800 rounded-2xl divide-y divide-gray-800 overflow-hidden">
            {leads.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">
                Todavía no hay suscriptores registrados. Cuando alguien deje su número en la app,
                aparecerá aquí en tiempo real.
              </div>
            ) : (
              leads.map((lead) => {
                const digits = lead.phone.replace(/\D/g, "");
                return (
                  <div key={lead.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {lead.name || "Sin nombre"}
                      </p>
                      <p className="text-xs font-mono text-emerald-400">{lead.phone}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">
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
                      className="shrink-0 bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#25D366] border border-[#25D366]/30 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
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
