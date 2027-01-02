import {
  benefitStatusFor,
  type BenefitStatus,
} from "../domain/benefit.ts";
import type { InterviewReservation } from "../domain/interview-reservation.ts";
import { pendingCutoffIso } from "../domain/interview-slot.ts";
import { hourIsoOf } from "../domain/hourly-metrics.ts";
import { verifyTicketCode } from "../domain/ticket-code.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";

export type TicketStatusResult =
  | {
      kind: "found";
      benefitStatus: BenefitStatus;
      benefitRemainingSeconds: number;
      reservation: InterviewReservation | null;
    }
  | { kind: "invalid" };

export const getTicketStatus = async (
  deps: BookingDependencies,
  ticketText: string,
): Promise<TicketStatusResult> => {
  const ticket = await verifyTicketCode(ticketText, deps.ticketSigningKey);
  if (ticket === null) return { kind: "invalid" };
  try {
    deps.store.recordTicketFirstEvent({
      hourIso: hourIsoOf(deps.clock.nowEpochMilliseconds()),
      kind: "qr-opened",
      ticketCode: ticket.ticketCode,
    });
  } catch (error) {
    console.error(
      `ticket QR-open event not recorded: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }
  deps.store.releaseStalePendingReservations(
    pendingCutoffIso(deps.clock.nowEpochMilliseconds(), deps.config),
  );
  const nowEpochSeconds = Math.floor(deps.clock.nowEpochMilliseconds() / 1000);
  const ageSeconds = nowEpochSeconds - ticket.issuedAtEpochSeconds;
  const reservation = deps.store.findReservation(ticket.ticketCode);
  const benefitStatus = benefitStatusFor({
    ticketUsed: reservation !== null,
    ageSeconds,
    benefitWindowSeconds: deps.config.benefitWindowSeconds,
    benefitSeatsTaken: deps.store.countBenefitSeatsTaken(),
    benefitLimit: deps.config.benefitLimit,
  });
  return {
    kind: "found",
    benefitStatus,
    benefitRemainingSeconds:
      benefitStatus === "open" ? deps.config.benefitWindowSeconds - ageSeconds : 0,
    reservation: reservation?.status === "confirmed" ? reservation : null,
  };
};
