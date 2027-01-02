import { expect, test } from "@playwright/test";

test.skip(
  process.env.E2E_AI_AGENT_FAILURES_REPORT_FLAG_OFF !== "1",
  "runs only against a build made without UMINO_AI_AGENT_FAILURES_REPORT_ENABLED=true",
);

test.describe("AI agent failures report with the flag OFF", () => {
  test("does not serve the report page", async ({ page }) => {
    const response = await page.goto("/report/ai-agent-failures-2026/");
    expect(response?.status()).toBe(404);
  });

  test("omits the home page link and keeps the cases section", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.locator('a[href="/report/ai-agent-failures-2026/"]'),
    ).toHaveCount(0);
    await expect(page.locator("#cases")).toBeVisible();
  });
});
