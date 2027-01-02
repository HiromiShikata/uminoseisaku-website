import type { InterviewReservation, InterviewKind } from "../../domain/interview-reservation.ts";
import type {
  TicketHourlyEventCount,
  TicketHourlyEventKind,
} from "../../domain/hourly-metrics.ts";
import type {
  ExpoReservationStore,
  InsertReservationOutcome,
} from "../../usecase/ports.ts";
import type { TicketPrintJob, TicketPrintJobStatus } from "../../domain/ticket-print-job.ts";

type ReservationRow = {
  ticket_code: string;
  applicant_slug: string;
  starts_at_iso: string;
  jst_date: string;
  reserved_at_iso: string;
  case_study_consent: number;
  benefit_applied: number;
  status: "pending" | "confirmed";
  calendar_event_id: string | null;
  meet_url: string | null;
  interview_kind: InterviewKind;
};
type TicketPrintJobRow = { job_token: string; status: TicketPrintJobStatus; requested_at_ms: number; serial: number | null; ticket_code: string | null; issued_at_seconds: number | null; print_result_code: string | null };

export const createExpoReservationTables = (sql: SqlStorage): void => {
  sql.exec(`CREATE TABLE IF NOT EXISTS interview_reservations (
    ticket_code TEXT PRIMARY KEY,
    applicant_slug TEXT NOT NULL,
    starts_at_iso TEXT NOT NULL,
    jst_date TEXT NOT NULL,
    reserved_at_iso TEXT NOT NULL,
    case_study_consent INTEGER NOT NULL,
    benefit_applied INTEGER NOT NULL,
    status TEXT NOT NULL,
    calendar_event_id TEXT,
    meet_url TEXT,
    interview_kind TEXT NOT NULL DEFAULT 'human'
  )`);
  const columns = sql.exec<{ name: string }>("PRAGMA table_info(interview_reservations)").toArray();
  if (!columns.some((column) => column.name === "interview_kind")) {
    sql.exec(`CREATE TABLE interview_reservations_migrated (
      ticket_code TEXT PRIMARY KEY, applicant_slug TEXT NOT NULL, starts_at_iso TEXT NOT NULL,
      jst_date TEXT NOT NULL, reserved_at_iso TEXT NOT NULL, case_study_consent INTEGER NOT NULL,
      benefit_applied INTEGER NOT NULL, status TEXT NOT NULL, calendar_event_id TEXT,
      meet_url TEXT, interview_kind TEXT NOT NULL DEFAULT 'human'
    )`);
    sql.exec(`INSERT INTO interview_reservations_migrated
      (ticket_code, applicant_slug, starts_at_iso, jst_date, reserved_at_iso,
       case_study_consent, benefit_applied, status, calendar_event_id, meet_url)
      SELECT ticket_code, applicant_slug, starts_at_iso, jst_date, reserved_at_iso,
       case_study_consent, benefit_applied, status, calendar_event_id, meet_url
      FROM interview_reservations`);
    sql.exec("DROP TABLE interview_reservations");
    sql.exec("ALTER TABLE interview_reservations_migrated RENAME TO interview_reservations");
  }
  sql.exec(`CREATE TABLE IF NOT EXISTS benefit_duplicate_keys (
    key_hash TEXT PRIMARY KEY,
    ticket_code TEXT NOT NULL
  )`);
  sql.exec(`CREATE TABLE IF NOT EXISTS ticket_first_events (
    event_kind TEXT NOT NULL,
    ticket_code TEXT NOT NULL,
    first_hour_iso TEXT NOT NULL,
    PRIMARY KEY (event_kind, ticket_code)
  )`);
  sql.exec(`CREATE TABLE IF NOT EXISTS ticket_print_jobs (job_token TEXT PRIMARY KEY, status TEXT NOT NULL, requested_at_ms INTEGER NOT NULL, serial INTEGER, ticket_code TEXT, issued_at_seconds INTEGER, print_result_code TEXT)`);
  sql.exec(`CREATE TABLE IF NOT EXISTS ticket_serial_counter (id INTEGER PRIMARY KEY CHECK (id = 1), next_serial INTEGER NOT NULL)`);
  sql.exec("INSERT OR IGNORE INTO ticket_serial_counter (id, next_serial) VALUES (1, 1)");
  sql.exec(`CREATE TABLE IF NOT EXISTS ticket_printer_state (id INTEGER PRIMARY KEY CHECK (id = 1), last_poll_ms INTEGER, last_status_code TEXT, exit_staff_message TEXT NOT NULL)`);
  sql.exec("INSERT OR IGNORE INTO ticket_printer_state (id, exit_staff_message) VALUES (1, '')");
};

