import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_VALUE,
  ENTRY_IDS,
  FORM_ID,
  REQUEST_TIMEOUT_MS,
  RELAY_URL,
  buildInquiryFields,
  createSubmitHandler,
  postInquiry,
  readRelayOutcome,
} from "../../docs/data-analysis/inquiry-form.js";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string) => { window: { document: Document } };
};
const pagePath = resolve(
  import.meta.dirname,
  "../../_site/data-analysis/index.html",
);
const successText = "お問い合わせを受け付けました。";
const errorText =
  "送信結果を確認できませんでした。contact@uminoseisaku.com までご連絡ください。";
const validForm = {
  company: "  株式会社テスト  ",
  name: "山田 太郎",
  email: "taro@example.com",
  phone: " 03-5555-0199 ",
  purpose: "月次の売上を分析したい",
  data: "販売データ、1年分、CSV",
  timing: "来月中",
  consent: true,
};
const acceptedResponse = () =>
  new Response(JSON.stringify({ result: "ok" }), { status: 200 });
const rejectedResponse = () =>
  new Response(
    JSON.stringify({ result: "error", reason: "form-not-allowed" }),
    { status: 200 },
  );
const readPage = () =>
  new JSDOM(
    readFileSync(pagePath, "utf8").replace(/<style[\s\S]*?<\/style>/g, ""),
  ).window.document;
const rowTexts = (table: HTMLTableElement) =>
  [...table.rows].map((row) =>
    [...row.cells].map((cell) => cell.textContent?.trim()),
  );

const collapsed = (text: string | null | undefined) =>
  text?.replace(/\s+/g, " ").trim();

