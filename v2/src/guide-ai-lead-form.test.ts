import { describe, expect, it, vi } from "vitest";
import {
  ENTRY_IDS,
  FORM_ID,
  RELAY_URL,
  SESSION_STORAGE_KEY,
  buildLeadFields,
  createSessionId,
  createSubmitHandler,
  getSessionStorage,
  parseUtm,
  postLead,
  storeLeadSession,
} from "../../docs/guide/ai/lead-form.js";

const validForm = {
  company: "株式会社テスト",
  name: "山田 太郎",
  title: "経営者・役員",
  email: "taro@example.com",
  employees: "10〜49名",
  pain: "  見積書の作成  ",
  consent: true,
};
const pageUrl = "https://uminoseisaku.com/guide/ai/";
const sessionId = "session-123";
const acceptedResponse = () =>
  new Response(JSON.stringify({ result: "ok" }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
const rejectedResponse = () =>
  new Response(
    JSON.stringify({
      result: "ng",
      reason: "rejected-by-google-forms",
      upstreamStatus: 200,
    }),
    { status: 200 },
  );

describe("form destination", () => {
  it("declares the relay URL and Google Form ID", () => {
    expect(RELAY_URL).toBe(
      "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions",
    );
    expect(FORM_ID).toBe(
      "1FAIpQLSeuZ0kH7Cw_NE2MslbEee9Qb59DUYhbOQQEQYGF3BU1BOUNdQ",
    );
  });

  it("maps every field to its Google Form entry name", () => {
    expect(ENTRY_IDS).toEqual({
      company: "entry.1543122455",
      name: "entry.1130678986",
      title: "entry.980930095",
      email: "entry.1860007695",
      employees: "entry.709612129",
      pain: "entry.1794049907",
      consent: "entry.944390555",
      utm_source: "entry.580280898",
      utm_medium: "entry.1958433839",
      utm_campaign: "entry.2024965192",
      utm_content: "entry.1118794705",
      page_url: "entry.37262755",
      record_type: "entry.233429590",
      session_id: "entry.1120563928",
      survey_option: "entry.615085078",
      survey_checked: "entry.1531026495",
      survey_selected_all: "entry.336792154",
      clicked_at: "entry.2016522068",
    });
  });
});

describe("parseUtm", () => {
  it.each([
    {
      search:
        "?utm_source=meta&utm_medium=paid&utm_campaign=ai&utm_content=video1",
      expected: {
        utm_source: "meta",
        utm_medium: "paid",
        utm_campaign: "ai",
        utm_content: "video1",
      },
    },
    {
      search: "?utm_source=meta&utm_medium=",
      expected: {
        utm_source: "meta",
        utm_medium: null,
        utm_campaign: null,
        utm_content: null,
      },
    },
    {
      search: "",
      expected: {
        utm_source: null,
        utm_medium: null,
        utm_campaign: null,
        utm_content: null,
      },
    },
  ])("parses $search", ({ search, expected }) => {
    expect(parseUtm(search)).toEqual(expected);
  });
});

describe("buildLeadFields", () => {
  it("maps trimmed values to Google Form entries with the consent value and page URL", () => {
    const fields = buildLeadFields(
      validForm,
      pageUrl,
      "?utm_source=meta",
      sessionId,
    );
    expect(fields).toEqual({
      "entry.1543122455": "株式会社テスト",
      "entry.233429590": "lead",
      "entry.1120563928": sessionId,
      "entry.1130678986": "山田 太郎",
      "entry.980930095": "経営者・役員",
      "entry.1860007695": "taro@example.com",
      "entry.709612129": "10〜49名",
      "entry.1794049907": "見積書の作成",
      "entry.944390555": "同意します",
      "entry.580280898": "meta",
      "entry.37262755": pageUrl,
    });
  });

  it("sends the UTM entries only when they have a value", () => {
    const fields = buildLeadFields(
      validForm,
      pageUrl,
      "?utm_medium=paid&utm_content=video1",
      sessionId,
    );
    expect(fields).toHaveProperty("entry.1958433839", "paid");
    expect(fields).toHaveProperty("entry.1118794705", "video1");
    expect(fields).not.toHaveProperty("entry.580280898");
    expect(fields).not.toHaveProperty("entry.2024965192");
    expect(Object.values(fields)).not.toContain(null);
  });

  it.each([
    { field: "company", value: "   " },
    { field: "name", value: "" },
    { field: "title", value: "" },
    { field: "email", value: " " },
  ])("rejects an empty required field $field", ({ field, value }) => {
    expect(() =>
      buildLeadFields({ ...validForm, [field]: value }, pageUrl, "", sessionId),
    ).toThrow(field);
  });

  it("rejects a submission without consent", () => {
    expect(() =>
      buildLeadFields({ ...validForm, consent: false }, pageUrl, "", sessionId),
    ).toThrow("consent is required");
  });

  it("omits the employees entry when it is not chosen", () => {
    const fields = buildLeadFields(
      { ...validForm, employees: "", pain: "" },
      pageUrl,
      "",
      sessionId,
    );
    expect(fields).not.toHaveProperty("entry.709612129");
    expect(fields["entry.1794049907"]).toBe("");
  });

  it("sends only Google Form entry keys", () => {
    const fields = buildLeadFields(validForm, pageUrl, "", sessionId);
    const keys = Object.keys(fields);
    expect(keys.every((key) => /^entry\.\d+$/.test(key))).toBe(true);
    expect(keys).not.toContain("source");
    expect(keys).not.toContain("consent_at");
  });
});

describe("postLead", () => {
  const fields = buildLeadFields(validForm, pageUrl, "", sessionId);

  it("POSTs the relay contract as JSON without no-cors mode", async () => {
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    await postLead(fields, fetchMock as unknown as typeof fetch);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RELAY_URL);
    expect(init.method).toBe("POST");
    expect(init.mode).toBeUndefined();
    expect(init.headers).toBeUndefined();
    expect(JSON.parse(String(init.body))).toEqual({ formId: FORM_ID, fields });
    expect((init.signal as AbortSignal).aborted).toBe(false);
  });

  it("resolves only when the relay accepts the submission", async () => {
    const outcomes = [
      acceptedResponse(),
      rejectedResponse(),
      new Response("not json", { status: 200 }),
      new Response("{}", { status: 503 }),
    ];
    const fetchMock = vi
      .fn()
      .mockImplementation(() => Promise.resolve(outcomes.shift()));
    await expect(
      postLead(fields, fetchMock as unknown as typeof fetch),
    ).resolves.toBeUndefined();
    await expect(
      postLead(fields, fetchMock as unknown as typeof fetch),
    ).rejects.toThrow();
    await expect(
      postLead(fields, fetchMock as unknown as typeof fetch),
    ).rejects.toThrow();
    await expect(
      postLead(fields, fetchMock as unknown as typeof fetch),
    ).rejects.toThrow();
  });

  it("rejects when the request itself fails", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("network down"));
    await expect(
      postLead(fields, fetchMock as unknown as typeof fetch),
    ).rejects.toThrow("network down");
  });
});

