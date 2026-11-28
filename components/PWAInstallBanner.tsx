"use client";

import React, { useState, useEffect } from "react";
import { Download, X } from "lucide-react";

export default function PWAInstallBanner() {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // Only show if not already dismissed in this session
    const dismissed = sessionStorage.getItem("pwa_banner_dismissed");
    if (!dismissed) {
      setShow(true);
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const dismiss = () => {
    setShow(false);
    sessionStorage.setItem("pwa_banner_dismissed", "true");
  };

  const install = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(() => {
        setDeferredPrompt(null);
        setShow(false);
      });
    } else {
      alert("Para agregar AgroIA a tu pantalla de inicio:\n1. Toca el botón Compartir de Safari (icono con flecha arriba)\n2. Selecciona 'Agregar al inicio'");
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
          <p className="text-[11px] text-gray-400">Consultá el precio diario con un toque desde tu pantalla</p>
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
          className="text-gray-400 hover:text-gray-200 p-1"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
