"use client";

import React, { useState, useEffect } from "react";
import { Download, Share2, Sparkles } from "lucide-react";
import { track } from "@vercel/analytics";

interface HeaderProps {
  onShare: () => void;
}

export default function Header({ onShare }: HeaderProps) {
  const [isStandalone, setIsStandalone] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    track("header_install_clicked");
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        track("pwa_installed");
      }
      setDeferredPrompt(null);
    } else {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      if (isIOS) {
        alert(
          "Para instalar en tu iPhone: tocá el botón 'Compartir' en Safari y luego seleccioná 'Agregar al inicio'."
        );
      } else {
        alert(
          "Para instalar AgroIA: abrí el menú del navegador (⋮) y tocá 'Instalar aplicación' o 'Agregar a pantalla principal'."
        );
      }
    }
  };

  return (
    <header className="flex items-center justify-between py-3 mb-2 border-b border-gray-800">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#00A8FF] to-[#10B981] flex items-center justify-center shadow-lg shadow-[#10B981]/20">
          <span className="text-white font-black text-lg tracking-wider">A</span>
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="font-extrabold text-lg tracking-tight text-white">AGRO-IA</h1>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-0.5">
              <Sparkles size={10} />
              REFERENCIA
            </span>
          </div>
          <p className="text-[11px] text-gray-400 font-medium">
            Mercado Azucarero & Fundamentos Macro
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onShare}
          title="Compartir cotización"
          className="p-2 rounded-lg bg-gray-800/80 hover:bg-gray-700 text-gray-300 transition-colors active:scale-95"
        >
          <Share2 size={17} />
        </button>

        {!isStandalone && (
          <button
            onClick={handleInstall}
            className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow hover:opacity-95 active:scale-95 transition-all"
          >
            <Download size={14} />
            <span>App</span>
          </button>
        )}
      </div>
    </header>
  );
}
