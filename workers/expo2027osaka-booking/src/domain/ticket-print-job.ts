// queued: waiting to be offered. issued: code created at the printer's first fetch. delivered: the PNG was served once.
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
// A job whose code was issued but whose print confirmation has not arrived within this window is marked failed.
export const issuedJobRetryWindowMilliseconds = 60_000;

export const ticketBookingUrl = (ticketCode: string): string =>
  `https://uminoseisaku.com/expo2027osaka/book/?ticket=${ticketCode}`;
