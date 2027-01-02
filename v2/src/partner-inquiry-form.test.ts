import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_VALUE,
  ENTRY_IDS,
  FORM_ID,
  FORM_NAME,
  RELAY_URL,
  buildPartnerFields,
  createSubmitHandler,
  postPartnerInquiry,
  readRelayOutcome,
} from "../../docs/partner/inquiry-form.js";
import { FORM_EVENT_NAME } from "../../docs/js/ga4.js";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string) => { window: { document: Document } };
};
const pagePath = resolve(import.meta.dirname, "../../_site/partner/index.html");
const successText =
  "お申し込みありがとうございます。担当の者からメールでご連絡します。";
const errorText =
  "送信できませんでした。contact@uminoseisaku.com までご連絡ください。";

const validForm = {
  company: "  株式会社テスト  ",
  name: "山田 太郎",
  email: "taro@example.com",
  phone: " 03-5555-0199 ",
  detail: "税理士事務所のお客様",
  consent: true,
};

const acceptedResponse = () =>
  new Response(JSON.stringify({ result: "ok" }), { status: 200 });
const rejectedResponse = () =>
  new Response(
    JSON.stringify({ result: "error", reason: "form-not-allowed" }),
    { status: 200 },
  );

const formMarkup = `
<form id="partner-form">
  <input id="company" name="company" type="text" required />
  <input id="name" name="name" type="text" required />
  <input id="email" name="email" type="email" required />
  <input id="phone" name="phone" type="tel" />
  <textarea id="detail" name="detail"></textarea>
  <input name="website" type="text" hidden />
  <input name="consent" type="checkbox" required />
  <button id="partner-submit" type="submit">申し込む</button>
  <p id="partner-status" role="status" hidden>${successText}</p>
  <p id="partner-error" role="alert" hidden>${errorText}</p>
</form>`;

const setUpForm = () => {
  const { document } = new JSDOM(`<body>${formMarkup}</body>`).window;
  const form = document.getElementById("partner-form") as HTMLFormElement;
  const fill = (values: Record<string, string | boolean>) => {
    for (const [key, value] of Object.entries(values)) {
      const field = form.elements.namedItem(key) as HTMLInputElement;
      if (typeof value === "boolean") field.checked = value;
      else field.value = value;
    }
  };
  return {
    document,
    form,
    fill,
    errorElement: document.getElementById("partner-error") as HTMLElement,
    statusElement: document.getElementById("partner-status") as HTMLElement,
    button: document.getElementById("partner-submit") as HTMLButtonElement,
  };
};

const readPage = () =>
  new JSDOM(
    readFileSync(pagePath, "utf8").replace(/<style[\s\S]*?<\/style>/g, ""),
  ).window.document;

const collapsed = (text: string | null | undefined) =>
  text?.replace(/\s+/g, " ").trim();

afterEach(() => {
  delete window.dataLayer;
  vi.restoreAllMocks();
});

describe("partner inquiry entry ids", () => {
  it("uses the dedicated Google Form and numeric entry ids", () => {
    expect(FORM_ID).toBe(
      "1FAIpQLSdsaGhC4VevUWFGaGSXkQupl7SmAwHzCWjBjldagBbPQ9aVUg",
    );
    expect(ENTRY_IDS).toEqual({
      company: "entry.1170325425",
      name: "entry.940426816",
      email: "entry.527380133",
      phone: "entry.1524944636",
      detail: "entry.2107954763",
      consent: "entry.1351694189",
    });
  });
});

describe("buildPartnerFields", () => {
  it.each([
    ["company", { ...validForm, company: "   " }],
    ["name", { ...validForm, name: "" }],
    ["email", { ...validForm, email: "  " }],
    ["consent", { ...validForm, consent: false }],
  ])("rejects a submission when %s is missing", (_field, form) => {
    expect(() => buildPartnerFields(form)).toThrow();
  });

  it.each([
    [
      "trims text and keeps optional fields empty when omitted",
      { ...validForm, phone: undefined, detail: undefined },
      {
        [ENTRY_IDS.company]: "株式会社テスト",
        [ENTRY_IDS.name]: "山田 太郎",
        [ENTRY_IDS.email]: "taro@example.com",
        [ENTRY_IDS.phone]: "",
        [ENTRY_IDS.detail]: "",
        [ENTRY_IDS.consent]: CONSENT_VALUE,
      },
    ],
    [
      "maps every field to its entry id",
      validForm,
      {
        [ENTRY_IDS.company]: "株式会社テスト",
        [ENTRY_IDS.name]: "山田 太郎",
        [ENTRY_IDS.email]: "taro@example.com",
        [ENTRY_IDS.phone]: "03-5555-0199",
        [ENTRY_IDS.detail]: "税理士事務所のお客様",
        [ENTRY_IDS.consent]: CONSENT_VALUE,
      },
    ],
  ])("%s", (_name, form, expected) => {
    expect(buildPartnerFields(form)).toEqual(expected);
  });
});

describe("readRelayOutcome", () => {
  it.each([
    ["accepted", acceptedResponse, undefined],
    [
      "rejected with a reason",
      rejectedResponse,
      "form submission was not accepted: form-not-allowed",
    ],
    [
      "non-2xx status",
      () => new Response("", { status: 500 }),
      "relay responded with status 500",
    ],
  ])("handles a %s relay response", async (_name, response, message) => {
    const result = readRelayOutcome(response());
    if (message === undefined) await expect(result).resolves.toBeUndefined();
    else await expect(result).rejects.toThrow(message);
  });
});

