import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  FORM_ID,
  RELAY_URL,
  buildLeadFields,
  createSubmitHandler,
  postLead,
} from "../../docs/guide/ai/lead-form.js";

const lead = {
  company: "テスト株式会社",
  name: "山田太郎",
  email: "taro@example.com",
  consent: true,
};
const pageUrl = "https://uminoseisaku.com/guide/ai/";
const sessionId = "session-123";
const accepted = () =>
  new Response(JSON.stringify({ result: "ok" }), { status: 200 });

function formFrom(
  values: Pick<typeof lead, "company" | "name" | "email">,
  consent = true,
) {
  const form = document.createElement("form");
  for (const [name, value] of Object.entries(values)) {
    const input = document.createElement("input");
    input.name = name;
    input.value = value;
    form.append(input);
  }
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.name = "consent";
  checkbox.checked = consent;
  form.append(checkbox);
  document.body.append(form);
  return form;
}

describe("AI guide lead form", () => {
  it("requires only company, name, email, and consent", () => {
    const fields = buildLeadFields(lead, pageUrl, "", sessionId);
    expect(fields).toEqual(
      expect.objectContaining({
        "entry.1543122455": lead.company,
        "entry.1130678986": lead.name,
        "entry.1860007695": lead.email,
        "entry.944390555": "同意します",
      }),
    );
    expect(Object.keys(fields)).not.toContain("entry.980930095");
    expect(Object.keys(fields)).not.toContain("entry.709612129");
    expect(Object.keys(fields)).not.toContain("entry.1794049907");
  });

  it.each([
    ["company", ""],
    ["name", "   "],
    ["email", ""],
  ])("rejects an empty %s", (field, value) => {
    expect(() =>
      buildLeadFields({ ...lead, [field]: value }, pageUrl, "", sessionId),
    ).toThrow(field);
  });

  it("posts text/plain JSON to the submissions relay without a preflight", async () => {
    const fetchMock = vi.fn().mockResolvedValue(accepted());
    await postLead(
      buildLeadFields(lead, pageUrl, "", sessionId),
      fetchMock as typeof fetch,
    );
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RELAY_URL);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("content-type")).toBe(
      "text/plain;charset=UTF-8",
    );
    expect(JSON.parse(String(init.body))).toEqual(
      expect.objectContaining({ formId: FORM_ID }),
    );
  });

  it("prefetches consultation slots on page load and stores the result with a fetch time", async () => {
    const module = await import("../../docs/guide/ai/lead-form.js");
    expect(module).toHaveProperty("prefetchConsultationSlots");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ status: 200, slots: [] })),
      );
    const storage = { setItem: vi.fn() };
    await (
      module as typeof module & { prefetchConsultationSlots: Function }
    ).prefetchConsultationSlots(fetchMock, storage);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("?path=consultation-slots"),
      expect.objectContaining({ method: "GET" }),
    );
    expect(storage.setItem).toHaveBeenCalledWith(
      expect.any(String),
      expect.stringContaining("fetchedAt"),
    );
  });

  it("submits the three lead values, stores the session, and redirects", async () => {
    const form = formFrom(lead);
    const button = document.createElement("button");
    const error = document.createElement("p");
    const assign = vi.fn();
    const storage = { setItem: vi.fn() };
    const handler = createSubmitHandler({
      form,
      errorElement: error,
      button,
      fetchImpl: vi.fn().mockResolvedValue(accepted()),
      storage,
      cryptoImpl: { randomUUID: () => sessionId },
      location: {
        origin: "https://uminoseisaku.com",
        pathname: "/guide/ai/",
        search: "",
        assign,
      },
    });
    await handler({ preventDefault() {} });
    expect(assign).toHaveBeenCalledWith("thanks.html");
    expect(JSON.parse(storage.setItem.mock.calls[0][1])).toEqual(
      expect.objectContaining(lead),
    );
    expect(JSON.parse(storage.setItem.mock.calls[0][1])).not.toHaveProperty(
      "title",
    );
    expect(JSON.parse(storage.setItem.mock.calls[0][1])).not.toHaveProperty(
      "employees",
    );
    expect(JSON.parse(storage.setItem.mock.calls[0][1])).not.toHaveProperty(
      "pain",
    );
  });

  it("returns the bookingToken from an accepted lead response", async () => {
    const token = "token-from-relay-0123456789abcdef";
    const result = await postLead(
      buildLeadFields(lead, pageUrl, "", sessionId),
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ result: "ok", bookingToken: token }), {
            status: 200,
          }),
        ) as typeof fetch,
    );
    expect(result).toBe(token);
  });

  it("stores the bookingToken with the session and null when the relay gives none", async () => {
    const withToken = { setItem: vi.fn() };
    const handlerFor = (
      storage: { setItem: ReturnType<typeof vi.fn> },
      body: unknown,
    ) =>
      createSubmitHandler({
        form: formFrom(lead),
        errorElement: document.createElement("p"),
        button: document.createElement("button"),
        fetchImpl: vi
          .fn()
          .mockResolvedValue(
            new Response(JSON.stringify(body), { status: 200 }),
          ),
        storage,
        cryptoImpl: { randomUUID: () => sessionId },
        location: {
          origin: "https://uminoseisaku.com",
          pathname: "/guide/ai/",
          search: "",
          assign: vi.fn(),
        },
      });
    await handlerFor(withToken, { result: "ok", bookingToken: "token-abc" })({
      preventDefault() {},
    });
    expect(JSON.parse(withToken.setItem.mock.calls[0][1])).toEqual(
      expect.objectContaining({ bookingToken: "token-abc" }),
    );
    const repeated = { setItem: vi.fn() };
    await handlerFor(repeated, { result: "ok" })({ preventDefault() {} });
    expect(JSON.parse(repeated.setItem.mock.calls[0][1])).toEqual(
      expect.objectContaining({ bookingToken: null }),
    );
  });
});

describe("AI guide lead page document", () => {
  it("has the required first-screen controls, no top menu, and no external link except the consent privacy policy link", () => {
    const html = readFileSync(
      resolve(__dirname, "../../_site/guide/ai/index.html"),
      "utf8",
    );
    const parsed = new DOMParser().parseFromString(html, "text/html");
    expect(parsed.querySelector("#company")).not.toBeNull();
    expect(parsed.querySelector("#name")).not.toBeNull();
    expect(parsed.querySelector("#email")).not.toBeNull();
    expect(parsed.querySelector("#consent")).not.toBeNull();
    expect(parsed.querySelector("#lead-submit")).not.toBeNull();
    expect(parsed.querySelectorAll(".guide-form input[required]")).toHaveLength(
      4,
    );
    expect(parsed.querySelector("#title, #employees, #pain")).toBeNull();
    expect(parsed.querySelector("nav")).toBeNull();
    expect(
      [...parsed.querySelectorAll("a")].filter((link) =>
        link.closest("header"),
      ),
    ).toHaveLength(0);
    expect(parsed.querySelectorAll("header nav, header a")).toHaveLength(0);
    expect(parsed.querySelectorAll("footer a")).toHaveLength(0);
    const externalLinks = [...parsed.querySelectorAll("a")].filter((link) => {
      const href = link.getAttribute("href") ?? "";
      return (
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("//")
      );
    });
    expect(
      externalLinks.every((link) =>
        link.getAttribute("href")?.includes("privacypolicy"),
      ),
    ).toBe(true);
    expect(
      externalLinks.every(
        (link) => link.closest(".consent") || link.closest(".company-info"),
      ),
    ).toBe(true);
  });
});
