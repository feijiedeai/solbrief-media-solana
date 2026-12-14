"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import type {
  AnalystBias,
  AnalyzedSolanaAsset,
  SectorRotationSummary,
} from "@/lib/alpha-signals";
import { generateMarkdownNewsletterBrief } from "@/lib/formatters";
import {
  POSTER_HEIGHT,
  POSTER_WIDTH,
  renderResearchCardCanvas,
} from "@/lib/poster-canvas";
import {
  MAX_SOLANA_PACKET_BYTES,
  type CompiledProofTransaction,
} from "@/lib/solana-tx";
import type { ThesisSnapshotPayload } from "@/lib/thesis-hash";

interface ResearchCardStudioProps {
  asset: AnalyzedSolanaAsset;
  sectorSummary?: SectorRotationSummary;
  bias: AnalystBias;
  onChangeBias: (bias: AnalystBias) => void;
  analystNote: string;
  onChangeAnalystNote: (note: string) => void;
  sha256Hex: string;
  thesisPayload: ThesisSnapshotPayload;
  snapshotMinuteUtc: string;
  stampedSignature?: string | null;
  compiledTx: CompiledProofTransaction | null;
  txCompiling: boolean;
  onRequestCompileTx: () => Promise<void>;
}

const BIAS_OPTIONS: AnalystBias[] = [
  "BULLISH THESIS",
  "NEUTRAL WATCH",
  "MEAN REVERSION",
];

