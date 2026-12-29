import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../_site/lp-preview");
const pages = [
  [
    "system-development",
    "業務システムの開発を、要件の整理からリリースまで、担当エンジニアが直接担当します。",
  ],
  ["generative-ai", "生成AIを、試作で終わらせず、業務で毎日使えるシステムに。"],
  ["system-renewal", "膨らみすぎたシステムを、業務を止めずに作り直す。"],
] as const;
const labels = [
  "志方のソフトウェア開発とエンジニアリングマネージャーの経験",
  "AI営業支援SaaSで、AIエージェントの導入の前後に1日に反映できた機能追加・修正の件数（2025年8〜11月の平均約3件 → 2026年1〜3月の平均約13件）",
  "45種類のデータを扱う米国向けSaaSを設計からリリースまで",
  "帳票PDFの作成時間（1件20秒以上 → 2〜3秒）",
];

describe("landing page structure", () => {
  it.each(pages)("%s exposes the revised fixed structure", (slug, headline) => {
    const document = new DOMParser().parseFromString(
      readFileSync(resolve(root, `${slug}/index.html`), "utf8"),
      "text/html",
    );
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content,
    ).toBe("noindex,nofollow");
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(document.querySelector("h1")?.textContent?.trim()).toBe(headline);
    const stats = Array.from(
      document.querySelectorAll("#number-band .stat-number"),
    );
    expect(stats).toHaveLength(4);
    expect(stats.map((stat) => stat.textContent?.trim())).toEqual([
      "19年",
      "約4倍",
      "2名・4か月",
      "約1/10",
    ]);
    expect(
      stats.map((stat) =>
        stat.parentElement?.querySelector(".stat-label")?.textContent?.trim(),
      ),
    ).toEqual(labels);
    const form = document.querySelector<HTMLFormElement>("#inquiry-form");
    expect(form?.getAttribute("method")).toBe("post");
    expect(form?.getAttribute("data-page-slug")).toBe(slug);
    expect(
      form?.querySelector("#company[name=company][required]"),
    ).not.toBeNull();
    expect(form?.querySelector("#name[name=name][required]")).not.toBeNull();
    expect(
      form?.querySelector("#email[name=email][type=email][required]"),
    ).not.toBeNull();
    expect(
      form?.querySelector("#message[name=message]:not([required])"),
    ).not.toBeNull();
    expect(
      Array.from(
        form?.querySelectorAll<HTMLInputElement>(
          'input[type="radio"][name="kind"]',
        ) ?? [],
      ).map((radio) => [radio.value, radio.checked]),
    ).toEqual([
      ["consultation", true],
      ["download", false],
    ]);
    expect(
      form?.querySelectorAll('button[type="submit"], input[type="submit"]'),
    ).toHaveLength(1);
    expect(
      document.querySelector('script[src^="/lp-preview/assets/lp-form.js"]'),
    ).not.toBeNull();
    for (const link of document.querySelectorAll<HTMLAnchorElement>("main a"))
      expect(link.getAttribute("href")).toMatch(
        /^(#[A-Za-z][\w-]*|https:\/\/calendar\.app\.google\/kyuVrUq3Kqu7JhfMA)$/,
      );
    expect(document.querySelector("main nav")).toBeNull();
    expect(
      document.querySelector("main [id*=nav], main [class*=nav]"),
    ).toBeNull();
  });

  it.each(pages)(
    "%s targets the inquiry form from every call to action",
    (slug) => {
      const document = new DOMParser().parseFromString(
        readFileSync(resolve(root, `${slug}/index.html`), "utf8"),
        "text/html",
      );
      const heroPrimaryLink = Array.from(
        document.querySelectorAll(".hero a"),
      ).find(
        (link) =>
          link.textContent?.trim() === "無料で相談する（1時間・オンライン）",
      );
      expect(heroPrimaryLink?.getAttribute("href")).toBe("#company");
      const stickyLinks = Array.from(
        document.querySelectorAll<HTMLAnchorElement>("main a"),
      ).filter((link) => link.textContent?.trim() === "無料で相談する");
      expect(stickyLinks.length).toBeGreaterThan(0);
      stickyLinks.forEach((link) =>
        expect(link.getAttribute("href")).toBe("#inquiry"),
      );
      expect(document.querySelector("#inquiry")).not.toBeNull();

      const downloadLink = Array.from(
        document.querySelectorAll<HTMLAnchorElement>("main a"),
      ).find(
        (link) => link.textContent?.trim() === "実測データの資料をダウンロード",
      );
      expect(downloadLink?.getAttribute("href")).toBe("#inquiry");
      expect(downloadLink?.getAttribute("data-select-kind")).toBe("download");
      expect(document.body.querySelector("[hidden]")).toBeNull();
    },
  );
});
