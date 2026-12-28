import { describe, expect, it, vi } from "vitest";
import { recordFormResponseSend } from "../../docs/ma/assets/ma.js";

describe("M&A record form failure recovery", () => {
  it("shows that a rejected request is retryable without losing entered data", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const entries = {
      "entry.1140674140": "山田 太郎",
      "entry.743746535": "taro@example.com",
    };
    await expect(recordFormResponseSend(entries)).rejects.toThrow(
      "network down",
    );
    await expect(recordFormResponseSend(entries)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "POST" });
    expect(
      JSON.parse(String(fetchMock.mock.calls[1][1].body)).fields[
        "entry.1140674140"
      ],
    ).toBe("山田 太郎");
    vi.unstubAllGlobals();
  });

  it("aborts a request that never resolves and exposes the failure for retry", async () => {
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
    const request = recordFormResponseSend({ "entry.1140674140": "山田 太郎" });
    await vi.advanceTimersByTimeAsync(15000);
    await expect(request).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: "POST" }),
    );
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
});
