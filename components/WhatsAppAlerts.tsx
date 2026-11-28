"use client";

import React, { useState } from "react";
import { MessageCircle, BellRing, Check, Send } from "lucide-react";

interface WhatsAppAlertsProps {
  onShare: () => void;
}

export default function WhatsAppAlerts({ onShare }: WhatsAppAlertsProps) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("productor");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone) return;
    // Store in localStorage for lead tracking
    const leads = JSON.parse(localStorage.getItem("agroia_leads") || "[]");
    leads.push({ phone, name, role, date: new Date().toISOString() });
    localStorage.setItem("agroia_leads", JSON.stringify(leads));
    setSubmitted(true);
  };

  return (
    <div className="bg-gradient-to-br from-[#0F2A1D] via-[#111827] to-[#0A1A2F] rounded-2xl p-4 border border-emerald-500/30 shadow-lg text-xs">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
            <BellRing size={16} />
          </div>
          <h3 className="font-bold text-white text-xs">
            Alertas de Mercado por WhatsApp
          </h3>
        </div>
        <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
          Gratuito
        </span>
      </div>

      <p className="text-gray-300 text-[11px] mb-3 leading-relaxed">
        Recibí todos los lunes a las 8:00 AM el informe de cotización spot, la proyección de la red neuronal y el resumen USDA en tu teléfono:
      </p>

      {submitted ? (
        <div className="bg-emerald-950/80 border border-emerald-600/50 rounded-xl p-3 text-center space-y-1">
          <div className="flex items-center justify-center gap-1.5 text-emerald-400 font-bold">
            <Check size={16} />
            <span>¡Suscripción confirmada!</span>
          </div>
          <p className="text-[11px] text-gray-300">
            Te enviaremos la cotización de apertura semanal a tu número.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Tu nombre / Empresa"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-gray-900/90 border border-gray-700 rounded-lg px-2.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="bg-gray-900/90 border border-gray-700 rounded-lg px-2.5 py-2 text-xs text-gray-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="productor">Productor / Cañero</option>
              <option value="ingenio">Ingenio / Molino</option>
              <option value="distribuidor">Distribuidor / Mayorista</option>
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
              className="flex-1 bg-gray-900/90 border border-gray-700 rounded-lg px-2.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-3 py-2 rounded-lg text-xs flex items-center gap-1 transition-colors shrink-0 active:scale-95"
            >
              <Send size={13} />
              <span>Suscribirme</span>
            </button>
          </div>
        </form>
      )}

      {/* Compartir directo en WhatsApp */}
      <div className="mt-3 pt-2.5 border-t border-gray-800/80 flex items-center justify-between text-[11px]">
        <span className="text-gray-400">¿Querés enviar la cotización a un colega?</span>
        <button
          onClick={onShare}
          className="text-emerald-400 font-semibold hover:underline flex items-center gap-1"
        >
          <MessageCircle size={13} />
          <span>Compartir en WhatsApp</span>
        </button>
      </div>
    </div>
  );
}
