/**
 * data/market-data.ts — Extensión retrocompatible de MarketDataPayload
 *
 * Agregar estas 4 interfaces y las 4 propiedades opcionales dentro de
 * `MarketDataPayload` en `data/market-data.ts`.
 * No rompe ningún componente ni snapshot existente en Neon Postgres.
 */

export interface ModelDriverItem {
  feature: string;
  label: string;
  impact: number;
  direction: "ALCISTA" | "BAJISTA" | "NEUTRA";
}

export interface CactuWeeklyData {
  fuente: string;
  fecha: string;
  ars_50kg_iva_incl: number;
  usd_50kg_sin_iva: number;
  usd_tn_sin_iva: number;
  tc_aplicado: number;
  var_semanal_ars_pct: number;
  var_semanal_usd_pct: number;
}

export interface AgroIASignalData {
  as_of_week: string;
  posicion: "ALCISTA" | "NEUTRA" | "BAJISTA";
  conviccion: "ALTA" | "MEDIA" | "NEUTRA";
  prob_modelo_a_corto: number;
  prob_modelo_a_1s: number;
  prob_modelo_a_2s: number;
  prob_modelo_b_4s: number;
  drivers_corto_plazo: ModelDriverItem[];
  drivers_estructurales: ModelDriverItem[];
  z_brecha_londres5_52s: number;
  drift_real_12s_pct: number;
  override_mode?: "AUTO" | "ALCISTA" | "NEUTRA" | "BAJISTA";
  manual_override_note?: string;
}

export interface FobComparisonData {
  titulo: string;
  aclaracion: string;
  tc_referencia: number;
  londres_5_blanco: {
    usd_tn: number;
    ars_50kg: number;
    brecha_vs_cactu_ars: number;
    brecha_vs_cactu_pct: number;
  };
  ny_11_crudo: {
    cents_lb: number;
    usd_tn: number;
    ars_50kg: number;
    brecha_vs_cactu_ars: number;
    brecha_vs_cactu_pct: number;
  };
}

export interface GlobalBalanceData {
  origen: string;
  stock_inicial_mtn: number | null;
  produccion_estimada_mtn: number | null;
  consumo_esperado_mtn: number | null;
  stock_final_estimado_mtn: number | null;
  sesgo: "ALCISTA" | "NEUTRO" | "BAJISTA";
  nota: string;
}

/**
 * En `MarketDataPayload` (data/market-data.ts), sumar estas 4 claves opcionales:
 *
 *   cactuWeekly?: CactuWeeklyData;
 *   agroiaSignal?: AgroIASignalData;
 *   fobComparison?: FobComparisonData;
 *   globalBalance?: GlobalBalanceData;
 */


export interface MarketHistoryPoint {
  date: string;
  displayDate: string;
  spotPrice: number;
  predictedPrice?: number;
  isForecast?: boolean;
}

export interface MacroIndicator {
  country: string;
  flag: string;
  productionEstimate: string;
  changeYoY: string;
  keyDriver: string;
  marketImpact: "alcista" | "bajista" | "neutral";
  source: string;
}

export interface InternationalContract {
  name: string;
  market: string;
  code: string;
  price: string;
  change: string;
  unit: string;
  trend: "up" | "down" | "flat";
  isLive?: boolean;
  updatedAt?: string;
}

export interface MarketDataPayload {
  lastUpdated: string;
  liveMarketsUpdatedAt?: string;
  spotPrice: {
    value: number;
    currency: string;
    unit: string;
    variety: string;
    commercialTerms: string;
    source: string;
    changeAmount: number;
    changePercent: number;
    period: string;
  };
  agroiaForecast: {
    nextWeekPrice: number;
    expectedChangePercent: number;
    horizon: string;
    priceRange: {
      min: number;
      max: number;
    };
    sentiment: "alcista" | "bajista" | "lateral";
    sentimentSummary: string;
  };
  directTradingBenefit: {
    suggestedDirectPrice: number;
    estimatedSavingsPerBag: number;
    estimatedSavingsPerTruckload: number; // 600 bolsas (30 TN)
    whatsappNumber?: string;
  };
  marketRationale: {
    headline: string;
    executiveSummary: string;
    localFactors: string[];
    globalFactors: string[];
  };
  macroIndicators: MacroIndicator[];
  internationalContracts: InternationalContract[];
  history: MarketHistoryPoint[];
  cactuWeekly?: CactuWeeklyData;
  agroiaSignal?: AgroIASignalData;
  fobComparison?: FobComparisonData;
  globalBalance?: GlobalBalanceData;
}

