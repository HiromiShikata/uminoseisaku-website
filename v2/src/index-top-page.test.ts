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

  it("shows six recent technical updates and an archive summary without a count", () => {
    expect(
      document.querySelectorAll("#information .updates article"),
    ).toHaveLength(6);
    expect(document.querySelector("#information summary")?.textContent).toBe(
      "すべて見る",
    );
    expect(document.querySelector("#information .count")?.textContent).toBe(
      "技術情報更新のお知らせ",
    );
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
