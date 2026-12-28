import { describe, expect, it, vi } from "vitest";
import { createSurveyChangeHandler } from "../../docs/guide/ai/thanks.js";

const failureSelector = '[data-survey-failure][role="alert"]';

describe("survey failure notices", () => {
  it("keeps the failure of an earlier change when a later change succeeds", async () => {
    document.body.innerHTML = "";
    const fetchMock = vi
      .fn<(...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>>()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      );
    const handler = createSurveyChangeHandler({
      fetchImpl: fetchMock as typeof fetch,
      clock: () => new Date("2026-12-05T00:00:00.000Z"),
      sessionId: "session-1",
      session: null,
      pageUrl: "https://uminoseisaku.com/guide/ai/thanks.html",
      search: "",
    });

    await handler({
      option: "費用の目安が分からない",
      checked: true,
      selectedOptions: ["費用の目安が分からない"],
    });
    await handler({
      option: "導入の進め方が分からない",
      checked: true,
      selectedOptions: ["導入の進め方が分からない"],
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(document.querySelectorAll(failureSelector)).toHaveLength(1);
    const retry = [...document.querySelectorAll("button")].find(
      (button) => button.textContent === "再送",
    );
    expect(retry).toBeDefined();
    retry?.click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock.mock.calls[2][1]?.body).toBe(
      fetchMock.mock.calls[0][1]?.body,
    );
    await vi.waitFor(() =>
      expect(document.querySelector(failureSelector)).toBeNull(),
    );
  });
});
