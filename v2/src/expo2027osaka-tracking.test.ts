import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  OPEN_VISIBLE_MS,
  TRACKING_ENDPOINT,
  buildTrackingBody,
  companyCodeFromSearch,
  startExpoTracking,
} from "../../docs/expo2027osaka/tracking.js";

type TrackingEnvironment = Parameters<typeof startExpoTracking>[0];

const setVisibility = (visibilityState: DocumentVisibilityState): void => {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: visibilityState,
  });
  document.dispatchEvent(new Event("visibilitychange"));
};

const createEnvironment = (
  search: string,
  fetch: typeof globalThis.fetch = vi.fn().mockResolvedValue({ ok: true }),
): TrackingEnvironment => ({
  document,
  window,
  navigator,
  fetch,
  search,
});

const trackingCallsOf = (fetch: ReturnType<typeof vi.fn>) =>
  fetch.mock.calls.map(([url, options]) => ({
    url,
    body: (options as RequestInit).body,
  }));

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "visible",
  });
  Object.defineProperty(navigator, "sendBeacon", {
    configurable: true,
    value: undefined,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("tracking constants", () => {
  it("exports the Expo 2027 Osaka tracking contract constants", () => {
    expect(TRACKING_ENDPOINT).toBe("https://go.uminoseisaku.com/site-visits");
    expect(OPEN_VISIBLE_MS).toBe(1000);
  });
});

describe("companyCodeFromSearch", () => {
  const cases = [
    { search: "?c=k7m2p", expected: "k7m2p" },
    { search: "?c=a0z9x", expected: "a0z9x" },
    { search: "?c=K7M2P", expected: null },
    { search: "?c=k7m2", expected: null },
    { search: "?c=k7m2pp", expected: null },
    { search: "?c=k7m-p", expected: null },
    { search: "?c=k7m2%20", expected: null },
    { search: "?c=", expected: null },
    { search: "", expected: null },
    { search: "?d=k7m2p", expected: null },
  ];

  it.each(cases)("returns $expected for $search", ({ search, expected }) => {
    expect(companyCodeFromSearch(search)).toBe(expected);
  });
});

describe("buildTrackingBody", () => {
  it.each([
    {
      code: "k7m2p",
      event: "open" as const,
      expected: '{"page":"expo2027osaka","code":"k7m2p","event":"open"}',
    },
    {
      code: null,
      event: "action" as const,
      expected: '{"page":"expo2027osaka","code":null,"event":"action"}',
    },
    {
      code: "k7m2p",
      event: "register" as const,
      expected: '{"page":"expo2027osaka","code":"k7m2p","event":"register"}',
    },
  ])("serializes $event with code $code", ({ code, event, expected }) => {
    expect(buildTrackingBody(code, event)).toBe(expected);
  });
});

describe("startExpoTracking transport", () => {
  it.each([
    {
      name: "sendBeacon",
      sendBeacon: vi.fn().mockReturnValue(true),
      expectedFetchCalls: 0,
    },
    {
      name: "fetch when sendBeacon is missing",
      sendBeacon: undefined,
      expectedFetchCalls: 1,
    },
    {
      name: "fetch when sendBeacon returns false",
      sendBeacon: vi.fn().mockReturnValue(false),
      expectedFetchCalls: 1,
    },
  ])("uses $name for an action event", ({ sendBeacon, expectedFetchCalls }) => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: sendBeacon,
    });

    startExpoTracking(createEnvironment("?c=k7m2p", fetch));
    window.dispatchEvent(new Event("scroll"));

    const body = buildTrackingBody("k7m2p", "action");
    if (sendBeacon) {
      expect(sendBeacon).toHaveBeenCalledWith(TRACKING_ENDPOINT, body);
    }
    expect(fetch).toHaveBeenCalledTimes(expectedFetchCalls);
    if (expectedFetchCalls > 0) {
      expect(fetch).toHaveBeenCalledWith(TRACKING_ENDPOINT, {
        method: "POST",
        body,
        keepalive: true,
      });
    }
  });

  it("does not throw or create an unhandled rejection when either transport fails", async () => {
    const unhandledRejections: unknown[] = [];
    const unhandledRejectionListener = (reason: unknown): void => {
      unhandledRejections.push(reason);
    };
    process.on("unhandledRejection", unhandledRejectionListener);
    try {
      const fetch = vi.fn().mockRejectedValue(new Error("fetch failed"));
      Object.defineProperty(navigator, "sendBeacon", {
        configurable: true,
        value: vi.fn(() => {
          throw new Error("beacon failed");
        }),
      });

      expect(() => {
        startExpoTracking(createEnvironment("?c=k7m2p", fetch));
        window.dispatchEvent(new Event("scroll"));
      }).not.toThrow();
      await Promise.resolve();
      await Promise.resolve();
      expect(unhandledRejections).toEqual([]);
    } finally {
      process.removeListener("unhandledRejection", unhandledRejectionListener);
    }
  });
});

