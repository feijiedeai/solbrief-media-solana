"use client";

import React from "react";
import { Flame, Layers, Sparkles, TrendingUp } from "lucide-react";
import type {
  SectorRotationSummary,
  SolanaSector,
} from "@/lib/alpha-signals";
import { formatCompactUsd, formatSignedPct } from "@/lib/formatters";

interface SectorRotationStripProps {
  sectors: SectorRotationSummary[];
  activeSector: SolanaSector | "ALL";
  onSelectSector: (sector: SolanaSector | "ALL") => void;
  totalAssets: number;
}

function sectorAccent(sector: SolanaSector) {
  switch (sector) {
    case "DeFi":
      return {
        ring: "border-indigo-400/60 bg-indigo-500/15",
        badge: "text-indigo-200 bg-indigo-500/20 border-indigo-400/40",
        bar: "from-indigo-500 to-sky-400",
      };
    case "Infra & Staking":
      return {
        ring: "border-sky-400/60 bg-sky-500/15",
        badge: "text-sky-200 bg-sky-500/20 border-sky-400/40",
        bar: "from-sky-400 to-indigo-400",
      };
    case "DePIN & AI":
      return {
        ring: "border-fuchsia-400/60 bg-fuchsia-500/15",
        badge: "text-fuchsia-200 bg-fuchsia-500/20 border-fuchsia-400/40",
        bar: "from-indigo-400 to-pink-500",
      };
    case "Consumer & Meme":
      return {
        ring: "border-pink-400/60 bg-pink-500/15",
        badge: "text-pink-200 bg-pink-500/20 border-pink-400/40",
        bar: "from-pink-500 to-sky-400",
      };
  }
}

export function SectorRotationStrip({
  sectors,
  activeSector,
  onSelectSector,
  totalAssets,
}: SectorRotationStripProps) {
  return (
    <section
      aria-label="Solana Ecosystem Sector Rotation Strip"
      className="w-full rounded-xl border border-indigo-500/20 bg-[#0D1229]/90 px-3 py-2.5 shadow-lg shadow-indigo-950/30"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-200 whitespace-nowrap">
            Solana Ecosystem Sector Rotation Strip
          </h2>
          <span className="hidden sm:inline-block text-[11px] text-slate-400 whitespace-nowrap">
            · Cap-weighted 24h/7d momentum &amp; turnover across {totalAssets} volatile assets
          </span>
        </div>
        <button
          type="button"
          data-testid="sector-filter-all"
          onClick={() => onSelectSector("ALL")}
          className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold transition whitespace-nowrap ${
            activeSector === "ALL"
              ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
              : "border-indigo-500/25 bg-[#131936] text-slate-300 hover:border-indigo-400/50 hover:text-white"
          }`}
        >
          All Sectors ({totalAssets})
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {sectors.map((sec) => {
          const isSelected = activeSector === sec.sector;
          const accent = sectorAccent(sec.sector);
          const pos24 = sec.capWeighted24h >= 0;
          const pos7d = sec.capWeighted7d >= 0;

          return (
            <button
              key={sec.sector}
              type="button"
              data-testid={`sector-card-${sec.sector.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              onClick={() =>
                onSelectSector(isSelected ? "ALL" : sec.sector)
              }
              className={`group relative flex flex-col justify-between rounded-lg border px-3 py-2 text-left transition ${
                isSelected
                  ? `${accent.ring} shadow-md shadow-indigo-950/40`
                  : "border-indigo-500/20 bg-[#111735]/85 hover:border-sky-400/45 hover:bg-[#151D40]"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[12px] font-bold text-white whitespace-nowrap truncate">
                    {sec.sector}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap">
                    ({sec.tokenCount})
                  </span>
                </div>
                {sec.isLeading ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-pink-400/60 bg-pink-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-pink-200 whitespace-nowrap">
                    <Flame className="h-2.5 w-2.5 text-pink-400" />
                    LEADING
                  </span>
                ) : (
                  <span className="font-mono text-[10px] font-semibold text-sky-300 whitespace-nowrap">
                    {sec.volumeSharePct.toFixed(1)}% vol
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-[11px]">
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <span className={pos24 ? "text-sky-300 font-bold" : "text-pink-400 font-bold"}>
                    24h {formatSignedPct(sec.capWeighted24h, 1)}
                  </span>
                  <span className={pos7d ? "text-indigo-200" : "text-slate-400"}>
                    7d {formatSignedPct(sec.capWeighted7d, 1)}
                  </span>
                </div>
                <span className="text-[10.5px] text-slate-300 whitespace-nowrap">
                  Turn {(sec.avgTurnoverRatio * 100).toFixed(1)}%
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${accent.bar}`}
                    style={{
                      width: `${Math.max(8, Math.min(100, sec.volumeSharePct * 1.6))}%`,
                    }}
                  />
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                  {sec.isLeading ? (
                    <Sparkles className="h-2.5 w-2.5 text-sky-400" />
                  ) : (
                    <TrendingUp className="h-2.5 w-2.5 text-indigo-400" />
                  )}
                  {sec.topAlphaSymbol} · {formatCompactUsd(sec.totalVolume24h)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
