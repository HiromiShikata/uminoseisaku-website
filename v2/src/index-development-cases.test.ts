import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

const renderedIndexPath = resolve(__dirname, "../../_site/index.html");

const casesSectionStart = '<section class="section cases" id="cases">';

const loadTopPage = (): void => {
  const source = readFileSync(renderedIndexPath, "utf8");
  const start = source.indexOf(casesSectionStart);
  const end = source.indexOf("</section>", start);
  document.body.innerHTML = source.slice(start, end + "</section>".length);
};

type ExpectedCard = {
  title: string;
  industry: string;
  stage: string;
  tags: string[];
  facts: Array<[label: string, value: string]>;
};

const expectedCards: ExpectedCard[] = [
  {
    title: "営業支援AIプロダクト",
    industry: "SaaS",
    stage: "AIエージェントの開発体制の構築",
    tags: [
      "Go",
      "Python",
      "OpenAI API",
      "Anthropic API",
      "Claude Code",
      "その他",
    ],
    facts: [
      ["対象", "SaaSスタートアップ"],
      [
        "対応",
        "最大20のAIエージェントを同一コードベースで並行稼働させ、CI/CDとコードレビューを通じて変更を取り込む体制を構築。",
      ],
      [
        "成果",
        "AIエージェントの導入後、1日に取り込む変更が平均約3件から約13件へ増え、開発の速さが約4倍に向上。",
      ],
    ],
  },
  {
    title: "専門家マッチングサービス",
    industry: "医療",
    stage: "フルスタック・インフラ開発",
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
    facts: [
      ["対象", "医療分野の専門家マッチングサービス企業"],
      ["課題", "PDF生成に20秒以上かかり、同時生成ではタイムアウト。"],
      ["対応", "フォント処理をコンテナイメージのビルド時に移す設計へ変更。"],
      [
        "成果",
        "1件あたりの生成時間を20秒以上から2〜3秒へ短縮。同時生成時の30秒のタイムアウトも解消。",
      ],
    ],
  },
  {
    title: "会員制ウェブサイト",
    industry: "エンターテインメント",
    stage: "新規構築",
    tags: [
      "TypeScript",
      "React",
      "Cloudflare Workers",
      "Cloudflare R2",
      "Cloudflare Stream",
      "Terraform",
      "GMO-PG",
    ],
    facts: [
      [
        "対象",
        "エンターテインメント業界向けAIエージェント事業のスタートアップ",
      ],
      [
        "対応",
        "会員向けサイト、会員管理画面、コンテンツ管理画面、継続課金を新規構築。",
      ],
      [
        "成果",
        "2026年4月30日の着手から7月2日に本番公開。秒間300リクエストを30秒間送り続けた負荷試験で、平均応答時間23.5ミリ秒を記録。会員限定コンテンツの閲覧時にデータベースへ負荷をかけない構成。",
      ],
    ],
  },
  {
    title: "IoT企業",
    industry: "IoT",
    stage: "バックエンド開発",
    tags: ["Python", "AWS Lambda", "DynamoDB", "Flask"],
    facts: [
      [
        "対応",
        "メンテナンスしづらいAWS Lambdaのバックエンドを、クリーンアーキテクチャで再設計。自動テストと自動デプロイを導入。",
      ],
      [
        "成果",
        "テストが全くない状態から、ドメインレイヤのユニットテストでカバレッジ100%を達成。",
      ],
    ],
  },
  {
    title: "上場企業の子会社であるSaaS企業",
    industry: "SaaS",
    stage: "フルスタック開発",
    tags: ["TypeScript", "React", "NestJS", "Google Cloud", "Terraform"],
    facts: [
      [
        "対応",
        "顧客のメールに返信がないまま時間が過ぎると、担当者、その上長の順に自動で知らせる仕組みを設計・実装。本番と分離した2つの検証環境をTerraformで構築。",
      ],
      [
        "成果",
        "105日間で約1,500件のプルリクエストをマージ。返信漏れを防ぎ、本番の利用者に影響を与えずに変更を検証できる体制を実現。",
      ],
    ],
  },
  {
    title: "幼児向けプログラミング教育製品",
    industry: "教育",
    stage: "新規開発",
    tags: [
      "TypeScript",
      "React",
      "AWS Lambda",
      "CDK",
      "DynamoDB",
      "GraphQL",
      "その他",
    ],
    facts: [
      ["対象", "教育系SaaSスタートアップのアメリカ子会社"],
      [
        "対応",
        "厳密な定義からコードを生成し、自動生成コードにテストも含めて開発。",
      ],
      ["成果", "新規開発開始から4か月でリリース。製品は日本の親会社でも販売。"],
    ],
  },
  {
    title: "ロジスティクスSaaS",
    industry: "物流",
    stage: "インフラ・バックエンド・フロントエンド開発",
    tags: ["TypeScript", "Hono", "React", "AWS", "GitHub Actions", "その他"],
    facts: [
      ["対象", "ロジスティクスSaaSスタートアップ シリーズC"],
      [
        "対応",
        "AIエージェントが開発できる環境、トランクベース開発、フィーチャーフラグ、E2Eテストを整備。FSBP・CIS v1.4・PCI DSS v4・NIST 800-53に基づき、AWSの全リージョンを継続的に自動監視する体制を構築。",
      ],
      [
        "成果",
        "1日に作るプルリクエストが平均1.5件から最大50件へ増え、開発の速さが約33倍に向上。営業担当者から「改善が追いきれないほど早い」との評価。",
      ],
    ],
  },
];

