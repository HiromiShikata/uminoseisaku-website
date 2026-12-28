import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const formScriptPath = resolve(
  __dirname,
  "../../docs/lp-preview/assets/lp-form.js",
);
const relayUrl =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
const formId = "1FAIpQLScY1DQqqmUwrtQr5STtn8TQttyX6LonBBIgcSl2S7BmIVxdvw";
const acceptedResponse = () =>
  new Response(JSON.stringify({ result: "ok" }), { status: 200 });
const entries = {
  kind: "entry.1618221376",
  name: "entry.287201480",
  company: "entry.406928195",
  email: "entry.1780946763",
  message: "entry.721831446",
};
const networkErrorText =
  "送信できませんでした。時間をおいて再度お試しいただくか、info@uminoseisaku.com までご連絡ください。";
const formHtml = (pageSlug: string): string =>
  `<form id="inquiry-form" method="post" data-page-slug="${pageSlug}" novalidate><input id="company" name="company" required><input id="name" name="name" required><input id="email" name="email" type="email" required><textarea id="message" name="message"></textarea><input type="radio" name="kind" value="consultation" checked><input type="radio" name="kind" value="download"><button type="submit">送信</button><p id="form-status"></p><p id="name-error" hidden></p><p id="company-error" hidden></p><p id="email-error" hidden></p><p id="message-error" hidden></p></form>`;
const valid = {
  name: "テスト",
  company: "海野制作株式会社",
  email: "test@example.com",
  message: "相談内容",
};
const fill = (values: Partial<typeof valid>): void => {
  for (const [id, value] of Object.entries({ ...valid, ...values }))
    (
      document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement
    ).value = value;
};
const runScript = (): void =>
  new Function(readFileSync(formScriptPath, "utf8"))();

describe("shared form script contract", () => {
  it("keeps the approved endpoint, entries, and redirects", () => {
    const source = readFileSync(formScriptPath, "utf8");
    for (const value of [
      relayUrl,
      formId,
      ...Object.values(entries),
      "/lp-preview/thanks/consultation/",
      "/lp-preview/thanks/download/",
    ])
      expect(source).toContain(value);
  });
});

describe("shared form script with radio kinds", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn(() => Promise.resolve(acceptedResponse()));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it.each([
    ["consultation", "system-development", false],
    ["download", "generative-ai", true],
  ])(
    "submits the checked %s kind for %s when no submitter value exists",
    async (kind, slug, selectDownload) => {
      document.body.innerHTML = formHtml(slug);
      if (selectDownload)
        document.querySelectorAll<HTMLInputElement>(
          'input[name="kind"]',
        )[1].checked = true;
      runScript();
      fill({ message: "" });
      document
        .querySelector("form")
        ?.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        );
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      const body = JSON.parse(
        String((fetchMock.mock.calls[0][1] as RequestInit).body),
      );
      expect(body.formId).toBe(formId);
      expect(body.fields[entries.kind]).toBe(`${kind} ${slug}`);
      expect(body.fields[entries.name]).toBe(valid.name);
      expect(body.fields[entries.company]).toBe(valid.company);
      expect(body.fields[entries.email]).toBe(valid.email);
      expect(body.fields[entries.message]).toBe("");
    },
  );

  it.each([
    ["name", { name: "" }],
    ["company", { company: " " }],
    ["email", { email: "bad" }],
  ] as const)("blocks an empty or invalid %s field", (field, values) => {
    document.body.innerHTML = formHtml("system-development");
    runScript();
    fill(values);
    document
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
      document.getElementById(`${field}-error`)?.hasAttribute("hidden"),
    ).toBe(false);
  });

  it("keeps the network error text", async () => {
    fetchMock.mockImplementationOnce(() =>
      Promise.reject(new TypeError("network")),
    );
    document.body.innerHTML = formHtml("system-development");
    runScript();
    fill({});
    document
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(document.getElementById("form-status")?.textContent).toBe(
        networkErrorText,
      ),
    );
  });
});
