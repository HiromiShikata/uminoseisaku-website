import { issueTicketCode, maxTicketSerial } from "../domain/ticket-code.ts";
import { recordTicketPrinted } from "./record-ticket-printed.ts";
import { issuedJobRetryWindowMilliseconds, ticketValidSeconds, type TicketPrintJob } from "../domain/ticket-print-job.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";

export type TicketPrintStatusView = {
  printerLastPollEpochMilliseconds: number | null;
  printerLastStatusCode: string | null;
  printerHoldsPaper: boolean;
  queuedCount: number;
  recentJobs: TicketPrintJob[];
  failedCount: number;
};

// An issued or delivered job that is not confirmed within the window is marked failed.
// It is never offered again, so one request cannot produce a second ticket.
const expireStaleIssuedJob = (deps: BookingDependencies, job: TicketPrintJob, nowEpochMilliseconds: number): TicketPrintJob => {
  if ((job.status !== "issued" && job.status !== "delivered") || job.issuedAtEpochSeconds === null) return job;
  if (job.issuedAtEpochSeconds * 1000 + issuedJobRetryWindowMilliseconds >= nowEpochMilliseconds) return job;
  const expired: TicketPrintJob = { ...job, status: "failed", printResultCode: "unconfirmed" };
  deps.store.updateTicketPrintJob(expired);
  return expired;
};

export const requestTicketPrint = async (deps: BookingDependencies): Promise<TicketPrintJob> => {
  const job: TicketPrintJob = { jobToken: deps.newPrintJobToken(), status: "queued", requestedAtEpochMilliseconds: deps.clock.nowEpochMilliseconds(), serial: null, ticketCode: null, issuedAtEpochSeconds: null, printResultCode: null };
  deps.store.insertTicketPrintJob(job);
  return job;
};

export const pollTicketPrinter = async (deps: BookingDependencies, input: { printerMac: string; printerStatusCode: string; nowEpochMilliseconds: number }): Promise<{ jobReady: true; jobToken: string } | { jobReady: false }> => {
  deps.store.recordPrinterPoll({ printerLastPollEpochMilliseconds: input.nowEpochMilliseconds, printerLastStatusCode: input.printerStatusCode });
  if (input.printerStatusCode.startsWith("221")) return { jobReady: false };
  const jobs = deps.store.listTicketPrintJobs().map((candidate) => expireStaleIssuedJob(deps, candidate, input.nowEpochMilliseconds));
  const job = jobs.find((candidate) => candidate.status === "queued");
  return job === undefined ? { jobReady: false } : { jobReady: true, jobToken: job.jobToken };
};

export const fetchTicketPrintJob = async (deps: BookingDependencies, input: { jobToken: string; nowEpochMilliseconds: number }): Promise<{ kind: "issued"; job: TicketPrintJob; ticketCode: string; issuedAtEpochSeconds: number; serial: number } | { kind: "not-found" } | { kind: "not-printable" } | { kind: "serial-exhausted" }> => {
  const found = deps.store.findTicketPrintJob(input.jobToken);
  if (found === null) return { kind: "not-found" };
  const current = expireStaleIssuedJob(deps, found, input.nowEpochMilliseconds);
  if (current.status === "printed" || current.status === "failed") return { kind: "not-printable" };
  if ((current.status === "issued" || current.status === "delivered") && current.serial !== null && current.ticketCode !== null && current.issuedAtEpochSeconds !== null) {
    // A repeated GET returns the same code (for a lost response) and does not offer the job again.
    const delivered = current.status === "issued" ? { ...current, status: "delivered" as const } : current;
    if (delivered !== current) deps.store.updateTicketPrintJob(delivered);
    return { kind: "issued", job: delivered, ticketCode: current.ticketCode, issuedAtEpochSeconds: current.issuedAtEpochSeconds, serial: current.serial };
  }
  const serial = deps.store.allocateTicketSerial(maxTicketSerial);
  if (serial === null) return { kind: "serial-exhausted" };
  const issuedAtEpochSeconds = Math.floor(input.nowEpochMilliseconds / 1000);
  const ticketCode = await issueTicketCode({ issuedAtEpochSeconds, serial, signingKey: deps.ticketSigningKey });
  const job = { ...current, status: "delivered" as const, serial, ticketCode, issuedAtEpochSeconds };
  deps.store.updateTicketPrintJob(job);
  return { kind: "issued", job, ticketCode, issuedAtEpochSeconds, serial };
};

export function confirmTicketPrintJob(deps: BookingDependencies, input: { jobToken: string; printResultCode: string; nowEpochMilliseconds: number }): Promise<{ kind: "recorded"; job: TicketPrintJob } | { kind: "not-found" }>;
export function confirmTicketPrintJob(deps: BookingDependencies, input: { jobToken: string; printResultCode: string }): Promise<{ kind: "recorded"; job: TicketPrintJob } | { kind: "not-found" }>;
export async function confirmTicketPrintJob(deps: BookingDependencies, input: { jobToken: string; printResultCode: string; nowEpochMilliseconds?: number }): Promise<{ kind: "recorded"; job: TicketPrintJob } | { kind: "not-found" }> {
  const current = deps.store.findTicketPrintJob(input.jobToken);
  if (current === null) return { kind: "not-found" };
  // A 200 that arrives after the window is still a printed ticket, so it is recorded as printed.
  const lateSuccess = current.status === "failed" && current.printResultCode === "unconfirmed" && input.printResultCode.startsWith("200");
  if (current.status === "printed" || (current.status === "failed" && !lateSuccess)) return { kind: "recorded", job: current };
  const job = { ...current, status: input.printResultCode.startsWith("200") ? "printed" as const : "failed" as const, printResultCode: input.printResultCode };
  deps.store.updateTicketPrintJob(job);
  if (job.status === "printed" && job.ticketCode !== null) {
    await recordTicketPrinted(deps, { ticketText: job.ticketCode, printedAtEpochMilliseconds: input.nowEpochMilliseconds ?? deps.clock.nowEpochMilliseconds() });
  }
  return { kind: "recorded", job };
}

export const getTicketPrintStatus = async (deps: BookingDependencies, input: { nowEpochMilliseconds: number }): Promise<TicketPrintStatusView> => {
  const poll = deps.store.getPrinterPoll();
  const jobs = deps.store.listTicketPrintJobs().sort((left, right) => right.requestedAtEpochMilliseconds - left.requestedAtEpochMilliseconds);
  return { ...poll, printerHoldsPaper: poll.printerLastStatusCode?.startsWith("221") === true, queuedCount: jobs.filter((job) => job.status === "queued" || job.status === "issued" || job.status === "delivered").length, recentJobs: jobs.slice(0, 10), failedCount: jobs.filter((job) => job.status === "failed").length };
};

export const setExitStaffMessage = async (deps: BookingDependencies, input: { message: string }): Promise<{ kind: "saved"; message: string } | { kind: "too-long" }> => {
  const message = input.message.trim();
  if ([...message].length > 60) return { kind: "too-long" };
  deps.store.saveExitStaffMessage(message);
  return { kind: "saved", message };
};

export const getExitStaffMessage = async (deps: BookingDependencies): Promise<string> => deps.store.getExitStaffMessage();

export { ticketValidSeconds };
