import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  classifyCta,
  resolveCtaId,
  startCtaTracking,
} from "../../docs/js/cta-tracking.js";

const gtagOf = vi.fn();

beforeEach(() => {
  document.body.innerHTML = "";
  gtagOf.mockReset();
  (window as unknown as { gtag: typeof gtagOf }).gtag = gtagOf;
});

describe("classifyCta", () => {
  it.each([
    [
      "mailto link",
      '<a href="mailto:contact@example.com">Email</a>',
      "contact_email",
    ],
    ["tel link", '<a href="tel:+819012345678">Call</a>', "contact_phone"],
    [
      "calendar link",
      '<a href="https://calendar.app.google/example">Book</a>',
      "consultation_booking",
    ],
    [
      "consultation selector",
      '<button data-select-kind="consultation">Consult</button>',
      "consultation_request",
    ],
    [
      "download selector",
      '<button data-select-kind="download">PDF</button>',
      "download_request",
    ],
    [
      "custom id",
      '<a data-cta-id="hero-link" href="#contact">Contact</a>',
      "custom",
    ],
  ])("classifies %s", (_label, markup, kind) => {
    document.body.innerHTML = markup;
    expect(classifyCta(document.body.firstElementChild!)).toEqual({ kind });
  });

  it("classifies a child using its nearest CTA ancestor and excludes plain hash navigation", () => {
    document.body.innerHTML =
      '<a href="#contact"><span id="child">Contact</span></a>';
    expect(classifyCta(document.getElementById("child")!)).toBeNull();

    document.body.innerHTML =
      '<a data-cta-id="ancestor" href="#contact"><span id="child">Contact</span></a>';
    expect(classifyCta(document.getElementById("child")!)).toEqual({
      kind: "custom",
    });
  });
});

describe("resolveCtaId and CTA clicks", () => {
  it("uses explicit ids verbatim and deterministically suffixes duplicate generated ids", () => {
    document.body.innerHTML = `
      <section id="hero">
        <a href="mailto:a@example.com">one</a>
        <a href="mailto:b@example.com">two</a>
      </section>
      <a data-cta-id="exact-value" href="tel:+8190">three</a>
    `;
    const links = [...document.querySelectorAll("a")];
    expect(resolveCtaId(links[0], document)).toBe("hero/contact_email");
    expect(resolveCtaId(links[1], document)).toBe("hero/contact_email-2");
    expect(resolveCtaId(links[2], document)).toBe("exact-value");

    document.body.innerHTML =
      '<button data-select-kind="download">Download</button>';
    expect(resolveCtaId(document.querySelector("button")!, document)).toBe(
      "page/download_request",
    );
  });

  it("tracks only CTA clicks, with only cta_id as the event parameter", () => {
    document.body.innerHTML = `
      <a data-cta-id="hero-email" href="mailto:contact@example.com"><span>Email</span></a>
      <a href="#contact"><span>Navigation</span></a>
    `;
    startCtaTracking(document, window);
    document
      .querySelector("a[data-cta-id]")!
      .firstElementChild!.dispatchEvent(
        new MouseEvent("click", { bubbles: true }),
      );
    document
      .querySelector("a[href='#contact']")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(gtagOf).toHaveBeenCalledTimes(1);
    expect(gtagOf).toHaveBeenCalledWith(
      "event",
      "cta_click",
      expect.objectContaining({
        cta_id: "hero-email",
        transport_type: "beacon",
      }),
    );
    expect(gtagOf.mock.calls[0][2]).toEqual({
      cta_id: "hero-email",
      transport_type: "beacon",
    });
  });
});
