import {
  analyzeSolanaEcosystem,
  isExcludedStableOrPegged,
  type EcosystemAnalyticsSnapshot,
  type RawCoinGeckoMarketCoin,
} from "./alpha-signals";

export type CoinGeckoTier = "pro" | "demo" | "public";

export interface CoinGeckoConfig {
  tier: CoinGeckoTier;
  baseUrl: string;
  headers: Record<string, string>;
}

export interface EcosystemApiPayload {
  snapshot: EcosystemAnalyticsSnapshot;
  fetchedAt: string;
  source: "coingecko-live" | "coingecko-cache" | "fallback";
  tier: CoinGeckoTier;
  cacheTtlSeconds: number;
  endpointUsed: string;
  warning?: string;
}

export const COINGECKO_MEDIA_CACHE_TTL_MS = 120_000;

/**
 * Server-only multi-tier CoinGecko API key resolver.
 * Priority: COINGECKO_PRO_API_KEY -> COINGECKO_DEMO_API_KEY -> public v3 fallback.
 */
export function resolveCoinGeckoConfig(
  env: Record<string, string | undefined> = process.env
): CoinGeckoConfig {
  const proKey = env.COINGECKO_PRO_API_KEY?.trim();
  if (proKey) {
    return {
      tier: "pro",
      baseUrl: "https://pro-api.coingecko.com/api/v3",
      headers: {
        accept: "application/json",
        "x-cg-pro-api-key": proKey,
      },
    };
  }

  const demoKey = env.COINGECKO_DEMO_API_KEY?.trim();
  if (demoKey) {
    return {
      tier: "demo",
      baseUrl: "https://api.coingecko.com/api/v3",
      headers: {
        accept: "application/json",
        "x-cg-demo-api-key": demoKey,
      },
    };
  }

  return {
    tier: "public",
    baseUrl: "https://api.coingecko.com/api/v3",
    headers: {
      accept: "application/json",
    },
  };
}

interface CacheEntry {
  data: EcosystemApiPayload;
  expiresAt: number;
}

let ecosystemCache: CacheEntry | null = null;
let inFlightFetch: Promise<EcosystemApiPayload> | null = null;

export function clearCoinGeckoMediaCache(): void {
  ecosystemCache = null;
  inFlightFetch = null;
}

async function fetchMarketsPage(
  config: CoinGeckoConfig,
  page: number,
  perPage: number
): Promise<RawCoinGeckoMarketCoin[]> {
  const url = `${config.baseUrl}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=${perPage}&page=${page}&sparkline=true&price_change_percentage=1h,24h,7d`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(url, {
      headers: config.headers,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`CoinGecko HTTP ${res.status} on page ${page}`);
    }
    const json = (await res.json()) as unknown;
    if (!Array.isArray(json)) {
      throw new Error("Unexpected CoinGecko payload shape");
    }
    return json as RawCoinGeckoMarketCoin[];
  } finally {
    clearTimeout(timeout);
  }
}