afterEach(() => {
  document.body.innerHTML = "";
  delete window.dataLayer;
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe("data-analysis page copy and structure", () => {
  it("renders the final title, description, headings, paragraphs and chrome", () => {
    const page = readPage();
    expect(page.title).toBe("データ分析サービス｜海野制作株式会社");
    expect(
      page.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe(
      "業務の課題に沿ってデータを分析し、分析報告書、集計表、オンライン報告会を提供します。4工程一式で税抜120万円です。お申し込みまで費用はかかりません。",
    );
    expect(
      [...page.querySelectorAll("main h1, main h2")].map((node) =>
        node.textContent?.trim(),
      ),
    ).toEqual([
      "データ分析サービス",
      "相談例",
      "分析工程と料金",
      "ご依頼の流れ",
      "会社概要",
      "お問い合わせ",
    ]);
    for (const text of [
      "業務の課題に沿ってデータを分析し、改善策と優先順位を報告します。",
      "お申し込みは4工程一式です。工程ごとのお申し込みはできません。",
      "分析報告書には、課題ごとの分析結果、データに基づく改善策、効果の見込み、優先順位をまとめます。改善策の実行は含みません。",
      "秘密保持とデータ取扱いの契約を含め、お申し込みまで費用はかかりません。お申し込みは請負契約の締結で、請求は分析報告書の納品後です。",
      "分析範囲は打ち合わせで決めます。範囲外の分析は、別途見積もりと契約が必要です。",
      "データはアクセス権限を限った共有フォルダで受け取り、分析終了後に契約に従って削除します。",
      "海野制作株式会社",
      "2011年10月創業・創業16年目",
      "Webサービスとアプリの開発",
    ])
      expect(page.body.textContent).toContain(text);
    expect(page.querySelector('a[href="#contact"]')).toBeNull();
    expect(page.querySelector("header img")?.getAttribute("alt")).toBe(
      "海野制作株式会社",
    );
    expect(page.querySelectorAll("footer a")).toHaveLength(5);
    expect(page.body.textContent).not.toContain(
      "fujiyama.miho@uminoseisaku.com",
    );
    expect(page.body.textContent).not.toContain(
      "お持ちのデータを分析し、報告書と報告会でお渡しします",
    );
  });

  it("renders all tables and the process list in the required order", () => {
    const page = readPage();
    expect(
      [...page.querySelectorAll<HTMLTableElement>("main table")].map(rowTexts),
    ).toEqual([
      [
        ["相談", "使うデータ", "分かること"],
        ["売上の変化", "売上の記録", "商品や期間ごとの売上の違い"],
        ["問い合わせの傾向", "問い合わせの記録", "内容や時期による件数の違い"],
        ["業務の工程", "作業内容と所要時間", "時間を要する工程"],
      ],
      [
        ["工程", "成果物", "税抜料金"],
        ["現状把握", "業務の流れと課題の一覧", "30万円"],
        ["データ理解", "使うデータの一覧、項目と期間の確認結果", "30万円"],
        ["分析", "課題ごとの集計と分析結果", "30万円"],
        ["報告", "分析報告書、集計表、報告会での説明", "30万円"],
        ["合計 4工程一式", "分析報告書、集計表、オンライン報告会", "120万円"],
      ],
    ]);
    expect(page.querySelectorAll("main ul")).toHaveLength(0);
    expect(
      [...page.querySelectorAll("main ol li")].map((node) =>
        node.textContent?.trim(),
      ),
    ).toEqual([
      "お問い合わせ",
      "オンライン打ち合わせと分析範囲の決定",
      "秘密保持とデータ取扱いの契約",
      "データの受け取り",
      "データ確認後の分析期間のご案内",
      "請負契約",
      "分析",
      "報告会",
    ]);
  });

  it("exposes the contracted form interface and fixed result copy", () => {
    const page = readPage();
    const form = page.querySelector("form#inquiry-form")!;
    expect(form.hasAttribute("novalidate")).toBe(false);
    expect(
      [...form.querySelectorAll("input, textarea")].map((field) =>
        field.getAttribute("name"),
      ),
    ).toEqual([
      "company",
      "name",
      "email",
      "phone",
      "purpose",
      "data",
      "timing",
      "website",
      "consent",
    ]);
    expect(
      form.querySelector('input[name="website"]')?.hasAttribute("hidden"),
    ).toBe(true);
    expect(
      form.querySelector('input[name="consent"]')?.hasAttribute("required"),
    ).toBe(true);
    expect(form.querySelector("#inquiry-submit")?.getAttribute("type")).toBe(
      "submit",
    );
    expect(collapsed(form.querySelector("#inquiry-status")?.textContent)).toBe(
      successText,
    );
    expect(collapsed(form.querySelector("#inquiry-error")?.textContent)).toBe(
      errorText,
    );
    expect(form.querySelector("#inquiry-status")?.hasAttribute("hidden")).toBe(
      true,
    );
    expect(form.querySelector("#inquiry-error")?.hasAttribute("hidden")).toBe(
      true,
    );
    expect(form.querySelector('a[href="/privacypolicy.html"]')).not.toBeNull();
  });
});

describe("form destination", () => {
  it("declares the relay URL, Google Form ID and consent value", () => {
    expect(RELAY_URL).toBe(
      "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions",
    );
    expect(FORM_ID).toBe(
      "1FAIpQLSfSeUaT_09xMc_pFj9Godn_AEYw3-Iw6jb_YJ1Hm6hnJAn4Uw",
    );
    expect(CONSENT_VALUE).toBe("同意します");
  });
  it("maps every field to the published Google Form entry name", () =>
    expect(ENTRY_IDS).toEqual({
      company: "entry.524857051",
      name: "entry.1230872846",
      email: "entry.1155201483",
      phone: "entry.832572244",
      purpose: "entry.1571331199",
      data: "entry.1005249628",
      timing: "entry.1460007534",
      consent: "entry.408621936",
    }));
});

describe("buildInquiryFields", () => {
  it("trims fields and maps them with the consent value", () =>
    expect(buildInquiryFields(validForm)).toEqual({
      "entry.524857051": "株式会社テスト",
      "entry.1230872846": "山田 太郎",
      "entry.1155201483": "taro@example.com",
      "entry.832572244": "03-5555-0199",
      "entry.1571331199": "月次の売上を分析したい",
      "entry.1005249628": "販売データ、1年分、CSV",
      "entry.1460007534": "来月中",
      "entry.408621936": "同意します",
    }));
  it("keeps optional entries empty", () => {
    const fields = buildInquiryFields({
      ...validForm,
      phone: "",
      data: "",
      timing: "",
    });
    expect(fields).toHaveProperty("entry.832572244", "");
    expect(fields).toHaveProperty("entry.1005249628", "");
    expect(fields).toHaveProperty("entry.1460007534", "");
  });
  it("rejects empty required fields and missing consent", () => {
    for (const [input, error] of [
      [{ company: "   " }, "required field is empty: company"],
      [{ name: "" }, "required field is empty: name"],
      [{ email: " " }, "required field is empty: email"],
      [{ purpose: "" }, "required field is empty: purpose"],
      [{ consent: false }, "consent is required"],
    ] as const)
      expect(() => buildInquiryFields({ ...validForm, ...input })).toThrow(
        error,
      );
  });
});

describe("readRelayOutcome", () => {
  it.each([
    { response: () => acceptedResponse(), error: undefined },
    {
      response: () => new Response("{}", { status: 503 }),
      error: "relay responded with status 503",
    },
    {
      response: () => rejectedResponse(),
      error: "form submission was not accepted: form-not-allowed",
    },
    {
      response: () => new Response("{}", { status: 200 }),
      error: "form submission was not accepted: undefined",
    },
    {
      response: () => new Response("null", { status: 200 }),
      error: "form submission was not accepted: undefined",
    },
    {
      response: () => new Response("not json", { status: 200 }),
      error: "Unexpected token",
    },
  ])("handles relay response", async ({ response, error }) =>
    error === undefined
      ? await expect(readRelayOutcome(response())).resolves.toBeUndefined()
      : await expect(readRelayOutcome(response())).rejects.toThrow(error),
  );
});

describe("postInquiry", () => {
  const fields = buildInquiryFields(validForm);
  it("POSTs the form ID and fields to the relay", async () => {
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    await expect(
      postInquiry(fields, fetchMock as unknown as typeof fetch),
    ).resolves.toBeUndefined();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RELAY_URL);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ formId: FORM_ID, fields });
  });
  it("rejects relay and network failures", async () => {
    for (const respond of [
      () => Promise.resolve(rejectedResponse()),
      () => Promise.resolve(new Response("{}", { status: 500 })),
      () => Promise.reject(new TypeError("network down")),
    ])
      await expect(
        postInquiry(
          fields,
          vi.fn().mockImplementation(respond) as unknown as typeof fetch,
        ),
      ).rejects.toThrow();
  });
  it("aborts after timeout and clears the timer after a response", async () => {
    vi.useFakeTimers();
    const hanging = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) =>
          (init.signal as AbortSignal).addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          ),
        ),
    );
    const pending = postInquiry(fields, hanging as unknown as typeof fetch);
    const assertion = expect(pending).rejects.toThrow("aborted");
    vi.advanceTimersByTime(REQUEST_TIMEOUT_MS);
    await assertion;
    await postInquiry(
      fields,
      vi.fn().mockResolvedValue(acceptedResponse()) as unknown as typeof fetch,
    );
    expect(vi.getTimerCount()).toBe(0);
  });
});

