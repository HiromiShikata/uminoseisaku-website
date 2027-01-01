import { expect, test } from "@playwright/test";

const viewportSizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

const abortExternalRequests = async (page: import("@playwright/test").Page) => {
  await page.route("**/*", async (route) => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.hostname !== "127.0.0.1") {
      await route.abort();
      return;
    }
    await route.continue();
  });
};

const readLayout = (page: import("@playwright/test").Page, selector: string) =>
  page.locator(selector).evaluate((element) => {
    const style = getComputedStyle(element);
    const rectangle = element.getBoundingClientRect();
    return {
      background: style.backgroundColor,
      border: style.border,
      columns: style.gridTemplateColumns,
      font: style.fontFamily,
      gap: style.gap,
      height: rectangle.height,
      left: rectangle.left,
      padding: style.padding,
      right: rectangle.right,
      top: rectangle.top,
      width: rectangle.width,
    };
  });

const readComputedStyles = async (
  page: import("@playwright/test").Page,
  selector: string,
  properties: string[],
) =>
  page
    .locator(selector)
    .first()
    .evaluate((element, styleProperties) => {
      const style = getComputedStyle(element);
      return Object.fromEntries(
        styleProperties.map((property) => [
          property,
          style.getPropertyValue(property),
        ]),
      );
    }, properties);

const assertFooterAfterContent = async (
  page: import("@playwright/test").Page,
) => {
  const footer = page.locator(".site-footer");
  await expect(footer).toHaveCount(1);
  const contentBottom = await page.locator("main").evaluate((element) => {
    const rectangle = element.getBoundingClientRect();
    return rectangle.bottom;
  });
  const footerTop = await footer.evaluate(
    (element) => element.getBoundingClientRect().top,
  );
  expect(footerTop).toBeGreaterThan(contentBottom + 16);
};

