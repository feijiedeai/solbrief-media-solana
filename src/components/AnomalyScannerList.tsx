"use client";

import React from "react";
import { Activity, Flame, TrendingUp, Zap } from "lucide-react";
import type {
  AnalyzedSolanaAsset,
  ScannerSortKey,
  SignalLabel,
} from "@/lib/alpha-signals";
import {
  formatSignedPct,
  formatSignedZ,
  formatUsdPrice,
} from "@/lib/formatters";

interface AnomalyScannerListProps {
  assets: AnalyzedSolanaAsset[];
  selectedAssetId: string;
  sortBy: ScannerSortKey;
  onChangeSort: (sort: ScannerSortKey) => void;
  onSelectAsset: (asset: AnalyzedSolanaAsset) => void;
}

function signalBadgeClass(label: SignalLabel): string {
  switch (label) {
    case "LONG-TAIL BREAKOUT":
      return "border-pink-400/55 bg-pink-500/20 text-pink-200";
    case "STEALTH ACCUMULATION":
      return "border-sky-400/55 bg-sky-500/15 text-sky-200";
    case "OVERHEATED":
      return "border-amber-400/55 bg-amber-500/20 text-amber-200";
    case "MEAN REVERSION":
      return "border-indigo-400/50 bg-indigo-500/20 text-indigo-200";
  }
}

function shortSignal(label: SignalLabel): string {
  switch (label) {
    case "LONG-TAIL BREAKOUT":
      return "BREAKOUT";
    case "STEALTH ACCUMULATION":
      return "ACCUMULATE";
    case "OVERHEATED":
      return "OVERHEATED";
    case "MEAN REVERSION":
      return "REVERSION";
  }
}

