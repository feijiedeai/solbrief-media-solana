import type { AnalystBias, AnalyzedSolanaAsset } from "./alpha-signals";

export interface ThesisSnapshotPayload {
  schema: "solbrief.thesis.v1";
  symbol: string;
  coinId: string;
  sector: string;
  bias: AnalystBias;
  spotPriceUsd: number;
  turnoverZScore: number;
  rangePositionPct: number;
  convictionScore: number;
  signalLabel: string;
  analystNote: string;
  /** Minute-bucketed UTC ISO string so the hash is stable while typing and reproducible */
  snapshotMinuteUtc: string;
}

export function buildCanonicalThesisPayload(params: {
  asset: AnalyzedSolanaAsset;
  bias: AnalystBias;
  analystNote: string;
  snapshotMinuteUtc: string;
}): ThesisSnapshotPayload {
  return {
    schema: "solbrief.thesis.v1",
    symbol: params.asset.symbol.toUpperCase(),
    coinId: params.asset.id,
    sector: params.asset.sector,
    bias: params.bias,
    spotPriceUsd: Number(params.asset.spotPrice.toPrecision(8)),
    turnoverZScore: Number(params.asset.turnoverZScore.toFixed(2)),
    rangePositionPct: Number(params.asset.rangePositionPct.toFixed(1)),
    convictionScore: Math.round(params.asset.convictionScore),
    signalLabel: params.asset.signalLabel,
    analystNote: params.analystNote.trim(),
    snapshotMinuteUtc: params.snapshotMinuteUtc,
  };
}

export function serializeCanonicalThesis(payload: ThesisSnapshotPayload): string {
  // Deterministic key order JSON string for verifiable SHA-256 hashing
  return JSON.stringify({
    schema: payload.schema,
    symbol: payload.symbol,
    coinId: payload.coinId,
    sector: payload.sector,
    bias: payload.bias,
    spotPriceUsd: payload.spotPriceUsd,
    turnoverZScore: payload.turnoverZScore,
    rangePositionPct: payload.rangePositionPct,
    convictionScore: payload.convictionScore,
    signalLabel: payload.signalLabel,
    analystNote: payload.analystNote,
    snapshotMinuteUtc: payload.snapshotMinuteUtc,
  });
}

/**
 * Computes a genuine SHA-256 hex digest using the standard Web Crypto API
 * (works identically in browsers and Node.js 20+).
 */
export async function computeThesisSha256Hex(
  payload: ThesisSnapshotPayload
): Promise<string> {
  const canonical = serializeCanonicalThesis(payload);
  const bytes = new TextEncoder().encode(canonical);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Web Crypto subtle.digest is unavailable in this runtime");
  }
  const digest = await subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function formatUtcMinuteBucket(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 16) + "Z";
  }
  return date.toISOString().slice(0, 16) + "Z";
}
