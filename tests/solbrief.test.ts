import { describe, expect, it } from "vitest";
import {
  analyzeSolanaEcosystem,
  computeMeanAndStd,
  computeRangeAndConviction,
  isExcludedStableOrPegged,
  sortAnalyzedAssets,
  type RawCoinGeckoMarketCoin,
} from "@/lib/alpha-signals";
import { resolveCoinGeckoConfig } from "@/lib/coingecko-media";
import { generateMarkdownNewsletterBrief } from "@/lib/formatters";
import {
  buildCanonicalThesisPayload,
  computeThesisSha256Hex,
  formatUtcMinuteBucket,
} from "@/lib/thesis-hash";

const SAMPLE_UNIVERSE: RawCoinGeckoMarketCoin[] = [
  // Should be excluded (stablecoins)
  {
    id: "usd-coin",
    symbol: "usdc",
    name: "USDC",
    current_price: 1.0,
    market_cap: 50_000_000_000,
    total_volume: 8_000_000_000,
    price_change_percentage_1h_in_currency: 0.0,
    price_change_percentage_24h_in_currency: 0.01,
    price_change_percentage_7d_in_currency: 0.0,
    sparkline_in_7d: { price: [1.0, 1.0, 1.0, 1.0] },
  },
  {
    id: "tether",
    symbol: "usdt",
    name: "Tether",
    current_price: 1.0,
    market_cap: 120_000_000_000,
    total_volume: 45_000_000_000,
    price_change_percentage_1h_in_currency: 0.0,
    price_change_percentage_24h_in_currency: 0.0,
    price_change_percentage_7d_in_currency: 0.0,
    sparkline_in_7d: { price: [1.0, 1.0, 1.0, 1.0] },
  },
  {
    id: "paypal-usd",
    symbol: "pyusd",
    name: "PayPal USD",
    current_price: 1.0,
    market_cap: 900_000_000,
    total_volume: 60_000_000,
    sparkline_in_7d: { price: [1.0, 1.0, 1.0, 1.0] },
  },
  // 4 distinct Solana sectors
  {
    id: "solana",
    symbol: "sol",
    name: "Solana",
    current_price: 150,
    market_cap: 70_000_000_000,
    total_volume: 3_500_000_000, // 5% turnover
    price_change_percentage_1h_in_currency: 0.4,
    price_change_percentage_24h_in_currency: 2.4,
    price_change_percentage_7d_in_currency: 6.0,
    sparkline_in_7d: { price: [140, 144, 148, 152, 150] },
  },
  {
    id: "jupiter-exchange-solana",
    symbol: "jup",
    name: "Jupiter",
    current_price: 0.6,
    market_cap: 1_500_000_000,
    total_volume: 300_000_000, // 20% turnover
    price_change_percentage_1h_in_currency: 1.2,
    price_change_percentage_24h_in_currency: 8.0,
    price_change_percentage_7d_in_currency: 16.0,
    sparkline_in_7d: { price: [0.5, 0.54, 0.58, 0.62, 0.6] },
  },
  {
    id: "raydium",
    symbol: "ray",
    name: "Raydium",
    current_price: 2.0,
    market_cap: 500_000_000,
    total_volume: 50_000_000, // 10% turnover
    price_change_percentage_1h_in_currency: -0.5,
    price_change_percentage_24h_in_currency: -4.0,
    price_change_percentage_7d_in_currency: -8.0,
    sparkline_in_7d: { price: [2.4, 2.3, 2.1, 1.95, 2.0] },
  },
  {
    id: "grass",
    symbol: "grass",
    name: "Grass",
    current_price: 1.5,
    market_cap: 300_000_000,
    total_volume: 180_000_000, // 60% turnover -> High Z-Score Long-Tail Breakout!
    price_change_percentage_1h_in_currency: 2.5,
    price_change_percentage_24h_in_currency: 11.0,
    price_change_percentage_7d_in_currency: 22.0,
    sparkline_in_7d: { price: [1.1, 1.22, 1.35, 1.56, 1.5] },
  },
  {
    id: "dogwifcoin",
    symbol: "wif",
    name: "dogwifhat",
    current_price: 0.8,
    market_cap: 800_000_000,
    total_volume: 120_000_000, // 15% turnover
    price_change_percentage_1h_in_currency: -0.9,
    price_change_percentage_24h_in_currency: -6.0,
    price_change_percentage_7d_in_currency: -12.0,
    sparkline_in_7d: { price: [1.0, 0.94, 0.88, 0.78, 0.8] },
  },
];

