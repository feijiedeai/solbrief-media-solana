import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const ROOT = process.cwd();
const SCREENSHOT_DIR = path.join(ROOT, "public", "screenshots");
const PORT = 3035;
const BASE_URL = `http://127.0.0.1:${PORT}`;

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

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

async function run() {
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

  let serverLogs = "";
  server.stdout.on("data", (d) => (serverLogs += d.toString()));
  server.stderr.on("data", (d) => (serverLogs += d.toString()));

  const consoleErrors = [];
  const pageErrors = [];

  try {
    await waitForServer(BASE_URL);
    const executablePath = resolveChromiumExecutable();
    const browser = await chromium.launch({ headless: true, executablePath });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 45000 });

    // Wait for live SHA-256 hash & Devnet slot & Canvas rendering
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
    await page.waitForTimeout(900);

    // Verify CoinGecko badge text is present & untruncated
    const cgText = await page
      .locator('[data-testid="coingecko-attribution-badge"]')
      .innerText();
    if (!cgText.includes("Data by CoinGecko API")) {
      throw new Error(`Unexpected CoinGecko badge text: ${cgText}`);
    }

    // Verify Canvas has actual rendered pixels
    const canvasDataLen = await page.evaluate(() => {
      const c = document.querySelector('[data-testid="research-card-canvas"]');
      return c ? c.toDataURL("image/png").length : 0;
    });
    if (canvasDataLen < 20000) {
      throw new Error(`Canvas appears blank or incomplete (len=${canvasDataLen})`);
    }

    // Screenshot 1: Full 1440x900 Long-Tail Anomaly Studio
    const shot1 = path.join(SCREENSHOT_DIR, "01-longtail-anomaly-studio.png");
    await page.screenshot({ path: shot1, fullPage: false });
    console.log("Captured:", shot1);

    // Screenshot 2: Select 2nd long-tail anomaly token + switch bias + Copy Markdown + Wire Inspector
    await page.locator('[data-row-index="1"]').click();
    await page.waitForTimeout(350);
    await page.locator('[data-testid="bias-mean-rev"]').click();
    await page
      .locator('[data-testid="analyst-note-input"]')
      .fill(
        "Elevated cross-sectional turnover after 7d breakout — monitoring upper-band mean reversion."
      );
    await page.waitForTimeout(300);

    await page.locator('[data-testid="btn-copy-markdown"]').click();
    await page.locator('[data-testid="btn-inspect-embed"]').click();
    await page.waitForTimeout(250);
    await page.locator('[data-testid="inspector-tab-wire"]').click();
    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="embed-wire-inspector"]');
        return el && el.textContent?.includes("solbrief:v1|");
      },
      { timeout: 20000 }
    );
    await page.waitForTimeout(450);

    // Strict Zero-Occlusion assertion on Top Navbar
    const occlusionCheck = await page.evaluate(() => {
      const header = document.querySelector("header")?.getBoundingClientRect();
      const inspector = document
        .querySelector('[data-testid="embed-wire-inspector"]')
        ?.getBoundingClientRect();
      return { header, inspector };
    });
    if (
      !occlusionCheck.header ||
      !occlusionCheck.inspector ||
      occlusionCheck.inspector.top < occlusionCheck.header.bottom
    ) {
      throw new Error(
        `Topbar occlusion detected! ${JSON.stringify(occlusionCheck)}`
      );
    }

    const shot2 = path.join(
      SCREENSHOT_DIR,
      "02-sector-filter-markdown-export.png"
    );
    await page.screenshot({ path: shot2, fullPage: false });
    console.log("Captured:", shot2);

    // Screenshot 3: Close inspector, return to Bullish, activate Judge Burner & Stamp Proof-of-Call
    await page.locator('[data-testid="btn-inspect-embed"]').click();
    await page.locator('[data-testid="bias-bullish"]').click();
    await page.locator('[data-row-index="0"]').click();
    await page.waitForTimeout(350);

    await page.locator('[data-testid="topbar-judge-burner"]').click();
    await page.waitForTimeout(500);
    await page.locator('[data-testid="btn-stamp-proof"]').click();

    await page.waitForSelector('[data-testid="verified-proof-stamp"]', {
      timeout: 25000,
    });
    await page.waitForTimeout(700);

    const shot3 = path.join(SCREENSHOT_DIR, "03-onchain-proof-of-call.png");
    await page.screenshot({ path: shot3, fullPage: false });
    console.log("Captured:", shot3);

    await browser.close();

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `Runtime errors detected! consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)}`
      );
    }
    console.log("All 3 HD 1440x900 screenshots captured with 0 console/page errors!");
  } finally {
    if (process.platform === "win32" && server.pid) {
      spawn("taskkill", ["/pid", String(server.pid), "/f", "/t"], {
        stdio: "ignore",
      });
    } else {
      server.kill("SIGTERM");
    }
    if (consoleErrors.length || pageErrors.length) {
      console.error("Server logs:\n", serverLogs);
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
