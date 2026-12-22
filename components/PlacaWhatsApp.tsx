"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
import { Download, Share2, Image as ImageIcon, Loader2 } from "lucide-react";
import { MarketDataPayload } from "@/data/market-data";
import { track } from "@vercel/analytics";

interface PlacaWhatsAppProps {
  data: MarketDataPayload;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCupertinoPlaca(
  canvas: HTMLCanvasElement,
  data: MarketDataPayload,
  appUrl: string,
  logoImg: HTMLImageElement | null
) {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const FONT = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';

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

  // ── Canvas Background (Apple Marfil #F5F5F7) ──
  ctx.fillStyle = "#F5F5F7";
  ctx.fillRect(0, 0, W, H);

  const pad = 64;
  let curY = 58;

  // ═══════════════════════════════════════════
  // HEADER: Official Agro-IA Logo + Real Date
  // ═══════════════════════════════════════════
  if (logoImg && logoImg.naturalWidth > 0) {
    const logoH = 54;
    const logoW = (logoImg.naturalWidth / logoImg.naturalHeight) * logoH;
    ctx.drawImage(logoImg, pad, curY, logoW, logoH);
  } else {
    ctx.textAlign = "left";
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = "#1D1D1F";
    ctx.fillText("Agro-IA", pad, curY + 44);
  }

  const dataDate = new Date(data.lastUpdated);
  const fechaStr = Number.isNaN(dataDate.getTime())
    ? ""
    : dataDate.toLocaleDateString("es-AR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "America/Argentina/Buenos_Aires",
      });

  ctx.textAlign = "right";
  ctx.fillStyle = "#6E6E73";
  ctx.font = `600 22px ${FONT}`;
  if (fechaStr) {
    ctx.fillText(fechaStr.charAt(0).toUpperCase() + fechaStr.slice(1), W - pad, curY + 26);
  }
  ctx.fillStyle = "#86868B";
  ctx.font = `500 18px ${FONT}`;
  ctx.fillText("REFERENCIA MERCADO AZUCARERO", W - pad, curY + 52);

  curY += 86;

  // Hairline divider
  ctx.strokeStyle = "rgba(0, 0, 0, 0.08)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, curY);
  ctx.lineTo(W - pad, curY);
  ctx.stroke();

  curY += 44;

  // ═══════════════════════════════════════════
  // SECTION 1: HERO SPOT PRICE (DIRECT ON CANVAS)
  // ═══════════════════════════════════════════
  ctx.textAlign = "left";
  ctx.fillStyle = "#6E6E73";
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText(
    `${data.spotPrice.variety.toUpperCase()} · ${data.spotPrice.unit.toUpperCase()}`,
    pad,
    curY
  );

  curY += 24;

  // Giant Cupertino typography
  ctx.fillStyle = "#86868B";
  ctx.font = `600 62px ${FONT}`;
  ctx.fillText("$", pad, curY + 94);

  ctx.fillStyle = "#1D1D1F";
  ctx.font = `800 116px ${FONT}`;
  ctx.fillText(data.spotPrice.value.toLocaleString("es-AR"), pad + 44, curY + 106);

  // Variation Pill on the right
  const isUp = data.spotPrice.changePercent >= 0;
  const pillW = 248;
  const pillH = 54;
  const pillX = W - pad - pillW;
  const pillY = curY + 38;
  roundRect(pillX, pillY, pillW, pillH, 27);
  ctx.fillStyle = isUp ? "#E6F4EA" : "#FEE2E2";
  ctx.fill();

