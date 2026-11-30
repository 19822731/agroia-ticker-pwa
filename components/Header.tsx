"use client";

import React, { useState, useEffect } from "react";
import { Download, Share2, RefreshCw } from "lucide-react";
import { track } from "@vercel/analytics";

interface HeaderProps {
  onShare: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  updatedLabel: string;
}

export default function Header({
  onShare,
  onRefresh,
  isRefreshing,
  updatedLabel,
}: HeaderProps) {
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
          "Para instalar Agro-IA en tu iPhone:\n1. Tocá el botón 'Compartir' de Safari\n2. Seleccioná 'Agregar al inicio'"
        );
      } else {
        alert(
          "Para instalar Agro-IA en tu celular:\nAbrí el menú del navegador (⋮) y tocá 'Instalar aplicación'."
        );
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 glass-bar border-b border-black/[0.06] px-5 py-3">
      <div className="flex items-center justify-between gap-3">
        <a
          href="https://www.agro-ia.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 group"
          title="Ir a www.agro-ia.com"
        >
          <img
            src="/icons/agroia-wordmark.png"
            alt="Agro-IA"
            className="h-6 w-auto object-contain"
          />
          <span className="h-4 w-[1px] bg-black/10" />
          <span className="text-[11px] font-medium text-[#6E6E73] tracking-tight">
            Mercado Azucarero
          </span>
        </a>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            title={`Actualizado: ${updatedLabel}`}
            aria-label="Actualizar cotización"
            className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors active:scale-95"
          >
            <RefreshCw
              size={15}
              className={isRefreshing ? "animate-spin text-[#0071E3]" : ""}
            />
          </button>

          <button
            onClick={onShare}
            title="Compartir cotización"
            aria-label="Compartir cotización"
            className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors active:scale-95"
          >
            <Share2 size={15} />
          </button>

          {!isStandalone && (
            <button
              onClick={handleInstall}
              className="flex items-center gap-1 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-[#1D1D1F] hover:bg-black text-white transition-all active:scale-95"
            >
              <Download size={12} />
              <span>App</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
