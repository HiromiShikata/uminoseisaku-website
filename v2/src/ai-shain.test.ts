import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import applicants from "./data/ai-shain-applicants.json";
import type { AiShainApplicant } from "./types/ai-shain";

const people = applicants as AiShainApplicant[];
const root = resolve(import.meta.dirname, "../");
const forbidden = ["大阪", "中小企業", "派遣", "無料"];

describe("AI社員ページ", () => {
  it("10人分の履歴書ルートを静的生成する", async () => {
    const source = await readFile(
      resolve(root, "src/pages/ai-shain/[slug]/index.astro"),
      "utf8",
    );
    expect(people).toHaveLength(10);
    expect(source).toContain("getStaticPaths");
    expect(source).toContain("params: { slug: person.slug }");
    for (const person of people) {
      expect(
        await readFile(
          resolve(root, `../_site/ai-shain/${person.slug}/index.html`),
          "utf8",
        ),
      ).toContain(person.name);
    }
    expect(
      await readFile(resolve(root, "../_site/ai-shain/index.html"), "utf8"),
    ).toContain("社長、応募が");
    expect(
      await readFile(resolve(root, "../_site/ai-shain/index.html"), "utf8"),
    ).toContain("席も交通費もいりません。");
  });

  it("全員の履歴書に更新欄を出し、指定順で表示する", async () => {
    const oldCatches = [
      "同じ調子で、最後の1枚まで。",
      "読む人の顔を思い浮かべて訳します。",
      "足す前に、減らせるものを探します。",
      "見積書は、出す前にもう一度読みます。",
      "棚の乱れは、その日のうちに直します。",
      "1円のずれも、理由が分かるまで。",
      "締切の前の日には、終えていたい。",
      "まず、お困りごとを一言にまとめます。",
      "「たぶん大丈夫」を、確かめに行きます。",
      "動いた後の片付けまでが、仕事です。",
    ];
    const headings = [
      "経歴",
      "志望動機",
      "自己PR",
      "実技試験",
      "できる仕事",
      "確認をお願いしたいこと",
      "好きなこと",
      "ちょっと苦手なこと",
      "希望月給",
      "勤務時間",
      "本人希望欄",
    ];
    for (const [index, person] of people.entries()) {
      const built = await readFile(
        resolve(root, `../_site/ai-shain/${person.slug}/index.html`),
        "utf8",
      );
      for (const value of [
        person.motivation,
        person.examComment,
        person.weak,
        person.wish,
      ])
        expect(built).toContain(value);
      expect(built).toContain("経歴と人柄は、人物の設定です");
      expect(built).not.toContain(oldCatches[index]);
      expect(built).not.toContain("<h2>苦手なこと</h2>");
      expect(built).not.toContain("席も交通費もいりません。");
      const headingOrder = [...built.matchAll(/<h2>(.*?)<\/h2>/g)].map(
        ([, heading]) => heading,
      );
      expect(headingOrder).toEqual(headings);
      expect(built.indexOf("受けてみて")).toBeLessThan(
        built.indexOf(`${person.slug}-exam.webp`),
      );
    }
  });

  it("一覧、履歴書、料金表で月額が一致し、半額がちょうど半分", async () => {
    const listing = await readFile(
      resolve(root, "src/pages/ai-shain/index.astro"),
      "utf8",
    );
    const resume = await readFile(
      resolve(root, "src/pages/ai-shain/[slug]/index.astro"),
      "utf8",
    );
    expect(listing).toContain("(person.monthlyFeeYen / 10000).toFixed(1)");
    expect(listing).toContain("person.monthlyFeeYen.toLocaleString");
    expect(resume).toContain(
      "const monthlyFee = person.monthlyFeeYen.toLocaleString",
    );
    const builtListing = await readFile(
      resolve(root, "../_site/ai-shain/index.html"),
      "utf8",
    );
    const listingVisibleText = builtListing.replace(/<[^>]*>/g, "");
    expect(listingVisibleText).toContain(
      "AI博覧会 Osaka 2027の当社ブースにご来場の方のみ、最初の3か月は半額。",
    );
    expect(listingVisibleText).toContain(
      "ブースにご来場の方の最初の3か月（税抜）",
    );
    expect(listingVisibleText).not.toContain("会場でのご予約");
    expect(listingVisibleText).not.toContain("会場でご予約の");
    expect(listingVisibleText).not.toContain("先着10社");
    expect(listingVisibleText).not.toContain(
      "半額の対象は、AI博覧会 Osaka 2027（2027年1月20日、21日）",
    );
    expect(listingVisibleText).not.toContain(
      "半額は最初の3か月です。4か月目からは月額の料金です。",
    );
    for (const person of people) {
      expect(person.monthlyFeeYen % 2).toBe(0);
      expect((person.monthlyFeeYen / 2) * 2).toBe(person.monthlyFeeYen);
      expect(builtListing).toContain(
        `${(person.monthlyFeeYen / 2).toLocaleString("ja-JP")}円`,
      );
      expect(builtListing).toContain(
        `${person.monthlyFeeYen.toLocaleString("ja-JP")}円`,
      );
      const builtResume = await readFile(
        resolve(root, `../_site/ai-shain/${person.slug}/index.html`),
        "utf8",
      );
      expect(builtResume).toContain(
        `${person.monthlyFeeYen.toLocaleString("ja-JP")}円`,
      );
      const resumeVisibleText = builtResume.replace(/<[^>]*>/g, "");
      expect(resumeVisibleText).toContain(
        `AI博覧会 Osaka 2027の当社ブースにご来場の方のみ、最初の3ヶ月は${(person.monthlyFeeYen / 2).toLocaleString("ja-JP")}円（税抜）`,
      );
      for (const oldPhrase of [
        "展示会の会場でのご予約なら",
        "先着10社",
        "1社1人",
        "条件は",
        "料金の表",
        "半額の対象は",
        "4か月目からは",
      ]) {
        expect(resumeVisibleText).not.toContain(oldPhrase);
      }
      expect(builtResume).not.toContain('href="/ai-shain/#pricing"');
    }
  });

  it("費用の棒の長さは中央値の比率", async () => {
    const listing = await readFile(
      resolve(root, "src/pages/ai-shain/index.astro"),
      "utf8",
    );
    const human = (402011 + 462838) / 2;
    const ai = (80000 + 95000) / 2;
    const ratio = (ai / human) * 100;
    expect(listing).toContain("const humanMidpoint = (402011 + 462838) / 2");
    expect(listing).toContain("const aiMidpoint = (80000 + 95000) / 2");
    expect(listing).toContain("width:${aiBarPercent}%");
    expect(ratio).toBeCloseTo(20.2, 1);
  });

  it("画面文に禁止語を含まず、実技試験の有無と内容が反映される", async () => {
    const listing = await readFile(
      resolve(root, "src/pages/ai-shain/index.astro"),
      "utf8",
    );
    const resume = await readFile(
      resolve(root, "src/pages/ai-shain/[slug]/index.astro"),
      "utf8",
    );
    const visible = `${listing}\n${resume}\n${JSON.stringify(people)}\n${await readFile(resolve(root, "../_site/ai-shain/index.html"), "utf8")}`;
    for (const word of forbidden) expect(visible).not.toContain(word);
    for (const person of people) {
      const built = await readFile(
        resolve(root, `../_site/ai-shain/${person.slug}/index.html`),
        "utf8",
      );
      const note =
        "違った7件は、これから払う請求書を支払い済みとしたものです。";
      if (person.name === "八木澤 果歩") {
        expect(built).toContain(note);
        expect(built).toContain("金額とインボイスの登録番号は40件とも一致");
      } else expect(built).not.toContain(note);
      expect(built).toContain(person.hobby);
      expect(built).toContain(person.catch);
      if (person.exam) {
        expect(built).toContain(person.exam.task);
        expect(built).toContain(person.exam.result);
        expect(built).toContain(person.exam.time);
        expect(built).toContain(`${person.slug}-exam.webp`);
      } else expect(built).not.toContain('class="resume-block exam-block"');
    }
    expect(resume).toContain("{person.exam &&");
  });

  it("実技試験の答案画像の代替テキストに依頼と結果を含める", async () => {
    const resume = await readFile(
      resolve(root, "src/pages/ai-shain/[slug]/index.astro"),
      "utf8",
    );
    expect(resume).toContain(
      "alt={`実技試験の答案。${person.exam.task}。${person.exam.result}`}",
    );
    for (const person of people) {
      expect(person.exam).not.toBeNull();
      const built = await readFile(
        resolve(root, `../_site/ai-shain/${person.slug}/index.html`),
        "utf8",
      );
      expect(built).toContain(
        `alt="実技試験の答案。${person.exam!.task}。${person.exam!.result}"`,
      );
    }
  });

  it("社員の勤務時間は平日9時から17時の40時間", async () => {
    const html = await readFile(
      resolve(root, "../_site/ai-shain/index.html"),
      "utf8",
    );
    const grid = html
      .split('class="hour-cells human-hours"')[1]
      .split("</div>")[0];
    const cells = [...grid.matchAll(/<i class="([^"]+)"/g)].map((match) =>
      match[1].includes("working"),
    );
    expect(cells).toHaveLength(168);
    expect(
      cells
        .map((active, index) => (active ? index : -1))
        .filter((index) => index >= 0),
    ).toEqual(
      Array.from(
        { length: 40 },
        (_, index) => Math.floor(index / 8) * 24 + 9 + (index % 8),
      ),
    );
  });

  it("料金表の下に事例紹介の条件文を出さず、残る料金の条件文を出す", async () => {
    const builtListing = await readFile(
      resolve(root, "../_site/ai-shain/index.html"),
      "utf8",
    );
    const visibleText = builtListing.replace(/<[^>]*>/g, "");
    expect(visibleText).not.toContain("事例としてのご紹介が条件です。");
    expect(visibleText).not.toContain(
      "事例として、会社名、任せた役割、使う前と後の変化、ご感想を紹介します。",
    );
    expect(visibleText).not.toContain(
      "半額は最初の3か月です。4か月目からは月額の料金です。",
    );
    expect(visibleText).toContain(
      "終了は、前の月の末日までのご連絡で翌月から。",
    );
    expect(visibleText).toContain(
      "新しく始めるサービスです。お客様の事例は、これからです。",
    );
  });

  it("幅400pxのレイアウトに横はみ出し防止の制約がある", async () => {
    const css = await readFile(
      resolve(root, "src/styles/ai-shain.css"),
      "utf8",
    );
    expect(css).toContain("@media (max-width: 760px)");
    expect(css).toContain("width: calc(100% - 32px)");
    expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
    expect(css).toContain("overflow-x: auto");
  });
});
