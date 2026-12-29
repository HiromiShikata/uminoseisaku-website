import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const docsRoot = resolve(__dirname, "../../_site");
const formScript = readFileSync(
  resolve(docsRoot, "lp-preview/assets/lp-form.js"),
  "utf8",
);
const pagePaths = ["generative-ai", "system-development", "system-renewal"];
const relayUrl =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
const formId = "1FAIpQLScY1DQqqmUwrtQr5STtn8TQttyX6LonBBIgcSl2S7BmIVxdvw";
const acceptedResponse = () =>
  new Response(JSON.stringify({ result: "ok" }), { status: 200 });

function loadPage(pagePath: string): void {
  const html = readFileSync(
    resolve(docsRoot, "lp-preview", pagePath, "index.html"),
    "utf8",
  );
  document.body.innerHTML = html.slice(
    html.indexOf("<body>"),
    html.indexOf("</body>"),
  );
  new Function(formScript)();
}

function fillForm(): void {
  (document.getElementById("company") as HTMLInputElement).value =
    "海野制作株式会社";
  (document.getElementById("name") as HTMLInputElement).value = "山田 太郎";
  (document.getElementById("email") as HTMLInputElement).value =
    "taro@example.com";
  (document.getElementById("message") as HTMLTextAreaElement).value =
    "相談内容";
}

describe("lp preview real page CTAs and failure recovery", () => {
  it.each(pagePaths)(
    "submits consultation after download then every consultation CTA on %s",
    async (pagePath) => {
      const fetchMock = vi.fn((..._args: [string, RequestInit]) =>
        Promise.resolve(acceptedResponse()),
      );
      vi.stubGlobal("fetch", fetchMock);
      try {
        loadPage(pagePath);
        const consultationCtas = [
          ...document.querySelectorAll<HTMLAnchorElement>(
            'a[href="#company"], a[href="#inquiry"]',
          ),
        ].filter(
          (link) => link.getAttribute("data-select-kind") !== "download",
        );
        expect(consultationCtas.length).toBeGreaterThan(0);
        for (const [consultationCtaIndex] of consultationCtas.entries()) {
          let assignedHref = "https://uminoseisaku.com/lp-preview/";
          const testWindow = Object.create(window) as Window;
          Object.defineProperty(testWindow, "location", {
            configurable: true,
            value: {
              get href() {
                return assignedHref;
              },
              set href(value: string) {
                assignedHref = value;
              },
            },
          });
          vi.stubGlobal("window", testWindow);
          loadPage(pagePath);
          const download = document.querySelector<HTMLAnchorElement>(
            'a[data-select-kind="download"]',
          )!;
          const currentConsultationCta = [
            ...document.querySelectorAll<HTMLAnchorElement>(
              'a[href="#company"], a[href="#inquiry"]',
            ),
          ].filter(
            (link) => link.getAttribute("data-select-kind") !== "download",
          )[consultationCtaIndex]!;
          download.click();
          currentConsultationCta.click();
          fillForm();
          document
            .querySelector<HTMLButtonElement>('button[type="submit"]')!
            .click();
          await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
          const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
          expect(body.formId).toBe(formId);
          expect(body.fields["entry.1618221376"]).toBe(
            `consultation ${pagePath}`,
          );
          await vi.waitFor(() =>
            expect(assignedHref).toBe("/lp-preview/thanks/consultation/"),
          );
          fetchMock.mockClear();
        }
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it.each(pagePaths)(
    "submits download after clicking the download CTA on %s",
    async (pagePath) => {
      const fetchMock = vi.fn().mockResolvedValue(acceptedResponse());
      vi.stubGlobal("fetch", fetchMock);
      let assignedHref = "https://uminoseisaku.com/lp-preview/";
      const testWindow = Object.create(window) as Window;
      Object.defineProperty(testWindow, "location", {
        configurable: true,
        value: {
          get href() {
            return assignedHref;
          },
          set href(value: string) {
            assignedHref = value;
          },
        },
      });
      vi.stubGlobal("window", testWindow);
      try {
        loadPage(pagePath);
        document
          .querySelector<HTMLAnchorElement>('a[data-select-kind="download"]')!
          .click();
        fillForm();
        document
          .querySelector<HTMLButtonElement>('button[type="submit"]')!
          .click();
        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
        expect(body.formId).toBe(formId);
        expect(body.fields["entry.1618221376"]).toBe(`download ${pagePath}`);
        await vi.waitFor(() =>
          expect(assignedHref).toBe("/lp-preview/thanks/download/"),
        );
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it("keeps the form on rejection and retries a hung relay request after abort", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<never>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    loadPage("system-renewal");
    fillForm();
    document.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await vi.advanceTimersByTimeAsync(15000);
    await vi.waitFor(() =>
      expect(document.getElementById("form-status")?.textContent).toContain(
        "送信できませんでした",
      ),
    );
    expect(window.location.href).not.toContain("/thanks/");
    expect((document.getElementById("company") as HTMLInputElement).value).toBe(
      "海野制作株式会社",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      relayUrl,
      expect.objectContaining({ method: "POST" }),
    );
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("renders exactly one mailto link after two consecutive failed submits", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockRejectedValueOnce(new TypeError("network down"));
    vi.stubGlobal("fetch", fetchMock);
    try {
      loadPage("system-renewal");
      fillForm();
      const submitButton = document.querySelector<HTMLButtonElement>(
        'button[type="submit"]',
      )!;
      submitButton.click();
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      submitButton.click();
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
      await vi.waitFor(() =>
        expect(
          document.querySelectorAll('#inquiry-form a[href^="mailto:"]'),
        ).toHaveLength(1),
      );
      await new Promise((resolveWait) => setTimeout(resolveWait, 50));
      expect(
        document.querySelectorAll('#inquiry-form a[href^="mailto:"]'),
      ).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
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
    ["relay HTTP error", new Response("", { status: 502 })],
    ["invalid JSON", new Response("invalid", { status: 200 })],
    ["network failure", new TypeError("network down")],
  ])("keeps input and retries after %s", async (_name, failure) => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() =>
        failure instanceof Error
          ? Promise.reject(failure)
          : Promise.resolve(failure),
      )
      .mockResolvedValueOnce(acceptedResponse());
    vi.stubGlobal("fetch", fetchMock);
    let assignedHref = "https://uminoseisaku.com/lp-preview/";
    const testWindow = Object.create(window) as Window;
    Object.defineProperty(testWindow, "location", {
      value: {
        get href() {
          return assignedHref;
        },
        set href(value: string) {
          assignedHref = value;
        },
      },
    });
    vi.stubGlobal("window", testWindow);
    try {
      loadPage("system-renewal");
      fillForm();
      const submitButton = document.querySelector<HTMLButtonElement>(
        'button[type="submit"]',
      )!;
      submitButton.click();
      await vi.waitFor(() =>
        expect(document.getElementById("form-status")?.textContent).toContain(
          "送信できませんでした",
        ),
      );
      expect(assignedHref).not.toContain("/thanks/");
      expect(
        (document.getElementById("company") as HTMLInputElement).value,
      ).toBe("海野制作株式会社");
      expect(submitButton.disabled).toBe(false);
      expect(
        document.querySelector('#inquiry-form a[href^="mailto:"]'),
      ).not.toBeNull();
      submitButton.click();
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
      await vi.waitFor(() =>
        expect(assignedHref).toBe("/lp-preview/thanks/consultation/"),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
