export type TicketPrintJobStatus = "queued" | "issued" | "delivered" | "printed" | "failed";

export type TicketPrintJob = {
  jobToken: string;
  status: TicketPrintJobStatus;
  requestedAtEpochMilliseconds: number;
  serial: number | null;
  ticketCode: string | null;
  issuedAtEpochSeconds: number | null;
  printResultCode: string | null;
};

export const ticketValidSeconds = 600;
export const printerSilenceLimitMilliseconds = 30_000;
export const issuedJobRetryWindowMilliseconds = 60_000;

export const ticketBookingUrl = (ticketCode: string): string =>
  `https://uminoseisaku.com/expo2027osaka/book/?ticket=${ticketCode}`;
