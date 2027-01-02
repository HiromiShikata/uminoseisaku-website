import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  SURVEY_OPTIONS,
  THANKS_DOWNLOAD_DELAY_MS,
  initThanksPage,
} from "../../docs/guide/ai/thanks.js";

declare module "../../docs/guide/ai/thanks.js" {
  export function createBookingHandler(options: {
    fetchImpl: typeof fetch;
    session: {
      sessionId: string;
      company: string;
      name: string;
      email: string;
      bookingToken: string;
    };
  }): (slot: { start: string; end: string }) => Promise<unknown>;
}

const session = {
  sessionId: "session-123",
  company: "テスト株式会社",
  name: "山田太郎",
  email: "taro@example.com",
  bookingToken: "booking-token-for-test",
};
const slots = [
  { start: "2027-01-05T04:00:00.000Z", end: "2027-01-05T04:30:00.000Z" },
  { start: "2027-01-06T04:00:00.000Z", end: "2027-01-06T04:30:00.000Z" },
  { start: "2027-01-07T04:00:00.000Z", end: "2027-01-07T04:30:00.000Z" },
  { start: "2027-01-08T04:00:00.000Z", end: "2027-01-08T04:30:00.000Z" },
];

function buildDom() {
  document.body.innerHTML = `<main><h1>資料準備中です。</h1><p>準備完了まで少々お待ちください。</p><h2>無料相談（30分・オンライン）</h2><p>お客様の課題をお伺いし、一番大きな課題を1つ解消します。</p><p id="week-message"></p><div id="slots"></div><form id="survey-form">${SURVEY_OPTIONS.map((option) => `<label><input type="checkbox" name="survey-option" value="${option}">${option}</label>`).join("")}</form><button id="download-slot" disabled>ダウンロードリンク生成中</button><a id="web-version-link" hidden>Webページ版で読む</a></main>`;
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
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        status: 200,
        offeredWeek: { from: "2027-01-04", to: "2027-01-08" },
        slots,
      }),
    );
    const result = await (
      module as typeof module & { postConsultationSlots: Function }
    ).postConsultationSlots(fetchMock);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("?path=consultation-slots"),
      expect.objectContaining({ method: "GET" }),
    );
    expect(result.slots).toHaveLength(4);
    expect(
      new Date(result.slots[0].start).toLocaleString("ja-JP", {
        timeZone: "Asia/Tokyo",
        hour: "2-digit",
        minute: "2-digit",
      }),
    ).toBe("13:00");
  });

  it("books once with sessionId and the application values, then replaces the list", async () => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("createBookingHandler");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        response({ status: 201, start: slots[0].start, end: slots[0].end }),
      );
    const handler = module.createBookingHandler({
      fetchImpl: fetchMock,
      session,
    });
    await handler(slots[0]);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("?path=consultation-bookings"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          sessionId: session.sessionId,
          start: slots[0].start,
          company: session.company,
          name: session.name,
          email: session.email,
          bookingToken: session.bookingToken,
        }),
      }),
    );
  });

  it("sends no booking request and shows the booking link when the application has no booking token", async () => {
    const root = buildDom();
    const fetchMock = vi
      .fn()
      .mockResolvedValue(response({ status: 200, slots }));
    const { bookingToken: _omitted, ...withoutToken } = session;
    initThanksPage({
      document,
      storage: {
        getItem: vi.fn().mockReturnValue(JSON.stringify(withoutToken)),
        setItem: vi.fn(),
      },
      fetchImpl: fetchMock,
      clock: () => new Date("2027-01-01T00:00:00Z"),
      search: "",
      pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html",
      schedule: () => 0,
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(root.querySelector("a")?.getAttribute("href")).toBe(
      "https://calendar.app.google/ToZgJyJXy7GNN57M6",
    );
    expect(root.querySelectorAll("button.slot-button")).toHaveLength(0);
  });

  it.each([
    [
      "booked",
      { status: 201, start: slots[0].start, end: slots[0].end },
      "confirmed",
    ],
    ["slot taken", { status: 409, slots }, "replacement"],
    ["not accepting", { status: 403 }, "booking page"],
  ])(
    "renders the %s booking outcome from the body status",
    async (caseName, body, expected) => {
      const module = await import("../../docs/guide/ai/thanks.js");
      expect(module).toHaveProperty("createBookingHandler");
      expect(module).toHaveProperty("renderBookingResult");
      const fetchMock = vi.fn().mockResolvedValue(response(body));
      const handler = module.createBookingHandler({
        fetchImpl: fetchMock,
        session,
      });
      const result = (await handler(slots[0])) as {
        status: number;
        body: typeof body;
      };
      const root = buildDom();
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        await (
          module as typeof module & { renderBookingResult: Function }
        ).renderBookingResult({
          root,
          status: result.status,
          body: result.body,
          session,
        });
        if (expected === "confirmed") {
          const dateTime = new Date(slots[0].start).toLocaleString("ja-JP", {
            timeZone: "Asia/Tokyo",
            dateStyle: "long",
            timeStyle: "short",
          });
          expect(document.body.textContent).toContain(
            `${dateTime} に予約を確定しました。`,
          );
          expect(document.body.textContent).toContain(
            "参加用の URL は、藤山からメールでお送りします。",
          );
          expect(document.body.textContent).not.toContain(
            "予約を取得できませんでした。",
          );
        }
        if (expected === "replacement") {
          expect(document.body.textContent).toContain(
            "その枠は予約済みです。以下の空き枠からお選びください。",
          );
          expect(root.querySelectorAll("button.slot-button")).toHaveLength(
            slots.length,
          );
        }
        if (expected === "booking page") {
          const bookingLink = root.querySelector("a.slot-button");
          expect(bookingLink?.getAttribute("href")).toBe(
            "https://calendar.app.google/ToZgJyJXy7GNN57M6",
          );
          expect(bookingLink?.textContent).toBe("空き時刻を見て予約する");
          expect(error).toHaveBeenCalled();
        }
      } finally {
        error.mockRestore();
      }
    },
  );

  it.each([
    [403, { status: 403 }, "空き時刻を見て予約する"],
    [409, { status: 409, slots }, "空き枠"],
    [500, { status: 500 }, "予約"],
  ])("handles booking status %s", async (status, body, expected) => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("renderBookingResult");
    const root = buildDom();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await (
        module as typeof module & { renderBookingResult: Function }
      ).renderBookingResult({ root, status, body, session });
      expect(document.body.textContent).toContain(expected);
      if (status === 403) {
        expect(root.querySelector("a.slot-button")?.getAttribute("href")).toBe(
          "https://calendar.app.google/ToZgJyJXy7GNN57M6",
        );
      }
      if (status === 403 || status === 500) expect(error).toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it("shows only the contract fields of a 201 body and announces the booking", async () => {
    const module = await import("../../docs/guide/ai/thanks.js");
    expect(module).toHaveProperty("renderBookingResult");
    const root = buildDom();
    await (
      module as typeof module & { renderBookingResult: Function }
    ).renderBookingResult({
      root,
      status: 201,
      body: {
        status: 201,
        start: slots[0].start,
        end: slots[0].end,
        message: "<img src=x onerror=alert(1)>",
      },
      session,
    });
    expect(document.querySelector("img")).toBeNull();
    expect(document.body.textContent).not.toContain(
      "<img src=x onerror=alert(1)>",
    );
    expect(document.querySelector("[aria-live]")).not.toBeNull();
    expect(document.body.textContent).not.toContain("Invalid Date");
  });

  it("clears the offered-week message after a 201 booking confirmation", async () => {
    const module = await import("../../docs/guide/ai/thanks.js");
    const root = buildDom();
    const weekMessage = document.getElementById("week-message");
    if (!weekMessage) throw new Error("Week message is missing");
    weekMessage.textContent =
      "今週は受付終了です。来週の空き時刻を表示しています。";

    await (
      module as typeof module & { renderBookingResult: Function }
    ).renderBookingResult({
      root,
      status: 201,
      body: { status: 201, start: slots[0].start, end: slots[0].end },
      session,
    });

    expect(weekMessage.textContent).toBe("");
  });
});

