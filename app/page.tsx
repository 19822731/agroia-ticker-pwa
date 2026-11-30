import React from "react";
import TickerClient from "@/components/TickerClient";
import { getMarketData } from "@/lib/market-service";

export const dynamic = "force-dynamic";

export default async function Home() {
  const initialData = await getMarketData();
  return <TickerClient initialData={initialData} />;
}