const toReservation = (row: ReservationRow): InterviewReservation => ({
  ticketCode: row.ticket_code,
  applicantSlug: row.applicant_slug,
  startsAtIso: row.starts_at_iso,
  jstDate: row.jst_date,
  reservedAtIso: row.reserved_at_iso,
  caseStudyConsent: row.case_study_consent === 1,
  benefitApplied: row.benefit_applied === 1,
  status: row.status,
  calendarEventId: row.calendar_event_id,
  meetUrl: row.meet_url,
  interviewKind: row.interview_kind,
});
const toTicketPrintJob = (row: TicketPrintJobRow): TicketPrintJob => ({ jobToken: row.job_token, status: row.status, requestedAtEpochMilliseconds: row.requested_at_ms, serial: row.serial, ticketCode: row.ticket_code, issuedAtEpochSeconds: row.issued_at_seconds, printResultCode: row.print_result_code });

export const createDurableObjectExpoReservationStore = (input: {
  sql: SqlStorage;
  runAtomically: <Result>(work: () => Result) => Result;
}): ExpoReservationStore => {
  const { sql, runAtomically } = input;
  const rows = (query: string, ...bindings: (string | number)[]): ReservationRow[] =>
    sql.exec<ReservationRow>(query, ...bindings).toArray();

  const benefitSeatsTaken = (): number =>
    rows("SELECT * FROM interview_reservations WHERE benefit_applied = 1").length;

  return {
    findReservation: (ticketCode) => {
      const found = rows("SELECT * FROM interview_reservations WHERE ticket_code = ?", ticketCode);
      return found.length === 0 ? null : toReservation(found[0]);
    },
    listActiveReservations: () =>
      rows("SELECT * FROM interview_reservations").map(toReservation),
    listBenefitApplicantSlugs: () =>
      rows(
        "SELECT * FROM interview_reservations WHERE benefit_applied = 1 AND status = 'confirmed'",
      ).map((row) => row.applicant_slug),
    countBenefitSeatsTaken: benefitSeatsTaken,
    insertPendingReservation: ({ reservation, benefitKeyHashes, limits }): InsertReservationOutcome =>
      runAtomically(() => {
        if (
          rows("SELECT * FROM interview_reservations WHERE ticket_code = ?", reservation.ticketCode)
            .length > 0
        ) {
          return { kind: "ticket-already-reserved" };
        }
        if (reservation.interviewKind === "ai") {
          const sameStart = rows("SELECT * FROM interview_reservations WHERE starts_at_iso = ? AND interview_kind = ? AND status IN ('pending', 'confirmed')", reservation.startsAtIso, "ai").length;
          if (sameStart >= (limits.aiConcurrentLimit ?? 3)) return { kind: "slot-taken" };
        } else {
          const sameStart = rows("SELECT * FROM interview_reservations WHERE starts_at_iso = ? AND interview_kind = ? AND status IN ('pending', 'confirmed')", reservation.startsAtIso, "human").length;
          if (sameStart > 0) return { kind: "slot-taken" };
          const sameDay = rows("SELECT * FROM interview_reservations WHERE jst_date = ? AND interview_kind = ? AND status IN ('pending', 'confirmed')", reservation.jstDate, "human").length;
          if (sameDay >= limits.dailyLimit) return { kind: "daily-limit-reached" };
        }
        if (reservation.benefitApplied) {
          if (benefitSeatsTaken() >= limits.benefitLimit) return { kind: "benefit-seats-full" };
          for (const keyHash of benefitKeyHashes) {
            const used = sql
              .exec("SELECT key_hash FROM benefit_duplicate_keys WHERE key_hash = ?", keyHash)
              .toArray();
            if (used.length > 0) return { kind: "benefit-already-used" };
          }
        }
        sql.exec(
          `INSERT INTO interview_reservations (ticket_code, applicant_slug, starts_at_iso, jst_date,
            reserved_at_iso, case_study_consent, benefit_applied, status, calendar_event_id, meet_url, interview_kind)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, ?)`,
          reservation.ticketCode,
          reservation.applicantSlug,
          reservation.startsAtIso,
          reservation.jstDate,
          reservation.reservedAtIso,
          reservation.caseStudyConsent ? 1 : 0,
          reservation.benefitApplied ? 1 : 0,
          reservation.interviewKind,
        );
        if (reservation.benefitApplied) {
          for (const keyHash of benefitKeyHashes) {
            sql.exec(
              "INSERT INTO benefit_duplicate_keys (key_hash, ticket_code) VALUES (?, ?)",
              keyHash,
              reservation.ticketCode,
            );
          }
        }
        return { kind: "inserted" };
      }),
    confirmReservation: ({ ticketCode, calendarEventId, meetUrl }) => {
      sql.exec(
        "UPDATE interview_reservations SET status = 'confirmed', calendar_event_id = ?, meet_url = ? WHERE ticket_code = ?",
        calendarEventId,
        meetUrl,
        ticketCode,
      );
    },
    releaseStalePendingReservations: (cutoffIso) => {
      runAtomically(() => {
        sql.exec(
          "DELETE FROM benefit_duplicate_keys WHERE ticket_code IN (SELECT ticket_code FROM interview_reservations WHERE status = 'pending' AND reserved_at_iso <= ?)",
          cutoffIso,
        );
        sql.exec(
          "DELETE FROM interview_reservations WHERE status = 'pending' AND reserved_at_iso <= ?",
          cutoffIso,
        );
      });
    },
    releasePendingReservation: (ticketCode) => {
      runAtomically(() => {
        const pending = rows(
          "SELECT * FROM interview_reservations WHERE ticket_code = ? AND status = 'pending'",
          ticketCode,
        );
        if (pending.length === 0) return;
        sql.exec("DELETE FROM benefit_duplicate_keys WHERE ticket_code = ?", ticketCode);
        sql.exec("DELETE FROM interview_reservations WHERE ticket_code = ?", ticketCode);
      });
    },
    recordTicketFirstEvent: ({ hourIso, kind, ticketCode }) => {
      sql.exec(
        "INSERT OR IGNORE INTO ticket_first_events (event_kind, ticket_code, first_hour_iso) VALUES (?, ?, ?)",
        kind,
        ticketCode,
        hourIso,
      );
    },
    countTicketHourlyEvents: (): TicketHourlyEventCount[] =>
      sql
        .exec<{ first_hour_iso: string; event_kind: TicketHourlyEventKind; event_count: number }>(
          "SELECT first_hour_iso, event_kind, COUNT(*) AS event_count FROM ticket_first_events GROUP BY first_hour_iso, event_kind",
        )
        .toArray()
        .map((row) => ({ hourIso: row.first_hour_iso, kind: row.event_kind, count: row.event_count })),
    insertTicketPrintJob: (job) => sql.exec("INSERT INTO ticket_print_jobs (job_token, status, requested_at_ms, serial, ticket_code, issued_at_seconds, print_result_code) VALUES (?, ?, ?, ?, ?, ?, ?)", job.jobToken, job.status, job.requestedAtEpochMilliseconds, job.serial, job.ticketCode, job.issuedAtEpochSeconds, job.printResultCode),
    findTicketPrintJob: (jobToken) => { const found = rows("SELECT * FROM ticket_print_jobs WHERE job_token = ?", jobToken) as unknown as TicketPrintJobRow[]; return found.length === 0 ? null : toTicketPrintJob(found[0]); },
    listTicketPrintJobs: () => (rows("SELECT * FROM ticket_print_jobs ORDER BY requested_at_ms ASC") as unknown as TicketPrintJobRow[]).map(toTicketPrintJob),
    updateTicketPrintJob: (job) => sql.exec("UPDATE ticket_print_jobs SET status = ?, serial = ?, ticket_code = ?, issued_at_seconds = ?, print_result_code = ? WHERE job_token = ?", job.status, job.serial, job.ticketCode, job.issuedAtEpochSeconds, job.printResultCode, job.jobToken),
    allocateTicketSerial: (maximumSerial) => runAtomically(() => { const found = sql.exec<{ next_serial: number }>("SELECT next_serial FROM ticket_serial_counter WHERE id = 1").toArray()[0].next_serial; if (found > maximumSerial) return null; sql.exec("UPDATE ticket_serial_counter SET next_serial = ? WHERE id = 1", found + 1); return found; }),
    recordPrinterPoll: (input) => sql.exec("UPDATE ticket_printer_state SET last_poll_ms = ?, last_status_code = ? WHERE id = 1", input.printerLastPollEpochMilliseconds, input.printerLastStatusCode),
    getPrinterPoll: () => { const row = sql.exec<{ last_poll_ms: number | null; last_status_code: string | null }>("SELECT last_poll_ms, last_status_code FROM ticket_printer_state WHERE id = 1").toArray()[0]; return { printerLastPollEpochMilliseconds: row.last_poll_ms, printerLastStatusCode: row.last_status_code }; },
    saveExitStaffMessage: (message) => sql.exec("UPDATE ticket_printer_state SET exit_staff_message = ? WHERE id = 1", message),
    getExitStaffMessage: () => sql.exec<{ exit_staff_message: string }>("SELECT exit_staff_message FROM ticket_printer_state WHERE id = 1").toArray()[0].exit_staff_message,
  };
};