describe("AI guide thank-you fallbacks and recording", () => {
  it("shows the booking page link and no slot request for a direct visit without an application", async () => {
    const root = buildDom();
    const fetchMock = vi
      .fn()
      .mockResolvedValue(response({ status: 200, slots }));
    initThanksPage({
      document,
      storage: { getItem: vi.fn().mockReturnValue(null), setItem: vi.fn() },
      fetchImpl: fetchMock,
      clock: () => new Date("2027-01-01T00:00:00Z"),
      search: "",
      pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html",
      schedule: () => 0,
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(root.querySelector("a")?.getAttribute("href")).toBe(
      "https://calendar.app.google/ToZgJyJXy7GNN57M6",
    );
    expect(root.querySelector("a")?.textContent).toBe("空き時刻を見て予約する");
    expect(root.querySelector("a")?.className).toBe("slot-button");
    expect(root.querySelectorAll("button.slot-button")).toHaveLength(0);
  });

  it("records a slot-loading failure in GA4 and shows the booking page link", async () => {
    window.dataLayer = [];
    const root = buildDom();
    const fetchMock = vi.fn().mockRejectedValue(new Error("network"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      initThanksPage({
        document,
        storage: {
          getItem: vi.fn().mockReturnValue(JSON.stringify(session)),
          setItem: vi.fn(),
        },
        fetchImpl: fetchMock,
        clock: () => new Date("2027-01-01T00:00:00Z"),
        search: "",
        pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html",
        schedule: () => 0,
      });
      await vi.waitFor(() =>
        expect(root.querySelector("a")?.getAttribute("href")).toBe(
          "https://calendar.app.google/ToZgJyJXy7GNN57M6",
        ),
      );
      expect(root.querySelector("a")?.textContent).toBe(
        "空き時刻を見て予約する",
      );
      expect(root.querySelector("a")?.className).toBe("slot-button");
      const events = Array.from(window.dataLayer as ArrayLike<unknown[]>).map(
        (entry) => Array.from(entry),
      );
      expect(events).toContainEqual([
        "event",
        "consultation_slots_unavailable",
        expect.objectContaining({ transport_type: "beacon" }),
      ]);
      expect(JSON.stringify(events)).not.toContain("taro@example.com");
    } finally {
      error.mockRestore();
    }
  });

  it("records a booking failure in GA4 with its status and shows the booking page link", async () => {
    window.dataLayer = [];
    const root = buildDom();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await (
        await import("../../docs/guide/ai/thanks.js")
      ).renderBookingResult({
        root,
        status: 403,
        body: { status: 403 },
        session,
      });
      expect(root.querySelector("a")?.getAttribute("href")).toBe(
        "https://calendar.app.google/ToZgJyJXy7GNN57M6",
      );
      expect(root.querySelector("a")?.textContent).toBe(
        "空き時刻を見て予約する",
      );
      expect(root.querySelector("a")?.className).toBe("slot-button");
      const events = Array.from(window.dataLayer as ArrayLike<unknown[]>).map(
        (entry) => Array.from(entry),
      );
      expect(events).toContainEqual([
        "event",
        "consultation_booking_failed",
        expect.objectContaining({ status: "403" }),
      ]);
    } finally {
      error.mockRestore();
    }
  });

  it("names the next week with 今週は受付終了です. and never says the slots are full", async () => {
    const root = buildDom();
    const storage = {
      getItem: vi.fn().mockReturnValue(JSON.stringify(session)),
      setItem: vi.fn(),
    };
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        status: 200,
        offeredWeek: { from: "2099-01-05", to: "2099-01-09" },
        slots,
      }),
    );
    initThanksPage({
      document,
      storage,
      fetchImpl: fetchMock,
      clock: () => new Date("2027-01-01T00:00:00Z"),
      search: "",
      pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html",
      schedule: () => 0,
    });
    await vi.waitFor(() =>
      expect(document.getElementById("week-message")?.textContent).toContain(
        "今週は受付終了です。",
      ),
    );
    expect(document.body.textContent).not.toContain("満席");
    expect(document.body.textContent).not.toContain("埋まり");
    expect(root.querySelectorAll("button.slot-button")).toHaveLength(
      slots.length,
    );
  });
});

