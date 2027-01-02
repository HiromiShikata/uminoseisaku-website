import { hourIsoOf } from "../domain/hourly-metrics.ts";
import { verifyTicketCode } from "../domain/ticket-code.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";

export type RecordTicketPrintedOutcome =
  | { kind: "recorded"; hourIso: string }
  | { kind: "invalid-ticket" };

export const recordTicketPrinted = async (
  deps: BookingDependencies,
  input: { ticketText: string; printedAtEpochMilliseconds: number },
): Promise<RecordTicketPrintedOutcome> => {
  const ticket = await verifyTicketCode(input.ticketText, deps.ticketSigningKey);
  if (ticket === null) return { kind: "invalid-ticket" };
  const hourIso = hourIsoOf(input.printedAtEpochMilliseconds);
  deps.store.recordTicketHourlyEvent({
    hourIso,
    kind: "printed",
    ticketCode: ticket.ticketCode,
  });
  return { kind: "recorded", hourIso };
};
