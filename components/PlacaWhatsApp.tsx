"use client";

import React, { useRef, useState, useCallback } from "react";
import { Download, Share2, Image as ImageIcon, Loader2 } from "lucide-react";
import { MarketDataPayload } from "@/data/market-data";

interface PlacaWhatsAppProps {
  data: MarketDataPayload;
  appUrl?: string;
}

function drawPlaca(
  canvas: HTMLCanvasElement,
  data: MarketDataPayload,
  appUrl: string
) {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // ── Background ──
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#0B0F19");
  bgGrad.addColorStop(0.45, "#0D1424");
  bgGrad.addColorStop(1, "#081210");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle grid pattern
  ctx.strokeStyle = "rgba(255,255,255,0.025)";
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // ── Accent glow circles ──
  const drawGlow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  drawGlow(W * 0.85, 120, 250, "rgba(0,168,255,0.08)");
  drawGlow(100, H * 0.75, 300, "rgba(16,185,129,0.06)");

  // ── Helper: rounded rect ──
  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  };

  const pad = 60;
  let curY = 50;

  // ═══════════════════════════════════════════
  // HEADER: Logo + Brand + Date
  // ═══════════════════════════════════════════
  // Logo circle
  const logoGrad = ctx.createLinearGradient(pad, curY, pad + 64, curY + 64);
  logoGrad.addColorStop(0, "#00A8FF");
  logoGrad.addColorStop(1, "#10B981");
  roundRect(pad, curY, 64, 64, 18);
  ctx.fillStyle = logoGrad;
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 36px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A", pad + 32, curY + 44);

  // Brand name
  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 38px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("AGRO-IA", pad + 80, curY + 30);

  // Tagline
  ctx.fillStyle = "#10B981";
  ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("INTELIGENCIA DE MERCADO AZUCARERO", pad + 80, curY + 54);

  // Date on the right
  const hoy = new Date();
  const fechaStr = hoy.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  ctx.textAlign = "right";
  ctx.fillStyle = "#9CA3AF";
  ctx.font = "500 22px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(fechaStr.charAt(0).toUpperCase() + fechaStr.slice(1), W - pad, curY + 40);

  curY += 100;

  // Separator line
  const lineGrad = ctx.createLinearGradient(pad, curY, W - pad, curY);
  lineGrad.addColorStop(0, "rgba(0,168,255,0.4)");
  lineGrad.addColorStop(0.5, "rgba(16,185,129,0.4)");
  lineGrad.addColorStop(1, "rgba(0,168,255,0.1)");
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pad, curY); ctx.lineTo(W - pad, curY); ctx.stroke();

  curY += 40;

  // ═══════════════════════════════════════════
  // SECTION 1: COTIZACIÓN SPOT (the big number)
  // ═══════════════════════════════════════════
  roundRect(pad, curY, W - pad * 2, 300, 24);
  ctx.fillStyle = "rgba(17,24,39,0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(31,41,55,0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Live dot + label
  ctx.fillStyle = "#10B981";
  ctx.beginPath(); ctx.arc(pad + 30, curY + 36, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#9CA3AF";
  ctx.textAlign = "left";
  ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("COTIZACIÓN SPOT · MERCADO INTERNO", pad + 48, curY + 42);

  // Variety + unit
  ctx.fillStyle = "#6B7280";
  ctx.font = "500 18px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(data.spotPrice.variety + " · " + data.spotPrice.unit, pad + 48, curY + 70);

  // BIG PRICE
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.font = "bold 52px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("$", pad + 30, curY + 155);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 108px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(data.spotPrice.value.toLocaleString("es-AR"), pad + 80, curY + 165);

  // Change badge
  const isUp = data.spotPrice.changePercent >= 0;
  const badgeX = pad + 30;
  const badgeY = curY + 200;
  roundRect(badgeX, badgeY, 220, 46, 12);
  ctx.fillStyle = isUp ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)";
  ctx.fill();
  ctx.strokeStyle = isUp ? "rgba(16,185,129,0.4)" : "rgba(239,68,68,0.4)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = isUp ? "#34D399" : "#F87171";
  ctx.font = "bold 24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  const arrow = isUp ? "▲" : "▼";
  ctx.fillText(
    `${arrow} ${isUp ? "+" : ""}${data.spotPrice.changePercent}% ($${Math.abs(data.spotPrice.changeAmount)})`,
    badgeX + 110,
    badgeY + 32
  );

  // Source
  ctx.textAlign = "right";
  ctx.fillStyle = "#4B5563";
  ctx.font = "italic 16px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Ref: " + data.spotPrice.source, W - pad - 20, curY + 275);

  curY += 330;

  // ═══════════════════════════════════════════
  // SECTION 2: PRONÓSTICO AGROIA (AI Engine)
  // ═══════════════════════════════════════════
  roundRect(pad, curY, W - pad * 2, 220, 24);
  const forecastGrad = ctx.createLinearGradient(pad, curY, W - pad, curY + 220);
  forecastGrad.addColorStop(0, "rgba(0,30,60,0.85)");
  forecastGrad.addColorStop(1, "rgba(5,40,30,0.85)");
  ctx.fillStyle = forecastGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,168,255,0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // AI icon badge
  ctx.fillStyle = "rgba(0,168,255,0.2)";
  roundRect(pad + 20, curY + 20, 36, 36, 10);
  ctx.fill();
  ctx.fillStyle = "#00A8FF";
  ctx.font = "22px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✦", pad + 38, curY + 46);

  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 22px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("PRONÓSTICO AGROIA · PRÓXIMA SEMANA", pad + 68, curY + 46);

  // Forecast price
  ctx.fillStyle = "#38BDF8";
  ctx.font = "900 64px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    "$ " + data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR"),
    pad + 30,
    curY + 125
  );

  // Range
  ctx.fillStyle = "#6B7280";
  ctx.font = "500 20px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    `Rango estimado: $${data.agroiaForecast.priceRange.min.toLocaleString("es-AR")} — $${data.agroiaForecast.priceRange.max.toLocaleString("es-AR")}`,
    pad + 30,
    curY + 155
  );

  // Sentiment
  const sentMap: Record<string, { label: string; color: string }> = {
    alcista: { label: "TENDENCIA ALCISTA ▲", color: "#34D399" },
    bajista: { label: "TENDENCIA BAJISTA ▼", color: "#FBBF24" },
    lateral: { label: "TENDENCIA LATERAL ◆", color: "#9CA3AF" },
  };
  const sent = sentMap[data.agroiaForecast.sentiment] || sentMap.lateral;
  ctx.textAlign = "right";
  ctx.fillStyle = sent.color;
  ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(sent.label, W - pad - 30, curY + 46);

  // Summary
  ctx.textAlign = "left";
  ctx.fillStyle = "#9CA3AF";
  ctx.font = "400 17px -apple-system, BlinkMacSystemFont, sans-serif";
  const summaryLines = wrapText(ctx, data.agroiaForecast.sentimentSummary, W - pad * 2 - 60);
  summaryLines.forEach((line, i) => {
    ctx.fillText(line, pad + 30, curY + 185 + i * 22);
  });

  curY += 250;

  // ═══════════════════════════════════════════
  // SECTION 3: MESA INTERNACIONAL (Contracts)
  // ═══════════════════════════════════════════
  ctx.fillStyle = "#6B7280";
  ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("MERCADOS INTERNACIONALES", pad, curY + 20);
  curY += 38;

  const colW = (W - pad * 2 - 30) / 3;
  data.internationalContracts.forEach((contract, i) => {
    const cx = pad + i * (colW + 15);
    roundRect(cx, curY, colW, 140, 16);
    ctx.fillStyle = "rgba(17,24,39,0.8)";
    ctx.fill();
    ctx.strokeStyle = "rgba(31,41,55,0.7)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Code
    ctx.textAlign = "left";
    ctx.fillStyle = "#6B7280";
    ctx.font = "bold 15px monospace";
    ctx.fillText(contract.code, cx + 16, curY + 28);

    // Change
    const cUp = contract.change.startsWith("+");
    ctx.textAlign = "right";
    ctx.fillStyle = cUp ? "#34D399" : "#F87171";
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(contract.change, cx + colW - 16, curY + 28);

    // Name (truncated)
    ctx.textAlign = "left";
    ctx.fillStyle = "#D1D5DB";
    ctx.font = "600 16px -apple-system, BlinkMacSystemFont, sans-serif";
    const shortName = contract.name.length > 22 ? contract.name.slice(0, 22) + "…" : contract.name;
    ctx.fillText(shortName, cx + 16, curY + 58);

    // Price
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 28px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(contract.price, cx + 16, curY + 100);

    // Unit
    ctx.fillStyle = "#4B5563";
    ctx.font = "400 14px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(contract.unit, cx + 16, curY + 122);
  });

  curY += 170;

  // ═══════════════════════════════════════════
  // SECTION 4: MACRO INDICATORS (compact)
  // ═══════════════════════════════════════════
  ctx.fillStyle = "#6B7280";
  ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("FUNDAMENTOS GLOBALES (USDA)", pad, curY + 20);
  curY += 38;

  const macroColW = (W - pad * 2 - 15) / 2;
  data.macroIndicators.slice(0, 4).forEach((ind, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const mx = pad + col * (macroColW + 15);
    const my = curY + row * 90;

    roundRect(mx, my, macroColW, 80, 14);
    ctx.fillStyle = "rgba(17,24,39,0.7)";
    ctx.fill();

    // Flag + Country
    ctx.textAlign = "left";
    ctx.font = "28px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(ind.flag, mx + 14, my + 36);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(ind.country, mx + 52, my + 32);

    // Production
    ctx.fillStyle = "#D1D5DB";
    ctx.font = "700 18px monospace";
    ctx.fillText(ind.productionEstimate, mx + 52, my + 60);

    // Change YoY
    ctx.fillStyle = ind.changeYoY.startsWith("+") ? "#34D399" : "#FBBF24";
    ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("(" + ind.changeYoY + " YoY)", mx + 220, my + 60);

    // Impact badge
    const impactColors: Record<string, string> = {
      alcista: "#34D399",
      bajista: "#F87171",
      neutral: "#6B7280",
    };
    ctx.textAlign = "right";
    ctx.fillStyle = impactColors[ind.marketImpact] || "#6B7280";
    ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, sans-serif";
    const impactLabel = ind.marketImpact === "alcista" ? "▲ ALCISTA" : ind.marketImpact === "bajista" ? "▼ BAJISTA" : "◆ NEUTRAL";
    ctx.fillText(impactLabel, mx + macroColW - 16, my + 32);
    ctx.textAlign = "left";
  });

  curY += 200;

  // ═══════════════════════════════════════════
  // FOOTER: CTA + URL
  // ═══════════════════════════════════════════
  // Separator
  ctx.strokeStyle = "rgba(107,114,128,0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pad, curY); ctx.lineTo(W - pad, curY); ctx.stroke();
  curY += 30;

  // CTA bar
  roundRect(pad, curY, W - pad * 2, 60, 16);
  const ctaGrad = ctx.createLinearGradient(pad, curY, W - pad, curY);
  ctaGrad.addColorStop(0, "rgba(16,185,129,0.15)");
  ctaGrad.addColorStop(1, "rgba(0,168,255,0.15)");
  ctx.fillStyle = ctaGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.3)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#D1D5DB";
  ctx.font = "500 20px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Recibí la cotización todos los días →  " + appUrl, W / 2, curY + 38);

  curY += 85;

  // Legal disclaimer
  ctx.fillStyle = "#4B5563";
  ctx.font = "400 15px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "AgroIA © " + new Date().getFullYear() + " · Precios informativos calculados bajo modelo de Referencia Dinámica y Redes Neuronales.",
    W / 2,
    curY
  );
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? currentLine + " " + word : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines.slice(0, 3); // Max 3 lines
}