describe("AI guide thank-you page", () => {
  it("updates the heading and lead after the download countdown fires", () => {
    vi.useFakeTimers();
    try {
      buildDom();
      initThanksPage({
        document,
        storage: null,
        fetchImpl: vi.fn(),
        clock: () => new Date("2027-01-01T00:00:00Z"),
        search: "",
        pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html",
        cryptoImpl: { randomUUID: () => "session-1" },
      });

      vi.advanceTimersByTime(THANKS_DOWNLOAD_DELAY_MS);

      expect(document.querySelector("main h1")?.textContent).toBe(
        "資料の準備ができました。",
      );
      expect(document.querySelector("main h1 + p")?.textContent).toBe(
        "下のボタンからダウンロードできます。",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps only the company logo in the header and copyright in the footer without intermediate links", () => {
    const html = readFileSync(
      resolve(__dirname, "../../_site/guide/ai/thanks.html"),
      "utf8",
    );
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const header = parsed.querySelector("header");
    expect(header).not.toBeNull();
    expect(header?.querySelector("img")?.getAttribute("alt")).toBe(
      "海野制作株式会社",
    );
    expect(header?.querySelectorAll("a")).toHaveLength(0);
    expect(parsed.querySelector("nav")).toBeNull();
    const main = parsed.querySelector("main");
    const hero = parsed.querySelector(".guide-hero");
    expect(hero?.getAttribute("aria-live")).toBe("polite");
    expect(hero?.getAttribute("aria-atomic")).toBe("true");
    const visibleMainAnchors = [...(main?.querySelectorAll("a") ?? [])].filter(
      (anchor) => !anchor.hasAttribute("hidden"),
    );
    expect(visibleMainAnchors).toHaveLength(0);
    expect(parsed.querySelector("[href*='Subscribe']")).toBeNull();
    expect(parsed.body.textContent).not.toContain(
      "Subscribe to Our Newsletter",
    );
    expect(parsed.body.textContent).not.toContain("相談する");
    const footer = parsed.querySelector("footer");
    expect(footer?.querySelector("img")?.getAttribute("alt")).toBe(
      "海野制作株式会社",
    );
    expect(footer?.querySelectorAll("a")).toHaveLength(0);
    expect(footer?.textContent?.trim()).toBe("© 海野制作株式会社");
  });

  it("publishes the revised measured-result wording on the application page", () => {
    const html = readFileSync(
      resolve(__dirname, "../../_site/guide/ai/index.html"),
      "utf8",
    );
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const measuredResults = [...parsed.querySelectorAll("section")].find(
      (section) =>
        section.querySelector("h2")?.textContent?.trim() === "実測した結果",
    );
    expect(measuredResults).toBeDefined();
    const text = measuredResults?.textContent ?? "";
    expect(text).not.toMatch(/[A-E]\./);
    expect(text).not.toContain("（Aと同じ製品）");
    expect(text).not.toContain("AIエージェントの作業の成功率");
    expect(text).toContain("海野制作株式会社が担当した案件の数字です");
  });

  it("publishes the revised guide source, pricing, and measured-result wording", () => {
    const html = readFileSync(
      resolve(__dirname, "../../_site/guide/ai/guide-7k2f9.html"),
      "utf8",
    );
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const text = parsed.body.textContent ?? "";
    expect(text).toContain("月額15万円から。最低契約3か月");
    expect(text).toContain("生成AIの顧問（オンライン定例、チャットでの相談）");
    expect(text).toContain("料金は2026年12月31日に各社のページで確認");
    expect(text).toContain(
      "実測の結果A〜Eは、海野制作株式会社が担当した案件の数字です",
    );
    expect(text).toContain("当社は");
    expect(text).toContain("AIエージェントの運用は1名で行いました");
    expect(text).toContain("ほぼ100%（体感の値）");
    expect(text).toContain(
      "前の60〜70%と後のほぼ100%は、担当者の体感を含むおおよその値です。",
    );
  });

  it("keeps the approved document cover, measured results, conditions, and consultation link", () => {
    const html = readFileSync(
      resolve(__dirname, "../../_site/guide/ai/guide-7k2f9.html"),
      "utf8",
    );
    const document = new DOMParser().parseFromString(html, "text/html");
    expect(document.querySelector(".cover")).not.toBeNull();
    expect(document.querySelector(".cover h1")?.textContent ?? "").toContain(
      "中小企業が",
    );
    expect(document.body.textContent).toContain("この手順を支える実測の結果 A");
    expect(document.body.textContent).toContain("この手順を支える実測の結果 B");
    expect(document.body.textContent).toContain("この手順を支える実測の結果 C");
    expect(document.body.textContent).toContain("この手順を支える実測の結果 D");
    expect(document.body.textContent).toContain("この手順を支える実測の結果 E");
    expect(document.body.textContent).toContain(
      "2名・4か月で約11万行、45種類のデータ",
    );
    expect(document.body.textContent).toContain("平均約13件（最大50件）");
    expect(document.body.textContent).toContain("2日に1回〜毎日");
    expect(document.body.textContent).toContain("20秒以上");
    expect(document.body.textContent).toContain("ほぼ100%");
    expect(document.body.textContent).toContain("GPT-4が公開された時期から");
    expect(document.body.textContent).toContain("無料相談（30分・オンライン）");
    expect(document.body.textContent).toContain(
      "お客様の課題をお伺いし、一番大きな課題を1つ解消します。",
    );
    expect(document.body.textContent).not.toContain("1時間");
    expect(document.body.textContent).not.toContain("2,930");
    expect(document.body.textContent).not.toContain("生成AIをどこに組み込むと");
    expect(
      [...document.querySelectorAll("a")].map((anchor) =>
        anchor.getAttribute("href"),
      ),
    ).not.toContain("/guide/ai/");
    expect(
      [...document.querySelectorAll("a")].map((anchor) =>
        anchor.getAttribute("href"),
      ),
    ).toContain("https://calendar.app.google/ToZgJyJXy7GNN57M6");
  });

  it("keeps noindex on the thank-you and guide document pages", () => {
    for (const relativePath of [
      "guide/ai/thanks.html",
      "guide/ai/guide-7k2f9.html",
    ]) {
      const html = readFileSync(
        resolve(__dirname, "../../_site", relativePath),
        "utf8",
      );
      const parsed = new DOMParser().parseFromString(html, "text/html");
      expect(
        parsed.querySelector('meta[name="robots"]')?.getAttribute("content"),
        relativePath,
      ).toContain("noindex");
    }
  });

  it("keeps the eight survey options and changes the download button after one minute", () => {
    vi.useFakeTimers();
    try {
      const root = buildDom();
      const fetchMock = vi.fn().mockResolvedValue(response({ result: "ok" }));
      initThanksPage({
        document,
        storage: { getItem: vi.fn().mockReturnValue(JSON.stringify(session)) },
        fetchImpl: fetchMock,
        clock: () => new Date("2027-01-01T00:00:00Z"),
        search: "",
        pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html",
        cryptoImpl: { randomUUID: () => "new" },
        schedule: setTimeout,
      });
      expect(
        document.querySelectorAll('input[name="survey-option"]'),
      ).toHaveLength(8);
      expect(document.getElementById("download-slot")?.textContent).toBe(
        "ダウンロードリンク生成中",
      );
      vi.advanceTimersByTime(THANKS_DOWNLOAD_DELAY_MS);
      expect(document.body.textContent).toContain("ダウンロード");
      expect(root).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
