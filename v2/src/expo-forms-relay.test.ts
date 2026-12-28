import { describe, expect, it, vi } from "vitest";
import {
  ENTRY_IDS as EXPO_ENTRY_IDS,
  INPUT_ERROR_MESSAGE as EXPO_INPUT_ERROR,
  SEND_ERROR_MESSAGE as EXPO_SEND_ERROR,
  createSubmitHandler as createExpoHandler,
} from "../../docs/expo2026/expo-form.js";
import {
  ENTRY_IDS as IT_ENTRY_IDS,
  SEND_ERROR_MESSAGE as IT_SEND_ERROR,
  createSubmitHandler as createItHandler,
} from "../../docs/expo2026/it-support/it-support-form.js";
import {
  SEND_ERROR_MESSAGE as GIVEAWAY_SEND_ERROR,
  createSubmitHandler as createGiveawayHandler,
} from "../../docs/expo2026/giveaway/giveaway-form.js";

const RELAY =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
const EXPO_FORM = "1FAIpQLSe58RBPTWZUY_3lY94S8XwT4yyzF3rI_TOdHAu6ssA2rzZ8KA";
const IT_FORM = "1FAIpQLSfMPiDLqVliod-kbX5Jw8LbiD4jM2Kksi-m_7KwZveDy81JZA";
const GIVEAWAY_FORM =
  "1FAIpQLSdl0GV1mdpZ17eq4AmnKacGBj6NFvYey1UvzmEXchA4_ivBtA";

const relayResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

type Harness = {
  send: () => Promise<void>;
  fetchImpl: ReturnType<typeof vi.fn>;
  onAccepted: ReturnType<typeof vi.fn>;
  errorElement: HTMLElement;
};

const harness = (
  make: (options: Record<string, unknown>) => (event: Event) => Promise<void>,
  readInput: () => unknown,
  response: Response | Error,
  extra: Record<string, unknown> = {},
): Harness => {
  const errorElement = document.createElement("p");
  errorElement.hidden = true;
  const fetchImpl = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response.clone();
  });
  const onAccepted = vi.fn();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const handler = make({
    readInput,
    errorElement,
    button: document.createElement("button"),
    fetchImpl,
    onAccepted,
    onClosed: vi.fn(),
    nowMs: () => Date.parse("2026-12-01T00:00:00Z"),
    ...extra,
  });
  return {
    send: () => handler({ preventDefault: vi.fn() } as unknown as Event),
    fetchImpl,
    onAccepted,
    errorElement,
  };
};

const expoInput = {
  company: "株式会社テスト",
  name: "山田太郎",
  department: "",
  email: "taro@example.com",
  phone: "",
  consultation: "",
};

describe.each([
  {
    label: "expo",
    run: (response: Response | Error) =>
      harness(createExpoHandler as never, () => expoInput, response),
    formId: EXPO_FORM,
    sendError: EXPO_SEND_ERROR,
    fieldKey: EXPO_ENTRY_IDS.company,
  },
])(
  "$label application form via the relay",
  ({ run, formId, sendError, fieldKey }) => {
    it("posts the form id and entry-keyed fields to the relay", async () => {
      const h = run(relayResponse({ result: "ok" }));
      await h.send();
      const [url, init] = h.fetchImpl.mock.calls[0] as unknown as [
        string,
        RequestInit,
      ];
      expect(url).toBe(RELAY);
      const payload = JSON.parse(String(init.body));
      expect(payload.formId).toBe(formId);
      expect(payload.fields[fieldKey]).toBe("株式会社テスト");
      expect(h.onAccepted).toHaveBeenCalledTimes(1);
    });

    it("shows the send error when the relay rejects the submission", async () => {
      const h = run(relayResponse({ result: "error", reason: "bad" }));
      await h.send();
      expect(h.onAccepted).not.toHaveBeenCalled();
      expect(h.errorElement.textContent).toBe(sendError);
    });

    it("shows the send error when the relay responds with an HTTP error", async () => {
      const h = run(relayResponse({ result: "ok" }, 500));
      await h.send();
      expect(h.onAccepted).not.toHaveBeenCalled();
      expect(h.errorElement.textContent).toBe(sendError);
    });

    it("shows the send error when the request fails", async () => {
      const h = run(new TypeError("network down"));
      await h.send();
      expect(h.onAccepted).not.toHaveBeenCalled();
      expect(h.errorElement.textContent).toBe(sendError);
    });
  },
);

describe("it-support application form via the relay", () => {
  const input = {
    company: "株式会社テスト",
    name: "山田太郎",
    email: "taro@example.com",
    phone: "",
    consultation: "",
  };
  it("accepts only a relay result of ok and posts the it-support form id", async () => {
    const h = harness(
      createItHandler as never,
      () => input,
      relayResponse({ result: "ok" }),
    );
    await h.send();
    const [url, init] = h.fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(RELAY);
    expect(JSON.parse(String(init.body)).formId).toBe(IT_FORM);
    expect(JSON.parse(String(init.body)).fields[IT_ENTRY_IDS.company]).toBe(
      "株式会社テスト",
    );
    expect(h.onAccepted).toHaveBeenCalledTimes(1);
  });
  it("shows the send error when the relay does not accept", async () => {
    const h = harness(
      createItHandler as never,
      () => input,
      relayResponse({ result: "error" }),
    );
    await h.send();
    expect(h.onAccepted).not.toHaveBeenCalled();
    expect(h.errorElement.textContent).toBe(IT_SEND_ERROR);
  });
});

describe("giveaway entry form via the relay", () => {
  const input = {
    itemName: "品A",
    company: "株式会社テスト",
    name: "山田太郎",
    department: "",
    email: "taro@example.com",
    phone: "0355550199",
    postalCode: "1000001",
    address: "東京都千代田区",
    consent: true,
  };
  it("accepts only a relay result of ok and posts the giveaway form id", async () => {
    const h = harness(
      createGiveawayHandler as never,
      () => input,
      relayResponse({ result: "ok" }),
    );
    await h.send();
    const [url, init] = h.fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(RELAY);
    const payload = JSON.parse(String(init.body));
    expect(payload.formId).toBe(GIVEAWAY_FORM);
    expect(payload.fields["entry.868598468"]).toBe("株式会社テスト");
    expect(h.onAccepted).toHaveBeenCalledTimes(1);
  });
  it("shows the send error when the relay does not accept", async () => {
    const h = harness(
      createGiveawayHandler as never,
      () => input,
      relayResponse({ result: "error" }),
    );
    await h.send();
    expect(h.onAccepted).not.toHaveBeenCalled();
    expect(h.errorElement.textContent).toBe(GIVEAWAY_SEND_ERROR);
  });
});
