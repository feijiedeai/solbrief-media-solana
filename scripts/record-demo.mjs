import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const ROOT = process.cwd();
const ARTIFACTS_DIR = path.join(ROOT, "artifacts");
const RAW_VIDEO_DIR = path.join(ARTIFACTS_DIR, "raw-video");
const OUTPUT_MP4 = path.join(ARTIFACTS_DIR, "solbrief-demo.mp4");
const PORT = 3036;
const BASE_URL = `http://127.0.0.1:${PORT}`;

fs.mkdirSync(RAW_VIDEO_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function resolveChromiumExecutable() {
  try {
    const defaultPath = chromium.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) return defaultPath;
  } catch {
    // fallback to cached local ms-playwright Chromium
  }
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const cacheDir = path.join(localAppData, "ms-playwright");
    if (fs.existsSync(cacheDir)) {
      const dirs = fs
        .readdirSync(cacheDir)
        .filter((d) => d.startsWith("chromium-"))
        .sort()
        .reverse();
      for (const dir of dirs) {
        for (const candidate of [
          path.join(cacheDir, dir, "chrome-win64", "chrome.exe"),
          path.join(cacheDir, dir, "chrome-win", "chrome.exe"),
        ]) {
          if (fs.existsSync(candidate)) return candidate;
        }
      }
    }
  }
  return undefined;
}

function probeMedia(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "stream=codec_type,codec_name,width,height,duration:format=duration,size",
      "-of",
      "json",
      filePath,
    ],
    { encoding: "utf8" }
  );
  return JSON.parse(out);
}

