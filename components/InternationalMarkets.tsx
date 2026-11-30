"use client";

import React from "react";
import { Scale, TrendingUp, TrendingDown } from "lucide-react";
import { InternationalContract } from "@/data/market-data";

interface InternationalMarketsProps {
  contracts: InternationalContract[];
}

export default function InternationalMarkets({ contracts }: InternationalMarketsProps) {
  const hasLive = contracts.some((c) => c.isLive);

  return (
    <div className="bg-[#111827] rounded-2xl p-4 border border-gray-800 shadow-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <Scale size={15} className="text-blue-400" />
          <h3 className="text-xs font-bold text-gray-200">
            Mercados Internacionales & Dólar
          </h3>
        </div>
        <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
          {hasLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
          {hasLive ? "Feed en vivo" : "ICE NY & Londres"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {contracts.map((item) => {
          const isUp = item.trend === "up" || item.change.startsWith("+");
          const isDown = item.trend === "down" || item.change.startsWith("-");
          return (
            <div
              key={item.code}
              className="bg-gray-900/80 rounded-xl p-2.5 border border-gray-800 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono text-gray-400 truncate">{item.code}</span>
                  {item.isLive && (
                    <span
                      title="Actualizado automáticamente vía API"
                      className="text-[8px] font-bold uppercase px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0"
                    >
                      LIVE
                    </span>
                  )}
                </div>
                <p
                  className="text-[11px] font-semibold text-gray-200 mt-1 line-clamp-1"
                  title={item.name}
                >
                  {item.name}
                </p>
              </div>

              <div className="mt-2 pt-1.5 border-t border-gray-800/80">
                <span className="text-sm font-extrabold text-white font-mono block">
                  {item.price}
                </span>
                <div className="flex items-center justify-between mt-0.5 gap-1">
                  <span className="text-[9px] text-gray-500 truncate">{item.unit}</span>
                  <span
                    className={`inline-flex items-center text-[9px] font-bold shrink-0 ${
                      isUp
                        ? "text-emerald-400"
                        : isDown
                        ? "text-red-400"
                        : "text-gray-400"
                    }`}
                  >
                    {isUp && <TrendingUp size={10} className="mr-0.5" />}
                    {isDown && <TrendingDown size={10} className="mr-0.5" />}
                    {item.change}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
