import { chromium } from "@playwright/test";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });

async function shot(name, viewport) {
  const page = await browser.newPage({ viewport });
  await page.goto(base, { waitUntil: "networkidle" });
  const skip = page.getByRole("button", { name: /skip/i });
  if (await skip.count()) await skip.first().click();
  await page.waitForSelector("canvas");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `docs/screenshots/${name}.png`, fullPage: false });
  await page.close();
}

await shot("desktop-1440x900", { width: 1440, height: 900 });
await shot("mobile-390x844", { width: 390, height: 844 });
await browser.close();
console.log("captured");
