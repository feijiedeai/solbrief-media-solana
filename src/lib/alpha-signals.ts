export type SolanaSector =
  | "DeFi"
  | "Infra & Staking"
  | "DePIN & AI"
  | "Consumer & Meme";

export type SignalLabel =
  | "LONG-TAIL BREAKOUT"
  | "STEALTH ACCUMULATION"
  | "MEAN REVERSION"
  | "OVERHEATED";

export type AnalystBias =
  | "BULLISH THESIS"
  | "NEUTRAL WATCH"
  | "MEAN REVERSION";

export type ScannerSortKey = "zscore" | "conviction" | "momentum24h";

export interface RawCoinGeckoMarketCoin {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  current_price: number;
  market_cap: number;
  market_cap_rank?: number | null;
  total_volume: number;
  high_24h?: number | null;
  low_24h?: number | null;
  price_change_percentage_1h_in_currency?: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_24h?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  sparkline_in_7d?: {
    price?: number[];
  };
}

export interface AnalyzedSolanaAsset {
  id: string;
  symbol: string;
  name: string;
  image: string;
  sector: SolanaSector;
  spotPrice: number;
  marketCap: number;
  marketCapRank: number | null;
  volume24h: number;
  high24h: number;
  low24h: number;
  change1h: number;
  change24h: number;
  change7d: number;
  sparkline7d: number[];
  min7d: number;
  max7d: number;
  /** 24h Volume / Market Cap turnover ratio (e.g. 0.42 = 42% daily turnover) */
  turnoverRatio: number;
  /** Cross-sectional Turnover Z-Score across the scanned Solana universe */
  turnoverZScore: number;
  /** Cross-sectional Turnover percentile in [0, 100] */
  turnoverPercentile: number;
  /** True when elevated turnover occurs outside mega-cap SOL */
  isLongTailAlpha: boolean;
  /** Current spot percentile within 7d sparkline corridor [0, 100] */
  rangePositionPct: number;
  /** 1h momentum minus hourly-normalized 24h drift (percentage points/hr) */
  momentumAcceleration: number;
  /** Composite 0–100 Conviction Score */
  convictionScore: number;
  signalLabel: SignalLabel;
  /** Two concise auto-generated data-backed editorial insights */
  autoInsights: [string, string];
}

export interface SectorRotationSummary {
  sector: SolanaSector;
  tokenCount: number;
  totalVolume24h: number;
  volumeSharePct: number;
  totalMarketCap: number;
  avgTurnoverRatio: number;
  capWeighted24h: number;
  capWeighted7d: number;
  rotationScore: number;
  isLeading: boolean;
  topAlphaSymbol: string;
  topAlphaZScore: number;
}

export interface CrossSectionStats {
  assetCount: number;
  meanTurnoverRatio: number;
  stdTurnoverRatio: number;
  totalVolume24h: number;
  totalMarketCap: number;
  leadingSector: SolanaSector;
}

export interface EcosystemAnalyticsSnapshot {
  assets: AnalyzedSolanaAsset[];
  sectors: SectorRotationSummary[];
  stats: CrossSectionStats;
}

export const ALL_SECTORS: SolanaSector[] = [
  "DeFi",
  "Infra & Staking",
  "DePIN & AI",
  "Consumer & Meme",
];

const STABLECOIN_AND_PEGGED_IDS = new Set([
  "tether",
  "usd-coin",
  "paypal-usd",
  "usds",
  "usd1-wlfi",
  "global-dollar",
  "sofiusd",
  "atlantis-usd",
  "blockchain-usd",
  "ethena-usde",
  "euro-coin",
  "societe-generale-forge-eurcv",
  "re-protocol-reusd",
  "usdgo",
  "dai",
  "first-digital-usd",
  "true-usd",
  "binance-usd",
  "ondo-us-dollar-yield",
  "ripple-usd",
  "pax-gold",
  "tether-gold",
  "wrapped-solana",
  "coinbase-wrapped-btc",
  "wrapped-bitcoin",
  "wrapped-btc-wormhole",
  "lombard-staked-btc",
]);

const STABLECOIN_SYMBOLS = new Set([
  "usdt",
  "usdc",
  "pyusd",
  "usds",
  "usd1",
  "usdg",
  "sofid",
  "usda",
  "usdb",
  "usde",
  "eurc",
  "eurcv",
  "reusd",
  "usdgo",
  "dai",
  "fdusd",
  "tusd",
  "busd",
  "usdy",
  "rlusd",
  "paxg",
  "xaut",
  "wsol",
  "cbbtc",
  "wbtc",
  "lbtc",
]);

