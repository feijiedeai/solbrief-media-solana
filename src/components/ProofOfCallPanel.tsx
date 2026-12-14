"use client";

import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Fingerprint,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ConfirmedSignatureInfo } from "@solana/web3.js";
import type { AnalystBias, AnalyzedSolanaAsset } from "@/lib/alpha-signals";
import { formatRelativeTime, shortAddress } from "@/lib/formatters";
import { solscanAddressUrl, solscanTxUrl } from "@/lib/solana-rpc";

export interface PinnedProofStamp {
  mode: "onchain-devnet" | "ed25519-verified";
  signature: string;
  signer: string;
  symbol: string;
  bias: AnalystBias;
  sha256Hex: string;
  memoPayload: string;
  recentBlockhash: string;
  wireByteLength: number;
  createdAtIso: string;
  rpcEndpoint: string;
  note: string;
}

interface ProofOfCallPanelProps {
  asset: AnalyzedSolanaAsset;
  bias: AnalystBias;
  sha256Hex: string;
  snapshotMinuteUtc: string;
  activeAddress: string | null;
  signerSource: "wallet" | "burner" | "none";
  balanceSol: number | null;
  stamping: boolean;
  stampError: string | null;
  pinnedStamp: PinnedProofStamp | null;
  devnetFeed: ConfirmedSignatureInfo[];
  devnetFeedSource: "signer" | "memo-program";
  feedLoading: boolean;
  onActivateBurner: () => Promise<void>;
  onStampProofOfCall: () => Promise<void>;
  onRefreshFeed: () => Promise<void>;
}

