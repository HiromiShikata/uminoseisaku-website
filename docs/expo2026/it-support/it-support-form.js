import { trackFormSubmit } from "../../js/ga4.js";

export const RELAY_URL =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
export const FORM_ID =
  "1FAIpQLSfMPiDLqVliod-kbX5Jw8LbiD4jM2Kksi-m_7KwZveDy81JZA";

export const ENTRY_IDS = {
  company: "entry.2006318402",
  name: "entry.1608491366",
  email: "entry.379671823",
  phone: "entry.1469897948",
  consultation: "entry.1353925468",
};

export const CLOSES_AT_MS = Date.parse("2026-12-16T08:00:00Z");
export const REQUEST_TIMEOUT_MS = 15000;
export const INPUT_ERROR_MESSAGE = "入力内容をご確認ください。";
export const SEND_ERROR_MESSAGE =
  "送信できませんでした。時間をおいて、もう一度お試しください。";

const REQUIRED_KEYS = ["company", "name", "email"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isApplicationClosed(nowMs) {
  return nowMs >= CLOSES_AT_MS;
}

export function applyClosedState({ form, thanks, closed }) {
  form.hidden = true;
  thanks.hidden = true;
  closed.hidden = false;
  if (typeof closed.scrollIntoView === "function") {
    closed.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

export function buildFormFields(input) {
  for (const key of REQUIRED_KEYS) {
    if (typeof input[key] !== "string" || input[key].trim() === "") {
      throw new Error(`required field is empty: ${key}`);
    }
  }
  if (!EMAIL_PATTERN.test(input.email.trim())) {
    throw new Error("email is not a valid address");
  }
  const fields = {};
  for (const key of Object.keys(ENTRY_IDS)) {
    const value = typeof input[key] === "string" ? input[key].trim() : "";
    fields[ENTRY_IDS[key]] = value;
  }
  return fields;
}

export async function readRelayOutcome(response) {
  if (!response.ok) {
    throw new Error(`relay responded with status ${response.status}`);
  }
  const outcome = await response.json();
  if (outcome === null || typeof outcome !== "object" || outcome.result !== "ok") {
    throw new Error("form submission was not accepted");
  }
}

export async function postApplication(fields, fetchImpl, signal) {
  const response = await fetchImpl(RELAY_URL, {
    method: "POST",
    body: JSON.stringify({ formId: FORM_ID, fields: fields }),
    signal,
  });
  await readRelayOutcome(response);
}

export function createSubmitHandler(options) {
  const { readInput, errorElement, button, fetchImpl, onAccepted, onClosed, nowMs } = options;
  return async (event) => {
    event.preventDefault();
    errorElement.hidden = true;
    errorElement.textContent = "";
    if (isApplicationClosed(nowMs())) {
      onClosed();
      return;
    }
    let fields;
    try {
      fields = buildFormFields(readInput());
    } catch (error) {
      console.error(error);
      errorElement.textContent = INPUT_ERROR_MESSAGE;
      errorElement.hidden = false;
      return;
    }
    button.disabled = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      await postApplication(fields, fetchImpl, controller.signal);
      trackFormSubmit(window, "expo2026-it-support");
      onAccepted();
    } catch (error) {
      console.error(error);
      errorElement.textContent = SEND_ERROR_MESSAGE;
      errorElement.hidden = false;
      button.disabled = false;
    } finally {
      clearTimeout(timer);
    }
  };
}
