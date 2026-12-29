import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const docsDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs",
);

const approvedArticleEight = `## 第8条（Cookie およびアクセス解析）

当社は、利用状況の把握と改善のため、次のアクセス解析ツールを利用しています。

1. Google アナリティクス（Google LLC）: Cookie を用いて、閲覧したページ、リンクやボタンのクリック、ページを読み進めた位置、ページの表示速度などの閲覧の履歴等の情報を収集します。
1. Microsoft Clarity（Microsoft Corporation）: Cookie 等を用いて、ページ上のクリックやスクロールの位置と画面の操作の記録を収集します。入力欄に入力された内容は収集しません。
1. Google Search Console（Google LLC）: 当社のウェブサイトが Google の検索結果に表示された回数、クリックされた回数、検索に使われた語句を集計した情報を、Google から受け取ります。

収集された情報は各提供元が管理し、米国その他の外国のサーバーに保管される可能性があります。

Cookie の利用を拒否する場合は、ブラウザの設定を変更してください。Google アナリティクスによる情報の収集を無効にする場合は、Google が提供するオプトアウト アドオン（https://tools.google.com/dlpage/gaoptout）をご利用ください。`;
const approvedCookiesEnding =
  "We use the following analytics tools to understand and improve how our Site is used: Google Analytics (Google LLC), which uses cookies to collect the pages viewed, clicks on links and buttons, how far a page is read, and page loading performance; Microsoft Clarity (Microsoft Corporation), which uses cookies and similar technologies to collect click and scroll positions and recordings of on-page interactions, excluding text typed into input fields; and Google Search Console (Google LLC), from which we receive aggregated data on how often our Site appears and is clicked in Google Search and the search terms used. This information is managed by each provider and may be stored on servers in the United States or other countries. To opt out of Google Analytics, use the Google Analytics Opt-out Browser Add-on (https://tools.google.com/dlpage/gaoptout).";

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

const serveMarkdown = async (page: Page, file: string) => {
  const body = readFileSync(resolve(docsDirectory, "md", file), "utf8");
  await page.route(`https://uminoseisaku.com/md/${file}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/plain; charset=utf-8",
      headers: { "Access-Control-Allow-Origin": "*" },
      body,
    }),
  );
};

const renderedPolicyText = async (page: Page, path: string, file: string) => {
  await serveMarkdown(page, file);
  await page.goto(path);
  await expect(page.locator("#md h2").first()).toBeVisible();
  return normalize((await page.locator("#md").textContent()) ?? "");
};

const approvedLines = (text: string) =>
  text
    .split("\n")
    .map((line) => normalize(line.replace(/^(#+\s+|\d+\.\s+)/, "")))
    .filter((line) => line.length > 0);

test.describe("privacy pages show the approved text", () => {
  test("renders the approved 第8条 text on the Japanese page", async ({
    page,
  }) => {
    const rendered = await renderedPolicyText(
      page,
      "/privacypolicy.html",
      "privacypolicy.md",
    );
    for (const line of approvedLines(approvedArticleEight)) {
      expect(rendered).toContain(line);
    }
  });

  test("renders the approved Japanese policy dates", async ({ page }) => {
    const rendered = await renderedPolicyText(
      page,
      "/privacypolicy.html",
      "privacypolicy.md",
    );
    expect(rendered).toContain("改定日: 2026年12月29日");
    expect(rendered).toContain("施行日: 2026年12月29日");
  });

  test("renders the approved English policy dates", async ({ page }) => {
    const rendered = await renderedPolicyText(
      page,
      "/privacypolicy-en.html",
      "privacypolicy-en.md",
    );
    expect(rendered).toContain("Last updated: Dec. 29, 2026");
    expect(rendered).toContain(
      "This Privacy Policy is effective as of Dec. 29, 2026",
    );
  });

  test("renders the approved Cookies wording on the English page", async ({
    page,
  }) => {
    const rendered = await renderedPolicyText(
      page,
      "/privacypolicy-en.html",
      "privacypolicy-en.md",
    );
    expect(rendered).toContain(normalize(approvedCookiesEnding));
  });

  test("renders no PostHog text on either privacy page", async ({ page }) => {
    const japanese = await renderedPolicyText(
      page,
      "/privacypolicy.html",
      "privacypolicy.md",
    );
    const english = await renderedPolicyText(
      page,
      "/privacypolicy-en.html",
      "privacypolicy-en.md",
    );
    expect(japanese).not.toContain("PostHog");
    expect(english).not.toContain("PostHog");
  });
});
