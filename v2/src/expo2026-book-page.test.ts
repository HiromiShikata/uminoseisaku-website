import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const pagePath = resolve(__dirname, "../../_site/expo2026/book/index.html");
const bookingPage = "https://calendar.app.google/kyuVrUq3Kqu7JhfMA";
const bookingEmbed =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ2JY_BeFSP1wVpEW6XIMDxLiMhxh9U8lmga-PgYr6h4-kKUBkZXh_hx_E3vPPBTKhN0MHtFXRGb?gv=true";
const retiredHosts = [
  ["hiromi", ["app", "oint", "let"].join(""), "com"].join("."),
  ["appt", "link"].join("."),
  ["js", ["app", "oint", "let"].join(""), "com"].join("."),
];

describe("expo booking page", () => {
  it("keeps the current title, heading, and deadline copy", () => {
    const document = new DOMParser().parseFromString(
      readFileSync(pagePath, "utf8"),
      "text/html",
    );

    expect(document.title).toBe("IT何でも相談のご予約 | 海野制作株式会社");
    expect(document.querySelector("h1")?.textContent?.trim()).toBe(
      "IT何でも相談サポートの隔週プラン（通常は月額15万円）の1か月無料チケット",
    );
    expect(
      document.querySelector("#ticket-open .deadline")?.textContent?.trim(),
    ).toBe("お申し込みは会期終了（2026年12月16日（水）17:00）まで");
    expect(
      document.querySelector("#ticket-closed .deadline")?.textContent?.trim(),
    ).toBe(
      "1か月無料チケットのお申し込みは、2026年12月16日（水）17:00に終了しました。",
    );
  });

  it("embeds the 60-minute schedule and links to its booking page", () => {
    const document = new DOMParser().parseFromString(
      readFileSync(pagePath, "utf8"),
      "text/html",
    );
    const iframe = document.querySelector<HTMLIFrameElement>(
      "section.booking iframe",
    );
    const bookingLink = Array.from(document.querySelectorAll("a")).find(
      (candidate) => candidate.getAttribute("href") === bookingPage,
    );
    expect(iframe?.getAttribute("src")).toBe(bookingEmbed);
    expect(bookingLink?.getAttribute("href")).toBe(bookingPage);
    for (const element of document.querySelectorAll("link, script, iframe, a"))
      for (const attribute of Array.from(element.attributes))
        for (const host of retiredHosts)
          expect(attribute.value).not.toContain(host);
  });
});
