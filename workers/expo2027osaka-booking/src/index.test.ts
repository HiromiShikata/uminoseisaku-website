import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({
  DurableObject: class {
    constructor(_ctx: unknown, _env: unknown) {}
  },
}));

const { default: worker } = await import("./index.ts");
type WorkerEnv = Parameters<typeof worker.fetch>[1];

const reservationNamespaceReturningOk = {
  idFromName: () => "object-id",
  get: () => ({ fetch: async () => new Response("{}", { status: 200 }) }),
} as unknown as DurableObjectNamespace;

const envWith = (overrides: Partial<Record<string, string>>): WorkerEnv =>
  ({
    EXPO_RESERVATION_OBJECT: reservationNamespaceReturningOk,
    TICKET_SIGNING_KEY: "signing-key-for-test",
    CORS_ALLOWED_ORIGINS: "https://uminoseisaku.com",
    INTERVIEW_HOST_CALENDAR_IDS: "host-a@example.com",
    INTERVIEW_EVENT_CALENDAR_ID: "event-calendar@example.com",
    INTERVIEW_HOST_EMAILS: "host-a@example.com",
    ...overrides,
  }) as unknown as WorkerEnv;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("worker fetch handler with interview variables missing", () => {
  it.each(["INTERVIEW_HOST_CALENDAR_IDS", "INTERVIEW_EVENT_CALENDAR_ID", "INTERVIEW_HOST_EMAILS"])(
    "answers 503 and logs %s when it is empty",
    async (name) => {
      const logged: string[] = [];
      vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
        logged.push(args.map(String).join(" "));
      });
      const response = await worker.fetch(
        new Request("https://booking.example.test/"),
        envWith({ [name]: "" }),
      );
      expect(response.status).toBe(503);
      expect(logged.join("\n")).toContain(name);
    },
  );
});

describe("worker CORS for the configured origins", () => {
  const configuredOrigins = (
    JSON.parse(readFileSync(new URL("../wrangler.jsonc", import.meta.url).pathname, "utf8")) as {
      vars: { CORS_ALLOWED_ORIGINS: string };
    }
  ).vars.CORS_ALLOWED_ORIGINS;

  it("committed configuration contains only the public website origin", () => {
    expect(configuredOrigins).toBe("https://uminoseisaku.com");
  });

  it.each([
    { origin: "https://uminoseisaku.com", allowed: true },
    { origin: "https://preview.example.com", allowed: false },
  ])("answers the GET reservation read with the CORS origin for $origin when allowed=$allowed", async ({ origin, allowed }) => {
    const response = await worker.fetch(
      new Request("https://booking.example.test/api/expo-reservations", { headers: { Origin: origin } }),
      envWith({ CORS_ALLOWED_ORIGINS: configuredOrigins }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(allowed ? origin : null);
    expect(await response.text()).toBe("{}");
  });
});
