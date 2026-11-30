"use client";

import React, { useState, useEffect } from "react";
import { Download, X } from "lucide-react";
import { track } from "@vercel/analytics";

export default function PWAInstallBanner() {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // Hide banner if app is already running installed as PWA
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
          "Para agregar AgroIA a tu pantalla de inicio en iPhone:\n1. Tocá el botón Compartir de Safari (ícono con flecha arriba)\n2. Seleccioná 'Agregar al inicio'"
        );
      } else {
        alert(
          "Para instalar AgroIA en tu celular:\nTocá el menú del navegador (⋮) y seleccioná 'Instalar aplicación' o 'Agregar a pantalla principal'."
        );
      }
    }
  };

  if (!show) return null;

  return (
    <div className="bg-gradient-to-r from-blue-950/60 to-emerald-950/60 border border-emerald-500/30 rounded-xl p-3 mb-4 flex items-center justify-between text-xs text-gray-200 shadow-md">
      <div className="flex items-center gap-2.5">
        <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
          <Download size={16} />
        </div>
        <div>
          <p className="font-semibold text-white">Instalá el acceso directo</p>
          <p className="text-[11px] text-gray-400">
            Consultá el precio diario con un toque desde tu pantalla
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 ml-2 shrink-0">
        <button
          onClick={install}
          className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
        >
          Agregar
        </button>
        <button
          onClick={dismiss}
          aria-label="Cerrar aviso"
          className="text-gray-400 hover:text-gray-200 p-1"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
