import { describe, expect, it, vi } from "vitest";
import {
  INPUT_ERROR_MESSAGE,
  createSubmitHandler,
} from "../../docs/expo2026/it-support/it-support-form.js";

const validInput = {
  company: "株式会社テスト",
  name: "山田太郎",
  email: "taro@example.com",
  phone: "",
  consultation: "",
};

const run = async (email: string) => {
  const errorElement = document.createElement("p");
  errorElement.hidden = true;
  const fetchImpl = vi.fn(
    async () => new Response(JSON.stringify({ result: "ok" })),
  );
  const onAccepted = vi.fn();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const handler = createSubmitHandler({
    readInput: () => ({ ...validInput, email }),
    errorElement,
    button: document.createElement("button"),
    fetchImpl,
    onAccepted,
    onClosed: vi.fn(),
    nowMs: () => Date.parse("2026-12-01T00:00:00Z"),
  });
  await handler({ preventDefault: vi.fn() } as unknown as Event);
  return { errorElement, fetchImpl, onAccepted };
};

describe("it-support application form email check", () => {
  it.each([
    "taro",
    "taro@",
    "@example.com",
    "taro@example",
    "taro @example.com",
  ])("rejects the malformed email %s before sending", async (email) => {
    const { errorElement, fetchImpl, onAccepted } = await run(email);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(onAccepted).not.toHaveBeenCalled();
    expect(errorElement.textContent).toBe(INPUT_ERROR_MESSAGE);
  });

  it("sends a well-formed email", async () => {
    const { fetchImpl, onAccepted } = await run("taro@example.com");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(onAccepted).toHaveBeenCalledTimes(1);
  });
});