export const DEFAULT_MARKET_DATA: MarketDataPayload = {
  lastUpdated: "2026-11-28T12:00:00.000Z",
  spotPrice: {
    value: 24450,
    currency: "ARS",
    unit: "Bolsa 50kg",
    variety: "Azúcar Blanco Común Tipo A",
    commercialTerms: "Puesto en Ingenio (Tucumán) · Contado s/IVA",
    source: "Relevamiento Spot NOA / Ref. Cactus",
    changeAmount: 150,
    changePercent: 0.62,
    period: "Semana actual vs. anterior",
  },
  agroiaForecast: {
    nextWeekPrice: 24180,
    expectedChangePercent: -1.1,
    horizon: "Próximos 7 días",
    priceRange: {
      min: 23950,
      max: 24350,
    },
    sentiment: "bajista",
    sentimentSummary:
      "Corrección moderada esperada por ingreso constante de molienda y fluidez en despachos de ingenios.",
  },
  directTradingBenefit: {
    suggestedDirectPrice: 24200,
    estimatedSavingsPerBag: 250,
    estimatedSavingsPerTruckload: 150000,
    whatsappNumber: "",
  },
  marketRationale: {
    headline: "Estabilidad en plaza local frente a presión de zafra récord en Brasil",
    executiveSummary:
      "El mercado interno muestra estabilidad con absorción gradual de la zafra local. A nivel macro, la producción sostenida en Brasil presiona los futuros internacionales, mientras que las restricciones a la exportación en India evitan caídas pronunciadas. El modelo PRD de AgroIA proyecta una banda de estabilización entre $23.950 y $24.350 por bolsa para la próxima semana.",
    localFactors: [
      "Ritmo de molienda regular en los ingenios de Tucumán, Salta y Jujuy.",
      "Demanda de industrias alimenticias y bebidas en niveles estacionales esperados.",
      "Saldo exportable nacional coordinado para resguardar el abastecimiento interno.",
    ],
    globalFactors: [
      "Informe USDA proyecta zafra récord en Centro-Sur de Brasil con mayor mix destinado a azúcar.",
      "India continúa priorizando etanol de caña, limitando su cuota exportadora mundial.",
      "Contrato #11 en ICE Nueva York consolida soporte por encima de los 18 centavos de dólar/libra.",
    ],
  },
  macroIndicators: [
    {
      country: "Brasil",
      flag: "🇧🇷",
      productionEstimate: "42.7 M Ton",
      changeYoY: "+3.2%",
      keyDriver: "Zafra Centro-Sur a ritmo récord; 49% del mix destinado a azúcar.",
      marketImpact: "bajista",
      source: "USDA / UNICA",
    },
    {
      country: "India",
      flag: "🇮🇳",
      productionEstimate: "32.5 M Ton",
      changeYoY: "-2.1%",
      keyDriver: "Desvío de caña hacia etanol carburante. Cupo exportable cerrado.",
      marketImpact: "alcista",
      source: "USDA / ISMA",
    },
    {
      country: "Argentina",
      flag: "🇦🇷",
      productionEstimate: "1.65 M Ton",
      changeYoY: "+1.5%",
      keyDriver: "Consumo local cubierto (1.38M Tn) y saldo exportable coordinado.",
      marketImpact: "neutral",
      source: "AgroIA / CAA / EEAOC",
    },
    {
      country: "Unión Europea",
      flag: "🇪🇺",
      productionEstimate: "15.8 M Ton",
      changeYoY: "+0.4%",
      keyDriver: "Recuperación de rendimientos de remolacha en Francia y Alemania.",
      marketImpact: "neutral",
      source: "Comisión Europea / USDA",
    },
  ],
  internationalContracts: [
    {
      name: "Contrato #11 (NY)",
      market: "ICE Futures US",
      code: "SB #11",
      price: "18.81",
      change: "+0.85%",
      unit: "US¢ / lb",
      trend: "up",
      isLive: false,
    },
    {
      name: "Contrato #5 (Londres)",
      market: "ICE Futures Europe",
      code: "LSU #5",
      price: "514.80",
      change: "+0.42%",
      unit: "USD / Ton",
      trend: "up",
      isLive: false,
    },
    {
      name: "Dólar Mayorista",
      market: "Ref. Agroexportación",
      code: "USD/ARS",
      price: "1.605,00",
      change: "Ref. BNA",
      unit: "ARS",
      trend: "flat",
      isLive: false,
    },
  ],
  globalBalance: {
    origen: "Inteligencia Comercial Agro-IA · USDA FAS PSD",
    stock_inicial_mtn: 34.9,
    produccion_estimada_mtn: 181.0,
    consumo_esperado_mtn: 175.4,
    stock_final_estimado_mtn: 40.5,
    sesgo: "BAJISTA",
    nota: "Superávit global estimado +5,6 Mt (stock/consumo 23,1%). Editable desde /admin.",
  },
  history: [
    { date: "2026-11-15", displayDate: "15 Nov", spotPrice: 24100 },
    { date: "2026-11-17", displayDate: "17 Nov", spotPrice: 24150 },
    { date: "2026-11-19", displayDate: "19 Nov", spotPrice: 24200 },
    { date: "2026-11-21", displayDate: "21 Nov", spotPrice: 24300 },
    { date: "2026-11-23", displayDate: "23 Nov", spotPrice: 24350 },
    { date: "2026-11-25", displayDate: "25 Nov", spotPrice: 24400 },
    { date: "2026-11-28", displayDate: "28 Nov", spotPrice: 24450, predictedPrice: 24450 },
    { date: "2026-11-30", displayDate: "30 Nov", spotPrice: 24450, predictedPrice: 24380, isForecast: true },
    { date: "2026-12-02", displayDate: "02 Dic", spotPrice: 24450, predictedPrice: 24290, isForecast: true },
    { date: "2026-12-05", displayDate: "05 Dic", spotPrice: 24450, predictedPrice: 24180, isForecast: true },
  ],
};

// Backwards-compatible alias
export const CURRENT_MARKET_DATA = DEFAULT_MARKET_DATA;
