import { describe, expect, it } from "vitest";
import {
  CASE_CARD_DETAIL_SLUGS,
  hasDetailPage,
  resolveTechnologySlug,
  technologiesByCategory,
  technologyCaseContent,
  techResults,
  workMentionsTechnology,
  type CaseItem,
  type Technology,
  type TechnologyCaseContent,
} from "./rules";

const aws: Technology = {
  slug: "aws",
  name: "AWS",
  category: "クラウド",
  purpose: "",
};
const lambda: Technology = {
  slug: "aws-lambda",
  name: "AWS Lambda",
  category: "クラウド",
  purpose: "",
};
const cdk: Technology = {
  slug: "cdk",
  name: "CDK",
  aliases: ["AWS CDK"],
  category: "クラウド",
  purpose: "",
};

const content: TechnologyCaseContent = {
  categories: ["クラウド", "その他"],
  technologies: [aws, lambda, cdk],
  cases: [],
};

const caseWithResults = (results: string[]): CaseItem => ({
  slug: "case",
  title: "case",
  industry: "",
  work: "",
  overview: "",
  works: [],
  results,
  technologies: [],
});

describe("workMentionsTechnology", () => {
  it.each([
    ["the work names the technology", "AWS でサーバーを構築", aws, true],
    ["the work names an alias", "AWS CDK で基盤を定義", cdk, true],
    [
      "a longer technology name is not the shorter one",
      "AWS Lambda で処理",
      aws,
      false,
    ],
    ["the longer name matches itself", "AWS Lambda で処理", lambda, true],
    [
      "an ASCII word inside a longer word does not match",
      "AWSCDKの基盤",
      cdk,
      false,
    ],
    ["a missing name does not match", "Google Cloud で基盤", aws, false],
  ])("%s", (_name, work, tech, expected) => {
    expect(workMentionsTechnology(work, tech, content)).toBe(expected);
  });
});

describe("techResults", () => {
  it.each([
    [
      "keeps the first two results and every result naming the technology",
      ["一つ目", "二つ目", "三つ目 AWS", "四つ目"],
      aws,
      ["一つ目", "二つ目", "三つ目 AWS"],
    ],
    [
      "keeps only the first two when no result names the technology",
      ["一つ目", "二つ目", "三つ目", "四つ目"],
      aws,
      ["一つ目", "二つ目"],
    ],
    [
      "keeps the longer-name result when it is the only mention",
      ["一つ目", "二つ目", "三つ目 AWS Lambda"],
      aws,
      ["一つ目", "二つ目"],
    ],
  ])("%s", (_name, results, tech, expected) => {
    expect(techResults(caseWithResults(results), tech, content)).toEqual(
      expected,
    );
  });
});

describe("technologiesByCategory and resolveTechnologySlug", () => {
  it("groups technologies by their listed category", () => {
    const groups = technologiesByCategory(content);
    expect(groups.get("クラウド")?.map((tech) => tech.slug)).toEqual([
      "aws",
      "aws-lambda",
      "cdk",
    ]);
    expect(groups.get("その他")).toEqual([]);
  });

  it("throws for a technology whose category is not listed", () => {
    expect(() =>
      technologiesByCategory({
        ...content,
        technologies: [{ ...aws, category: "未定義" }],
      }),
    ).toThrow("category not listed in categories: 未定義");
  });

  it.each([
    ["a name resolves to its slug", "AWS Lambda", "aws-lambda"],
    ["an alias resolves through the alias table", "AWS CDK", "cdk"],
  ])("%s", (_name, label, expected) => {
    expect(resolveTechnologySlug(content, label)).toBe(expected);
  });

  it("throws for a label without a detail page", () => {
    expect(() => resolveTechnologySlug(content, "Unknown")).toThrow(
      "top page shows technology Unknown without a detail page",
    );
  });

  it("links each home case card whose title has a detail page with results to that page", () => {
    const homeCaseCardTitles = [
      "ロジスティクスSaaS",
      "専門家マッチングサービス",
      "会員制ウェブサイト",
      "IoT企業",
      "上場企業の子会社であるSaaS企業",
      "幼児向けプログラミング教育製品",
    ];
    const hrefs = homeCaseCardTitles.map((title) => {
      const slug = CASE_CARD_DETAIL_SLUGS[title];
      const caseItem = technologyCaseContent.cases.find(
        (item) => item.slug === slug,
      );
      return {
        title,
        href:
          caseItem !== undefined && hasDetailPage(caseItem)
            ? `/cases/${slug}/`
            : null,
      };
    });
    expect(hrefs).toEqual([
      { title: "ロジスティクスSaaS", href: "/cases/logistics-saas/" },
      {
        title: "専門家マッチングサービス",
        href: "/cases/medical-expert-matching-service/",
      },
      { title: "会員制ウェブサイト", href: "/cases/membership-website/" },
      { title: "IoT企業", href: "/cases/iot-api-platform/" },
      {
        title: "上場企業の子会社であるSaaS企業",
        href: "/cases/customer-email-follow-up/",
      },
      {
        title: "幼児向けプログラミング教育製品",
        href: "/cases/early-childhood-programming-product/",
      },
    ]);
  });
});
