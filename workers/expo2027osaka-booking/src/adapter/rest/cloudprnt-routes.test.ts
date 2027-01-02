import { describe, expect, it } from "vitest";
import { handleCloudPrntRequest } from "./cloudprnt-routes.ts";
import { requestTicketPrint } from "../../usecase/ticket-print.ts";
import { createTestDependencies, fixedNowEpochMilliseconds } from "../../test-support/booking-fixture.ts";

const base = "https://example.test";
const auth = `Basic ${btoa("printer:test-printer-password")}`;
const request = (path: string, init: RequestInit = {}) => new Request(`${base}${path}`, { ...init, headers: { Authorization: auth, ...init.headers } });

const json = (body: unknown): RequestInit => ({ headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("handleCloudPrntRequest", () => {
  it.each([
    { name: "missing credentials", headers: {}, status: 401 },
    { name: "wrong password", headers: { Authorization: `Basic ${btoa("printer:wrong-password")}` }, status: 401 },
  ])("rejects $name with a challenge", async ({ headers, status }) => {
    const { deps } = createTestDependencies();
    const response = await handleCloudPrntRequest(new Request(`${base}/cloudprnt`, { headers: { ...(headers.Authorization === undefined ? {} : { Authorization: headers.Authorization }) } }), deps, fixedNowEpochMilliseconds);
    expect(response.status).toBe(status);
    expect(response.headers.get("WWW-Authenticate")).toBe('Basic realm="cloudprnt"');
  });

  it("returns not-configured when the password is empty", async () => {
    const { deps } = createTestDependencies();
    deps.cloudPrntBasicAuthPassword = "";
    const response = await handleCloudPrntRequest(request("/cloudprnt"), deps, fixedNowEpochMilliseconds);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: "not-configured" });
  });

  it.each([
    { statusCode: "201 Output Paper Taken", ready: true },
    { statusCode: "221 Output Paper Present", ready: false },
  ])("POST reports jobReady=$ready for $statusCode", async ({ statusCode, ready }) => {
    const { deps } = createTestDependencies();
    if (ready) await requestTicketPrint(deps);
    const response = await handleCloudPrntRequest(request("/cloudprnt", { method: "POST", ...json({ printerMAC: "00:11:22:33:44:55", statusCode }) }), deps, fixedNowEpochMilliseconds);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject(ready ? { jobReady: true, mediaTypes: ["image/png"], jobToken: "job-token-1", deleteMethod: "DELETE" } : { jobReady: false });
  });

  it("returns 400 for invalid POST JSON and 405 for an unsupported method", async () => {
    const { deps } = createTestDependencies();
    const invalid = await handleCloudPrntRequest(request("/cloudprnt", { method: "POST", body: "{" }), deps, fixedNowEpochMilliseconds);
    expect(invalid.status).toBe(400);
    await expect(invalid.json()).resolves.toEqual({ error: "invalid-json" });
    expect((await handleCloudPrntRequest(request("/cloudprnt", { method: "PUT" }), deps, fixedNowEpochMilliseconds)).status).toBe(405);
  });

  it("returns a cut-marked PNG and repeats GET without changing its bytes", async () => {
    const { deps } = createTestDependencies();
    const job = await requestTicketPrint(deps);
    const query = `type=image/png&mac=00:11:22:33:44:55&token=${job.jobToken}`;
    const first = await handleCloudPrntRequest(request(`/cloudprnt?${query}`, { method: "GET" }), deps, fixedNowEpochMilliseconds);
    const second = await handleCloudPrntRequest(request(`/cloudprnt?${query}`, { method: "GET" }), deps, fixedNowEpochMilliseconds + 1000);
    expect(first.status).toBe(200);
    expect(first.headers.get("Content-Type")).toBe("image/png");
    expect(first.headers.get("X-Star-Cut")).toBe("full; feed=true");
    expect([...new Uint8Array(await first.arrayBuffer())]).toEqual([...new Uint8Array(await second.arrayBuffer())]);
  });

  it.each([
    { path: "/cloudprnt?type=image/png&mac=x&token=missing", status: 404, body: { error: "not-found" } },
    { path: "/cloudprnt?type=image/png&mac=x", status: 400, body: { error: "invalid-input" } },
  ])("maps GET input $status", async ({ path, status, body }) => {
    const { deps } = createTestDependencies();
    const response = await handleCloudPrntRequest(request(path, { method: "GET" }), deps, fixedNowEpochMilliseconds);
    expect(response.status).toBe(status);
    await expect(response.json()).resolves.toEqual(body);
  });

  it("confirms DELETE and refuses a later GET for the printed job", async () => {
    const { deps } = createTestDependencies();
    const job = await requestTicketPrint(deps);
    const path = `/cloudprnt?type=image/png&mac=x&token=${job.jobToken}`;
    expect((await handleCloudPrntRequest(request(path, { method: "GET" }), deps, fixedNowEpochMilliseconds)).status).toBe(200);
    const deleted = await handleCloudPrntRequest(request(`/cloudprnt?code=200%20OK&token=${job.jobToken}`, { method: "DELETE" }), deps, fixedNowEpochMilliseconds);
    expect(deleted.status).toBe(200);
    await expect(deleted.json()).resolves.toEqual({ ok: true });
    const after = await handleCloudPrntRequest(request(path, { method: "GET" }), deps, fixedNowEpochMilliseconds);
    expect(after.status).toBe(409);
    await expect(after.json()).resolves.toEqual({ error: "not-printable" });
  });

  it("returns 404 for DELETE with an unknown token", async () => {
    const { deps } = createTestDependencies();
    const response = await handleCloudPrntRequest(request("/cloudprnt?code=200%20OK&token=missing", { method: "DELETE" }), deps, fixedNowEpochMilliseconds);
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "not-found" });
  });
});
