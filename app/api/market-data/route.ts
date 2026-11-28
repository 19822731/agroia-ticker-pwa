import { NextResponse } from "next/server";
import { CURRENT_MARKET_DATA } from "@/data/market-data";

export async function GET() {
  return NextResponse.json(CURRENT_MARKET_DATA, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
