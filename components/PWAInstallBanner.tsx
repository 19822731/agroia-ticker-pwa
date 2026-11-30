"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { track } from "@vercel/analytics";

export default function PWAInstallBanner() {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (isStandalone) return;

    const dismissed = sessionStorage.getItem("pwa_banner_dismissed");
    if (!dismissed) {
      setShow(true);
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!sessionStorage.getItem("pwa_banner_dismissed")) {
        setShow(true);
      }
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const dismiss = () => {
    setShow(false);
    sessionStorage.setItem("pwa_banner_dismissed", "true");
  };

  const install = async () => {
    track("pwa_install_clicked");
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        track("pwa_installed");
      }
      setDeferredPrompt(null);
      setShow(false);
    } else {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      if (isIOS) {
        alert(
          "Para agregar Agro-IA a tu pantalla de inicio en iPhone:\n1. Tocá el botón Compartir de Safari (ícono con flecha arriba)\n2. Seleccioná 'Agregar al inicio'"
        );
      } else {
        alert(
          "Para instalar Agro-IA en tu celular:\nTocá el menú del navegador (⋮) y seleccioná 'Instalar aplicación'."
        );
      }
    }
  };

  if (!show) return null;

  return (
    <div className="mx-5 mt-3 apple-surface rounded-[18px] px-3.5 py-2.5 flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="/icons/icon-192.png"
          alt="Agro-IA"
          className="w-9 h-9 rounded-[10px] shadow-sm border border-black/[0.06] shrink-0"
        />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-[#1D1D1F] leading-tight truncate">
            Agregá Agro-IA a tu inicio
          </p>
          <p className="text-[11px] text-[#6E6E73] leading-tight truncate mt-0.5">
            Consultá el precio del azúcar en un toque
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={install}
          className="bg-[#0071E3] hover:bg-[#0062C8] text-white font-semibold px-3 py-1.5 rounded-full text-[11px] transition-colors active:scale-95"
        >
          Obtener
        </button>
        <button
          onClick={dismiss}
          aria-label="Cerrar aviso"
          className="text-[#86868B] hover:text-[#1D1D1F] p-1.5"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