describe("postPartnerInquiry", () => {
  it("posts the form id and fields to the relay", async () => {
    const fetchImpl = vi.fn(async () => acceptedResponse());
    await postPartnerInquiry({ [ENTRY_IDS.company]: "x" }, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith(
      RELAY_URL,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          formId: FORM_ID,
          fields: { [ENTRY_IDS.company]: "x" },
        }),
      }),
    );
  });
});

describe("createSubmitHandler", () => {
  const submit = (
    dom: ReturnType<typeof setUpForm>,
    fetchImpl: (...args: unknown[]) => Promise<Response>,
  ) => {
    const handler = createSubmitHandler({
      form: dom.form,
      errorElement: dom.errorElement,
      statusElement: dom.statusElement,
      button: dom.button,
      fetchImpl,
    });
    const event = { preventDefault: vi.fn() } as unknown as Event;
    return handler(event).then(() => event);
  };

  it("sends nothing and shows neither message when a required field is empty", async () => {
    const dom = setUpForm();
    dom.fill({ ...validForm, company: "", consent: true });
    const fetchImpl = vi.fn(async () => acceptedResponse());
    await submit(dom, fetchImpl);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(dom.statusElement.hidden).toBe(true);
  });

  it.each(["company", "name", "email"])(
    "rejects whitespace-only %s with an error and keeps the input",
    async (field) => {
      const dom = setUpForm();
      const whitespace = "   ";
      dom.fill({ ...validForm, [field]: whitespace, consent: true });
      const fetchImpl = vi.fn(async () => acceptedResponse());
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      await submit(dom, fetchImpl);
      expect(fetchImpl).not.toHaveBeenCalled();
      expect(dom.errorElement.hidden).toBe(false);
      expect(dom.statusElement.hidden).toBe(true);
      expect(dom.button.disabled).toBe(false);
      expect(
        (dom.form.elements.namedItem(field) as HTMLInputElement).value,
      ).toBe(whitespace);
    },
  );

  it("sends nothing when the consent box is not checked", async () => {
    const dom = setUpForm();
    dom.fill({ ...validForm, consent: false });
    const fetchImpl = vi.fn(async () => acceptedResponse());
    await submit(dom, fetchImpl);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("does not send when the honeypot field is filled", async () => {
    const dom = setUpForm();
    dom.fill({ ...validForm, website: "spam" });
    const fetchImpl = vi.fn(async () => acceptedResponse());
    await submit(dom, fetchImpl);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("shows the success text and records the GA4 form event on acceptance", async () => {
    const dom = setUpForm();
    dom.fill({ ...validForm, consent: true });
    window.dataLayer = [];
    const fetchImpl = vi.fn(async () => acceptedResponse());
    await submit(dom, fetchImpl);
    expect(dom.statusElement.hidden).toBe(false);
    expect(dom.errorElement.hidden).toBe(true);
    expect(collapsed(dom.statusElement.textContent)).toBe(successText);
    const dataLayer = (window as unknown as { dataLayer: unknown[] }).dataLayer;
    const arrayEntries = dataLayer.map((entry) =>
      Array.from(entry as ArrayLike<unknown>),
    );
    expect(arrayEntries).toContainEqual([
      "event",
      FORM_EVENT_NAME,
      { form_name: FORM_NAME, transport_type: "beacon" },
    ]);
  });

  it("shows the error text with the contact address, keeps the input and re-enables the button on failure", async () => {
    const dom = setUpForm();
    dom.fill({ ...validForm, consent: true });
    const fetchImpl = vi.fn(async () => rejectedResponse());
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await submit(dom, fetchImpl);
    expect(dom.errorElement.hidden).toBe(false);
    expect(collapsed(dom.errorElement.textContent)).toBe(errorText);
    expect(dom.statusElement.hidden).toBe(true);
    expect(dom.button.disabled).toBe(false);
    expect(
      (dom.form.elements.namedItem("company") as HTMLInputElement).value,
    ).toBe("  株式会社テスト  ");
  });

  it("does not send a second request while the first is in flight", async () => {
    const dom = setUpForm();
    dom.fill({ ...validForm, consent: true });
    let release: (response: Response) => void = () => undefined;
    const fetchImpl = vi.fn(
      () =>
        new Promise<Response>((resolveResponse) => (release = resolveResponse)),
    );
    const handler = createSubmitHandler({
      form: dom.form,
      errorElement: dom.errorElement,
      statusElement: dom.statusElement,
      button: dom.button,
      fetchImpl,
    });
    const first = handler({ preventDefault: vi.fn() } as unknown as Event);
    await handler({ preventDefault: vi.fn() } as unknown as Event);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    release(acceptedResponse());
    await first;
  });
});

describe("partner page copy and structure", () => {
  it("renders the title, description and the form with the required fields", () => {
    const page = readPage();
    expect(page.title).toBe("紹介パートナー・代理店の募集 | 海野制作株式会社");
    expect(
      page.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe(
      "システム開発、セキュリティ改善、AI 導入のご相談をお持ちのお客様をご紹介いただく、紹介パートナー・代理店の募集です。成約金額の25%を紹介料としてお支払いします。",
    );
    expect(page.querySelector('meta[name="robots"]')).toBeNull();
    const form = page.getElementById("partner-form") as HTMLFormElement;
    expect(form).not.toBeNull();
    expect(form.querySelectorAll("[required]").length).toBe(4);
    expect(page.getElementById("partner-submit")?.textContent?.trim()).toBe(
      "申し込む",
    );
  });

  it("shows the contact address in the error message", () => {
    const page = readPage();
    expect(collapsed(page.getElementById("partner-error")?.textContent)).toBe(
      errorText,
    );
  });
});