test.describe("site body layout", () => {
  for (const viewport of viewportSizes) {
    test.describe(`${viewport.width}px`, () => {
      test.use({ viewport });

      test("home cards, bands, hero translucency, and technical rows match the reference layout", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/");

        const approaches = await readLayout(page, ".approaches");
        const cases = await readLayout(page, ".case-grid");
        const company = await readLayout(page, ".company");
        const technicalRow = await page
          .locator(".tech-rows > div")
          .first()
          .evaluate((element) => getComputedStyle(element).fontFamily);
        const heroBorder = await page.locator(".hero").evaluate((element) => {
          const style = getComputedStyle(element, "::after");
          return [style.borderTopColor, style.borderRightColor];
        });
        const heroRectangle = await page
          .locator(".hero")
          .evaluate((element) => {
            const rectangle = element.getBoundingClientRect();
            return {
              height: rectangle.height,
              left: rectangle.left,
              width: rectangle.width,
            };
          });

        expect(approaches.columns.split(" ").length).toBe(
          viewport.width > 760 ? 4 : 1,
        );
        expect(approaches.background).toBe("rgba(0, 0, 0, 0)");
        expect(approaches.gap).toBe("0px");
        expect(cases.columns.split(" ").length).toBe(
          viewport.width > 900 ? 3 : viewport.width > 600 ? 2 : 1,
        );
        expect(cases.background).toBe("rgba(0, 0, 0, 0)");
        expect(company.left).toBe(0);
        expect(company.right).toBe(viewport.width);
        expect(technicalRow).toContain("Murecho");
        expect(heroBorder).toEqual([
          "rgba(255, 255, 255, 0.13)",
          "rgba(255, 255, 255, 0.13)",
        ]);
        expect(heroRectangle).toEqual({
          height: viewport.width > 760 ? 476 : 462,
          left: 0,
          width: viewport.width,
        });
      });

      test("the field record keeps its paper background and one separated footer", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto(
          "/lp-preview/assets/umino-ai-agent-development-field-record.html",
        );
        expect(
          await page
            .locator("body")
            .evaluate((element) => getComputedStyle(element).backgroundColor),
        ).toBe("rgb(221, 221, 221)");
        await assertFooterAfterContent(page);
      });

      test("the consultation confirmation leaves a gap below the card", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/lp-preview/thanks/consultation/");
        const cardBottom = await page
          .locator("main.card")
          .evaluate((element) => element.getBoundingClientRect().bottom);
        const footerTop = await page
          .locator(".site-footer")
          .evaluate((element) => element.getBoundingClientRect().top);
        expect(footerTop).toBeGreaterThan(cardBottom + 16);
      });

      test("data analysis heading boxes are centred on the table content", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/data-analysis/");
        const alignment = await page
          .locator(".da-container")
          .evaluate((container) => {
            const heading = container
              .querySelector(".da-hero")!
              .getBoundingClientRect();
            const section = container.querySelector(".da-section")!;
            const table = section
              .querySelector("table")!
              .getBoundingClientRect();
            return {
              leftDifference: Math.abs(heading.left - table.left),
              rightDifference: Math.abs(heading.right - table.right),
            };
          });
        expect(alignment.leftDifference).toBe(20);
        expect(alignment.rightDifference).toBe(20);
      });

      test("support purchase control has no extra border", async ({ page }) => {
        await abortExternalRequests(page);
        await page.goto("/support.html");
        await expect(page.locator('input[type="image"]')).toHaveCSS(
          "border-top-width",
          "0px",
        );
        await expect(page.locator('input[type="image"]')).toHaveCSS(
          "border-style",
          "none",
        );
      });

      test("giveaway products keep the reference grid columns", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/expo2026/giveaway/");
        const grid = await readLayout(page, ".list-grid");
        expect(grid.columns.split(" ").length).toBe(
          viewport.width > 760 ? 3 : 1,
        );
        expect(grid.gap).toBe("22px");
      });

      test("related pages keep one footer after their body", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        const paths = [
          "/lp-preview/generative-ai/",
          "/lp-preview/system-development/",
          "/lp-preview/system-renewal/",
          "/guide/ai/",
          "/guide/ai/thanks.html",
          "/guide/ai/guide-7k2f9.html",
          "/expo2026/giveaway/B09KR9ZJZT/",
          "/expo2026/giveaway/B0FNMMLH4J/",
          "/private/ma/",
        ];
        for (const path of paths) {
          await page.goto(path);
          await assertFooterAfterContent(page);
        }
      });

      test("home and data analysis typography keeps the reference body styles", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/");
        expect(
          await readComputedStyles(page, ".hero-inner", ["margin", "padding"]),
        ).toEqual({
          margin: viewport.width > 760 ? "0px 40px" : "0px",
          padding: viewport.width > 760 ? "88px 0px 72px" : "64px 24px 56px",
        });
        expect(
          await readComputedStyles(page, ".tech-rows > div", ["font-weight"]),
        ).toEqual({ "font-weight": "400" });

        await page.goto("/data-analysis/");
        expect(
          await readComputedStyles(page, ".da-section h2", [
            "margin",
            "padding",
          ]),
        ).toEqual({
          margin: "0px 0px 20px",
          padding: "0px 0px 0px 12px",
        });
      });

      test("guide pages keep readable content, common chrome, and no horizontal overflow", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        for (const path of [
          "/guide/ai/",
          "/guide/ai/thanks.html",
          "/guide/ai/guide-7k2f9.html",
        ]) {
          await page.goto(path);
          await expect(page.locator("main")).toContainText(
            /生成AI|資料準備中です。/,
          );
          await expect(page.locator(".site-footer")).toHaveCount(1);
          expect(
            await page.evaluate(
              () =>
                document.documentElement.scrollWidth <=
                document.documentElement.clientWidth,
            ),
          ).toBe(true);
        }
        for (const path of [
          "/guide/ai/thanks.html",
          "/guide/ai/guide-7k2f9.html",
        ]) {
          await page.goto(path);
          await expect(page.locator(".site-header")).toHaveCount(1);
        }
      });

      test("giveaway and landing pages retain reference columns, spacing, and type", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/expo2026/giveaway/");
        expect(await readComputedStyles(page, ".hero", ["padding"])).toEqual({
          padding: viewport.width > 760 ? "30px 24px 34px" : "24px 20px 28px",
        });
        await page.goto("/expo2026/giveaway/B07CBP9FFT/");
        expect(
          await readComputedStyles(page, "main", ["padding", "display", "gap"]),
        ).toEqual({
          padding: viewport.width > 760 ? "48px 0px 56px" : "34px 0px 56px",
          display: "block",
          gap: "normal",
        });

        const landingPageHeights = {
          "/lp-preview/generative-ai/": viewport.width > 760 ? 6297.7 : 8999.8,
          "/lp-preview/system-development/":
            viewport.width > 760 ? 6371.1 : 9039.1,
          "/lp-preview/system-renewal/": viewport.width > 760 ? 6304.3 : 8784.5,
        };
        for (const [path, expectedHeight] of Object.entries(
          landingPageHeights,
        )) {
          await page.goto(path);
          await page.addStyleTag({
            content:
              'main h1, main h2, main h3, main h4 { font-family: "Noto Sans JP", "Hiragino Sans", sans-serif !important; font-weight: 700 !important; }',
          });
          await page.evaluate(() => document.fonts.ready);
          const mainHeight = await page
            .locator("main")
            .evaluate((element) => element.getBoundingClientRect().height);
          expect(mainHeight).toBeCloseTo(expectedHeight, 0);
        }
      });

      test("field record keeps the reference paper background", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto(
          "/lp-preview/assets/umino-ai-agent-development-field-record.html",
        );
        expect(
          await readComputedStyles(page, "body", [
            "background-color",
            "font-size",
            "font-family",
          ]),
        ).toEqual({
          "background-color": "rgb(221, 221, 221)",
          "font-size": "16px",
          "font-family":
            '-apple-system, BlinkMacSystemFont, "Noto Sans JP", "Yu Gothic", sans-serif',
        });
      });

      test("company offices and lists keep the reference alignment and markers", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/about.html");
        const officeRects = await page
          .locator(".document-column")
          .evaluateAll((elements) =>
            elements.slice(-2).map((element) => {
              const rectangle = element.getBoundingClientRect();
              return { left: rectangle.left, top: rectangle.top };
            }),
          );
        expect(officeRects).toEqual(
          viewport.width > 760
            ? [
                { left: 55, top: officeRects[0].top },
                { left: 640, top: officeRects[1].top },
              ]
            : [
                { left: 0, top: officeRects[0].top },
                { left: 0, top: officeRects[1].top },
              ],
        );
        expect(Math.abs(officeRects[0].top - officeRects[1].top)).toBe(
          viewport.width > 760 ? 0 : 142.921875,
        );
        const officeContent = await page
          .locator("#contact .document-column")
          .evaluateAll((columns) =>
            columns.map((column) => {
              const rectangle = column.getBoundingClientRect();
              const textRectangles = [...column.querySelectorAll("h3, li")].map(
                (element) => element.getBoundingClientRect(),
              );
              return {
                left: rectangle.left,
                right: rectangle.right,
                textLeft: Math.min(...textRectangles.map(({ left }) => left)),
                headingWeight: getComputedStyle(column.querySelector("h3")!)
                  .fontWeight,
                listStyle: getComputedStyle(column.querySelector("ul")!)
                  .listStyleType,
              };
            }),
          );
        expect(officeContent).toEqual(
          viewport.width > 760
            ? [
                {
                  left: 55,
                  right: 640,
                  textLeft: 70,
                  headingWeight: "700",
                  listStyle: "none",
                },
                {
                  left: 640,
                  right: 1225,
                  textLeft: 655,
                  headingWeight: "700",
                  listStyle: "none",
                },
              ]
            : [
                {
                  left: 0,
                  right: 390,
                  textLeft: 15,
                  headingWeight: "700",
                  listStyle: "none",
                },
                {
                  left: 0,
                  right: 390,
                  textLeft: 15,
                  headingWeight: "700",
                  listStyle: "none",
                },
              ],
        );
        const listMarkers = await page
          .locator(".document-list, .contact-list")
          .evaluateAll((elements) =>
            elements.map((element) => getComputedStyle(element).listStyleType),
          );
        expect(listMarkers.every((marker) => marker === "none")).toBe(true);
      });

      test("data analysis section headings align with their tables and the hero extends beyond them", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/data-analysis/");
        const alignment = await page
          .locator(".da-section")
          .first()
          .evaluate((section) => {
            const heading = section
              .querySelector("h2")!
              .getBoundingClientRect();
            const table = section
              .querySelector("table")!
              .getBoundingClientRect();
            return {
              headingLeft: heading.left,
              headingRight: heading.right,
              tableLeft: table.left,
              tableRight: table.right,
            };
          });
        if (viewport.width > 760) {
          expect(alignment).toEqual({
            headingLeft: 220,
            headingRight: 1060,
            tableLeft: 220,
            tableRight: 1060,
          });
        } else {
          expect(alignment).toEqual({
            headingLeft: 20,
            headingRight: 370,
            tableLeft: 20,
            tableRight: 370,
          });
        }
        const hero = await page.locator(".da-hero").evaluate((element) => {
          const rectangle = element.getBoundingClientRect();
          return { left: rectangle.left, right: rectangle.right };
        });
        expect(hero).toEqual(
          viewport.width > 760
            ? { left: 200, right: 1080 }
            : { left: 0, right: 390 },
        );
      });

      test("giveaway heading stays on one desktop line", async ({ page }) => {
        await abortExternalRequests(page);
        await page.goto("/expo2026/giveaway/");
        const heading = await page
          .locator(".list-main > h1")
          .evaluate((element) => {
            const style = getComputedStyle(element);
            const header = document.querySelector("header.site-header")!;
            return {
              height: element.getBoundingClientRect().height,
              top:
                element.getBoundingClientRect().top -
                header.getBoundingClientRect().height,
              lineHeight: Number.parseFloat(style.lineHeight),
            };
          });
        expect(heading.top).toBeCloseTo(
          viewport.width > 760 ? 299.5 : 244.09375,
        );
        expect(heading.height === heading.lineHeight).toBe(
          viewport.width > 760,
        );
      });

      test("home technical headings use the reference font and weight", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/");
        const updateStyles = await page
          .locator(".updates article h3")
          .evaluateAll((elements) =>
            elements.map((element) => {
              const style = getComputedStyle(element);
              return { font: style.fontFamily, weight: style.fontWeight };
            }),
          );
        expect(
          updateStyles.every(
            ({ font, weight }) => font.includes("Murecho") && weight === "400",
          ),
        ).toBe(true);
        const technicalStyles = await page
          .locator(".tech-rows > div h3")
          .evaluateAll((elements) =>
            elements.map((element) => {
              const style = getComputedStyle(element);
              return { font: style.fontFamily, weight: style.fontWeight };
            }),
          );
        expect(
          technicalStyles.every(
            ({ font, weight }) => font.includes("Murecho") && weight === "500",
          ),
        ).toBe(true);
      });

      test("short landing pages preserve the reference background and card", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        for (const path of [
          "/private/ma/",
          "/lp-preview/thanks/consultation/",
          "/lp-preview/thanks/download/",
        ]) {
          await page.goto(path);
          expect(
            await page
              .locator("body")
              .evaluate((element) => getComputedStyle(element).backgroundColor),
          ).toBe("rgb(247, 248, 250)");
        }
        const card = page.locator("main.card");
        await expect(card).toHaveCSS("border-top-width", "0px");
        await expect(card).not.toHaveCSS("box-shadow", "none");
      });

      test("short pages keep the footer at or below the viewport bottom", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        for (const path of ["/private/ma/", "/support.html"]) {
          await page.goto(path);
          const footerBottom = await page
            .locator(".site-footer")
            .evaluate((element) => element.getBoundingClientRect().bottom);
          expect(footerBottom).toBeGreaterThanOrEqual(viewport.height);
        }
      });
    });
  }
});