  ctx.fillStyle = isUp ? "#137333" : "#B91C1C";
  ctx.font = `700 26px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(
    `${isUp ? "+" : ""}${data.spotPrice.changePercent.toFixed(2).replace(".", ",")}% (${isUp ? "+" : "-"}$${Math.abs(
      data.spotPrice.changeAmount
    ).toLocaleString("es-AR")})`,
    pillX + pillW / 2,
    pillY + 36
  );

  // Commercial terms & source
  ctx.textAlign = "left";
  ctx.fillStyle = "#3A3A3C";
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText(data.spotPrice.commercialTerms || "", pad, curY + 150);

  ctx.fillStyle = "#86868B";
  ctx.font = `500 18px ${FONT}`;
  ctx.fillText(`Referencia: ${data.spotPrice.source}`, pad, curY + 180);

  curY += 216;

  // ═══════════════════════════════════════════
  // SECTION 2: WHITE CARD — INDICADOR AGRO-IA (O PROYECCIÓN)
  // ═══════════════════════════════════════════
  const cardW = W - pad * 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.05)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  roundRect(pad, curY, cardW, 198, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(0,0,0,0.05)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const sig = data.agroiaSignal;
  const activePos =
    sig?.override_mode && sig.override_mode !== "AUTO"
      ? sig.override_mode
      : sig?.posicion;

  if (sig && activePos) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#1D1D1F";
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText("Indicador de Presión Agro-IA (USD) · Modelos A+B", pad + 34, curY + 46);

    const posMap: Record<string, { label: string; bg: string; fg: string }> = {
      ALCISTA: { label: "Presión Alcista", bg: "#E6F4EA", fg: "#137333" },
      BAJISTA: { label: "Presión Bajista", bg: "#FEE2E2", fg: "#B91C1C" },
      NEUTRA: { label: "Posición Neutra", bg: "#FEF3C7", fg: "#B45309" },
    };
    const pStyle = posMap[activePos] || posMap.NEUTRA;
    roundRect(W - pad - 224, curY + 20, 194, 38, 19);
    ctx.fillStyle = pStyle.bg;
    ctx.fill();
    ctx.fillStyle = pStyle.fg;
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(pStyle.label, W - pad - 127, curY + 45);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1D1D1F";
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(`Mod. A (1-2s): ${sig.prob_modelo_a_corto.toFixed(1)}%`, pad + 34, curY + 110);

    ctx.fillStyle = "#0071E3";
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(`Mod. B (4s): ${sig.prob_modelo_b_4s.toFixed(1)}%`, pad + 510, curY + 110);

    ctx.fillStyle = "#6E6E73";
    ctx.font = `500 19px ${FONT}`;
    const cactuUsdLine = data.cactuWeekly
      ? `CACTU USD ${data.cactuWeekly.usd_50kg_sin_iva.toFixed(2)} / bolsa s/IVA · T/C $${Math.round(
          data.cactuWeekly.tc_aplicado
        ).toLocaleString("es-AR")} · Var. USD ${data.cactuWeekly.var_semanal_usd_pct >= 0 ? "+" : ""}${data.cactuWeekly.var_semanal_usd_pct.toFixed(2)}%`
      : data.agroiaForecast.sentimentSummary;
    ctx.fillText(sig.manual_override_note || cactuUsdLine, pad + 34, curY + 158);
  } else {
    ctx.textAlign = "left";
    ctx.fillStyle = "#1D1D1F";
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(
      `Proyección Agro-IA · ${data.agroiaForecast.horizon || "7 días"}`,
      pad + 34,
      curY + 46
    );

    const sentMap: Record<string, { label: string; bg: string; fg: string }> = {
      alcista: { label: "Sesgo Alcista", bg: "#E6F4EA", fg: "#137333" },
      bajista: { label: "Sesgo Bajista", bg: "#FEF3C7", fg: "#B45309" },
      lateral: { label: "Sesgo Lateral", bg: "#EFEFF4", fg: "#515154" },
    };
    const sent = sentMap[data.agroiaForecast.sentiment] || sentMap.lateral;
    roundRect(W - pad - 204, curY + 20, 174, 38, 19);
    ctx.fillStyle = sent.bg;
    ctx.fill();
    ctx.fillStyle = sent.fg;
    ctx.font = `700 18px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(sent.label, W - pad - 117, curY + 45);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1D1D1F";
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText(
      "$" + data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR"),
      pad + 34,
      curY + 114
    );