const SECTOR_BY_ID: Record<string, SolanaSector> = {
  // DeFi
  "jupiter-exchange-solana": "DeFi",
  raydium: "DeFi",
  orca: "DeFi",
  kamino: "DeFi",
  "drift-protocol": "DeFi",
  meteora: "DeFi",
  aave: "DeFi",
  ethena: "DeFi",
  "injective-protocol": "DeFi",
  "pancakeswap-token": "DeFi",
  "world-liberty-financial": "DeFi",
  "marinade-finance": "DeFi",
  // Infra & Staking
  solana: "Infra & Staking",
  "jito-governance-token": "Infra & Staking",
  "jito-staked-sol": "Infra & Staking",
  "pyth-network": "Infra & Staking",
  wormhole: "Infra & Staking",
  chainlink: "Infra & Staking",
  starknet: "Infra & Staking",
  "portal-2": "Infra & Staking",
  "wormhole-bridged-hype": "Infra & Staking",
  "atlantis-coin-2": "Infra & Staking",
  // DePIN & AI
  "render-token": "DePIN & AI",
  helium: "DePIN & AI",
  grass: "DePIN & AI",
  "io-net": "DePIN & AI",
  nosana: "DePIN & AI",
  hivemapper: "DePIN & AI",
  "act-i-the-ai-prophecy": "DePIN & AI",
  "ai16z": "DePIN & AI",
  "fartcoin": "DePIN & AI",
  "griffain": "DePIN & AI",
  "meta-2-2": "DePIN & AI",
  // Consumer & Meme
  "pump-fun": "Consumer & Meme",
  "pudgy-penguins": "Consumer & Meme",
  "official-trump": "Consumer & Meme",
  dogwifcoin: "Consumer & Meme",
  bonk: "Consumer & Meme",
  "book-of-meme": "Consumer & Meme",
  tensor: "Consumer & Meme",
  stepn: "Consumer & Meme",
  apecoin: "Consumer & Meme",
  chiliz: "Consumer & Meme",
  "fight-2": "Consumer & Meme",
  popcat: "Consumer & Meme",
  "cat-in-a-dogs-world": "Consumer & Meme",
};

export function isExcludedStableOrPegged(coin: RawCoinGeckoMarketCoin): boolean {
  const id = (coin.id || "").toLowerCase();
  const sym = (coin.symbol || "").toLowerCase();
  const name = (coin.name || "").toLowerCase();

  if (STABLECOIN_AND_PEGGED_IDS.has(id) || STABLECOIN_SYMBOLS.has(sym)) {
    return true;
  }
  if (
    /usd|eur|dollar|stable|tokenized/.test(name) &&
    coin.current_price > 0.94 &&
    coin.current_price < 1.18
  ) {
    return true;
  }
  if (name.includes("tokenized") || id.includes("tokenized")) {
    return true;
  }
  return false;
}

export function classifySolanaSector(coin: RawCoinGeckoMarketCoin): SolanaSector {
  const id = (coin.id || "").toLowerCase();
  if (SECTOR_BY_ID[id]) {
    return SECTOR_BY_ID[id];
  }
  const text = `${id} ${(coin.symbol || "").toLowerCase()} ${(coin.name || "").toLowerCase()}`;
  if (/(ai|gpu|depin|render|grass|compute|helium|iot|node|agent)/.test(text)) {
    return "DePIN & AI";
  }
  if (/(swap|dex|fi|lend|perp|yield|vault|pool|amm|jup|ray|orca|drift|kamino|cake|aave)/.test(text)) {
    return "DeFi";
  }
  if (/(stake|staked|sol|oracle|bridge|wormhole|rpc|pyth|jito|link|layer|infra|chain|protocol)/.test(text)) {
    return "Infra & Staking";
  }
  return "Consumer & Meme";
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes cross-sectional mean and population standard deviation of an array.
 */
export function computeMeanAndStd(values: number[]): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 0 };
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / values.length;
  return { mean, std: Math.sqrt(Math.max(0, variance)) };
}

/**
 * Computes 7d price range percentile P_pct in [0, 100], momentum acceleration,
 * composite 0-100 Conviction Score, and deterministic signal label.
 */
