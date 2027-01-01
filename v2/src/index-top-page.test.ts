import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { CONTACT_EVENT_NAME, startGa4 } from "../../docs/js/ga4.js";

const indexPath = resolve(__dirname, "../../_site/index.html");

const loadTopPage = (): void => {
  document.open();
  document.write(
    readFileSync(indexPath, "utf8").replace(/<style[\s\S]*?<\/style>/g, ""),
  );
  document.close();
};

const dataLayerOf = (): unknown[][] =>
  ((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []).map(
    (entry) => Array.from(entry as ArrayLike<unknown>),
  );

beforeEach(() => {
  delete (window as unknown as { dataLayer?: unknown[] }).dataLayer;
  delete (window as unknown as { gtag?: unknown }).gtag;
  delete (window as unknown as { uminoGa4?: unknown }).uminoGa4;
  loadTopPage();
});

describe("docs/index.html top page: GA4 wiring", () => {
  it("loads the GA4 module on the top page", () => {
    const moduleScript = document.querySelector<HTMLScriptElement>(
      'script[type="module"]',
    );
    expect(moduleScript?.getAttribute("src")).toBe("/js/ga4-init.js");
  });

  it("sends an inquiry event for every mailto link on the page", () => {
    const mailtoLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("a[href^='mailto:']"),
    );
    expect(mailtoLinks.length).toBeGreaterThan(0);
    startGa4(document, window);
    const stopNavigation = (event: Event) => event.preventDefault();
    window.addEventListener("click", stopNavigation);
    try {
      for (const link of mailtoLinks) {
        link.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
    } finally {
      window.removeEventListener("click", stopNavigation);
    }
    const contactEvents = dataLayerOf().filter(
      (command) => command[0] === "event" && command[1] === CONTACT_EVENT_NAME,
    );
    expect(contactEvents).toHaveLength(mailtoLinks.length);
    expect(contactEvents[0]?.[2]).toMatchObject({ contact_method: "email" });
  });
});

describe("docs/index.html top page: approved mock content", () => {
  it("keeps the hero before the technology section", () => {
    const sections = Array.from(document.querySelectorAll("main > section"));
    const heroIndex = sections.findIndex((section) =>
      section.classList.contains("hero"),
    );
    const technologyIndex = sections.findIndex(
      (section) => section.id === "technology",
    );

    expect(heroIndex).toBeGreaterThanOrEqual(0);
    expect(technologyIndex).toBeGreaterThan(heroIndex);
  });

  it("places the guide call to action between the hero and technology sections", () => {
    const hero = document.querySelector("main > section.hero");
    const guide = document.querySelector("main > section#guide");
    const technology = document.querySelector("main > section#technology");
    const cover = guide?.querySelector<HTMLImageElement>("img");
    const button = guide?.querySelector<HTMLAnchorElement>("a.button");

    expect(hero?.nextElementSibling).toBe(guide);
    expect(guide?.nextElementSibling).toBe(technology);
    expect(cover?.getAttribute("src")).toBe("/guide/ai/guide-cover.webp");
    expect(cover?.getAttribute("alt")).toBeTruthy();
    expect(guide?.querySelector(".kicker")?.textContent?.trim()).toBe(
      "無料資料",
    );
    expect(guide?.querySelector("h2")?.textContent?.trim()).toBe(
      "中小企業が生成AIを業務に組み込む手順と費用の目安",
    );
    expect(button?.getAttribute("href")).toBe("/guide/ai/");
    expect(button?.textContent?.trim()).toBe("無料で資料を受け取る");
  });

  it("shows the company line with the founding year count", () => {
    expect(document.querySelector(".company-line")?.textContent).toContain(
      "創業16年目",
    );
  });

  it("lists the four technical approaches in the technology section", () => {
    const approaches = document.querySelectorAll("#technology .approach");
    expect(
      Array.from(approaches).map((item) =>
        item.querySelector("h3")?.textContent?.trim(),
      ),
    ).toEqual([
      "設計とテスト",
      "AIエージェント",
      "セキュリティ",
      "クラウドとインフラ",
    ]);
  });

  it("shows six recent technical updates and the 75 count in the heading and the archive summary", () => {
    expect(
      document.querySelectorAll("#information .updates article"),
    ).toHaveLength(6);
    expect(document.querySelector("#information summary")?.textContent).toBe(
      "すべて見る（技術情報更新のお知らせ 75件）",
    );
    expect(document.querySelector("#information .count")?.textContent).toBe(
      "技術情報更新のお知らせ　75件",
    );
  });

  it("shows in the heading and the archive summary a count equal to the number of entries in the section", () => {
    const entryCount =
      document.querySelectorAll("#information .updates article").length +
      document.querySelectorAll("#information .archive > li").length;
    const shownCounts = ["#information .count", "#information summary"].map(
      (selector) =>
        /(\d+)件/.exec(
          document.querySelector(selector)?.textContent ?? "",
        )?.[1],
    );
    expect(entryCount).toBe(75);
    expect(shownCounts).toEqual([String(entryCount), String(entryCount)]);
  });

  it("leaves a gap between every pair of adjacent technology names in the update articles", () => {
    const names = Array.from(
      document.querySelectorAll("#information .updates article > div > p"),
    );
    expect(names).toHaveLength(6);
    const unseparated = names.flatMap((line) =>
      Array.from(line.children)
        .filter((element) => element.previousElementSibling !== null)
        .filter((element) => {
          const previous = element.previousSibling;
          return !(
            previous?.nodeType === Node.TEXT_NODE &&
            /\s/.test(previous.textContent ?? "")
          );
        })
        .map((element) => element.textContent?.trim()),
    );
    expect(unseparated).toEqual([]);
  });

  it.each([
    [
      "the technical initiative for design and tests states the 26 test targets",
      "本番デプロイ前に、26件のテスト対象すべての合格を必須化。",
    ],
    [
      "the 2026.08 update states 95 days and 2,930 pull requests",
      "2026年8月15日〜11月17日の95日間に2,930件のプルリクエストをマージしました。",
    ],
    [
      "the security initiative states zero vulnerabilities in the restore test image",
      "復元テスト用イメージの脆弱性0件を確認。2026年11月",
    ],
    [
      "the 2026.09 update states the 95-day scale of the API rate-limit work",
      "95日間で2,930件のプルリクエストをマージするAIエージェントの並行開発で",
    ],
    [
      "the 2026.09 update states 105 days, about 1,500 pull requests and 33 per working day",
      "105日間で約1,500件のプルリクエストをマージしました。1稼働日あたり約33件です。",
    ],
    [
      "the 2026.09 update states two verification environments",
      "本番と分離した2つの検証環境を構築しました",
    ],
    [
      "the SaaS update states one engineer's throughput of up to 50 pull requests per day",
      "エンジニア1名分の稼働で1日あたり最大50件のプルリクエストをマージできる基盤を整備しました。",
    ],
    [
      "the AI agent update states up to 20 agents",
      "最大20のAIエージェントが24時間365日並行して稼働する",
    ],
    [
      "the Trunk-Based update states up to 50 pull requests created per day",
      "プルリクエストを1日あたり最大50件作成できる体制を構築しました。",
    ],
    [
      "the management update states a team of 16",
      "16名のチームを自律的に運営するマネジメント基盤",
    ],
    [
      "the serverless update states thousands of concurrent requests",
      "数千件の同時処理を実現し",
    ],
    [
      "the 2026.11 security update states zero vulnerabilities in the restore test image",
      "復元テスト用イメージの脆弱性0件を確認。",
    ],
  ])("restores the approved figures: %s", (_name, sentence) => {
    expect(document.body.textContent).toContain(sentence);
  });

  it("shows three services and no individual price tables", () => {
    expect(
      Array.from(document.querySelectorAll("#services .service-grid h3")).map(
        (heading) => heading.textContent?.trim(),
      ),
    ).toEqual(["顧問契約", "セキュリティ改善", "受託請負開発"]);
    expect(document.querySelectorAll("table")).toHaveLength(0);
  });

  it("links only to sections that exist on the page", () => {
    const missing = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("a[href^='#']"),
    )
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => document.getElementById(href.slice(1)) === null);
    expect(missing).toEqual([]);
  });
});

