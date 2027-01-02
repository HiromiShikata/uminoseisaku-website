import { decode } from "fast-png";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { handleCloudPrntRequest } from "../rest/cloudprnt-routes.ts";
import { handleStaffExitRequest } from "../rest/staff-exit-routes.ts";
import { createTestDependencies, fixedNowEpochMilliseconds } from "../../test-support/booking-fixture.ts";

const base = "https://example.test";
const key = "test-staff-key";
const printerAuth = `Basic ${btoa("printer:test-printer-password")}`;
const rgba = (data: Uint8Array | Uint8ClampedArray | Uint16Array, channels: number): Uint8ClampedArray => {
  const output = new Uint8ClampedArray((data.length / channels) * 4);
  for (let index = 0, pixel = 0; index < data.length; index += channels, pixel += 4) {
    output[pixel] = data[index];
    output[pixel + 1] = data[index + Math.min(1, channels - 1)];
    output[pixel + 2] = data[index + Math.min(2, channels - 1)];
    output[pixel + 3] = channels === 4 ? data[index + 3] : 255;
  }
  return output;
};

const staff = (path: string, init: RequestInit = {}) => handleStaffExitRequest(new Request(`${base}${path}${path.includes("?") ? "&" : "?"}key=${key}`, init), deps, fixedNowEpochMilliseconds);
let deps: ReturnType<typeof createTestDependencies>["deps"];

describe("printer simulator", () => {
  it("prints a staff-requested ticket and reads its QR into the booking URL", async () => {
    const fixture = createTestDependencies();
    deps = fixture.deps;
    const queued = await staff("/api/staff/exit/ticket-prints", { method: "POST" });
    expect(queued.status).toBe(201);
    const queuedJob = await queued.json() as { jobToken: string };
    const printerStatus = await handleCloudPrntRequest(new Request(`${base}/cloudprnt`, { method: "POST", headers: { Authorization: printerAuth, "Content-Type": "application/json" }, body: JSON.stringify({ printerMAC: "00:11:22:33:44:55", statusCode: "201 Output Paper Taken" }) }), deps, fixedNowEpochMilliseconds);
    const ready = await printerStatus.json() as { jobReady: boolean; jobToken: string };
    expect(ready.jobReady).toBe(true);
    expect(ready.jobToken).toBe(queuedJob.jobToken);
    const imageResponse = await handleCloudPrntRequest(new Request(`${base}/cloudprnt?type=image/png&mac=00:11:22:33:44:55&token=${ready.jobToken}`, { headers: { Authorization: printerAuth } }), deps, fixedNowEpochMilliseconds);
    const image = decode(new Uint8Array(await imageResponse.arrayBuffer()));
    const channels = image.data.length / (image.width * image.height);
    const decoded = jsQR(rgba(image.data, channels), image.width, image.height);
    const status = await staff("/api/staff/exit/status");
    const statusData = await status.json() as { recentJobs: Array<{ jobToken: string; ticketCode: string }> };
    const code = statusData.recentJobs.find((job) => job.jobToken === ready.jobToken)?.ticketCode;
    const expectedUrl = `https://uminoseisaku.com/expo2027osaka/book/?ticket=${code}`;
    console.info(decoded?.data);
    expect(decoded?.data).toBe(expectedUrl);
    const confirmed = await handleCloudPrntRequest(new Request(`${base}/cloudprnt?code=200%20OK&token=${ready.jobToken}`, { method: "DELETE", headers: { Authorization: printerAuth } }), deps, fixedNowEpochMilliseconds);
    expect(confirmed.status).toBe(200);
    await expect((await staff("/api/staff/exit/status")).json()).resolves.toMatchObject({ recentJobs: [{ jobToken: ready.jobToken, status: "printed" }] });
  });

  it("does not offer a second ticket while the printer holds the first output", async () => {
    const fixture = createTestDependencies();
    deps = fixture.deps;
    await staff("/api/staff/exit/ticket-prints", { method: "POST" });
    const first = await handleCloudPrntRequest(new Request(`${base}/cloudprnt`, { method: "POST", headers: { Authorization: printerAuth, "Content-Type": "application/json" }, body: JSON.stringify({ printerMAC: "00:11:22:33:44:55", statusCode: "201 Output Paper Taken" }) }), deps, fixedNowEpochMilliseconds);
    const firstData = await first.json() as { jobReady: boolean };
    expect(firstData.jobReady).toBe(true);
    await staff("/api/staff/exit/ticket-prints", { method: "POST" });
    const held = await handleCloudPrntRequest(new Request(`${base}/cloudprnt`, { method: "POST", headers: { Authorization: printerAuth, "Content-Type": "application/json" }, body: JSON.stringify({ printerMAC: "00:11:22:33:44:55", statusCode: "221 Output Paper Present" }) }), deps, fixedNowEpochMilliseconds + 1000);
    expect(await held.json()).toEqual({ jobReady: false });
    const free = await handleCloudPrntRequest(new Request(`${base}/cloudprnt`, { method: "POST", headers: { Authorization: printerAuth, "Content-Type": "application/json" }, body: JSON.stringify({ printerMAC: "00:11:22:33:44:55", statusCode: "201 Output Paper Taken" }) }), deps, fixedNowEpochMilliseconds + 2000);
    const freeData = await free.json() as { jobReady: boolean };
    expect(freeData.jobReady).toBe(true);
  });
});
