# SolBrief Studio — Solana Long-Tail Anomaly Scanner, Research Card Generator & Proof-of-Call Registry

**SolBrief Studio** is an original **Analytics, Data & Media** publishing desk built for the Solana ecosystem. Powered by a live server-side **CoinGecko API** Solana ecosystem scanner and **Solana Devnet** cryptographic timestamping, SolBrief answers the core question behind high-signal crypto journalism: *"Is the insight original and accurate, and would people share it?"*

- **Live Demo URL**: https://solbrief-media-solana.netlify.app
- **Demo Video (2K HD)**: https://youtu.be/rSurrjgQK48
- **GitHub Repository**: https://github.com/feijiedeai/solbrief-media-solana
- **Track**: Analytics, Data & Media (Solana + CoinGecko API)
- **Network**: Solana Devnet (`ComputeBudgetProgram` + `SPL Memo v1` Proof-of-Call Registry)
- **Media Outputs**: Native `1200×675` HD PNG Research Cards (HTML5 Canvas 2D), Formatted Markdown Newsletter Briefs, Structured Thesis JSON & Solana Wire Inspector

---

## Product Screenshots (1440×900 Live CoinGecko API & Solana Devnet)

### 1. Long-Tail Anomaly Studio — 4-Sector Rotation Strip, Turnover Z-Score Scanner & Live 1200×675 Canvas Poster
![SolBrief Studio Long-Tail Anomaly Desk](./public/screenshots/01-longtail-anomaly-studio.png)

### 2. Multi-Asset Analysis, Markdown Newsletter Export & Zero-Occlusion Solana Wire Inspector
![SolBrief Studio Sector Filter and Wire Inspector](./public/screenshots/02-sector-filter-markdown-export.png)

### 3. Instant Judge Burner — Verified SHA-256 Proof-of-Call Stamp & Live Devnet Solscan Registry
![SolBrief Studio On-Chain Proof-of-Call Stamp](./public/screenshots/03-onchain-proof-of-call.png)

---

## How Coingecko API is used

SolBrief Studio accesses CoinGecko exclusively through a server-only analytics pipeline ([`src/lib/coingecko-media.ts`](src/lib/coingecko-media.ts)) exposed at [`GET /api/coingecko/ecosystem`](src/app/api/coingecko/ecosystem/route.ts). No CoinGecko key is ever prefixed with `NEXT_PUBLIC_` or shipped in client bundles.

1. **Multi-Tier Server-Only Key Resolution (`resolveCoinGeckoConfig`)**
   - Automatically resolves `COINGECKO_PRO_API_KEY` (`https://pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key`), then `COINGECKO_DEMO_API_KEY` (`https://api.coingecko.com/api/v3` with `x-cg-demo-api-key`), and gracefully falls back to the public CoinGecko v3 endpoint when no key is configured.
2. **Solana Ecosystem Cross-Sectional Scan & Stablecoin Filtering**
   - Queries `/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=25&page=1&sparkline=true&price_change_percentage=1h,24h,7d` (and supplements with `page=2` when pegged assets occupy top volume slots) to curate **16–20 genuine volatile Solana ecosystem tokens**.
   - Automatically excludes pegged stablecoins and wrapped duplicates (`usdc`, `usdt`, `pyusd`, `usds`, `usd1`, `usdg`, `wsol`, etc.) so cross-sectional volatility and turnover Z-scores reflect real capital rotation rather than stablecoin churn.
3. **120-Second Server-Side Memory SWR Cache & Promise Deduplication**
   - Uses a `120_000 ms` in-memory SWR cache (`COINGECKO_MEDIA_CACHE_TTL_MS`) combined with in-flight `Promise` deduplication to protect upstream rate limits across concurrent page loads and refresh clicks.

---

## How Solana is used

SolBrief Studio solves crypto research media's oldest credibility problem — **analysts quietly deleting or editing calls after the market moves** — by anchoring every published brief's cryptographic fingerprint onto Solana Devnet:

1. **Web Crypto SHA-256 Thesis Fingerprinting (`src/lib/thesis-hash.ts`)**
   - Deterministically serializes the active brief (`schema`, `symbol`, `coinId`, `sector`, `bias`, `spotPriceUsd`, `turnoverZScore`, `rangePositionPct`, `convictionScore`, `signalLabel`, `analystNote`, `snapshotMinuteUtc`) and hashes it via the standard Web Crypto API (`crypto.subtle.digest("SHA-256", ...)`).
