"use client";

import React, { useState } from "react";
import type { MarketDataPayload } from "@/data/market-data";

/**
 * components/AdminSyncAndBalancePanel.tsx
 *
 * Bloque modular para insertar al inicio de la pestaña `market` dentro de
 * `app/admin/page.tsx` sin tocar la autenticación (/api/admin/auth) ni la
 * pestaña `leads` + exportación CSV.
 *
 * Uso dentro de `app/admin/page.tsx` (en el tab `market`):
 *   <AdminSyncAndBalancePanel
 *     market={market}
 *     onChange={setMarket}
 *     onSynced={loadAllData}
 *   />
 */

interface Props {
  market: MarketDataPayload;
  onChange: (next: MarketDataPayload) => void;
  onSynced?: () => Promise<void> | void;
}

export default function AdminSyncAndBalancePanel({
  market,
  onChange,
  onSynced,
}: Props) {
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const balance = market.globalBalance ?? {
    origen: "Inteligencia Comercial AgroIA",
    stock_inicial_mtn: null,
    produccion_estimada_mtn: null,
    consumo_esperado_mtn: null,
    stock_final_estimado_mtn: null,
    sesgo: "NEUTRO" as const,
    nota: "",
  };

  const signal = market.agroiaSignal ?? {
    as_of_week: new Date().toISOString().slice(0, 10),
    posicion: "NEUTRA" as const,
    conviccion: "NEUTRA" as const,
    prob_modelo_a_corto: 50,
    prob_modelo_a_1s: 50,
    prob_modelo_a_2s: 50,
    prob_modelo_b_4s: 50,
    drivers_corto_plazo: [],
    drivers_estructurales: [],
    z_brecha_londres5_52s: 0,
    drift_real_12s_pct: 0,
    override_mode: "AUTO" as const,
    manual_override_note: "",
  };

  async function triggerAutoSync() {
    setSyncing(true);
    setSyncMessage("Disparando workflow de sincronización CACTU + Modelos A/B...");
    try {
      const res = await fetch("/api/sync-models", {
        method: "POST",
        credentials: "include",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      setSyncMessage(
        body.message ||
          "Sincronización iniciada. En ~45 segundos recargá para ver el nuevo snapshot."
      );
      if (onSynced) {
        setTimeout(() => {
          void onSynced();
        }, 45000);
      }
    } catch (err) {
      setSyncMessage(
        `Error al disparar sincronización: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    } finally {
      setSyncing(false);
    }
  }

  const updateBalanceField = (
    field: keyof typeof balance,
    raw: string
  ) => {
    const nextBalance = {
      ...balance,
      [field]:
        field === "sesgo" || field === "nota" || field === "origen"
          ? raw
          : raw.trim() === ""
          ? null
          : Number(raw),
    };
    if (
      field !== "stock_final_estimado_mtn" &&
      nextBalance.stock_inicial_mtn !== null &&
      nextBalance.produccion_estimada_mtn !== null &&
      nextBalance.consumo_esperado_mtn !== null
    ) {
      nextBalance.stock_final_estimado_mtn = Number(
        (
          nextBalance.stock_inicial_mtn +
          nextBalance.produccion_estimada_mtn -
          nextBalance.consumo_esperado_mtn
        ).toFixed(2)
      );
    }
    onChange({
      ...market,
      globalBalance: nextBalance,
    });
  };

  const updateSignalField = (
    patch: Partial<typeof signal>
  ) => {
    onChange({
      ...market,
      agroiaSignal: {
        ...signal,
        ...patch,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. EJECUCIÓN AUTOMÁTICA ON-DEMAND */}
      <section className="apple-surface rounded-[22px] p-5 bg-white border border-black/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-semibold text-[#1D1D1F]">
            Sincronización Automática · CACTU + Modelos A/B
          </h2>
          <p className="text-[12px] text-[#86868B] mt-0.5">
            Descarga el Excel de CACTU, actualiza Londres N.º 5, NY N.º 11, WTI y dólar oficial, y recalcula la presión en USD.
          </p>
        </div>
        <button
          type="button"
          disabled={syncing}
          onClick={triggerAutoSync}
          className="shrink-0 rounded-[14px] bg-[#0071E3] hover:bg-[#0062C8] disabled:opacity-50 text-white text-[13px] font-semibold px-4 py-2.5 transition-colors"
        >
          {syncing ? "Ejecutando..." : "Ejecutar Sync Ahora"}
        </button>
      </section>

      {syncMessage && (
        <div className="rounded-[14px] bg-[#F5F5F7] border border-black/[0.06] px-4 py-2.5 text-[12px] text-[#1D1D1F]">
          {syncMessage}
        </div>
      )}

      {/* 2. BALANCE GLOBAL (INTELIGENCIA COMERCIAL) */}
      <section className="apple-surface rounded-[22px] p-5 bg-white border border-black/[0.06] space-y-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#1D1D1F]">
            Balance Global (Inteligencia Comercial)
          </h2>
          <p className="text-[12px] text-[#86868B]">
            Se guarda junto al snapshot al hacer clic en Guardar cambios (PUT /api/admin/market).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
          <label className="space-y-1">
            <span className="text-[#6E6E73]">Stock inicial (Mt)</span>
            <input
              type="number"
              step="0.1"
              value={balance.stock_inicial_mtn ?? ""}
              onChange={(e) => updateBalanceField("stock_inicial_mtn", e.target.value)}
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#6E6E73]">Producción (Mt)</span>
            <input
              type="number"
              step="0.1"
              value={balance.produccion_estimada_mtn ?? ""}
              onChange={(e) => updateBalanceField("produccion_estimada_mtn", e.target.value)}
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#6E6E73]">Consumo esp. (Mt)</span>
            <input
              type="number"
              step="0.1"
              value={balance.consumo_esperado_mtn ?? ""}
              onChange={(e) => updateBalanceField("consumo_esperado_mtn", e.target.value)}
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#6E6E73]">Stock final (Mt)</span>
            <input
              type="number"
              step="0.1"
              value={balance.stock_final_estimado_mtn ?? ""}
              onChange={(e) => updateBalanceField("stock_final_estimado_mtn", e.target.value)}
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
          <label className="space-y-1">
            <span className="text-[#6E6E73]">Sesgo balance</span>
            <select
              value={balance.sesgo}
              onChange={(e) => updateBalanceField("sesgo", e.target.value)}
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            >
              <option value="ALCISTA">ALCISTA</option>
              <option value="NEUTRO">NEUTRO</option>
              <option value="BAJISTA">BAJISTA</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#6E6E73]">Comentario breve</span>
            <input
              type="text"
              value={balance.nota}
              onChange={(e) => updateBalanceField("nota", e.target.value)}
              placeholder="Ej.: Déficit proyectado por desvío a etanol en India"
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            />
          </label>
        </div>
      </section>

      {/* 3. OVERRIDE OPCIONAL DE POSICIÓN AGRO-IA */}
      <section className="apple-surface rounded-[22px] p-5 bg-white border border-black/[0.06] space-y-3">
        <h2 className="text-[15px] font-semibold text-[#1D1D1F]">
          Señal Direccional Agro-IA (Consenso A+B o Override Manual)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
          <label className="space-y-1">
            <span className="text-[#6E6E73]">Modo de posición</span>
            <select
              value={signal.override_mode ?? "AUTO"}
              onChange={(e) =>
                updateSignalField({
                  override_mode: e.target.value as "AUTO" | "ALCISTA" | "NEUTRA" | "BAJISTA",
                })
              }
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            >
              <option value="AUTO">Automático (Consenso A+B: {signal.posicion})</option>
              <option value="ALCISTA">Forzar ALCISTA</option>
              <option value="NEUTRA">Forzar NEUTRA</option>
              <option value="BAJISTA">Forzar BAJISTA</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#6E6E73]">Nota editorial (opcional)</span>
            <input
              type="text"
              value={signal.manual_override_note ?? ""}
              onChange={(e) => updateSignalField({ manual_override_note: e.target.value })}
              placeholder="Ej.: Presión local acotada por lluvias en inicio de zafra"
              className="w-full rounded-[12px] border border-black/10 px-3 py-2 bg-[#F5F5F7]"
            />
          </label>
        </div>
      </section>
    </div>
  );
}