function buildForm(
  values: Record<string, string>,
  consentChecked: boolean,
): HTMLFormElement {
  const form = document.createElement("form");
  for (const [name, value] of Object.entries(values)) {
    const input = document.createElement(
      name === "pain" ? "textarea" : "input",
    );
    input.setAttribute("name", name);
    (input as HTMLInputElement).value = value;
    form.appendChild(input);
  }
  const consent = document.createElement("input");
  consent.type = "checkbox";
  consent.name = "consent";
  consent.checked = consentChecked;
  if (consentChecked) consent.value = "on";
  form.appendChild(consent);
  document.body.appendChild(form);
  return form;
}

function buildHandlerParts(
  formValues: Record<string, string>,
  consentChecked: boolean,
  fetchImpl: typeof fetch,
) {
  const form = buildForm(formValues, consentChecked);
  const errorElement = document.createElement("div");
  errorElement.hidden = true;
  const button = document.createElement("button");
  const assign = vi.fn();
  const storage = { setItem: vi.fn() };
  const handler = createSubmitHandler({
    form,
    errorElement,
    button,
    fetchImpl,
    storage,
    cryptoImpl: { randomUUID: () => sessionId },
    location: {
      origin: "https://uminoseisaku.com",
      pathname: "/guide/ai/",
      search: "?utm_source=meta",
      assign,
    },
  });
  return { form, errorElement, button, assign, handler, storage };
}

