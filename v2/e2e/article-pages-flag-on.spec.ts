import { expect, test } from "@playwright/test";

test("navigates through public works and news articles without article overflow", async ({
  page,
}) => {
  await page.goto("/");

  await page
    .locator("header")
    .getByRole("link", { name: "実績", exact: true })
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
  await expect(
    page.getByRole("link", { name: "相談する", exact: true }),
  ).toHaveAttribute("data-cta-id", "article_consultation");
  await expect(
    page.getByRole("link", { name: "実績の一覧へ戻る", exact: true }),
  ).toHaveAttribute("href", "/works/");

  for (const viewport of [390, 1280]) {
    await page.setViewportSize({ width: viewport, height: 900 });
    const dimensions = await page
      .locator("[data-article-body]")
      .evaluate((body) => {
        const table = body.querySelector("table");
        const image = body.querySelector("img");
        return {
          scrollWidth: document.documentElement.scrollWidth,
          tableRight: table?.getBoundingClientRect().right ?? 0,
          imageRight: image?.getBoundingClientRect().right ?? 0,
        };
      });
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(viewport);
    expect(dimensions.tableRight).toBeLessThanOrEqual(viewport);
    expect(dimensions.imageRight).toBeLessThanOrEqual(viewport);
  }

  await page.goto("/");
  await page
    .locator("header")
    .getByRole("link", { name: "ニュース", exact: true })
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
  await expect(
    page.getByRole("link", { name: "ニュースの一覧へ戻る", exact: true }),
  ).toHaveAttribute("href", "/news/");
});
