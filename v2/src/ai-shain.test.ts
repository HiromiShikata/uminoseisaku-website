import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import applicants from "./data/ai-shain-applicants.json";

const siteRoot = resolve(import.meta.dirname, "../..");
const builtPage = (path: string) =>
  readFile(resolve(siteRoot, "_site", path), "utf8");
const visibleText = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

const expectedApplicants = [
  ["data-entry", "データ入力", "野々村 えま", 80000],
  ["translation", "翻訳", "長谷部 玲", 80000],
  ["general-affairs", "総務", "白川 航", 85000],
  ["sales-admin", "営業事務", "三輪 朔", 80000],
  ["ec", "ECサイト運営", "西尾 かな", 85000],
  ["accounting", "経理", "八木澤 果歩", 90000],
  ["payroll", "給与計算", "戸塚 直哉", 90000],
  ["support", "カスタマーサポート", "森川 ひかり", 90000],
  ["it-support", "ITサポート", "黒沢 慎", 90000],
  ["it-systems", "情シス", "矢代 陸", 95000],
] as const;

describe("AI employee service pages", () => {
  it("publishes a permanent service page with the approved customer-facing sections", async () => {
    const text = visibleText(await builtPage("ai-shain/index.html"));
    for (const phrase of [
      "AI社員｜海野制作株式会社",
      "データ入力、経理、給与計算など10の職種の業務を、月額でお引き受けするAI社員のサービスです。",
      "社長、応募が 来ています。",
      "月額8万円から（税抜）",
      "お引き受けする業務",
      "社員1人を雇用する費用の約5分の1",
      "24時間、土日祝も稼働",
      "料金",
      "ご利用の流れ",
      "よくある質問",
      "面接のご予約",
      "AI社員は架空の人物です。実際の処理は、AIと人間のハイブリッドで行います。",
      "前月の末日までにご連絡いただければ、翌月から解約できます。",
      "電話や商談など、会話が中心の業務はお引き受けしていません。",
      "新しいサービスのため、導入事例はまだありません。各職種の実技試験の結果を、履歴書に掲載しています。",
    ])
      expect(text).toContain(phrase);
    for (const forbidden of [
      "AI博覧会",
      "展示会",
      "ブース",
      "半額",
      "割引",
      "大阪の中小企業",
      "無料",
    ])
      expect(text).not.toContain(forbidden);
  });

  it("renders the ten approved roles, names, prices, and links", async () => {
    const html = await builtPage("ai-shain/index.html");
    const document = new DOMParser().parseFromString(html, "text/html");
    const cards = [
      ...document.querySelectorAll<HTMLAnchorElement>(".applicant-card"),
    ];
    expect(cards).toHaveLength(10);
    expect(applicants).toHaveLength(10);
    for (const [slug, role, name, fee] of expectedApplicants) {
      const person = applicants.find((candidate) => candidate.slug === slug);
      expect(person).toMatchObject({ slug, role, name, monthlyFeeYen: fee });
      const card = document.querySelector<HTMLAnchorElement>(
        `a[href="/ai-shain/${slug}/"]`,
      );
      expect(card).not.toBeNull();
      expect(card?.textContent).toContain(role);
      expect(card?.textContent).toContain(name);
      expect(card?.textContent).toContain(`${fee / 10000}万円`);
      expect(person).toHaveProperty("specialty");
      expect(person).toHaveProperty("summary");
      expect(person).toHaveProperty("duties");
      expect(person).toHaveProperty("strengths");
      expect(person).toHaveProperty("pr");
    }
  });

  it("shows monthly-only pricing and the three-step service flow", async () => {
    const html = await builtPage("ai-shain/index.html");
    const document = new DOMParser().parseFromString(html, "text/html");
    const pricing = document.querySelector("#pricing");
    expect(pricing).not.toBeNull();
    expect(
      [...pricing!.querySelectorAll("thead th")].map((cell) =>
        cell.textContent?.trim(),
      ),
    ).toEqual(["職種", "月額（税抜）"]);
    expect(pricing!.querySelectorAll("tbody tr")).toHaveLength(10);
    expect(pricing!.textContent).not.toMatch(/割引|半額|ブース|展示会/);
    const text = visibleText(html);
    for (const phrase of [
      "オンラインで30分。お任せいただく業務の内容を、当社の担当者が伺います。",
      "お任せいただく業務の範囲と、勤務開始日を決めます。",
      "決めた日から業務を始めます。",
    ])
      expect(text).toContain(phrase);
  });

  it("renders each resume in the approved Japanese resume and work-history format", async () => {
    const expectedHeadings = [
      "学歴・職歴",
      "職務経歴書",
      "職務要約",
      "担当業務",
      "活かせる経験・知識",
      "自己PR",
      "志望動機",
      "実技試験の結果",
      "貴社でご確認いただくこと",
      "趣味・特技",
      "本人希望記入欄",
    ];
    for (const [slug, role, name] of expectedApplicants) {
      const html = await builtPage(`ai-shain/${slug}/index.html`);
      const document = new DOMParser().parseFromString(html, "text/html");
      const text = visibleText(html);
      expect(text).toContain(name);
      expect(text).toContain(role);
      expect(text).toContain("満27歳");
      expect(text).toContain("2027年1月現在");
      expect(text).toContain(
        "AI社員は架空の人物です。実際の処理は、AIと人間のハイブリッドで行います。",
      );
      expect(
        [...document.querySelectorAll("h2")].map((heading) =>
          heading.textContent?.trim(),
        ),
      ).toEqual(expectedHeadings);
      expect(
        document.querySelectorAll(".resume-paper table").length,
      ).toBeGreaterThanOrEqual(3);
      expect(text).not.toMatch(
        /受けてみて|好きなこと|ちょっと苦手なこと|できる仕事/,
      );
      expect(text).not.toMatch(/AI博覧会|展示会|ブース|半額|割引/);
    }
  });

  it("keeps the approved exam results and discloses the human check boundary", async () => {
    for (const [slug] of expectedApplicants) {
      const person = applicants.find((candidate) => candidate.slug === slug)!;
      const text = visibleText(await builtPage(`ai-shain/${slug}/index.html`));
      expect(text).toContain(person.exam!.task);
      expect(text).toContain(person.exam!.result);
      expect(text).toContain(person.exam!.time);
      expect(text).toContain(person.humanCheck);
      expect(text).toContain(
        "当社が作成した試験です。会社、人物、商品は架空です。AIのみで解答し、別のAIが採点しました。",
      );
    }
  });

  it("links the top-page Services section to the AI employee service", async () => {
    const html = await builtPage("index.html");
    const document = new DOMParser().parseFromString(html, "text/html");
    const serviceLink = [
      ...document.querySelectorAll<HTMLAnchorElement>("#services a"),
    ].find((link) => link.textContent?.includes("AI社員のページを見る"));
    expect(serviceLink?.getAttribute("href")).toBe("/ai-shain/");
    expect(serviceLink?.closest("article")?.textContent).toContain(
      "月額8万円から",
    );
  });
});