export function ResearchCardStudio({
  asset,
  sectorSummary,
  bias,
  onChangeBias,
  analystNote,
  onChangeAnalystNote,
  sha256Hex,
  thesisPayload,
  snapshotMinuteUtc,
  stampedSignature,
  compiledTx,
  txCompiling,
  onRequestCompileTx,
}: ResearchCardStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [downloadedFeedback, setDownloadedFeedback] = useState(false);
  const [copiedMdFeedback, setCopiedMdFeedback] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"json" | "wire">("json");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      renderResearchCardCanvas(canvas, {
        asset,
        sectorSummary,
        bias,
        analystNote,
        sha256Hex,
        snapshotMinuteUtc,
        stampedSignature,
      });
    };

    draw();
    if (typeof document !== "undefined" && document.fonts?.ready) {
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (!cancelled) draw();
      });
      return () => {
        cancelled = true;
      };
    }
  }, [
    asset,
    sectorSummary,
    bias,
    analystNote,
    sha256Hex,
    snapshotMinuteUtc,
    stampedSignature,
  ]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `solbrief-${asset.symbol.toLowerCase()}-research-card.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloadedFeedback(true);
    setTimeout(() => setDownloadedFeedback(false), 2600);
  };

  const handleCopyMarkdown = async () => {
    const md = generateMarkdownNewsletterBrief({
      asset,
      sectorSummary,
      bias,
      analystNote,
      sha256Hex,
      snapshotMinuteUtc,
      solanaSignature: stampedSignature ?? undefined,
    });
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      const el = document.createElement("textarea");
      el.value = md;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedMdFeedback(true);
    setTimeout(() => setCopiedMdFeedback(false), 2600);
  };

  const handleToggleInspector = async () => {
    const nextOpen = !inspectorOpen;
    setInspectorOpen(nextOpen);
    if (nextOpen && !compiledTx) {
      await onRequestCompileTx();
    }
  };

  const handleSwitchInspectorTab = async (tab: "json" | "wire") => {
    setInspectorTab(tab);
    if (tab === "wire" && !compiledTx) {
      await onRequestCompileTx();
    }
  };

  return (
    <section
      aria-label="Shareable Research Card and Media Generator"
      className="flex h-[672px] flex-col rounded-xl border border-indigo-500/25 bg-[#0D1229]/92 p-3 shadow-lg shadow-indigo-950/30 overflow-hidden"
    >
      {/* Studio Header + Bias Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-500/20">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <h2 className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-100 whitespace-nowrap">
            Shareable Research Card Studio
          </h2>
          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-200 whitespace-nowrap">
            1200×675 HD
          </span>
        </div>

        <div className="flex items-center gap-1">
          {BIAS_OPTIONS.map((opt) => {
            const active = bias === opt;
            const labelShort =
              opt === "BULLISH THESIS"
                ? "BULLISH"
                : opt === "NEUTRAL WATCH"
                ? "NEUTRAL"
                : "MEAN REV";
            return (
              <button
                key={opt}
                type="button"
                data-testid={`bias-${labelShort.toLowerCase().replace(/\s+/g, "-")}`}
                onClick={() => onChangeBias(opt)}
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold transition whitespace-nowrap ${
                  active
                    ? opt === "BULLISH THESIS"
                      ? "border-sky-400/75 bg-sky-500/25 text-sky-100"
                      : opt === "MEAN REVERSION"
                      ? "border-pink-400/75 bg-pink-500/25 text-pink-100"
                      : "border-indigo-400/75 bg-indigo-500/30 text-indigo-100"
                    : "border-indigo-500/20 bg-[#131936] text-slate-400 hover:text-slate-100"
                }`}
              >
                {labelShort}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Analyst One-Line Thesis Input */}
      <div className="mt-2 flex items-center gap-2">
        <label
          htmlFor="solbrief-analyst-note"
          className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300 whitespace-nowrap"
        >
          Desk Call:
        </label>
        <input
          id="solbrief-analyst-note"
          data-testid="analyst-note-input"
          type="text"
          value={analystNote}
          maxLength={140}
          onChange={(e) => onChangeAnalystNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === " ") e.stopPropagation();
          }}
          placeholder="Add a concise 1-line analyst takeaway rendered live onto the PNG poster..."
          className="flex-1 rounded-lg border border-indigo-500/30 bg-[#090D20] px-2.5 py-1.5 text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
      </div>

      {/* Live 1200x675 Canvas Preview Frame */}
      <div className="mt-2.5 flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
        <div
          className={`relative mx-auto w-full shrink-0 overflow-hidden rounded-xl border border-sky-400/30 bg-[#070A18] shadow-xl shadow-indigo-950/60 transition-all ${
            inspectorOpen ? "max-w-[440px]" : "max-w-full"
          }`}
        >
          <canvas
            ref={canvasRef}
            width={POSTER_WIDTH}
            height={POSTER_HEIGHT}
            data-testid="research-card-canvas"
            className="block w-full h-auto aspect-[16/9]"
          />
        </div>

        {/* 3 Real Media Export Buttons */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            data-testid="btn-download-png"
            onClick={handleDownloadPng}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/60 bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500 px-2.5 py-2 text-[11.5px] font-bold text-white shadow-md shadow-indigo-950/40 transition hover:brightness-110 whitespace-nowrap"
          >
            {downloadedFeedback ? (
              <>
                <Check className="h-3.5 w-3.5 text-sky-100" />
                PNG Downloaded!
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Download 1200×675 PNG
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="btn-copy-markdown"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-400/45 bg-[#141C3D] px-2.5 py-2 text-[11.5px] font-bold text-sky-100 transition hover:border-sky-400/70 hover:bg-[#19234B] whitespace-nowrap"
          >
            {copiedMdFeedback ? (
              <>
                <Check className="h-3.5 w-3.5 text-sky-300" />
                Copied!
              </>
            ) : (
              <>
                <FileText className="h-3.5 w-3.5 text-sky-400" />
                Copy Markdown Brief
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="btn-inspect-embed"
            onClick={handleToggleInspector}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11.5px] font-bold transition whitespace-nowrap ${
              inspectorOpen
                ? "border-pink-400/70 bg-pink-500/20 text-pink-100"
                : "border-indigo-500/35 bg-[#111735] text-slate-200 hover:border-indigo-400/60 hover:text-white"
            }`}
          >
            <Code2 className="h-3.5 w-3.5 text-pink-400" />
            {inspectorOpen ? "Hide Inspector" : "Inspect Embed / JSON"}
          </button>
        </div>

        {/* Inline Safe-Area Inspector (Never overlaps top navbar!) */}
        {inspectorOpen ? (
          <div
            data-testid="embed-wire-inspector"
            className="rounded-lg border border-indigo-400/35 bg-[#090D20] p-2.5 text-[11px]"
          >
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-indigo-500/20 pb-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="inspector-tab-json"
                  onClick={() => handleSwitchInspectorTab("json")}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10.5px] font-bold ${
                    inspectorTab === "json"
                      ? "bg-indigo-500/30 text-sky-200 border border-indigo-400/50"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Copy className="h-3 w-3" />
                  Thesis JSON &amp; Embed
                </button>
                <button
                  type="button"
                  data-testid="inspector-tab-wire"
                  onClick={() => handleSwitchInspectorTab("wire")}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10.5px] font-bold ${
                    inspectorTab === "wire"
                      ? "bg-pink-500/25 text-pink-200 border border-pink-400/50"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Terminal className="h-3 w-3" />
                  Solana Tx Wire Bytes
                </button>
              </div>
              <button
                type="button"
                aria-label="Close inspector"
                onClick={() => setInspectorOpen(false)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {inspectorTab === "json" ? (
              <pre className="max-h-[120px] overflow-auto rounded bg-[#060914] p-2 font-mono text-[10px] leading-relaxed text-sky-200">
                {JSON.stringify(
                  {
                    ...thesisPayload,
                    sha256: sha256Hex,
                    attribution: "Data by CoinGecko API",
                  },
                  null,
                  2
                )}
              </pre>
            ) : txCompiling ? (
              <div className="py-4 text-center font-mono text-[10.5px] text-sky-300">
                Compiling 3-instruction Solana Devnet wire transaction…
              </div>
            ) : compiledTx ? (
              <div className="space-y-1.5 font-mono text-[10px]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                  <span>
                    Packet:{" "}
                    <strong className="text-sky-300">
                      {compiledTx.wireByteLength} / {MAX_SOLANA_PACKET_BYTES} B
                    </strong>
                  </span>
                  <span>
                    Blockhash:{" "}
                    <strong className="text-indigo-300">
                      {compiledTx.recentBlockhash.slice(0, 14)}…
                    </strong>
                  </span>
                  <span className="text-pink-300 font-bold">
                    3 Instructions (CU Limit + CU Price + SPL Memo)
                  </span>
                </div>
                <div className="rounded bg-[#060914] px-2 py-1 text-sky-200 break-all">
                  <span className="text-slate-500">MEMO: </span>
                  {compiledTx.memoPayload}
                </div>
                <div className="rounded bg-[#060914] px-2 py-1 text-slate-300 break-all">
                  <span className="text-slate-500">HEX: </span>
                  {compiledTx.hexHeaderPreview}
                </div>
                <div className="max-h-[44px] overflow-auto rounded bg-[#060914] px-2 py-1 text-indigo-300 break-all">
                  <span className="text-slate-500">B64: </span>
                  {compiledTx.base64Wire}
                </div>
              </div>
            ) : (
              <div className="py-3 text-center font-mono text-[10.5px] text-slate-400">
                Click again to compile against live Devnet blockhash.
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-indigo-500/20 bg-[#0A0F24] px-3 py-2 text-[10.5px]">
            <div>
              <div className="font-mono text-[9.5px] uppercase text-slate-400 whitespace-nowrap">
                Momentum Accel
              </div>
              <div className="font-mono text-[12px] font-bold text-sky-300 whitespace-nowrap">
                {asset.momentumAcceleration >= 0 ? "+" : ""}
                {asset.momentumAcceleration.toFixed(2)}%/hr
              </div>
            </div>
            <div>
              <div className="font-mono text-[9.5px] uppercase text-slate-400 whitespace-nowrap">
                7d Corridor
              </div>
              <div className="font-mono text-[12px] font-bold text-indigo-200 whitespace-nowrap">
                {asset.rangePositionPct.toFixed(1)}% pos
              </div>
            </div>
            <div>
              <div className="font-mono text-[9.5px] uppercase text-slate-400 whitespace-nowrap">
                Signal Regime
              </div>
              <div className="font-mono text-[11.5px] font-bold text-pink-300 truncate">
                {asset.signalLabel}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
