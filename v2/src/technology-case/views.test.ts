import { describe, expect, it } from "vitest";
import { technologyCaseContent, type TechnologyCaseContent } from "./rules";
import { caseCardDetailHref } from "./views";

describe("caseCardDetailHref", () => {
  it("links each home case card whose title has a detail page to that page and leaves the others unlinked", () => {
    const cards: Array<{ title: string; href: string | undefined }> = [
      {
        title: "ロジスティクスSaaS",
        href: "/cases/logistics-saas/",
      },
      {
        title: "専門家マッチングサービス",
        href: "/cases/medical-expert-matching-service/",
      },
      {
        title: "会員制ウェブサイト",
        href: "/cases/membership-website/",
      },
      {
        title: "IoT企業",
        href: "/cases/iot-api-platform/",
      },
      {
        title: "上場企業の子会社であるSaaS企業",
        href: "/cases/customer-email-follow-up/",
      },
      {
        title: "幼児向けプログラミング教育製品",
        href: "/cases/early-childhood-programming-product/",
      },
      {
        title: "AIスタートアップ企業",
        href: undefined,
      },
    ];
    expect(
      cards.map(({ title }) => ({
        title,
        href: caseCardDetailHref(technologyCaseContent, title),
      })),
    ).toEqual(cards);
  });

  it("throws when a titled card's case has no detail page", () => {
    const content: TechnologyCaseContent = {
      ...technologyCaseContent,
      cases: technologyCaseContent.cases.map((caseItem) =>
        caseItem.slug === "early-childhood-programming-product"
          ? { ...caseItem, results: [] }
          : caseItem,
      ),
    };
    expect(() =>
      caseCardDetailHref(content, "幼児向けプログラミング教育製品"),
    ).toThrow(
      "top page card 幼児向けプログラミング教育製品 links to case early-childhood-programming-product without a detail page",
    );
  });
});
