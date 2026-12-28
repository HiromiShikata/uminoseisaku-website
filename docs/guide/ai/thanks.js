import {
  ENTRY_IDS,
  formatMailBody,
  SESSION_STORAGE_KEY,
  SURVEY_RECORD_TYPE,
  createSessionId,
  getSessionStorage,
  parseUtm,
  postLead,
} from "./lead-form.js";

export const THANKS_DOWNLOAD_DELAY_MS = 60000;
export const SURVEY_OPTIONS = [
  "どの業務から生成AIを使えばよいか分からない",
  "ChatGPTなどを試したが、業務に定着しない",
  "情報漏えいなど、安全面のルールが決められない",
  "費用の目安が分からない",
  "今使っているシステムや表計算とつなげたい",
  "社内に進められる人がいない",
  "相談できる開発会社が見つからない",
  "その他",
];

export function readLeadSession(storage) {
  if (storage === null || storage === undefined) return null;
  let value;
  try {
    value = storage.getItem(SESSION_STORAGE_KEY);
  } catch (error) {
    console.error(error);
    return null;
  }
  if (value === null) return null;
  try {
    const session = JSON.parse(value);
    if (!session || typeof session.sessionId !== "string" || session.sessionId.trim() === "") return null;
    return session;
  } catch {
    return null;
  }
}

export function buildSurveyFields({ option, checked, selectedOptions, clickedAt, pageUrl, search, sessionId, session }) {
  const fields = {
    [ENTRY_IDS.record_type]: SURVEY_RECORD_TYPE,
    [ENTRY_IDS.session_id]: sessionId,
    [ENTRY_IDS.survey_option]: option,
    [ENTRY_IDS.survey_checked]: checked ? "checked" : "unchecked",
    [ENTRY_IDS.survey_selected_all]: selectedOptions.join(" / "),
    [ENTRY_IDS.clicked_at]: clickedAt,
    [ENTRY_IDS.page_url]: pageUrl,
  };
  const utm = session ? session.utm : parseUtm(search);
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    if (utm[key] !== null) {
      fields[ENTRY_IDS[key]] = utm[key];
    }
  }
  if (session) {
    fields[ENTRY_IDS.company] = session.company;
    fields[ENTRY_IDS.name] = session.name;
    fields[ENTRY_IDS.title] = session.title;
    fields[ENTRY_IDS.email] = session.email;
  }
  return fields;
}

function renderSurveyFailure(fields, retry, existing) {
  const failure = existing ?? document.createElement("p");
  failure.dataset.surveyFailure = "";
  failure.setAttribute("role", "alert");
  failure.replaceChildren("送信できませんでした。");
  const retryButton = document.createElement("button");
  retryButton.type = "button";
  retryButton.textContent = "再送";
  retryButton.addEventListener("click", () => void retry());
  const mailLink = document.createElement("a");
  mailLink.href = `mailto:info@uminoseisaku.com?subject=${encodeURIComponent("資料請求後のアンケート送信")}&body=${encodeURIComponent(formatMailBody([
    ["会社名", fields[ENTRY_IDS.company] ?? ""],
    ["お名前", fields[ENTRY_IDS.name] ?? ""],
    ["役職", fields[ENTRY_IDS.title] ?? ""],
    ["メールアドレス", fields[ENTRY_IDS.email] ?? ""],
    ["選択項目", fields[ENTRY_IDS.survey_selected_all] ?? ""],
    ["変更項目", fields[ENTRY_IDS.survey_option] ?? ""],
  ]))}`;
  mailLink.textContent = "メールで連絡";
  failure.append(" ", retryButton, " ", mailLink);
  if (!failure.isConnected) document.body.appendChild(failure);
  return failure;
}

export function createSurveyChangeHandler({ fetchImpl, clock, sessionId, session, pageUrl, search }) {
  return async function handleSurveyChange(change) {
    const fields = buildSurveyFields({ ...change, clickedAt: clock().toISOString(), pageUrl, search, sessionId, session });
    let failure;
    const send = async () => {
      try {
        await postLead(fields, fetchImpl);
        if (failure) {
          failure.remove();
          failure = undefined;
        }
      } catch (error) {
        console.error(error);
        failure = renderSurveyFailure(fields, send, failure);
      }
    };
    await send();
  };
}

export function startDownloadCountdown({ slot, webLink, delayMs = THANKS_DOWNLOAD_DELAY_MS, schedule = setTimeout }) {
  schedule(() => {
    const link = document.createElement("a");
    link.id = slot.id;
    link.className = "guide-button";
    link.href = "guide-7k2f9.pdf";
    link.setAttribute("download", "");
    link.textContent = "ダウンロード";
    slot.replaceWith(link);
    webLink.hidden = false;
  }, delayMs);
}

export function initThanksPage({ document, storage, fetchImpl, clock, search, pageUrl, cryptoImpl, schedule }) {
  const session = readLeadSession(storage);
  const sessionId = session ? session.sessionId : createSessionId(cryptoImpl);
  const resolvedPageUrl = pageUrl ?? `${window.location.origin}${window.location.pathname}`;
  const handler = createSurveyChangeHandler({ fetchImpl, clock, sessionId, session, pageUrl: resolvedPageUrl, search });
  const inputs = [...document.querySelectorAll('input[name="survey-option"]')];
  for (const input of inputs) {
    input.addEventListener("change", () => {
      const selectedOptions = inputs.filter((item) => item.checked).map((item) => item.value);
      void handler({ option: input.value, checked: input.checked, selectedOptions });
    });
  }
  startDownloadCountdown({
    slot: document.getElementById("download-slot"),
    webLink: document.getElementById("web-version-link"),
    schedule,
  });
}

if (typeof document !== "undefined" && document.getElementById("survey-form")) {
  initThanksPage({
    document,
    storage: getSessionStorage(window),
    fetchImpl: (...args) => window.fetch(...args),
    clock: () => new Date(),
    search: window.location.search,
    cryptoImpl: window.crypto,
    schedule: (callback, ms) => window.setTimeout(callback, ms),
  });
}