type HandlerValues = Partial<
  Record<keyof typeof validForm | "website", string>
>;
function buildRealPageHandler(
  values: HandlerValues,
  consentChecked: boolean,
  fetchImpl: typeof fetch,
) {
  document.body.innerHTML = readPage().body.innerHTML;
  const form = document.getElementById("inquiry-form") as HTMLFormElement;
  for (const [name, value] of Object.entries(values))
    (
      form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement
    ).value = value ?? "";
  (form.elements.namedItem("consent") as HTMLInputElement).checked =
    consentChecked;
  const result = {
    form,
    button: document.getElementById("inquiry-submit") as HTMLButtonElement,
    statusElement: document.getElementById(
      "inquiry-status",
    ) as HTMLParagraphElement,
    errorElement: document.getElementById(
      "inquiry-error",
    ) as HTMLParagraphElement,
  };
  return {
    ...result,
    handler: createSubmitHandler({ ...result, fetchImpl }),
    event: { preventDefault: vi.fn() } as unknown as Event,
  };
}
const filledValues: HandlerValues = {
  company: "株式会社テスト",
  name: "山田 太郎",
  email: "taro@example.com",
  purpose: "月次の売上を分析したい",
};

describe("createSubmitHandler wired to the real page form", () => {
  it("shows success, keeps the button disabled and records GA4", async () => {
    const parts = buildRealPageHandler(
      filledValues,
      true,
      vi.fn().mockResolvedValue(acceptedResponse()) as unknown as typeof fetch,
    );
    await parts.handler(parts.event);
    expect(parts.statusElement.hidden).toBe(false);
    expect(collapsed(parts.statusElement.textContent)).toBe(successText);
    expect(parts.errorElement.hidden).toBe(true);
    expect(parts.button.disabled).toBe(true);
    expect(
      (window as unknown as { dataLayer?: unknown[][] }).dataLayer?.some(
        (entry) => Array.from(entry)[1] === "inquiry_form_submit",
      ),
    ).toBe(true);
  });
  it("shows status and sends nothing for a filled honeypot", async () => {
    const fetchMock = vi.fn();
    const parts = buildRealPageHandler(
      { ...filledValues, website: "https://spam.example" },
      true,
      fetchMock as unknown as typeof fetch,
    );
    await parts.handler(parts.event);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(parts.statusElement.hidden).toBe(false);
    expect(window.dataLayer ?? []).toHaveLength(0);
  });
  it("shows fixed failure text and re-enables the button on relay failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const parts = buildRealPageHandler(
      filledValues,
      true,
      vi
        .fn()
        .mockRejectedValue(
          new TypeError("network down"),
        ) as unknown as typeof fetch,
    );
    await parts.handler(parts.event);
    expect(parts.errorElement.hidden).toBe(false);
    expect(collapsed(parts.errorElement.textContent)).toBe(errorText);
    expect(parts.statusElement.hidden).toBe(true);
    expect(parts.button.disabled).toBe(false);
  });
  it("uses native validity for blank required fields and missing consent", async () => {
    const fetchMock = vi.fn();
    const parts = buildRealPageHandler(
      { ...filledValues, company: "  " },
      false,
      fetchMock as unknown as typeof fetch,
    );
    const reportValidity = vi
      .spyOn(parts.form, "reportValidity")
      .mockReturnValue(false);
    await parts.handler(parts.event);
    expect(
      (parts.form.elements.namedItem("company") as HTMLInputElement).value,
    ).toBe("");
    expect(reportValidity).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("hides both result elements at the start without rewriting fixed text", async () => {
    const parts = buildRealPageHandler(
      filledValues,
      true,
      vi.fn().mockResolvedValue(acceptedResponse()) as unknown as typeof fetch,
    );
    parts.statusElement.textContent = successText;
    parts.errorElement.textContent = errorText;
    await parts.handler(parts.event);
    expect(collapsed(parts.statusElement.textContent)).toBe(successText);
    expect(collapsed(parts.errorElement.textContent)).toBe(errorText);
  });
});
