import { describe, expect, it, vi } from "vitest";
import {
  CLOSES_AT_MS,
  createSubmitHandler,
} from "../../docs/expo2026/giveaway/giveaway-form.js";

const validInput = {
  itemName: "品A",
  company: "株式会社テスト",
  name: "山田太郎",
  department: "",
  email: "taro@example.com",
  phone: "0355550199",
  postalCode: "1000001",
  address: "東京都千代田区",
  consent: true,
};

const run = (nowMs: number) => {
  const errorElement = document.createElement("p");
  const fetchImpl = vi.fn(
    async () => new Response(JSON.stringify({ result: "ok" })),
  );
  const onAccepted = vi.fn();
  const onClosed = vi.fn();
  const handler = createSubmitHandler({
    readInput: () => validInput,
    errorElement,
    button: document.createElement("button"),
    fetchImpl,
    onAccepted,
    onClosed,
    nowMs: () => nowMs,
  });
  return {
    send: () => handler({ preventDefault: vi.fn() } as unknown as Event),
    fetchImpl,
    onAccepted,
    onClosed,
  };
};

describe("giveaway entry form deadline", () => {
  it("sends an entry submitted before the deadline", async () => {
    const { send, fetchImpl, onAccepted } = run(CLOSES_AT_MS - 1000);
    await send();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(onAccepted).toHaveBeenCalledTimes(1);
  });

  it("does not send an entry when the form was opened before the deadline and submitted after it", async () => {
    const { send, fetchImpl, onAccepted, onClosed } = run(CLOSES_AT_MS);
    await send();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(onAccepted).not.toHaveBeenCalled();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });
});
