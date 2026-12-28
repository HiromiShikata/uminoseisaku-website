import { expect, test } from "@playwright/test";

const pages = [
  {
    path: "/about.html",
    heading: "h2",
    body: "dl > dd",
    list: "ul.document-list > li",
    expected: {
      1280: {
        heading: [85, 1110],
        body: [135, 1010, "Hind", "14px", "400"],
        list: [135, 1010, "Hind", "16px", "500"],
      },
      390: {
        heading: [30, 330],
        body: [80, 230, "Hind", "14px", "400"],
        list: [80, 230, "Hind", "16px", "500"],
      },
    },
  },
  {
    path: "/support.html",
    heading: "#md",
    body: "#md",
    expected: {
      1280: {
        heading: [85, 1110],
        body: [85, 1110, "Hind", "14px", "400"],
      },
      390: {
        heading: [30, 330],
        body: [30, 330, "Hind", "14px", "400"],
      },
    },
  },
  {
    path: "/privacypolicy.html",
    heading: "#md h1",
    body: "#md p",
    table: "#md table th",
    expected: {
      1280: {
        heading: [85, 1110],
        body: [85, 1110, "Hind", "15px", "400"],
        table: [85, 84, "Hind", "14px", "700"],
      },
      390: {
        heading: [30, 330],
        body: [30, 330, "Hind", "15px", "400"],
        table: [30, 77, "Hind", "14px", "700"],
      },
    },
  },
  {
    path: "/privacypolicy-en.html",
    heading: "#md h1",
    body: "#md p",
    expected: {
      1280: { heading: [85, 1110], body: [85, 1110, "Hind", "15px", "400"] },
      390: { heading: [30, 330], body: [30, 330, "Hind", "15px", "400"] },
    },
  },
  {
    path: "/privacypolicy-corporate-advisory.html",
    heading: "#md h1",
    body: "#md p",
    list: "#md ul li",
    expected: {
      1280: {
        heading: [85, 1110],
        body: [85, 1110, "Hind", "15px", "400"],
        list: [165, 1030, "Hind", "16px", "500"],
      },
      390: {
        heading: [30, 330],
        body: [30, 330, "Hind", "15px", "400"],
        list: [110, 250, "Hind", "16px", "500"],
      },
    },
  },
  {
    path: "/termsofservice.html",
    heading: "#md h1",
    body: "#md p",
    list: "#md ol li",
    expected: {
      1280: {
        heading: [85, 1110],
        body: [85, 1110, "Hind", "15px", "400"],
        list: [125, 1070, "Hind", "16px", "500"],
      },
      390: {
        heading: [30, 330],
        body: [30, 330, "Hind", "15px", "400"],
        list: [70, 290, "Hind", "16px", "500"],
      },
    },
  },
  {
    path: "/data-analysis/",
    heading: "h1",
    body: ".da-hero p",
    table: ".da-consultations td",
    expected: {
      1280: {
        heading: [228, 824],
        body: [228, 824, "Hind", "15px", "400"],
        table: [221, 233, "Hind", "14px", "400"],
      },
      390: {
        heading: [20, 350],
        body: [20, 350, "Hind", "15px", "400"],
        table: [21, 348, "Hind", "14px", "400"],
      },
    },
  },
  {
    path: "/guide/ai/",
    heading: "h1",
    body: ".guide-lead",
    list: "main li",
    expected: {
      1280: {
        heading: [216, 848],
        body: [216, 848, "Hind", "17px", "400"],
        list: [236, 828, "Hind", "16px", "500"],
      },
      390: {
        heading: [16, 358],
        body: [16, 358, "Hind", "17px", "400"],
        list: [36, 338, "Hind", "16px", "500"],
      },
    },
  },
  {
    path: "/guide/ai/guide-7k2f9.html",
    heading: "h1",
    body: "h1 + h2 + p",
    list: "main li",
    expected: {
      1280: {
        heading: [216, 848],
        body: [216, 848, "Hind", "15px", "400"],
        list: [256, 808, "Hind", "16px", "500"],
      },
      390: {
        heading: [16, 358],
        body: [16, 358, "Hind", "15px", "400"],
        list: [56, 318, "Hind", "16px", "500"],
      },
    },
  },
  {
    path: "/guide/ai/thanks.html",
    heading: "h1",
    body: ".guide-lead",
    control: "#survey-form input",
    expected: {
      1280: {
        heading: [216, 848],
        body: [216, 848, "Hind", "17px", "400"],
        control: [216, 13],
      },
      390: {
        heading: [16, 358],
        body: [16, 358, "Hind", "17px", "400"],
        control: [16, 13],
      },
    },
  },
] as const;

type ViewportWidth = 1280 | 390;
type ViewExpectation = {
  heading: readonly [number, number];
  body: readonly [number, number, string, string, string];
  list?: readonly [number, number, string, string, string];
  table?: readonly [number, number, string, string, string];
  control?: readonly [number, number];
};
type PageDefinition = {
  path: string;
  heading: string;
  body: string;
  list?: string;
  table?: string;
  control?: string;
  expected: Record<ViewportWidth, ViewExpectation>;
};

const view = async (page: import("@playwright/test").Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      const rectangle = element.getBoundingClientRect();
      return {
        x: rectangle.x,
        width: rectangle.width,
        family: style.fontFamily.split(",")[0].trim().replaceAll('"', ""),
        size: style.fontSize,
        weight: style.fontWeight,
      };
    });

for (const viewport of [1280, 390] as const) {
  test.describe(`theme pages at ${viewport}px`, () => {
    test.use({ viewport: { width: viewport, height: 800 } });
    for (const pageDefinition of pages) {
      test(pageDefinition.path, async ({ page }) => {
        await page.goto(pageDefinition.path);
        await page.waitForLoadState("networkidle");
        const definition = pageDefinition as PageDefinition;
        const expected = definition.expected[viewport];
        const heading = await view(page, pageDefinition.heading);
        expect(Math.abs(heading.x - expected.heading[0])).toBeLessThanOrEqual(
          2,
        );
        expect(
          Math.abs(heading.width - expected.heading[1]),
        ).toBeLessThanOrEqual(2);
        const body = await view(page, pageDefinition.body);
        expect(Math.abs(body.x - expected.body[0])).toBeLessThanOrEqual(2);
        expect(Math.abs(body.width - expected.body[1])).toBeLessThanOrEqual(2);
        expect([body.family, body.size, body.weight]).toEqual(
          expected.body.slice(2),
        );
        if (definition.list && expected.list) {
          const list = await view(page, definition.list);
          expect(Math.abs(list.x - expected.list[0])).toBeLessThanOrEqual(2);
          expect(Math.abs(list.width - expected.list[1])).toBeLessThanOrEqual(
            2,
          );
          expect([list.family, list.size, list.weight]).toEqual(
            expected.list.slice(2),
          );
        }
        if (definition.table && expected.table) {
          const table = await view(page, definition.table);
          expect(Math.abs(table.x - expected.table[0])).toBeLessThanOrEqual(2);
          expect(Math.abs(table.width - expected.table[1])).toBeLessThanOrEqual(
            2,
          );
          expect([table.family, table.size, table.weight]).toEqual(
            expected.table.slice(2),
          );
        }
        if (definition.control && expected.control) {
          const control = await view(page, definition.control);
          expect(Math.abs(control.x - expected.control[0])).toBeLessThanOrEqual(
            2,
          );
          expect(
            Math.abs(control.width - expected.control[1]),
          ).toBeLessThanOrEqual(2);
        }
      });
    }
  });
}