describe("docs/index.html top page: technology list and case periods", () => {
  it("lists six technology fields with their tags in the approved order", () => {
    const fields = Array.from(
      document.querySelectorAll(".tech-list .tech-rows > div"),
    ).map((field) => ({
      name: field.querySelector("h3")?.textContent?.trim(),
      tags: Array.from(field.querySelectorAll(".tags > *")).map((tag) =>
        tag.textContent?.trim(),
      ),
      links: Array.from(field.querySelectorAll(".tags > a")).map((link) =>
        link.textContent?.trim(),
      ),
    }));
    expect(fields.map((field) => field.name)).toEqual([
      "言語",
      "フロントエンド",
      "バックエンド",
      "インフラ・クラウド",
      "モバイルアプリ",
      "テスト・CI",
      "AIエージェント",
      "その他",
    ]);
    expect(fields.flatMap((field) => field.links)).toHaveLength(303);
    expect(fields.flatMap((field) => field.tags)).not.toContain("Next.js");
    expect(fields[0]?.tags.slice(0, 6)).toEqual([
      "TypeScript",
      "JavaScript",
      "Python",
      "Kotlin",
      "Java",
      "Go",
    ]);
    expect(fields[2]?.tags.slice(0, 6)).toEqual([
      "Node.js",
      "NestJS",
      "Spark",
      "Hono",
      "Django",
      "PostgreSQL",
    ]);
    expect(fields[7]?.tags.at(-1)).toBe("その他");
    expect(fields[7]?.links).not.toContain("その他");
  });

  it("shows the six case cards with the same text and order as the top page of main", () => {
    const cards = Array.from(document.querySelectorAll("#cases .case")).map(
      (card) => ({
        meta: card.querySelector(".meta")?.textContent?.trim(),
        title: card.querySelector("h3")?.textContent?.trim(),
        work: card.querySelector(":scope > p:not(.meta)")?.textContent?.trim(),
        tags: Array.from(card.querySelectorAll(".tags span")).map((tag) =>
          tag.textContent?.trim(),
        ),
      }),
    );
    expect(cards).toEqual([
      {
        meta: "物流",
        title: "ロジスティクスSaaS",
        work: "インフラ・バックエンド・フロントエンド開発",
        tags: [
          "TypeScript",
          "Hono",
          "React",
          "AWS",
          "GitHub Actions",
          "Claude Code",
          "その他",
        ],
      },
      {
        meta: "医療",
        title: "専門家マッチングサービス",
        work: "フルスタック・インフラ開発",
        tags: [
          "TypeScript",
          "React",
          "Python",
          "Django",
          "AWS",
          "Terraform",
          "Docker",
          "PostgreSQL",
        ],
      },
      {
        meta: "エンターテインメント",
        title: "会員制ウェブサイト",
        work: "新規構築",
        tags: [
          "TypeScript",
          "React",
          "Cloudflare Workers",
          "Cloudflare R2",
          "Cloudflare Stream",
          "Terraform",
          "GMO-PG",
        ],
      },
      {
        meta: "IoT",
        title: "IoT企業",
        work: "バックエンド開発",
        tags: ["Python", "AWS Lambda", "DynamoDB", "Flask"],
      },
      {
        meta: "SaaS",
        title: "上場企業の子会社であるSaaS企業",
        work: "フルスタック開発",
        tags: ["TypeScript", "React", "NestJS", "Google Cloud", "Terraform"],
      },
      {
        meta: "教育",
        title: "幼児向けプログラミング教育製品",
        work: "新規開発",
        tags: [
          "TypeScript",
          "React",
          "AWS Lambda",
          "CDK",
          "DynamoDB",
          "GraphQL",
          "その他",
        ],
      },
    ]);
  });

  it("links the cards whose title has a detail page to it, leaves the others unlinked, and links the case list", () => {
    const hrefs = Array.from(document.querySelectorAll("#cases .case")).map(
      (card) => ({
        title: card.querySelector("h3")?.textContent?.trim(),
        href: card.querySelector("h3 a")?.getAttribute("href") ?? null,
      }),
    );
    expect(hrefs).toEqual([
      { title: "ロジスティクスSaaS", href: "/cases/logistics-saas/" },
      {
        title: "専門家マッチングサービス",
        href: "/cases/medical-expert-matching-service/",
      },
      {
        title: "会員制ウェブサイト",
        href: "/cases/membership-website/",
      },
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
    expect(
      document.querySelector("#cases .section-link a")?.getAttribute("href"),
    ).toBe("/cases/");
  });

  it("links every technology name in the technology and update sections, leaving only category labels as plain chips", () => {
    const plainChips = Array.from(
      document.querySelectorAll("#technology span, #information span"),
    ).map((chip) => chip.textContent?.trim());
    expect(plainChips).toEqual(["AIエージェント"]);
    expect(document.querySelectorAll("#cases .case h3 a")).toHaveLength(6);
    const leadTags = Array.from(
      document.querySelectorAll("#information .updates article > div > p"),
    ).map((line) => line.firstElementChild?.tagName);
    expect(leadTags).toHaveLength(6);
    expect(leadTags.every((tag) => tag === "A")).toBe(true);
    expect(
      document.querySelector(
        "#technology .approach .tags a[href='/technologies/cdk/']",
      )?.textContent,
    ).toBe("AWS CDK");
  });
});
