import { expect, test } from "@playwright/test";

test("navigates through public works and news articles", async ({ page }) => {
  await page.goto("/");

  await page
    .locator("header").getByRole("link", { name: "実績", exact: true })
    .click({ timeout: 3000 });
  await expect(page).toHaveURL(/\/works\/$/, { timeout: 3000 });
  await expect(
    page.getByText("Fictional sample work", { exact: true }),
  ).toBeVisible({ timeout: 3000 });
  await page
    .getByRole("link", { name: "Fictional sample work", exact: true })
    .click({ timeout: 3000 });
  await expect(page).toHaveURL(/\/works\/fictional-sample-work\/$/, {
    timeout: 3000,
  });
  await expect(page.locator("[data-article-body]")).toBeVisible({
    timeout: 3000,
  });

  await page.goto("/");
  await page
    .locator("header").getByRole("link", { name: "ニュース", exact: true })
    .click({ timeout: 3000 });
  await expect(page).toHaveURL(/\/news\/$/, { timeout: 3000 });
  await expect(
    page.getByText("Fictional sample news", { exact: true }),
  ).toBeVisible({ timeout: 3000 });
  await page
    .getByRole("link", { name: "Fictional sample news", exact: true })
    .click({ timeout: 3000 });
  await expect(page).toHaveURL(/\/news\/fictional-sample-news\/$/, {
    timeout: 3000,
  });
  await expect(page.locator("[data-article-body]")).toBeVisible({
    timeout: 3000,
  });
});
