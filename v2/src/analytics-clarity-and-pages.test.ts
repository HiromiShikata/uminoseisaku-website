import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CLARITY_PROJECT_ID, startClarity } from "../../docs/js/clarity.js";
import { startGa4 } from "../../docs/js/ga4.js";

const docsDirectory = resolve(__dirname, "../../docs");

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("Microsoft Clarity loader", () => {
  it("inserts exactly one async script with the approved project id", () => {
    startClarity(document);
    startClarity(document);
    const scripts = document.querySelectorAll('script[src*="clarity.ms/tag/"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toHaveAttribute(
      "src",
      `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`,
    );
    expect(scripts[0]).toHaveAttribute("async");
  });

  it("defines the window.clarity queue before the tag script runs", () => {
    const win = {} as { clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] } };
    startClarity(document, win as unknown as typeof globalThis);
    expect(typeof win.clarity).toBe("function");
    win.clarity?.("set", "probe", "1");
    expect(win.clarity?.q?.map((args) => Array.from(args))).toEqual([
      ["set", "probe", "1"],
    ]);
  });
});

describe("existing page wiring and events", () => {
  it("keeps the existing GA4 contact, booking and form events unchanged", () => {
    const gtag = vi.fn();
    (window as unknown as { gtag: typeof gtag }).gtag = gtag;
    document.body.innerHTML = `
      <a href="mailto:contact@example.com">Email</a>
      <a href="tel:+8190">Phone</a>
      <a href="https://calendar.app.google/example">Booking</a>
    `;
    startGa4(document, window);
    document.querySelectorAll("a").forEach((link) => link.click());
    expect(
      gtag.mock.calls
        .filter(([command]) => command === "event")
        .map(([, name, params]) => [name, params]),
    ).toEqual([
      [
        "inquiry_contact_click",
        { contact_method: "email", transport_type: "beacon" },
      ],
      [
        "inquiry_contact_click",
        { contact_method: "phone", transport_type: "beacon" },
      ],
      [
        "consultation_booking_click",
        {
          link_url: "https://calendar.app.google/example",
          transport_type: "beacon",
        },
      ],
    ]);
  });

  it("contains the exact Search Console verification content", () => {
    expect(
      readFileSync(
        resolve(docsDirectory, "google8ac6c2c5c02c79f8.html"),
        "utf8",
      ),
    ).toBe("google-site-verification: google8ac6c2c5c02c79f8.html");
  });
});
