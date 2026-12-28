import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSubmitHandler as createGuideHandler } from "../../docs/guide/ai/lead-form.js";
import { createSubmitHandler as createExpoHandler } from "../../docs/expo2026/expo-form.js";
import { createSubmitHandler as createItHandler } from "../../docs/expo2026/it-support/it-support-form.js";
import { answerPageStart } from "../../docs/ma/assets/ma.js";
import { FORM_EVENT_NAME, trackFormSubmit } from "../../docs/js/ga4.js";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { url: string }) => { window: Window };
};
const relayResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status });
const dataLayerCommandsOf = (target: Window): unknown[][] =>
  ((target as unknown as { dataLayer?: unknown[] }).dataLayer ?? []).map(
    (entry) => Array.from(entry as ArrayLike<unknown>),
  );
const formEventsOf = (target: Window): unknown[][] =>
  dataLayerCommandsOf(target).filter(([command]) => command === "event");
const installGa4 = (target: Window): void => {
  (target as unknown as { dataLayer: unknown[] }).dataLayer = [];
  (
    target as unknown as {
      uminoGa4: { trackFormSubmit: (formName: string) => void };
    }
  ).uminoGa4 = {
    trackFormSubmit: (formName) => trackFormSubmit(target, formName),
  };
};

beforeEach(() => {
  document.body.innerHTML = "";
  installGa4(window);
});

const acceptedResponse = (): Response => relayResponse({ result: "ok" });
const guideInput = {
  company: "株式会社テスト",
  name: "山田 太郎",
  title: "担当者",
  email: "taro@example.com",
  employees: "",
  pain: "",
};

describe("guide AI lead form GA4 event", () => {
  it.each([
    { label: "successful relay", response: acceptedResponse(), expected: 1 },
    {
      label: "failed relay",
      response: relayResponse({ result: "ng" }),
      expected: 0,
    },
  ])("tracks only after a $label", async ({ response, expected }) => {
    const form = document.createElement("form");
    for (const [name, value] of Object.entries(guideInput)) {
      const input = document.createElement("input");
      input.name = name;
      input.value = value;
      form.append(input);
    }
    const consent = document.createElement("input");
    consent.type = "checkbox";
    consent.name = "consent";
    consent.checked = true;
    form.append(consent);
    document.body.append(form);
    const handler = createGuideHandler({
      form,
      errorElement: document.createElement("p"),
      button: document.createElement("button"),
      fetchImpl: vi.fn().mockResolvedValue(response) as unknown as typeof fetch,
      storage: { setItem: vi.fn() },
      cryptoImpl: { randomUUID: () => "session-123" },
      location: {
        origin: "https://uminoseisaku.com",
        pathname: "/guide/ai/",
        search: "",
        assign: vi.fn(),
      },
    });

    await handler({ preventDefault: vi.fn() });

    expect(formEventsOf(window)).toHaveLength(expected);
    if (expected === 1)
      expect(formEventsOf(window)[0]).toEqual([
        "event",
        FORM_EVENT_NAME,
        { form_name: "guide-ai-lead", transport_type: "beacon" },
      ]);
  });
});

describe.each([
  {
    name: "expo2026-staff-application",
    create: createExpoHandler,
    input: {
      company: "株式会社テスト",
      name: "山田太郎",
      department: "",
      email: "taro@example.com",
      phone: "",
      consultation: "",
    },
  },
  {
    name: "expo2026-it-support",
    create: createItHandler,
    input: {
      company: "株式会社テスト",
      name: "山田太郎",
      department: "",
      email: "taro@example.com",
      phone: "",
      consultation: "",
    },
  },
])("relay form $name GA4 event", ({ name, create, input }) => {
  it.each([
    { label: "success", response: acceptedResponse(), expected: 1 },
    {
      label: "non-ok result",
      response: relayResponse({ result: "error" }),
      expected: 0,
    },
    {
      label: "HTTP failure",
      response: relayResponse({ result: "ok" }, 500),
      expected: 0,
    },
  ])("tracks on $label only", async ({ response, expected }) => {
    const handler = create({
      readInput: () => input,
      errorElement: document.createElement("p"),
      button: document.createElement("button"),
      fetchImpl: vi.fn().mockResolvedValue(response),
      onAccepted: vi.fn(),
      onClosed: vi.fn(),
      nowMs: () => Date.parse("2026-12-01T00:00:00Z"),
    });

    await handler({ preventDefault: vi.fn() } as unknown as Event);

    expect(formEventsOf(window)).toHaveLength(expected);
    if (expected === 1)
      expect(formEventsOf(window)[0]).toEqual([
        "event",
        FORM_EVENT_NAME,
        { form_name: name, transport_type: "beacon" },
      ]);
  });
});

