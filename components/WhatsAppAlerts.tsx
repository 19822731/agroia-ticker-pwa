"use client";

import React, { useState } from "react";
import { Bell, Check, Loader2, AlertCircle } from "lucide-react";
import { track } from "@vercel/analytics";

export default function WhatsAppAlerts() {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("productor");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          role,
          source: "pwa_alerts",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          json.error || "No pudimos guardar tu número. Revisalo e intentá de nuevo."
        );
        return;
      }
      track("lead_submitted", { role });
      setSubmitted(true);
    } catch {
      setErrorMsg("Error de conexión. Verificá tu señal e intentá nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="whatsapp-alerts-section" className="px-5">
      <div className="apple-surface rounded-[22px] p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#E6F4EA] text-[#137333] flex items-center justify-center shrink-0">
              <Bell size={15} />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-[#1D1D1F] leading-tight">
                Alertas semanales por WhatsApp
              </h3>
              <p className="text-[11px] text-[#6E6E73] mt-0.5">
                Recibí el precio de apertura y la placa todos los lunes
              </p>
            </div>
          </div>
          <span className="text-[10px] font-semibold text-[#137333] bg-[#E6F4EA] px-2 py-0.5 rounded-full shrink-0">
            Gratis
          </span>
        </div>

        {submitted ? (
          <div className="rounded-2xl bg-[#E6F4EA] px-4 py-3.5 text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#137333]">
              <Check size={16} />
              <span>¡Suscripción confirmada!</span>
            </div>
            <p className="text-[12px] text-[#1E4620]">
              Guardamos tu contacto en Agro-IA para enviarte la cotización semanal.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nombre / Empresa"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white rounded-xl px-3 py-2.5 text-[13px] text-[#1D1D1F] placeholder-[#86868B] focus:outline-none transition-colors"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                aria-label="Perfil en el mercado"
                className="bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white rounded-xl px-3 py-2.5 text-[13px] text-[#1D1D1F] focus:outline-none transition-colors"
              >
                <option value="productor">Productor / Cañero</option>
                <option value="ingenio">Ingenio / Molino</option>
                <option value="distribuidor">Distribuidor</option>
                <option value="industria">Industria Alimenticia</option>
              </select>
            </div>

            <div className="flex gap-2">
              <input
                type="tel"
                placeholder="Ej: +54 9 381 555-1234"
                value={phone}
                required
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white rounded-xl px-3 py-2.5 text-[13px] text-[#1D1D1F] placeholder-[#86868B] focus:outline-none transition-colors"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#1D1D1F] hover:bg-black text-white font-semibold px-4 py-2.5 rounded-xl text-[13px] inline-flex items-center gap-1.5 transition-all shrink-0 active:scale-95 disabled:opacity-50"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                <span>{submitting ? "Enviando" : "Suscribirme"}</span>
              </button>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-1.5 text-[12px] text-[#B91C1C] bg-[#FEE2E2] rounded-xl px-3 py-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
