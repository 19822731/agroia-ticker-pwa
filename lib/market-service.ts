import { DEFAULT_MARKET_DATA, MarketDataPayload } from "@/data/market-data";
import { getStoredMarketSnapshot } from "@/lib/db";
import { enrichWithLiveMarkets } from "@/lib/live-markets";

export async function getMarketData(): Promise<MarketDataPayload> {
  let snapshot: MarketDataPayload;
  try {
    snapshot = await getStoredMarketSnapshot();
  } catch (err) {
    console.error("Fallback to DEFAULT_MARKET_DATA (DB error):", err);
    snapshot = DEFAULT_MARKET_DATA;
  }

  try {
    const { contracts, liveMarketsUpdatedAt } = await enrichWithLiveMarkets(
      snapshot.internationalContracts
    );
    return {
      ...snapshot,
      internationalContracts: contracts,
      liveMarketsUpdatedAt,
    };
  } catch (err) {
    console.error("Live markets enrichment failed:", err);
    return snapshot;
  }
}
