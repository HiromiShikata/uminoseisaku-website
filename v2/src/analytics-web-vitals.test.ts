import { beforeEach, describe, expect, it, vi } from "vitest";
import { startWebVitalsTracking } from "../../docs/js/web-vitals-tracking.js";
import {
  onCLS,
  onINP,
  onLCP,
} from "../../docs/js/vendor/web-vitals/web-vitals.js";

vi.mock("../../docs/js/vendor/web-vitals/web-vitals.js", () => ({
  onCLS: vi.fn(),
  onINP: vi.fn(),
  onLCP: vi.fn(),
}));

const gtagOf = vi.fn();

beforeEach(() => {
  gtagOf.mockReset();
  (window as unknown as { gtag: typeof gtagOf }).gtag = gtagOf;
  vi.mocked(onLCP).mockReset();
  vi.mocked(onINP).mockReset();
  vi.mocked(onCLS).mockReset();
});

describe("web vitals tracking", () => {
  it("registers LCP, INP and CLS callbacks and reports rated values in GA4 units", () => {
    startWebVitalsTracking(window);
    expect(onLCP).toHaveBeenCalledTimes(1);
    expect(onINP).toHaveBeenCalledTimes(1);
    expect(onCLS).toHaveBeenCalledTimes(1);

    vi.mocked(onLCP).mock.calls[0][0]({ rating: "good", value: 123.6 });
    vi.mocked(onINP).mock.calls[0][0]({
      rating: "needs-improvement",
      value: 456.4,
    });
    vi.mocked(onCLS).mock.calls[0][0]({ rating: "poor", value: 0.2349 });

    expect(gtagOf.mock.calls).toEqual([
      [
        "event",
        "LCP",
        { metric_rating: "good", value: 124, transport_type: "beacon" },
      ],
      [
        "event",
        "INP",
        {
          metric_rating: "needs-improvement",
          value: 456,
          transport_type: "beacon",
        },
      ],
      [
        "event",
        "CLS",
        { metric_rating: "poor", value: 235, transport_type: "beacon" },
      ],
    ]);
  });
});
