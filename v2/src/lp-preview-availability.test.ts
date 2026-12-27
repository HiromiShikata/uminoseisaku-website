import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../_site/lp-preview");
const availabilityHeading = "受付状況（2026年11月29日時点）";
const months = ["2027年1月 残り1枠", "2027年2月 残り3枠", "2027年3月 残り8枠"];
const landingPages = [
  "system-development",
  "generative-ai",
  "system-renewal",
] as const;
const pagesWithAvailability = [...landingPages, "thanks/consultation"] as const;
const expectedBlockCounts = [
  ...landingPages.map((pagePath) => [pagePath, 2] as const),
  ["thanks/consultation", 1],
  ["thanks/download", 0],
] as const;

function parsePage(pagePath: string): Document {
  return new DOMParser().parseFromString(
    readFileSync(resolve(root, pagePath, "index.html"), "utf8"),
    "text/html",
  );
}

function comesBefore(first: Element, second: Element): boolean {
  return Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
}

describe("landing page availability blocks", () => {
  it.each(landingPages)("%s removes the hero thumbnail", (pagePath) => {
    const document = parsePage(pagePath);
    const hero = document.querySelector(".hero");

    expect(hero).not.toBeNull();
    expect(hero?.querySelector(".hero-cover")).toBeNull();
  });

  it.each(landingPages)("%s keeps the form card cover", (pagePath) => {
    const document = parsePage(pagePath);
    const formCard = document.querySelector(".form-card");

    expect(formCard?.querySelector(".cover")).not.toBeNull();
  });

  it.each(landingPages)(
    "%s keeps the secondary download link in the hero",
    (pagePath) => {
      const document = parsePage(pagePath);
      const hero = document.querySelector(".hero");
      const secondaryDownloadLink = Array.from(
        hero?.querySelectorAll("a") ?? [],
      ).find(
        (link) => link.textContent?.trim() === "実測データの資料をダウンロード",
      );

      expect(hero).not.toBeNull();
      expect(secondaryDownloadLink).not.toBeUndefined();
      expect(hero?.contains(secondaryDownloadLink as Element)).toBe(true);
    },
  );

  it.each(landingPages)(
    "%s places the form, availability blocks, and closing content correctly",
    (slug) => {
      const document = parsePage(slug);
      const blocks = Array.from(
        document.querySelectorAll<HTMLElement>("[data-availability]"),
      );
      expect(blocks).toHaveLength(2);
      blocks.forEach((block) => {
        expect(
          Array.from(block.querySelectorAll("h1, h2, h3, h4, h5, h6")).some(
            (heading) => heading.textContent?.trim() === availabilityHeading,
          ),
        ).toBe(true);
        const monthElements = Array.from(
          block.querySelectorAll("[data-month]"),
        );
        expect(monthElements.map((month) => month.textContent?.trim())).toEqual(
          months,
        );
        expect(monthElements[0].classList).toContain("scarce");
      });

      const hero = document.querySelector(".hero");
      const inquiryForm =
        document.querySelector<HTMLFormElement>("#inquiry-form");
      const inquiry = document.querySelector("#inquiry");
      const numberBand = document.querySelector("section#number-band");
      expect(hero).not.toBeNull();
      expect(inquiryForm).not.toBeNull();
      expect(document.querySelectorAll("#inquiry-form")).toHaveLength(1);
      expect(hero?.contains(inquiryForm)).toBe(true);
      expect(hero?.contains(inquiry)).toBe(true);
      expect(inquiry?.contains(inquiryForm)).toBe(true);
      expect(numberBand).not.toBeNull();
      expect(comesBefore(inquiryForm as Element, numberBand as Element)).toBe(
        true,
      );

      const heroAvailability = blocks.find((block) => hero?.contains(block));
      const closingHeading = Array.from(
        document.querySelectorAll("h1, h2, h3, h4, h5, h6"),
      ).find(
        (heading) =>
          heading.textContent?.trim() === "まずは1時間、課題をお聞かせください",
      );
      const closing =
        document.querySelector("section.closing") ??
        closingHeading?.closest("section") ??
        closingHeading?.parentElement;
      expect(heroAvailability).not.toBeUndefined();
      expect(closing).not.toBeNull();
      expect(heroAvailability?.previousElementSibling?.classList).toContain(
        "buttons",
      );
      expect(closing?.querySelector("#inquiry-form")).toBeNull();
      expect(closing?.textContent).toContain(
        "まずは1時間、課題をお聞かせください",
      );
      expect(closing?.textContent).toContain(
        "相談の後2営業日以内に、進め方の案と概算の幅をメールでお送りします。",
      );
      expect(closing?.querySelectorAll("[data-availability]")).toHaveLength(1);
      const closingCta = Array.from(closing?.querySelectorAll("a") ?? []).find(
        (link) =>
          link.textContent?.trim() === "無料で相談する（1時間・オンライン）",
      );
      expect(closingCta?.getAttribute("href")).toBe("#inquiry");

      const heroCta = Array.from(hero?.querySelectorAll("a") ?? []).find(
        (link) =>
          link.textContent?.trim() === "無料で相談する（1時間・オンライン）",
      );
      expect(heroCta?.getAttribute("href")).toBe("#company");

      const formCard = inquiryForm?.closest(".form-card");
      const materialImage = formCard?.querySelector("img");
      expect(materialImage?.getAttribute("src")).toBe(
        "/lp-preview/assets/umino-ai-agent-development-field-record-cover.webp",
      );
      expect(materialImage?.getAttribute("alt")?.trim()).not.toBe("");
      expect(materialImage?.getAttribute("width")).toBe("160");
      expect(materialImage?.hasAttribute("height")).toBe(true);
      expect(formCard?.textContent).toContain(
        "PDF・10ページ／4つのプロジェクトの5つの数字",
      );
    },
  );

  it.each(landingPages)("%s has the material cover WebP artifact", () => {
    const coverPath = resolve(
      root,
      "assets/umino-ai-agent-development-field-record-cover.webp",
    );
    const cover = readFileSync(coverPath);
    expect(cover.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(cover.subarray(8, 12).toString("ascii")).toBe("WEBP");
    expect(cover.byteLength).toBeLessThan(60 * 1024);
  });

  it.each(expectedBlockCounts)(
    "%s exposes the expected availability block count",
    (pagePath, expectedBlockCount) => {
      const document = parsePage(pagePath);
      expect(document.querySelectorAll("[data-availability]")).toHaveLength(
        expectedBlockCount,
      );
    },
  );

  it.each(pagesWithAvailability)(
    "%s renders non-empty month chips with its availability heading",
    (pagePath) => {
      const document = parsePage(pagePath);
      const blocks = Array.from(
        document.querySelectorAll<HTMLElement>("[data-availability]"),
      );
      expect(document.body.textContent).toContain("受付状況");
      blocks.forEach((block) => {
        const monthElements = Array.from(
          block.querySelectorAll("[data-month]"),
        );
        expect(monthElements.every((month) => month.textContent?.trim())).toBe(
          true,
        );
        expect(
          monthElements.every((month) => month instanceof HTMLElement),
        ).toBe(true);
      });
    },
  );

  it("places the consultation availability block before the booking action", () => {
    const document = parsePage("thanks/consultation");
    const block = document.querySelector("[data-availability]");
    const bookingAction = Array.from(document.querySelectorAll("body *")).find(
      (element) => element.textContent?.trim() === "空いている日時から予約する",
    );
    expect(block).not.toBeNull();
    expect(bookingAction).not.toBeUndefined();
    expect(comesBefore(block as Element, bookingAction as Element)).toBe(true);
  });

  it.each(["thanks/consultation"] as const)(
    "%s uses a label element for the availability heading",
    (pagePath) => {
      const document = parsePage(pagePath);
      const availabilityLabel = Array.from(
        document.querySelectorAll("body *"),
      ).find((element) =>
        element.textContent?.trim().startsWith(availabilityHeading),
      );

      expect(availabilityLabel).not.toBeUndefined();
      expect(availabilityLabel?.matches("h1, h2, h3")).toBe(false);
      expect(availabilityLabel?.classList).toContain("label");
    },
  );
});
