import { describe, expect, it } from "vitest";
import { hourIsoOf } from "../domain/hourly-metrics.ts";
import { verifyTicketCode } from "../domain/ticket-code.ts";
import { ticketValidSeconds } from "../domain/ticket-print-job.ts";
import { createTestDependencies, fixedNowEpochMilliseconds } from "../test-support/booking-fixture.ts";
import { getTicketHourlyMetrics } from "./get-ticket-hourly-metrics.ts";
import { issueScreenTicket } from "./issue-screen-ticket.ts";
import { pollTicketPrinter } from "./ticket-print.ts";

describe("issueScreenTicket", () => {
  it("issues a verifiable ticket code whose expiry is the paper ticket validity after issue", async () => {
    const { deps } = createTestDependencies();
    const result = await issueScreenTicket(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds });
    expect(result.kind).toBe("issued");
    if (result.kind !== "issued") return;
    const issuedAtEpochSeconds = Math.floor(fixedNowEpochMilliseconds / 1000);
    expect(result.ticket.issuedAtEpochSeconds).toBe(issuedAtEpochSeconds);
    expect(result.ticket.expiresAtEpochSeconds).toBe(issuedAtEpochSeconds + ticketValidSeconds);
    await expect(verifyTicketCode(result.ticket.ticketCode, deps.ticketSigningKey)).resolves.toMatchObject({ ticketCode: result.ticket.ticketCode, issuedAtEpochSeconds });
  });

  it("counts the issued ticket as one printed ticket in the current hour without any printer poll", async () => {
    const { deps } = createTestDependencies();
    const result = await issueScreenTicket(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds });
    expect(result.kind).toBe("issued");
    expect(deps.store.getPrinterPoll().printerLastPollEpochMilliseconds).toBeNull();
    const currentHour = getTicketHourlyMetrics(deps).hours.find((row) => row.hourIso === hourIsoOf(fixedNowEpochMilliseconds));
    expect(currentHour?.printed).toBe(1);
  });

  it("never offers the screen ticket to the printer", async () => {
    const { deps } = createTestDependencies();
    await issueScreenTicket(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds });
    await expect(pollTicketPrinter(deps, { printerMac: "00:11:22:33:44:55", printerStatusCode: "200 OK", nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toEqual({ jobReady: false });
  });

  it("gives a new code with a new serial on every call", async () => {
    const { deps } = createTestDependencies();
    const first = await issueScreenTicket(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds });
    const second = await issueScreenTicket(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds });
    expect(first.kind).toBe("issued");
    expect(second.kind).toBe("issued");
    if (first.kind !== "issued" || second.kind !== "issued") return;
    expect(second.ticket.ticketCode).not.toBe(first.ticket.ticketCode);
  });

  it("reports serial exhaustion without issuing a code", async () => {
    const { deps } = createTestDependencies();
    deps.store = { ...deps.store, allocateTicketSerial: () => null };
    await expect(issueScreenTicket(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toEqual({ kind: "serial-exhausted" });
  });
});
