"use client";

import React, { useState } from "react";
import { MarketHistoryPoint } from "@/data/market-data";
import { TrendingUp } from "lucide-react";

interface TrendChartProps {
  data: MarketHistoryPoint[];
}

export default function TrendChart({ data }: TrendChartProps) {
  const [activePoint, setActivePoint] = useState<MarketHistoryPoint | null>(null);

  // SVG dimensions
  const width = 360;
  const height = 140;
  const paddingX = 25;
  const paddingY = 20;

  const prices = data.map((d) => (d.isForecast && d.predictedPrice ? d.predictedPrice : d.spotPrice));
  const minPrice = Math.min(...prices) - 50;
  const maxPrice = Math.max(...prices) + 50;
  const priceRange = maxPrice - minPrice || 1;

  const getX = (index: number) => {
    return paddingX + (index / (data.length - 1)) * (width - paddingX * 2);
  };

  const getY = (val: number) => {
    return height - paddingY - ((val - minPrice) / priceRange) * (height - paddingY * 2);
  };

  // Split history into actual vs forecast
  const actualPoints = data.filter((d) => !d.isForecast);
  const forecastIndexStart = data.findIndex((d) => d.isForecast);

  const actualPath = actualPoints
    .map((d, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(d.spotPrice)}`)
    .join(" ");

  // Forecast path connects from the last actual point to the end
  let forecastPath = "";
  if (forecastIndexStart !== -1) {
    const startPointIndex = forecastIndexStart - 1;
    const forecastSegment = data.slice(startPointIndex);
    forecastPath = forecastSegment
      .map((d, i) => {
        const globalIdx = startPointIndex + i;
        const val = d.predictedPrice || d.spotPrice;
        return `${i === 0 ? "M" : "L"} ${getX(globalIdx)} ${getY(val)}`;
      })
      .join(" ");
  }

  const currentDisplayPoint = activePoint || data[data.length - 1];

  return (
    <div className="bg-[#111827] rounded-2xl p-4 border border-gray-800 shadow-md">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="text-xs font-bold text-gray-200 flex items-center gap-1.5">
            <TrendingUp size={14} className="text-[#00A8FF]" />
            Evolución & Proyección
          </h3>
          <p className="text-[10px] text-gray-500">Últimos 14 días + 7 días pronóstico</p>
        </div>

        {/* Dynamic value on hover or current */}
        <div className="text-right">
          <span className="text-xs font-mono font-bold text-white">
            ${(currentDisplayPoint.isForecast ? currentDisplayPoint.predictedPrice : currentDisplayPoint.spotPrice)?.toLocaleString("es-AR")}
          </span>
          <span className="text-[10px] text-gray-400 ml-1.5 font-mono">
            {currentDisplayPoint.displayDate} {currentDisplayPoint.isForecast ? "(Est)" : ""}
          </span>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full h-[140px] select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          onMouseLeave={() => setActivePoint(null)}
        >
          {/* Subtle Grid Lines */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={width - paddingX}
            y2={paddingY}
            stroke="#1F2937"
            strokeDasharray="3 3"
          />
          <line
            x1={paddingX}
            y1={height / 2}
            x2={width - paddingX}
            y2={height / 2}
            stroke="#1F2937"
            strokeDasharray="3 3"
          />
          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke="#1F2937"
            strokeDasharray="3 3"
          />

          {/* Historical Path (Solid Cyan) */}
          <path
            d={actualPath}
            fill="none"
            stroke="#00A8FF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Forecast Path (Dashed Amber/Teal) */}
          {forecastPath && (
            <path
              d={forecastPath}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Points */}
          {data.map((point, i) => {
            const val = point.isForecast && point.predictedPrice ? point.predictedPrice : point.spotPrice;
            const cx = getX(i);
            const cy = getY(val);
            const isHovered = activePoint?.date === point.date;

            return (
              <g key={point.date} className="cursor-pointer" onClick={() => setActivePoint(point)}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 5 : point.isForecast ? 3.5 : 2.5}
                  fill={point.isForecast ? "#F59E0B" : "#00A8FF"}
                  stroke="#0B0F19"
                  strokeWidth="2"
                />
                {/* Invisible larger hit target for mobile tapping */}
                <circle
                  cx={cx}
                  cy={cy}
                  r="14"
                  fill="transparent"
                  onTouchStart={() => setActivePoint(point)}
                  onMouseEnter={() => setActivePoint(point)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend & Labels */}
      <div className="flex items-center justify-between text-[10px] text-gray-400 mt-2 pt-2 border-t border-gray-800/60">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-1 bg-[#00A8FF] rounded-full inline-block" />
            <span>Spot Observado</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-1 bg-[#F59E0B] rounded-full inline-block border-t border-dashed border-[#F59E0B]" />
            <span>Pronóstico AgroIA</span>
          </div>
        </div>
        <span className="text-gray-500 font-mono">Toca un punto p/ detalle</span>
      </div>
    </div>
  );
}
