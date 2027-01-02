import { trackFormSubmit } from "../../js/ga4.js";
export const FORM_ID =
  "1FAIpQLSeuZ0kH7Cw_NE2MslbEee9Qb59DUYhbOQQEQYGF3BU1BOUNdQ";
export const RELAY_URL =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
export const SLOTS_RELAY_URL = RELAY_URL.replace(
  "google-forms/submissions",
  "consultation-slots",
);
export const ENTRY_IDS = {
  company: "entry.1543122455",
  name: "entry.1130678986",
  email: "entry.1860007695",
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
export const CONSENT_VALUE = "同意します",
  LEAD_RECORD_TYPE = "lead",
  SURVEY_RECORD_TYPE = "survey_click",
  SESSION_STORAGE_KEY = "uminoLeadSession",
  SLOTS_STORAGE_KEY = "uminoConsultationSlots",
  THANKS_PATH = "thanks.html",
  SUPPORT_EMAIL = "fujiyama.miho@uminoseisaku.com",
  REQUEST_TIMEOUT_MS = 15000;
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"],
  REQUIRED_KEYS = ["company", "name", "email"];
export function parseUtm(search) {
  const p = new URLSearchParams(search),
    u = {};
  for (const k of UTM_KEYS) u[k] = p.get(k)?.trim() || null;
  return u;
}
export function createSessionId(c) {
  return (
    c?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}
export function storeLeadSession(s, x) {
  s.setItem(SESSION_STORAGE_KEY, JSON.stringify(x));
}
export function getSessionStorage(w) {
  try {
    return w.sessionStorage ?? null;
  } catch (e) {
    console.error(e);
    return null;
  }
}
export function buildLeadFields(form, pageUrl, search, sessionId) {
  if (!sessionId?.trim()) throw Error("sessionId is required");
  for (const k of REQUIRED_KEYS)
    if (typeof form[k] !== "string" || !form[k].trim())
      throw Error(`required field is empty: ${k}`);
  if (form.consent !== true) throw Error("consent is required");
  const f = {
    [ENTRY_IDS.company]: form.company.trim(),
    [ENTRY_IDS.record_type]: LEAD_RECORD_TYPE,
    [ENTRY_IDS.session_id]: sessionId,
    [ENTRY_IDS.name]: form.name.trim(),
    [ENTRY_IDS.email]: form.email.trim(),
    [ENTRY_IDS.consent]: CONSENT_VALUE,
    [ENTRY_IDS.page_url]: pageUrl,
  };
  for (const k of UTM_KEYS) {
    const v = parseUtm(search)[k];
    if (v) f[ENTRY_IDS[k]] = v;
  }
  return f;
}
export async function readRelayOutcome(r) {
  if (!r.ok) throw Error(`relay responded with status ${r.status}`);
  const o = await r.json();
  if (!o || o.result !== "ok")
    throw Error(`form submission was not accepted: ${String(o?.reason)}`);
  return typeof o.bookingToken === "string" && o.bookingToken
    ? o.bookingToken
    : null;
}
export function postLead(fields, fetchImpl) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), REQUEST_TIMEOUT_MS);
  return fetchImpl(RELAY_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify({ formId: FORM_ID, fields }),
    signal: c.signal,
  })
    .then(readRelayOutcome)
    .finally(() => clearTimeout(t));
}
export async function prefetchConsultationSlots(fetchImpl, storage) {
  const r = await fetchImpl(SLOTS_RELAY_URL, { method: "GET" }),
    body = await r.json();
  if (r.status !== 200 || body.status !== 200)
    throw Error(`slots responded with status ${r.status}`);
  storage?.setItem(
    SLOTS_STORAGE_KEY,
    JSON.stringify({ fetchedAt: new Date().toISOString(), ...body }),
  );
  return body;
}
function showError(e, m) {
  e.textContent = m;
  e.hidden = false;
}

function showLeadSendFailure(element, data) {
  element.replaceChildren();
  element.append(
    document.createTextNode(
      "送信できませんでした。時間をおいて再度お試しください。",
    ),
  );
  const link = document.createElement("a");
  link.href = `mailto:info@uminoseisaku.com?subject=${encodeURIComponent("資料請求の送信について")}&body=${encodeURIComponent(`会社名: ${data.company}\nお名前: ${data.name}\nメールアドレス: ${data.email}`)}`;
  link.textContent = "メールでお問い合わせください。";
  element.append(" ", link);
  element.hidden = false;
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
  return async (ev) => {
    ev.preventDefault();
    errorElement.hidden = true;
    const d = new FormData(form);
    if (String(d.get("website") || "")) {
      location.assign(THANKS_PATH);
      return;
    }
    const sessionId = createSessionId(cryptoImpl),
      data = {
        company: String(d.get("company") || ""),
        name: String(d.get("name") || ""),
        email: String(d.get("email") || ""),
        consent:
          form.querySelector('input[name="consent"][type="checkbox"]')
            ?.checked === true,
      };
    let fields;
    try {
      fields = buildLeadFields(
        data,
        `${location.origin}${location.pathname}`,
        location.search,
        sessionId,
      );
    } catch (e) {
      showError(errorElement, `入力内容を確認してください。（${e.message}）`);
      return;
    }
    button.disabled = true;
    let bookingToken;
    try {
      bookingToken = await postLead(fields, fetchImpl);
    } catch (e) {
      button.disabled = false;
      showLeadSendFailure(errorElement, data);
      return;
    }
    try {
      storage &&
        storeLeadSession(storage, {
          ...data,
          sessionId,
          utm: parseUtm(location.search),
          bookingToken: bookingToken ?? null,
        });
    } catch (e) {
      console.error(e);
    }
    trackFormSubmit(window, "guide-ai-lead");
    location.assign(THANKS_PATH);
  };
}
if (typeof document !== "undefined") {
  const form = document.getElementById("lead-form");
  if (form) {
    const storage = getSessionStorage(window);
    const errorElement = document.getElementById("lead-error"),
      button = document.getElementById("lead-submit");
    form.addEventListener(
      "submit",
      createSubmitHandler({
        form,
        errorElement,
        button,
        fetchImpl: (...a) => window.fetch(...a),
        location: window.location,
        storage,
        cryptoImpl: window.crypto,
      }),
    );
    if (storage)
      prefetchConsultationSlots((...a) => window.fetch(...a), storage).catch(
        console.error,
      );
  }
}
