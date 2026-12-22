"use client";

import React, { useState } from "react";
import { MarketHistoryPoint } from "@/data/market-data";

interface TrendChartProps {
  data: MarketHistoryPoint[];
}

export default function TrendChart({ data }: TrendChartProps) {
  const [activePoint, setActivePoint] = useState<MarketHistoryPoint | null>(null);

  if (!data || data.length < 2) return null;

  const width = 360;
  const height = 120;
  const paddingX = 10;
  const paddingTop = 14;
  const paddingBottom = 16;

  const prices = data.map((d) =>
    d.isForecast && d.predictedPrice ? d.predictedPrice : d.spotPrice
  );
  const minPrice = Math.min(...prices) - 40;
  const maxPrice = Math.max(...prices) + 40;
  const priceRange = maxPrice - minPrice || 1;

  const getX = (index: number) =>
    paddingX + (index / (data.length - 1)) * (width - paddingX * 2);

  const getY = (val: number) =>
    height -
    paddingBottom -
    ((val - minPrice) / priceRange) * (height - paddingTop - paddingBottom);

  const actualPoints = data.filter((d) => !d.isForecast);
  const forecastIndexStart = data.findIndex((d) => d.isForecast);

  const actualPath = actualPoints
    .map((d, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(d.spotPrice)}`)
    .join(" ");

  const lastActualIdx = actualPoints.length - 1;
  const areaPath =
    actualPoints.length > 1
      ? `${actualPath} L ${getX(lastActualIdx)} ${height - paddingBottom} L ${getX(0)} ${
          height - paddingBottom
        } Z`
      : "";

  let forecastPath = "";
  if (forecastIndexStart > 0) {
    const startIdx = forecastIndexStart - 1;
    const segment = data.slice(startIdx);
    forecastPath = segment
      .map((d, i) => {
        const gIdx = startIdx + i;
        const val = d.isForecast && d.predictedPrice ? d.predictedPrice : d.spotPrice;
        return `${i === 0 ? "M" : "L"} ${getX(gIdx)} ${getY(val)}`;
      })
      .join(" ");
  }

  const displayPoint = activePoint || data[lastActualIdx] || data[data.length - 1];
  const displayVal =
    displayPoint.isForecast && displayPoint.predictedPrice
      ? displayPoint.predictedPrice
      : displayPoint.spotPrice;

  const hasForecast = forecastIndexStart >= 0;

  return (
    <section className="px-1 pt-2 pb-1">
      {/* Subtle interactive readout */}
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-[#86868B] font-medium">
          {activePoint
            ? `${activePoint.displayDate} ${activePoint.isForecast ? "· Proyección" : "· CACTU"}`
            : hasForecast
            ? "Evolución 14 días + proyección 7d"
            : `Evolución semanal CACTU (${actualPoints.length} sem)`}
        </span>
        <span className="font-semibold text-[#1D1D1F] tabular-nums-strict">
          ${displayVal.toLocaleString("es-AR")}
        </span>
      </div>

      {/* Borderless Apple Stocks SVG Chart */}
      <div className="relative w-full h-[120px] select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          onMouseLeave={() => setActivePoint(null)}
        >
          <defs>
            <linearGradient id="cupertinoArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0071E3" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0071E3" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal hairlines */}
          <line
            x1={paddingX}
            y1={paddingTop}
            x2={width - paddingX}
            y2={paddingTop}
            stroke="rgba(0,0,0,0.05)"
            strokeDasharray="2 3"
          />
          <line
            x1={paddingX}
            y1={height - paddingBottom}
            x2={width - paddingX}
            y2={height - paddingBottom}
            stroke="rgba(0,0,0,0.06)"
          />

          {/* Area fill under historical line */}
          {areaPath && <path d={areaPath} fill="url(#cupertinoArea)" />}

          {/* Historical line (Apple Blue) */}
          <path
            d={actualPath}
            fill="none"
            stroke="#0071E3"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Forecast dashed line (Warm Amber) */}
          {forecastPath && (
            <path
              d={forecastPath}
              fill="none"
              stroke="#D97706"
              strokeWidth="2.2"
              strokeDasharray="4 4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive nodes */}
          {data.map((point, i) => {
            const val =
              point.isForecast && point.predictedPrice
                ? point.predictedPrice
                : point.spotPrice;
            const cx = getX(i);
            const cy = getY(val);
            const isHovered = activePoint?.date === point.date;
            const isKeyNode = i === lastActualIdx || i === data.length - 1;

            return (
              <g
                key={point.date}
                className="cursor-pointer"
                onClick={() => setActivePoint(point)}
              >
                {isHovered && (
                  <line
                    x1={cx}
                    y1={paddingTop}
                    x2={cx}
                    y2={height - paddingBottom}
                    stroke="rgba(0,0,0,0.14)"
                    strokeWidth="1"
                  />
                )}
                {(isKeyNode || isHovered) && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 5 : 4}
                    fill={point.isForecast ? "#D97706" : "#0071E3"}
                    stroke="#F5F5F7"
                    strokeWidth="2"
                  />
                )}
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

      {/* Minimal X-axis labels */}
      <div className="flex items-center justify-between text-[10px] font-medium text-[#86868B] mt-0.5">
        <span>{data[0]?.displayDate}</span>
        {hasForecast ? (
          <>
            <span className="text-[#0071E3]">
              Spot · {actualPoints[lastActualIdx]?.displayDate}
            </span>
            <span className="text-[#B45309]">
              Est. · {data[data.length - 1]?.displayDate}
            </span>
          </>
        ) : (
          <span className="text-[#0071E3]">
            Última · {actualPoints[lastActualIdx]?.displayDate}
          </span>
        )}
      </div>
    </section>
  );
}
