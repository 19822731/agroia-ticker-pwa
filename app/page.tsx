import React from "react";
import TickerClient from "@/components/TickerClient";
import { getMarketData } from "@/lib/market-service";

export const revalidate = 60;

export default async function Home() {
  const initialData = await getMarketData();
  return <TickerClient initialData={initialData} />;
}
