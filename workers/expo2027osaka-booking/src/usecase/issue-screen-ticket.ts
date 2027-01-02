import { issueTicketCode, maxTicketSerial } from "../domain/ticket-code.ts";
import { ticketBookingUrl, ticketValidSeconds, type TicketPrintJob } from "../domain/ticket-print-job.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";
import { recordTicketPrinted } from "./record-ticket-printed.ts";

export type ScreenTicket = {
  bookingUrl: string;
  ticketCode: string;
  issuedAtEpochSeconds: number;
  expiresAtEpochSeconds: number;
};

export const issueScreenTicket = async (
  deps: BookingDependencies,
  input: { nowEpochMilliseconds: number },
): Promise<{ kind: "issued"; ticket: ScreenTicket } | { kind: "serial-exhausted" }> => {
  const serial = deps.store.allocateTicketSerial(maxTicketSerial);
  if (serial === null) return { kind: "serial-exhausted" };
  const issuedAtEpochSeconds = Math.floor(input.nowEpochMilliseconds / 1000);
  const ticketCode = await issueTicketCode({ issuedAtEpochSeconds, serial, signingKey: deps.ticketSigningKey });
  const job: TicketPrintJob = {
    jobToken: deps.newPrintJobToken(),
    status: "printed",
    requestedAtEpochMilliseconds: input.nowEpochMilliseconds,
    serial,
    ticketCode,
    issuedAtEpochSeconds,
    printResultCode: "screen",
  };
  deps.store.insertTicketPrintJob(job);
  await recordTicketPrinted(deps, { ticketText: ticketCode, printedAtEpochMilliseconds: input.nowEpochMilliseconds });
  return {
    kind: "issued",
    ticket: {
      bookingUrl: ticketBookingUrl(ticketCode),
      ticketCode,
      issuedAtEpochSeconds,
      expiresAtEpochSeconds: issuedAtEpochSeconds + ticketValidSeconds,
    },
  };
};
