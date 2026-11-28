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
}

export interface MarketDataPayload {
  lastUpdated: string;
  spotPrice: {
    value: number;
    currency: string;
    unit: string;
    variety: string;
    source: string;
    changeAmount: number;
    changePercent: number;
    period: string;
  };
  agroiaForecast: {
    nextWeekPrice: number;
    expectedChangePercent: number;
    confidenceLevel: number;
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
}

export const CURRENT_MARKET_DATA: MarketDataPayload = {
  lastUpdated: new Date().toISOString(),
  spotPrice: {
    value: 24450,
    currency: "ARS",
    unit: "Bolsa 50kg",
    variety: "Azúcar Blanco Común Tipo A",
    source: "Mercado Spot Observado (Cactus / Plaza NOA)",
    changeAmount: 150,
    changePercent: 0.62,
    period: "Semana actual vs anterior",
  },
  agroiaForecast: {
    nextWeekPrice: 24180,
    expectedChangePercent: -1.1,
    confidenceLevel: 93.4,
    priceRange: {
      min: 23950,
      max: 24350,
    },
    sentiment: "bajista",
    sentimentSummary: "Corrección moderada esperada por ingreso constante de molienda y fluidez en despachos de ingenios.",
  },
  directTradingBenefit: {
    suggestedDirectPrice: 24200,
    estimatedSavingsPerBag: 250,
    estimatedSavingsPerTruckload: 150000, // 600 bolsas * $250
  },
  marketRationale: {
    headline: "Fundamentos de Mercado y Proyecciones Semanales",
    executiveSummary: "El mercado interno muestra estabilidad con absorción gradual de la zafra local. A nivel macro, la producción sostenida en Brasil presiona los futuros internacionales, mientras que las restricciones a la exportación en India evitan caídas pronunciadas. El PRD de AgroIA anticipa una estabilización en torno a los $24.180 por bolsa para la próxima semana.",
    localFactors: [
      "Ritmo de molienda regular en los ingenios de Tucumán, Salta y Jujuy.",
      "Demanda de industrias alimenticias y bebidas en niveles estacionales esperados.",
      "Saldo exportable nacional controlado para resguardar el abastecimiento interno."
    ],
    globalFactors: [
      "Informe USDA proyecta zafra récord en Centro-Sur de Brasil con más destino a azúcar.",
      "India continúa priorizando etanol de caña, limitando su cuota exportadora mundial.",
      "Contrato #11 en ICE Nueva York consolida soporte sobre los 18.5 centavos de dólar/libra."
    ]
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
      keyDriver: "Consumo local cubierto (1.38M Tn) y saldo exportable de 270k Tn coordinado.",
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
    }
  ],
  internationalContracts: [
    {
      name: "Contrato #11 (Nueva York)",
      market: "ICE Futures US",
      code: "SB",
      price: "18.72",
      change: "+0.85%",
      unit: "US¢ / lb",
      trend: "up"
    },
    {
      name: "Contrato #5 (Londres)",
      market: "ICE Futures Europe",
      code: "LSU",
      price: "514.80",
      change: "+0.42%",
      unit: "USD / Ton",
      trend: "up"
    },
    {
      name: "Dólar Agroexportador",
      market: "Argentina (Referencia)",
      code: "USD/ARS",
      price: "1.185,00",
      change: "+0.20%",
      unit: "ARS",
      trend: "up"
    }
  ],
  history: [
    { date: "2026-11-15", displayDate: "15 Nov", spotPrice: 24100 },
    { date: "2026-11-17", displayDate: "17 Nov", spotPrice: 24150 },
    { date: "2026-11-19", displayDate: "19 Nov", spotPrice: 24200 },
    { date: "2026-11-21", displayDate: "21 Nov", spotPrice: 24300 },
    { date: "2026-11-23", displayDate: "23 Nov", spotPrice: 24350 },
    { date: "2026-11-25", displayDate: "25 Nov", spotPrice: 24400 },
    { date: "2026-11-28", displayDate: "Hoy", spotPrice: 24450, predictedPrice: 24450 },
    // Proyecciones a futuro (7 días)
    { date: "2026-11-30", displayDate: "30 Nov", spotPrice: 24450, predictedPrice: 24380, isForecast: true },
    { date: "2026-12-02", displayDate: "02 Dic", spotPrice: 24450, predictedPrice: 24290, isForecast: true },
    { date: "2026-12-05", displayDate: "05 Dic", spotPrice: 24450, predictedPrice: 24180, isForecast: true }
  ]
};
