"use client";

import React from "react";
import { Scale, TrendingUp, TrendingDown } from "lucide-react";
import { InternationalContract } from "@/data/market-data";

interface InternationalMarketsProps {
  contracts: InternationalContract[];
}

export default function InternationalMarkets({ contracts }: InternationalMarketsProps) {
  return (
    <div className="bg-[#111827] rounded-2xl p-4 border border-gray-800 shadow-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <Scale size={15} className="text-blue-400" />
          <h3 className="text-xs font-bold text-gray-200">
            Mercados Internacionales & Paridad
          </h3>
        </div>
        <span className="text-[10px] text-gray-500 font-mono">ICE NY & Londres</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {contracts.map((item) => (
          <div
            key={item.code}
            className="bg-gray-900/80 rounded-xl p-2.5 border border-gray-800 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-gray-400">{item.code}</span>
                <span
                  className={`inline-flex items-center text-[10px] font-bold ${
                    item.change.startsWith("+") ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {item.change.startsWith("+") ? <TrendingUp size={11} className="mr-0.5" /> : <TrendingDown size={11} className="mr-0.5" />}
                  {item.change}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-gray-200 mt-1 line-clamp-1" title={item.name}>
                {item.name}
              </p>
            </div>

            <div className="mt-2 pt-1 border-t border-gray-800/80">
              <span className="text-sm font-extrabold text-white font-mono block">
                {item.price}
              </span>
              <span className="text-[9px] text-gray-500 block">
                {item.unit}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
