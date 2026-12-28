import { trackFormSubmit } from "../js/ga4.js";

export const FORM_ID =
  "1FAIpQLSfSeUaT_09xMc_pFj9Godn_AEYw3-Iw6jb_YJ1Hm6hnJAn4Uw";
export const RELAY_URL =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
export const ENTRY_IDS = {
  company: "entry.524857051",
  name: "entry.1230872846",
  email: "entry.1155201483",
  phone: "entry.832572244",
  purpose: "entry.1571331199",
  data: "entry.1005249628",
  timing: "entry.1460007534",
  consent: "entry.408621936",
};
export const CONSENT_VALUE = "同意します";
export const REQUEST_TIMEOUT_MS = 15000;
const REQUIRED_KEYS = ["company", "name", "email", "purpose"];

export function buildInquiryFields(form) {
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
    [ENTRY_IDS.purpose]: text(form.purpose),
    [ENTRY_IDS.data]: text(form.data),
    [ENTRY_IDS.timing]: text(form.timing),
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

export function postInquiry(fields, fetchImpl) {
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
  return async function handleSubmit(event) {
    event.preventDefault();
    errorElement.hidden = true;
    statusElement.hidden = true;
    const website = form.elements.namedItem("website");
    if (website.value !== "") {
      statusElement.hidden = false;
      return;
    }
    for (const key of REQUIRED_KEYS) {
      const field = form.elements.namedItem(key);
      if (field.value.trim() === "") field.value = "";
    }
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const fields = buildInquiryFields({
      company: String(data.get("company") ?? ""),
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      purpose: String(data.get("purpose") ?? ""),
      data: String(data.get("data") ?? ""),
      timing: String(data.get("timing") ?? ""),
      consent: data.get("consent") === "on",
    });
    button.disabled = true;
    try {
      await postInquiry(fields, fetchImpl);
    } catch (error) {
      console.error(error);
      button.disabled = false;
      errorElement.hidden = false;
      return;
    }
    statusElement.hidden = false;
    trackFormSubmit(window, "data-analysis-inquiry");
  };
}

if (typeof document !== "undefined") {
  const form = document.getElementById("inquiry-form");
  if (form)
    form.addEventListener(
      "submit",
      createSubmitHandler({
        form,
        errorElement: document.getElementById("inquiry-error"),
        statusElement: document.getElementById("inquiry-status"),
        button: document.getElementById("inquiry-submit"),
        fetchImpl: (...args) => window.fetch(...args),
      }),
    );
}