export function ProofOfCallPanel({
  asset,
  bias,
  sha256Hex,
  snapshotMinuteUtc,
  activeAddress,
  signerSource,
  balanceSol,
  stamping,
  stampError,
  pinnedStamp,
  devnetFeed,
  devnetFeedSource,
  feedLoading,
  onActivateBurner,
  onStampProofOfCall,
  onRefreshFeed,
}: ProofOfCallPanelProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  const handleCopyHash = async () => {
    if (!sha256Hex) return;
    try {
      await navigator.clipboard.writeText(sha256Hex);
    } catch {
      // ignore clipboard restriction in headless mode
    }
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
  };

  return (
    <aside
      aria-label="On-Chain Proof-of-Call Solana Timestamp Registry"
      className="flex h-[672px] flex-col rounded-xl border border-indigo-500/25 bg-[#0D1229]/92 p-3 shadow-lg shadow-indigo-950/30 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-indigo-500/20">
        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <h2 className="text-[11.5px] font-bold uppercase tracking-[0.11em] text-slate-100 whitespace-nowrap">
            On-Chain Proof-of-Call
          </h2>
        </div>
        <span className="rounded-full border border-indigo-400/40 bg-indigo-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold text-indigo-200 whitespace-nowrap">
          SPL Memo v1
        </span>
      </div>

      {/* Live Web Crypto SHA-256 Digest Card */}
      <div className="mt-2.5 rounded-lg border border-indigo-500/25 bg-[#090D20] p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300 whitespace-nowrap">
            <Fingerprint className="h-3 w-3 text-pink-400" />
            Live SHA-256 Thesis Hash
          </span>
          <button
            type="button"
            onClick={handleCopyHash}
            className="inline-flex items-center gap-1 rounded border border-indigo-500/30 bg-[#131936] px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300 hover:text-white whitespace-nowrap"
          >
            {copiedHash ? (
              <>
                <Check className="h-2.5 w-2.5 text-sky-300" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-2.5 w-2.5" />
                Copy
              </>
            )}
          </button>
        </div>

        <div
          data-testid="live-sha256-hash"
          className="mt-1.5 break-all rounded bg-[#050814] px-2 py-1.5 font-mono text-[10px] leading-snug text-indigo-200"
        >
          {sha256Hex || "Computing Web Crypto SHA-256…"}
        </div>

        <div className="mt-1.5 flex items-center justify-between font-mono text-[9.5px] text-slate-400">
          <span className="whitespace-nowrap">
            {asset.symbol} · {bias.split(" ")[0]}
          </span>
          <span className="whitespace-nowrap">{snapshotMinuteUtc}</span>
        </div>
      </div>

      {/* Signer / Judge Burner Strip */}
      <div className="mt-2 rounded-lg border border-indigo-500/20 bg-[#111735]/85 px-2.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <KeyRound className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
            <span className="text-[11px] font-bold text-slate-200 whitespace-nowrap">
              {signerSource === "wallet"
                ? "Connected Wallet"
                : signerSource === "burner"
                ? "Judge Burner Active"
                : "No Signer Active"}
            </span>
          </div>
          {signerSource === "none" ? (
            <button
              type="button"
              data-testid="panel-activate-burner"
              onClick={onActivateBurner}
              className="rounded border border-sky-400/50 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap"
            >
              Activate Burner
            </button>
          ) : (
            <span className="font-mono text-[10.5px] font-bold text-sky-300 whitespace-nowrap">
              {balanceSol !== null ? `${balanceSol.toFixed(4)} SOL` : "… SOL"}
            </span>
          )}
        </div>
        {activeAddress ? (
          <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-400">
            <a
              href={solscanAddressUrl(activeAddress)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-indigo-300 hover:text-sky-300"
            >
              {shortAddress(activeAddress, 6, 6)}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
            <span className="whitespace-nowrap">Solana Devnet</span>
          </div>
        ) : (
          <p className="mt-1 text-[10.5px] text-slate-400">
            Click below to auto-activate an ephemeral session Judge Burner &amp; anchor your call.
          </p>
        )}
      </div>

      {/* Primary Stamp CTA */}
      <button
        type="button"
        data-testid="btn-stamp-proof"
        disabled={stamping || !sha256Hex}
        onClick={onStampProofOfCall}
        className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-pink-400/60 bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-pink-600 px-3 py-2.5 text-[12px] font-extrabold text-white shadow-lg shadow-pink-950/35 transition hover:brightness-110 disabled:opacity-60 whitespace-nowrap"
      >
        <Sparkles className="h-4 w-4 shrink-0" />
        {stamping
          ? "Signing & Anchoring on Devnet…"
          : "Stamp Proof-of-Call on Solana"}
      </button>

      {stampError ? (
        <div className="mt-2 rounded-lg border border-pink-500/40 bg-pink-500/15 px-2.5 py-1.5 text-[10.5px] text-pink-200">
          {stampError}
        </div>
      ) : null}

      {/* Pinned Verified Proof-of-Call Stamp */}
      {pinnedStamp ? (
        <div
          data-testid="verified-proof-stamp"
          className="mt-2.5 rounded-lg border border-sky-400/65 bg-gradient-to-br from-sky-500/15 via-indigo-500/15 to-pink-500/10 p-2.5 shadow-md shadow-sky-950/40"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-sky-200 whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
              Verified Proof-of-Call Stamp
            </span>
            <span className="rounded-full border border-sky-400/60 bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-100 whitespace-nowrap">
              {pinnedStamp.mode === "onchain-devnet"
                ? "ON-CHAIN FINALIZED"
                : "ED25519 VERIFIED"}
            </span>
          </div>

          <div className="mt-1.5 space-y-1 font-mono text-[10px]">
            <div className="flex items-center justify-between gap-2 text-slate-200">
              <span className="text-slate-400">Sig:</span>
              <a
                href={solscanTxUrl(pinnedStamp.signature)}
                target="_blank"
                rel="noreferrer"
                data-testid="pinned-solscan-link"
                className="inline-flex items-center gap-1 font-bold text-sky-300 hover:underline"
              >
                {shortAddress(pinnedStamp.signature, 8, 8)}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-300">
              <span className="text-slate-400">Blockhash:</span>
              <span>{shortAddress(pinnedStamp.recentBlockhash, 8, 6)}</span>
            </div>
            <div className="rounded bg-[#060914]/90 px-1.5 py-1 text-[9.5px] text-indigo-200 break-all">
              {pinnedStamp.memoPayload}
            </div>
            <p className="font-sans text-[10px] leading-snug text-slate-300">
              {pinnedStamp.note}
            </p>
          </div>
        </div>
      ) : null}

      {/* Live Devnet Timestamp Registry Feed */}
      <div className="mt-2.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-indigo-500/20 bg-[#090D20]">
        <div className="flex items-center justify-between border-b border-indigo-500/20 px-2.5 py-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap">
            {devnetFeedSource === "signer"
              ? "Signer Devnet Receipts"
              : "Live Devnet Memo Registry"}
          </span>
          <button
            type="button"
            onClick={onRefreshFeed}
            className="inline-flex items-center gap-1 font-mono text-[9.5px] text-sky-300 hover:text-white"
          >
            <RefreshCw
              className={`h-2.5 w-2.5 ${feedLoading ? "animate-spin" : ""}`}
            />
            Sync
          </button>
        </div>

        <div className="flex-1 divide-y divide-indigo-500/15 overflow-y-auto px-2 py-1">
          {devnetFeed.length === 0 ? (
            <div className="py-6 text-center font-mono text-[10px] text-slate-500">
              {feedLoading
                ? "Fetching live Solana Devnet signatures…"
                : "No recent Devnet signatures loaded yet."}
            </div>
          ) : (
            devnetFeed.map((item) => (
              <div
                key={item.signature}
                className="flex items-center justify-between gap-2 py-1.5 font-mono text-[10px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-sky-500/20 px-1 py-0.2 text-[8.5px] font-bold text-sky-300 whitespace-nowrap">
                      FINALIZED
                    </span>
                    <span className="truncate text-slate-200">
                      {shortAddress(item.signature, 6, 6)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[9.5px] text-slate-400">
                    Slot #{item.slot.toLocaleString("en-US")} ·{" "}
                    {formatRelativeTime(item.blockTime)}
                  </div>
                </div>
                <a
                  href={solscanTxUrl(item.signature)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-indigo-500/30 bg-[#131936] px-1.5 py-0.5 text-[9.5px] font-bold text-sky-300 hover:border-sky-400 hover:text-white whitespace-nowrap"
                >
                  Solscan
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
