import { expect, test } from "@playwright/test";
import { readAiAgentFailures2026Figures } from "../src/report-ai-agent-failures-2026-figures";

const reportPath = "/report/ai-agent-failures-2026/";
const reportTitle = "AIエージェント失敗事例レポート 2026年版";
const firstParagraph = "海野制作株式会社は、調査、連絡、開発、経理などの業務をAIエージェントに任せています。1年間に、AIエージェントの失敗や、AIエージェントを動かす仕組みの不具合を受けて行った修正は2,105件でした。何が起き、どう直したかを、原因別の件数と15の実例で公開します。";
const secondParagraph = "当社では失敗を直しながらAIエージェントを使い続けています。開発で仕上げた変更は、AIエージェントの導入前の1日約4〜5件から、2026年10月から12月には1日約70件に増えました。";

type Page = import("@playwright/test").Page;
const expectNoConsoleErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  return errors;
};
const openReport = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(reportPath);
};

test.describe("AI agent failures 2026 report page", () => {
  test("serves the report content, metadata, source date, and consultation link", async ({ page }) => {
    const errors = expectNoConsoleErrors(page);
    const response = await page.goto(reportPath);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(reportTitle);
    await expect(page.getByText(firstParagraph)).toBeVisible();
    await expect(page.getByText(secondParagraph)).toBeVisible();
    await expect(page.getByText("一時的な通信の失敗では報告を作らない。それ以外の障害は、解決していない同じ報告を探し、あれば書き足す。")).toBeVisible();
    const robotsContents = await page.locator('meta[name="robots"]').evaluateAll((metas) => metas.map((meta) => meta.getAttribute("content")?.toLowerCase() ?? ""));
    expect(robotsContents.every((content) => !content.includes("noindex"))).toBe(true);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", firstParagraph);
    for (const selector of ['meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:image"]']) await expect(page.locator(selector)).toHaveAttribute("content", /.+/);
    const consultationLink = page.getByRole("link", { name: "無料相談を予約する" });
    await expect(consultationLink).toHaveAttribute("data-cta-id", /.+/);
    await expect(consultationLink).toHaveAttribute("href", "https://calendar.app.google/kyuVrUq3Kqu7JhfMA");
    expect(errors).toEqual([]);
  });

  test("renders cause bars in count proportions at narrow and wide widths", async ({ page }) => {
    const expectedCauses = readAiAgentFailures2026Figures().causes;
    for (const width of [390, 1440]) {
      await openReport(page, width);
      const bars = await page.locator("[data-cause-count]").evaluateAll((elements) => elements.map((element) => ({ count: Number(element.getAttribute("data-cause-count")), width: element.getBoundingClientRect().width })));
      expect(bars).toHaveLength(expectedCauses.length);
      for (let firstIndex = 0; firstIndex < bars.length; firstIndex += 1) for (let secondIndex = firstIndex + 1; secondIndex < bars.length; secondIndex += 1) {
        const expectedRatio = expectedCauses[firstIndex].count / expectedCauses[secondIndex].count;
        const actualRatio = bars[firstIndex].width / bars[secondIndex].width;
        expect(Math.abs(actualRatio / expectedRatio - 1)).toBeLessThanOrEqual(0.01);
      }
    }
  });

  test("formats every cause percentage with one decimal place", async ({ page }) => {
    await openReport(page, 390);
    const percentageTexts = await page.locator("[data-cause-percentage]").allTextContents();
    expect(percentageTexts).toHaveLength(readAiAgentFailures2026Figures().causes.length);
    for (const percentageText of percentageTexts) expect(percentageText.trim()).toMatch(/^\d+\.\d%$/);
  });

  test("keeps the month chart within the viewport and labels counts as digits", async ({ page }) => {
    for (const width of [390, 1440]) {
      await openReport(page, width);
      const monthChart = page.locator("[data-month-chart]");
      const chartBounds = await monthChart.boundingBox();
      expect(await monthChart.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect(chartBounds).not.toBeNull();
      expect(chartBounds!.x + chartBounds!.width).toBeLessThanOrEqual(width);
      await expect(page.locator("[data-month-label]")).toHaveCount(12);
      const monthLabels = page.locator("[data-month-label]");
      for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
        await expect(monthLabels.nth(monthIndex)).toBeVisible();
        expect((await monthLabels.nth(monthIndex).textContent())?.trim()).toBeTruthy();
      }
      const countLabels = await page.locator("[data-month-count]").allTextContents();
      expect(countLabels).toHaveLength(12);
      for (const countLabel of countLabels) expect(countLabel.trim()).toMatch(/^\d+$/);
    }
  });

  test("makes the 2,105 headline the largest and keeps the opening block above the fold", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openReport(page, width);
      const headlineFigures = page.locator("[data-headline-figure]");
      await expect(headlineFigures).toHaveCount(3);
      const totalFigure = page.locator('[data-headline-figure="total"]');
      const expectedTotal = readAiAgentFailures2026Figures().causes.reduce((sum, figure) => sum + figure.count, 0);
      await expect(totalFigure).toContainText(expectedTotal.toLocaleString("en-US"));
      const totalFontSize = Number.parseFloat(await totalFigure.evaluate((element) => getComputedStyle(element).fontSize));
      expect(totalFontSize).toBeGreaterThanOrEqual(width === 1440 ? 72 : 48);
      const fontSizes = await headlineFigures.evaluateAll((elements) => elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)));
      expect(fontSizes[0]).toBeGreaterThan(fontSizes[1]);
      expect(fontSizes[0]).toBeGreaterThan(fontSizes[2]);
      const titleBottom = await page.locator("h1").evaluate((element) => element.getBoundingClientRect().bottom);
      const periodBottom = await page.locator("[data-report-period]").evaluate((element) => element.getBoundingClientRect().bottom);
      const figuresBottom = await headlineFigures.last().evaluate((element) => element.getBoundingClientRect().bottom);
      expect(Math.max(titleBottom, periodBottom, figuresBottom)).toBeLessThanOrEqual(844);
      const firstParagraphElement = page.getByText(firstParagraph);
      expect(await headlineFigures.first().evaluate((element, paragraph) => Boolean(paragraph && (element.compareDocumentPosition(paragraph) & Node.DOCUMENT_POSITION_FOLLOWING)), await firstParagraphElement.elementHandle())).toBe(true);
      if (width === 390) {
        const tops = await headlineFigures.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().top));
        expect(tops[1]).toBe(tops[2]);
      }
    }
  });

  test("places the 目次 list before exactly one separator before the first cause section", async ({ page }) => {
    await openReport(page, 390);
    const tocHeading = page.getByRole("heading", { name: "目次", exact: true });
    await expect(tocHeading).toBeVisible();
    const tocList = tocHeading.locator("xpath=following-sibling::*[1]");
    await expect(tocList).toBeVisible();
    expect(await tocList.evaluate((element) => ["NAV", "UL", "OL"].includes(element.tagName))).toBe(true);
    const separators = await tocHeading.evaluate((heading) => {
      const firstCauseHeading = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).find((element) => element.textContent?.trim() === "修正の原因別の件数");
      let separatorCount = 0;
      for (let element = heading.nextElementSibling; element && element !== firstCauseHeading; element = element.nextElementSibling) separatorCount += Number(element.matches("hr,[role=separator]"));
      return separatorCount;
    });
    expect(separators).toBe(1);
  });

  test("places the publication date directly below the period and removes the 出典 heading", async ({ page }) => {
    await openReport(page, 390);
    const period = page.locator("[data-report-period]");
    const publicationDate = page.getByText("公開日：2027年1月12日", { exact: true });
    const firstHeadline = page.locator("[data-headline-figure]").first();
    const bounds = await Promise.all([period.boundingBox(), publicationDate.boundingBox(), firstHeadline.boundingBox()]);
    expect(bounds[0]).not.toBeNull();
    expect(bounds[1]).not.toBeNull();
    expect(bounds[2]).not.toBeNull();
    expect(bounds[1]!.y).toBeGreaterThan(bounds[0]!.y + bounds[0]!.height);
    expect(bounds[1]!.y).toBeLessThanOrEqual(bounds[2]!.y);
    await expect(page.getByRole("heading", { name: "出典", exact: true })).toHaveCount(0);
  });

  test("publishes an absolute uminoseisaku.com og:image URL", async ({ page }) => {
    await page.goto(reportPath);
    expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toMatch(/^https:\/\/uminoseisaku\.com\//);
  });

  for (const width of [320, 390, 1440]) test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
    const errors = expectNoConsoleErrors(page);
    await openReport(page, width);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(errors).toEqual([]);
  });

  test("keeps every table-of-contents target valid and scrolls the first target into view", async ({ page }) => {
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
