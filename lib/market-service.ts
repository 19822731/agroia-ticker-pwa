import { DEFAULT_MARKET_DATA, MarketDataPayload } from "@/data/market-data";
import { getStoredMarketSnapshot } from "@/lib/db";
import { applyLiveMarketFeeds, fetchLiveMarketFeeds } from "@/lib/live-markets";

export async function getMarketData(): Promise<MarketDataPayload> {
  // Ejecutar Neon Postgres y feeds en vivo (Yahoo NY #11 + DolarAPI) en paralelo para eliminar waterfalls
  const [snapshotRes, feedsRes] = await Promise.allSettled([
    getStoredMarketSnapshot(),
    fetchLiveMarketFeeds(),
  ]);

  let snapshot: MarketDataPayload;
  if (snapshotRes.status === "fulfilled") {
    snapshot = snapshotRes.value;
  } else {
    console.error("Fallback to DEFAULT_MARKET_DATA (DB error):", snapshotRes.reason);
    snapshot = DEFAULT_MARKET_DATA;
  }

  if (feedsRes.status === "fulfilled") {
    const { contracts, liveMarketsUpdatedAt } = applyLiveMarketFeeds(
      snapshot.internationalContracts,
      feedsRes.value
    );
    return {
      ...snapshot,
      internationalContracts: contracts,
      liveMarketsUpdatedAt,
    };
  }

  console.error("Live markets enrichment failed:", feedsRes.reason);
  return snapshot;
}
