export type InterviewReservationStatus = "pending" | "confirmed";

export type InterviewReservation = {
  ticketCode: string;
  applicantSlug: string;
  startsAtIso: string;
  jstDate: string;
  reservedAtIso: string;
  caseStudyConsent: boolean;
  benefitApplied: boolean;
  status: InterviewReservationStatus;
  calendarEventId: string | null;
  meetUrl: string | null;
};