describe("createSubmitHandler", () => {
  const filled = {
    company: "株式会社テスト",
    name: "山田 太郎",
    title: "担当者",
    email: "taro@example.com",
    employees: "",
    pain: "",
  };

  it("sends the Google Form fields and redirects to the thanks page on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    const parts = buildHandlerParts(
      filled,
      true,
      fetchMock as unknown as typeof fetch,
    );
    await parts.handler({ preventDefault: () => {} });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RELAY_URL);
    const body = JSON.parse(String(init.body));
    expect(body.formId).toBe(FORM_ID);
    expect(body.fields["entry.1860007695"]).toBe("taro@example.com");
    expect(body.fields["entry.233429590"]).toBe("lead");
    expect(body.fields["entry.1120563928"]).toBe(sessionId);
    expect(body.fields["entry.580280898"]).toBe("meta");
    expect(body.fields["entry.37262755"]).toBe(
      "https://uminoseisaku.com/guide/ai/",
    );
    expect(body.fields).not.toHaveProperty("entry.709612129");
    expect(parts.assign).toHaveBeenCalledWith("thanks.html");
    expect(parts.storage.setItem).toHaveBeenCalledWith(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        sessionId,
        company: "株式会社テスト",
        name: "山田 太郎",
        title: "担当者",
        email: "taro@example.com",
        utm: {
          utm_source: "meta",
          utm_medium: null,
          utm_campaign: null,
          utm_content: null,
        },
      }),
    );
    expect(parts.storage.setItem.mock.invocationCallOrder[0]).toBeLessThan(
      parts.assign.mock.invocationCallOrder[0],
    );
  });

  it("shows an inline error and re-enables the button when sending fails", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("network down"));
    const parts = buildHandlerParts(
      filled,
      true,
      fetchMock as unknown as typeof fetch,
    );
    await parts.handler({ preventDefault: () => {} });
    expect(parts.errorElement.hidden).toBe(false);
    expect(parts.errorElement.textContent).toContain(
      "fujiyama.miho@uminoseisaku.com",
    );
    expect(parts.button.disabled).toBe(false);
    expect(parts.assign).not.toHaveBeenCalled();
    expect(parts.storage.setItem).not.toHaveBeenCalled();
  });

  it.each([
    ["rejected by Google Forms", rejectedResponse()],
    ["relay HTTP error", new Response("", { status: 502 })],
    ["invalid JSON", new Response("invalid", { status: 200 })],
    ["network failure", new TypeError("network down")],
  ])(
    "keeps the entered lead and permits retry after %s",
    async (_name, failure) => {
      const fetchMock = vi
        .fn()
        .mockImplementationOnce(() =>
          failure instanceof Error
            ? Promise.reject(failure)
            : Promise.resolve(failure),
        )
        .mockResolvedValueOnce(acceptedResponse());
      const parts = buildHandlerParts(
        filled,
        true,
        fetchMock as unknown as typeof fetch,
      );
      await parts.handler({ preventDefault: () => {} });
      expect(parts.assign).not.toHaveBeenCalled();
      expect(parts.errorElement.hidden).toBe(false);
      expect(parts.errorElement.textContent).toContain("メールで連絡");
      expect(
        (parts.form.elements.namedItem("company") as HTMLInputElement).value,
      ).toBe(filled.company);
      expect(parts.button.disabled).toBe(false);
      await parts.handler({ preventDefault: () => {} });
      expect(parts.assign).toHaveBeenCalledWith("thanks.html");
      expect(parts.storage.setItem).toHaveBeenCalledTimes(1);
    },
  );

  it("redirects after a successful post when storing the session fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    const storageError = new Error("storage unavailable");
    const parts = buildHandlerParts(
      filled,
      true,
      fetchMock as unknown as typeof fetch,
    );
    parts.storage.setItem.mockImplementation(() => {
      throw storageError;
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await parts.handler({ preventDefault: () => {} });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(parts.assign).toHaveBeenCalledTimes(1);
      expect(parts.assign).toHaveBeenCalledWith("thanks.html");
      expect(parts.errorElement.hidden).toBe(true);
      expect(parts.button.disabled).toBe(true);
      expect(error).toHaveBeenCalledWith(storageError);
    } finally {
      error.mockRestore();
    }
  });

  it("redirects after a successful post when session storage is unavailable", async () => {
    const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
    const parts = buildHandlerParts(
      filled,
      true,
      fetchMock as unknown as typeof fetch,
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    parts.handler = createSubmitHandler({
      form: parts.form,
      errorElement: parts.errorElement,
      button: parts.button,
      fetchImpl: fetchMock as unknown as typeof fetch,
      location: {
        origin: "https://uminoseisaku.com",
        pathname: "/guide/ai/",
        search: "?utm_source=meta",
        assign: parts.assign,
      },
      storage: null,
      cryptoImpl: { randomUUID: () => sessionId },
    });
    try {
      await parts.handler({ preventDefault: () => {} });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const requestBody = JSON.parse(
        String((fetchMock.mock.calls[0][1] as RequestInit).body),
      );
      expect(requestBody.formId).toBe(FORM_ID);
      expect(requestBody.fields["entry.233429590"]).toBe("lead");
      expect(parts.assign).toHaveBeenCalledTimes(1);
      expect(parts.errorElement.hidden).toBe(true);
      expect(error).toHaveBeenCalledTimes(1);
      expect(error.mock.calls[0][0]).toContain("session could not be stored");
    } finally {
      error.mockRestore();
    }
  });

  it("drops a submission whose honeypot field is filled without calling the form", async () => {
    const fetchMock = vi.fn();
    const parts = buildHandlerParts(
      { ...filled, website: "http://spam.example" },
      true,
      fetchMock as unknown as typeof fetch,
    );
    await parts.handler({ preventDefault: () => {} });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(parts.assign).toHaveBeenCalledWith("thanks.html");
    expect(parts.storage.setItem).not.toHaveBeenCalled();
  });
});

