import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ENTRY_IDS } from "../../docs/guide/ai/lead-form.js";
import {
  SURVEY_OPTIONS,
  THANKS_DOWNLOAD_DELAY_MS,
  buildSurveyFields,
  createSurveyChangeHandler,
  initThanksPage,
  readLeadSession,
  startDownloadCountdown,
} from "../../docs/guide/ai/thanks.js";

const pageUrl = "https://uminoseisaku.com/guide/ai/thanks.html";
const sessionId = "session-123";
const relayUrl =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
const acceptedResponse = () =>
  new Response(JSON.stringify({ result: "ok" }), { status: 200 });
const session = {
  sessionId,
  company: "株式会社テスト",
  name: "山田 太郎",
  title: "担当者",
  email: "taro@example.com",
  utm: {
    utm_source: "meta",
    utm_medium: "paid",
    utm_campaign: "ai",
    utm_content: "video1",
  },
};

function fieldsFromCall(fetchMock: ReturnType<typeof vi.fn>, index = 0) {
  return Object.fromEntries(
    Object.entries(
      JSON.parse(String(fetchMock.mock.calls[index][1].body)).fields,
    ),
  );
}

function buildThanksDom() {
  document.body.innerHTML = `
    <form id="survey-form">
      ${SURVEY_OPTIONS.map(
        (option) =>
          `<label><input type="checkbox" name="survey-option" value="${option}">${option}</label>`,
      ).join("")}
    </form>
    <button type="button" id="download-slot" disabled>ダウンロードの準備中…</button>
    <a id="web-version-link" href="guide-7k2f9.html" hidden>Webページ版で読む</a>
  `;
  return {
    form: document.getElementById("survey-form") as HTMLFormElement,
    slot: document.getElementById("download-slot") as HTMLButtonElement,
    webLink: document.getElementById("web-version-link") as HTMLAnchorElement,
  };
}

