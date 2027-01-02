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
      name: "a repeated ticket in one hour and kind counts once, other kinds and hours count separately",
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
        { hourIso: "2027-01-13T11:00:00.000Z", kind: "printed", count: 1 },
      ],
    },
  ])("$name", ({ events, expected }) => {
    const database = new DatabaseSync(":memory:");
    createExpoReservationTables(createSqlStorage(database));
    const store = createStore(database);
    for (const event of events) store.recordTicketHourlyEvent(event);
    expect(store.countTicketHourlyEvents()).toEqual(expected);
  });

  it("re-creating the tables on existing storage keeps the rows already recorded", () => {
    const database = new DatabaseSync(":memory:");
    const sql = createSqlStorage(database);
    createExpoReservationTables(sql);
    const store = createStore(database);
    store.recordTicketHourlyEvent({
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
