import { describe, expect, it } from "vitest";
import { Keypair } from "@solana/web3.js";
import {
  clearCoinGeckoMediaCache,
  getSolanaEcosystemAnalytics,
} from "@/lib/coingecko-media";
import { DevnetFallbackRpc, solanaDevnetRpc } from "@/lib/solana-rpc";
import {
  buildProofOfCallTransaction,
  MAX_SOLANA_PACKET_BYTES,
  signAndVerifyProofOfCall,
  SPL_MEMO_PROGRAM_ID,
} from "@/lib/solana-tx";
import {
  buildCanonicalThesisPayload,
  computeThesisSha256Hex,
  formatUtcMinuteBucket,
} from "@/lib/thesis-hash";

describe("SolBrief Studio — Live CoinGecko & Solana Devnet Integration", () => {
  it("fetches 16-20 volatile Solana assets from CoinGecko and serves 120s memory cache on repeat calls", async () => {
    clearCoinGeckoMediaCache();
    const first = await getSolanaEcosystemAnalytics();
    expect(first.snapshot.assets.length).toBeGreaterThanOrEqual(16);
    expect(first.snapshot.assets.length).toBeLessThanOrEqual(20);
    expect(first.cacheTtlSeconds).toBe(120);

    // Zero pure stablecoins in output
    const symbols = new Set(first.snapshot.assets.map((a) => a.symbol));
    expect(symbols.has("USDC")).toBe(false);
    expect(symbols.has("USDT")).toBe(false);
    expect(symbols.has("PYUSD")).toBe(false);
    expect(symbols.has("USDS")).toBe(false);

    // Second call hits 120s in-memory cache immediately
    if (first.source === "coingecko-live") {
      const second = await getSolanaEcosystemAnalytics();
      expect(second.source).toBe("coingecko-cache");
      expect(second.snapshot.assets.length).toBe(first.snapshot.assets.length);
    }
  });

  it("builds, signs, and cryptographically verifies a 3-instruction Proof-of-Call tx against live Solana Devnet blockhash", async () => {
    const [{ blockhash }, market] = await Promise.all([
      solanaDevnetRpc.getLatestBlockhash(),
      getSolanaEcosystemAnalytics(),
    ]);
    expect(blockhash.length).toBeGreaterThan(20);

    const topAsset = market.snapshot.assets[0];
    const bucket = formatUtcMinuteBucket(market.fetchedAt);
    const payload = buildCanonicalThesisPayload({
      asset: topAsset,
      bias: "BULLISH THESIS",
      analystNote: "Automated live Devnet verification call",
      snapshotMinuteUtc: bucket,
    });
    const sha256Hex = await computeThesisSha256Hex(payload);

    const burner = Keypair.generate();
    const compiled = buildProofOfCallTransaction({
      feePayer: burner.publicKey,
      recentBlockhash: blockhash,
      memoInput: {
        symbol: topAsset.symbol,
        bias: "BULLISH THESIS",
        spotPrice: topAsset.spotPrice,
        turnoverZScore: topAsset.turnoverZScore,
        convictionScore: topAsset.convictionScore,
        sha256Hex,
      },
    });

    expect(compiled.wireByteLength).toBeGreaterThan(150);
    expect(compiled.wireByteLength).toBeLessThan(MAX_SOLANA_PACKET_BYTES);
    expect(compiled.programIds.length).toBe(3);
    expect(compiled.programIds[2]).toBe(SPL_MEMO_PROGRAM_ID.toBase58());
    expect(compiled.memoPayload).toContain(`solbrief:v1|sym=${topAsset.symbol}`);
    expect(compiled.memoPayload).toContain(`sha256=${sha256Hex.slice(0, 16)}`);

    const verified = signAndVerifyProofOfCall(compiled, burner);
    expect(verified.verified).toBe(true);
    expect(verified.signature.length).toBeGreaterThan(60);
    expect(verified.signer).toBe(burner.publicKey.toBase58());
  });

  it("automatically fails over to secondary Solana Devnet RPC when primary endpoint is unreachable", async () => {
    const rpc = new DevnetFallbackRpc(
      ["http://127.0.0.1:1", "https://api.devnet.solana.com"],
      4000
    );
    const health = await rpc.getHealth();
    expect(health.ok).toBe(true);
    expect(health.slot).toBeGreaterThan(100_000_000);
    expect(health.endpoint).toBe("https://api.devnet.solana.com");
  });
});
