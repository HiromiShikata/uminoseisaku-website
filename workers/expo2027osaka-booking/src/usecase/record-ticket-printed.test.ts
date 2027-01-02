import { describe, expect, it } from "vitest";
import { createTestDependencies, ticketIssuedSecondsAgo } from "../test-support/booking-fixture.ts";
import { recordTicketPrinted } from "./record-ticket-printed.ts";

const printed = (iso: string): number => Date.parse(iso);

describe("recordTicketPrinted counts a printed ticket once per UTC hour", () => {
  it.each([
    {
      name: "a valid ticket is recorded in its printed hour",
      printedAtIso: "2027-01-13T10:30:00.000Z",
      repeatAtIso: null,
      expectedOutcomeKind: "recorded",
      expectedCounts: [{ hourIso: "2027-01-13T10:00:00.000Z", kind: "printed", count: 1 }],
    },
    {
      name: "the same ticket printed twice in one hour counts once",
      printedAtIso: "2027-01-13T10:05:00.000Z",
      repeatAtIso: "2027-01-13T10:50:00.000Z",
      expectedOutcomeKind: "recorded",
      expectedCounts: [{ hourIso: "2027-01-13T10:00:00.000Z", kind: "printed", count: 1 }],
    },
    {
      name: "the same ticket printed in two hours counts in each hour",
      printedAtIso: "2027-01-13T10:05:00.000Z",
      repeatAtIso: "2027-01-13T11:05:00.000Z",
      expectedOutcomeKind: "recorded",
      expectedCounts: [
        { hourIso: "2027-01-13T10:00:00.000Z", kind: "printed", count: 1 },
        { hourIso: "2027-01-13T11:00:00.000Z", kind: "printed", count: 1 },
      ],
    },
  ])("$name", async ({ printedAtIso, repeatAtIso, expectedOutcomeKind, expectedCounts }) => {
    const { deps, store } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const first = await recordTicketPrinted(deps, { ticketText: ticket, printedAtEpochMilliseconds: printed(printedAtIso) });
    if (repeatAtIso !== null) {
      await recordTicketPrinted(deps, { ticketText: ticket, printedAtEpochMilliseconds: printed(repeatAtIso) });
    }
    expect(first.kind).toBe(expectedOutcomeKind);
    expect(store.countTicketHourlyEvents()).toEqual(expectedCounts);
  });

  it("an invalid ticket is rejected and records nothing", async () => {
    const { deps, store } = createTestDependencies();
    const tampered = (await ticketIssuedSecondsAgo(60)).replace(/.$/, (last) => (last === "A" ? "B" : "A"));
    const outcome = await recordTicketPrinted(deps, {
      ticketText: tampered,
      printedAtEpochMilliseconds: printed("2027-01-13T10:00:00.000Z"),
    });
    expect(outcome).toEqual({ kind: "invalid-ticket" });
    expect(store.countTicketHourlyEvents()).toEqual([]);
  });
});

