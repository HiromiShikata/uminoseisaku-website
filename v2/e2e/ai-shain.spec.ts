import { expect, test } from "@playwright/test";
import applicants from "../src/data/ai-shain-applicants.json" with { type: "json" };

test("a customer can discover the service and read every resume", async ({
  page,
}) => {
  test.setTimeout(55_000);
  await page.route(/\.(woff2?|js)(\?|$)/, (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: "AI社員のページを見る" }).click();
  await expect(page).toHaveURL(/\/ai-shain\/$/);
  await expect(
    page.getByRole("heading", { name: /社長、応募が\s*来ています。/ }),
  ).toBeVisible();
  await expect(page.getByText("お引き受けする業務")).toBeVisible();
  await expect(page.getByText("ご利用の流れ")).toBeVisible();
  await expect(page.getByText("よくある質問")).toBeVisible();
  await expect(page.locator(".applicant-card")).toHaveCount(10);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);

  for (const person of applicants) {
    await page
      .locator(`.applicant-card[href="/ai-shain/${person.slug}/"]`)
      .click();
    await expect(page.locator(".resume-paper h1")).toHaveText("履歴書");
    await expect(page.locator(".resume-paper")).toContainText(person.name);
    await expect(page.locator(".resume-paper")).toContainText(person.role);
    await expect(page.locator(".resume-paper")).toContainText("職務経歴書");
    await expect(page.locator(".resume-paper")).toContainText("自己PR");
    await expect(page.locator(".resume-paper")).toContainText("実技試験の結果");
    await expect(page.locator(".resume-paper")).not.toContainText(
      /AI博覧会|展示会|半額|割引/,
    );
    await page
      .locator(".resume-actions")
      .getByRole("link", { name: "一覧" })
      .click();
    await expect(page).toHaveURL(/\/ai-shain\/$/);
    await expect(page.locator(".applicant-card")).toHaveCount(10);
  }
});

test("at 390px the resume date column stays narrow, the identity frame meets the photo, and each duty title fits one line", async ({
  page,
}) => {
  await page.route(/\.(woff2?|js)(\?|$)/, (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/ai-shain/it-support/", { waitUntil: "domcontentloaded" });
  const resume = await page.evaluate(() => {
    const table = document.querySelector(".history-table");
    const dateCell = [...table!.querySelectorAll("th")].find((th) =>
      /\d{4}/.test(th.textContent ?? ""),
    );
    const frame = document.querySelector(".identity-lines")!;
    const photo = document.querySelector(".resume-photo")!;
    return {
      dateWidth: dateCell!.getBoundingClientRect().width,
      tableWidth: table!.getBoundingClientRect().width,
      frameBottom: frame.getBoundingClientRect().bottom,
      photoBottom: photo.getBoundingClientRect().bottom,
    };
  });
  expect(resume.dateWidth).toBeLessThan(resume.tableWidth / 2);
  expect(Math.abs(resume.frameBottom - resume.photoBottom)).toBeLessThanOrEqual(
    1,
  );

  await page.goto("/ai-shain/", { waitUntil: "domcontentloaded" });
  const oneLineTitles = await page.evaluate(() =>
    [...document.querySelectorAll(".duties-section tbody th")].map((th) => {
      const range = document.createRange();
      range.selectNodeContents(th);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
        .size;
    }),
  );
  expect(oneLineTitles.length).toBeGreaterThan(0);
  expect(oneLineTitles.every((lines) => lines === 1)).toBe(true);
});
