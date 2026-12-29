import { expect, test } from "@playwright/test";

const relay = "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec";
const slots = [1, 2, 3, 4, 5].map((day) => ({ start: `2027-01-0${day + 4}T04:00:00.000Z`, end: `2027-01-0${day + 4}T04:30:00.000Z` }));

test("keeps the lead form in the first viewport and prevents horizontal overflow", async ({ page }) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1")) return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/");
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    for (const selector of ["#company", "#name", "#email", "#consent", "#lead-submit"]) {
      const box = await page.locator(selector).boundingBox();
      expect(box?.top).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(viewport.height);
    }
  }
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});

test("keeps five booking buttons in the first viewport without horizontal overflow", async ({ page }) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1")) return route.continue();
    if (route.request().url().startsWith(relay)) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: 200, offeredWeek: { from: "2027-01-04", to: "2027-01-08" }, slots }) });
    await route.abort();
  });
  await page.goto("/guide/ai/thanks.html");
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await expect(page.locator("button[data-slot]")).toHaveCount(5);
    for (const button of await page.locator("button[data-slot]").all()) {
      const box = await button.boundingBox();
      expect(box?.top).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(viewport.height);
    }
  }
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});