    ctx.fillStyle = "#6E6E73";
    ctx.font = `600 23px ${FONT}`;
    ctx.fillText(
      `Banda: $${data.agroiaForecast.priceRange.min.toLocaleString("es-AR")} – $${data.agroiaForecast.priceRange.max.toLocaleString("es-AR")}`,
      pad + 290,
      curY + 108
    );

    ctx.fillStyle = "#6E6E73";
    ctx.font = `400 19px ${FONT}`;
    const summaryLines = wrapText(ctx, data.agroiaForecast.sentimentSummary, cardW - 68);
    summaryLines.slice(0, 2).forEach((line, i) => {
      ctx.fillText(line, pad + 34, curY + 150 + i * 24);
    });
  }

  curY += 222;

  // ═══════════════════════════════════════════
  // SECTION 3: DARK CARD — FOB TUCUMÁN VS FOB PUERTO (O WALLET PRD)
  // ═══════════════════════════════════════════
  const walletGrad = ctx.createLinearGradient(pad, curY, W - pad, curY + 136);
  walletGrad.addColorStop(0, "#1D1D1F");
  walletGrad.addColorStop(1, "#2C2C2E");
  roundRect(pad, curY, cardW, 136, 28);
  ctx.fillStyle = walletGrad;
  ctx.fill();

  const fob = data.fobComparison;
  if (fob) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#A1A1A6";
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText("FOB TUCUMÁN VS. FOB PUERTO (ARS / 50 KG)", pad + 34, curY + 40);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(
      `Londres #5: $${Math.round(fob.londres_5_blanco.ars_50kg).toLocaleString("es-AR")}`,
      pad + 34,
      curY + 86
    );

    ctx.textAlign = "right";
    ctx.fillStyle = "#34D399";
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(
      `NY #11: $${Math.round(fob.ny_11_crudo.ars_50kg).toLocaleString("es-AR")}`,
      W - pad - 34,
      curY + 84
    );

    ctx.textAlign = "left";
    ctx.fillStyle = "#D1D1D6";
    ctx.font = `500 17px ${FONT}`;
    ctx.fillText(
      `Sin descontar flete ni costos hasta puerto · T/C $${Math.round(fob.tc_referencia).toLocaleString("es-AR")}`,
      pad + 34,
      curY + 116
    );
  } else {
    ctx.textAlign = "left";
    ctx.fillStyle = "#A1A1A6";
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText("PRECIO DIRECTO SUGERIDO · PRD AGRO-IA", pad + 34, curY + 42);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText(
      "$" + data.directTradingBenefit.suggestedDirectPrice.toLocaleString("es-AR"),
      pad + 34,
      curY + 102
    );

    ctx.textAlign = "right";
    roundRect(W - pad - 280, curY + 28, 246, 38, 19);
    ctx.fillStyle = "rgba(52, 211, 153, 0.16)";
    ctx.fill();
    ctx.fillStyle = "#34D399";
    ctx.font = `700 19px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(
      `-$${data.directTradingBenefit.estimatedSavingsPerTruckload.toLocaleString("es-AR")} / equipo`,
      W - pad - 157,
      curY + 53
    );

    ctx.textAlign = "right";
    ctx.fillStyle = "#D1D1D6";
    ctx.font = `500 20px ${FONT}`;
    ctx.fillText(
      `Ahorro $${data.directTradingBenefit.estimatedSavingsPerBag.toLocaleString("es-AR")} / bolsa sin intermediación`,
      W - pad - 34,
      curY + 100
    );
  }

  curY += 162;

  // ═══════════════════════════════════════════
  // SECTION 4: GROUPED IOS LIST — MERCADOS & USDA
  // ═══════════════════════════════════════════
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.04)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 3;
  roundRect(pad, curY, cardW, 344, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(0,0,0,0.05)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Top half: 3 International Contracts
  ctx.textAlign = "left";
  ctx.fillStyle = "#86868B";
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText("MERCADOS EXTERNOS & DÓLAR", pad + 32, curY + 38);

  const colW = (cardW - 64) / 3;
  data.internationalContracts.slice(0, 3).forEach((c, i) => {
    const cx = pad + 32 + i * colW;
    ctx.textAlign = "left";
    ctx.fillStyle = "#6E6E73";
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText(c.name, cx, curY + 74);

    ctx.fillStyle = "#1D1D1F";
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(c.price, cx, curY + 114);

    const cUp = c.change.startsWith("+");
    const cDown = c.change.startsWith("-");
    ctx.fillStyle = cUp ? "#137333" : cDown ? "#B91C1C" : "#6E6E73";
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText(`${c.change}  ·  ${c.unit}`, cx, curY + 142);
  });

  // Divider inside card
  ctx.strokeStyle = "rgba(0,0,0,0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad + 32, curY + 168);
  ctx.lineTo(W - pad - 32, curY + 168);
  ctx.stroke();

  // Bottom half: 4 USDA Fundamentals
  ctx.textAlign = "left";
  ctx.fillStyle = "#86868B";
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText("FUNDAMENTOS GLOBALES · USDA", pad + 32, curY + 202);

  const uColW = (cardW - 64) / 2;
  data.macroIndicators.slice(0, 4).forEach((ind, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const ux = pad + 32 + col * uColW;
    const uy = curY + 244 + row * 56;

    ctx.textAlign = "left";
    ctx.font = `24px ${FONT}`;
    ctx.fillText(ind.flag, ux, uy);

    ctx.fillStyle = "#1D1D1F";
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(`${ind.country}  ${ind.productionEstimate}`, ux + 36, uy);

    ctx.fillStyle = ind.marketImpact === "alcista" ? "#137333" : ind.marketImpact === "bajista" ? "#B91C1C" : "#6E6E73";
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText(
      `(${ind.changeYoY}) · ${ind.marketImpact.toUpperCase()}`,
      ux + 36,
      uy + 23
    );
  });

  curY += 374;

  // ═══════════════════════════════════════════
  // FOOTER: REAL URL + WWW.AGRO-IA.COM
  // ═══════════════════════════════════════════
  roundRect(pad, curY, cardW, 64, 20);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.06)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#1D1D1F";
  ctx.font = `600 21px ${FONT}`;
  ctx.fillText(`Cotización en vivo:  ${appUrl}   ·   www.agro-ia.com`, W / 2, curY + 40);

  curY += 94;
  ctx.fillStyle = "#86868B";
  ctx.font = `500 16px ${FONT}`;
  ctx.fillText(
    `Agro-IA © ${new Date().getFullYear()} · Valores informativos de referencia y proyección del mercado azucarero.`,
    W / 2,
    curY
  );
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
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
  return lines.slice(0, 3);
}

export default function PlacaWhatsApp({ data }: PlacaWhatsAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [appUrl, setAppUrl] = useState("agroia-ticker-pwa.vercel.app");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.host) {
      setAppUrl(window.location.host);
    }
  }, []);

  const generatePlaca = useCallback(async () => {
    if (!canvasRef.current) return;
    setIsGenerating(true);

    const logoImg = await loadImage("/icons/agroia-wordmark.png");
    requestAnimationFrame(() => {
      if (!canvasRef.current) return;
      drawCupertinoPlaca(canvasRef.current, data, appUrl, logoImg);
      const url = canvasRef.current.toDataURL("image/png", 1.0);
      setPreviewUrl(url);
      setIsGenerating(false);
      track("placa_generated");
    });
  }, [data, appUrl]);

  const downloadPlaca = () => {
    if (!previewUrl) return;
    track("placa_downloaded");
    const link = document.createElement("a");
    const fecha = new Date(data.lastUpdated).toISOString().slice(0, 10);
    link.download = `Agro-IA_Cotizacion_${fecha}.png`;
    link.href = previewUrl;
    link.click();
  };

  const shareImageDirect = async () => {
    if (!canvasRef.current) return;
    track("placa_shared");

    const sig = data.agroiaSignal;
    const activePos =
      sig?.override_mode && sig.override_mode !== "AUTO" ? sig.override_mode : sig?.posicion;
    const caption =
      `📊 *Agro-IA | Cotización del Azúcar*\n` +
      `📍 *CACTU (50 kg IVA incl.):* $${data.spotPrice.value.toLocaleString("es-AR")}` +
      (data.cactuWeekly ? ` · USD ${data.cactuWeekly.usd_50kg_sin_iva.toFixed(2)} s/IVA\n` : `\n`) +
      (sig && activePos
        ? `📈 *Presión Agro-IA (USD):* ${activePos} (Mod. A ${sig.prob_modelo_a_corto.toFixed(1)}% · Mod. B ${sig.prob_modelo_b_4s.toFixed(1)}%)\n`
        : `📈 *Proyección 7d:* $${data.agroiaForecast.nextWeekPrice.toLocaleString("es-AR")}\n`) +
      `📲 Ver en vivo: https://${appUrl}`;

    try {
      const blob: Blob | null = await new Promise((resolve) =>
        canvasRef.current!.toBlob((b) => resolve(b), "image/png", 1.0)
      );
      if (blob) {
        const fecha = new Date(data.lastUpdated).toISOString().slice(0, 10);
        const file = new File([blob], `Agro-IA_Cotizacion_${fecha}.png`, {
          type: "image/png",
        });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Agro-IA · Cotización del Azúcar",
            text: caption,
          });
          return;
        }
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
    }

    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(caption)}`;
    window.open(waUrl, "_blank");
  };

  return (
    <section id="placa-whatsapp-section" className="px-5">
      <div className="apple-surface rounded-[22px] p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold text-[#1D1D1F]">
              Placa de Cotización Diaria
            </h3>
            <p className="text-[11px] text-[#6E6E73] mt-0.5">
              Imagen oficial lista para grupos y estados de WhatsApp
            </p>
          </div>
          <span className="text-[10px] font-semibold text-[#0071E3] bg-[#0071E3]/10 px-2.5 py-1 rounded-full shrink-0">
            PNG HD
          </span>
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <button
          onClick={generatePlaca}
          disabled={isGenerating}
          className="w-full flex items-center justify-center gap-2 bg-[#0071E3] hover:bg-[#0062C8] text-white font-semibold text-[13px] py-3 rounded-xl transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {isGenerating ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <ImageIcon size={16} />
          )}
          <span>
            {isGenerating
              ? "Generando placa..."
              : previewUrl
              ? "Actualizar Placa del Día"
              : "Generar Placa del Día"}
          </span>
        </button>

        {previewUrl && (
          <div className="space-y-2.5 pt-1">
            <div className="rounded-2xl overflow-hidden border border-black/[0.08] shadow-sm">
              <img
                src={previewUrl}
                alt="Placa de cotización Agro-IA"
                className="w-full h-auto"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={downloadPlaca}
                className="flex items-center justify-center gap-1.5 bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] font-semibold text-[12px] py-2.5 rounded-xl transition-colors active:scale-[0.98]"
              >
                <Download size={14} />
                <span>Descargar PNG</span>
              </button>

              <button
                onClick={shareImageDirect}
                className="flex items-center justify-center gap-1.5 bg-[#137333] hover:bg-[#0F5D29] text-white font-semibold text-[12px] py-2.5 rounded-xl transition-colors active:scale-[0.98]"
              >
                <Share2 size={14} />
                <span>Compartir Placa</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
