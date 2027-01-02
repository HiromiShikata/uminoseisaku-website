import { expect, test } from "@playwright/test";

const articlePages = [
  {
    detailPath: "/works/fictional-sample-work/",
    listPath: "/works/",
    listLink: "実績",
    articleLink: "架空の業務システム刷新の見本",
    backLink: "実績の一覧へ戻る",
  },
  {
    detailPath: "/news/fictional-sample-news/",
    listPath: "/news/",
    listLink: "ニュース",
    articleLink: "架空のお知らせの見本",
    backLink: "ニュースの一覧へ戻る",
  },
] as const;

test("renders public works and news articles without article layout overflow", async ({
  page,
}) => {
  for (const article of articlePages) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page
      .locator("header")
      .getByRole("link", { name: article.listLink, exact: true })
      .click({ timeout: 3000 });
    await expect(page).toHaveURL(
      new RegExp(`${article.listPath.replaceAll("/", "\\/")}$`),
      {
        timeout: 3000,
      },
    );

    const listTitle = page.locator(".article-list h2").first();
    await expect(listTitle).toBeVisible({ timeout: 3000 });
    const listTitleStyle = await listTitle.evaluate((heading) => {
      const style = getComputedStyle(heading);
      const pageTitle = heading.closest("main")?.querySelector("h1");
      return {
        textWrapStyle: style.getPropertyValue("text-wrap-style"),
        fontSize: Number.parseFloat(style.fontSize),
        pageTitleFontSize: pageTitle
          ? Number.parseFloat(getComputedStyle(pageTitle).fontSize)
          : 0,
      };
    });
    expect(listTitleStyle.textWrapStyle).toBe("balance");
    expect(listTitleStyle.fontSize).toBeLessThan(
      listTitleStyle.pageTitleFontSize,
    );

    await page
      .getByRole("link", { name: article.articleLink, exact: true })
      .click({
        timeout: 3000,
      });
    await expect(page).toHaveURL(
      new RegExp(`${article.detailPath.replaceAll("/", "\\/")}$`),
      {
        timeout: 3000,
      },
    );
    await expect(page.locator("[data-article-body]")).toBeVisible({
      timeout: 3000,
    });
    const articleNavigation = page.getByRole("navigation", {
      name: "記事の導線",
    });
    await expect(
      articleNavigation.getByRole("link", { name: "相談する", exact: true }),
    ).toHaveAttribute("data-cta-id", "article_consultation");
    await expect(
      articleNavigation.getByRole("link", {
        name: article.backLink,
        exact: true,
      }),
    ).toHaveAttribute("href", article.listPath);

    const articleTitle = page.locator(".article-detail-page h1");
    const titleStyle = await articleTitle.evaluate((heading) => {
      const style = getComputedStyle(heading);
      return {
        textWrapStyle: style.getPropertyValue("text-wrap-style"),
        fontSize: Number.parseFloat(style.fontSize),
      };
    });
    expect(titleStyle.textWrapStyle).toBe("balance");
    expect(titleStyle.fontSize).toBeGreaterThan(26);

    await page.setViewportSize({ width: 390, height: 900 });
    const mobileArticleTitleFontSize = await articleTitle.evaluate((heading) =>
      Number.parseFloat(getComputedStyle(heading).fontSize),
    );
    expect(mobileArticleTitleFontSize).toBeLessThanOrEqual(26);
    const layout = await page
      .locator("[data-article-body]")
      .evaluate((body) => {
        const table = body.querySelector("table");
        const image = body.querySelector("img");
        const navigation = document.querySelector<HTMLElement>(
          ".article-navigation",
        );
        const blockGap = (element: Element) => {
          const block = element.closest("p") ?? element;
          const previous = block.previousElementSibling;
          return previous
            ? block.getBoundingClientRect().top -
                previous.getBoundingClientRect().bottom
            : 0;
        };
        const cells = table ? [...table.querySelectorAll("th, td")] : [];
        const tableRect = table?.getBoundingClientRect();
        const contentBottom =
          body.lastElementChild?.getBoundingClientRect().bottom ?? 0;
        return {
          contentBottom,
          navigationTop: navigation?.getBoundingClientRect().top ?? 0,
          pageScrollWidth: document.documentElement.scrollWidth,
          tableColumnCount: table?.rows[0]?.cells.length ?? 0,
          tableRight: tableRect?.right ?? 0,
          tableOverflowX: table ? getComputedStyle(table).overflowX : "",
          tableCellWhiteSpaces: cells.map(
            (cell) => getComputedStyle(cell).whiteSpace,
          ),
          tableBlockGap: table ? blockGap(table) : 0,
          imageBlockGap: image ? blockGap(image) : 0,
        };
      });
    expect(layout.navigationTop - layout.contentBottom).toBeGreaterThanOrEqual(
      16,
    );
    expect(layout.pageScrollWidth).toBeLessThanOrEqual(390);
    expect(layout.tableColumnCount).toBe(3);
    expect(layout.tableRight).toBeLessThanOrEqual(390);
    expect(["auto", "scroll"]).toContain(layout.tableOverflowX);
    expect(layout.tableCellWhiteSpaces.length).toBeGreaterThan(0);
    expect(
      layout.tableCellWhiteSpaces.every(
        (whiteSpace) => whiteSpace !== "nowrap",
      ),
    ).toBe(true);
    expect(layout.tableBlockGap).toBeGreaterThanOrEqual(8);
    expect(layout.imageBlockGap).toBeGreaterThanOrEqual(8);
  }
});

test("sizes blog body h2 at 24px and h3 at 18px at phone and desktop widths", async ({
  page,
}) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/blog/fictional-author-blog/");
    const headings = await page
      .locator("[data-article-body] h2, [data-article-body] h3")
      .evaluateAll((nodes) =>
        nodes.map((node) => ({
          tag: node.tagName,
          fontSize: getComputedStyle(node).fontSize,
        })),
      );
    expect(headings.map((heading) => heading.tag), `${width}px`).toEqual([
      "H2",
      "H3",
    ]);
    expect(headings[0].fontSize, `${width}px h2`).toBe("24px");
    expect(headings[1].fontSize, `${width}px h3`).toBe("18px");
  }
});
