import { trackFormSubmit } from "../js/ga4.js";

export const FORM_ID =
  "1FAIpQLSdsaGhC4VevUWFGaGSXkQupl7SmAwHzCWjBjldagBbPQ9aVUg";
export const RELAY_URL =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
export const ENTRY_IDS = {
  company: "entry.1170325425",
  name: "entry.940426816",
  email: "entry.527380133",
  phone: "entry.1524944636",
  detail: "entry.2107954763",
  consent: "entry.1351694189",
};
export const CONSENT_VALUE = "同意します";
export const REQUEST_TIMEOUT_MS = 15000;
export const FORM_NAME = "partner-inquiry";
const REQUIRED_KEYS = ["company", "name", "email"];

export function buildPartnerFields(form) {
  for (const key of REQUIRED_KEYS) {
    if (typeof form[key] !== "string" || form[key].trim() === "")
      throw new Error(`required field is empty: ${key}`);
  }
  if (form.consent !== true) throw new Error("consent is required");
  const text = (value) => (typeof value === "string" ? value.trim() : "");
  return {
    [ENTRY_IDS.company]: text(form.company),
    [ENTRY_IDS.name]: text(form.name),
    [ENTRY_IDS.email]: text(form.email),
    [ENTRY_IDS.phone]: text(form.phone),
    [ENTRY_IDS.detail]: text(form.detail),
    [ENTRY_IDS.consent]: CONSENT_VALUE,
  };
}

export async function readRelayOutcome(response) {
  if (!response.ok)
    throw new Error(`relay responded with status ${response.status}`);
  const outcome = await response.json();
  if (
    outcome === null ||
    typeof outcome !== "object" ||
    outcome.result !== "ok"
  ) {
    const reason =
      outcome && typeof outcome === "object" ? outcome.reason : undefined;
    throw new Error(`form submission was not accepted: ${String(reason)}`);
  }
}

export function postPartnerInquiry(fields, fetchImpl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return fetchImpl(RELAY_URL, {
    method: "POST",
    body: JSON.stringify({ formId: FORM_ID, fields }),
    signal: controller.signal,
  })
    .then(readRelayOutcome)
    .finally(() => clearTimeout(timeout));
}

export function createSubmitHandler({
  form,
  errorElement,
  statusElement,
  button,
  fetchImpl,
}) {
  let inFlight = false;
  return async function handleSubmit(event) {
    event.preventDefault();
    errorElement.hidden = true;
    statusElement.hidden = true;
    if (inFlight) return;
    const website = form.elements.namedItem("website");
    if (website.value !== "") {
      statusElement.hidden = false;
      return;
    }
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    let fields;
    try {
      fields = buildPartnerFields({
        company: String(data.get("company") ?? ""),
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        phone: String(data.get("phone") ?? ""),
        detail: String(data.get("detail") ?? ""),
        consent: data.get("consent") === "on",
      });
    } catch (error) {
      console.error(error);
      errorElement.hidden = false;
      return;
    }
    inFlight = true;
    button.disabled = true;
    try {
      await postPartnerInquiry(fields, fetchImpl);
    } catch (error) {
      console.error(error);
      button.disabled = false;
      inFlight = false;
      errorElement.hidden = false;
      return;
    }
    button.disabled = true;
    statusElement.hidden = false;
    trackFormSubmit(window, FORM_NAME);
  };
}

if (typeof document !== "undefined") {
  const form = document.getElementById("partner-form");
  if (form) {
    form.addEventListener(
      "submit",
      createSubmitHandler({
        form,
        errorElement: document.getElementById("partner-error"),
        statusElement: document.getElementById("partner-status"),
        button: document.getElementById("partner-submit"),
        fetchImpl: (...args) => window.fetch(...args),
      }),
    );
    document.getElementById("partner-submit").disabled = false;
  }
}
