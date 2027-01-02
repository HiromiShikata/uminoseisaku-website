import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "@playwright/test";

export type IsolatedBookingWorker = {
  apiBaseUrl: string;
  stop: () => Promise<void>;
};

const workerDirectory = fileURLToPath(new URL("..", import.meta.url));

const findFreePort = async (): Promise<number> => {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, "close");
  return port;
};

const stopProcessGroup = async (child: ChildProcess): Promise<void> => {
  if (child.pid === undefined || child.exitCode !== null) return;
  const exited = once(child, "exit");
  process.kill(-child.pid, "SIGTERM");
  await exited;
};

export type IsolatedBookingWorkerOptions = {
  staffAccessKey?: string;
  cloudPrntBasicAuthPassword?: string;
};

export const startIsolatedBookingWorker =
  async (options: IsolatedBookingWorkerOptions = {}): Promise<IsolatedBookingWorker> => {
    const storageDirectory = await mkdtemp(
      join(tmpdir(), "expo2027-booking-worker-"),
    );
    const calendarPort = await findFreePort();
    const workerPort = await findFreePort();
    const inspectorPort = await findFreePort();
    const calendar = spawn("node", ["scripts/fake-google-calendar.ts"], {
      cwd: workerDirectory,
      detached: true,
      stdio: "ignore",
      env: { ...process.env, FAKE_CALENDAR_PORT: String(calendarPort) },
    });
    const calendarBaseUrl = `http://127.0.0.1:${calendarPort}`;
    const worker = spawn(
      "./node_modules/.bin/wrangler",
      [
        "dev",
        "--ip",
        "127.0.0.1",
        "--port",
        String(workerPort),
        "--inspector-port",
        String(inspectorPort),
        "--persist-to",
        storageDirectory,
        "--var",
        `GOOGLE_CALENDAR_API_BASE:${calendarBaseUrl}/calendar/v3`,
        "--var",
        `GOOGLE_OAUTH_TOKEN_ENDPOINT:${calendarBaseUrl}/token`,
        "--var",
        "GOOGLE_OAUTH_CLIENT_ID:ci-fake-client",
        "--var",
        "GOOGLE_OAUTH_CLIENT_SECRET:ci-fake-client-secret",
        "--var",
        "GOOGLE_OAUTH_REFRESH_TOKEN:ci-fake-refresh-token",
        "--var",
        "INTERVIEW_HOST_CALENDAR_IDS:host-calendar@example.com",
        "--var",
        "INTERVIEW_EVENT_CALENDAR_ID:event-calendar@example.com",
        "--var",
        "INTERVIEW_HOST_EMAILS:host@example.com",
        ...(options.staffAccessKey === undefined ? [] : ["--var", `STAFF_ACCESS_KEY:${options.staffAccessKey}`]),
        ...(options.cloudPrntBasicAuthPassword === undefined ? [] : ["--var", `CLOUDPRNT_BASIC_AUTH_PASSWORD:${options.cloudPrntBasicAuthPassword}`]),
      ],
      { cwd: workerDirectory, detached: true, stdio: "ignore" },
    );
    const apiBaseUrl = `http://127.0.0.1:${workerPort}`;
    const stop = async (): Promise<void> => {
      await stopProcessGroup(worker);
      await stopProcessGroup(calendar);
      await rm(storageDirectory, { recursive: true, force: true });
    };
    await expect
      .poll(
        () =>
          fetch(`${apiBaseUrl}/api/interview-slots`).then(
            (response) => response.status,
            () => 0,
          ),
        { timeout: 120_000 },
      )
      .toBe(200);
    return { apiBaseUrl, stop };
  };
