import { expect, test } from "@playwright/test";

const featureFlagIsOn = process.env.FEATURE_EXPO2027OSAKA_POC === "on";
const pocResources = [
  "/expo2027osaka/poc/index.html",
  "/expo2027osaka/poc.css",
  "/expo2027osaka/poc/poc-page.js",
];
const resourceCases = pocResources.map((path) => ({
  path,
  expectedStatus: featureFlagIsOn ? 200 : 404,
}));

for (const resourceCase of resourceCases) {
  test(`${resourceCase.path} matches the Expo 2027 Osaka PoC flag`, async ({
    page,
  }) => {
    const response = await page.request.get(resourceCase.path);
    expect(response.status()).toBe(resourceCase.expectedStatus);
  });
}

test("the existing Expo 2026 booking page remains available", async ({
  page,
}) => {
  const response = await page.request.get("/expo2026/book/index.html");
  expect(response.status()).toBe(200);
});

test("the enabled PoC page exposes its required UI", async ({ page }) => {
  test.skip(!featureFlagIsOn, "FEATURE_EXPO2027OSAKA_POC is not on");
  await page.goto("/expo2027osaka/poc/index.html");
  await expect(page.locator("#poc-title")).toBeVisible();
  await expect(page.locator(".booking .booking-iframe")).toHaveCount(1);
});
