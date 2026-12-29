import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const docsDirectory = resolve(__dirname, "../../_site");
const html = readFileSync(resolve(docsDirectory, "index.html"), "utf8");
const page = new DOMParser().parseFromString(html, "text/html");

const normalize = (text: string | null | undefined): string =>
  (text ?? "").replace(/\s+/g, " ").trim();

const services = page.querySelector<HTMLElement>("section#services");

const valuesOf = (dd: Element): string[] => {
  const listItems = Array.from(dd.querySelectorAll("li"));
  return listItems.length > 0
    ? listItems.map((item) => normalize(item.textContent))
    : [normalize(dd.textContent)];
};

const rowsOf = (heading: string): Array<[string, string[]]> => {
  const column = Array.from(
    services?.querySelectorAll(".services-column") ?? [],
  ).find(
    (candidate) =>
      normalize(candidate.querySelector("h3")?.textContent) === heading,
  );
  const rows: Array<[string, string[]]> = [];
  column?.querySelectorAll("dl > dt").forEach((dt) => {
    const dd = dt.nextElementSibling;
    if (dd !== null) {
      rows.push([normalize(dt.textContent), valuesOf(dd)]);
    }
  });
  return rows;
};

describe("docs/index.html services section", () => {
  it("places the services section between the cases and the technical updates", () => {
    expect(services).not.toBeNull();
    expect(services?.previousElementSibling?.id).toBe("cases");
    expect(services?.nextElementSibling?.id).toBe("information");
  });

  it("lists each column heading with its rows, values and order as approved", () => {
    const expected: Array<{
      heading: string;
      rows: Array<[string, string[]]>;
    }> = [
      {
        heading: "受託請負開発",
        rows: [
          [
            "対象",
            [
              "業務システムの新規開発",
              "既存システムの作り直しと移行",
              "生成 AI を組み込んだシステムの開発",
            ],
          ],
          [
            "契約",
            ["作るもの、受け入れの条件、納期を文書にした、固定金額の請負"],
          ],
          ["金額", ["300万円から"]],
          ["受けない契約", ["作業時間や月数で費用が増える契約（準委任、SES）"]],
          [
            "詳細",
            [
              "業務システムの開発",
              "生成 AI を組み込んだシステムの開発",
              "既存システムの作り直しと移行",
            ],
          ],
        ],
      },
      {
        heading: "セキュリティ改善",
        rows: [
          [
            "対象",
            ["Web アプリ、API、生成 AI の仕組みと、それらが動くクラウドの設定"],
          ],
          [
            "内容",
            [
              "外部からの検査",
              "ソースコードとインフラ設定の点検",
              "見つかった脆弱性の修正",
              "指摘がなくなるまでの再検査",
              "脆弱性ができにくい開発と運用の体制づくり",
            ],
          ],
          [
            "範囲",
            ["ソフトウェア1つとドメイン1つ（1 FQDN、2 権限、200 画面まで）"],
          ],
          [
            "期間",
            [
              "3か月これより短い契約も長い契約も受けません。期間の終了後の再契約は、当面受けません。",
            ],
          ],
          ["金額", ["月80万円（3か月で240万円）"]],
          ["初期費用", ["20万円"]],
          [
            "保証",
            [
              "検査した範囲で、人為的な誤りを除く原因によるセキュリティ事故が6か月以内に起きた場合、全額返金",
            ],
          ],
          [
            "対象外",
            [
              "スマートフォンアプリ単体の診断",
              "社内の端末とネットワーク",
              "訪問や常駐が必要な作業",
            ],
          ],
        ],
      },
      {
        heading: "顧問契約",
        rows: [
          ["分野", ["AI の導入", "セキュリティ"]],
          ["隔週", ["2週間に1回、1時間のミーティング", "月15万円"]],
          ["毎週", ["毎週1時間のミーティング", "月20万円"]],
          [
            "隔週と毎週の内容",
            [
              "相談ごとの内容の共有",
              "体制に合わせた方法の提案",
              "運用の定着までの伴走",
              "助言のみで、作業は含まない",
            ],
          ],
          [
            "成果コミット（AI の導入）",
            [
              "週2時間の作業量で、チームが運用に乗るところまで3か月で完成",
              "月80万円",
              "終了時に、理由を問わず全額返金の請求が可能",
            ],
          ],
          [
            "契約期間",
            [
              "3か月これより短い契約も長い契約も受けません。期間の終了後の再契約は、当面受けません。",
            ],
          ],
          ["初期費用", ["20万円"]],
          ["相談", ["お問い合わせ"]],
        ],
      },
    ];

    const actual = expected.map((column) => ({
      heading: column.heading,
      rows: rowsOf(column.heading),
    }));
    expect(actual).toEqual(expected);
  });

  it("links the three 詳細 entries to their landing pages, which exist", () => {
    const links = Array.from(
      services?.querySelectorAll(".services-column a") ?? [],
    ).map((anchor) => ({
      text: normalize(anchor.textContent),
      href: anchor.getAttribute("href"),
    }));
    const landingPages = [
      { text: "業務システムの開発", href: "lp-preview/system-development/" },
      {
        text: "生成 AI を組み込んだシステムの開発",
        href: "lp-preview/generative-ai/",
      },
      {
        text: "既存システムの作り直しと移行",
        href: "lp-preview/system-renewal/",
      },
    ];
    landingPages.forEach((page) => {
      expect(links).toContainEqual(page);
      expect(existsSync(resolve(docsDirectory, page.href, "index.html"))).toBe(
        true,
      );
    });
    expect(links).toContainEqual({ text: "お問い合わせ", href: "#contact" });
  });

  it("lists the four notes under the columns", () => {
    const notes = Array.from(
      services?.querySelectorAll(".services-notes li") ?? [],
    ).map((item) => normalize(item.textContent));
    expect(notes).toEqual([
      "金額はすべて税抜",
      "顧問契約とセキュリティ改善は、翌月分の先払い",
      "顧問契約とセキュリティ改善は、月末までの成果にご満足いただけなかった場合、翌月5営業日までのご連絡で全額返金",
      "第三者の評価や認証の取得の支援は含まない",
    ]);
  });

  it("adds a Services link to the top menu and to the footer", () => {
    const menuLink = page.querySelector("header nav a[href='/#services']");
    const footerLink = page.querySelector("footer a[href='/#services']");
    expect(normalize(menuLink?.textContent)).toBe("サービス");
    expect(normalize(footerLink?.textContent)).toBe("サービス");
  });

  it("styles the services section from the bundled site styles", () => {
    expect(page.querySelector("link[href='css/services.css']")).toBeNull();
    expect(page.querySelector("link[href='css/top.css']")).toBeNull();
    const bundledStyles = Array.from(
      page.querySelectorAll("link[rel='stylesheet'][href^='/astro-assets/']"),
    ).map((link) =>
      readFileSync(
        resolve(docsDirectory, `.${link.getAttribute("href") ?? ""}`),
        "utf8",
      ),
    );
    const inlineStyles = Array.from(page.querySelectorAll("style")).map(
      (style) => style.textContent ?? "",
    );
    expect([...bundledStyles, ...inlineStyles].join("")).toContain(
      ".services-container",
    );
  });
});