describe("SolBrief Studio — Original Analytics & Signal Models", () => {
  it("excludes pegged stablecoins and preserves volatile Solana assets", () => {
    expect(isExcludedStableOrPegged(SAMPLE_UNIVERSE[0])).toBe(true);
    expect(isExcludedStableOrPegged(SAMPLE_UNIVERSE[1])).toBe(true);
    expect(isExcludedStableOrPegged(SAMPLE_UNIVERSE[2])).toBe(true);
    expect(isExcludedStableOrPegged(SAMPLE_UNIVERSE[3])).toBe(false);

    const snapshot = analyzeSolanaEcosystem(SAMPLE_UNIVERSE);
    expect(snapshot.assets.length).toBe(5);
    expect(snapshot.assets.some((a) => a.symbol === "USDC")).toBe(false);
    expect(snapshot.assets.some((a) => a.symbol === "USDT")).toBe(false);
    expect(snapshot.assets.some((a) => a.symbol === "PYUSD")).toBe(false);
  });

  it("computes exact cross-sectional Turnover Z-Score mean, std dev, and rank", () => {
    const turnovers = [0.05, 0.2, 0.1, 0.6, 0.15];
    const { mean, std } = computeMeanAndStd(turnovers);
    expect(mean).toBeCloseTo(0.22, 6);
    // variance = ((0.17^2 + 0.02^2 + 0.12^2 + 0.38^2 + 0.07^2) / 5) = 0.0386
    expect(std).toBeCloseTo(Math.sqrt(0.0386), 6);

    const snapshot = analyzeSolanaEcosystem(SAMPLE_UNIVERSE);
    expect(snapshot.stats.meanTurnoverRatio).toBeCloseTo(0.22, 4);
    expect(snapshot.stats.stdTurnoverRatio).toBeCloseTo(Math.sqrt(0.0386), 4);

    // Top Z-score asset must be GRASS (60% turnover)
    expect(snapshot.assets[0].symbol).toBe("GRASS");
    expect(snapshot.assets[0].turnoverZScore).toBeCloseTo(
      (0.6 - mean) / std,
      2
    );
    expect(snapshot.assets[0].turnoverPercentile).toBe(100);
    expect(snapshot.assets[0].isLongTailAlpha).toBe(true);

    // Sum of cross-sectional Z-scores is ~0
    const zSum = snapshot.assets.reduce((acc, a) => acc + a.turnoverZScore, 0);
    expect(Math.abs(zSum)).toBeLessThan(0.05);
  });

  it("respects 7d Range Position, Momentum Acceleration, and 0-100 Conviction boundaries", () => {
    const breakout = computeRangeAndConviction({
      spotPrice: 1.5,
      sparkline7d: [1.0, 1.2, 1.4, 1.6, 1.5],
      change1h: 2.4,
      change24h: 12.0, // hourly avg = 0.5 => accel = +1.9
      change7d: 20.0,
      turnoverZScore: 1.9,
    });
    expect(breakout.rangePositionPct).toBeCloseTo(83.3, 1);
    expect(breakout.momentumAcceleration).toBeCloseTo(1.9, 2);
    expect(breakout.convictionScore).toBeGreaterThanOrEqual(70);
    expect(breakout.convictionScore).toBeLessThanOrEqual(100);
    expect(breakout.signalLabel).toBe("LONG-TAIL BREAKOUT");

    const overheated = computeRangeAndConviction({
      spotPrice: 5.0,
      sparkline7d: [2.0, 3.0, 4.0, 5.0],
      change1h: 6.0,
      change24h: 40.0,
      change7d: 85.0,
      turnoverZScore: 3.5,
    });
    expect(overheated.rangePositionPct).toBe(100);
    expect(overheated.convictionScore).toBeLessThanOrEqual(100);
    expect(overheated.convictionScore).toBeGreaterThanOrEqual(0);
    expect(overheated.signalLabel).toBe("OVERHEATED");

    const crash = computeRangeAndConviction({
      spotPrice: 0.5,
      sparkline7d: [2.0, 1.5, 1.0, 0.5],
      change1h: -8.0,
      change24h: -35.0,
      change7d: -60.0,
      turnoverZScore: -2.0,
    });
    expect(crash.rangePositionPct).toBe(0);
    expect(crash.convictionScore).toBeGreaterThanOrEqual(0);
    expect(crash.convictionScore).toBeLessThanOrEqual(100);
    expect(crash.signalLabel).toBe("MEAN REVERSION");
  });

  it("aggregates 4-sector Solana rotation with exact cap-weighted 24h momentum & volume shares", () => {
    const snapshot = analyzeSolanaEcosystem(SAMPLE_UNIVERSE);
    expect(snapshot.sectors.length).toBe(4);

    // Volume shares across 4 sectors sum to ~100%
    const shareSum = snapshot.sectors.reduce(
      (acc, s) => acc + s.volumeSharePct,
      0
    );
    expect(shareSum).toBeCloseTo(100, 0);

    // Verify DeFi cap-weighted 24h: JUP (1.5B, +8%) + RAY (0.5B, -4%) => (12 - 2) / 2 = +5.00%
    const defi = snapshot.sectors.find((s) => s.sector === "DeFi");
    expect(defi).toBeDefined();
    expect(defi?.tokenCount).toBe(2);
    expect(defi?.capWeighted24h).toBeCloseTo(5.0, 2);

    // Exactly one leading sector
    const leaders = snapshot.sectors.filter((s) => s.isLeading);
    expect(leaders.length).toBe(1);
    expect(snapshot.stats.leadingSector).toBe(leaders[0].sector);
  });

  it("sorts assets cleanly by conviction and 24h momentum", () => {
    const snapshot = analyzeSolanaEcosystem(SAMPLE_UNIVERSE);
    const byConv = sortAnalyzedAssets(snapshot.assets, "conviction");
    for (let i = 1; i < byConv.length; i++) {
      expect(byConv[i - 1].convictionScore).toBeGreaterThanOrEqual(
        byConv[i].convictionScore
      );
    }
    const byMom = sortAnalyzedAssets(snapshot.assets, "momentum24h");
    for (let i = 1; i < byMom.length; i++) {
      expect(byMom[i - 1].change24h).toBeGreaterThanOrEqual(byMom[i].change24h);
    }
  });

  it("resolves server-only CoinGecko API tiers in strict priority order", () => {
    const pro = resolveCoinGeckoConfig({
      COINGECKO_PRO_API_KEY: "cg-pro-secret",
      COINGECKO_DEMO_API_KEY: "cg-demo-secret",
    });
    expect(pro.tier).toBe("pro");
    expect(pro.baseUrl).toBe("https://pro-api.coingecko.com/api/v3");
    expect(pro.headers["x-cg-pro-api-key"]).toBe("cg-pro-secret");

    const demo = resolveCoinGeckoConfig({
      COINGECKO_DEMO_API_KEY: "cg-demo-secret",
    });
    expect(demo.tier).toBe("demo");
    expect(demo.baseUrl).toBe("https://api.coingecko.com/api/v3");
    expect(demo.headers["x-cg-demo-api-key"]).toBe("cg-demo-secret");

    const pub = resolveCoinGeckoConfig({});
    expect(pub.tier).toBe("public");
    expect(pub.baseUrl).toBe("https://api.coingecko.com/api/v3");
  });

  it("computes deterministic Web Crypto SHA-256 thesis digests and Markdown briefs", async () => {
    const snapshot = analyzeSolanaEcosystem(SAMPLE_UNIVERSE);
    const grass = snapshot.assets[0];
    const bucket = formatUtcMinuteBucket("2026-12-14T13:20:45.000Z");
    expect(bucket).toBe("2026-12-14T13:20Z");

    const p1 = buildCanonicalThesisPayload({
      asset: grass,
      bias: "BULLISH THESIS",
      analystNote: "High DePIN turnover breakout",
      snapshotMinuteUtc: bucket,
    });
    const p2 = buildCanonicalThesisPayload({
      asset: grass,
      bias: "BULLISH THESIS",
      analystNote: "High DePIN turnover breakout",
      snapshotMinuteUtc: bucket,
    });
    const p3 = buildCanonicalThesisPayload({
      asset: grass,
      bias: "MEAN REVERSION",
      analystNote: "High DePIN turnover breakout",
      snapshotMinuteUtc: bucket,
    });

    const h1 = await computeThesisSha256Hex(p1);
    const h2 = await computeThesisSha256Hex(p2);
    const h3 = await computeThesisSha256Hex(p3);

    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);

    const md = generateMarkdownNewsletterBrief({
      asset: grass,
      sectorSummary: snapshot.sectors.find((s) => s.sector === grass.sector),
      bias: "BULLISH THESIS",
      analystNote: "High DePIN turnover breakout",
      sha256Hex: h1,
      snapshotMinuteUtc: bucket,
    });
    expect(md).toContain("Data by CoinGecko API");
    expect(md).toContain(h1);
    expect(md).toContain(grass.symbol);
  });
});