describe("thanks constants and countdown", () => {
  it("exports the contract delay and survey labels in order", () => {
    expect(THANKS_DOWNLOAD_DELAY_MS).toBe(60000);
    expect(SURVEY_OPTIONS).toEqual([
      "どの業務から生成AIを使えばよいか分からない",
      "ChatGPTなどを試したが、業務に定着しない",
      "情報漏えいなど、安全面のルールが決められない",
      "費用の目安が分からない",
      "今使っているシステムや表計算とつなげたい",
      "社内に進められる人がいない",
      "相談できる開発会社が見つからない",
      "その他",
    ]);
  });

  it("keeps the disabled slot until one minute, then creates the download link", () => {
    vi.useFakeTimers();
    try {
      const { slot, webLink } = buildThanksDom();
      startDownloadCountdown({ slot, webLink });
      expect(slot.disabled).toBe(true);
      expect(slot.textContent).toBe("ダウンロードの準備中…");
      expect(webLink.hidden).toBe(true);
      vi.advanceTimersByTime(59999);
      expect(document.getElementById("download-slot")).toBe(slot);
      expect(webLink.hidden).toBe(true);
      vi.advanceTimersByTime(1);
      const link = document.getElementById("download-slot");
      expect(link?.tagName).toBe("A");
      expect(link?.className).toBe("guide-button");
      expect(link?.textContent).toBe("ダウンロード");
      expect((link as HTMLAnchorElement).href).toMatch(/guide-7k2f9\.pdf$/);
      expect((link as HTMLAnchorElement).download).toBe("");
      expect(webLink.hidden).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("survey fields and change handler", () => {
  it("posts one complete checked survey event", async () => {
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    const clock = () => new Date("2026-11-29T12:00:00.000Z");
    const handler = createSurveyChangeHandler({
      fetchImpl: fetchMock,
      clock,
      sessionId,
      session: null,
      pageUrl,
      search: "",
    });
    await handler({
      option: "費用の目安が分からない",
      checked: true,
      selectedOptions: ["費用の目安が分からない"],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(relayUrl);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).formId).toBe(
      "1FAIpQLSeuZ0kH7Cw_NE2MslbEee9Qb59DUYhbOQQEQYGF3BU1BOUNdQ",
    );
    expect(fieldsFromCall(fetchMock)).toEqual({
      [ENTRY_IDS.record_type]: "survey_click",
      [ENTRY_IDS.session_id]: sessionId,
      [ENTRY_IDS.survey_option]: "費用の目安が分からない",
      [ENTRY_IDS.survey_checked]: "checked",
      [ENTRY_IDS.survey_selected_all]: "費用の目安が分からない",
      [ENTRY_IDS.clicked_at]: "2026-11-29T12:00:00.000Z",
      [ENTRY_IDS.page_url]: pageUrl,
    });
  });

  it("posts unchecked changes and resolves while logging a rejected request", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("network down"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const handler = createSurveyChangeHandler({
        fetchImpl: fetchMock,
        clock: () => new Date("2026-11-29T12:00:00.000Z"),
        sessionId,
        session: null,
        pageUrl,
        search: "",
      });
      await expect(
        handler({ option: "その他", checked: false, selectedOptions: [] }),
      ).resolves.toBeUndefined();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fieldsFromCall(fetchMock)[ENTRY_IDS.survey_checked]).toBe(
        "unchecked",
      );
      expect(error).toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it.each([
    [
      "rejected by Google Forms",
      new Response(
        JSON.stringify({
          result: "ng",
          reason: "rejected-by-google-forms",
          upstreamStatus: 200,
        }),
        { status: 200 },
      ),
    ],
    ["relay HTTP error", new Response("", { status: 503 })],
    ["invalid JSON", new Response("invalid", { status: 200 })],
    ["network failure", new TypeError("network down")],
  ])("shows retry and mail fallback for %s", async (_name, failure) => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() =>
        failure instanceof Error
          ? Promise.reject(failure)
          : Promise.resolve(failure),
      )
      .mockResolvedValueOnce(acceptedResponse());
    buildThanksDom();
    const handler = createSurveyChangeHandler({
      fetchImpl: fetchMock,
      clock: () => new Date("2026-11-29T12:00:00.000Z"),
      sessionId,
      session,
      pageUrl,
      search: "",
    });
    await handler({
      option: "その他",
      checked: true,
      selectedOptions: ["その他"],
    });
    const failureElement = document.querySelector<HTMLElement>(
      '[data-survey-failure][role="alert"]',
    );
    expect(failureElement?.textContent).toContain("再送");
    expect(failureElement?.querySelector('a[href^="mailto:"]')).not.toBeNull();
    (failureElement?.querySelector("button") as HTMLButtonElement).click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await vi.waitFor(() =>
      expect(
        document.querySelector('[data-survey-failure][role="alert"]'),
      ).toBeNull(),
    );
  });

  it.each([
    {
      session: { ...session },
      search: "?utm_source=ignored",
      expected: {
        [ENTRY_IDS.company]: session.company,
        [ENTRY_IDS.name]: session.name,
        [ENTRY_IDS.title]: session.title,
        [ENTRY_IDS.email]: session.email,
        [ENTRY_IDS.utm_source]: "meta",
        [ENTRY_IDS.utm_medium]: "paid",
      },
    },
    {
      session: null,
      search: "?utm_source=google&utm_campaign=search",
      expected: {
        [ENTRY_IDS.utm_source]: "google",
        [ENTRY_IDS.utm_campaign]: "search",
      },
    },
  ])(
    "builds fields with or without a lead session",
    ({ session: currentSession, search, expected }) => {
      const fields = buildSurveyFields({
        option: "その他",
        checked: true,
        selectedOptions: [],
        clickedAt: "2026-11-29T12:00:00.000Z",
        pageUrl,
        search,
        sessionId,
        session: currentSession,
      });
      expect(fields).toMatchObject(expected);
      if (currentSession === null) {
        expect(fields).not.toHaveProperty(ENTRY_IDS.company);
        expect(fields).not.toHaveProperty(ENTRY_IDS.name);
        expect(fields).not.toHaveProperty(ENTRY_IDS.title);
        expect(fields).not.toHaveProperty(ENTRY_IDS.email);
      }
    },
  );
});

describe("readLeadSession", () => {
  it("returns null when storage is unavailable", () => {
    expect(readLeadSession(null)).toBeNull();
  });

  it.each([
    { value: JSON.stringify(session), expected: session },
    { value: null, expected: null },
    { value: "not-json", expected: null },
    { value: JSON.stringify({ company: "会社" }), expected: null },
  ])("reads $value", ({ value, expected }) => {
    const storage = { getItem: vi.fn().mockReturnValue(value) };
    expect(readLeadSession(storage)).toEqual(expected);
  });

  it("returns null when storage access fails", () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error("storage unavailable");
      }),
    };
    let result: ReturnType<typeof readLeadSession> | Error;
    try {
      result = readLeadSession(storage);
    } catch (error) {
      result = error as Error;
    }
    expect(result).toBeNull();
  });
});

