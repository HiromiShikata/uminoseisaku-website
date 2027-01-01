import { beforeEach, describe, expect, it } from "vitest";
import { disableGa4, trackFormSubmit } from "../../docs/js/ga4.js";
import { shouldTrackVisitor } from "../../docs/js/analytics-gate.js";

type FakeWindow = {
  location: { hostname: string };
  navigator: { webdriver?: boolean };
  dataLayer?: unknown[];
  gtag?: unknown;
  uminoGa4?: { trackFormSubmit: (name: string) => void };
};

const fakeWindow = (hostname: string, webdriver?: boolean): FakeWindow => ({
  location: { hostname },
  navigator: { webdriver },
});

describe("shouldTrackVisitor", () => {
  it("tracks the production host for a normal browser", () => {
    expect(shouldTrackVisitor(fakeWindow("uminoseisaku.com", false))).toBe(
      true,
    );
  });

  it("tracks the production host when navigator.webdriver is not reported", () => {
    expect(shouldTrackVisitor(fakeWindow("uminoseisaku.com", undefined))).toBe(
      true,
    );
  });

  it("does not track an automated browser on the production host", () => {
    expect(shouldTrackVisitor(fakeWindow("uminoseisaku.com", true))).toBe(
      false,
    );
  });

  it("does not track a normal browser on localhost", () => {
    expect(shouldTrackVisitor(fakeWindow("localhost", false))).toBe(false);
  });

  it("does not track a normal browser on 127.0.0.1", () => {
    expect(shouldTrackVisitor(fakeWindow("127.0.0.1", false))).toBe(false);
  });

  it("does not track the www host or a look-alike host", () => {
    expect(shouldTrackVisitor(fakeWindow("www.uminoseisaku.com", false))).toBe(
      false,
    );
    expect(
      shouldTrackVisitor(fakeWindow("uminoseisaku.com.example.net", false)),
    ).toBe(false);
  });
});

describe("disableGa4", () => {
  let win: FakeWindow;

  beforeEach(() => {
    win = fakeWindow("localhost", true);
  });

  it("installs a no-op form tracker that queues nothing", () => {
    disableGa4(win as unknown as Window);

    expect(() => win.uminoGa4?.trackFormSubmit("lp-preview")).not.toThrow();
    expect(win.dataLayer).toBeUndefined();
    expect(win.gtag).toBeUndefined();
  });

  it("makes direct form tracking a no-op as well", () => {
    disableGa4(win as unknown as Window);

    trackFormSubmit(win as unknown as Window, "data-analysis-inquiry");

    expect(win.dataLayer).toBeUndefined();
    expect(win.gtag).toBeUndefined();
  });
});
