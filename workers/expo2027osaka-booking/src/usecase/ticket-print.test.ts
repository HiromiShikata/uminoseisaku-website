import { describe, expect, it } from "vitest";
import { verifyTicketCode } from "../domain/ticket-code.ts";
import {
  confirmTicketPrintJob,
  fetchTicketPrintJob,
  getExitStaffMessage,
  getTicketPrintStatus,
  pollTicketPrinter,
  requestTicketPrint,
  setExitStaffMessage,
} from "./ticket-print.ts";
import { createTestDependencies, fixedNowEpochMilliseconds } from "../test-support/booking-fixture.ts";

describe("ticket print usecases", () => {
  it("enqueues a queued job with a fixture-generated token", async () => {
    const { deps } = createTestDependencies();
    await expect(requestTicketPrint(deps)).resolves.toMatchObject({ jobToken: "job-token-1", status: "queued" });
  });

  it.each([
    { printerStatusCode: "221 Output Paper Present", expected: { jobReady: false } },
    { printerStatusCode: "201 Output Paper Taken", expected: { jobReady: true, jobToken: "job-token-1" } },
    { printerStatusCode: "200 OK", expected: { jobReady: true, jobToken: "job-token-1" } },
  ])("offers a queued job according to paper status $printerStatusCode", async ({ printerStatusCode, expected }) => {
    const { deps } = createTestDependencies();
    await requestTicketPrint(deps);
    await expect(pollTicketPrinter(deps, { printerMac: "00:11:22:33:44:55", printerStatusCode, nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toEqual(expected);
  });

  it("offers the same token on repeated polls before fetch", async () => {
    const { deps } = createTestDependencies();
    await requestTicketPrint(deps);
    const input = { printerMac: "00:11:22:33:44:55", printerStatusCode: "200 OK", nowEpochMilliseconds: fixedNowEpochMilliseconds };
    await expect(pollTicketPrinter(deps, input)).resolves.toEqual({ jobReady: true, jobToken: "job-token-1" });
    await expect(pollTicketPrinter(deps, { ...input, nowEpochMilliseconds: fixedNowEpochMilliseconds + 1000 })).resolves.toEqual({ jobReady: true, jobToken: "job-token-1" });
    await expect(getTicketPrintStatus(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds + 1000 })).resolves.toMatchObject({ printerLastPollEpochMilliseconds: fixedNowEpochMilliseconds + 1000, printerLastStatusCode: "200 OK" });
  });

  it("issues a ticket once and reuses its serial and code on later fetches", async () => {
    const { deps } = createTestDependencies();
    const first = await requestTicketPrint(deps);
    const second = await requestTicketPrint(deps);
    const firstFetch = await fetchTicketPrintJob(deps, { jobToken: first.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds + 1234 });
    const repeatedFetch = await fetchTicketPrintJob(deps, { jobToken: first.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds + 9876 });
    const secondFetch = await fetchTicketPrintJob(deps, { jobToken: second.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds + 2222 });
    expect(firstFetch.kind).toBe("issued");
    expect(repeatedFetch).toEqual(firstFetch);
    expect(secondFetch.kind).toBe("issued");
    if (firstFetch.kind !== "issued" || secondFetch.kind !== "issued") throw new Error("expected issued jobs");
    expect(firstFetch.serial).toBe(1);
    expect(secondFetch.serial).toBe(2);
    expect(firstFetch.issuedAtEpochSeconds).toBe(Math.floor((fixedNowEpochMilliseconds + 1234) / 1000));
    await expect(verifyTicketCode(firstFetch.ticketCode, deps.ticketSigningKey)).resolves.toEqual({ ticketCode: firstFetch.ticketCode, serial: 1, issuedAtEpochSeconds: firstFetch.issuedAtEpochSeconds });
  });

  it("never offers a fetched job again and marks it failed when its confirmation does not arrive", async () => {
    const { deps } = createTestDependencies();
    const job = await requestTicketPrint(deps);
    await fetchTicketPrintJob(deps, { jobToken: job.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds });
    const repoll = await pollTicketPrinter(deps, { printerMac: "00:11:22:33:44:55", printerStatusCode: "200 OK", nowEpochMilliseconds: fixedNowEpochMilliseconds + 5_000 });
    expect(repoll).toEqual({ jobReady: false });
    await pollTicketPrinter(deps, { printerMac: "00:11:22:33:44:55", printerStatusCode: "200 OK", nowEpochMilliseconds: fixedNowEpochMilliseconds + 61_000 });
    expect(deps.store.findTicketPrintJob(job.jobToken)).toMatchObject({ status: "failed", printResultCode: "unconfirmed" });
  });

  it("records a 200 confirmation that arrives after the window as printed", async () => {
    const { deps } = createTestDependencies();
    const job = await requestTicketPrint(deps);
    await fetchTicketPrintJob(deps, { jobToken: job.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds });
    await pollTicketPrinter(deps, { printerMac: "00:11:22:33:44:55", printerStatusCode: "200 OK", nowEpochMilliseconds: fixedNowEpochMilliseconds + 61_000 });
    await confirmTicketPrintJob(deps, { jobToken: job.jobToken, printResultCode: "200 OK", nowEpochMilliseconds: fixedNowEpochMilliseconds + 62_000 });
    expect(deps.store.findTicketPrintJob(job.jobToken)).toMatchObject({ status: "printed", printResultCode: "200 OK" });
  });

  it("does not fetch an issued job after its retry window has passed", async () => {
    const { deps } = createTestDependencies();
    const job = await requestTicketPrint(deps);
    await fetchTicketPrintJob(deps, { jobToken: job.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds });
    await expect(fetchTicketPrintJob(deps, { jobToken: job.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds + 61_000 })).resolves.toEqual({ kind: "not-printable" });
  });

  it("returns not-found and not-printable fetch outcomes", async () => {
    const { deps } = createTestDependencies();
    await expect(fetchTicketPrintJob(deps, { jobToken: "missing", nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toEqual({ kind: "not-found" });
    const job = await requestTicketPrint(deps);
    await fetchTicketPrintJob(deps, { jobToken: job.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds });
    await confirmTicketPrintJob(deps, { jobToken: job.jobToken, printResultCode: "200 OK" });
    await expect(fetchTicketPrintJob(deps, { jobToken: job.jobToken, nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toEqual({ kind: "not-printable" });
  });

  it.each([
    { result: "200 OK", status: "printed" },
    { result: "511 Media Decoding Error", status: "failed" },
  ] as const)("records $result as $status", async ({ result, status }) => {
    const { deps } = createTestDependencies();
    const job = await requestTicketPrint(deps);
    const response = await confirmTicketPrintJob(deps, { jobToken: job.jobToken, printResultCode: result });
    expect(response.kind).toBe("recorded");
    expect(response).toMatchObject({ job: { status, printResultCode: result } });
  });

  it("makes confirmation idempotent and keeps failed jobs in status data", async () => {
    const { deps } = createTestDependencies();
    const job = await requestTicketPrint(deps);
    const first = await confirmTicketPrintJob(deps, { jobToken: job.jobToken, printResultCode: "511 Media Decoding Error" });
    const repeated = await confirmTicketPrintJob(deps, { jobToken: job.jobToken, printResultCode: "511 Media Decoding Error" });
    expect(repeated).toEqual(first);
    await expect(getTicketPrintStatus(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toMatchObject({ failedCount: 1, recentJobs: [{ jobToken: job.jobToken, status: "failed", printResultCode: "511 Media Decoding Error" }] });
  });

  it("does not offer printed or failed jobs and reports paper present", async () => {
    const { deps } = createTestDependencies();
    const printed = await requestTicketPrint(deps);
    await confirmTicketPrintJob(deps, { jobToken: printed.jobToken, printResultCode: "200 OK" });
    const failed = await requestTicketPrint(deps);
    await confirmTicketPrintJob(deps, { jobToken: failed.jobToken, printResultCode: "511 Media Decoding Error" });
    await expect(pollTicketPrinter(deps, { printerMac: "00:11:22:33:44:55", printerStatusCode: "221 Output Paper Present", nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toEqual({ jobReady: false });
    await expect(getTicketPrintStatus(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toMatchObject({ printerHoldsPaper: true });
  });

  it("accepts a trimmed sixty-character message and rejects sixty-one characters without storing it", async () => {
    const { deps } = createTestDependencies();
    await expect(setExitStaffMessage(deps, { message: ` ${"a".repeat(60)} ` })).resolves.toEqual({ kind: "saved", message: "a".repeat(60) });
    await expect(getExitStaffMessage(deps)).resolves.toBe("a".repeat(60));
    await expect(setExitStaffMessage(deps, { message: "b".repeat(61) })).resolves.toEqual({ kind: "too-long" });
    await expect(getExitStaffMessage(deps)).resolves.toBe("a".repeat(60));
  });
});
