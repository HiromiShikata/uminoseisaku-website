import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { decode } from "fast-png";
import jsQR from "jsqr";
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

const printOneTicket = async (apiBaseUrl: string, resultCode: string): Promise<void> => {
  const queued = await fetch(`${apiBaseUrl}/api/staff/exit/ticket-prints?key=${staffAccessKey}`, { method: "POST" });
  expect(queued.status).toBe(201);
  await playPrinter(apiBaseUrl, resultCode);
};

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

test("shows a QR on the staff screen for a ticket when paper cannot be used, one code per press, and the QR opens the booking page", async ({ page }) => {
  const { apiBaseUrl } = isolatedWorker;
  const screenTicketRequests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/api/staff/exit/screen-tickets")) screenTicketRequests.push(request.url());
  });
  await page.goto(`${apiBaseUrl}/staff/exit?key=${staffAccessKey}`);
  const readQrText = async (): Promise<{ src: string; text: string }> => {
    const src = (await page.locator("#qr-image").getAttribute("src")) ?? "";
    const base64 = src.replace("data:image/png;base64,", "");
    const image = decode(Uint8Array.from(Buffer.from(base64, "base64")));
    return { src, text: jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data ?? "" };
  };
  await page.locator("#qr-button").dblclick();
  await expect(page.locator("#qr-panel")).toBeVisible();
  await expect(page.locator("#qr-expiry")).toHaveText(/^\d{2}:\d{2}まで$/);
  expect(screenTicketRequests).toHaveLength(1);
  const first = await readQrText();
  expect(first.text).toMatch(/^https:\/\/uminoseisaku\.com\/expo2027osaka\/book\/\?ticket=[0-9A-HJKMNPQRSTVWXYZ]{19}$/);
  await page.locator("#qr-close").click();
  await expect(page.locator("#qr-panel")).toBeHidden();
  await page.locator("#qr-button").click();
  await expect(page.locator("#qr-panel")).toBeVisible();
  const second = await readQrText();
  expect(second.src).not.toBe(first.src);
  expect(screenTicketRequests).toHaveLength(2);
});

test("shows a QR error when the screen ticket request fails", async ({ page }) => {
  const { apiBaseUrl } = isolatedWorker;
  await page.route("**/api/staff/exit/screen-tickets*", async (route) => {
    await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "internal-error" }) });
  });
  await page.goto(`${apiBaseUrl}/staff/exit?key=${staffAccessKey}`);
  await page.locator("#qr-button").click();
  await expect(page.locator("#qr-error")).toHaveText("QRを出せませんでした");
  await expect(page.locator("#qr-panel")).toBeHidden();
  await expect(page.locator("#qr-button")).toBeEnabled();
});