export default function PlacaWhatsApp({ data, appUrl = "precio.agroia.com" }: PlacaWhatsAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const generatePlaca = useCallback(() => {
    if (!canvasRef.current) return;
    setIsGenerating(true);

    requestAnimationFrame(() => {
      drawPlaca(canvasRef.current!, data, appUrl);
      const url = canvasRef.current!.toDataURL("image/png", 1.0);
      setPreviewUrl(url);
      setIsGenerating(false);
    });
  }, [data, appUrl]);

  const downloadPlaca = () => {
    if (!previewUrl) return;
    const link = document.createElement("a");
    const fecha = new Date().toISOString().slice(0, 10);
    link.download = `AgroIA_Cotizacion_${fecha}.png`;
    link.href = previewUrl;
    link.click();
  };

  const shareWhatsApp = () => {
    const text =
      `📊 *AGRO-IA | Cotización del Azúcar*\n` +
      `🗓 ${new Date().toLocaleDateString("es-AR")}\n\n` +
      `📍 *Spot:* $${data.spotPrice.value.toLocaleString("es-AR")} / bolsa 50kg (${data.spotPrice.changePercent >= 0 ? "+" : ""}${data.spotPrice.changePercent}%)\n` +
      `🤖 *Pronóstico AgroIA:* $${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")}\n\n` +
      `🌐 Contrato #11 NY: ${data.internationalContracts[0]?.price} ${data.internationalContracts[0]?.unit}\n` +
      `🌐 Contrato #5 Londres: ${data.internationalContracts[1]?.price} ${data.internationalContracts[1]?.unit}\n\n` +
      `📲 Consultá el informe completo en: ${appUrl}`;

    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank");
  };

  return (
    <div className="bg-[#111827] rounded-2xl p-4 border border-gray-800 shadow-md space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <ImageIcon size={15} className="text-emerald-400" />
          <h3 className="text-xs font-bold text-gray-200">
            Placa de Cotización Diaria
          </h3>
        </div>
        <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
          Para WhatsApp
        </span>
      </div>

      <p className="text-[11px] text-gray-400 leading-relaxed">
        Generá la imagen profesional del día con toda la cotización y compartila directamente en tus grupos de WhatsApp, estados o redes:
      </p>

      {/* Hidden canvas for rendering */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={generatePlaca}
          disabled={isGenerating}
          className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs py-3 rounded-xl transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {isGenerating ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <ImageIcon size={16} />
          )}
          <span>{isGenerating ? "Generando..." : "Generar Placa del Día"}</span>
        </button>
      </div>

      {/* Preview & download/share */}
      {previewUrl && (
        <div className="space-y-2.5 pt-1">
          {/* Preview thumbnail */}
          <div className="rounded-xl overflow-hidden border border-gray-700 shadow-lg">
            <img
              src={previewUrl}
              alt="Placa de cotización AgroIA"
              className="w-full h-auto"
            />
          </div>

          {/* Download & Share buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={downloadPlaca}
              className="flex items-center justify-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white font-semibold text-xs py-2.5 rounded-xl transition-colors active:scale-[0.98] border border-gray-700"
            >
              <Download size={14} />
              <span>Descargar Imagen</span>
            </button>

            <button
              onClick={shareWhatsApp}
              className="flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#20BD5A] text-white font-semibold text-xs py-2.5 rounded-xl transition-colors active:scale-[0.98]"
            >
              <Share2 size={14} />
              <span>Enviar por WhatsApp</span>
            </button>
          </div>

          <p className="text-[10px] text-gray-500 text-center">
            Descargá la imagen y adjuntala al chat o estado de WhatsApp para compartirla con la cotización completa.
          </p>
        </div>
      )}
    </div>
  );
}