describe("session helpers", () => {
  it.each([
    {
      name: "readable storage",
      throws: false,
    },
    {
      name: "throwing storage",
      throws: true,
    },
  ])("gets session storage when $name", ({ throws }) => {
    const storage = { getItem: vi.fn() };
    const error = new Error("storage unavailable");
    const windowLike: Record<string, unknown> = {};
    if (throws) {
      Object.defineProperty(windowLike, "sessionStorage", {
        get() {
          throw error;
        },
      });
    } else {
      windowLike.sessionStorage = storage;
    }
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    try {
      expect(getSessionStorage(windowLike as Window)).toBe(
        throws ? null : storage,
      );
      expect(consoleError).toHaveBeenCalledTimes(throws ? 1 : 0);
      if (throws) expect(consoleError).toHaveBeenCalledWith(error);
    } finally {
      consoleError.mockRestore();
    }
  });

  it("uses crypto randomUUID and has a fallback without crypto", () => {
    expect(createSessionId({ randomUUID: () => "uuid-1" })).toBe("uuid-1");
    expect(createSessionId(undefined)).toEqual(expect.any(String));
    expect(createSessionId(undefined)).not.toBe("");
  });

  it("stores the lead session under the contract key", () => {
    const storage = { setItem: vi.fn() };
    const session = { sessionId, company: "会社" };
    storeLeadSession(storage, session);
    expect(storage.setItem).toHaveBeenCalledWith(
      SESSION_STORAGE_KEY,
      JSON.stringify(session),
    );
  });

  it("requires a non-empty session id", () => {
    expect(() => buildLeadFields(validForm, pageUrl, "", "")).toThrow(
      "sessionId is required",
    );
  });
});
