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

  it("shows the ended application notice in place of the application guidance and form", () => {
    const document = parsePage();

    expect(document.title).toBe(
      "IT何でも相談サポート 1か月無料チケットのお申し込み | 海野制作株式会社",
    );
    expect(
      Array.from(
        document.querySelectorAll(
          "#ticket-closed .badge, #ticket-closed .deadline, #ticket-closed .lottery",
        ),
      ).map((element) => element.textContent?.replace(/\s+/g, " ").trim()),
    ).toEqual([
      "受付終了",
      "1か月無料チケットのお申し込みは、2026年12月16日（水）17:00に終了しました。",
      "ご相談の予約は引き続き受け付けています。",
    ]);
    expect(
      Array.from(document.querySelectorAll("#ticket-closed a")).map((anchor) =>
        anchor.getAttribute("href"),
      ),
    ).toEqual(["/expo2026/book/"]);
    expect(
      Array.from(document.querySelectorAll(".hero .event")).map((element) =>
        element.textContent?.replace(/\s+/g, " ").trim(),
      ),
    ).toEqual([
      "会期 2026年12月15日（火）・16日（水）／会場 新宿住友ビル 三角広場 1F メインエリア 海野制作株式会社ブース",
    ]);
  });

  it("no longer shows the application form, the deadline, or the lottery sentence", () => {
    const document = parsePage();

    expect(document.querySelector("form")).toBeNull();
    expect(document.querySelector("#expo-form")).toBeNull();
    expect(document.querySelector(".apply")).toBeNull();
    expect(
      document.querySelector(".hero .badge:not(.badge-closed)"),
    ).toBeNull();
    expect(
      document.querySelector(".hero .deadline:not(#ticket-closed .deadline)"),
    ).toBeNull();
    expect(document.body.textContent).not.toContain("抽選を行います");
    expect(document.body.textContent).not.toContain("お申し込みは会期終了");
    expect(document.querySelector('script[src="expo-page.js"]')).toBeNull();
  });
});