describe("initThanksPage", () => {
  it("starts the countdown and wires survey changes without storage", async () => {
    vi.useFakeTimers();
    try {
      const { form, webLink } = buildThanksDom();
      const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
      expect(() =>
        initThanksPage({
          document,
          storage: null,
          fetchImpl: fetchMock,
          clock: () => new Date("2026-11-29T12:00:00.000Z"),
          search: "",
          pageUrl,
          cryptoImpl: { randomUUID: () => sessionId },
        }),
      ).not.toThrow();
      const input = form.querySelector<HTMLInputElement>(
        "input[name=survey-option]",
      )!;
      input.checked = true;
      input.dispatchEvent(new Event("change"));
      await Promise.resolve();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(webLink.hidden).toBe(true);
      vi.advanceTimersByTime(60000);
      expect(document.getElementById("download-slot")?.tagName).toBe("A");
      expect(webLink.hidden).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sends changes in DOM order with the current selected labels", async () => {
    const { form, slot, webLink } = buildThanksDom();
    const storage = { getItem: vi.fn().mockReturnValue(null) };
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    initThanksPage({
      document,
      storage,
      fetchImpl: fetchMock,
      clock: () => new Date("2026-11-29T12:00:00.000Z"),
      search: "",
      pageUrl,
      cryptoImpl: { randomUUID: () => sessionId },
      schedule: vi.fn(),
    });
    const inputs = [
      ...form.querySelectorAll<HTMLInputElement>("input[name=survey-option]"),
    ];
    inputs[0].checked = true;
    inputs[0].dispatchEvent(new Event("change"));
    inputs[1].checked = true;
    inputs[1].dispatchEvent(new Event("change"));
    inputs[0].checked = false;
    inputs[0].dispatchEvent(new Event("change"));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      fetchMock.mock.calls.map(
        (_, index) =>
          fieldsFromCall(fetchMock, index)[ENTRY_IDS.survey_checked],
      ),
    ).toEqual(["checked", "checked", "unchecked"]);
    expect(
      fetchMock.mock.calls.map(
        (_, index) =>
          fieldsFromCall(fetchMock, index)[ENTRY_IDS.survey_selected_all],
      ),
    ).toEqual([
      SURVEY_OPTIONS[0],
      `${SURVEY_OPTIONS[0]} / ${SURVEY_OPTIONS[1]}`,
      SURVEY_OPTIONS[1],
    ]);
    expect(slot).toBeTruthy();
    expect(webLink.hidden).toBe(true);
  });

  it.each([
    { storageValue: JSON.stringify(session), hasSessionFields: true },
    { storageValue: null, hasSessionFields: false },
  ])(
    "includes lead session fields when storage has one",
    async ({ storageValue, hasSessionFields }) => {
      const { form } = buildThanksDom();
      const storage = { getItem: vi.fn().mockReturnValue(storageValue) };
      const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
      initThanksPage({
        document,
        storage,
        fetchImpl: fetchMock,
        clock: () => new Date("2026-11-29T12:00:00.000Z"),
        search: "",
        pageUrl,
        cryptoImpl: { randomUUID: () => "new-session" },
        schedule: vi.fn(),
      });
      const input = form.querySelector<HTMLInputElement>(
        "input[name=survey-option]",
      )!;
      input.checked = true;
      input.dispatchEvent(new Event("change"));
      const fields = fieldsFromCall(fetchMock);
      expect(fields[ENTRY_IDS.session_id]).toBe(
        hasSessionFields ? sessionId : "new-session",
      );
      const sessionFields = [
        [ENTRY_IDS.company, session.company],
        [ENTRY_IDS.name, session.name],
        [ENTRY_IDS.title, session.title],
        [ENTRY_IDS.email, session.email],
      ] as const;
      for (const [key, value] of sessionFields) {
        expect(fields[key]).toBe(hasSessionFields ? value : undefined);
      }
      if (!hasSessionFields)
        expect(fields).not.toHaveProperty(ENTRY_IDS.company);
    },
  );

  it("wires survey changes and the download countdown when storage access fails", async () => {
    const { form, slot, webLink } = buildThanksDom();
    const storage = {
      getItem: vi.fn(() => {
        throw new Error("storage unavailable");
      }),
    };
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    const schedule = vi.fn();

    expect(() =>
      initThanksPage({
        document,
        storage,
        fetchImpl: fetchMock,
        clock: () => new Date("2026-11-29T12:00:00.000Z"),
        search: "",
        pageUrl,
        cryptoImpl: { randomUUID: () => sessionId },
        schedule,
      }),
    ).not.toThrow();

    const input = form.querySelector<HTMLInputElement>(
      "input[name=survey-option]",
    )!;
    input.checked = true;
    input.dispatchEvent(new Event("change"));
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(slot.disabled).toBe(true);
    expect(webLink.hidden).toBe(true);
  });
});

