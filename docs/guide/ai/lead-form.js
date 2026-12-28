import { trackFormSubmit } from "../../js/ga4.js";

export const FORM_ID =
  "1FAIpQLSeuZ0kH7Cw_NE2MslbEee9Qb59DUYhbOQQEQYGF3BU1BOUNdQ";
export const RELAY_URL =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";

export const ENTRY_IDS = {
  company: "entry.1543122455",
  name: "entry.1130678986",
  title: "entry.980930095",
  email: "entry.1860007695",
  employees: "entry.709612129",
  pain: "entry.1794049907",
  consent: "entry.944390555",
  utm_source: "entry.580280898",
  utm_medium: "entry.1958433839",
  utm_campaign: "entry.2024965192",
  utm_content: "entry.1118794705",
  page_url: "entry.37262755",
  record_type: "entry.233429590",
  session_id: "entry.1120563928",
  survey_option: "entry.615085078",
  survey_checked: "entry.1531026495",
  survey_selected_all: "entry.336792154",
  clicked_at: "entry.2016522068",
};

export const CONSENT_VALUE = "同意します";
export const LEAD_RECORD_TYPE = "lead";
export const SURVEY_RECORD_TYPE = "survey_click";
export const SESSION_STORAGE_KEY = "uminoLeadSession";
export const THANKS_PATH = "thanks.html";
export const SUPPORT_EMAIL = "fujiyama.miho@uminoseisaku.com";
export const REQUEST_TIMEOUT_MS = 15000;

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
const REQUIRED_KEYS = ["company", "name", "title", "email"];

export function parseUtm(search) {
  const params = new URLSearchParams(search);
  const utm = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    utm[key] = value && value.trim() !== "" ? value.trim() : null;
  }
  return utm;
}

export function createSessionId(cryptoImpl) {
  if (cryptoImpl && typeof cryptoImpl.randomUUID === "function") {
    return cryptoImpl.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function storeLeadSession(storage, session) {
  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function getSessionStorage(win) {
  try {
    return win.sessionStorage ?? null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export function buildLeadFields(form, pageUrl, search, sessionId) {
  if (typeof sessionId !== "string" || sessionId.trim() === "") {
    throw new Error("sessionId is required");
  }
  for (const key of REQUIRED_KEYS) {
    if (typeof form[key] !== "string" || form[key].trim() === "") {
      throw new Error(`required field is empty: ${key}`);
    }
  }
  if (form.consent !== true) {
    throw new Error("consent is required");
  }
  const fields = {
    [ENTRY_IDS.company]: form.company.trim(),
    [ENTRY_IDS.record_type]: LEAD_RECORD_TYPE,
    [ENTRY_IDS.session_id]: sessionId,
    [ENTRY_IDS.name]: form.name.trim(),
    [ENTRY_IDS.title]: form.title.trim(),
    [ENTRY_IDS.email]: form.email.trim(),
    [ENTRY_IDS.pain]: typeof form.pain === "string" ? form.pain.trim() : "",
    [ENTRY_IDS.consent]: CONSENT_VALUE,
    [ENTRY_IDS.page_url]: pageUrl,
  };
  if (typeof form.employees === "string" && form.employees !== "") {
    fields[ENTRY_IDS.employees] = form.employees;
  }
  const utm = parseUtm(search);
  for (const key of UTM_KEYS) {
    if (utm[key] !== null) {
      fields[ENTRY_IDS[key]] = utm[key];
    }
  }
  return fields;
}

export async function readRelayOutcome(response) {
  if (!response.ok) {
    throw new Error(`relay responded with status ${response.status}`);
  }
  const outcome = await response.json();
  if (outcome === null || typeof outcome !== "object" || outcome.result !== "ok") {
    const reason = outcome && typeof outcome === "object" ? outcome.reason : undefined;
    throw new Error(`form submission was not accepted: ${String(reason)}`);
  }
}

export function postLead(fields, fetchImpl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return fetchImpl(RELAY_URL, {
    method: "POST",
    body: JSON.stringify({ formId: FORM_ID, fields }),
    signal: controller.signal,
  }).then(readRelayOutcome).finally(() => clearTimeout(timeout));
}

export function formatMailBody(lines) {
  return lines.map(([label, value]) => `${label}: ${value}`).join("\n");
}

export function createSubmitHandler({
  form,
  errorElement,
  button,
  fetchImpl,
  location,
  storage,
  cryptoImpl,
}) {
  return async function handleSubmit(event) {
    event.preventDefault();
    errorElement.hidden = true;
    const data = new FormData(form);
    if (String(data.get("website") ?? "") !== "") {
      location.assign(THANKS_PATH);
      return;
    }
    const pageUrl = `${location.origin}${location.pathname}`;
    const sessionId = createSessionId(cryptoImpl);
    let fields;
    try {
      fields = buildLeadFields(
        {
          company: String(data.get("company") ?? ""),
          name: String(data.get("name") ?? ""),
          title: String(data.get("title") ?? ""),
          email: String(data.get("email") ?? ""),
          employees: String(data.get("employees") ?? ""),
          pain: String(data.get("pain") ?? ""),
          consent: data.get("consent") === "on",
        },
        pageUrl,
        location.search,
        sessionId,
      );
    } catch (error) {
      showError(
        errorElement,
        `入力内容を確認してください。（${error.message}）`,
      );
      return;
    }
    button.disabled = true;
    try {
      await postLead(fields, fetchImpl);
    } catch (error) {
      button.disabled = false;
      showError(
        errorElement,
        `送信できませんでした。時間をおいて再度お試しいただくか、${SUPPORT_EMAIL} までメールでご連絡ください。`,
      );
      const mailLink = document.createElement("a");
      mailLink.href = `mailto:info@uminoseisaku.com?subject=${encodeURIComponent("資料請求フォームの送信")}&body=${encodeURIComponent(formatMailBody([
        ["会社名", data.get("company") ?? ""],
        ["お名前", data.get("name") ?? ""],
        ["役職", data.get("title") ?? ""],
        ["メールアドレス", data.get("email") ?? ""],
        ["従業員数", data.get("employees") ?? ""],
        ["いま一番手間のかかっている業務", data.get("pain") ?? ""],
      ]))}`;
      mailLink.textContent = "メールで連絡";
      errorElement.append(" ", mailLink);
      return;
    }
    try {
      if (storage === null || storage === undefined) {
        console.error(
          "session could not be stored",
          new Error("session could not be stored."),
        );
      } else {
        storeLeadSession(storage, {
          sessionId,
          company: String(data.get("company") ?? "").trim(),
          name: String(data.get("name") ?? "").trim(),
          title: String(data.get("title") ?? "").trim(),
          email: String(data.get("email") ?? "").trim(),
          utm: parseUtm(location.search),
        });
      }
    } catch (error) {
      console.error(error);
    }
    trackFormSubmit(window, "guide-ai-lead");
    location.assign(THANKS_PATH);
  };
}

function showError(element, message) {
  element.textContent = message;
  element.hidden = false;
}

if (typeof document !== "undefined") {
  const form = document.getElementById("lead-form");
  if (form) {
    const errorElement = document.getElementById("lead-error");
    const button = document.getElementById("lead-submit");
    const handler = createSubmitHandler({
      form,
      errorElement,
      button,
      fetchImpl: (...args) => window.fetch(...args),
      location: window.location,
      storage: getSessionStorage(window),
      cryptoImpl: window.crypto,
    });
    form.addEventListener("submit", handler);
  }
}