function buildEmergencyFallbackCoins(): RawCoinGeckoMarketCoin[] {
  const mkSpark = (base: number, drift7d: number, seed: number) => {
    const points: number[] = [];
    const start = base / (1 + drift7d / 100);
    for (let i = 0; i < 48; i++) {
      const t = i / 47;
      const wave = Math.sin(i * 0.45 + seed) * 0.032 + Math.cos(i * 0.21 + seed) * 0.018;
      points.push(Number((start * (1 + (drift7d / 100) * t + wave)).toFixed(6)));
    }
    points[points.length - 1] = base;
    return { price: points };
  };

  return [
    { id: "solana", symbol: "sol", name: "Solana", current_price: 142.8, market_cap: 71_400_000_000, market_cap_rank: 6, total_volume: 4_820_000_000, high_24h: 146.2, low_24h: 138.9, price_change_percentage_1h_in_currency: 0.62, price_change_percentage_24h_in_currency: 3.15, price_change_percentage_7d_in_currency: 8.4, sparkline_in_7d: mkSpark(142.8, 8.4, 1) },
    { id: "jupiter-exchange-solana", symbol: "jup", name: "Jupiter", current_price: 0.562, market_cap: 1_620_000_000, market_cap_rank: 52, total_volume: 248_000_000, high_24h: 0.579, low_24h: 0.521, price_change_percentage_1h_in_currency: 1.45, price_change_percentage_24h_in_currency: 6.84, price_change_percentage_7d_in_currency: 14.2, sparkline_in_7d: mkSpark(0.562, 14.2, 2) },
    { id: "raydium", symbol: "ray", name: "Raydium", current_price: 2.34, market_cap: 680_000_000, market_cap_rank: 96, total_volume: 162_000_000, high_24h: 2.41, low_24h: 2.15, price_change_percentage_1h_in_currency: 1.82, price_change_percentage_24h_in_currency: 7.42, price_change_percentage_7d_in_currency: 18.6, sparkline_in_7d: mkSpark(2.34, 18.6, 3) },
    { id: "jito-governance-token", symbol: "jto", name: "Jito", current_price: 1.92, market_cap: 615_000_000, market_cap_rank: 102, total_volume: 118_000_000, high_24h: 1.98, low_24h: 1.81, price_change_percentage_1h_in_currency: 0.94, price_change_percentage_24h_in_currency: 4.5, price_change_percentage_7d_in_currency: 11.3, sparkline_in_7d: mkSpark(1.92, 11.3, 4) },
    { id: "render-token", symbol: "render", name: "Render", current_price: 4.18, market_cap: 2_160_000_000, market_cap_rank: 45, total_volume: 295_000_000, high_24h: 4.31, low_24h: 3.92, price_change_percentage_1h_in_currency: 1.12, price_change_percentage_24h_in_currency: 5.9, price_change_percentage_7d_in_currency: 15.8, sparkline_in_7d: mkSpark(4.18, 15.8, 5) },
    { id: "grass", symbol: "grass", name: "Grass", current_price: 1.48, market_cap: 362_000_000, market_cap_rank: 148, total_volume: 146_000_000, high_24h: 1.54, low_24h: 1.32, price_change_percentage_1h_in_currency: 2.34, price_change_percentage_24h_in_currency: 11.2, price_change_percentage_7d_in_currency: 24.5, sparkline_in_7d: mkSpark(1.48, 24.5, 6) },
    { id: "pump-fun", symbol: "pump", name: "Pump.fun", current_price: 0.0042, market_cap: 1_480_000_000, market_cap_rank: 61, total_volume: 420_000_000, high_24h: 0.0044, low_24h: 0.0038, price_change_percentage_1h_in_currency: 1.95, price_change_percentage_24h_in_currency: 8.6, price_change_percentage_7d_in_currency: 19.4, sparkline_in_7d: mkSpark(0.0042, 19.4, 7) },
    { id: "pudgy-penguins", symbol: "pengu", name: "Pudgy Penguins", current_price: 0.0138, market_cap: 868_000_000, market_cap_rank: 82, total_volume: 215_000_000, high_24h: 0.0145, low_24h: 0.0129, price_change_percentage_1h_in_currency: 0.44, price_change_percentage_24h_in_currency: 4.1, price_change_percentage_7d_in_currency: 9.7, sparkline_in_7d: mkSpark(0.0138, 9.7, 8) },
    { id: "dogwifcoin", symbol: "wif", name: "dogwifhat", current_price: 0.785, market_cap: 784_000_000, market_cap_rank: 88, total_volume: 268_000_000, high_24h: 0.822, low_24h: 0.741, price_change_percentage_1h_in_currency: -0.45, price_change_percentage_24h_in_currency: 2.8, price_change_percentage_7d_in_currency: -4.2, sparkline_in_7d: mkSpark(0.785, -4.2, 9) },
    { id: "bonk", symbol: "bonk", name: "Bonk", current_price: 0.0000185, market_cap: 1_420_000_000, market_cap_rank: 64, total_volume: 198_000_000, high_24h: 0.0000192, low_24h: 0.0000178, price_change_percentage_1h_in_currency: 0.28, price_change_percentage_24h_in_currency: 1.9, price_change_percentage_7d_in_currency: 5.1, sparkline_in_7d: mkSpark(0.0000185, 5.1, 10) },
    { id: "act-i-the-ai-prophecy", symbol: "act", name: "Act I The AI Prophecy", current_price: 0.142, market_cap: 135_000_000, market_cap_rank: 245, total_volume: 69_000_000, high_24h: 0.149, low_24h: 0.128, price_change_percentage_1h_in_currency: 2.1, price_change_percentage_24h_in_currency: 9.4, price_change_percentage_7d_in_currency: 21.8, sparkline_in_7d: mkSpark(0.142, 21.8, 11) },
    { id: "tensor", symbol: "tnsr", name: "Tensor", current_price: 0.245, market_cap: 82_000_000, market_cap_rank: 310, total_volume: 29_500_000, high_24h: 0.258, low_24h: 0.228, price_change_percentage_1h_in_currency: 0.72, price_change_percentage_24h_in_currency: 3.9, price_change_percentage_7d_in_currency: -6.5, sparkline_in_7d: mkSpark(0.245, -6.5, 12) },
    { id: "ethena", symbol: "ena", name: "Ethena", current_price: 0.412, market_cap: 2_310_000_000, market_cap_rank: 42, total_volume: 310_000_000, high_24h: 0.429, low_24h: 0.391, price_change_percentage_1h_in_currency: 0.35, price_change_percentage_24h_in_currency: 2.6, price_change_percentage_7d_in_currency: 6.4, sparkline_in_7d: mkSpark(0.412, 6.4, 13) },
    { id: "chainlink", symbol: "link", name: "Chainlink", current_price: 15.84, market_cap: 10_400_000_000, market_cap_rank: 14, total_volume: 520_000_000, high_24h: 16.2, low_24h: 15.3, price_change_percentage_1h_in_currency: 0.18, price_change_percentage_24h_in_currency: 1.7, price_change_percentage_7d_in_currency: 4.8, sparkline_in_7d: mkSpark(15.84, 4.8, 14) },
    { id: "injective-protocol", symbol: "inj", name: "Injective", current_price: 12.15, market_cap: 1_210_000_000, market_cap_rank: 72, total_volume: 138_000_000, high_24h: 12.6, low_24h: 11.7, price_change_percentage_1h_in_currency: -0.32, price_change_percentage_24h_in_currency: -2.4, price_change_percentage_7d_in_currency: -8.1, sparkline_in_7d: mkSpark(12.15, -8.1, 15) },
    { id: "official-trump", symbol: "trump", name: "Official Trump", current_price: 11.4, market_cap: 2_280_000_000, market_cap_rank: 43, total_volume: 492_000_000, high_24h: 11.95, low_24h: 10.85, price_change_percentage_1h_in_currency: 0.85, price_change_percentage_24h_in_currency: 4.3, price_change_percentage_7d_in_currency: -3.2, sparkline_in_7d: mkSpark(11.4, -3.2, 16) },
    { id: "book-of-meme", symbol: "bome", name: "BOOK OF MEME", current_price: 0.00215, market_cap: 148_000_000, market_cap_rank: 230, total_volume: 44_000_000, high_24h: 0.00229, low_24h: 0.00201, price_change_percentage_1h_in_currency: -0.64, price_change_percentage_24h_in_currency: -3.8, price_change_percentage_7d_in_currency: -11.4, sparkline_in_7d: mkSpark(0.00215, -11.4, 17) },
    { id: "aave", symbol: "aave", name: "Aave", current_price: 218.5, market_cap: 3_290_000_000, market_cap_rank: 34, total_volume: 285_000_000, high_24h: 224.0, low_24h: 211.8, price_change_percentage_1h_in_currency: 0.42, price_change_percentage_24h_in_currency: 2.9, price_change_percentage_7d_in_currency: 7.2, sparkline_in_7d: mkSpark(218.5, 7.2, 18) },
  ];
}