const bookingPagePath = resolve(__dirname, "../../_site/guide/ai/thanks.html");
const thirtyMinuteBookingPage = "https://calendar.app.google/ToZgJyJXy7GNN57M6";
const thirtyMinuteBookingEmbed =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ1MjrS0htTMEg3tTDjOVwEhwbi8yibgypfMIqDHtKuyezuLRrbMROkeRjGkYJ3tDrPypYYR3j_k?gv=true";
const retiredBookingHosts = [
  ["hiromi", ["app", "oint", "let"].join(""), "com"].join("."),
  ["appt", "link"].join("."),
  ["js", ["app", "oint", "let"].join(""), "com"].join("."),
];

describe("AI guide acknowledgement booking", () => {
  it("uses the embeddable 30-minute schedule and its short booking page", () => {
    const parsedDocument = new DOMParser().parseFromString(
      readFileSync(bookingPagePath, "utf8"),
      "text/html",
    );
    const iframe = parsedDocument.querySelector<HTMLIFrameElement>(
      ".booking-section iframe",
    );
    const link = Array.from(parsedDocument.querySelectorAll("a")).find(
      (candidate) =>
        candidate.textContent?.trim() === "別のタブで予約ページを開く",
    );
    expect(iframe?.getAttribute("src")).toBe(thirtyMinuteBookingEmbed);
    expect(link?.getAttribute("href")).toBe(thirtyMinuteBookingPage);
    for (const element of parsedDocument.querySelectorAll("*"))
      for (const attribute of Array.from(element.attributes))
        for (const host of retiredBookingHosts)
          expect(attribute.value).not.toContain(host);
  });
});
