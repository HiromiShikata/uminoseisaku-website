import { decode } from "fast-png";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { handleStaffExitRequest } from "./staff-exit-routes.ts";
import { createTestDependencies, fixedNowEpochMilliseconds } from "../../test-support/booking-fixture.ts";
import { verifyTicketCode } from "../../domain/ticket-code.ts";
import { ticketBookingUrl, ticketValidSeconds } from "../../domain/ticket-print-job.ts";

const base = "https://example.test";
const key = "test-staff-key";
const route = (path: string, init: RequestInit = {}) => new Request(`${base}${path}`, init);
const keyed = (path: string) => `${path}${path.includes("?") ? "&" : "?"}key=${key}`;

const call = (path: string, deps: Parameters<typeof handleStaffExitRequest>[1], init: RequestInit = {}) => handleStaffExitRequest(route(path, init), deps, fixedNowEpochMilliseconds);

describe("handleStaffExitRequest", () => {
  it.each([
    { name: "missing key", path: "/staff/exit", status: 403 },
    { name: "wrong key", path: "/staff/exit?key=wrong", status: 403 },
  ])("returns forbidden for $name", async ({ path, status }) => {
    const { deps } = createTestDependencies();
    const response = await call(path, deps);
    expect(response.status).toBe(status);
    await expect(response.json()).resolves.toEqual({ error: "forbidden" });
  });

  it("returns not-configured when the staff key is empty", async () => {
    const { deps } = createTestDependencies();
    deps.staffAccessKey = "";
    const response = await call("/staff/exit", deps);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: "not-configured" });
  });

  it("serves the staff page and queues a ticket", async () => {
    const { deps } = createTestDependencies();
    const page = await call(keyed("/staff/exit"), deps);
    expect(page.status).toBe(200);
    expect(page.headers.get("Content-Type")).toContain("text/html");
    expect(await page.text()).toMatch(/\S/);
    const queued = await call(keyed("/api/staff/exit/ticket-prints"), deps, { method: "POST" });
    expect(queued.status).toBe(201);
    await expect(queued.json()).resolves.toMatchObject({ jobToken: "job-token-1", status: "queued" });
  });

  it("returns status data with the staff message and handles message length boundaries", async () => {
    const { deps } = createTestDependencies();
    const saved = await call(keyed("/api/staff/exit/message"), deps, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: ` ${"a".repeat(60)} ` }) });
    expect(saved.status).toBe(200);
    await expect(saved.json()).resolves.toEqual({ message: "a".repeat(60) });
    const status = await call(keyed("/api/staff/exit/status"), deps);
    expect(status.status).toBe(200);
    await expect(status.json()).resolves.toMatchObject({ exitStaffMessage: "a".repeat(60), queuedCount: 0, recentJobs: [] });
    const tooLong = await call(keyed("/api/staff/exit/message"), deps, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "b".repeat(61) }) });
    expect(tooLong.status).toBe(400);
    await expect(tooLong.json()).resolves.toEqual({ error: "message-too-long" });
  });

  it("returns 404 for an unrelated path", async () => {
    const { deps } = createTestDependencies();
    const response = await call(keyed("/api/other"), deps);
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "not-found" });
  });
});

it("returns the exit screen in status data while preserving existing status fields", async () => {
  const { deps, store } = createTestDependencies();
  store.recordTicketFirstEvent({ hourIso: "2027-01-13T00:00:00.000Z", kind: "printed", ticketCode: "ticket-printed" });
  store.recordTicketFirstEvent({ hourIso: "2027-01-13T00:00:00.000Z", kind: "qr-opened", ticketCode: "ticket-qr" });
  const response = await call(keyed("/api/staff/exit/status"), deps);

  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toMatchObject({
    printerLastPollEpochMilliseconds: null,
    printerLastStatusCode: null,
    printerHoldsPaper: false,
    queuedCount: 0,
    recentJobs: [],
    failedCount: 0,
    exitStaffMessage: "",
    screen: {
      generatedAtIso: "2027-01-13T00:00:00.000Z",
      hours: {
        current: { hourIso: "2027-01-13T00:00:00.000Z", printed: 1, qrOpened: 1, reserved: 0 },
        previous: { hourIso: "2027-01-12T23:00:00.000Z", printed: 0, qrOpened: 0, reserved: 0 },
      },
      printerResponding: false,
      printerLastStatusCode: null,
      exitStaffMessage: "",
    },
  });
});

describe("POST /api/staff/exit/screen-tickets", () => {
  const screenTicketPath = "/api/staff/exit/screen-tickets";

  it("returns a QR image whose text is the booking URL of a newly issued ticket, with its expiry, while no printer is polling", async () => {
    const { deps } = createTestDependencies();
    const response = await call(keyed(screenTicketPath), deps, { method: "POST" });
    expect(response.status).toBe(201);
    const body = (await response.json()) as { qrPngDataUrl: string; expiresAtEpochSeconds: number };
    const issuedAtEpochSeconds = Math.floor(fixedNowEpochMilliseconds / 1000);
    expect(body.expiresAtEpochSeconds).toBe(issuedAtEpochSeconds + ticketValidSeconds);
    const prefix = "data:image/png;base64,";
    expect(body.qrPngDataUrl.startsWith(prefix)).toBe(true);
    const image = decode(Uint8Array.from(Buffer.from(body.qrPngDataUrl.slice(prefix.length), "base64")));
    const decoded = jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data ?? "";
    const bookingUrlPrefix = ticketBookingUrl("");
    expect(decoded.startsWith(bookingUrlPrefix)).toBe(true);
    await expect(verifyTicketCode(decoded.slice(bookingUrlPrefix.length), deps.ticketSigningKey)).resolves.toMatchObject({ issuedAtEpochSeconds });
  });

  it("refuses a request without the staff key", async () => {
    const { deps } = createTestDependencies();
    const response = await call(screenTicketPath, deps, { method: "POST" });
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "forbidden" });
  });

  it("returns serial exhaustion without QR data", async () => {
    const { deps } = createTestDependencies();
    deps.store = { ...deps.store, allocateTicketSerial: () => null };
    const response = await call(keyed(screenTicketPath), deps, { method: "POST" });
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body).toEqual({ error: "serial-exhausted" });
    expect(body).not.toHaveProperty("qrPngDataUrl");
  });
});
