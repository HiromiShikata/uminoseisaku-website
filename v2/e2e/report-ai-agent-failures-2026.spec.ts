import { expect, test } from "@playwright/test";

const reportPath = "/report/ai-agent-failures-2026/";
const expectedReport = {
  title: "AIエージェントの失敗事例と運用実績 2026年版",
  period: "対象期間：2026年1月1日から12月31日までの1年間",
  publicationDate: "公開日：2027年1月12日",
  firstParagraph:
    "海野制作株式会社は、調査、連絡、開発、経理などの業務をAIエージェントに任せています。1年間に、AIエージェントの失敗や、AIエージェントを動かす仕組みの不具合を受けて行った修正は2,403件でした。何が起き、どう直したかを、原因別の件数と15の実例で公開します。",
  secondParagraph:
    "当社では失敗を直しながらAIエージェントを使い続けています。開発で仕上げた変更（マージしたプルリクエスト）は、AIエージェントの導入前の目安である1日4〜5件から、2026年10月から12月には1日約70件に増えました。",
  stalledWorkParagraph:
    "人の確認を待つ間、次の作業者に自分自身を指名した。指名のたびに自分が呼び出され、同じ完了報告を862件以上投稿した。作業は進まなかった。",
  lastQuarterSummary: "10月から12月の3か月は1,207件で、1日平均13.1件でした。",
  lastQuarterCauseLabel:
    "許可のない操作と範囲外の操作、社外への連絡の誤り、情報の取り扱いを原因とする修正",
  causes: [
    ["誤った報告と誤検知", 647, "26.9%"],
    ["作業の停止と未完了", 373, "15.5%"],
    ["指示と規則の不備", 310, "12.9%"],
    ["接続先との不一致", 260, "10.8%"],
    ["人への不要な確認と報告の不備", 229, "9.5%"],
    ["許可のない操作と範囲外の操作", 122, "5.1%"],
    ["同時実行の衝突", 102, "4.2%"],
    ["利用枠と費用", 77, "3.2%"],
    ["計算機の資源の不足", 50, "2.1%"],
    ["社外への連絡の誤り", 50, "2.1%"],
    ["情報の取り扱い", 35, "1.5%"],
    ["その他", 148, "6.2%"],
  ],
  months: [
    ["1月", 3],
    ["2月", 2],
    ["3月", 34],
    ["4月", 13],
    ["5月", 130],
    ["6月", 183],
    ["7月", 109],
    ["8月", 278],
    ["9月", 444],
    ["10月", 465],
    ["11月", 208],
    ["12月", 534],
  ],
  total: "2,403件",
  dailyAverage: "6.6件",
  lastQuarterCauseTotal: "207件",
  lastQuarterTotal: 1207,
  lastQuarterDailyAverage: "13.1件",
  consultationHref: "https://calendar.app.google/kyuVrUq3Kqu7JhfMA",
  consultationCtaId: "report-ai-agent-failures-2026-consultation",
} as const;

type Page = import("@playwright/test").Page;
const expectNoConsoleErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
};
const stubAnalyticsRequests = async (page: Page) => {
  await page.route(/^https:\/\//, async (route) => {
    if (
      route
        .request()
        .url()
        .startsWith("https://www.googletagmanager.com/gtag/js")
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: "window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };",
      });
      return;
    }
    await route.fulfill({ status: 204, body: "" });
  });
};
const openReport = async (page: Page, width: number) => {
  await stubAnalyticsRequests(page);
  await page.setViewportSize({ width, height: 900 });
  await page.goto(reportPath);
};

