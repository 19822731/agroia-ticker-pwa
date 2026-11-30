import { NextResponse } from "next/server";
import { getMarketData } from "@/lib/market-service";

export const dynamic = "force-dynamic";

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
