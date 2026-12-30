import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const pagePath = resolve(__dirname, "pages/expo2027osaka/poc/index.astro");
const stylesheetPath = resolve(__dirname, "../public/expo2027osaka/poc.css");
const bookingEmbed =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ2JY_BeFSP1wVpEW6XIMDxLiMhxh9U8lmga-PgYr6h4-kKUBkZXh_hx_E3vPPBTKhN0MHtFXRGb?gv=true";

function readPageSource(): string {
  return readFileSync(pagePath, "utf8");
}

describe("expo2027osaka poc page source", () => {
  it("exists and shows the booth name", () => {
    expect(existsSync(pagePath)).toBe(true);
    expect(readPageSource()).toContain("AIラボチーム☆");
  });

  it("shows the event schedule and venue", () => {
    const source = readPageSource();
    const cases = [
      { name: "day 1 schedule", text: "2027年1月20日（水）10:00〜18:00" },
      { name: "day 2 schedule", text: "2027年1月21日（木）10:00〜17:00" },
      { name: "venue", text: "マイドームおおさか" },
    ];
    for (const { name, text } of cases) {
      expect(source, name).toContain(text);
    }
  });

  it("shows the card copy, the visitor perk and the eligibility text verbatim", () => {
    const source = readPageSource();
    const cases = [
      {
        name: "card line 1",
        text: "LINE・楽天・リクルート出身のPMがいるチームが",
      },
      { name: "card line 2", text: "AIエージェントのPoCを" },
      { name: "card line 3", text: "請負で、300万円（税抜）から" },
      {
        name: "visitor perk",
        text: "PoC終了後1か月、IT何でも相談サポート（2週間に1回・1時間、通常 月額5万円・税抜）を無料で",
      },
      {
        name: "eligibility",
        text: "2027年1月21日（木）17:00までにお問い合わせいただき、300万円（税抜）以上のPoCをご契約の企業さまが対象です",
      },
      {
        name: "closed notice text",
        text: "特典の受付は2027年1月21日（木）17:00に終了しました。",
      },
    ];
    for (const { name, text } of cases) {
      expect(source, name).toContain(text);
    }
  });

  it("shows the three steps in order", () => {
    const source = readPageSource();
    const steps = [
      "無料相談を予約（オンライン・1時間・無料）",
      "範囲と金額をお見積もり（検証する範囲と固定の金額を先に決めます）",
      "試作と検証、本番への計画",
    ];
    let previousIndex = -1;
    for (const step of steps) {
      const index = source.indexOf(step);
      expect(index, step).toBeGreaterThan(previousIndex);
      previousIndex = index;
    }
  });

  it("does not contain retired offers, old event names, cream colour or flower elements", () => {
    const source = readPageSource();
    const forbidden = [
      "限定10社",
      "抽選",
      "隔週プラン",
      "1か月無料チケット",
      "AIエージェント博",
      "expo2026",
      "新宿",
      "クリーム",
      "#F5EDE0",
    ];
    for (const text of forbidden) {
      expect(source, text).not.toContain(text);
    }
    expect(source).not.toMatch(/flower|sakura|花/i);
  });

  it("has a booking area with heading and an embedded titled calendar iframe", () => {
    const source = readPageSource();
    expect(source).toMatch(/<h[1-6][^>]*>\s*ご相談の予約\s*<\/h[1-6]>/);
    const iframeTags = source.match(/<iframe[^>]*>/g) ?? [];
    const embedTag = iframeTags.find((tag) =>
      tag.includes(`src="${bookingEmbed}"`),
    );
    expect(embedTag, "iframe embedding the appointment schedule").toBeDefined();
    expect(embedTag).toMatch(/\stitle="[^"]+"/);
  });

  it("links the poc stylesheet", () => {
    expect(readPageSource()).toMatch(
      /href=["']\/expo2027osaka\/poc\.css["']/,
    );
  });
});

describe("expo2027osaka poc stylesheet", () => {
  it("uses the navy colour and no cream colour", () => {
    const css = readFileSync(stylesheetPath, "utf8");
    expect(css.toUpperCase()).toContain("#1B3B48");
    const absent = ["#F5EDE0", "cream"];
    for (const value of absent) {
      expect(css.toLowerCase(), value).not.toContain(value.toLowerCase());
    }
  });
});
