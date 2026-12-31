import { expect, test } from "@playwright/test";

test.skip(
  process.env.E2E_TOP_PAGE_CASES_FLAG_OFF !== "1",
  "runs only against a build made with TOP_PAGE_DEVELOPMENT_CASES_ENABLED=0",
);

test.describe("top page with the development cases flag OFF", () => {
  test("renders the other sections and omits the cases section", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("#cases")).toHaveCount(0);
    await expect(page.locator("#services")).toBeVisible();
    await expect(page.locator("#company")).toBeVisible();
  });
});
