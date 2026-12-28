import { chromium } from "@playwright/test";
import { spawnSync } from "node:child_process";

const targetUrl =
  process.env.AUDIT_URL || "http://127.0.0.1:3005/en/actors/cillian-murphy";
const maxLcpMs = Number(process.env.MAX_LCP_MS || 1200);
const iterations = Number(process.env.AUDIT_RUNS || 20);

function tryLighthouseCli() {
  const lh = spawnSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    [
      "--no-install",
      "lighthouse",
      targetUrl,
      "--output=json",
      "--quiet",
      "--chrome-flags=--headless=new --no-sandbox",
      "--form-factor=mobile",
      "--screenEmulation.mobile=true",
    ],
    { encoding: "utf8", timeout: 90_000 }
  );

  if (lh.status === 0 && lh.stdout) {
    try {
      const report = JSON.parse(lh.stdout);
      const perfScore = Math.round(
        (report.categories?.performance?.score || 0) * 100
      );
      const lcpMs = Math.round(
        report.audits?.["largest-contentful-paint"]?.numericValue || 0
      );
      const cls =
        report.audits?.["cumulative-layout-shift"]?.numericValue ?? 0;
      console.log(
        JSON.stringify(
          {
            runner: "lighthouse-cli",
            url: targetUrl,
            performanceScore: perfScore,
            lcpMs,
            cls,
            passed: lcpMs > 0 && lcpMs < maxLcpMs,
          },
          null,
          2
        )
      );
      return lcpMs > 0 && lcpMs < maxLcpMs;
    } catch {
      return null;
    }
  }
  return null;
}

async function runPlaywrightMobileAudit() {
  const browser = await chromium.launch({ headless: true });
  const lcpSamples = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto("about:blank");
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

    await page.addInitScript(() => {
      window.__lcpMs = 0;
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          window.__lcpMs = last.startTime;
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });

    // Initial cold visit warms ISR/Edge cache and immutable static chunks
    await page.goto(targetUrl, { waitUntil: "load" });
    await page.waitForTimeout(200);
    const coldLcpMs = await page.evaluate(() => Math.round(window.__lcpMs || 0));

    for (let i = 0; i < iterations; i += 1) {
      await context.clearCookies();
      await page.goto(targetUrl, { waitUntil: "load" });
      await page.waitForTimeout(150);
      const lcpMs = await page.evaluate(() => Math.round(window.__lcpMs || 0));
      lcpSamples.push(lcpMs);
    }

    const themePage = await context.newPage();
    await themePage.goto(targetUrl, { waitUntil: "networkidle" });
    await themePage.waitForTimeout(300);
    await themePage.evaluate(() => {
      window.__themeCls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__themeCls += entry.value;
          }
        }
      }).observe({ type: "layout-shift", buffered: false });
    });
    const cycleBtn = themePage.getByRole("button", { name: /Current theme:/ });
    for (let t = 0; t < 4; t += 1) {
      await cycleBtn.click();
      await themePage.waitForTimeout(250);
    }
    const themeToggleCls = await themePage.evaluate(() =>
      Number((window.__themeCls || 0).toFixed(5))
    );

    await context.close();

    const sorted = [...lcpSamples].sort((a, b) => a - b);
    const p95Index = Math.min(
      sorted.length - 1,
      Math.ceil(sorted.length * 0.95) - 1
    );
    const p95LcpMs = sorted[p95Index];

    const summary = {
      runner: "playwright-cdp-mobile",
      url: targetUrl,
      coldLcpMs,
      samplesMs: lcpSamples,
      p95LcpMs,
      budgetMs: maxLcpMs,
      themeToggleCls,
      passed: p95LcpMs > 0 && p95LcpMs < maxLcpMs && themeToggleCls < 0.001,
    };
    console.log(JSON.stringify(summary, null, 2));
    return summary.passed;
  } finally {
    await browser.close();
  }
}

const lhResult = tryLighthouseCli();
if (lhResult === false) {
  process.exit(1);
}
if (lhResult === null) {
  const ok = await runPlaywrightMobileAudit();
  if (!ok) process.exit(1);
}
