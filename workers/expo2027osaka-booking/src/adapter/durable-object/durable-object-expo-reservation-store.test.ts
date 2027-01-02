import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  createDurableObjectExpoReservationStore,
  createExpoReservationTables,
} from "./durable-object-expo-reservation-store.ts";

type SqliteRow = Record<string, string | number | null>;

const createSqlStorage = (database: DatabaseSync): SqlStorage => {
  const exec = (query: string, ...bindings: (string | number)[]) => {
    const statement = database.prepare(query);
    const isReadQuery = /^\s*(SELECT|WITH|PRAGMA)/i.test(query);
    const rows: SqliteRow[] = isReadQuery ? (statement.all(...bindings) as SqliteRow[]) : [];
    if (!isReadQuery) statement.run(...bindings);
    return { toArray: () => rows };
  };
  return { exec } as unknown as SqlStorage;
};

const createStore = (database: DatabaseSync) =>
  createDurableObjectExpoReservationStore({
    sql: createSqlStorage(database),
    runAtomically: (work) => work(),
  });

describe("durable object store counts ticket hourly events", () => {
  it.each([
    {
      name: "a ticket counts only in the hour of its first event per kind, other tickets and kinds count separately",
      events: [
        { hourIso: "2027-01-13T10:00:00.000Z", kind: "printed" as const, ticketCode: "AAAA1111BBBB2222" },
        { hourIso: "2027-01-13T10:00:00.000Z", kind: "printed" as const, ticketCode: "AAAA1111BBBB2222" },
        { hourIso: "2027-01-13T10:00:00.000Z", kind: "printed" as const, ticketCode: "CCCC3333DDDD4444" },
        { hourIso: "2027-01-13T10:00:00.000Z", kind: "qr-opened" as const, ticketCode: "AAAA1111BBBB2222" },
        { hourIso: "2027-01-13T11:00:00.000Z", kind: "printed" as const, ticketCode: "AAAA1111BBBB2222" },
      ],
      expected: [
        { hourIso: "2027-01-13T10:00:00.000Z", kind: "printed", count: 2 },
        { hourIso: "2027-01-13T10:00:00.000Z", kind: "qr-opened", count: 1 },
      ],
    },
  ])("$name", ({ events, expected }) => {
    const database = new DatabaseSync(":memory:");
    createExpoReservationTables(createSqlStorage(database));
    const store = createStore(database);
    for (const event of events) store.recordTicketFirstEvent(event);
    expect(store.countTicketHourlyEvents()).toEqual(expected);
  });

  it("re-creating the tables on existing storage keeps the rows already recorded", () => {
    const database = new DatabaseSync(":memory:");
    const sql = createSqlStorage(database);
    createExpoReservationTables(sql);
    const store = createStore(database);
    store.recordTicketFirstEvent({
      hourIso: "2027-01-13T10:00:00.000Z",
      kind: "printed",
      ticketCode: "AAAA1111BBBB2222",
    });
    createExpoReservationTables(sql);
    expect(store.countTicketHourlyEvents()).toEqual([
      { hourIso: "2027-01-13T10:00:00.000Z", kind: "printed", count: 1 },
    ]);
  });
});

describe("durable object store interview kinds and limits", () => {
  it("creates the interview_kind column with human as the legacy default", () => {
    const database = new DatabaseSync(":memory:");
    const sql = createSqlStorage(database);
    createExpoReservationTables(sql);
    const columns = sql.exec("PRAGMA table_info(interview_reservations)").toArray() as Array<{ name: string; dflt_value: string | null }>;
    expect(columns.find((column) => column.name === "interview_kind")).toMatchObject({ dflt_value: "'human'" });
  });

  it("allows three active AI reservations at one start, then rejects only the fourth AI reservation", () => {
    const database = new DatabaseSync(":memory:");
    createExpoReservationTables(createSqlStorage(database));
    const store = createStore(database);
    const reservationAt = (ticketCode: string, interviewKind: "ai" | "human") =>
      store.insertPendingReservation({
        reservation: {
          ticketCode,
          applicantSlug: "accounting",
          startsAtIso: "2027-01-22T00:00:00.000Z",
          jstDate: "2027-01-22",
          reservedAtIso: "2027-01-21T15:00:00.000Z",
          caseStudyConsent: false,
          benefitApplied: false,
          status: "pending",
          calendarEventId: null,
          meetUrl: null,
          interviewKind,
        },
        benefitKeyHashes: [],
        limits: { dailyLimit: 1, benefitLimit: 10, aiConcurrentLimit: 3 },
      });
    expect(reservationAt("AI-STORE-01", "ai")).toEqual({ kind: "inserted" });
    expect(reservationAt("AI-STORE-02", "ai")).toEqual({ kind: "inserted" });
    expect(reservationAt("AI-STORE-03", "ai")).toEqual({ kind: "inserted" });
    expect(reservationAt("AI-STORE-04", "ai")).toEqual({ kind: "slot-taken" });
    expect(reservationAt("HUMAN-STORE-01", "human")).toEqual({ kind: "inserted" });
  });
});