test.describe("data analysis mobile table", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("field labels stay beside their values", async ({ page }) => {
    await abortExternalRequests(page);
    await page.goto("/data-analysis/");
    const cells = await page
      .locator(".da-table td[data-label]")
      .evaluateAll((elements) =>
        elements
          .map((element) => {
            const rectangle = element.getBoundingClientRect();
            const style = getComputedStyle(element, "::before");
            const valueRange = document.createRange();
            valueRange.selectNodeContents(element);
            const valueRectangle = valueRange.getBoundingClientRect();
            return {
              visible: rectangle.height > 0,
              valueLeft: valueRectangle.left,
              labelRight:
                rectangle.left +
                Number.parseFloat(style.left) +
                Number.parseFloat(style.width),
            };
          })
          .filter(({ visible }) => visible),
      );
    expect(cells.length).toBeGreaterThan(0);
    expect(
      cells.every(({ valueLeft, labelRight }) => valueLeft >= labelRight),
    ).toBe(true);
  });
});

test.describe("field record mobile paper layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keeps tables within their page footers and at the reference proportions", async ({
    page,
  }) => {
    await abortExternalRequests(page);
    await page.goto(
      "/lp-preview/assets/umino-ai-agent-development-field-record.html",
    );
    const liveRatios = [
      0.4550408719346049, 0.7815935356572395, 0.6289110213285728,
    ];
    const tables = await page.locator(".page:has(table)").evaluateAll((pages) =>
      pages.map((page) => {
        const table = page.querySelector("table")!;
        const footer = page.querySelector("footer")!;
        const tableRectangle = table.getBoundingClientRect();
        const footerRectangle = footer.getBoundingClientRect();
        return {
          footerTop: footerRectangle.top,
          ratio: tableRectangle.height / tableRectangle.width,
          tableBottom: tableRectangle.bottom,
        };
      }),
    );

    expect(tables).toHaveLength(liveRatios.length);
    for (const [index, table] of tables.entries()) {
      expect(table.tableBottom).toBeLessThanOrEqual(table.footerTop);
      expect(
        Math.abs(table.ratio - liveRatios[index]) / liveRatios[index],
      ).toBeLessThanOrEqual(0.05);
    }
  });
});

test.describe("home hero matches the live home page", () => {
  for (const viewportSize of viewportSizes) {
    test(`draws the hero line and button at ${viewportSize.width}px`, async ({
      page,
    }) => {
      await abortExternalRequests(page);
      await page.setViewportSize(viewportSize);
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      const line = await page.locator(".hero").evaluate((element) => {
        const style = getComputedStyle(element, "::after");
        return [
          style.borderTopColor,
          style.borderRightColor,
          style.borderBottomColor,
          style.borderLeftColor,
        ];
      });
      expect(line).toEqual(Array(4).fill("rgba(255, 255, 255, 0.13)"));
      const button = await page.locator(".hero .button").boundingBox();
      expect(button?.width).toBeCloseTo(144.2, 0);
      expect(button?.height).toBe(48);
    });
  }
});