export function computeRangeAndConviction(params: {
  spotPrice: number;
  sparkline7d: number[];
  change1h: number;
  change24h: number;
  change7d: number;
  turnoverZScore: number;
}): {
  min7d: number;
  max7d: number;
  rangePositionPct: number;
  momentumAcceleration: number;
  convictionScore: number;
  signalLabel: SignalLabel;
} {
  const cleanSpark = params.sparkline7d.filter(
    (p) => Number.isFinite(p) && p > 0
  );
  const series = cleanSpark.length >= 2 ? cleanSpark : [params.spotPrice, params.spotPrice];
  const min7d = Math.min(...series, params.spotPrice);
  const max7d = Math.max(...series, params.spotPrice);
  const span = max7d - min7d;

  const rangePositionPct =
    span > 1e-12
      ? clamp(((params.spotPrice - min7d) / span) * 100, 0, 100)
      : 50;

  const hourlyAvg24h = params.change24h / 24;
  const momentumAcceleration = params.change1h - hourlyAvg24h;

  // Normalized component scores (each bounded cleanly so Conviction stays in [0, 100])
  // 1. Turnover Z-Score contribution (0..42 pts): rewards anomalous volume rotation
  const zComponent = clamp((params.turnoverZScore + 1.2) / 3.7, 0, 1) * 42;
  // 2. Momentum acceleration contribution (0..22 pts): rewards fresh 1h impulse vs 24h slope
  const accelComponent = clamp((momentumAcceleration + 1.5) / 3.5, 0, 1) * 22;
  // 3. 7d Range positioning (0..20 pts): constructive structure (peak near 65-85%, slight penalty at 99% overextension)
  const rangeStrength =
    rangePositionPct <= 85
      ? (rangePositionPct / 85) * 20
      : Math.max(11, 20 - ((rangePositionPct - 85) / 15) * 9);
  // 4. Multi-horizon trend alignment (0..16 pts)
  const trendScore =
    clamp((params.change24h + 10) / 24, 0, 1) * 10 +
    clamp((params.change7d + 15) / 40, 0, 1) * 6;

  const convictionScore = Math.round(
    clamp(zComponent + accelComponent + rangeStrength + trendScore, 0, 100)
  );

  let signalLabel: SignalLabel;
  if (
    rangePositionPct >= 88 &&
    (params.change24h >= 10 || params.change7d >= 28 || params.turnoverZScore >= 1.6)
  ) {
    signalLabel = "OVERHEATED";
  } else if (
    params.turnoverZScore >= 0.6 &&
    rangePositionPct >= 52 &&
    (params.change24h >= -1 || momentumAcceleration > 0)
  ) {
    signalLabel = "LONG-TAIL BREAKOUT";
  } else if (rangePositionPct <= 36 && params.change24h < 0) {
    signalLabel = "MEAN REVERSION";
  } else if (params.turnoverZScore >= 0.05 || momentumAcceleration >= 0) {
    signalLabel = "STEALTH ACCUMULATION";
  } else {
    signalLabel = "MEAN REVERSION";
  }

  return {
    min7d,
    max7d,
    rangePositionPct: roundTo(rangePositionPct, 1),
    momentumAcceleration: roundTo(momentumAcceleration, 2),
    convictionScore,
    signalLabel,
  };
}

function buildAutoInsights(asset: {
  symbol: string;
  sector: SolanaSector;
  turnoverRatio: number;
  turnoverZScore: number;
  turnoverPercentile: number;
  rangePositionPct: number;
  momentumAcceleration: number;
  change24h: number;
  change7d: number;
  signalLabel: SignalLabel;
}): [string, string] {
  const turnoverPct = (asset.turnoverRatio * 100).toFixed(1);
  const zSigned = `${asset.turnoverZScore >= 0 ? "+" : ""}${asset.turnoverZScore.toFixed(2)}σ`;
  const accelSigned = `${asset.momentumAcceleration >= 0 ? "+" : ""}${asset.momentumAcceleration.toFixed(2)}%/h`;
  const c24 = `${asset.change24h >= 0 ? "+" : ""}${asset.change24h.toFixed(1)}%`;

  const line1 =
    asset.turnoverZScore >= 0.6
      ? `${asset.symbol} posts ${turnoverPct}% 24h Vol/MCap turnover (${zSigned}, P${Math.round(asset.turnoverPercentile)}), signaling abnormal ${asset.sector} liquidity rotation.`
      : `${asset.symbol} trades at ${turnoverPct}% Vol/MCap turnover (${zSigned}, P${Math.round(asset.turnoverPercentile)}) inside Solana's ${asset.sector} cohort.`;

  const line2 =
    asset.signalLabel === "OVERHEATED"
      ? `Spot sits at ${asset.rangePositionPct.toFixed(0)}% of its 7d corridor (${c24} 24h) with ${accelSigned} short-term slope; watch for mean-reversion supply.`
      : asset.signalLabel === "LONG-TAIL BREAKOUT"
      ? `Holding ${asset.rangePositionPct.toFixed(0)}% of its 7d range (${c24} 24h) with ${accelSigned} 1h impulse acceleration confirms long-tail breakout follow-through.`
      : asset.signalLabel === "STEALTH ACCUMULATION"
      ? `Positioned at ${asset.rangePositionPct.toFixed(0)}% of its 7d band with ${accelSigned} hourly acceleration — quiet flow build before wider retail discovery.`
      : `Compressed to ${asset.rangePositionPct.toFixed(0)}% of its 7d range (${c24} 24h) with ${accelSigned} drift — screening for high-R/R mean reversion setups.`;

  return [line1, line2];
}