/**
 * Fetches live Solana ecosystem market data from CoinGecko with:
 * - 120-second server-side memory SWR cache
 * - In-flight concurrent Promise deduplication
 * - Automatic stablecoin/pegged exclusion & page-2 supplementation to guarantee 16–20 real volatile Solana assets
 */
export async function getSolanaEcosystemAnalytics(options?: {
  forceRefresh?: boolean;
}): Promise<EcosystemApiPayload> {
  const now = Date.now();
  if (!options?.forceRefresh && ecosystemCache && ecosystemCache.expiresAt > now) {
    return {
      ...ecosystemCache.data,
      source: "coingecko-cache",
    };
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  const config = resolveCoinGeckoConfig();
  const endpointUsed =
    "/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=25&page=1&sparkline=true&price_change_percentage=1h,24h,7d";

  inFlightFetch = (async (): Promise<EcosystemApiPayload> => {
    try {
      const page1 = await fetchMarketsPage(config, 1, 25);
      const combined = [...page1];

      const volatileCountP1 = page1.filter(
        (c) => c.current_price > 0 && c.market_cap > 0 && !isExcludedStableOrPegged(c)
      ).length;

      // Supplement with page 2 if stablecoins took up slots so we always surface 18-20 volatile Solana assets across all 4 sectors
      if (volatileCountP1 < 18) {
        try {
          const page2 = await fetchMarketsPage(config, 2, 25);
          const seen = new Set(combined.map((c) => c.id));
          for (const coin of page2) {
            if (!seen.has(coin.id)) {
              seen.add(coin.id);
              combined.push(coin);
            }
          }
        } catch {
          // Page 1 alone is still valid if page 2 hits rate limits
        }
      }

      // Trim to top 20 volatile assets (ordered by volume_desc from CoinGecko before Z-score ranking)
      const volatileTop20 = combined
        .filter((c) => c.current_price > 0 && c.market_cap > 0 && !isExcludedStableOrPegged(c))
        .slice(0, 20);

      if (volatileTop20.length < 8) {
        throw new Error("Insufficient volatile Solana assets returned");
      }

      const snapshot = analyzeSolanaEcosystem(volatileTop20);
      const payload: EcosystemApiPayload = {
        snapshot,
        fetchedAt: new Date().toISOString(),
        source: "coingecko-live",
        tier: config.tier,
        cacheTtlSeconds: COINGECKO_MEDIA_CACHE_TTL_MS / 1000,
        endpointUsed,
      };

      ecosystemCache = {
        data: payload,
        expiresAt: Date.now() + COINGECKO_MEDIA_CACHE_TTL_MS,
      };

      return payload;
    } catch (err) {
      // Stale-while-revalidate fallback if we have a previous live cache
      if (ecosystemCache) {
        return {
          ...ecosystemCache.data,
          source: "coingecko-cache",
          warning: `Serving cached CoinGecko snapshot (${err instanceof Error ? err.message : "upstream error"})`,
        };
      }

      const fallbackSnapshot = analyzeSolanaEcosystem(buildEmergencyFallbackCoins());
      return {
        snapshot: fallbackSnapshot,
        fetchedAt: new Date().toISOString(),
        source: "fallback",
        tier: config.tier,
        cacheTtlSeconds: COINGECKO_MEDIA_CACHE_TTL_MS / 1000,
        endpointUsed,
        warning: `CoinGecko temporarily unavailable (${err instanceof Error ? err.message : "network error"}); displaying reference snapshot.`,
      };
    } finally {
      inFlightFetch = null;
    }
  })();

  return inFlightFetch;
}
