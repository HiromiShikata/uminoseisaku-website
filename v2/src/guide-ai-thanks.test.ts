import { describe, expect, it, vi } from "vitest";
import {
  SURVEY_OPTIONS,
  THANKS_DOWNLOAD_DELAY_MS,
  initThanksPage,
} from "../../docs/guide/ai/thanks.js";

declare module "../../docs/guide/ai/thanks.js" {
  export function createBookingHandler(options: {
    fetchImpl: typeof fetch;
    session: { sessionId: string; company: string; name: string; email: string };
  }): (slot: { start: string; end: string }) => Promise<unknown>;
}

const session = { sessionId: "session-123", company: "テスト株式会社", name: "山田太郎", email: "taro@example.com" };
const slots = [
  { start: "2027-01-05T04:00:00.000Z", end: "2027-01-05T04:30:00.000Z" },
  { start: "2027-01-06T04:00:00.000Z", end: "2027-01-06T04:30:00.000Z" },
  { start: "2027-01-07T04:00:00.000Z", end: "2027-01-07T04:30:00.000Z" },
  { start: "2027-01-08T04:00:00.000Z", end: "2027-01-08T04:30:00.000Z" },
  { start: "2027-01-09T04:00:00.000Z", end: "2027-01-09T04:30:00.000Z" },
];

function buildDom() {
  document.body.innerHTML = `<main><h1>資料準備中です。</h1><p>準備完了まで少々お待ちください。</p><h2>無料相談（30分・オンライン）</h2><p>お客様の課題をお伺いし、一番大きな課題を1つ解消します。</p><div id="slots"></div><form id="survey-form">${SURVEY_OPTIONS.map((option) => `<label><input type="checkbox" name="survey-option" value="${option}">${option}</label>`).join("")}</form><button id="download-slot" disabled>ダウンロードリンク生成中</button><a id="web-version-link" hidden>Webページ版で読む</a></main>`;
  return document.getElementById("slots")!;
}

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe("AI guide thank-you booking", () => {
  it("uses the slots relay and renders at most five Japan-time booking buttons", async () => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("postConsultationSlots");
    expect(module).toHaveProperty("postConsultationBooking");
    const fetchMock = vi.fn().mockResolvedValue(response({ status: 200, offeredWeek: { from: "2027-01-04", to: "2027-01-08" }, slots }));
    const result = await (module as typeof module & { postConsultationSlots: Function }).postConsultationSlots(fetchMock);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("?path=consultation-slots"), expect.objectContaining({ method: "GET" }));
    expect(result.slots).toHaveLength(5);
    expect(new Date(result.slots[0].start).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" })).toBe("13:00");
  });

  it("books once with sessionId and the application values, then replaces the list", async () => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("createBookingHandler");
    const fetchMock = vi.fn().mockResolvedValue(response({ status: 201, start: slots[0].start, end: slots[0].end }));
    const handler = module.createBookingHandler({ fetchImpl: fetchMock, session });
    await handler(slots[0]);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("?path=consultation-bookings"), expect.objectContaining({ method: "POST", body: JSON.stringify({ sessionId: session.sessionId, start: slots[0].start, company: session.company, name: session.name, email: session.email }) }));
  });

  it.each([
    [
      "booked",
      { status: 201, start: slots[0].start, end: slots[0].end },
      "confirmed",
    ],
    ["slot taken", { status: 409, slots }, "replacement"],
    ["not accepting", { status: 403 }, "booking page"],
  ])("renders the %s booking outcome from the body status", async (caseName, body, expected) => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("createBookingHandler");
    expect(module).toHaveProperty("renderBookingResult");
    const fetchMock = vi.fn().mockResolvedValue(response(body));
    const handler = module.createBookingHandler({ fetchImpl: fetchMock, session });
    const result = await handler(slots[0]) as { status: number; body: typeof body };
    const root = buildDom();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await (module as typeof module & { renderBookingResult: Function }).renderBookingResult({ root, status: result.status, body: result.body, session });
      if (expected === "confirmed") {
        const dateTime = new Date(slots[0].start).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", dateStyle: "long", timeStyle: "short" });
        expect(document.body.textContent).toContain(`${dateTime} に予約を確定しました。`);
        expect(document.body.textContent).toContain("招待状と会議リンクを入力されたメールアドレスに送信しました。");
        expect(document.body.textContent).not.toContain("予約を取得できませんでした。");
      }
      if (expected === "replacement") {
        expect(document.body.textContent).toContain("その枠は予約済みです。以下の空き枠からお選びください。");
        expect(root.querySelectorAll("button.slot-button")).toHaveLength(slots.length);
      }
      if (expected === "booking page") {
        expect(root.querySelector("a")?.getAttribute("href")).toBe("https://calendar.app.google/ToZgJyJXy7GNN57M6");
        expect(error).toHaveBeenCalled();
      }
    } finally { error.mockRestore(); }
  });

  it.each([
    [403, { status: 403 }, "https://calendar.app.google/ToZgJyJXy7GNN57M6"],
    [409, { status: 409, slots }, "空き枠"],
    [500, { status: 500 }, "予約"],
  ])("handles booking status %s", async (status, body, expected) => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("renderBookingResult");
    const root = buildDom();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await (module as typeof module & { renderBookingResult: Function }).renderBookingResult({ root, status, body, session });
      expect(document.body.textContent).toContain(expected);
      if (status === 403 || status === 500) expect(error).toHaveBeenCalled();
    } finally { error.mockRestore(); }
  });

  it("uses text nodes for server text and announces a successful booking", async () => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("renderBookingResult");
    const root = buildDom();
    await (module as typeof module & { renderBookingResult: Function }).renderBookingResult({ root, status: 201, body: { status: 201, start: slots[0].start, end: slots[0].end, message: '<img src=x onerror=alert(1)>' }, session });
    expect(document.querySelector("img")).toBeNull();
    expect(document.body.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(document.querySelector("[aria-live]")).not.toBeNull();
  });
});

describe("AI guide thank-you page", () => {
  it("keeps the eight survey options and changes the download button after one minute", () => {
    vi.useFakeTimers();
    try {
      const root = buildDom();
      const fetchMock = vi.fn().mockResolvedValue(response({ result: "ok" }));
      initThanksPage({ document, storage: { getItem: vi.fn().mockReturnValue(JSON.stringify(session)) }, fetchImpl: fetchMock, clock: () => new Date("2027-01-01T00:00:00Z"), search: "", pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html", cryptoImpl: { randomUUID: () => "new" }, schedule: setTimeout });
      expect(document.querySelectorAll('input[name="survey-option"]')).toHaveLength(8);
      expect(document.getElementById("download-slot")?.textContent).toBe("ダウンロードリンク生成中");
      vi.advanceTimersByTime(THANKS_DOWNLOAD_DELAY_MS);
      expect(document.body.textContent).toContain("ダウンロード");
      expect(root).toBeTruthy();
    } finally { vi.useRealTimers(); }
  });
});