const caseCards = (): HTMLElement[] => {
  const section = document.querySelector<HTMLElement>("#cases");
  if (section === null) throw new Error("#cases section not found");
  return Array.from(section.querySelectorAll<HTMLElement>("article.case"));
};

const cardTitle = (card: HTMLElement): string =>
  card.querySelector("h3")?.textContent?.trim() ?? "";

const findCard = (title: string): HTMLElement => {
  const card = caseCards().find((candidate) => cardTitle(candidate) === title);
  if (card === undefined) throw new Error(`case card not found: ${title}`);
  return card;
};

const rowLabels = (card: HTMLElement): string[] =>
  Array.from(card.querySelectorAll("dt")).map(
    (dt) => dt.textContent?.trim() ?? "",
  );

const rowValue = (card: HTMLElement, label: string): string | undefined => {
  const dt = Array.from(card.querySelectorAll("dt")).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  return dt?.nextElementSibling?.textContent?.trim();
};

const tagTexts = (card: HTMLElement): string[] =>
  Array.from(card.querySelectorAll("div.tags > span")).map(
    (span) => span.textContent?.trim() ?? "",
  );

const industryText = (card: HTMLElement): string =>
  card.querySelector(".meta")?.textContent?.trim() ?? "";

const stageText = (card: HTMLElement): string =>
  card.querySelector(":scope > p:not(.meta)")?.textContent?.trim() ?? "";

beforeEach(() => {
  loadTopPage();
});

describe("src/pages/index.astro #cases section", () => {
  it("holds exactly 7 case cards in the required order", () => {
    expect(caseCards().map(cardTitle)).toEqual(
      expectedCards.map((card) => card.title),
    );
  });

  it("shows each card's industry, name, stage and tags above its labelled fact rows", () => {
    for (const expected of expectedCards) {
      const card = findCard(expected.title);
      expect(rowLabels(card), expected.title).toEqual(
        expected.facts.map(([label]) => label),
      );
      expect(industryText(card), expected.title).toBe(expected.industry);
      expect(stageText(card), expected.title).toBe(expected.stage);
      expect(tagTexts(card), expected.title).toEqual(expected.tags);
      for (const [label, value] of expected.facts) {
        expect(rowValue(card, label), `${expected.title}: ${label}`).toBe(
          value,
        );
      }
    }
  });

  it("does not show the three withheld cases", () => {
    const titles = caseCards().map(cardTitle);
    for (const withheld of [
      "AIスタートアップ企業",
      "AI組み込み環境",
      "AIエージェント導入の技術顧問",
    ]) {
      expect(titles).not.toContain(withheld);
    }
  });

  it("shows no period text and no 新規開発期間 or 支援期間 rows", () => {
    for (const card of caseCards()) {
      expect(card.textContent, cardTitle(card)).not.toContain("期間");
      expect(rowLabels(card), cardTitle(card)).not.toEqual(
        expect.arrayContaining(["新規開発期間", "支援期間"]),
      );
    }
  });

  it("labels no industry, stage or tag row, and only 対象, 課題, 対応, 成果 rows", () => {
    for (const card of caseCards()) {
      for (const label of rowLabels(card)) {
        expect(["対象", "課題", "対応", "成果"], cardTitle(card)).toContain(
          label,
        );
      }
      expect(rowLabels(card), cardTitle(card)).not.toEqual(
        expect.arrayContaining(["業種", "工程", "技術"]),
      );
    }
  });
});
