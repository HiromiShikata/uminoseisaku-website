import { benefitDuplicateKeyHashes } from "../domain/benefit.ts";
import type { InterviewKind, InterviewReservation } from "../domain/interview-reservation.ts";
import { jstDateKey } from "../domain/jst-time.ts";
import { pendingCutoffIso } from "../domain/interview-slot.ts";
import { verifyTicketCode } from "../domain/ticket-code.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";
import { listInterviewSlots } from "./list-interview-slots.ts";
import { InterviewCalendarAuthError } from "./ports.ts";

export type ReserveInterviewInput = {
  ticketCode: string;
  applicantSlug: string;
  startsAtIso: string;
  companyName: string;
  personName: string;
  email: string;
  caseStudyConsent: boolean;
  interviewKind?: InterviewKind;
};

export type BenefitNotAppliedReason = "no-consent" | "window-expired" | "seats-full" | "company-already-used";

export type ReserveInterviewOutcome =
  | {
      kind: "reserved";
      reservation: InterviewReservation;
      invitedEmail: string;
      benefitReason: BenefitNotAppliedReason | null;
    }
  | { kind: "already-reserved"; reservation: InterviewReservation }
  | { kind: "invalid-ticket" }
  | { kind: "invalid-input"; reason: string }
  | { kind: "slot-unavailable" }
  | { kind: "daily-limit-reached" }
  | { kind: "reservation-in-progress" }
  | { kind: "calendar-failed"; message: string }
  | { kind: "calendar-auth-failed"; code: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const invitationSummary = (applicantName: string): string =>
  `AI社員「${applicantName}」の面接（30分・オンライン） 海野制作株式会社`;

const invitationDescription = (benefitApplied: boolean): string =>
  [
    "ご予約ありがとうございます。",
    "開始時刻に、この予定の Google Meet のリンクからお入りください。",
    "30分、オンラインで、当社の担当がお話しします。",
    ...(benefitApplied ? ["最初の3か月は、月額が半額になります。"] : []),
    "日時を変えたいときは、この招待のメールにご返信ください。",
    "",
    "海野制作株式会社",
  ].join("\n");
const aiInvitationDescription = (benefitApplied: boolean): string => [
  "ご予約ありがとうございます。",
  "30分、パソコンかスマートフォンのブラウザで、選んだAI社員と声で話します。",
  "面接のページのURLは、前日までにこの予定に書き足します。",
  ...(benefitApplied ? ["最初の3か月は、月額が半額になります。"] : []),
  "人と話したいときは、この招待のメールにご返信ください。",
  "",
  "海野制作株式会社",
].join("\n");

const validationReason = (input: ReserveInterviewInput): string | null => {
  if (!Number.isFinite(Date.parse(input.startsAtIso))) return "startsAt";
  if (input.companyName.trim().length === 0 || input.companyName.length > 100) return "companyName";
  if (input.personName.trim().length === 0 || input.personName.length > 50) return "personName";
  if (input.email.length > 254 || !emailPattern.test(input.email)) return "email";
  return null;
};

export const reserveInterview = async (
  deps: BookingDependencies,
  input: ReserveInterviewInput,
): Promise<ReserveInterviewOutcome> => {
  const ticket = await verifyTicketCode(input.ticketCode, deps.ticketSigningKey);
  if (ticket === null) return { kind: "invalid-ticket" };
  const reason = validationReason(input);
  if (reason !== null) return { kind: "invalid-input", reason };
  const interviewKind = input.interviewKind ?? "human";
  if (interviewKind === "ai" && !deps.config.aiInterviewEnabled) {
    return { kind: "invalid-input", reason: "interviewKind" };
  }
  deps.store.releaseStalePendingReservations(
    pendingCutoffIso(deps.clock.nowEpochMilliseconds(), deps.config),
  );
  if (!deps.applicants.some((applicant) => applicant.slug === input.applicantSlug)) {
    return { kind: "invalid-input", reason: "applicantSlug" };
  }
  const existing = deps.store.findReservation(ticket.ticketCode);
  if (existing !== null) {
    if (existing.status === "confirmed") return { kind: "already-reserved", reservation: existing };
    return { kind: "reservation-in-progress" };
  }

  const nowEpochMilliseconds = deps.clock.nowEpochMilliseconds();
  const startEpochMilliseconds = Date.parse(input.startsAtIso);
  const slots = await listInterviewSlots(deps);
  const availableSlots = interviewKind === "ai" ? slots.aiSlotStartsIso : slots.slotStartsIso;
  if (!availableSlots.includes(new Date(startEpochMilliseconds).toISOString())) {
    return { kind: "slot-unavailable" };
  }

  const ageSeconds = Math.floor(nowEpochMilliseconds / 1000) - ticket.issuedAtEpochSeconds;
  const benefitRequested =
    input.caseStudyConsent && ageSeconds <= deps.config.benefitWindowSeconds;
  let benefitReason: BenefitNotAppliedReason | null = null;
  if (ageSeconds > deps.config.benefitWindowSeconds) benefitReason = "window-expired";
  else if (!input.caseStudyConsent) {
    benefitReason =
      deps.store.countBenefitSeatsTaken() >= deps.config.benefitLimit
        ? "seats-full"
        : "no-consent";
  }
  const benefitKeyHashes = benefitRequested
    ? await benefitDuplicateKeyHashes(
        { companyName: input.companyName, email: input.email },
        deps.ticketSigningKey,
      )
    : [];

  const reservationFor = (benefitApplied: boolean): InterviewReservation => ({
    ticketCode: ticket.ticketCode,
    applicantSlug: input.applicantSlug,
    startsAtIso: new Date(startEpochMilliseconds).toISOString(),
    jstDate: jstDateKey(startEpochMilliseconds),
    reservedAtIso: new Date(nowEpochMilliseconds).toISOString(),
    caseStudyConsent: input.caseStudyConsent,
    benefitApplied,
    status: "pending",
    calendarEventId: null,
    meetUrl: null,
    interviewKind,
  });

  let reservation = reservationFor(benefitRequested);
  let inserted = deps.store.insertPendingReservation({
    reservation,
    benefitKeyHashes,
    limits: { dailyLimit: deps.config.dailyLimit, benefitLimit: deps.config.benefitLimit, aiConcurrentLimit: deps.config.aiConcurrentLimit },
  });
  if (inserted.kind === "benefit-seats-full" || inserted.kind === "benefit-already-used") {
    benefitReason = inserted.kind === "benefit-seats-full" ? "seats-full" : "company-already-used";
    reservation = reservationFor(false);
    inserted = deps.store.insertPendingReservation({
      reservation,
      benefitKeyHashes: [],
      limits: { dailyLimit: deps.config.dailyLimit, benefitLimit: deps.config.benefitLimit, aiConcurrentLimit: deps.config.aiConcurrentLimit },
    });
  }
  if (inserted.kind === "daily-limit-reached") return { kind: "daily-limit-reached" };
  if (inserted.kind === "ticket-already-reserved") {
    const current = deps.store.findReservation(ticket.ticketCode);
    if (current?.status === "confirmed") return { kind: "already-reserved", reservation: current };
    return { kind: "reservation-in-progress" };
  }
  if (inserted.kind !== "inserted") return { kind: "slot-unavailable" };

  const applicantName = deps.applicants.find((applicant) => applicant.slug === input.applicantSlug)?.name ?? "";
  try {
    const created = await deps.calendar.createInterviewEvent({
      requestId: ticket.ticketCode,
      startEpochMilliseconds,
      durationMinutes: deps.config.interviewMinutes,
      summary: invitationSummary(applicantName),
      description: interviewKind === "ai" ? aiInvitationDescription(reservation.benefitApplied) : invitationDescription(reservation.benefitApplied),
      attendeeEmails: interviewKind === "ai" ? [input.email] : [input.email, ...deps.hostEmails],
      privateProperties: {
        companyName: input.companyName,
        personName: input.personName,
        ticketCode: ticket.ticketCode,
      },
      interviewKind,
      meetUrl: interviewKind === "ai" ? null : undefined,
    });
    deps.store.confirmReservation({
      ticketCode: ticket.ticketCode,
      calendarEventId: created.calendarEventId,
      meetUrl: interviewKind === "ai" ? null : created.meetUrl,
    });
    return {
      kind: "reserved",
      reservation: {
        ...reservation,
        status: "confirmed",
        calendarEventId: created.calendarEventId,
        meetUrl: interviewKind === "ai" ? null : created.meetUrl,
      },
      invitedEmail: input.email,
      benefitReason: reservation.benefitApplied ? null : benefitReason,
    };
  } catch (error) {
    deps.store.releasePendingReservation(ticket.ticketCode);
    if (error instanceof InterviewCalendarAuthError) {
      return { kind: "calendar-auth-failed", code: error.code };
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error("calendar event creation failed; reservation released", message);
    return { kind: "calendar-failed", message };
  }
};
