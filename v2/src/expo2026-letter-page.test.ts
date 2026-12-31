import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VISIT_FORM_RESPONSE_URL } from "../../docs/expo2026/book/book-attribution.js";

const pagePath = resolve(__dirname, "../../_site/expo2026/letter/index.html");
const bookingPage = "https://calendar.app.google/oxiyzAi1M72g1yLk6";
const bookingEmbed =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ27SjuCr2W_VoGMZCCPZsMPjzlXv7yncYmqWY3UO6wjCzR9-UXHsuXB72Vq4ih1IW-ZXadYPaGT?gv=true";

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  delete (window as unknown as { dataLayer?: unknown[] }).dataLayer;
  delete (window as unknown as { gtag?: unknown }).gtag;
  vi.restoreAllMocks();
});

describe("expo letter page", () => {
  it("renders the approved letter copy, booking controls, and page structure", () => {
    const document = new DOMParser().parseFromString(
      readFileSync(pagePath, "utf8"),
      "text/html",
    );
    const hero = document.querySelector("main > section.hero");

    expect(document.title).toBe(
      "AIエージェント博 2026 ブースご来場のお手紙を受け取られた方へ | 海野制作株式会社",
    );
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content,
    ).toBe("noindex");
    expect(
      document.querySelector('img[src="/img/umino-logo-ja.svg"]'),
    ).not.toBeNull();
    expect(
      Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
        .map((link) => link.getAttribute("href"))
        .filter((href) => href && !href.includes("astro-assets")),
    ).toEqual(["../expo.css", "../book/book.css", "letter.css"]);
    expect(hero?.getAttribute("aria-labelledby")).toBe("letter-title");
    expect(hero?.querySelector("h1#letter-title")?.textContent?.trim()).toBe(
      "AIエージェント博 2026 で当社ブースにお越しいただき、お手紙を受け取られた方へ",
    );
    expect(
      Array.from(hero?.querySelectorAll("h1, p") ?? []).map((element) =>
        element.textContent?.trim(),
      ),
    ).toEqual([
      "AIエージェント博 2026 で当社ブースにお越しいただき、お手紙を受け取られた方へ",
      "IT何でも相談サポートの隔週プランを、3か月のご契約で、初月は無料、2か月目と3か月目は月額5万円でご利用いただけます。",
      "通常は月額15万円のプランです。",
      "2週間に1回、1時間のご相談です。相談ごとの内容を共有いただき、貴社の体制に合わせた方法を考え、運用の定着まで伴走します。顧問は助言を行い、作業はお引き受けしません。",
      "初期費用は通常税抜20万円のところ、ブースにお越しいただいた方は0円です。",
      "ご契約の期間は3か月で、短縮と延長はお受けしていません。",
      "お支払いは、翌月分の先払いです。",
      "月末までの内容にご満足いただけなかった場合は、翌月5営業日までのご連絡で、全額を返金します。",
    ]);
    expect(
      document.querySelector("section.booking h2")?.textContent?.trim(),
    ).toBe("ご相談の予約");
    expect(
      document.querySelector("section.booking p")?.textContent?.trim(),
    ).toBe("下の予約欄から、ご都合のよい日時をお選びください。");
    expect(document.querySelector("section#ticket-open")).toBeNull();
    expect(document.querySelector("section#ticket-closed")).toBeNull();
    expect(document.body.textContent).not.toContain("初期費用は20万円です。");

    const iframe = document.querySelector<HTMLIFrameElement>(
      "iframe#booking.booking-iframe",
    );
    const bookingLink = document.querySelector<HTMLAnchorElement>(
      'a[target="_blank"][rel="noopener"]',
    );
    expect(iframe?.getAttribute("src")).toBe(bookingEmbed);
    expect(iframe?.getAttribute("title")).toBe(
      "1時間の無料相談（オンライン）の予約カレンダー",
    );
    expect(bookingLink?.getAttribute("href")).toBe(bookingPage);
    expect(bookingLink?.textContent?.trim()).toBe("別のタブで予約ページを開く");
    expect(
      Array.from(document.querySelectorAll('script[type="module"]')).map(
        (script) => script.getAttribute("src"),
      ),
    ).toEqual(["/js/ga4-init.js", "letter-page.js"]);
  });

  it("records QR visits and sends the page view identity when the page loader executes", async () => {
    const fetchMock = vi.fn((..._args: [RequestInfo | URL, RequestInit?]) =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState(
      {},
      "",
      "/expo2026/letter/?r=shikata&card=card-7&staff=s08",
    );

    vi.resetModules();
    await import("../../docs/expo2026/letter/letter-page.js");

    expect(fetchMock).toHaveBeenCalledWith(
      VISIT_FORM_RESPONSE_URL,
      expect.objectContaining({
        method: "POST",
        mode: "no-cors",
        body: expect.stringContaining("entry.1100877846=shikata"),
      }),
    );
    expect(fetchMock.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({
        body: expect.stringContaining(
          `entry.1692124783=${encodeURIComponent(window.location.href)}`,
        ),
      }),
    );

    const commands = (
      (window as unknown as { dataLayer: unknown[] }).dataLayer ?? []
    ).map((entry) => Array.from(entry as ArrayLike<unknown>));
    expect(commands).toContainEqual([
      "event",
      "qr_scan",
      { card: "card-7", staff: "s08" },
    ]);
    expect(commands).toContainEqual(["config", "G-PJBZK43MYZ"]);
  });
});