2. **3-Instruction Solana Devnet Proof-of-Call Transaction (`src/lib/solana-tx.ts`)**
   - Fetches a live Solana Devnet `recentBlockhash` and compiles a compact `< 1232`-byte wire transaction containing:
     1. `ComputeBudgetProgram.setComputeUnitLimit` (`120,000` CU)
     2. `ComputeBudgetProgram.setComputeUnitPrice` (`25,000` micro-lamports)
     3. `SPL Memo` (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`) carrying the machine-parseable Proof-of-Call record:
        `solbrief:v1|sym=<SYM>|bias=<BIAS>|spot=<SPOT>|z=<Z>|score=<SCORE>|sha256=<HEX16>`
3. **Wallet Standard & Zero-Extension Instant Judge Burner**
   - Integrates `@solana/wallet-adapter-react` (Wallet Standard auto-discovery for Phantom, Backpack, Solflare) alongside a session-scoped **`Instant Judge Burner`** stored strictly in browser `sessionStorage`.
   - When the active signer holds Devnet SOL, SolBrief broadcasts and confirms the transaction live on Devnet with a direct `https://solscan.io/tx/<sig>?cluster=devnet` link. When public Devnet faucets return HTTP 410/429 and balance is `0 SOL`, SolBrief signs the live-blockhash transaction offline with Ed25519, verifies `Transaction.from(bytes).verifySignatures() === true`, and pins an honest **`Verified Proof-of-Call Stamp (ED25519 VERIFIED)`** directly above the live Devnet `getSignaturesForAddress` feed.
4. **Multi-RPC Automatic Failover (`src/lib/solana-rpc.ts`)**
   - Wraps `@solana/web3.js` `Connection` in `DevnetFallbackRpc` with per-call timeouts and automatic failover across Devnet RPC endpoints while displaying live Devnet Slot and RPC latency in the top bar.

---

## Original Analytics Methodology & Media Export

All three quantitative models live in pure, unit-tested TypeScript ([`src/lib/alpha-signals.ts`](src/lib/alpha-signals.ts)):

1. **Long-Tail Turnover Z-Score**:
   - Computes daily liquidity turnover `turnoverRatio = volume24h / marketCap` for each non-stablecoin Solana asset, derives the cross-sectional mean and standard deviation across the cohort, and outputs `turnoverZScore = (turnoverRatio - mean) / std` plus percentile rank. This immediately surfaces mid- and long-tail tokens experiencing abnormal capital rotation ahead of headline market-cap rankings.
2. **7d Range Position, Momentum Acceleration & `0–100` Conviction Score**:
   - Computes the current spot percentile within the 7-day CoinGecko sparkline corridor (`rangePositionPct` in `[0, 100%]`) and short-term impulse acceleration (`change1h - change24h / 24`), combining them with cross-sectional Turnover Z-Score and multi-horizon trend alignment into a bounded `0–100 Conviction Score` and deterministic regime tag (`LONG-TAIL BREAKOUT`, `STEALTH ACCUMULATION`, `MEAN REVERSION`, or `OVERHEATED`).
3. **4-Sector Solana Capital Rotation Aggregation**:
   - Maps every scanned asset into `DeFi`, `Infra & Staking`, `DePIN & AI`, or `Consumer & Meme` and calculates sector volume share (summing to 100%), average turnover, and market-cap-weighted 24h and 7d momentum to highlight the day's leading capital magnet.
4. **One-Click Shareable Media Studio (`src/lib/poster-canvas.ts`)**:
   - **Download `1200×675` PNG Card**: Real-time HTML5 `<canvas>` 2D renderer producing a publication-ready 16:9 social graphic with 7d gradient area sparkline, 7d high/low callouts, three quantitative gauges, custom analyst desk note, SHA-256 proof hash, and CoinGecko attribution.
   - **Copy Markdown Newsletter Brief**: Generates a structured Markdown table, quantitative bullets, desk call, and Solscan/SHA-256 verification footer ready for Substack, Paragraph, or X Articles.
   - **Safe-Area Embed & Wire Inspector**: Inline inspector strictly beneath the fixed `h-14` header displaying canonical `solbrief.thesis.v1` JSON and compiled Solana Devnet wire transaction bytes.

---

## Local Setup & Environment Variables

```bash
# 1. Install dependencies
pnpm install

# 2. Configure optional server-only CoinGecko API keys (never use NEXT_PUBLIC_)
cp .env.example .env.local

# 3. Run unit + live CoinGecko / Solana Devnet integration tests
pnpm run test

# 4. Verify lint, TypeScript strict check, and production build
pnpm run lint
pnpm run typecheck
pnpm run build

# 5. Start the production server locally
pnpm run start
```

### Environment Variables (`.env.example`)

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `COINGECKO_PRO_API_KEY` | Server-only | Optional CoinGecko Pro key (priority 1). |
| `COINGECKO_DEMO_API_KEY` | Server-only | Optional CoinGecko Demo key (priority 2; falls back to public v3 if unset). |
| `NEXT_PUBLIC_SOLANA_DEVNET_RPCS` | Client/Server | Optional comma-separated Solana Devnet RPC endpoints for `DevnetFallbackRpc`. |

---

## Attribution

Market prices, 7-day sparklines, volumes, and Solana ecosystem rankings are powered by [CoinGecko API](https://www.coingecko.com/en/api) — **Data by Coingecko API**.
