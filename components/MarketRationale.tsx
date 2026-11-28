"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, BrainCircuit, CheckCircle2 } from "lucide-react";

interface MarketRationaleProps {
  headline: string;
  executiveSummary: string;
  localFactors: string[];
  globalFactors: string[];
}

export default function MarketRationale({
  headline,
  executiveSummary,
  localFactors,
  globalFactors,
}: MarketRationaleProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="bg-[#111827] rounded-2xl p-4 border border-gray-800 shadow-md">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-1.5">
          <BrainCircuit size={15} className="text-[#00A8FF]" />
          <h3 className="text-xs font-bold text-gray-200">
            ¿Por qué se mueve el precio? (Analítica AgroIA)
          </h3>
        </div>
        <div className="p-1 rounded-md text-gray-400 hover:text-white">
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {isOpen && (
        <div className="mt-3 pt-3 border-t border-gray-800/80 space-y-3 text-xs leading-relaxed">
          <p className="text-gray-300 font-medium">
            {executiveSummary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {/* Factores Locales */}
            <div className="bg-gray-900/60 rounded-xl p-3 border border-gray-800/70">
              <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider mb-2">
                🇦🇷 Factores Locales (Zafra NOA)
              </h4>
              <ul className="space-y-1.5">
                {localFactors.map((factor, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-[11px] text-gray-300">
                    <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span>{factor}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Factores Globales */}
            <div className="bg-gray-900/60 rounded-xl p-3 border border-gray-800/70">
              <h4 className="text-[11px] font-bold text-blue-400 uppercase tracking-wider mb-2">
                🌐 Factores Globales (USDA / ICE)
              </h4>
              <ul className="space-y-1.5">
                {globalFactors.map((factor, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-[11px] text-gray-300">
                    <CheckCircle2 size={13} className="text-blue-500 shrink-0 mt-0.5" />
                    <span>{factor}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
