import { describe, expect, it, vi } from "vitest";
import {
  createSubmitHandler,
  ENTRY_IDS,
  FORM_ID,
} from "../../docs/guide/ai/lead-form.js";
import {
  createSurveyChangeHandler,
  initThanksPage,
} from "../../docs/guide/ai/thanks.js";

const pageUrl = "https://uminoseisaku.com/guide/ai/thanks.html";
const sessionId = "session-review";

function createAbortableHungFetch(): typeof fetch {
  return vi.fn(
    (_url: string, init: RequestInit) =>
      new Promise<never>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError")),
        );
      }),
  ) as typeof fetch;
}

function buildThanksDom(): void {
  document.body.innerHTML = `
    <form id="survey-form"><label><input name="survey-option" value="費用の目安が分からない"></label></form>
    <button id="download-slot" disabled>ダウンロードの準備中…</button>
    <a id="web-version-link" hidden>Webページ版で読む</a>
    <p id="survey-status"></p>
  `;
}

describe("guide AI thanks survey failure handling", () => {
  it("shows a mail fallback and keeps the lead form after a request timeout", async () => {
    vi.useFakeTimers();
    const fetchMock = createAbortableHungFetch();
    const assignedPaths: string[] = [];
    document.body.innerHTML = `
      <form id="lead-form">
        <input name="company" value="海野制作株式会社">
        <input name="name" value="山田 太郎">
        <input name="email" value="taro@example.com">
        <input name="consent" type="checkbox" checked>
        <button id="lead-submit" type="submit">送信</button>
      </form>
      <p id="lead-error" hidden></p>
    `;
    const form = document.querySelector<HTMLFormElement>("#lead-form");
    const button = document.querySelector<HTMLButtonElement>("#lead-submit");
    const errorElement = document.querySelector<HTMLElement>("#lead-error");
    if (!form || !button || !errorElement) {
      throw new Error("Lead form test elements are missing");
    }
    const handler = createSubmitHandler({
      form,
      errorElement,
      button,
      fetchImpl: fetchMock,
      location: {
        origin: "https://uminoseisaku.com",
        pathname: "/guide/ai/",
        search: "",
        assign: (path: string) => assignedPaths.push(path),
      },
      storage: null,
      cryptoImpl: { randomUUID: () => sessionId },
    });

    const submitPromise = handler(new Event("submit", { cancelable: true }));
    await vi.advanceTimersByTimeAsync(15000);
    await submitPromise;

    expect(errorElement.hidden).toBe(false);
    const mailLink =
      errorElement.querySelector<HTMLAnchorElement>('a[href^="mailto:"]');
    expect(mailLink?.href).toContain("taro%40example.com");
    expect(mailLink?.href).toContain(
      "%E6%B5%B7%E9%87%8E%E5%88%B6%E4%BD%9C%E6%A0%AA%E5%BC%8F%E4%BC%9A%E7%A4%BE",
    );
    expect(button.disabled).toBe(false);
    const companyInput = form.querySelector<HTMLInputElement>(
      'input[name="company"]',
    );
    if (!companyInput) {
      throw new Error("Company input is missing");
    }
    expect(companyInput.value).toBe("海野制作株式会社");
    expect(assignedPaths).toEqual([]);
    vi.useRealTimers();
  });

  it("shows retry and mail fallback after a survey request timeout", async () => {
    vi.useFakeTimers();
    const fetchMock = createAbortableHungFetch();
    buildThanksDom();
    const handler = createSurveyChangeHandler({
      fetchImpl: fetchMock,
      clock: () => new Date("2026-12-05T00:00:00.000Z"),
      sessionId,
      session: {
        sessionId,
        company: "海野制作株式会社",
        name: "山田 太郎",
        email: "taro@example.com",
        utm: {
          utm_campaign: null,
          utm_content: null,
          utm_medium: null,
          utm_source: null,
        },
      },
      pageUrl,
      search: "",
    });

    const surveyPromise = handler({
      option: "費用の目安が分からない",
      checked: true,
      selectedOptions: ["費用の目安が分からない"],
    });
    await vi.advanceTimersByTimeAsync(15000);
    await surveyPromise;

    const failure = document.querySelector('[role="alert"]');
    expect(failure?.textContent).toContain("再送");
    expect(failure?.querySelector('a[href^="mailto:"]')).not.toBeNull();
    vi.useRealTimers();
  });

  it("shows retry and mail fallback, retries, and clears the failure after success", async () => {
    const fetchMock = vi
      .fn<(...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>>()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      );
    buildThanksDom();
    const handler = createSurveyChangeHandler({
      fetchImpl: fetchMock as typeof fetch,
      clock: () => new Date("2026-12-05T00:00:00.000Z"),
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
    expect(
      document.querySelector('[data-survey-failure][role="alert"]')
        ?.textContent,
    ).toContain("再送");
    expect(
      document.querySelector('a[href^="mailto:"]')?.getAttribute("href"),
    ).toContain("info@uminoseisaku.com");
    const retry = [...document.querySelectorAll("button")].find(
      (button) => button.textContent === "再送",
    );
    expect(retry).not.toBeNull();
    retry?.click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await vi.waitFor(() =>
      expect(
        document.querySelector('[data-survey-failure][role="alert"]'),
      ).toBeNull(),
    );
    expect(
      [...document.querySelectorAll("button")].find(
        (button) => button.textContent === "再送",
      ),
    ).toBeUndefined();
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: "POST",
    });
  });

  it("keeps the failure alert of an earlier survey change when a later change succeeds", async () => {
    const fetchMock = vi
      .fn<(...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>>()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      );
    buildThanksDom();
    const handler = createSurveyChangeHandler({
      fetchImpl: fetchMock as typeof fetch,
      clock: () => new Date("2026-12-05T00:00:00.000Z"),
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
    expect(
      document.querySelector('[data-survey-failure][role="alert"]'),
    ).not.toBeNull();

    await handler({
      option: "その他",
      checked: true,
      selectedOptions: ["その他"],
    });
    expect(
      document.querySelector('[data-survey-failure][role="alert"]'),
    ).not.toBeNull();
    expect(
      [...document.querySelectorAll("button")].some(
        (button) => button.textContent === "再送",
      ),
    ).toBe(true);
  });

  it("renders the failure route in the real thanks page initializer", async () => {
    buildThanksDom();
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("network down"));
    initThanksPage({
      document,
      storage: null,
      fetchImpl: fetchMock as typeof fetch,
      clock: () => new Date("2026-12-05T00:00:00.000Z"),
      search: "",
      pageUrl,
      cryptoImpl: { randomUUID: () => sessionId },
      schedule: () => 0,
    });
    const input = document.querySelector<HTMLInputElement>(
      "input[name=survey-option]",
    )!;
    input.checked = true;
    input.dispatchEvent(new Event("change"));
    await vi.waitFor(() =>
      expect(
        document.querySelector('[data-survey-failure][role="alert"]')
          ?.textContent,
      ).toContain("再送"),
    );
    expect(ENTRY_IDS.survey_option).toBe("entry.615085078");
  });
});

describe("survey save request", () => {
  it("sends each check and uncheck once to the application form with the survey fields", async () => {
    const fetchMock = vi
      .fn<(...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>>()
      .mockResolvedValue(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      );
    const handler = createSurveyChangeHandler({
      fetchImpl: fetchMock,
      clock: () => new Date("2026-12-05T00:00:00.000Z"),
      sessionId,
      session: {
        sessionId,
        company: "海野制作株式会社",
        name: "山田 太郎",
        email: "taro@example.com",
        utm: {
          utm_campaign: null,
          utm_content: null,
          utm_medium: null,
          utm_source: null,
        },
      },
      pageUrl,
      search: "",
    });

    await handler({
      option: "費用の目安が分からない",
      checked: true,
      selectedOptions: ["費用の目安が分からない"],
    });
    await handler({
      option: "費用の目安が分からない",
      checked: false,
      selectedOptions: [],
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const bodies = fetchMock.mock.calls.map(([, init]) =>
      JSON.parse(String(init?.body)),
    );
    const expectedKeys = [
      ENTRY_IDS.record_type,
      ENTRY_IDS.session_id,
      ENTRY_IDS.survey_option,
      ENTRY_IDS.survey_checked,
      ENTRY_IDS.survey_selected_all,
      ENTRY_IDS.clicked_at,
      ENTRY_IDS.page_url,
    ].sort();
    for (const body of bodies) {
      expect(body.formId).toBe(FORM_ID);
      expect(Object.keys(body.fields).sort()).toEqual(expectedKeys);
    }
    expect(bodies[0].fields[ENTRY_IDS.survey_checked]).toBe("checked");
    expect(bodies[1].fields[ENTRY_IDS.survey_checked]).toBe("unchecked");
  });
});
