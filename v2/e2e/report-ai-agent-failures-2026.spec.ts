import { expect, test } from "@playwright/test";

const reportPath = "/report/ai-agent-failures-2026/";
const reportTitle = "AIエージェント失敗事例レポート 2026年版";
const firstParagraph =
  "海野制作株式会社は、調査、連絡、開発、経理などの業務をAIエージェントに任せています。1年間に、AIエージェントの失敗や、AIエージェントを動かす仕組みの不具合を受けて行った修正は2,105件でした。何が起き、どう直したかを、原因別の件数と15の実例で公開します。";
const secondParagraph =
  "当社では失敗を直しながらAIエージェントを使い続けています。開発で仕上げた変更は、AIエージェントの導入前の1日約4〜5件から、2026年10月から12月には1日約70件に増えました。";

const expectNoConsoleErrors = (page: import("@playwright/test").Page) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
};

test.describe("AI agent failures 2026 report page", () => {
  test("serves the report content, metadata, source date, and consultation link", async ({
    page,
  }) => {
    const errors = expectNoConsoleErrors(page);
    const response = await page.goto(reportPath);

    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(reportTitle, { exact: true });
    await expect(page.getByText(firstParagraph, { exact: true })).toBeVisible();
    await expect(page.getByText(secondParagraph, { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        "一時的な通信の失敗では報告を作らない。それ以外の障害は、解決していない同じ報告を探し、あれば書き足す。",
        { exact: true },
      ),
    ).toBeVisible();

    const robotsContents = await page
      .locator('meta[name="robots"]')
      .evaluateAll((metas) =>
        metas.map((meta) => meta.getAttribute("content")?.toLowerCase() ?? ""),
      );
    expect(robotsContents.every((content) => !content.includes("noindex"))).toBe(
      true,
    );
    expect(await page.locator('meta[name="description"]').getAttribute("content")).toBe(
      firstParagraph,
    );

    for (const selector of [
      'meta[property="og:title"]',
      'meta[property="og:description"]',
      'meta[property="og:image"]',
    ]) {
      await expect(page.locator(selector)).toHaveAttribute("content", /.+/);
    }

    await expect(page.getByText("公開日：2027年1月12日", { exact: true })).toBeVisible();
    const consultationLink = page.getByRole("link", { name: "無料相談を予約する" });
    await expect(consultationLink).toHaveAttribute("data-cta-id", /.+/);
    await expect(consultationLink).toHaveAttribute(
      "href",
      "https://calendar.app.google/kyuVrUq3Kqu7JhfMA",
    );
    expect(errors).toEqual([]);
  });

  for (const width of [320, 390, 1440]) {
    test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
      const errors = expectNoConsoleErrors(page);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(reportPath);

      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width);
      expect(errors).toEqual([]);
    });
  }

  test("keeps every table-of-contents target valid and scrolls the first target into view", async ({
    page,
  }) => {
    const errors = expectNoConsoleErrors(page);
    await page.goto(reportPath);

    const tableOfContentsLinks = page.locator('a[href^="#"]');
    const linkCount = await tableOfContentsLinks.count();
    expect(linkCount).toBeGreaterThan(0);
    for (let linkIndex = 0; linkIndex < linkCount; linkIndex += 1) {
      const targetId = (await tableOfContentsLinks.nth(linkIndex).getAttribute("href"))?.slice(1);
      expect(targetId).toBeTruthy();
      expect(await page.locator(`#${targetId}`).count()).toBe(1);
    }

    const firstLink = tableOfContentsLinks.first();
    const firstTargetId = (await firstLink.getAttribute("href"))?.slice(1);
    await firstLink.click();
    const targetBounds = await page.locator(`#${firstTargetId}`).boundingBox();
    expect(targetBounds).not.toBeNull();
    expect(targetBounds?.y).toBeGreaterThanOrEqual(0);
    expect(targetBounds?.y).toBeLessThan(await page.evaluate(() => innerHeight));
    expect(errors).toEqual([]);
  });
});
