// Verify a production URL: HTTPS 200, scene renders, dock mutates, snapshot exports, mobile clean, no console errors.
import { chromium } from "@playwright/test";

const base = process.argv[2];
if (!base) throw new Error("usage: node scripts/verify-production.mjs <https-url>");

const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const results = { base, http200: false, sceneRenders: false, dockMutates: false, snapshotExports: false, mobileClean: false, noConsoleErrors: false, errors: [] };

// HTTPS 200
const res = await fetch(base);
results.http200 = res.ok;
results.https = base.startsWith("https://");

async function makePage(viewport) {
  const ctx = await browser.newContext({ viewport, permissions: ["microphone", "camera"] });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") results.errors.push(m.text()); });
  page.on("pageerror", (e) => results.errors.push(String(e)));
  await page.goto(base, { waitUntil: "networkidle" });
  const skip = page.getByRole("button", { name: /skip/i });
  if (await skip.count()) await skip.first().click();
  await page.waitForSelector("canvas");
  return { ctx, page };
}

// desktop
{
  const { ctx, page } = await makePage({ width: 1440, height: 900 });
  await page.waitForTimeout(1200);
  results.sceneRenders = await page.locator("canvas").first().isVisible();
  const canvas = page.locator("canvas").first();
  const before = await canvas.screenshot();
  // mutate a dock control
  const glow = page.getByLabel(/glow/i);
  await glow.evaluate((el) => { const i = el; i.value = String(Number(i.max)); i.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(400);
  const after = await canvas.screenshot();
  results.dockMutates = !before.equals(after);
  // snapshot export
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: /png snapshot/i }).click();
  const download = await dl;
  results.snapshotExports = /\.png$/.test(download.suggestedFilename());
  await ctx.close();
}

// mobile
{
  const { ctx, page } = await makePage({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  results.mobileClean = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  await ctx.close();
}

results.noConsoleErrors = results.errors.length === 0;
await browser.close();

const ok = results.http200 && results.https && results.sceneRenders && results.dockMutates && results.snapshotExports && results.mobileClean && results.noConsoleErrors;
console.log(JSON.stringify(results, null, 2));
process.exit(ok ? 0 : 1);