// Electric Glacier Ice-Blue glowing Bezier cursor (distinct from previous projects!)
async function injectIceBlueCursor(page) {
  await page.evaluate(() => {
    if (document.getElementById("__solbrief_cursor")) return;

    const cursor = document.createElement("div");
    cursor.id = "__solbrief_cursor";
    cursor.style.position = "fixed";
    cursor.style.left = "720px";
    cursor.style.top = "450px";
    cursor.style.width = "26px";
    cursor.style.height = "26px";
    cursor.style.pointerEvents = "none";
    cursor.style.zIndex = "2147483647";
    cursor.style.transform = "translate(-4px, -4px)";
    cursor.style.filter =
      "drop-shadow(0 0 8px rgba(56, 189, 248, 0.95)) drop-shadow(0 2px 4px rgba(8, 11, 26, 0.9))";
    cursor.innerHTML = `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 3L21 12.2L13.2 14.3L10.3 22L4 3Z" fill="#E0F2FE" stroke="#0284C7" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="4" cy="3" r="2.2" fill="#38BDF8"/>
    </svg>`;
    document.body.appendChild(cursor);

    window.__cursorPos = { x: 720, y: 450 };

    window.__moveCursorTo = async (tx, ty, durationMs = 520) => {
      const start = performance.now();
      const sx = window.__cursorPos.x;
      const sy = window.__cursorPos.y;
      // Cubic bezier control points for silky human arc
      const cx1 = sx + (tx - sx) * 0.35 + (ty - sy) * 0.08;
      const cy1 = sy + (ty - sy) * 0.18 - (tx - sx) * 0.05;
      const cx2 = sx + (tx - sx) * 0.72;
      const cy2 = sy + (ty - sy) * 0.88;

      await new Promise((resolve) => {
        function step(now) {
          const rawT = Math.min(1, (now - start) / durationMs);
          // easeInOutCubic
          const t =
            rawT < 0.5
              ? 4 * rawT * rawT * rawT
              : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
          const mt = 1 - t;
          const x =
            mt * mt * mt * sx +
            3 * mt * mt * t * cx1 +
            3 * mt * t * t * cx2 +
            t * t * t * tx;
          const y =
            mt * mt * mt * sy +
            3 * mt * mt * t * cy1 +
            3 * mt * t * t * cy2 +
            t * t * t * ty;

          cursor.style.left = `${x.toFixed(1)}px`;
          cursor.style.top = `${y.toFixed(1)}px`;
          window.__cursorPos = { x, y };
          if (rawT < 1) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      });
    };

    window.__cursorRipple = (x, y) => {
      const ring = document.createElement("div");
      ring.style.position = "fixed";
      ring.style.left = `${x - 18}px`;
      ring.style.top = `${y - 18}px`;
      ring.style.width = "36px";
      ring.style.height = "36px";
      ring.style.borderRadius = "9999px";
      ring.style.border = "2.5px solid #38BDF8";
      ring.style.boxShadow = "0 0 14px rgba(56, 189, 248, 0.85)";
      ring.style.pointerEvents = "none";
      ring.style.zIndex = "2147483646";
      ring.style.opacity = "0.95";
      ring.style.transform = "scale(0.35)";
      ring.style.transition = "transform 420ms ease-out, opacity 420ms ease-out";
      document.body.appendChild(ring);
      requestAnimationFrame(() => {
        ring.style.transform = "scale(1.65)";
        ring.style.opacity = "0";
      });
      setTimeout(() => ring.remove(), 460);
    };
  });
}

async function glideAndClick(page, selector, durationMs = 520) {
  const loc = page.locator(selector).first();
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  if (!box) throw new Error(`Element not found for glideAndClick: ${selector}`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(
    ([tx, ty, d]) => window.__moveCursorTo(tx, ty, d),
    [x, y, durationMs]
  );
  await page.evaluate(([tx, ty]) => window.__cursorRipple(tx, ty), [x, y]);
  await loc.click();
}

async function glideTo(page, selector, durationMs = 560) {
  const loc = page.locator(selector).first();
  const box = await loc.boundingBox();
  if (!box) return;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(
    ([tx, ty, d]) => window.__moveCursorTo(tx, ty, d),
    [x, y, durationMs]
  );
}

async function waitUntilElapsed(startTimeMs, targetSec) {
  const remaining = Math.round(targetSec * 1000 - (Date.now() - startTimeMs));
  if (remaining > 0) {
    await new Promise((r) => setTimeout(r, remaining));
  }
}

async function run() {
  const manifestPath = path.join(ARTIFACTS_DIR, "audio", "manifest.json");
  const reuseAudio =
    process.argv.includes("--reuse-audio") && fs.existsSync(manifestPath);

  if (!reuseAudio) {
    // 1. Generate AvaMultilingualNeural broadcast voiceover first so we know exact cue durations
    console.log("Generating neural voiceover via edge-tts (AvaMultilingualNeural)...");
    execFileSync("python", [path.join(ROOT, "scripts", "voiceover.py")], {
      stdio: "inherit",
    });
  } else {
    console.log("Reusing pre-synthesized AvaMultilingualNeural voiceover manifest...");
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const scenes = manifest.scenes;
  const pauseSec = manifest.pauseSec;
  const totalAudioSec = manifest.totalDurationSec;

  // Compute cumulative scene end timestamps
  const sceneBounds = [];
  let cursorTime = 0;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const start = cursorTime;
    const end = start + s.durationSec;
    sceneBounds.push({ id: s.id, start, end });
    cursorTime = end + (i < scenes.length - 1 ? pauseSec : 0);
  }
  console.log("Audio scene timetable:", sceneBounds, "Total:", totalAudioSec);

  // 2. Start local production Next.js server & pre-warm CoinGecko cache
  const isWin = process.platform === "win32";
  const nextBin = path.resolve(
    ROOT,
    "node_modules",
    ".bin",
    isWin ? "next.cmd" : "next"
  );
  const server = isWin
    ? spawn("cmd.exe", ["/c", nextBin, "start", "-H", "127.0.0.1", "-p", String(PORT)], {
        cwd: ROOT,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, NODE_ENV: "production" },
      })
    : spawn(nextBin, ["start", "-H", "127.0.0.1", "-p", String(PORT)], {
        cwd: ROOT,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, NODE_ENV: "production" },
      });

  const consoleErrors = [];
  const pageErrors = [];
  let videoPath = null;

  try {
    await waitForServer(BASE_URL);
    // Pre-warm CoinGecko 120s server cache so recording opens with instant live data
    await fetch(`${BASE_URL}/api/coingecko/ecosystem`);

    const executablePath = resolveChromiumExecutable();
    const browser = await chromium.launch({ headless: true, executablePath });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      permissions: ["clipboard-read", "clipboard-write"],
      recordVideo: {
        dir: RAW_VIDEO_DIR,
        size: { width: 1440, height: 900 },
      },
    });

    const page = await context.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForFunction(
      () => {
        const hashEl = document.querySelector('[data-testid="live-sha256-hash"]');
        const slotEl = document.querySelector('[data-testid="devnet-health-pill"]');
        return (
          hashEl &&
          /^[a-f0-9]{64}$/.test(hashEl.textContent?.trim() ?? "") &&
          slotEl &&
          slotEl.textContent?.includes("#")
        );
      },
      { timeout: 25000 }
    );
    await injectIceBlueCursor(page);

    // Record exact moment video choreography starts (offset ~1.2s from context creation, we trim cleanly during muxing!)
    const t0 = Date.now();
    const recordStartWall = t0;

    // === SCENE 1: Intro + Sector Rotation Strip ===
    const s1 = sceneBounds[0];
    await glideTo(page, '[data-testid="coingecko-attribution-badge"]', 650);
    await page.waitForTimeout(1400);
    await glideTo(page, '[data-testid="devnet-health-pill"]', 600);
    await page.waitForTimeout(1500);
    await glideAndClick(page, '[data-testid="sector-card-defi"]', 650);
    await page.waitForTimeout(1800);
    await glideAndClick(page, '[data-testid="sector-card-depin-ai"]', 650);
    await page.waitForTimeout(1800);
    await glideAndClick(page, '[data-testid="sector-card-consumer-meme"]', 650);
    await page.waitForTimeout(1600);
    await glideAndClick(page, '[data-testid="sector-filter-all"]', 600);
    await waitUntilElapsed(t0, s1.end + 0.25);

    // === SCENE 2: Long-Tail Anomaly & Turnover Z-Score Scanner ===
    const s2 = sceneBounds[1];
    await glideAndClick(page, '[data-testid="sort-conviction"]', 580);
    await page.waitForTimeout(2100);
    await glideAndClick(page, '[data-testid="sort-momentum"]', 580);
    await page.waitForTimeout(2100);
    await glideAndClick(page, '[data-testid="sort-zscore"]', 580);
    await page.waitForTimeout(1800);
    await glideAndClick(page, '[data-row-index="1"]', 620);
    await page.waitForTimeout(2400);
    await glideAndClick(page, '[data-row-index="0"]', 620);
    await waitUntilElapsed(t0, s2.end + 0.25);

    // === SCENE 3: Shareable 1200x675 Canvas Research Card Studio + PNG & Markdown Exports ===
    const s3 = sceneBounds[2];
    await glideTo(page, '[data-testid="research-card-canvas"]', 600);
    await page.waitForTimeout(2200);
    await glideAndClick(page, '[data-testid="bias-mean-rev"]', 550);
    await page.waitForTimeout(1700);
    await glideAndClick(page, '[data-testid="bias-bullish"]', 550);
    await page.waitForTimeout(1200);

    const TARGET_DESK_NOTE =
      "Abnormal long-tail turnover breakout confirmed — tracking continuation above 7d midpoint.";
    const noteInput = page.locator('[data-testid="analyst-note-input"]');
    await glideAndClick(page, '[data-testid="analyst-note-input"]', 550);
    await noteInput.fill("");
    const words = TARGET_DESK_NOTE.split(" ");
    let builtNote = "";
    for (let i = 0; i < words.length; i++) {
      builtNote = i === 0 ? words[i] : `${builtNote} ${words[i]}`;
      await noteInput.fill(builtNote);
      await page.waitForTimeout(160);
    }
    const verifiedNote = await noteInput.inputValue();
    if (verifiedNote !== TARGET_DESK_NOTE) {
      throw new Error(
        `DESK CALL spacing mismatch! expected=${JSON.stringify(TARGET_DESK_NOTE)} got=${JSON.stringify(verifiedNote)}`
      );
    }
    await page.waitForTimeout(900);

    await glideAndClick(page, '[data-testid="btn-download-png"]', 580);
    await page.waitForTimeout(1700);
    await glideAndClick(page, '[data-testid="btn-copy-markdown"]', 580);
    await waitUntilElapsed(t0, s3.end + 0.25);

    // === SCENE 4: Safe-Area Inline Inspector (Thesis JSON & Solana Devnet Wire Bytes) ===
    const s4 = sceneBounds[3];
    await glideAndClick(page, '[data-testid="btn-inspect-embed"]', 560);
    await page.waitForTimeout(2800);
    await glideAndClick(page, '[data-testid="inspector-tab-wire"]', 560);
    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="embed-wire-inspector"]');
        return el && el.textContent?.includes("solbrief:v1|");
      },
      { timeout: 20000 }
    );
    await page.waitForTimeout(2400);
    await glideTo(page, '[data-testid="embed-wire-inspector"]', 550);
    await waitUntilElapsed(t0, s4.end - 0.8);
    await glideAndClick(page, '[data-testid="btn-inspect-embed"]', 520);
    await waitUntilElapsed(t0, s4.end + 0.25);

    // === SCENE 5: On-Chain Proof-of-Call (Web Crypto SHA-256 + Instant Judge Burner + Solscan) ===
    const s5 = sceneBounds[4];
    await glideTo(page, '[data-testid="live-sha256-hash"]', 580);
    await page.waitForTimeout(2200);
    await glideAndClick(page, '[data-testid="topbar-judge-burner"]', 600);
    await page.waitForTimeout(1600);
    await glideAndClick(page, '[data-testid="btn-stamp-proof"]', 600);
    await page.waitForSelector('[data-testid="verified-proof-stamp"]', {
      timeout: 25000,
    });
    await page.waitForTimeout(2000);
    await glideTo(page, '[data-testid="pinned-solscan-link"]', 600);
    await page.waitForTimeout(1800);
    await glideTo(page, '[data-testid="research-card-canvas"]', 650);

    // Settle gracefully right at audio end
    await waitUntilElapsed(t0, Math.max(totalAudioSec, s5.end) + 0.15);

    const elapsedChoreographySec = (Date.now() - recordStartWall) / 1000;
    const vid = page.video();
    await context.close();
    await browser.close();
    videoPath = await vid.path();

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `Video recording had errors! consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)}`
      );
    }

    // Determine exact startup trim so audio cue 0.00s aligns to choreography t0!
    const rawProbe = probeMedia(videoPath);
    const rawDuration = Number(rawProbe.format.duration);
    const trimStart = Math.max(0, rawDuration - elapsedChoreographySec);
    console.log(
      `Raw video: ${rawDuration.toFixed(2)}s, choreography: ${elapsedChoreographySec.toFixed(2)}s, trimStart: ${trimStart.toFixed(2)}s`
    );

    // Mux H.264 yuv420p + AAC 192k +faststart, trimming exact video length to audio duration
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-ss",
        trimStart.toFixed(3),
        "-i",
        videoPath,
        "-i",
        manifest.masterAudio,
        "-t",
        totalAudioSec.toFixed(3),
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-r",
        "30",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        OUTPUT_MP4,
      ],
      { stdio: "inherit" }
    );

    const finalProbe = probeMedia(OUTPUT_MP4);
    const vStream = finalProbe.streams.find((s) => s.codec_type === "video");
    const aStream = finalProbe.streams.find((s) => s.codec_type === "audio");
    const vDur = Number(vStream.duration);
    const aDur = Number(aStream.duration);
    const delta = Math.abs(vDur - aDur);
    console.log("FINAL MP4 PROBE:", {
      path: OUTPUT_MP4,
      resolution: `${vStream.width}x${vStream.height}`,
      videoCodec: vStream.codec_name,
      audioCodec: aStream.codec_name,
      videoDuration: vDur,
      audioDuration: aDur,
      avDeltaSec: Number(delta.toFixed(4)),
      sizeMB: Number((Number(finalProbe.format.size) / (1024 * 1024)).toFixed(2)),
    });

    if (delta >= 0.3) {
      throw new Error(`Audio/video sync delta ${delta}s exceeds 0.3s limit!`);
    }
  } finally {
    if (process.platform === "win32" && server.pid) {
      spawn("taskkill", ["/pid", String(server.pid), "/f", "/t"], {
        stdio: "ignore",
      });
    } else {
      server.kill("SIGTERM");
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
