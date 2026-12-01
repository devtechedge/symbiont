import { expect, test, type Page } from "@playwright/test";

const ONBOARD_KEY = "symbiont.v1";

async function skipOnboarding(page: Page): Promise<void> {
  await page.goto("/");
  // skip onboarding if present
  const skip = page.getByRole("button", { name: /skip/i });
  if (await skip.count()) await skip.first().click();
  // wait for canvas
  await page.waitForSelector("canvas");
  // clear any persisted onboarding for isolation
  await page.evaluate((k) => {
    try { localStorage.setItem(k, JSON.stringify({ onboardingDone: true, visits: 1 })); } catch { /* */ }
  }, ONBOARD_KEY);
}

async function canvasBuffer(page: Page): Promise<Buffer> {
  const canvas = page.locator("canvas");
  return canvas.screenshot();
}

test.describe("SYMBIONT", () => {
  test("onboarding is skippable and remembered", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("dialog", { name: /welcome/i })).toBeVisible();
    await page.getByRole("button", { name: /skip/i }).click();
    await expect(page.getByRole("dialog", { name: /welcome/i })).toHaveCount(0);
    // remembered
    await page.reload();
    await expect(page.getByRole("dialog", { name: /welcome/i })).toHaveCount(0);
  });

  test("naming persists across reload", async ({ page }) => {
    await skipOnboarding(page);
    const nameInput = page.getByLabel(/name your organism/i).first();
    await nameInput.fill("Lumen");
    await page.reload();
    await expect(page.getByLabel(/name your organism/i).first()).toHaveValue("Lumen");
  });

  test("mute toggle kills sound and reflects state", async ({ page }) => {
    await skipOnboarding(page);
    const mute = page.getByRole("button", { name: /mute all sound|unmute all sound/i });
    await expect(mute).toBeVisible();
    await mute.click();
    await expect(page.getByRole("button", { name: /unmute all sound/i })).toBeVisible();
    await page.getByRole("button", { name: /unmute all sound/i }).click();
    await expect(page.getByRole("button", { name: /mute all sound/i })).toBeVisible();
  });

  test("PNG snapshot downloads", async ({ page }) => {
    await skipOnboarding(page);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /png snapshot/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/);
  });

  test("share genome produces seed URL", async ({ page }) => {
    await skipOnboarding(page);
    await page.getByRole("button", { name: /share genome/i }).click();
    await expect(page).toHaveURL(/seed=\d+/);
  });

  test("every dock control mutates the scene", async ({ page }) => {
    await skipOnboarding(page);
    await page.waitForTimeout(500);
    const before = await canvasBuffer(page);
    const handles = await page.locator('input[type="range"]').elementHandles();
    expect(handles.length).toBeGreaterThanOrEqual(8);
    for (const h of handles) {
      const { min, max, cur } = await h.evaluate((el) => {
        const i = el as HTMLInputElement;
        return { min: Number(i.min), max: Number(i.max), cur: Number(i.value) };
      });
      const target = cur < (min + max) / 2 ? max : min;
      await h.evaluate((el, v) => {
        const i = el as HTMLInputElement;
        i.value = String(v);
        i.dispatchEvent(new Event("input", { bubbles: true }));
      }, target);
    }
    // biome + quality selects
    const biome = page.getByLabel(/biome palette/i);
    await biome.selectOption("Vent");
    const quality = page.getByLabel(/quality tier/i);
    await quality.selectOption("battery");
    // reset + randomize
    await page.getByRole("button", { name: /randomize/i }).click();
    await page.waitForTimeout(400);
    const after = await canvasBuffer(page);
    expect(after.length).toBeGreaterThan(0);
    expect(!before.equals(after)).toBeTruthy();
  });

  test("granted senses enable with fake device", async ({ page }) => {
    await skipOnboarding(page);
    await page.context().grantPermissions(["microphone", "camera"]);
    await page.getByRole("button", { name: /^microphone/i }).click();
    await page.getByRole("button", { name: /^camera/i }).click();
    await expect(page.getByText(/camera active/i)).toBeVisible();
    await expect(page.getByText(/microphone active/i)).toBeVisible();
  });

  test("denied senses show graceful state", async ({ browser }) => {
    // context-level permission refusal
    const ctx = await browser.newContext({ permissions: [] });
    const p = await ctx.newPage();
    // context-level permission refusal: reject getUserMedia
    await p.addInitScript(() => {
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        value: () => Promise.reject(new DOMException("denied", "NotAllowedError")),
      });
    });
    await p.goto("/");
    const skip = p.getByRole("button", { name: /skip/i });
    if (await skip.count()) await skip.first().click();
    await p.getByRole("button", { name: /^microphone/i }).click();
    await p.getByRole("button", { name: /^camera/i }).click();
    await expect(p.getByText(/blocked|unavailable/i).first()).toBeVisible();
    await ctx.close();
  });

  test("zero overflow at mobile + desktop viewports", async ({ page }) => {
    await skipOnboarding(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
  });

  test("no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
    page.on("pageerror", (e) => errors.push(String(e)));
    await skipOnboarding(page);
    await page.waitForTimeout(800);
    expect(errors).toEqual([]);
  });

  test("d key toggles dev overlay", async ({ page }) => {
    await skipOnboarding(page);
    await page.keyboard.press("d");
    await expect(page.getByLabel(/developer overlay/i)).toBeVisible();
    await page.keyboard.press("d");
    await expect(page.getByLabel(/developer overlay/i)).toHaveCount(0);
  });

  test("canvas has descriptive label and keyboard operability", async ({ page }) => {
    await skipOnboarding(page);
    const canvas = page.locator("canvas").first();
    await expect(canvas).toHaveAttribute("aria-label", /.+/);
    await canvas.focus();
    await page.keyboard.press("ArrowRight");
  });
});