test.describe("AI agent failures 2026 report page", () => {
  test("is reached by clicking the report link on the home page", async ({
    page,
  }) => {
    await stubAnalyticsRequests(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page
      .locator("#cases")
      .getByRole("link", {
        name: "AIエージェントの失敗事例と運用実績 2026年版",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(new RegExp(`${reportPath}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: expectedReport.title }),
    ).toBeVisible();
  });

  test("serves corrected content, metadata, source date, and consultation link", async ({
    page,
  }) => {
    const errors = expectNoConsoleErrors(page);
    await stubAnalyticsRequests(page);
    const response = await page.goto(reportPath);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(expectedReport.title);
    await expect(page.locator("[data-report-period]")).toHaveText(
      expectedReport.period,
    );
    await expect(
      page.getByText(expectedReport.firstParagraph, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(expectedReport.secondParagraph, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(expectedReport.stalledWorkParagraph, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "そのうち、実際に起きた失敗か不具合を受けた修正が2,403件です。",
      ),
    ).toBeVisible();
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      expectedReport.firstParagraph,
    );
    await expect(
      page.getByText(
        "開発で仕上げた変更の件数は、確認を終えて本体に取り込んだ変更（マージしたプルリクエスト）の数で、全プロジェクトの合計です。部品の版の更新と共通ファイルの配布は除いています。1日約70件は、2026年10月1日から12月30日までの約6,341件を91日で割った値です。導入前の1日約4〜5件は、集計した記録ではなく、当時の社内の認識による目安です。",
      ),
    ).toBeVisible();
    await expect(page.locator('meta[name="noindex"]')).toHaveCount(0);
    const robotsContents = await page
      .locator('meta[name="robots"]')
      .evaluateAll((metas) =>
        metas.map((meta) => meta.getAttribute("content")?.toLowerCase() ?? ""),
      );
    expect(
      robotsContents.every((content) => !content.includes("noindex")),
    ).toBe(true);
    const consultationLink = page.getByRole("link", {
      name: "無料相談を予約する",
    });
    await expect(consultationLink).toHaveAttribute(
      "data-cta-id",
      expectedReport.consultationCtaId,
    );
    await expect(consultationLink).toHaveAttribute(
      "href",
      expectedReport.consultationHref,
    );
    await expect(
      page.getByText(expectedReport.lastQuarterCauseLabel, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(expectedReport.lastQuarterSummary, { exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("renders exact cause counts, percentages, and proportional bars", async ({
    page,
  }) => {
    for (const width of [390, 1440]) {
      await openReport(page, width);
      await expect(page.locator("[data-report-period]")).toHaveText(
        expectedReport.period,
      );
      const bars = await page
        .locator("[data-cause-count]")
        .evaluateAll((elements) =>
          elements.map((element) => ({
            count: Number(element.getAttribute("data-cause-count")),
            width: element.getBoundingClientRect().width,
          })),
        );
      expect(bars).toHaveLength(expectedReport.causes.length);
      const maxWidth = Math.max(...bars.map((bar) => bar.width));
      for (let index = 0; index < bars.length; index += 1) {
        expect(bars[index].count).toBe(expectedReport.causes[index][1]);
        expect(bars[index].width / maxWidth).toBeCloseTo(
          expectedReport.causes[index][1] / expectedReport.causes[0][1],
          2,
        );
      }
      const percentages = await page
        .locator("[data-cause-percentage]")
        .allTextContents();
      expect(percentages).toEqual(
        expectedReport.causes.map((cause) => cause[2]),
      );
    }
  });

  test("renders exact month counts, totals, and labels inside the viewport", async ({
    page,
  }) => {
    for (const width of [320, 390, 1440]) {
      await openReport(page, width);
      const monthChart = page.locator("[data-month-chart]");
      expect(
        await monthChart.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true);
      const counts = await page
        .locator("[data-month-count]")
        .evaluateAll((elements) =>
          elements.map((element) => ({
            count: Number(element.getAttribute("data-month-count")),
            text: element.textContent?.trim() ?? "",
            right: element.getBoundingClientRect().right,
          })),
        );
      expect(counts).toHaveLength(expectedReport.months.length);
      expect(counts.map((month) => month.count)).toEqual(
        expectedReport.months.map((month) => month[1]),
      );
      expect(counts.map((month) => month.text)).toEqual(
        expectedReport.months.map((month) => String(month[1])),
      );
      expect(
        Math.max(...counts.map((month) => month.right)),
      ).toBeLessThanOrEqual(width);
      await expect(page.locator("[data-month-label]")).toHaveText(
        expectedReport.months.map((month) => month[0]),
      );
    }
  });

  test("keeps the monthly summary text under the month chart", async ({
    page,
  }) => {
    await openReport(page, 390);
    const monthChart = page.locator("[data-month-chart]");
    const summary = monthChart.locator("xpath=following-sibling::p[1]");
    await expect(summary).toHaveText(expectedReport.lastQuarterSummary);
  });

  test("keeps every cause count and percentage inside the body column", async ({
    page,
  }) => {
    for (const width of [1440, 390]) {
      await openReport(page, width);
      const causeChart = page.locator('[aria-label="修正の原因別の件数"]');
      const bodyColumn = causeChart.locator(
        "xpath=ancestor::section[contains(@class, 'report-section')][1]",
      );
      const bodyRight = await bodyColumn.evaluate(
        (element) => element.getBoundingClientRect().right,
      );
      const labelRights = await causeChart
        .locator(".cause-meta > span")
        .evaluateAll((elements) =>
          elements.map((element) => element.getBoundingClientRect().right),
        );
      expect(labelRights).toHaveLength(expectedReport.causes.length * 2);
      for (const right of labelRights) {
        expect(right).toBeLessThanOrEqual(bodyRight);
      }
    }
  });

  test("keeps the contents box free of rules and uses one separator", async ({
    page,
  }) => {
    await openReport(page, 390);
    const contents = page.locator('nav[aria-label="目次"]');
    await expect(contents.locator("hr")).toHaveCount(0);
    const separatorCount = await page.evaluate(() => {
      const contentsElement = document.querySelector('nav[aria-label="目次"]');
      const figuresHeading = document.querySelector("#figures-title");
      if (!contentsElement || !figuresHeading) return -1;
      return [...document.querySelectorAll("hr, *")].filter((element) => {
        const isAfterContents = Boolean(
          contentsElement.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
        const isBeforeHeading = Boolean(
          element.compareDocumentPosition(figuresHeading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
        if (!isAfterContents || !isBeforeHeading) return false;
        const style = getComputedStyle(element);
        return (
          element.matches("hr") ||
          style.borderTopWidth !== "0px" ||
          style.borderBottomWidth !== "0px"
        );
      }).length;
    });
    expect(separatorCount).toBe(1);
  });

  test("aligns contents rows across both columns", async ({ page }) => {
    await openReport(page, 1440);
    const columns = await page
      .locator('nav[aria-label="目次"] li')
      .evaluateAll((elements) => {
        const grouped = new Map<number, number[]>();
        for (const element of elements) {
          const bounds = element.getBoundingClientRect();
          const column = Math.round(bounds.left);
          const tops = grouped.get(column) ?? [];
          tops.push(bounds.top);
          grouped.set(column, tops);
        }
        return [...grouped.entries()]
          .sort(([left], [right]) => left - right)
          .map(([, tops]) => tops);
      });
    expect(columns).toHaveLength(2);
    const rowCount = Math.min(columns[0].length, columns[1].length);
    expect(rowCount).toBeGreaterThan(0);
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      expect(
        Math.abs(columns[0][rowIndex] - columns[1][rowIndex]),
      ).toBeLessThanOrEqual(1);
    }
  });

  test("keeps the headline figures prominent and ordered above the explanatory text", async ({
    page,
  }) => {
    for (const width of [1440, 390]) {
      await openReport(page, width);
      const headlineFigures = page.locator("[data-headline-figure]");
      await expect(headlineFigures).toHaveCount(3);
      await expect(headlineFigures.nth(0)).toContainText(expectedReport.total);
      await expect(headlineFigures.nth(1)).toContainText(
        expectedReport.dailyAverage,
      );
      await expect(headlineFigures.nth(2)).toContainText(
        expectedReport.lastQuarterCauseTotal,
      );
      const fontSizes = await headlineFigures.evaluateAll((elements) =>
        elements.map((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize),
        ),
      );
      expect(fontSizes[0]).toBeGreaterThan(fontSizes[1]);
      expect(fontSizes[0]).toBeGreaterThan(fontSizes[2]);
      expect(fontSizes[0]).toBeGreaterThanOrEqual(width === 1440 ? 72 : 48);
      const bottoms = await page
        .locator("h1, [data-report-period], [data-headline-figure]")
        .evaluateAll((elements) =>
          elements.map((element) => element.getBoundingClientRect().bottom),
        );
      expect(Math.max(...bottoms)).toBeLessThanOrEqual(844);
      const paragraph = page.getByText(expectedReport.firstParagraph, {
        exact: true,
      });
      expect(
        await headlineFigures
          .first()
          .evaluate(
            (element, paragraphElement) =>
              Boolean(
                paragraphElement &&
                element.compareDocumentPosition(paragraphElement) &
                  Node.DOCUMENT_POSITION_FOLLOWING,
              ),
            await paragraph.elementHandle(),
          ),
      ).toBe(true);
      if (width === 390) {
        const tops = await headlineFigures.evaluateAll((elements) =>
          elements.map((element) => element.getBoundingClientRect().top),
        );
        expect(tops[1]).toBe(tops[2]);
      }
    }
  });

  test("places the contents heading before the cause section", async ({
    page,
  }) => {
    await openReport(page, 390);
    await expect(
      page.getByRole("heading", { name: "目次", exact: true }),
    ).toHaveCount(1);
    const tocHeading = page.getByRole("heading", { name: "目次", exact: true });
    const tocList = tocHeading.locator("xpath=following-sibling::*[1]");
    await expect(tocList).toBeVisible();
    expect(
      await tocList.evaluate((element) =>
        ["NAV", "UL", "OL"].includes(element.tagName),
      ),
    ).toBe(true);
    expect(
      await tocHeading.evaluate((heading) => {
        const firstCauseHeading = Array.from(
          document.querySelectorAll("h1,h2,h3,h4,h5,h6"),
        ).find(
          (element) => element.textContent?.trim() === "修正の原因別の件数",
        );
        return Boolean(
          firstCauseHeading &&
          heading.compareDocumentPosition(firstCauseHeading) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
      }),
    ).toBe(true);
  });

  test("places the publication date directly below the period and removes the source heading", async ({
    page,
  }) => {
    await openReport(page, 390);
    const period = page.locator("[data-report-period]");
    const publicationDate = page.getByText(expectedReport.publicationDate, {
      exact: true,
    });
    const bounds = await Promise.all([
      period.boundingBox(),
      publicationDate.boundingBox(),
    ]);
    expect(bounds[0]).not.toBeNull();
    expect(bounds[1]).not.toBeNull();
    expect(bounds[1]!.y).toBeGreaterThanOrEqual(
      bounds[0]!.y + bounds[0]!.height,
    );
    expect(bounds[1]!.y).toBeLessThanOrEqual(
      (await page.locator("[data-headline-figure]").first().boundingBox())!.y,
    );
    await expect(
      page.getByRole("heading", { name: "出典", exact: true }),
    ).toHaveCount(0);
  });

  for (const width of [320, 390, 1440])
    test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
      const errors = expectNoConsoleErrors(page);
      await openReport(page, width);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      expect(errors).toEqual([]);
    });

  test("keeps every table-of-contents target valid and scrolls the first target into view", async ({
    page,
  }) => {
    const errors = expectNoConsoleErrors(page);
    await stubAnalyticsRequests(page);
    await page.goto(reportPath);
    const tableOfContentsLinks = page.locator('a[href^="#"]');
    const linkCount = await tableOfContentsLinks.count();
    expect(linkCount).toBeGreaterThan(0);
    for (let linkIndex = 0; linkIndex < linkCount; linkIndex += 1) {
      const targetId = (
        await tableOfContentsLinks.nth(linkIndex).getAttribute("href")
      )?.slice(1);
      expect(targetId).toBeTruthy();
      expect(await page.locator(`#${targetId}`).count()).toBe(1);
    }
    const firstLink = tableOfContentsLinks.first();
    const firstTargetId = (await firstLink.getAttribute("href"))?.slice(1);
    await firstLink.click();
    const targetBounds = await page.locator(`#${firstTargetId}`).boundingBox();
    expect(targetBounds).not.toBeNull();
    expect(targetBounds?.y).toBeGreaterThanOrEqual(0);
    expect(targetBounds?.y).toBeLessThan(
      await page.evaluate(() => innerHeight),
    );
    expect(errors).toEqual([]);
  });
});
