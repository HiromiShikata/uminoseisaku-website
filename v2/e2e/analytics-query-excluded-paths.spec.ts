import { expect, test } from "@playwright/test";

const giveawayPath = "/expo2026/giveaway/";
const enteredName = "PersonNameForQueryCheck";
const enteredEmail = "entered-query-check%40example.com";

test("a giveaway page with form values in its query sends no query string to measurement", async ({
  page,
}) => {
  const measurementUrls: string[] = [];
  const clarityUrls: string[] = [];
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (
      url.includes("google-analytics.com") ||
      url.includes("googletagmanager.com/gtag/js")
    ) {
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
      measurementUrls.push(url);
      await route.fulfill({ status: 204, body: "" });
      return;
    }
    if (url.includes("clarity.ms")) {
      clarityUrls.push(url);
      await route.fulfill({ status: 204, body: "" });
      return;
    }
    await route.continue();
  });

  await page.goto(`${giveawayPath}?name=${enteredName}&email=${enteredEmail}`);
  await page.waitForLoadState("load");

  const dataLayerLocations = await page.evaluate(() => {
    const dataLayer =
      (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
    return dataLayer
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter(([name]) => name === "config")
      .map(
        ([, , params]) =>
          (params as { page_location?: string } | undefined)?.page_location,
      );
  });
  expect(dataLayerLocations).toEqual([
    expect.stringMatching(/^https?:\/\/[^?#]+\/expo2026\/giveaway\/$/),
  ]);

  const allUrls = [...measurementUrls, ...clarityUrls];
  for (const url of allUrls) {
    expect(url).not.toContain(enteredName);
    expect(url).not.toContain(enteredEmail);
  }
  expect(clarityUrls).toEqual([]);
});
