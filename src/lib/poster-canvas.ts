import type {
  AnalystBias,
  AnalyzedSolanaAsset,
  SectorRotationSummary,
} from "./alpha-signals";
import {
  formatCompactUsd,
  formatSignedPct,
  formatSignedZ,
  formatUsdPrice,
} from "./formatters";

export const POSTER_WIDTH = 1200;
export const POSTER_HEIGHT = 675;

export interface PosterRenderInput {
  asset: AnalyzedSolanaAsset;
  sectorSummary?: SectorRotationSummary;
  bias: AnalystBias;
  analystNote: string;
  sha256Hex: string;
  snapshotMinuteUtc: string;
  stampedSignature?: string | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  opts: {
    bg: string;
    border: string;
    color: string;
    font?: string;
    padX?: number;
    height?: number;
  }
): number {
  const font = opts.font ?? "700 13px 'JetBrains Mono', ui-monospace, monospace";
  const padX = opts.padX ?? 12;
  const height = opts.height ?? 28;
  ctx.font = font;
  const textWidth = ctx.measureText(text).width;
  const width = textWidth + padX * 2;

  drawRoundedRect(ctx, x, y, width, height, height / 2);
  ctx.fillStyle = opts.bg;
  ctx.fill();
  ctx.strokeStyle = opts.border;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = opts.color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + height / 2 + 0.5);
  return width;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        // pack remaining words and truncate cleanly if needed
        const rest = [current, ...words.slice(i + 1)].join(" ");
        let trimmed = rest;
        while (
          trimmed.length > 4 &&
          ctx.measureText(`${trimmed}…`).width > maxWidth
        ) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed === rest ? rest : `${trimmed.trim()}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function biasPalette(bias: AnalystBias) {
  if (bias === "BULLISH THESIS") {
    return {
      bg: "rgba(56, 189, 248, 0.16)",
      border: "rgba(56, 189, 248, 0.55)",
      color: "#7DD3FC",
    };
  }
  if (bias === "MEAN REVERSION") {
    return {
      bg: "rgba(236, 72, 153, 0.16)",
      border: "rgba(236, 72, 153, 0.55)",
      color: "#F9A8D4",
    };
  }
  return {
    bg: "rgba(129, 140, 248, 0.18)",
    border: "rgba(129, 140, 248, 0.55)",
    color: "#C7D2FE",
  };
}

function signalPalette(label: AnalyzedSolanaAsset["signalLabel"]) {
  if (label === "LONG-TAIL BREAKOUT") {
    return {
      bg: "rgba(236, 72, 153, 0.22)",
      border: "rgba(236, 72, 153, 0.72)",
      color: "#F472B6",
    };
  }
  if (label === "OVERHEATED") {
    return {
      bg: "rgba(251, 146, 60, 0.2)",
      border: "rgba(251, 146, 60, 0.65)",
      color: "#FDBA74",
    };
  }
  if (label === "STEALTH ACCUMULATION") {
    return {
      bg: "rgba(56, 189, 248, 0.18)",
      border: "rgba(56, 189, 248, 0.65)",
      color: "#38BDF8",
    };
  }
  return {
    bg: "rgba(99, 102, 241, 0.2)",
    border: "rgba(99, 102, 241, 0.65)",
    color: "#A5B4FC",
  };
}

/**
 * Renders the 1200x675 (16:9 HD) SolBrief Studio Research Card directly onto an HTML5 Canvas.
 */
export function renderResearchCardCanvas(
  canvas: HTMLCanvasElement,
  input: PosterRenderInput
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;

  const { asset, bias, analystNote, sha256Hex, snapshotMinuteUtc, stampedSignature } =
    input;

  // 1. Deep Indigo Newsroom Base + Atmospheric Radial Glows
  const bgGrad = ctx.createLinearGradient(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  bgGrad.addColorStop(0, "#070A18");
  bgGrad.addColorStop(0.55, "#0B1026");
  bgGrad.addColorStop(1, "#090D20");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Electric Indigo top-left halo
  const halo1 = ctx.createRadialGradient(180, 90, 20, 180, 90, 460);
  halo1.addColorStop(0, "rgba(99, 102, 241, 0.24)");
  halo1.addColorStop(1, "rgba(99, 102, 241, 0)");
  ctx.fillStyle = halo1;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Glacier Ice top-right halo
  const halo2 = ctx.createRadialGradient(1020, 120, 15, 1020, 120, 420);
  halo2.addColorStop(0, "rgba(56, 189, 248, 0.18)");
  halo2.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = halo2;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Anomaly Magenta lower-left ambient glow
  const halo3 = ctx.createRadialGradient(340, 620, 10, 340, 620, 380);
  halo3.addColorStop(0, "rgba(236, 72, 153, 0.14)");
  halo3.addColorStop(1, "rgba(236, 72, 153, 0)");
  ctx.fillStyle = halo3;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Subtle editorial dot/line grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
  ctx.lineWidth = 1;
  for (let gx = 40; gx < POSTER_WIDTH; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, POSTER_HEIGHT);
    ctx.stroke();
  }
  for (let gy = 40; gy < POSTER_HEIGHT; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(POSTER_WIDTH, gy);
    ctx.stroke();
  }

  // Outer editorial frame
  drawRoundedRect(ctx, 18, 18, POSTER_WIDTH - 36, POSTER_HEIGHT - 36, 20);
  const frameGrad = ctx.createLinearGradient(18, 18, POSTER_WIDTH - 18, POSTER_HEIGHT - 18);
  frameGrad.addColorStop(0, "rgba(99, 102, 241, 0.55)");
  frameGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.45)");
  frameGrad.addColorStop(1, "rgba(236, 72, 153, 0.5)");
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top accent bar
  const topBarGrad = ctx.createLinearGradient(44, 18, 520, 18);
  topBarGrad.addColorStop(0, "#6366F1");
  topBarGrad.addColorStop(0.55, "#38BDF8");
  topBarGrad.addColorStop(1, "#EC4899");
  ctx.fillStyle = topBarGrad;
  ctx.fillRect(44, 18, 360, 4);

  // 2. Masthead Row (y = 42..76)
  // Geometric diamond emblem
  ctx.save();
  ctx.translate(58, 58);
  ctx.fillStyle = "#6366F1";
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 14);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#38BDF8";
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 7);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#F8FAFC";
  ctx.font = "800 18px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("SOLBRIEF STUDIO", 84, 53);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "600 12px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText("SOLANA LONG-TAIL RESEARCH BRIEF", 84, 71);

  // Header Pills (Right-aligned sequence)
  let pillX = 438;
  const wSector = drawPill(ctx, pillX, 44, asset.sector.toUpperCase(), {
    bg: "rgba(30, 41, 82, 0.85)",
    border: "rgba(129, 140, 248, 0.45)",
    color: "#E0E7FF",
  });
  pillX += wSector + 10;

  const bPal = biasPalette(bias);
  const wBias = drawPill(ctx, pillX, 44, bias, bPal);
  pillX += wBias + 10;

  const sPal = signalPalette(asset.signalLabel);
  drawPill(ctx, pillX, 44, asset.signalLabel, sPal);

  // Timestamp right-aligned
  ctx.fillStyle = "#94A3B8";
  ctx.font = "600 12px 'JetBrains Mono', ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText(snapshotMinuteUtc.replace("T", " "), POSTER_WIDTH - 46, 58);
  ctx.textAlign = "left";

  // Hairline divider
  ctx.strokeStyle = "rgba(99, 102, 241, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(44, 92);
  ctx.lineTo(POSTER_WIDTH - 44, 92);
  ctx.stroke();

  // 3. Left Hero Asset Identity + Price + Performance (x = 46..540, y = 108..330)
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 44px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(asset.symbol, 46, 150);

  const symWidth = ctx.measureText(asset.symbol).width;
  ctx.fillStyle = "#94A3B8";
  ctx.font = "600 22px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  const displayName =
    asset.name.length > 22 ? `${asset.name.slice(0, 21)}…` : asset.name;
  ctx.fillText(displayName, 46 + symWidth + 14, 148);

  // Spot price
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "800 50px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(formatUsdPrice(asset.spotPrice), 46, 214);

  // 1h / 24h / 7d pills
  const perfItems = [
    { label: "1H", val: asset.change1h },
    { label: "24H", val: asset.change24h },
    { label: "7D", val: asset.change7d },
  ];
  let perfX = 46;
  for (const item of perfItems) {
    const pos = item.val >= 0;
    const w = drawPill(
      ctx,
      perfX,
      232,
      `${item.label} ${formatSignedPct(item.val, 1)}`,
      {
        bg: pos ? "rgba(56, 189, 248, 0.14)" : "rgba(236, 72, 153, 0.16)",
        border: pos ? "rgba(56, 189, 248, 0.45)" : "rgba(236, 72, 153, 0.48)",
        color: pos ? "#7DD3FC" : "#F472B6",
        font: "700 13px 'JetBrains Mono', ui-monospace, monospace",
        padX: 11,
        height: 28,
      }
    );
    perfX += w + 10;
  }

  // Compact stats row (MCap / 24h Vol / Turnover)
  const statBoxes = [
    { k: "MARKET CAP", v: formatCompactUsd(asset.marketCap) },
    { k: "24H VOLUME", v: formatCompactUsd(asset.volume24h) },
    { k: "VOL / MCAP", v: `${(asset.turnoverRatio * 100).toFixed(1)}%` },
  ];
  statBoxes.forEach((box, idx) => {
    const bx = 46 + idx * 164;
    const by = 276;
    drawRoundedRect(ctx, bx, by, 154, 58, 12);
    ctx.fillStyle = "rgba(18, 25, 56, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(99, 102, 241, 0.24)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 10.5px 'JetBrains Mono', ui-monospace, monospace";
    ctx.textBaseline = "top";
    ctx.fillText(box.k, bx + 12, by + 10);

    ctx.fillStyle = idx === 2 ? "#38BDF8" : "#F8FAFC";
    ctx.font = "800 19px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText(box.v, bx + 12, by + 28);
  });

  // 4. Right HD 7-Day Gradient Area Sparkline Chart (x = 562..1154, y = 108..334)
  const chartX = 562;
  const chartY = 108;
  const chartW = 592;
  const chartH = 226;

  drawRoundedRect(ctx, chartX, chartY, chartW, chartH, 16);
  ctx.fillStyle = "rgba(13, 19, 44, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Chart header
  ctx.fillStyle = "#CBD5E1";
  ctx.font = "700 12px 'JetBrains Mono', ui-monospace, monospace";
  ctx.textBaseline = "top";
  ctx.fillText("7-DAY PRICE CORRIDOR & SPARKLINE (COINGECKO)", chartX + 18, chartY + 14);

  ctx.textAlign = "right";
  ctx.fillStyle = "#7DD3FC";
  ctx.fillText(
    `RANGE POS ${asset.rangePositionPct.toFixed(1)}%`,
    chartX + chartW - 18,
    chartY + 14
  );
  ctx.textAlign = "left";

  const spark = asset.sparkline7d.length >= 2 ? asset.sparkline7d : [asset.spotPrice, asset.spotPrice];
  const padL = 22;
  const padR = 24;
  const padT = 46;
  const padB = 34;
  const plotX = chartX + padL;
  const plotY = chartY + padT;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const minVal = Math.min(...spark);
  const maxVal = Math.max(...spark);
  const span = maxVal - minVal || Math.max(minVal * 0.01, 1e-8);

  let minIdx = 0;
  let maxIdx = 0;
  spark.forEach((v, i) => {
    if (v < spark[minIdx]) minIdx = i;
    if (v > spark[maxIdx]) maxIdx = i;
  });

  const coords = spark.map((v, i) => ({
    x: plotX + (i / Math.max(1, spark.length - 1)) * plotW,
    y: plotY + plotH - ((v - minVal) / span) * plotH,
    v,
  }));

  // Horizontal dashed median gridlines
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1;
  [0, 0.5, 1].forEach((ratio) => {
    const gy = plotY + plotH * ratio;
    ctx.beginPath();
    ctx.moveTo(plotX, gy);
    ctx.lineTo(plotX + plotW, gy);
    ctx.stroke();
  });
  ctx.restore();

  // Gradient area fill under sparkline
  const areaGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
  areaGrad.addColorStop(0, "rgba(56, 189, 248, 0.34)");
  areaGrad.addColorStop(0.55, "rgba(99, 102, 241, 0.14)");
  areaGrad.addColorStop(1, "rgba(99, 102, 241, 0.0)");

  ctx.beginPath();
  ctx.moveTo(coords[0].x, plotY + plotH);
  coords.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(coords[coords.length - 1].x, plotY + plotH);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Crisp glowing gradient stroke
  const lineGrad = ctx.createLinearGradient(plotX, 0, plotX + plotW, 0);
  lineGrad.addColorStop(0, "#6366F1");
  lineGrad.addColorStop(0.6, "#38BDF8");
  lineGrad.addColorStop(1, asset.change7d >= 0 ? "#7DD3FC" : "#EC4899");
  ctx.beginPath();
  coords.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  // 7d High Marker
  const hiPt = coords[maxIdx];
  ctx.fillStyle = "#38BDF8";
  ctx.beginPath();
  ctx.arc(hiPt.x, hiPt.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  const hiLabel = `7D HIGH ${formatUsdPrice(maxVal)}`;
  ctx.font = "700 11px 'JetBrains Mono', ui-monospace, monospace";
  const hiTextW = ctx.measureText(hiLabel).width;
  const hiBoxX = Math.min(
    Math.max(hiPt.x - hiTextW / 2 - 6, plotX),
    plotX + plotW - hiTextW - 14
  );
  const hiBoxY = Math.max(plotY - 12, chartY + 34);
  drawRoundedRect(ctx, hiBoxX, hiBoxY, hiTextW + 12, 20, 6);
  ctx.fillStyle = "rgba(8, 11, 26, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#7DD3FC";
  ctx.textBaseline = "middle";
  ctx.fillText(hiLabel, hiBoxX + 6, hiBoxY + 10.5);

  // 7d Low Marker
  const loPt = coords[minIdx];
  ctx.fillStyle = "#EC4899";
  ctx.beginPath();
  ctx.arc(loPt.x, loPt.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  const loLabel = `7D LOW ${formatUsdPrice(minVal)}`;
  const loTextW = ctx.measureText(loLabel).width;
  const loBoxX = Math.min(
    Math.max(loPt.x - loTextW / 2 - 6, plotX),
    plotX + plotW - loTextW - 14
  );
  const loBoxY = plotY + plotH + 7;
  drawRoundedRect(ctx, loBoxX, loBoxY, loTextW + 12, 20, 6);
  ctx.fillStyle = "rgba(8, 11, 26, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(236, 72, 153, 0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#F472B6";
  ctx.fillText(loLabel, loBoxX + 6, loBoxY + 10.5);

  // Latest spot glowing dot
  const lastPt = coords[coords.length - 1];
  ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
  ctx.beginPath();
  ctx.arc(lastPt.x, lastPt.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(lastPt.x, lastPt.y, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // 5. Three Horizontal Quantitative Gauges (y = 352..442)
  const gauges = [
    {
      title: "TURNOVER Z-SCORE",
      valueText: `${formatSignedZ(asset.turnoverZScore)} · P${Math.round(asset.turnoverPercentile)}`,
      fillRatio: Math.max(0.06, Math.min(1, (asset.turnoverZScore + 1.5) / 4.2)),
      colorA: "#6366F1",
      colorB: "#EC4899",
    },
    {
      title: "7D RANGE POSITION",
      valueText: `${asset.rangePositionPct.toFixed(1)}% OF CORRIDOR`,
      fillRatio: Math.max(0.04, Math.min(1, asset.rangePositionPct / 100)),
      colorA: "#6366F1",
      colorB: "#38BDF8",
    },
    {
      title: "CONVICTION SCORE",
      valueText: `${asset.convictionScore} / 100`,
      fillRatio: Math.max(0.05, Math.min(1, asset.convictionScore / 100)),
      colorA: "#38BDF8",
      colorB: "#818CF8",
    },
  ];

  const gaugeW = 356;
  const gaugeGap = 20;
  gauges.forEach((g, idx) => {
    const gx = 46 + idx * (gaugeW + gaugeGap);
    const gy = 352;
    drawRoundedRect(ctx, gx, gy, gaugeW, 82, 14);
    ctx.fillStyle = "rgba(15, 21, 48, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(99, 102, 241, 0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textBaseline = "top";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 11px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText(g.title, gx + 16, gy + 14);

    ctx.textAlign = "right";
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 16px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText(g.valueText, gx + gaugeW - 16, gy + 11);
    ctx.textAlign = "left";

    // Track
    const barX = gx + 16;
    const barY = gy + 48;
    const barW = gaugeW - 32;
    const barH = 14;
    drawRoundedRect(ctx, barX, barY, barW, barH, 7);
    ctx.fillStyle = "rgba(30, 41, 82, 0.95)";
    ctx.fill();

    // Fill
    const fillW = Math.max(14, barW * g.fillRatio);
    const gGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
    gGrad.addColorStop(0, g.colorA);
    gGrad.addColorStop(1, g.colorB);
    drawRoundedRect(ctx, barX, barY, fillW, barH, 7);
    ctx.fillStyle = gGrad;
    ctx.fill();
  });

  // 6. Editorial Insight Box (y = 452..588)
  const boxX = 46;
  const boxY = 452;
  const boxW = POSTER_WIDTH - 92;
  const boxH = 136;

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 14);
  ctx.fillStyle = "rgba(16, 22, 50, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(99, 102, 241, 0.3)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Left vertical magenta-to-ice bar
  const ruleGrad = ctx.createLinearGradient(0, boxY + 14, 0, boxY + boxH - 14);
  ruleGrad.addColorStop(0, "#38BDF8");
  ruleGrad.addColorStop(1, "#EC4899");
  drawRoundedRect(ctx, boxX + 16, boxY + 16, 4, boxH - 32, 2);
  ctx.fillStyle = ruleGrad;
  ctx.fill();

  ctx.textBaseline = "top";
  ctx.fillStyle = "#7DD3FC";
  ctx.font = "700 11.5px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText("QUANTITATIVE EDITORIAL BRIEF & ANALYST THESIS", boxX + 32, boxY + 14);

  const textMaxW = boxW - 56;
  ctx.fillStyle = "#E2E8F0";
  ctx.font = "500 15px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  const line1 = wrapTextLines(ctx, `• ${asset.autoInsights[0]}`, textMaxW, 1)[0] ?? "";
  const line2 = wrapTextLines(ctx, `• ${asset.autoInsights[1]}`, textMaxW, 1)[0] ?? "";
  ctx.fillText(line1, boxX + 32, boxY + 38);
  ctx.fillText(line2, boxX + 32, boxY + 64);

  const cleanNote = analystNote.trim() || asset.autoInsights[0];
  ctx.fillStyle = "#F9A8D4";
  ctx.font = "700 14.5px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  const noteLines = wrapTextLines(
    ctx,
    `DESK NOTE (${bias}): ${cleanNote}`,
    textMaxW,
    2
  );
  noteLines.forEach((nl, i) => {
    ctx.fillText(nl, boxX + 32, boxY + 94 + i * 19);
  });

  // 7. Footer Proof Hash & Mandatory CoinGecko Attribution (y = 606..644)
  ctx.strokeStyle = "rgba(99, 102, 241, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(46, 604);
  ctx.lineTo(POSTER_WIDTH - 46, 604);
  ctx.stroke();

  const hashPrefix = sha256Hex ? sha256Hex.slice(0, 24) : "computing…";
  const stampTag = stampedSignature
    ? `SOLANA PROOF-OF-CALL STAMPED (${stampedSignature.slice(0, 10)}…)`
    : "VERIFIED SHA-256 THESIS HASH";

  ctx.textBaseline = "middle";
  ctx.fillStyle = stampedSignature ? "#38BDF8" : "#A5B4FC";
  ctx.font = "700 12px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(`${stampTag}: ${hashPrefix}`, 46, 628);

  ctx.textAlign = "right";
  ctx.fillStyle = "#CBD5E1";
  ctx.font = "700 13.5px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  ctx.fillText("Data by CoinGecko API · SolBrief Studio", POSTER_WIDTH - 46, 628);
  ctx.textAlign = "left";
}
