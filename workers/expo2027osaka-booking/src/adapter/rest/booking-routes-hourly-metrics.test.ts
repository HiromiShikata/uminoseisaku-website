import { describe, expect, it } from "vitest";
import { createTestDependencies } from "../../test-support/booking-fixture.ts";
import type { BookingDependencies } from "../../usecase/booking-dependencies.ts";
import { handleBookingRequest } from "./booking-routes.ts";

const url = "https://booking.example.com/api/expo-reservations/hourly-metrics";

const requestWithKey = (key: string | null): Request =>
  new Request(url, key === null ? {} : { headers: { "X-Metrics-Key": key } });

describe("GET /api/expo-reservations/hourly-metrics key gate", () => {
  it.each([
    { name: "key not configured answers 503", configured: undefined, presented: "anything", status: 503, error: "not-configured" },
    { name: "empty configured key answers 503", configured: "", presented: "", status: 503, error: "not-configured" },
    { name: "missing header answers 403", configured: "read-key-1", presented: null, status: 403, error: "invalid-key" },
    { name: "wrong key answers 403", configured: "read-key-1", presented: "read-key-2", status: 403, error: "invalid-key" },
  ])("$name", async ({ configured, presented, status, error }) => {
    const { deps } = createTestDependencies();
    const withKey: BookingDependencies = { ...deps, hourlyMetricsReadKey: configured };
    const response = await handleBookingRequest(requestWithKey(presented), withKey);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
  });

  it("the correct key answers 200 with hour rows and no personal or company fields", async () => {
    const { deps } = createTestDependencies();
    const withKey: BookingDependencies = { ...deps, hourlyMetricsReadKey: "read-key-1" };
    const response = await handleBookingRequest(requestWithKey("read-key-1"), withKey);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { hours: unknown[]; generatedAtIso: string };
    expect(Array.isArray(body.hours)).toBe(true);
    const serialized = JSON.stringify(body);
    expect(serialized).not.toMatch(/email|companyName|personName|applicantSlug|ticketCode/);
  });
});
