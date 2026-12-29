import { expect, test, type Locator } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { JSDOM } from "jsdom";

const siteDirectory = join(import.meta.dirname, "../../_site");
const documentsDirectory = join(import.meta.dirname, "../../docs/md");
const foundingYearsScript = readFileSync(
  join(import.meta.dirname, "../src/scripts/founding-years.js"),
  "utf8",
);
const googleSearchConsoleVerificationFile = "google8ac6c2c5c02c79f8.html";
const viewportSizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

const collectHtmlFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) return collectHtmlFiles(entryPath);
    return entry.name.endsWith(".html") &&
      !entryPath.includes("/storybook/") &&
      relative(siteDirectory, entryPath) !== googleSearchConsoleVerificationFile
      ? [entryPath]
      : [];
  });

const sitePages = collectHtmlFiles(siteDirectory)
  .filter((filePath) => readFileSync(filePath, "utf8").includes("site-footer"))
  .map((filePath) => `/${relative(siteDirectory, filePath)}`)
  .sort();

const documentPages = {
  "/privacypolicy.html": "privacypolicy.md",
  "/privacypolicy-en.html": "privacypolicy-en.md",
  "/privacypolicy-corporate-advisory.html":
    "privacypolicy-corporate-advisory.md",
  "/termsofservice.html": "termsofservice.md",
} as const;

