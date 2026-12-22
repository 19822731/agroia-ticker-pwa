import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getMarketData } from "@/lib/market-service";
import { getStoredMarketSnapshot, saveSyncedMarketSnapshot } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import type {
  AgroIASignalData,
  CactuWeeklyData,
  FobComparisonData,
  GlobalBalanceData,
  MarketDataPayload,
} from "@/data/market-data";

export const dynamic = "force-dynamic";

function hasValidBearerToken(req: NextRequest): boolean {
  const expectedToken = process.env.AGROIA_ADMIN_TOKEN;
  if (!expectedToken) return false;
  const authHeader = req.headers.get("authorization") || "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;
  const candidate = authHeader.slice(prefix.length);
  const a = Buffer.from(candidate);
  const b = Buffer.from(expectedToken);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function hasPopulatedBalance(b?: GlobalBalanceData | null): boolean {
  if (!b) return false;
  return (
    b.stock_inicial_mtn !== null ||
    b.produccion_estimada_mtn !== null ||
    b.consumo_esperado_mtn !== null ||
    b.stock_final_estimado_mtn !== null
  );
}

export async function GET() {
  try {
    const data = await getMarketData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    console.error("GET /api/market-data error:", err);
    return NextResponse.json(
      { error: "No se pudieron obtener los datos de mercado." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const authed = hasValidBearerToken(req) || (await isAdminAuthenticated());
  if (!authed) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const current = await getStoredMarketSnapshot();

    // Acepta tanto camelCase (MarketDataPayload) como snake_case (salida directa Python)
    const cactuWeekly = (body.cactuWeekly || body.cactu) as CactuWeeklyData | undefined;
    const incomingSignal = (body.agroiaSignal || body.agroia_signal) as
      | AgroIASignalData
      | undefined;
    const fobComparison = (body.fobComparison || body.fob_tucuman_vs_puerto) as
      | FobComparisonData
      | undefined;
    const incomingBalance = (body.globalBalance || body.balance_global) as
      | GlobalBalanceData
      | undefined;

    if (!cactuWeekly || typeof cactuWeekly.ars_50kg_iva_incl !== "number") {
      return NextResponse.json(
        { error: "Payload inválido: falta cactuWeekly.ars_50kg_iva_incl." },
        { status: 400 }
      );
    }

    const spotVal = Math.round(cactuWeekly.ars_50kg_iva_incl);
    const varPct = Number(cactuWeekly.var_semanal_ars_pct ?? 0);
    const prevSpot = varPct !== -100 ? spotVal / (1 + varPct / 100) : spotVal;
    const changeAmount = Math.round(spotVal - prevSpot);

    // Preservar override_mode y manual_override_note cargados desde /admin
    const mergedSignal: AgroIASignalData | undefined = incomingSignal
      ? {
          ...incomingSignal,
          override_mode:
            incomingSignal.override_mode ?? current.agroiaSignal?.override_mode ?? "AUTO",
          manual_override_note:
            incomingSignal.manual_override_note ??
            current.agroiaSignal?.manual_override_note ??
            "",
        }
      : current.agroiaSignal;

    const effectivePos =
      mergedSignal?.override_mode && mergedSignal.override_mode !== "AUTO"
        ? mergedSignal.override_mode
        : mergedSignal?.posicion ?? "NEUTRA";

    const sentimentMapped: "alcista" | "bajista" | "lateral" =
      effectivePos === "ALCISTA"
        ? "alcista"
        : effectivePos === "BAJISTA"
        ? "bajista"
        : "lateral";

    // Preservar Balance Global si el payload entrante trae campos vacíos
    const mergedBalance: GlobalBalanceData | undefined = hasPopulatedBalance(incomingBalance)
      ? incomingBalance
      : current.globalBalance;

    // Actualizar contratos internacionales (Londres #5, NY #11, Dólar) si viene fobComparison
    const updatedContracts = current.internationalContracts.map((c) => {
      if (!fobComparison) return c;
      const codeUp = c.code.toUpperCase();
      if (codeUp.includes("LSU") || c.name.includes("#5")) {
        return {
          ...c,
          price: fobComparison.londres_5_blanco.usd_tn.toFixed(2),
          updatedAt: new Date().toISOString(),
        };
      }
      if (codeUp.includes("SB") || c.name.includes("#11")) {
        return {
          ...c,
          price: fobComparison.ny_11_crudo.cents_lb.toFixed(2),
          updatedAt: new Date().toISOString(),
        };
      }
      if (codeUp.includes("USD") || c.name.toLowerCase().includes("dólar")) {
        return {
          ...c,
          price: fobComparison.tc_referencia.toLocaleString("es-AR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          updatedAt: new Date().toISOString(),
        };
      }
      return c;
    });

    const mergedPayload: MarketDataPayload = {
      ...current,
      lastUpdated: new Date().toISOString(),
      spotPrice: {
        ...current.spotPrice,
        value: spotVal,
        changeAmount,
        changePercent: Number(varPct.toFixed(2)),
        commercialTerms: "Azúcar Común Tipo A · Bolsa 50 kg (IVA incl.)",
        source: cactuWeekly.fuente || "CACTU (Centro de Agricultores Cañeros de Tucumán)",
        period: `Relevamiento semanal (${cactuWeekly.fecha})`,
      },
      agroiaForecast: {
        ...current.agroiaForecast,
        sentiment: sentimentMapped,
      },
      internationalContracts: updatedContracts,
      cactuWeekly,
      agroiaSignal: mergedSignal,
      fobComparison: fobComparison ?? current.fobComparison,
      globalBalance: mergedBalance,
    };

    // Extraer serie semanal histórica para actualizar price_history
    const rawWeekly = (body.weeklyHistory || body.weekly_history) as
      | Array<{ fecha?: string; date?: string; ars_50kg?: number; spotPrice?: number }>
      | undefined;

    const weeklyHistory = Array.isArray(rawWeekly)
      ? rawWeekly
          .map((pt) => ({
            date: String(pt.fecha || pt.date || ""),
            spotPrice: Number(pt.ars_50kg ?? pt.spotPrice ?? 0),
          }))
          .filter((pt) => /^\d{4}-\d{2}-\d{2}$/.test(pt.date) && pt.spotPrice > 0)
      : undefined;

    const saved = await saveSyncedMarketSnapshot(mergedPayload, weeklyHistory, "auto-sync");
    revalidatePath("/");

    return NextResponse.json({
      ok: true,
      updatedAt: saved.lastUpdated,
      cactuDate: saved.cactuWeekly?.fecha,
      spotArs: saved.spotPrice.value,
      position: effectivePos,
      historyPoints: saved.history.length,
    });
  } catch (err) {
    console.error("POST /api/market-data error:", err);
    return NextResponse.json(
      { error: "No se pudo guardar el snapshot sincronizado." },
      { status: 500 }
    );
  }
}