function MiniSparkline({
  points,
  positive,
}: {
  points: number[];
  positive: boolean;
}) {
  if (points.length < 2) return null;
  const w = 62;
  const h = 22;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = Math.max(1, Math.floor(points.length / 28));
  const sampled = points.filter((_, idx) => idx % step === 0 || idx === points.length - 1);

  const d = sampled
    .map((p, i) => {
      const x = (i / Math.max(1, sampled.length - 1)) * w;
      const y = h - 2 - ((p - min) / span) * (h - 4);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={positive ? "#38BDF8" : "#EC4899"}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AnomalyScannerList({
  assets,
  selectedAssetId,
  sortBy,
  onChangeSort,
  onSelectAsset,
}: AnomalyScannerListProps) {
  return (
    <aside
      aria-label="Long-Tail Anomaly and Turnover Scanner"
      className="flex h-[672px] flex-col rounded-xl border border-indigo-500/25 bg-[#0D1229]/92 shadow-lg shadow-indigo-950/30"
    >
      {/* Header + Sort Tabs */}
      <div className="border-b border-indigo-500/20 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Activity className="h-3.5 w-3.5 shrink-0 text-pink-400" />
            <h2 className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-100 whitespace-nowrap">
              Long-Tail Anomaly Scanner
            </h2>
          </div>
          <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap">
            {assets.length} assets
          </span>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1">
          <button
            type="button"
            data-testid="sort-zscore"
            onClick={() => onChangeSort("zscore")}
            className={`inline-flex items-center justify-center gap-1 rounded-md border px-1.5 py-1 text-[10.5px] font-bold transition whitespace-nowrap ${
              sortBy === "zscore"
                ? "border-pink-400/65 bg-pink-500/20 text-pink-100"
                : "border-indigo-500/20 bg-[#131936] text-slate-300 hover:border-indigo-400/45"
            }`}
          >
            <Flame className="h-3 w-3 text-pink-400" />
            Z-Score
          </button>
          <button
            type="button"
            data-testid="sort-conviction"
            onClick={() => onChangeSort("conviction")}
            className={`inline-flex items-center justify-center gap-1 rounded-md border px-1.5 py-1 text-[10.5px] font-bold transition whitespace-nowrap ${
              sortBy === "conviction"
                ? "border-sky-400/65 bg-sky-500/20 text-sky-100"
                : "border-indigo-500/20 bg-[#131936] text-slate-300 hover:border-indigo-400/45"
            }`}
          >
            <Zap className="h-3 w-3 text-sky-400" />
            Conviction
          </button>
          <button
            type="button"
            data-testid="sort-momentum"
            onClick={() => onChangeSort("momentum24h")}
            className={`inline-flex items-center justify-center gap-1 rounded-md border px-1.5 py-1 text-[10.5px] font-bold transition whitespace-nowrap ${
              sortBy === "momentum24h"
                ? "border-indigo-400/65 bg-indigo-500/25 text-indigo-100"
                : "border-indigo-500/20 bg-[#131936] text-slate-300 hover:border-indigo-400/45"
            }`}
          >
            <TrendingUp className="h-3 w-3 text-indigo-300" />
            24h Mom
          </button>
        </div>
      </div>

      {/* Scrollable Asset Rows */}
      <div className="flex-1 divide-y divide-indigo-500/15 overflow-y-auto px-2 py-1">
        {assets.map((asset, index) => {
          const isSelected = asset.id === selectedAssetId;
          const zFillPct = Math.max(
            6,
            Math.min(100, ((asset.turnoverZScore + 1.4) / 4.0) * 100)
          );

          return (
            <button
              key={asset.id}
              type="button"
              data-testid={`scanner-row-${asset.symbol.toLowerCase()}`}
              data-row-index={index}
              onClick={() => onSelectAsset(asset)}
              className={`group flex w-full flex-col gap-1.5 rounded-lg px-2.5 py-2 text-left transition ${
                isSelected
                  ? "bg-gradient-to-r from-indigo-500/25 via-sky-500/15 to-transparent ring-1 ring-inset ring-sky-400/60"
                  : "hover:bg-[#141C3D]/85"
              }`}
            >
              {/* Top line: Rank + Symbol + Sector + Signal + Price */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-4 font-mono text-[10px] font-bold text-slate-500">
                    {index + 1}
                  </span>
                  <span className="text-[13px] font-extrabold text-white whitespace-nowrap">
                    {asset.symbol}
                  </span>
                  <span className="truncate text-[10.5px] text-slate-400 max-w-[82px]">
                    {asset.name}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.2 font-mono text-[9px] font-bold whitespace-nowrap ${signalBadgeClass(
                      asset.signalLabel
                    )}`}
                  >
                    {shortSignal(asset.signalLabel)}
                  </span>
                </div>
                <span className="font-mono text-[12px] font-bold text-slate-100 whitespace-nowrap">
                  {formatUsdPrice(asset.spotPrice)}
                </span>
              </div>

              {/* Middle line: 1h / 24h / 7d + 7d SVG Sparkline */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[10px] whitespace-nowrap">
                  <span
                    className={
                      asset.change1h >= 0 ? "text-sky-300" : "text-pink-400"
                    }
                  >
                    1h {formatSignedPct(asset.change1h, 1)}
                  </span>
                  <span
                    className={
                      asset.change24h >= 0
                        ? "font-bold text-sky-300"
                        : "font-bold text-pink-400"
                    }
                  >
                    24h {formatSignedPct(asset.change24h, 1)}
                  </span>
                  <span
                    className={
                      asset.change7d >= 0 ? "text-indigo-200" : "text-slate-400"
                    }
                  >
                    7d {formatSignedPct(asset.change7d, 1)}
                  </span>
                </div>
                <MiniSparkline
                  points={asset.sparkline7d}
                  positive={asset.change7d >= 0}
                />
              </div>

              {/* Bottom line: Vol/MCap Z-Score Anomaly Bar + Conviction */}
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full ${
                      asset.turnoverZScore >= 0.75
                        ? "bg-gradient-to-r from-indigo-500 via-sky-400 to-pink-500"
                        : "bg-gradient-to-r from-indigo-600 to-sky-400"
                    }`}
                    style={{ width: `${zFillPct}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] font-bold text-pink-300 whitespace-nowrap">
                  Z {formatSignedZ(asset.turnoverZScore)}
                </span>
                <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap">
                  {(asset.turnoverRatio * 100).toFixed(0)}%
                </span>
                <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-sky-200 whitespace-nowrap">
                  {asset.convictionScore}pt
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
