import { expect, test } from "@playwright/test";
import applicants from "../src/data/ai-shain-applicants.json" with { type: "json" };

test("静的な応募者一覧と履歴書", async ({ page }) => {
  test.setTimeout(55_000);
  await page.route(/\.(woff2?|js)(\?|$)/, (route) => route.abort());
  for (const width of [400, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ai-shain/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".applicant-card")).toHaveCount(10);
    await expect(page.locator(".paper-stack img")).toHaveCount(5);
    await expect(page.locator(".human-hours .working")).toHaveCount(40);
    await expect(page.locator(".ai-hours .working")).toHaveCount(168);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  for (const slug of ["accounting", "it-systems", "support"]) {
    await page.locator(`.applicant-card[href="/ai-shain/${slug}/"]`).click();
    await expect(page.locator(".resume-paper h1")).toHaveText("履歴書");
    await expect(page.locator(".exam-block")).toHaveCount(1);
    await page.getByRole("link", { name: "一覧へ戻る" }).click();
  }
  for (const person of applicants) {
    await page.goto(`/ai-shain/${person.slug}/`);
    for (const value of [
      person.motivation,
      person.examComment,
      person.weak,
      person.wish,
    ])
      await expect(page.locator(".resume-paper")).toContainText(value);
    const headings = await page.locator(".resume-paper h2").allTextContents();
    expect(headings).not.toContain("苦手なこと");
    expect(headings).toEqual([
      "経歴",
      "志望動機",
      "自己PR",
      "実技試験",
      "できる仕事",
      "確認をお願いしたいこと",
      "好きなこと",
      "ちょっと苦手なこと",
      "希望月給",
      "勤務時間",
      "本人希望欄",
    ]);
    await expect(page.locator(".exam-comment")).toContainText(
      person.examComment,
    );
  }
});