/**
 * Runs all 3 original quantitative models across a batch of CoinGecko Solana ecosystem coins:
 * 1. Cross-sectional Long-Tail Turnover Z-Score & percentile
 * 2. 7d Range Position, Momentum Acceleration & 0-100 Conviction Score
 * 3. Solana 4-Sector Cap-Weighted Rotation Aggregation
 */
export function analyzeSolanaEcosystem(
  rawCoins: RawCoinGeckoMarketCoin[]
): EcosystemAnalyticsSnapshot {
  const filtered = rawCoins.filter(
    (c) =>
      c &&
      typeof c.current_price === "number" &&
      c.current_price > 0 &&
      typeof c.market_cap === "number" &&
      c.market_cap > 0 &&
      !isExcludedStableOrPegged(c)
  );

  const turnovers = filtered.map((c) =>
    c.market_cap > 0 ? Math.max(0, c.total_volume || 0) / c.market_cap : 0
  );
  const { mean: meanTurnoverRatio, std: stdTurnoverRatio } =
    computeMeanAndStd(turnovers);

  const sortedTurnovers = [...turnovers].sort((a, b) => a - b);

  const assets: AnalyzedSolanaAsset[] = filtered.map((coin, idx) => {
    const turnoverRatio = turnovers[idx];
    const turnoverZScore =
      stdTurnoverRatio > 1e-12
        ? roundTo((turnoverRatio - meanTurnoverRatio) / stdTurnoverRatio, 2)
        : 0;

    // Percentile rank in [0, 100]
    const lessOrEqualCount = sortedTurnovers.filter((t) => t <= turnoverRatio).length;
    const turnoverPercentile =
      sortedTurnovers.length > 1
        ? roundTo(((lessOrEqualCount - 1) / (sortedTurnovers.length - 1)) * 100, 1)
        : 100;

    const change1h = roundTo(
      coin.price_change_percentage_1h_in_currency ?? 0,
      2
    );
    const change24h = roundTo(
      coin.price_change_percentage_24h_in_currency ??
        coin.price_change_percentage_24h ??
        0,
      2
    );
    const change7d = roundTo(
      coin.price_change_percentage_7d_in_currency ?? 0,
      2
    );

    const rawSpark = coin.sparkline_in_7d?.price ?? [];
    const sparkline7d =
      rawSpark.length >= 4
        ? rawSpark.filter((p) => Number.isFinite(p) && p > 0)
        : [
            coin.current_price / (1 + change7d / 100 || 1),
            coin.current_price * 0.99,
            coin.current_price * 1.01,
            coin.current_price,
          ];

    const rangeMetrics = computeRangeAndConviction({
      spotPrice: coin.current_price,
      sparkline7d,
      change1h,
      change24h,
      change7d,
      turnoverZScore,
    });

    const sector = classifySolanaSector(coin);
    const symbol = (coin.symbol || "").toUpperCase();
    const isLongTailAlpha =
      coin.id !== "solana" && (turnoverZScore >= 0.45 || turnoverPercentile >= 70);

    const autoInsights = buildAutoInsights({
      symbol,
      sector,
      turnoverRatio,
      turnoverZScore,
      turnoverPercentile,
      rangePositionPct: rangeMetrics.rangePositionPct,
      momentumAcceleration: rangeMetrics.momentumAcceleration,
      change24h,
      change7d,
      signalLabel: rangeMetrics.signalLabel,
    });

    return {
      id: coin.id,
      symbol,
      name: coin.name,
      image: coin.image || "",
      sector,
      spotPrice: coin.current_price,
      marketCap: coin.market_cap,
      marketCapRank: coin.market_cap_rank ?? null,
      volume24h: coin.total_volume || 0,
      high24h: coin.high_24h ?? Math.max(coin.current_price, rangeMetrics.max7d),
      low24h: coin.low_24h ?? Math.min(coin.current_price, rangeMetrics.min7d),
      change1h,
      change24h,
      change7d,
      sparkline7d,
      min7d: rangeMetrics.min7d,
      max7d: rangeMetrics.max7d,
      turnoverRatio: roundTo(turnoverRatio, 4),
      turnoverZScore,
      turnoverPercentile,
      isLongTailAlpha,
      rangePositionPct: rangeMetrics.rangePositionPct,
      momentumAcceleration: rangeMetrics.momentumAcceleration,
      convictionScore: rangeMetrics.convictionScore,
      signalLabel: rangeMetrics.signalLabel,
      autoInsights,
    };
  });

  // Sort default by Turnover Z-Score descending (Long-Tail Alpha spotlight)
  assets.sort((a, b) => b.turnoverZScore - a.turnoverZScore);

  const totalVolume24h = assets.reduce((acc, a) => acc + a.volume24h, 0);
  const totalMarketCap = assets.reduce((acc, a) => acc + a.marketCap, 0);

  // Model 3: Sector Rotation Aggregation
  const rawSectors: SectorRotationSummary[] = ALL_SECTORS.map((sector) => {
    const members = assets.filter((a) => a.sector === sector);
    const secVol = members.reduce((acc, m) => acc + m.volume24h, 0);
    const secCap = members.reduce((acc, m) => acc + m.marketCap, 0);
    const avgTurnover =
      members.length > 0
        ? members.reduce((acc, m) => acc + m.turnoverRatio, 0) / members.length
        : 0;
    const capWeighted24h =
      secCap > 0
        ? members.reduce((acc, m) => acc + m.change24h * m.marketCap, 0) / secCap
        : 0;
    const capWeighted7d =
      secCap > 0
        ? members.reduce((acc, m) => acc + m.change7d * m.marketCap, 0) / secCap
        : 0;
    const volumeSharePct =
      totalVolume24h > 0 ? (secVol / totalVolume24h) * 100 : 0;

    // Rotation score combines turnover heat + cap-weighted 24h & 7d net momentum
    const rotationScore = roundTo(
      avgTurnover * 100 + capWeighted24h * 1.8 + capWeighted7d * 0.45,
      2
    );

    const topMember = members[0];

    return {
      sector,
      tokenCount: members.length,
      totalVolume24h: secVol,
      volumeSharePct: roundTo(volumeSharePct, 1),
      totalMarketCap: secCap,
      avgTurnoverRatio: roundTo(avgTurnover, 4),
      capWeighted24h: roundTo(capWeighted24h, 2),
      capWeighted7d: roundTo(capWeighted7d, 2),
      rotationScore,
      isLeading: false,
      topAlphaSymbol: topMember?.symbol ?? "—",
      topAlphaZScore: topMember?.turnoverZScore ?? 0,
    };
  });

  // Mark the highest-rotation populated sector as leading
  const populated = rawSectors.filter((s) => s.tokenCount > 0);
  const leader =
    populated.sort((a, b) => b.rotationScore - a.rotationScore)[0]?.sector ??
    "DeFi";

  const sectors = rawSectors.map((s) => ({
    ...s,
    isLeading: s.sector === leader,
  }));

  return {
    assets,
    sectors,
    stats: {
      assetCount: assets.length,
      meanTurnoverRatio: roundTo(meanTurnoverRatio, 4),
      stdTurnoverRatio: roundTo(stdTurnoverRatio, 4),
      totalVolume24h,
      totalMarketCap,
      leadingSector: leader,
    },
  };
}

export function sortAnalyzedAssets(
  assets: AnalyzedSolanaAsset[],
  sortBy: ScannerSortKey
): AnalyzedSolanaAsset[] {
  const copy = [...assets];
  if (sortBy === "conviction") {
    return copy.sort(
      (a, b) => b.convictionScore - a.convictionScore || b.turnoverZScore - a.turnoverZScore
    );
  }
  if (sortBy === "momentum24h") {
    return copy.sort((a, b) => b.change24h - a.change24h);
  }
  return copy.sort(
    (a, b) => b.turnoverZScore - a.turnoverZScore || b.convictionScore - a.convictionScore
  );
}
