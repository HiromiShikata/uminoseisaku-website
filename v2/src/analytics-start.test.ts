import { beforeEach, describe, expect, it, vi } from "vitest";
import { startAnalytics } from "../../docs/js/analytics.js";

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("startAnalytics", () => {
  it("logs starter failures and continues with the remaining starters", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const incompleteDocument = {
      head: document.head,
      body: document.body,
      createElement: document.createElement.bind(document),
    };

    expect(() => startAnalytics(incompleteDocument, window)).not.toThrow();

    expect(
      document.querySelectorAll('script[src*="clarity.ms/tag/"]'),
    ).toHaveLength(1);
    expect(error).toHaveBeenCalledTimes(2);
    expect(error.mock.calls.every(([value]) => value instanceof Error)).toBe(
      true,
    );
  });

  it("does not log errors with a healthy document", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    startAnalytics(document, window);

    expect(error).not.toHaveBeenCalled();
  });
});
