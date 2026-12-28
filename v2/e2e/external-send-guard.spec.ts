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

test("browser traffic stays on the local test server", async ({ page }) => {
  const analyticsFailure = page.waitForEvent("requestfailed", {
    predicate: (request) =>
      request.url().startsWith("https://www.googletagmanager.com/gtag/js?"),
  });

  await page.goto("/v2/");
  await expect(page.locator("body")).toBeVisible();
  expect(new URL(page.url()).hostname).toBe("127.0.0.1");
  const failedRequest = await analyticsFailure;
  expect(failedRequest.failure()?.errorText).toBe("net::ERR_NAME_NOT_RESOLVED");
});