describe("AI employee resume text corrections", () => {
  it("writes each graduation row with the school and faculty", async () => {
    for (const person of applicants) {
      const [enrolled, graduated] = person.history;
      expect(enrolled.text).toMatch(/ 入学$/);
      expect(graduated.text).toBe(enrolled.text.replace(/ 入学$/, " 卒業"));
      const text = visibleText(
        await builtPage(`ai-shain/${person.slug}/index.html`),
      );
      expect(text).toContain(graduated.text);
      expect(text).not.toContain("同 卒業");
    }
  });

  it("ends each employment history with an undated 現在に至る row", async () => {
    for (const person of applicants) {
      expect(person.history.at(-1)).toEqual({ date: "", text: "現在に至る" });
      const html = await builtPage(`ai-shain/${person.slug}/index.html`);
      const document = new DOMParser().parseFromString(html, "text/html");
      const rows = [...document.querySelectorAll(".history-table tbody tr")];
      const last = rows.at(-2);
      expect(last?.querySelector("th")?.textContent?.trim()).toBe("");
      expect(last?.querySelector("td")?.textContent?.trim()).toBe("現在に至る");
    }
  });

  it("lists only the 2022 job for 三輪 朔", () => {
    const person = applicants.find(
      (candidate) => candidate.slug === "sales-admin",
    )!;
    expect(person.history.slice(2)).toEqual([
      { date: "2022年4月", text: "建材商社（従業員140名）入社 営業部に配属" },
      { date: "", text: "現在に至る" },
    ]);
    expect(person.summary).toBe(
      "建材商社の営業部で営業事務を担当しています。受注一覧の作成から始め、3年目からは見積書の作成も受け持ち、現在は複数の営業担当の納期確認も担当しています。",
    );
    expect(person.motivation).toContain(
      "受注から見積書の作成、納期の回答まで、通して担当する仕事を希望しています。",
    );
  });

  it("states the accounting result without overstating it", () => {
    const person = applicants.find(
      (candidate) => candidate.slug === "accounting",
    )!;
    expect(person.pr).toContain(
      "調査内容は締め日の前に経理責任者へ報告しており、貴社の月次集計でも、差異の原因を確かめてから締める処理に努めます。",
    );
    expect(person.pr).not.toContain("差異を残さない");
  });
});
