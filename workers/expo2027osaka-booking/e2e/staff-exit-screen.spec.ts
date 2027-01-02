import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { startIsolatedBookingWorker, type IsolatedBookingWorker } from "./isolated-booking-worker.ts";

const printerMac = "00:11:22:33:44:55";

test.describe.configure({ mode: "serial" });
test.setTimeout(120_000);

let isolatedWorker: IsolatedBookingWorker;
let staffAccessKey = "";
let printerPassword = "";

const printerRequest = (apiBaseUrl: string, path: string, init: RequestInit = {}): Promise<Response> =>
  fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: `Basic ${Buffer.from(`printer:${printerPassword}`).toString("base64")}`,
    },
  });

// Plays the printer: poll, fetch the job image, confirm with a CloudPRNT result code.
const playPrinter = async (apiBaseUrl: string, resultCode: string): Promise<void> => {
  const poll = await printerRequest(apiBaseUrl, "/cloudprnt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ printerMAC: printerMac, statusCode: "200" }),
  });
  const { jobToken } = (await poll.json()) as { jobToken: string };
  const image = await printerRequest(apiBaseUrl, `/cloudprnt?type=image/png&mac=${printerMac}&token=${jobToken}`);
  expect(image.status).toBe(200);
  const confirm = await printerRequest(apiBaseUrl, `/cloudprnt?code=${resultCode}&token=${jobToken}`, { method: "DELETE" });
  expect(confirm.status).toBe(200);
};

// Queues a print from the staff API, then plays the printer for it.
const printOneTicket = async (apiBaseUrl: string, resultCode: string): Promise<void> => {
  const queued = await fetch(`${apiBaseUrl}/api/staff/exit/ticket-prints?key=${staffAccessKey}`, { method: "POST" });
  expect(queued.status).toBe(201);
  await playPrinter(apiBaseUrl, resultCode);
};

// Sends an idle poll so the staff screen reports a responding printer.
const pollIdlePrinter = (apiBaseUrl: string): Promise<Response> =>
  printerRequest(apiBaseUrl, "/cloudprnt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ printerMAC: printerMac, statusCode: "221" }),
  });

test.beforeAll(async () => {
  staffAccessKey = randomBytes(16).toString("hex");
  printerPassword = randomBytes(16).toString("hex");
  isolatedWorker = await startIsolatedBookingWorker({ staffAccessKey, cloudPrntBasicAuthPassword: printerPassword });
}, 150_000);

test.afterAll(async () => {
  await isolatedWorker?.stop();
});

test("shows the printed ticket in the current hour and the responding printer", async ({ page }) => {
  const { apiBaseUrl } = isolatedWorker;
  await page.goto(`${apiBaseUrl}/staff/exit?key=${staffAccessKey}`);
  await printOneTicket(apiBaseUrl, "200");
  await pollIdlePrinter(apiBaseUrl);
  await expect(page.locator("#printer-banner")).toHaveText("プリンタ応答あり");
  await expect(page.locator("#hour-current [data-count]").first()).toHaveText("1");
  await expect(page.locator("#failure-banner")).toBeHidden();
  await expect(page.locator("#connection-banner")).toBeHidden();
});

test("shows a failed print on the staff screen", async ({ page }) => {
  const { apiBaseUrl } = isolatedWorker;
  await page.goto(`${apiBaseUrl}/staff/exit?key=${staffAccessKey}`);
  await printOneTicket(apiBaseUrl, "500");
  await pollIdlePrinter(apiBaseUrl);
  await expect(page.locator("#failure-banner")).toBeVisible();
  await expect(page.locator("#failure-banner")).toContainText("印刷に失敗した券が");
});

test("a double press queues one ticket and shows the printing state until it is out", async ({ page }) => {
  const { apiBaseUrl } = isolatedWorker;
  await page.goto(`${apiBaseUrl}/staff/exit?key=${staffAccessKey}`);
  await page.locator("#print-button").dblclick();
  await expect(page.locator("#print-button")).toBeDisabled();
  await expect(page.locator("#print-status")).toBeVisible();
  const status = (await (await fetch(`${apiBaseUrl}/api/staff/exit/status?key=${staffAccessKey}`)).json()) as { queuedCount: number };
  expect(status.queuedCount).toBe(1);
  await playPrinter(apiBaseUrl, "200");
  await expect(page.locator("#print-status")).toBeHidden();
  await expect(page.locator("#print-button")).toBeEnabled();
});

test("shows the lost connection and hides the printer status", async ({ page }) => {
  const { apiBaseUrl } = isolatedWorker;
  await page.route("**/api/staff/exit/status*", (route) => route.abort());
  await page.goto(`${apiBaseUrl}/staff/exit?key=${staffAccessKey}`);
  await expect(page.locator("#connection-banner")).toBeVisible();
  await expect(page.locator("#printer-banner")).toBeHidden();
});

test("shows the printer not responding after the silence limit", async ({ page }) => {
  const { apiBaseUrl } = isolatedWorker;
  await pollIdlePrinter(apiBaseUrl);
  await page.goto(`${apiBaseUrl}/staff/exit?key=${staffAccessKey}`);
  await expect(page.locator("#printer-banner")).toHaveText("プリンタ応答あり");
  await page.waitForTimeout(35_000);
  await expect(page.locator("#printer-banner")).toHaveText("プリンタが応答していません");
});
