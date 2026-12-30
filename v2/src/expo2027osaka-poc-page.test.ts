import { resolve } from "node:path";
import reactServerRenderer from "@astrojs/react/server.js";
import { getViteConfig } from "astro/config";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { createServer } from "vite";
import { beforeAll, describe, expect, it } from "vitest";

const projectRoot = resolve(__dirname, "..");
const pagePath = resolve(__dirname, "pages/expo2027osaka/poc/index.astro");
const pageUrl = "https://uminoseisaku.com/expo2027osaka/poc/";
const bookingEmbed =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ2JY_BeFSP1wVpEW6XIMDxLiMhxh9U8lmga-PgYr6h4-kKUBkZXh_hx_E3vPPBTKhN0MHtFXRGb?gv=true";

async function renderPocPage(): Promise<Document> {
  const baseConfig = await getViteConfig({})({
    command: "serve",
    mode: "test",
  } as never);
  const server = await createServer({
    ...baseConfig,
    root: projectRoot,
    configFile: false,
    appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const pageModule = await server.ssrLoadModule(pagePath);
    const container = await AstroContainer.create({
      astroConfig: {} as never,
    });
    container.addServerRenderer({ renderer: reactServerRenderer as never });
    const html = await container.renderToString(pageModule.default as never);
    return new DOMParser().parseFromString(html, "text/html");
  } finally {
    await server.close();
  }
}

function normalizedText(element: Element | null): string {
  return (element?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function visibleText(page: Document): string {
  return normalizedText(page.body);
}

describe("expo2027osaka poc page rendered output", () => {
  let page: Document;

  beforeAll(async () => {
    page = await renderPocPage();
  });

  it("shows the booth name in the eyebrow", () => {
    expect(normalizedText(page.querySelector(".eyebrow"))).toContain(
      "AIラボチーム☆",
    );
  });

  it("shows both event dates and the venue in the schedule", () => {
    const schedule = normalizedText(page.querySelector(".event"));
    const cases = [
      { name: "day 1 schedule", text: "2027年1月20日（水）10:00〜18:00" },
      { name: "day 2 schedule", text: "2027年1月21日（木）10:00〜17:00" },
      { name: "venue", text: "マイドームおおさか" },
    ];
    for (const { name, text } of cases) {
      expect(schedule, name).toContain(text);
    }
  });

  it("shows the team lead line above the heading and the PoC offer as the h1", () => {
    expect(normalizedText(page.querySelector(".lead"))).toBe(
      "LINE・楽天・リクルート出身のPMがいるチームが",
    );
    expect(normalizedText(page.querySelector("h1"))).toBe(
      "AIエージェントのPoCを 請負で、300万円（税抜）から",
    );
  });

  it("shows the visitor perk and the eligibility text in the open offer block", () => {
    const offer = normalizedText(page.querySelector("#ticket-open"));
    const cases = [
      {
        name: "visitor perk",
        text: "PoC終了後1か月、IT何でも相談サポート（2週間に1回・1時間、通常 月額5万円・税抜）を無料でお付けします",
      },
      {
        name: "eligibility",
        text: "2027年1月21日（木）17:00までにお問い合わせいただき、300万円（税抜）以上のPoCをご契約の企業さまが対象です",
      },
    ];
    for (const { name, text } of cases) {
      expect(offer, name).toContain(text);
    }
  });

  it("shows the closed notice text in the closed offer block", () => {
    expect(normalizedText(page.querySelector("#ticket-closed"))).toContain(
      "特典の受付は2027年1月21日（木）17:00に終了しました。",
    );
  });

  it("renders the open offer block visible and the closed offer block hidden", () => {
    const open = page.querySelector("#ticket-open");
    const closed = page.querySelector("#ticket-closed");
    expect(open, "open block").not.toBeNull();
    expect(open?.hasAttribute("hidden"), "open block hidden").toBe(false);
    expect(closed, "closed block").not.toBeNull();
    expect(closed?.hasAttribute("hidden"), "closed block hidden").toBe(true);
  });

  it("shows the three steps in order", () => {
    const text = visibleText(page);
    const steps = [
      "無料相談を予約",
      "オンライン・1時間・無料",
      "範囲と金額をお見積もり",
      "検証する範囲と固定の金額を先に決めます",
      "試作と検証、本番への計画",
    ];
    let previousIndex = -1;
    for (const step of steps) {
      const index = text.indexOf(step);
      expect(index, step).toBeGreaterThan(previousIndex);
      previousIndex = index;
    }
  });

  it("does not render retired offers or old event names", () => {
    const text = visibleText(page);
    const forbidden = [
      "限定10社",
      "抽選",
      "隔週プラン",
      "1か月無料チケット",
      "AIエージェント博",
      "新宿",
    ];
    for (const value of forbidden) {
      expect(text, value).not.toContain(value);
    }
  });

  it("renders no element with flower or cream styling", () => {
    const flowerOrCream = /flower|sakura|cream|F5EDE0/i;
    const styled = [...page.querySelectorAll("*")]
      .map((element) =>
        [
          element.getAttribute("class") ?? "",
          element.id,
          element.getAttribute("style") ?? "",
        ].join(" "),
      )
      .filter((attributes) => flowerOrCream.test(attributes));
    expect(styled).toEqual([]);
    expect(visibleText(page)).not.toContain("花");
  });

  it("renders the booking heading and a titled calendar iframe", () => {
    expect(normalizedText(page.querySelector("#booking-title"))).toBe(
      "ご相談の予約",
    );
    const iframe = [...page.querySelectorAll("iframe")].find(
      (element) => element.getAttribute("src") === bookingEmbed,
    );
    expect(iframe, "iframe embedding the appointment schedule").toBeDefined();
    expect((iframe?.getAttribute("title") ?? "").trim()).not.toBe("");
  });

  it("links the poc stylesheet", () => {
    const hrefs = [...page.querySelectorAll('link[rel="stylesheet"]')].map(
      (link) => new URL(link.getAttribute("href") ?? "", pageUrl).pathname,
    );
    expect(hrefs).toContain("/expo2027osaka/poc.css");
  });

  it("places an in-page booking link inside the hero above the booking section", () => {
    const anchor = [...page.querySelectorAll("a")].find(
      (element) => normalizedText(element) === "無料相談を予約する",
    );
    expect(anchor, "booking link text").toBeDefined();
    expect(anchor?.getAttribute("href")).toBe("#booking");
    const booking = page.getElementById("booking");
    expect(booking, "booking section").not.toBeNull();
    const followsAnchor =
      anchor !== undefined &&
      booking !== null &&
      (anchor.compareDocumentPosition(booking) & 4) !== 0;
    expect(followsAnchor, "booking section follows the link").toBe(true);
    expect(anchor?.closest(".hero"), "hero ancestor").not.toBeNull();
  });

  it("references the poc visit script", () => {
    const sources = [...page.querySelectorAll("script[src]")].map(
      (script) => new URL(script.getAttribute("src") ?? "", pageUrl).pathname,
    );
    expect(sources.some((src) => src.endsWith("/poc-page.js"))).toBe(true);
  });
});