describe("M&A answer form GA4 event", () => {
  const deal = Buffer.from(
    JSON.stringify({ id: "t0001", lines: [["所在地", "東京都"]] }),
  ).toString("base64url");

  const loadPage = async (response: Response): Promise<Window> => {
    const dom = new JSDOM('<main class="ma-page"></main>', {
      url: `https://uminoseisaku.com/ma/?d=${deal}&c=${Buffer.from("動作検証").toString("base64url")}&a=1`,
    });
    installGa4(dom.window);
    await answerPageStart({
      pageDocument: dom.window.document,
      pageLocation: dom.window.location,
      browserUserAgent: "GA4FormEventsTest/1.0",
      recordFormResponseSend: () =>
        response.ok &&
        response
          .clone()
          .json()
          .then((body) => {
            if (body.result !== "ok") throw new Error("relay rejected");
          }),
      currentTimeIsoUtcRead: () => "2026-12-01T00:00:00.000Z",
    });
    return dom.window;
  };

  it.each([
    { label: "successful relay", response: acceptedResponse(), expected: 1 },
    {
      label: "failed relay",
      response: relayResponse({ result: "error" }),
      expected: 0,
    },
  ])("tracks only after a $label", async ({ response, expected }) => {
    const pageWindow = await loadPage(response);
    for (const id of [
      "company-name",
      "job-title",
      "person-name",
      "email-address",
      "phone-number",
    ])
      (pageWindow.document.getElementById(id) as HTMLInputElement).value =
        id === "phone-number" ? "03-5555-0199" : "入力値";
    (
      pageWindow.document.getElementById(
        "privacy-policy-consent",
      ) as HTMLInputElement
    ).checked = true;
    pageWindow.document
      .querySelector<HTMLFormElement>("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => {
      const completionStatus =
        pageWindow.document.querySelector('[role="status"]');
      const sendFailureMessage =
        pageWindow.document.querySelector<HTMLElement>(".ma-send-failure");
      expect(
        completionStatus !== null ||
          (sendFailureMessage !== null &&
            !sendFailureMessage.hasAttribute("hidden")),
      ).toBe(true);
    });

    expect(formEventsOf(pageWindow)).toHaveLength(expected);
    if (expected === 1)
      expect(formEventsOf(pageWindow)[0]).toEqual([
        "event",
        FORM_EVENT_NAME,
        { form_name: "ma-deal-answer", transport_type: "beacon" },
      ]);
  });
});

describe("LP preview classic form GA4 event", () => {
  const scriptPath = resolve(
    __dirname,
    "../../docs/lp-preview/assets/lp-form.js",
  );
  const html =
    '<form id="inquiry-form" data-page-slug="system-development"><input id="company" name="company"><input id="name" name="name"><input id="email" name="email"><textarea id="message" name="message"></textarea><input type="radio" name="kind" value="consultation" checked><button type="submit">送信</button><p id="form-status"></p><p id="name-error" hidden></p><p id="company-error" hidden></p><p id="email-error" hidden></p><p id="message-error" hidden></p></form>';

  it.each([
    { label: "successful relay", response: acceptedResponse(), expected: 1 },
    {
      label: "failed relay",
      response: relayResponse({ result: "error" }),
      expected: 0,
    },
  ])("tracks only after a $label", async ({ response, expected }) => {
    document.body.innerHTML = html;
    for (const [id, value] of Object.entries({
      company: "株式会社テスト",
      name: "山田太郎",
      email: "taro@example.com",
      message: "相談",
    }))
      (
        document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement
      ).value = value;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    installGa4(window);
    new Function(readFileSync(scriptPath, "utf8"))();
    document
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => {
      expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
      const status = document.getElementById("form-status");
      const thanksNavigationSettled = window.location.pathname.includes(
        "/lp-preview/thanks/",
      );
      const failureVisible = status !== null && status.textContent !== "";
      const successEventRecorded = formEventsOf(window).length === 1;
      expect(
        failureVisible || thanksNavigationSettled || successEventRecorded,
      ).toBe(true);
    });

    expect(formEventsOf(window)).toHaveLength(expected);
    if (expected === 1)
      expect(formEventsOf(window)[0]).toEqual([
        "event",
        FORM_EVENT_NAME,
        { form_name: "lp-preview", transport_type: "beacon" },
      ]);
    vi.unstubAllGlobals();
  });
});
