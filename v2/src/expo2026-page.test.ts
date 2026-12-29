import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const pagePath = resolve(__dirname, "../../_site/expo2026/index.html");

const parsePage = (): Document =>
  new DOMParser().parseFromString(readFileSync(pagePath, "utf8"), "text/html");

describe("expo 2026 page", () => {
  it("shows the regular monthly price of 150,000 yen in the heading", () => {
    const document = parsePage();

    expect(document.querySelector("h1")?.textContent?.trim()).toBe(
      "IT何でも相談サポートの隔週プラン（通常は月額15万円）の1か月無料チケット",
    );
  });

  it("shows the three-month contract sentence directly under the heading", () => {
    const document = parsePage();

    const heading = document.querySelector("section.hero h1");
    expect(heading?.nextElementSibling?.tagName).toBe("P");
    expect(heading?.nextElementSibling?.textContent?.trim()).toBe(
      "IT何でも相談サポートの隔週プランを、3か月のご契約で、初月は無料、2か月目と3か月目は月額5万円でご利用いただけます。初期費用は通常税抜20万円のところ、ブースにお越しいただいた方は0円です。",
    );
    expect(document.body.textContent).not.toContain("初期費用は20万円です。");
  });

  it("keeps the current page title and visible copy", () => {
    const document = parsePage();

    expect(document.title).toBe(
      "IT何でも相談サポート 1か月無料チケットのお申し込み | 海野制作株式会社",
    );
    expect(
      Array.from(
        document.querySelectorAll(
          ".hero .eyebrow, .hero .badge, .hero .deadline, .hero .lottery, .hero .event",
        ),
      ).map((element) => element.textContent?.replace(/\s+/g, " ").trim()),
    ).toEqual([
      "AIエージェント博 2026 ご来場の方限定",
      "限定10社",
      "お申し込みは会期終了（2026年12月16日（水）17:00）まで。",
      "お申し込みが10社を超えた場合は、抽選を行います。",
      "会期 2026年12月15日（火）・16日（水）／会場 新宿住友ビル 三角広場 1F メインエリア 海野制作株式会社ブース",
    ]);
    expect(document.querySelector("h2")?.textContent?.trim()).toBe(
      "お申し込み",
    );
    expect(
      Array.from(
        document.querySelectorAll(".apply label, .apply button, .privacy a"),
      ).map((element) => element.textContent?.trim()),
    ).toEqual([
      "会社名 *",
      "お名前 *",
      "部署・役職",
      "メールアドレス *",
      "電話番号",
      "ご相談したいこと",
      "申し込む",
      "プライバシーポリシー",
    ]);
  });
});
