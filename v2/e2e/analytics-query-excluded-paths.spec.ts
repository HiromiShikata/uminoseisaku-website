import { expect, test } from "@playwright/test";

const giveawayPath = "/expo2026/giveaway/";
const enteredName = "PersonNameForQueryCheck";
const enteredEmail = "entered-query-check%40example.com";

test("a giveaway URL with form values in its query is stripped before measurement", async ({
  page,
}) => {
  const requestUrls: string[] = [];
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.includes("google") || url.includes("clarity.ms")) {
      requestUrls.push(url);
    }
    if (url.startsWith("https://www.googletagmanager.com/gtag/js")) {
      await route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: `
          window.dataLayer = window.dataLayer || [];
          window.gtag = function () {
            window.dataLayer.push(arguments);
          };
        `,
      });
      return;
    }
    if (url.includes("google-analytics.com") || url.includes("clarity.ms")) {
      await route.fulfill({ status: 204, body: "" });
      return;
    }
    await route.continue();
  });

  await page.goto(`${giveawayPath}?name=${enteredName}&email=${enteredEmail}`);
  await page.waitForLoadState("load");

  expect(new URL(page.url()).search).toBe("");
  expect(new URL(page.url()).pathname).toBe(giveawayPath);

  const configCommands = await page.evaluate(() => {
    const dataLayer =
      (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
    return dataLayer
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter(([name]) => name === "config");
  });
  expect(configCommands).toEqual([["config", "G-PJBZK43MYZ"]]);

  await expect(page.locator('script[src*="clarity.ms/tag/"]')).toHaveCount(1);
  for (const url of requestUrls) {
    expect(url).not.toContain(enteredName);
    expect(url).not.toContain(enteredEmail);
  }
});
