import { InternationalContract } from "@/data/market-data";

async function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AgroIA-Ticker/2.0)",
        Accept: "application/json",
      },
      next: { revalidate: 900 }, // Cache 15 minutes on server
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSugarNY11(): Promise<Partial<InternationalContract> | null> {
  try {
    const res = await fetchWithTimeout(
      "https://query1.finance.yahoo.com/v8/finance/chart/SB=F?interval=1d&range=5d"
    );
    if (!res.ok) return null;
    const json = await res.json();
    const result = json?.chart?.result?.[0];
    const meta = result?.meta;
    const closes: number[] = (result?.indicators?.quote?.[0]?.close || []).filter(
      (v: unknown): v is number => typeof v === "number" && !Number.isNaN(v)
    );

    const price =
      typeof meta?.regularMarketPrice === "number"
        ? meta.regularMarketPrice
        : closes[closes.length - 1];

    if (typeof price !== "number") return null;

    // Daily change: compare current price vs previous trading day's close
    const prevClose =
      closes.length >= 2
        ? closes[closes.length - 2]
        : typeof meta?.chartPreviousClose === "number"
        ? meta.chartPreviousClose
        : price;

    const pct = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;
    const sign = pct > 0 ? "+" : "";

    return {
      price: price.toFixed(2),
      change: `${sign}${pct.toFixed(2)}%`,
      trend: pct > 0.05 ? "up" : pct < -0.05 ? "down" : "flat",
      isLive: true,
      updatedAt: meta?.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function fetchDolarMayorista(): Promise<Partial<InternationalContract> | null> {
  try {
    let res = await fetchWithTimeout("https://dolarapi.com/v1/dolares/mayorista");
    if (!res.ok) {
      res = await fetchWithTimeout("https://dolarapi.com/v1/dolares/oficial");
    }
    if (!res.ok) return null;
    const json = await res.json();
    const venta = Number(json?.venta);
    const compra = Number(json?.compra);
    if (!venta || Number.isNaN(venta)) return null;

    const formatted = venta.toLocaleString("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const spreadLabel = compra ? `Comp. $${compra.toLocaleString("es-AR")}` : "Ref. BNA";

    return {
      name: json?.casa === "mayorista" ? "Dólar Mayorista" : "Dólar Oficial",
      market: "Argentina (DolarAPI)",
      price: formatted,
      change: spreadLabel,
      trend: "flat",
      isLive: true,
      updatedAt: json?.fechaActualizacion || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function fetchSugarLondon5(): Promise<Partial<InternationalContract> | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch("https://scanner.tradingview.com/futures/scan", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; AgroIA-Ticker/2.0)",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          symbols: { tickers: ["ICEEUR:W1!"], query: { types: [] } },
          columns: ["close", "change"],
        }),
        next: { revalidate: 900 },
      });
      if (!res.ok) return null;
      const json = await res.json();
      const row = json?.data?.[0]?.d;
      const price = typeof row?.[0] === "number" ? row[0] : null;
      const pct = typeof row?.[1] === "number" ? row[1] : 0;
      if (price === null || Number.isNaN(price)) return null;
      const sign = pct > 0 ? "+" : "";
      return {
        price: price.toFixed(2),
        change: `${sign}${pct.toFixed(2)}%`,
        trend: pct > 0.05 ? "up" : pct < -0.05 ? "down" : "flat",
        isLive: true,
        updatedAt: new Date().toISOString(),
      };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

export interface LiveMarketFeeds {
  ny11: Partial<InternationalContract> | null;
  london5: Partial<InternationalContract> | null;
  dolar: Partial<InternationalContract> | null;
}

export async function fetchLiveMarketFeeds(): Promise<LiveMarketFeeds> {
  const [ny11Res, london5Res, dolarRes] = await Promise.allSettled([
    fetchSugarNY11(),
    fetchSugarLondon5(),
    fetchDolarMayorista(),
  ]);

  return {
    ny11: ny11Res.status === "fulfilled" ? ny11Res.value : null,
    london5: london5Res.status === "fulfilled" ? london5Res.value : null,
    dolar: dolarRes.status === "fulfilled" ? dolarRes.value : null,
  };
}

export function applyLiveMarketFeeds(
  baseContracts: InternationalContract[],
  feeds: LiveMarketFeeds
): { contracts: InternationalContract[]; liveMarketsUpdatedAt?: string } {
  const { ny11, london5, dolar } = feeds;
  let anyLive = false;
  const updated = baseContracts.map((contract) => {
    const codeUpper = contract.code.toUpperCase();
    if (ny11 && (codeUpper.includes("SB") || contract.name.includes("#11"))) {
      anyLive = true;
      return {
        ...contract,
        ...ny11,
      };
    }
    if (london5 && (codeUpper.includes("LSU") || contract.name.includes("#5"))) {
      anyLive = true;
      return {
        ...contract,
        ...london5,
      };
    }
    if (dolar && (codeUpper.includes("USD") || contract.name.toLowerCase().includes("dólar"))) {
      anyLive = true;
      return {
        ...contract,
        ...dolar,
      };
    }
    return contract;
  });

  return {
    contracts: updated,
    liveMarketsUpdatedAt: anyLive ? new Date().toISOString() : undefined,
  };
}

export async function enrichWithLiveMarkets(
  baseContracts: InternationalContract[]
): Promise<{ contracts: InternationalContract[]; liveMarketsUpdatedAt?: string }> {
  const feeds = await fetchLiveMarketFeeds();
  return applyLiveMarketFeeds(baseContracts, feeds);
}