const markdownHeadings = (fileName: string) =>
  readFileSync(join(documentsDirectory, fileName), "utf8")
    .split("\n")
    .filter((line) => /^#{1,2} /.test(line))
    .map((line) => line.replace(/^#{1,2} /, "").trim())
    .slice(0, 4);

const markdownUrls = (markdown: string) =>
  [
    ...markdown.matchAll(/https?:\/\/[A-Za-z0-9._~:/?#\[\]@!$&'()*+,;=%-]+/g),
  ].map((match) => match[0]);

const markdownEmailAddresses = (markdown: string) =>
  [...markdown.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)].map(
    (match) => match[0],
  );

const markdownUrlsFollowedByJapaneseText = (markdown: string) =>
  [
    ...markdown.matchAll(
      /https?:\/\/[A-Za-z0-9._~:/?#\[\]@!$&'()*+,;=%-]+(?=[\u3040-\u30ff\u4e00-\u9fff])/g,
    ),
  ].map((match) => match[0]);

const contrastViolations = async (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const isVisible = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      const rectangle = element.getBoundingClientRect();
      return (
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        Number(style.opacity) !== 0 &&
        rectangle.width > 0 &&
        rectangle.height > 0
      );
    };
    const parseColor = (value: string) => {
      const match = value.match(
        /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/,
      );
      if (!match) return null;
      const alpha = match[4] === undefined ? 1 : Number(match[4]);
      return alpha === 0
        ? null
        : [Number(match[1]), Number(match[2]), Number(match[3])];
    };
    const relativeLuminance = (color: number[]) =>
      color
        .map((channel) => {
          const normalized = channel / 255;
          return normalized <= 0.03928
            ? normalized / 12.92
            : ((normalized + 0.055) / 1.055) ** 2.4;
        })
        .reduce(
          (luminance, channel, index) =>
            luminance + channel * [0.2126, 0.7152, 0.0722][index],
          0,
        );
    const violations: { tagName: string; text: string; ratio: number }[] = [];
    for (const element of document.querySelectorAll<HTMLElement>("*")) {
      if (!isVisible(element)) continue;
      if (
        [...element.childNodes].every(
          (node) =>
            node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim(),
        )
      ) {
        continue;
      }
      let backgroundElement: HTMLElement | null = element;
      let backgroundColor: number[] | null = null;
      let hasBackgroundImage = false;
      while (backgroundElement) {
        const style = getComputedStyle(backgroundElement);
        if (style.backgroundImage !== "none") {
          hasBackgroundImage = true;
          break;
        }
        backgroundColor = parseColor(style.backgroundColor);
        if (backgroundColor) break;
        backgroundElement = backgroundElement.parentElement;
      }
      if (hasBackgroundImage) continue;
      const textColor = parseColor(getComputedStyle(element).color);
      if (!textColor) continue;
      const textLuminance = relativeLuminance(textColor);
      const backgroundLuminance = relativeLuminance(
        backgroundColor ?? [255, 255, 255],
      );
      const ratio =
        (Math.max(textLuminance, backgroundLuminance) + 0.05) /
        (Math.min(textLuminance, backgroundLuminance) + 0.05);
      if (ratio < 3) {
        violations.push({
          tagName: element.tagName.toLowerCase(),
          text: element.innerText.trim().replace(/\s+/g, " ").slice(0, 100),
          ratio: Number(ratio.toFixed(2)),
        });
      }
    }
    return violations;
  });

test.describe("site rendering", () => {
  const abortExternalRequests = async (
    page: import("@playwright/test").Page,
  ) => {
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.hostname !== "127.0.0.1") {
        await route.abort();
        return;
      }
      await route.continue();
    });
  };

  test("document pages render their pre-migration markdown headings", async ({
    page,
  }) => {
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.hostname !== "127.0.0.1") {
        await route.abort();
        return;
      }
      await route.continue();
    });
    for (const [sitePage, documentFile] of Object.entries(documentPages)) {
      await page.goto(sitePage);
      for (const heading of markdownHeadings(documentFile)) {
        const headingLocator = page.getByText(heading, { exact: true }).first();
        await expect(headingLocator).toBeVisible();
      }
    }
  });

  test("every markdown document keeps bare URL links limited to the URL", async ({
    page,
  }) => {
    await abortExternalRequests(page);
    await page.goto("/privacypolicy.html");
    const renderedDocuments = await page.evaluate(
      async (fileNames) => {
        const marked = (
          window as unknown as Window & { marked: (markdown: string) => string }
        ).marked;
        const documents = [];
        for (const fileName of fileNames) {
          const markdown = await (await fetch(`/md/${fileName}`)).text();
          const container = document.createElement("div");
          container.innerHTML = marked(markdown);
          documents.push({
            fileName,
            links: [...container.querySelectorAll("a")].map((link) => ({
              href: link.getAttribute("href"),
              text: link.textContent,
            })),
          });
        }
        return documents;
      },
      readdirSync(documentsDirectory).filter((fileName) =>
        fileName.endsWith(".md"),
      ),
    );

    for (const document of renderedDocuments) {
      const markdown = readFileSync(
        join(documentsDirectory, document.fileName),
        "utf8",
      );
      const expectedLinks = [
        ...markdownUrls(markdown).map((url) => ({ href: url, text: url })),
        ...markdownEmailAddresses(markdown).map((email) => ({
          href: `mailto:${email}`,
          text: email,
        })),
      ];
      expect(document.links).toEqual(expectedLinks);

      for (const url of markdownUrlsFollowedByJapaneseText(markdown)) {
        expect(document.links).toContainEqual({ href: url, text: url });
      }
    }
  });

  test("privacy policy intro keeps its visible text and exact site link", async ({
    page,
  }) => {
    await abortExternalRequests(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/privacypolicy.html");
    const intro = page.locator("#md p").first();
    await expect(intro).toHaveText(
      "海野制作株式会社（以下「当社」といいます。）は、当社が運営するウェブサイト（https://uminoseisaku.com）、当社が実施するプレゼントのキャンペーン、お問い合わせなど、当社の各サービスにおいて取得する個人情報の取扱いについて、以下のとおり定めます。本ポリシーは、個人情報の保護に関する当社の基本方針でもあります。",
    );
    await expect(intro.locator("a")).toHaveCount(1);
    await expect(intro.locator("a")).toHaveText("https://uminoseisaku.com");
    await expect(intro.locator("a")).toHaveAttribute(
      "href",
      "https://uminoseisaku.com",
    );
  });

  test("every site page loads without uncaught page errors", async ({
    page,
  }) => {
    const pageErrors: { page: string; message: string }[] = [];
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.hostname !== "127.0.0.1") {
        await route.abort();
        return;
      }
      await route.continue();
    });
    for (const sitePage of sitePages) {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(sitePage);
      pageErrors.push(
        ...errors
          .filter(
            (message) =>
              !message.includes("Failed to load resource") &&
              !message.includes("net::ERR_FAILED"),
          )
          .map((message) => ({ page: sitePage, message })),
      );
      page.removeAllListeners("pageerror");
    }
    expect(pageErrors).toEqual([]);
  });

  for (const viewportSize of viewportSizes) {
    for (const sitePage of sitePages) {
      test(`${sitePage} has readable visible text at ${viewportSize.width}px`, async ({
        page,
      }) => {
        await page.route("**/*", async (route) => {
          const requestUrl = new URL(route.request().url());
          if (requestUrl.hostname !== "127.0.0.1") {
            await route.abort();
            return;
          }
          await route.continue();
        });
        await page.setViewportSize(viewportSize);
        await page.goto(sitePage);
        expect(await contrastViolations(page)).toEqual([]);
      });
    }
  }

  for (const viewportSize of viewportSizes) {
    test(`about embeds the keyless office map at ${viewportSize.width}px`, async ({
      page,
    }) => {
      await abortExternalRequests(page);
      await page.setViewportSize(viewportSize);
      await page.goto("/about.html");
      const mapFrames = page.locator("iframe");
      await expect(mapFrames).toHaveCount(1);
      await expect(mapFrames).toHaveAttribute(
        "src",
        `https://www.google.com/maps?q=${encodeURIComponent("東京都港区南青山二丁目2番15号")}&output=embed`,
      );
      await expect(mapFrames).toHaveAttribute("title", /.+/);
      expect(await mapFrames.getAttribute("loading")).not.toBe("lazy");
      const mapBounds = await mapFrames.boundingBox();
      expect(mapBounds).not.toBeNull();
      expect(mapBounds!.width).toBeGreaterThan(0);
      expect(mapBounds!.height).toBeGreaterThanOrEqual(250);
      await expect
        .poll(() => mapFrames.evaluate((element) => element.clientHeight))
        .toBeGreaterThanOrEqual(250);
      await expect(
        page.locator('script[src*="maps.googleapis.com"]'),
      ).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText("AIza");
    });
  }

  test("expo pages keep the live desktop card layout", async ({ page }) => {
    await abortExternalRequests(page);
    for (const layout of [
      { width: 1280, height: 800, x: 336, cardWidth: 608 },
      { width: 390, height: 844, x: 16, cardWidth: 358 },
    ]) {
      for (const pageDefinition of [
        { path: "/expo2026/book/", hasBookingIframe: true },
        { path: "/expo2026/", hasBookingIframe: false },
        { path: "/expo2026/it-support/", hasBookingIframe: false },
        { path: "/expo2026/letter/", hasBookingIframe: false },
      ]) {
        await page.setViewportSize({
          width: layout.width,
          height: layout.height,
        });
        await page.goto(pageDefinition.path);
        const cards: [string, Locator][] = pageDefinition.hasBookingIframe
          ? [
              ["hero", page.locator(".hero")],
              ["booking iframe", page.locator(".booking-iframe")],
            ]
          : [["hero", page.locator(".hero")]];
        for (const [cardName, card] of cards) {
          const bounds = await card.boundingBox();
          expect(bounds).not.toBeNull();
          expect(
            Math.abs(bounds!.x - layout.x),
            `${cardName} x`,
          ).toBeLessThanOrEqual(1);
          expect(
            Math.abs(bounds!.width - layout.cardWidth),
            `${cardName} width`,
          ).toBeLessThanOrEqual(1);
        }
        await expect(page.locator("main")).toHaveCSS(
          "background-color",
          "rgb(246, 247, 249)",
        );
        const mainBounds = await page.locator("main").boundingBox();
        expect(mainBounds).not.toBeNull();
        expect(mainBounds!.x).toBe(0);
        expect(mainBounds!.width).toBe(layout.width);
      }
    }
    await page.goto("/expo2026/");
    const formBorder = await page.locator(".apply-form").evaluate((element) => {
      const resolveTokenColor = (token: string) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${token})`;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      };
      const style = getComputedStyle(element);
      return {
        width: style.borderTopWidth,
        style: style.borderTopStyle,
        color: style.borderTopColor,
        expectedColor: resolveTokenColor("--color-grey-100"),
      };
    });
    expect(formBorder).toEqual({
      width: "1px",
      style: "solid",
      color: formBorder.expectedColor,
      expectedColor: formBorder.expectedColor,
    });
  });

  test("expo booking preserves the base visual criteria", async ({ page }) => {
    await abortExternalRequests(page);
    for (const viewport of viewportSizes) {
      await page.setViewportSize(viewport);
      await page.goto("/expo2026/book/");
      const styles = await page.evaluate(() => {
        const resolveTokenColor = (token: string) => {
          const probe = document.createElement("span");
          probe.style.color = `var(${token})`;
          document.body.append(probe);
          const color = getComputedStyle(probe).color;
          probe.remove();
          return color;
        };
        const bookingHeading = getComputedStyle(
          document.querySelector(".booking h2")!,
        );
        const bookingIframe = getComputedStyle(
          document.querySelector(".booking-iframe")!,
        );
        const closedBadge = getComputedStyle(
          document.querySelector(".badge-closed")!,
        );
        const event = getComputedStyle(document.querySelector(".hero .event")!);
        const hero = getComputedStyle(document.querySelector(".hero")!);
        const headerBounds = document
          .querySelector(".site-header")!
          .getBoundingClientRect();
        const mainBounds = document
          .querySelector("main")!
          .getBoundingClientRect();
        return {
          bookingHeading: {
            width: bookingHeading.borderLeftWidth,
            style: bookingHeading.borderLeftStyle,
            color: bookingHeading.borderLeftColor,
          },
          bookingIframe: {
            width: bookingIframe.borderTopWidth,
            style: bookingIframe.borderTopStyle,
            color: bookingIframe.borderTopColor,
          },
          closedBadge: closedBadge.backgroundColor,
          event: {
            width: event.borderTopWidth,
            style: event.borderTopStyle,
            color: event.borderTopColor,
          },
          hero: {
            paddingTop: hero.paddingTop,
            paddingRight: hero.paddingRight,
            paddingBottom: hero.paddingBottom,
            paddingLeft: hero.paddingLeft,
          },
          headerBottom: headerBounds.bottom,
          mainTop: mainBounds.top,
          expected: {
            blue: resolveTokenColor("--color-blue-600"),
            grey: resolveTokenColor("--color-grey-100"),
          },
        };
      });
      expect(styles.bookingHeading).toEqual({
        width: "5px",
        style: "solid",
        color: styles.expected.blue,
      });
      expect(styles.bookingIframe).toEqual({
        width: "1px",
        style: "solid",
        color: styles.expected.grey,
      });
      expect(styles.closedBadge).toBe(styles.expected.grey);
      expect(styles.event).toEqual({
        width: "1px",
        style: "solid",
        color: "rgba(255, 255, 255, 0.25)",
      });
      expect({
        top: styles.hero.paddingTop,
        right: styles.hero.paddingRight,
        bottom: styles.hero.paddingBottom,
        left: styles.hero.paddingLeft,
      }).toEqual(
        viewport.width === 1280
          ? { top: "40px", right: "36px", bottom: "40px", left: "36px" }
          : { top: "28px", right: "20px", bottom: "28px", left: "20px" },
      );
      expect(
        Math.abs(styles.mainTop - styles.headerBottom),
      ).toBeLessThanOrEqual(0.01);
    }
  });

  test("about computes founding years from the browser date", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2027-11-15T00:00:00Z") });
    await abortExternalRequests(page);
    const sourceResponse = await page.request.get("/about.html");
    const sourceDocument = new JSDOM(await sourceResponse.text()).window
      .document;
    const staticValues = {
      yearsSinceFounding: sourceDocument.querySelector("#years-since-founding")
        ?.textContent,
      currentBusinessYear: sourceDocument.querySelector(
        "#current-business-year",
      )?.textContent,
      yearsInBusinessJapanese: sourceDocument.querySelector(
        "#years-in-business-japanese",
      )?.textContent,
      currentBusinessYearJapanese: sourceDocument.querySelector(
        "#current-business-year-japanese",
      )?.textContent,
    };
    await page.goto("/about.html");
    const expectedValues = await page.evaluate((script) => {
      const frame = document.createElement("iframe");
      frame.hidden = true;
      document.body.append(frame);
      frame.contentDocument?.body.insertAdjacentHTML(
        "beforeend",
        '<span id="years-since-founding"></span><span id="current-business-year"></span><span id="years-in-business-japanese"></span><span id="current-business-year-japanese"></span>',
      );
      (
        frame.contentWindow as Window & { eval: (code: string) => unknown }
      ).eval(script);
      const values = {
        yearsSinceFounding: frame.contentDocument?.querySelector(
          "#years-since-founding",
        )?.textContent,
        currentBusinessYear: frame.contentDocument?.querySelector(
          "#current-business-year",
        )?.textContent,
        yearsInBusinessJapanese: frame.contentDocument?.querySelector(
          "#years-in-business-japanese",
        )?.textContent,
        currentBusinessYearJapanese: frame.contentDocument?.querySelector(
          "#current-business-year-japanese",
        )?.textContent,
      };
      frame.remove();
      return values;
    }, foundingYearsScript);
    await expect(page.locator("#years-since-founding")).toHaveText(
      expectedValues.yearsSinceFounding ?? "",
    );
    await expect(page.locator("#current-business-year")).toHaveText(
      expectedValues.currentBusinessYear ?? "",
    );
    await expect(page.locator("#years-in-business-japanese")).toHaveText(
      expectedValues.yearsInBusinessJapanese ?? "",
    );
    await expect(page.locator("#current-business-year-japanese")).toHaveText(
      expectedValues.currentBusinessYearJapanese ?? "",
    );
    expect(staticValues).not.toEqual(expectedValues);
  });

  test("support without an item does not request a markdown document", async ({
    page,
  }) => {
    const markdownRequests: string[] = [];
    const pageErrors: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/md/")) markdownRequests.push(request.url());
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await abortExternalRequests(page);
    await page.goto("/support.html");
    expect(markdownRequests).toEqual([]);
    await expect(page.locator("body")).not.toContainText("Failed to load.");
    expect(pageErrors).toEqual([]);
  });

  test("support renders the requested markdown and preserves the payment id", async ({
    page,
  }) => {
    const markdownUrl = "https://uminoseisaku.com/md/support-test.md";
    const markdownRequests: string[] = [];
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.href === markdownUrl) {
        await route.fulfill({
          contentType: "text/markdown",
          body: "# Stub support heading\n\nStub support content.",
        });
        return;
      }
      if (requestUrl.hostname !== "127.0.0.1") {
        await route.abort();
        return;
      }
      await route.continue();
    });
    page.on("request", (request) => {
      if (request.url().includes("/md/")) markdownRequests.push(request.url());
    });
    await page.goto("/support.html?item=support-test&pbid=payment-id");
    expect(markdownRequests).toEqual([markdownUrl]);
    await expect(page.locator("#md")).toContainText("Stub support heading");
    await expect(page.locator("#pbid")).toHaveValue("payment-id");
  });

  test("index hero has the pre-migration consultation link", async ({
    page,
  }) => {
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.hostname !== "127.0.0.1") {
        await route.abort();
        return;
      }
      await route.continue();
    });
    await page.goto("/index.html");
    await expect(
      page.locator(".hero").getByRole("link", { name: /相談する/ }),
    ).toBeVisible();
  });

  test("index header shows every common link in the narrow layout", async ({
    page,
  }) => {
    await abortExternalRequests(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/index.html");
    const header = page.locator("header");
    const logo = header.locator("a:has(img)").first();
    const consultationLink = header.getByRole("link", { name: /相談する/ });
    const logoBounds = await logo.boundingBox();
    const consultationLinkBounds = await consultationLink.boundingBox();
    expect(logoBounds).not.toBeNull();
    expect(consultationLinkBounds).not.toBeNull();
    expect(logoBounds!.y).toBeLessThan(
      consultationLinkBounds!.y + consultationLinkBounds!.height,
    );
    expect(consultationLinkBounds!.y).toBeLessThan(
      logoBounds!.y + logoBounds!.height,
    );
    await expect
      .poll(() => header.evaluate((element) => element.clientHeight))
      .toBeLessThanOrEqual(100);
    const consultationLinkLayout = await consultationLink.evaluate(
      (element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return {
          height: element.getBoundingClientRect().height,
          rectCount: range.getClientRects().length,
        };
      },
    );
    expect(consultationLinkLayout.height).toBeLessThan(50);
    expect(consultationLinkLayout.rectCount).toBe(1);
    for (const label of ["技術", "事例", "サービス", "技術情報", "会社概要"]) {
      await expect(
        header.getByRole("link", { name: label, exact: true }),
      ).toBeVisible();
    }
  });

  for (const viewportSize of viewportSizes) {
    test(`index hero spans the viewport width at ${viewportSize.width}px`, async ({
      page,
    }) => {
      await abortExternalRequests(page);
      await page.setViewportSize(viewportSize);
      await page.goto("/index.html");
      const heroSection = page
        .locator("section")
        .filter({ has: page.locator("h1") })
        .first();
      const heroBounds = await heroSection.boundingBox();
      expect(heroBounds).not.toBeNull();
      expect(heroBounds!.x).toBe(0);
      expect(heroBounds!.width).toBe(viewportSize.width);
    });

    test(`index hero starts below the header at ${viewportSize.width}px`, async ({
      page,
    }) => {
      await abortExternalRequests(page);
      await page.setViewportSize(viewportSize);
      await page.goto("/index.html");
      const headerBounds = await page.locator("header").boundingBox();
      const heroBounds = await page
        .locator("section")
        .filter({ has: page.locator("h1") })
        .first()
        .boundingBox();
      expect(headerBounds).not.toBeNull();
      expect(heroBounds).not.toBeNull();
      expect(
        heroBounds!.y - (headerBounds!.y + headerBounds!.height),
      ).toBeLessThanOrEqual(1);
    });
  }

  test("index header navigation is displayed at desktop width", async ({
    page,
  }) => {
    await abortExternalRequests(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/index.html");
    const header = page.locator("header");
    for (const label of ["技術", "事例", "サービス"]) {
      await expect(
        header.getByRole("link", { name: label, exact: true }),
      ).toBeVisible();
    }
  });
});
