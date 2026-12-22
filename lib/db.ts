import { neon } from "@neondatabase/serverless";
import {
  DEFAULT_MARKET_DATA,
  MarketDataPayload,
  MarketHistoryPoint,
} from "@/data/market-data";

type SqlClient = ReturnType<typeof neon>;

let _sql: SqlClient | null = null;
let _schemaReadyPromise: Promise<void> | null = null;

export function hasDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

export function getSql(): SqlClient {
  if (!_sql) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not configured");
    }
    _sql = neon(url);
  }
  return _sql;
}

export async function ensureSchema(): Promise<void> {
  if (!hasDatabaseConfigured()) return;
  if (!_schemaReadyPromise) {
    _schemaReadyPromise = (async () => {
      const sql = getSql();
      await Promise.all([
        sql`
          CREATE TABLE IF NOT EXISTS leads (
            id SERIAL PRIMARY KEY,
            name TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL UNIQUE,
            role TEXT NOT NULL DEFAULT 'productor',
            source TEXT NOT NULL DEFAULT 'pwa_alerts',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `,
        sql`
          CREATE TABLE IF NOT EXISTS market_snapshots (
            id SERIAL PRIMARY KEY,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_by TEXT NOT NULL DEFAULT 'system',
            payload JSONB NOT NULL
          )
        `,
        sql`
          CREATE TABLE IF NOT EXISTS price_history (
            price_date DATE PRIMARY KEY,
            spot_price INTEGER NOT NULL,
            predicted_price INTEGER,
            is_forecast BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `,
      ]);

      // Seed initial snapshot and history in parallel if empty
      const [existing, histExisting] = await Promise.all([
        sql`SELECT COUNT(*)::int AS count FROM market_snapshots`,
        sql`SELECT COUNT(*)::int AS count FROM price_history`,
      ]);
      const count = Number((existing as Array<{ count: number }>)[0]?.count ?? 0);
      const histCount = Number((histExisting as Array<{ count: number }>)[0]?.count ?? 0);

      const seedTasks: Promise<unknown>[] = [];
      if (count === 0) {
        seedTasks.push(
          sql`
            INSERT INTO market_snapshots (updated_at, updated_by, payload)
            VALUES (${DEFAULT_MARKET_DATA.lastUpdated}, 'seed', ${JSON.stringify(DEFAULT_MARKET_DATA)}::jsonb)
          `
        );
      }
      if (histCount === 0) {
        for (const pt of DEFAULT_MARKET_DATA.history) {
          seedTasks.push(
            sql`
              INSERT INTO price_history (price_date, spot_price, predicted_price, is_forecast)
              VALUES (${pt.date}, ${pt.spotPrice}, ${pt.predictedPrice ?? null}, ${Boolean(pt.isForecast)})
              ON CONFLICT (price_date) DO NOTHING
            `
          );
        }
      }
      if (seedTasks.length > 0) {
        await Promise.all(seedTasks);
      }
    })().catch((err) => {
      _schemaReadyPromise = null;
      throw err;
    });
  }
  return _schemaReadyPromise;
}

function formatShortEsDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = [
    "Ene", "Feb", "Mar", "Abr", "May", "Jun",
    "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
  ];
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, "0")} ${months[m - 1] || ""}`;
}

export async function getStoredMarketSnapshot(): Promise<MarketDataPayload> {
  if (!hasDatabaseConfigured()) {
    return DEFAULT_MARKET_DATA;
  }

  await ensureSchema();
  const sql = getSql();

  const [rowsRaw, historyRowsRaw] = await Promise.all([
    sql`
      SELECT payload, updated_at
      FROM market_snapshots
      ORDER BY id DESC
      LIMIT 1
    `,
    sql`
      SELECT
        TO_CHAR(price_date, 'YYYY-MM-DD') AS price_date,
        spot_price,
        predicted_price,
        is_forecast
      FROM price_history
      ORDER BY price_date ASC
    `,
  ]);

  const rows = rowsRaw as Array<{ payload: MarketDataPayload; updated_at: string }>;
  const historyRows = historyRowsRaw as Array<{
    price_date: string;
    spot_price: number;
    predicted_price: number | null;
    is_forecast: boolean;
  }>;

  const basePayload: MarketDataPayload = rows[0]?.payload
    ? {
        ...DEFAULT_MARKET_DATA,
        ...rows[0].payload,
        spotPrice: {
          ...DEFAULT_MARKET_DATA.spotPrice,
          ...(rows[0].payload.spotPrice || {}),
        },
        agroiaForecast: {
          ...DEFAULT_MARKET_DATA.agroiaForecast,
          ...(rows[0].payload.agroiaForecast || {}),
        },
        directTradingBenefit: {
          ...DEFAULT_MARKET_DATA.directTradingBenefit,
          ...(rows[0].payload.directTradingBenefit || {}),
        },
        marketRationale: {
          ...DEFAULT_MARKET_DATA.marketRationale,
          ...(rows[0].payload.marketRationale || {}),
        },
        lastUpdated: rows[0].payload.lastUpdated || new Date(rows[0].updated_at).toISOString(),
      }
    : DEFAULT_MARKET_DATA;

  if (historyRows.length > 0) {
    const actuals = historyRows.filter((r) => !r.is_forecast).slice(-12);
    const forecasts = historyRows.filter((r) => r.is_forecast).slice(0, 4);
    const merged: MarketHistoryPoint[] = [...actuals, ...forecasts].map((r) => ({
      date: r.price_date,
      displayDate: formatShortEsDate(r.price_date),
      spotPrice: Number(r.spot_price),
      predictedPrice: r.predicted_price !== null ? Number(r.predicted_price) : undefined,
      isForecast: Boolean(r.is_forecast),
    }));
    basePayload.history = merged;
  }

  return basePayload;
}

export async function saveMarketSnapshot(
  payload: MarketDataPayload,
  updatedBy = "admin"
): Promise<MarketDataPayload> {
  await ensureSchema();
  const sql = getSql();

  const now = new Date();
  const isoNow = now.toISOString();
  const todayDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(now);

  const normalized: MarketDataPayload = {
    ...payload,
    lastUpdated: isoNow,
  };

  // Upsert today's actual spot price
  await sql`
    INSERT INTO price_history (price_date, spot_price, predicted_price, is_forecast)
    VALUES (${todayDateStr}, ${Math.round(normalized.spotPrice.value)}, ${Math.round(normalized.spotPrice.value)}, FALSE)
    ON CONFLICT (price_date)
    DO UPDATE SET
      spot_price = EXCLUDED.spot_price,
      predicted_price = EXCLUDED.predicted_price,
      is_forecast = FALSE
  `;

  // Replace future forecast points with 3-step interpolation to +7 days
  await sql`DELETE FROM price_history WHERE is_forecast = TRUE`;

  const spotVal = Math.round(normalized.spotPrice.value);
  const targetVal = Math.round(normalized.agroiaForecast.nextWeekPrice);
  const forecastOffsets = [
    { days: 2, weight: 0.3 },
    { days: 5, weight: 0.68 },
    { days: 7, weight: 1.0 },
  ];

  await Promise.all([
    ...forecastOffsets.map((step) => {
      const d = new Date(now.getTime() + step.days * 86400000);
      const dateStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
      }).format(d);
      const interp = Math.round((spotVal + (targetVal - spotVal) * step.weight) / 10) * 10;

      return sql`
        INSERT INTO price_history (price_date, spot_price, predicted_price, is_forecast)
        VALUES (${dateStr}, ${spotVal}, ${interp}, TRUE)
        ON CONFLICT (price_date)
        DO UPDATE SET
          spot_price = EXCLUDED.spot_price,
          predicted_price = EXCLUDED.predicted_price,
          is_forecast = TRUE
      `;
    }),
    sql`
      INSERT INTO market_snapshots (updated_at, updated_by, payload)
      VALUES (${isoNow}, ${updatedBy}, ${JSON.stringify(normalized)}::jsonb)
    `,
  ]);

  return getStoredMarketSnapshot();
}

export async function saveSyncedMarketSnapshot(
  payload: MarketDataPayload,
  weeklyHistory?: Array<{ date: string; spotPrice: number }>,
  updatedBy = "github-actions"
): Promise<MarketDataPayload> {
  await ensureSchema();
  const sql = getSql();

  const isoNow = new Date().toISOString();
  const normalized: MarketDataPayload = {
    ...payload,
    lastUpdated: isoNow,
  };

  if (weeklyHistory && weeklyHistory.length >= 2) {
    // Reemplaza la serie histórica por las semanas reales de CACTU (sin interpolaciones artificiales)
    await sql`DELETE FROM price_history`;
    await Promise.all(
      weeklyHistory.map((pt) =>
        sql`
          INSERT INTO price_history (price_date, spot_price, predicted_price, is_forecast)
          VALUES (${pt.date}, ${Math.round(pt.spotPrice)}, ${null}, FALSE)
          ON CONFLICT (price_date)
          DO UPDATE SET
            spot_price = EXCLUDED.spot_price,
            predicted_price = NULL,
            is_forecast = FALSE
        `
      )
    );
  }

  await sql`
    INSERT INTO market_snapshots (updated_at, updated_by, payload)
    VALUES (${isoNow}, ${updatedBy}, ${JSON.stringify(normalized)}::jsonb)
  `;

  return getStoredMarketSnapshot();
}

export interface LeadRecord {
  id: number;
  name: string;
  phone: string;
  role: string;
  source: string;
  created_at: string;
  updated_at: string;
}

export async function upsertLead(input: {
  name: string;
  phone: string;
  role: string;
  source?: string;
}): Promise<LeadRecord> {
  await ensureSchema();
  const sql = getSql();

  const cleanPhone = input.phone.trim();
  const cleanName = input.name.trim().slice(0, 120);
  const cleanRole = input.role.trim().slice(0, 40) || "productor";
  const cleanSource = (input.source || "pwa_alerts").trim().slice(0, 40);

  const rows = (await sql`
    INSERT INTO leads (name, phone, role, source)
    VALUES (${cleanName}, ${cleanPhone}, ${cleanRole}, ${cleanSource})
    ON CONFLICT (phone)
    DO UPDATE SET
      name = CASE WHEN EXCLUDED.name <> '' THEN EXCLUDED.name ELSE leads.name END,
      role = EXCLUDED.role,
      updated_at = NOW()
    RETURNING id, name, phone, role, source, created_at, updated_at
  `) as LeadRecord[];

  return rows[0];
}

export async function listLeads(limit = 200): Promise<{
  leads: LeadRecord[];
  total: number;
  byRole: Record<string, number>;
}> {
  await ensureSchema();
  const sql = getSql();

  const [leadsRaw, countRowsRaw] = await Promise.all([
    sql`
      SELECT id, name, phone, role, source, created_at, updated_at
      FROM leads
      ORDER BY updated_at DESC
      LIMIT ${limit}
    `,
    sql`
      SELECT role, COUNT(*)::int AS count
      FROM leads
      GROUP BY role
    `,
  ]);
  const leads = leadsRaw as LeadRecord[];
  const countRows = countRowsRaw as Array<{ role: string; count: number }>;

  const byRole: Record<string, number> = {};
  let total = 0;
  for (const r of countRows) {
    byRole[r.role] = Number(r.count);
    total += Number(r.count);
  }

  return { leads, total, byRole };
}