describe("startExpoTracking open event", () => {
  it("waits for 1000 ms of total visibility and sends open once", () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockResolvedValue({ ok: true });

    startExpoTracking(createEnvironment("?c=k7m2p", fetch));
    vi.advanceTimersByTime(999);
    expect(trackingCallsOf(fetch)).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(trackingCallsOf(fetch)).toEqual([
      {
        url: TRACKING_ENDPOINT,
        body: buildTrackingBody("k7m2p", "open"),
      },
    ]);
    vi.advanceTimersByTime(2000);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("pauses the visibility timer while hidden and resumes it when visible", () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockResolvedValue({ ok: true });

    startExpoTracking(createEnvironment("?c=k7m2p", fetch));
    vi.advanceTimersByTime(600);
    setVisibility("hidden");
    vi.advanceTimersByTime(1000);
    expect(fetch).not.toHaveBeenCalled();
    setVisibility("visible");
    vi.advanceTimersByTime(399);
    expect(fetch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("startExpoTracking action event", () => {
  it.each([
    { eventName: "scroll" },
    { eventName: "pointerdown" },
    { eventName: "keydown" },
  ])("sends one action at the first $eventName", ({ eventName }) => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    startExpoTracking(createEnvironment("?c=k7m2p", fetch));

    window.dispatchEvent(new Event(eventName));
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("pointerdown"));
    window.dispatchEvent(new Event("keydown"));

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(TRACKING_ENDPOINT, {
      method: "POST",
      body: buildTrackingBody("k7m2p", "action"),
      keepalive: true,
    });
  });
});

describe("startExpoTracking register event", () => {
  it.each([
    {
      name: "left clicks",
      events: [
        new MouseEvent("click", { button: 0 }),
        new MouseEvent("click", { button: 0 }),
      ],
      expectedCount: 2,
    },
    {
      name: "a middle click",
      events: [new MouseEvent("auxclick", { button: 1 })],
      expectedCount: 1,
    },
  ])("sends one register per $name", ({ events, expectedCount }) => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    const registerButton = document.createElement("button");
    registerButton.setAttribute("data-register", "");
    document.body.append(registerButton);
    startExpoTracking(createEnvironment("?c=k7m2p", fetch));

    for (const event of events) registerButton.dispatchEvent(event);

    expect(fetch).toHaveBeenCalledTimes(expectedCount);
    expect(
      fetch.mock.calls.map(([, options]) => (options as RequestInit).body),
    ).toEqual(
      Array(expectedCount).fill(buildTrackingBody("k7m2p", "register")),
    );
  });
});

describe("startExpoTracking code and side effects", () => {
  it("uses null for an invalid search code on every event", () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    const registerButton = document.createElement("button");
    registerButton.setAttribute("data-register", "");
    document.body.append(registerButton);
    startExpoTracking(createEnvironment("?c=BAD", fetch));

    window.dispatchEvent(new Event("scroll"));
    registerButton.click();

    expect(
      fetch.mock.calls.map(([, options]) => (options as RequestInit).body),
    ).toEqual([
      buildTrackingBody(null, "action"),
      buildTrackingBody(null, "register"),
    ]);
  });

  it("does not navigate or change the DOM", () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    const registerButton = document.createElement("button");
    registerButton.setAttribute("data-register", "");
    document.body.append(registerButton);
    const initialHtml = document.documentElement.outerHTML;
    const initialLocation = window.location.href;

    startExpoTracking(createEnvironment("?c=k7m2p", fetch));
    window.dispatchEvent(new Event("scroll"));
    registerButton.dispatchEvent(new MouseEvent("click", { button: 0 }));

    expect(document.documentElement.outerHTML).toBe(initialHtml);
    expect(window.location.href).toBe(initialLocation);
  });
});

describe("startExpoTracking failure logging", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs a rejected fetch with its event name and keeps the page working", async () => {
    const error = new Error("fetch failed");
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: undefined,
    });
    const fetch = vi.fn().mockRejectedValue(error);

    expect(() => {
      startExpoTracking(createEnvironment("?c=k7m2p", fetch));
      window.dispatchEvent(new Event("scroll"));
    }).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();

    expect(consoleError).toHaveBeenCalledWith(
      "expo2027osaka tracking failed",
      "action",
      error,
    );
  });

  it("logs a throwing beacon with its event name and falls back without throwing", () => {
    const error = new Error("beacon failed");
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: vi.fn(() => {
        throw error;
      }),
    });

    expect(() => {
      startExpoTracking(createEnvironment("?c=k7m2p"));
      window.dispatchEvent(new Event("scroll"));
    }).not.toThrow();

    expect(consoleError).toHaveBeenCalledWith(
      "expo2027osaka tracking failed",
      "action",
      error,
    );
  });
});
