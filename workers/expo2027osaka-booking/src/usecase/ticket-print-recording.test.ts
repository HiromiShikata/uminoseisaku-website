import { describe, expect, it } from "vitest";
import { createTestDependencies, fixedNowEpochMilliseconds } from "../test-support/booking-fixture.ts";
import { confirmTicketPrintJob, fetchTicketPrintJob, requestTicketPrint } from "./ticket-print.ts";

const addPrintStoreCapabilities = (deps: Parameters<typeof requestTicketPrint>[0]) => {
  const jobs = new Map<string, Awaited<ReturnType<typeof requestTicketPrint>>>();
  let poll: { printerLastPollEpochMilliseconds: number | null; printerLastStatusCode: string | null } = {
    printerLastPollEpochMilliseconds: null,
    printerLastStatusCode: null,
  };
  let message = "";
  Object.assign(deps.store, {
    insertTicketPrintJob: (job: Awaited<ReturnType<typeof requestTicketPrint>>) => jobs.set(job.jobToken, job),
    findTicketPrintJob: (jobToken: string) => jobs.get(jobToken) ?? null,
    listTicketPrintJobs: () => [...jobs.values()],
    updateTicketPrintJob: (job: Awaited<ReturnType<typeof requestTicketPrint>>) => jobs.set(job.jobToken, job),
    allocateTicketSerial: (maximumSerial: number) => {
      const serial = jobs.size + 1;
      return serial > maximumSerial ? null : serial;
    },
    recordPrinterPoll: (input: typeof poll & { printerLastStatusCode: string }) => { poll = input; },
    getPrinterPoll: () => poll,
    saveExitStaffMessage: (nextMessage: string) => { message = nextMessage; },
    getExitStaffMessage: () => message,
  });
};

const issueJob = async (deps: Parameters<typeof requestTicketPrint>[0]) => {
  const requested = await requestTicketPrint(deps);
  const issued = await fetchTicketPrintJob(deps, {
    jobToken: requested.jobToken,
    nowEpochMilliseconds: fixedNowEpochMilliseconds,
  });
  expect(issued.kind).toBe("issued");
  if (issued.kind !== "issued") throw new Error("expected an issued ticket print job");
  return issued;
};

describe("confirmTicketPrintJob records printed tickets", () => {
  it("records a successful issued job once even when it is confirmed twice", async () => {
    const { deps, store } = createTestDependencies();
    addPrintStoreCapabilities(deps);
    const issued = await issueJob(deps);

    await confirmTicketPrintJob(deps, {
      jobToken: issued.job.jobToken,
      printResultCode: "200 OK",
      nowEpochMilliseconds: fixedNowEpochMilliseconds,
    });
    await confirmTicketPrintJob(deps, {
      jobToken: issued.job.jobToken,
      printResultCode: "200 Already Confirmed",
      nowEpochMilliseconds: fixedNowEpochMilliseconds + 1_000,
    });

    expect(store.countTicketHourlyEvents()).toEqual([
      { hourIso: "2027-01-13T00:00:00.000Z", kind: "printed", count: 1 },
    ]);
  });

  it("marks a non-200 confirmation failed without recording a printed event", async () => {
    const { deps, store } = createTestDependencies();
    addPrintStoreCapabilities(deps);
    const issued = await issueJob(deps);

    const result = await confirmTicketPrintJob(deps, {
      jobToken: issued.job.jobToken,
      printResultCode: "500 Internal Server Error",
      nowEpochMilliseconds: fixedNowEpochMilliseconds,
    });

    expect(result).toMatchObject({ kind: "recorded", job: { status: "failed", printResultCode: "500 Internal Server Error" } });
    expect(store.countTicketHourlyEvents()).toEqual([]);
  });
});
