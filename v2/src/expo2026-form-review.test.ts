import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import {
  CLOSES_AT_MS,
  INPUT_ERROR_MESSAGE,
  createSubmitHandler,
} from "../../docs/expo2026/expo-form.js";

const validInput = {
  company: "株式会社テスト",
  name: "山田太郎",
  department: "",
  email: "taro@example.com",
  phone: "",
  consultation: "",
};

type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

const makeHandler = (overrides: {
  input?: Record<string, string>;
  nowMs?: number;
  fetchImpl?: Mock<FetchLike>;
}) => {
  const errorElement = document.createElement("p");
  errorElement.hidden = true;
  const button = document.createElement("button");
  const onAccepted = vi.fn();
  const onClosed = vi.fn();
  const fetchImpl =
    overrides.fetchImpl ??
    vi.fn<FetchLike>(
      async () => new Response(JSON.stringify({ result: "ok" })),
    );
  const handler = createSubmitHandler({
    readInput: () => ({ ...validInput, ...overrides.input }),
    errorElement,
    button,
    fetchImpl,
    onAccepted,
    onClosed,
    nowMs: () => overrides.nowMs ?? CLOSES_AT_MS - 1000,
  });
  const event = { preventDefault: vi.fn() } as unknown as Event;
  return { handler, event, errorElement, fetchImpl, onAccepted, onClosed };
};

describe("expo2026 application form", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    "taro",
    "taro@",
    "@example.com",
    "taro@example",
    "taro @example.com",
  ])("rejects the malformed email %s before sending", async (email) => {
    const { handler, event, errorElement, fetchImpl, onAccepted } = makeHandler(
      {
        input: { email },
      },
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    await handler(event);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(onAccepted).not.toHaveBeenCalled();
    expect(errorElement.hidden).toBe(false);
    expect(errorElement.textContent).toBe(INPUT_ERROR_MESSAGE);
  });

  it("sends a well-formed application", async () => {
    const { handler, event, fetchImpl, onAccepted } = makeHandler({});
    await handler(event);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(onAccepted).toHaveBeenCalledTimes(1);
  });

  it("does not send when the application closed after the page was opened", async () => {
    const { handler, event, fetchImpl, onAccepted, onClosed } = makeHandler({
      nowMs: CLOSES_AT_MS,
    });
    await handler(event);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(onAccepted).not.toHaveBeenCalled();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });
});
