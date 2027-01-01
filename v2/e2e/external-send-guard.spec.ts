import { expect, test } from "@playwright/test";
import playwrightConfig from "../playwright.config";

const launchOptions = playwrightConfig.use?.launchOptions;
const launchArguments = launchOptions?.args ?? [];
const hasExternalDnsBlock = launchArguments.some(
  (argument) =>
    argument.startsWith("--host-resolver-rules=") &&
    argument.includes("MAP * ~NOTFOUND") &&
    argument.includes("EXCLUDE 127.0.0.1") &&
    argument.includes("EXCLUDE localhost"),
);

expect(hasExternalDnsBlock).toBe(true);
test.use({ launchOptions });

const productionOrigin = "https://uminoseisaku.com";

test("browser traffic stays on the local test server", async ({
  page,
}, testInfo) => {
  const localOrigin = String(testInfo.project.use.baseURL);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });
  await page.route(`${productionOrigin}/**`, async (route) => {
    const localUrl = new URL(
      route.request().url().slice(productionOrigin.length),
      localOrigin,
    );
    const response = await route.fetch({ url: localUrl.toString() });
    await route.fulfill({ response });
  });
  const analyticsFailure = page.waitForEvent("requestfailed", {
    predicate: (request) =>
      request.url().startsWith("https://www.googletagmanager.com/gtag/js?"),
  });

  await page.goto(`${productionOrigin}/v2/`, { waitUntil: "domcontentloaded" });
  await expect(page.locator("body")).toBeVisible();
  expect(new URL(page.url()).hostname).toBe("uminoseisaku.com");
  const failedRequest = await analyticsFailure;
  expect(failedRequest.failure()?.errorText).toBe("net::ERR_NAME_NOT_RESOLVED");
});
