import {
  ENTRY_IDS,
  SESSION_STORAGE_KEY,
  SLOTS_STORAGE_KEY,
  SURVEY_RECORD_TYPE,
  RELAY_URL,
  getSessionStorage,
} from "./lead-form.js";
import { trackGa4Event } from "../../js/ga4.js";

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
export const SLOTS_RELAY_URL = RELAY_URL.replace(
  "google-forms/submissions",
  "consultation-slots",
);
export const BOOKING_RELAY_URL = RELAY_URL.replace(
  "google-forms/submissions",
  "consultation-bookings",
);
const BOOKING_PAGE_URL = "https://calendar.app.google/ToZgJyJXy7GNN57M6";
const SURVEY_TIMEOUT_MS = 15000;
const SURVEY_SUPPORT_EMAIL = "info@uminoseisaku.com";

export function readLeadSession(storage) {
  try {
    const value = storage?.getItem(SESSION_STORAGE_KEY);
    const session = value && JSON.parse(value);
    return session?.sessionId ? session : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function postConsultationSlots(fetchImpl) {
  const response = await fetchImpl(SLOTS_RELAY_URL, { method: "GET" });
  const body = await response.json();
  if (body.status !== 200)
    throw Error(`slots responded with status ${body.status}`);
  return body;
}

export function postConsultationBooking({ fetchImpl, session }, slot) {
  return fetchImpl(BOOKING_RELAY_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify({
      sessionId: session.sessionId,
      start: slot.start,
      company: session.company,
      name: session.name,
      email: session.email,
    }),
  }).then(async (response) => ({
    status: response.status,
    body: await response.json(),
  }));
}

export function createBookingHandler(options) {
  return (slot) => postConsultationBooking(options, slot);
}

function appendFallback(root, message) {
  const slots = root.querySelector("#slots") || root;
  const paragraph = document.createElement("p");
  paragraph.textContent = message;
  const link = document.createElement("a");
  link.href = BOOKING_PAGE_URL;
  link.textContent = BOOKING_PAGE_URL;
  if (slots === root) {
    slots.append(paragraph, link);
    return;
  }
  slots.replaceChildren();
  slots.append(paragraph, link);
}

function formatSlotLabel(slot) {
  const start = new Date(slot.start);
  const end = new Date(slot.end);
  const date = start.toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
  const startTime = start.toLocaleTimeString("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = end.toLocaleTimeString("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${date} ${startTime}〜${endTime} を予約する`;
}

function makeSlotButton(slot, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "slot-button";
  button.dataset.slot = slot.start;
  button.textContent = formatSlotLabel(slot);
  button.addEventListener("click", () => onClick(slot, button));
  return button;
}

async function bookSlot(root, session, fetchImpl, slot, pressedButton) {
  const slotRoot = root.querySelector("#slots") || root;
  for (const button of slotRoot.querySelectorAll("button"))
    button.disabled = true;
  pressedButton.textContent = "予約処理中";
  try {
    const result = await postConsultationBooking({ fetchImpl, session }, slot);
    await renderBookingResult({
      root,
      status: result.status,
      body: result.body,
      session,
      onSlot: (nextSlot, nextButton) =>
        bookSlot(root, session, fetchImpl, nextSlot, nextButton),
    });
  } catch (error) {
    console.error(error);
    appendFallback(root, "予約を取得できませんでした。");
  }
}

function renderSlotList(root, body, session, fetchImpl) {
  const slots = root.querySelector("#slots");
  slots.replaceChildren();
  const availableSlots = (body.slots || []).slice(0, 5);
  for (const slot of availableSlots)
    slots.append(
      makeSlotButton(slot, (selectedSlot, button) => {
        if (!session) {
          appendFallback(root, "申込み内容が確認できません。");
          return;
        }
        bookSlot(root, session, fetchImpl, selectedSlot, button);
      }),
    );
  if (availableSlots.length)
    trackGa4Event(window, "consultation_slots_shown", {
      count: availableSlots.length,
    });
  return availableSlots.length > 0;
}

export async function renderBookingResult({ root, body, session, onSlot }) {
  const status = body.status;
  const slots = root.querySelector("#slots") || root;
  if (status === 201) {
    slots.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.setAttribute("aria-live", "polite");
    const dateTime = new Date(body.start).toLocaleString("ja-JP", {
      timeZone: "Asia/Tokyo",
      dateStyle: "long",
      timeStyle: "short",
    });
    paragraph.textContent = `${dateTime} に予約を確定しました。招待状と会議リンクを入力されたメールアドレスに送信しました。${body.message || ""}`;
    slots.append(paragraph);
    trackGa4Event(window, "consultation_booked", {});
    return;
  }
  if (status === 409) {
    slots.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.textContent =
      "その枠は予約済みです。以下の空き枠からお選びください。";
    slots.append(paragraph);
    for (const slot of (body.slots || []).slice(0, 5))
      slots.append(makeSlotButton(slot, onSlot || (() => {})));
    if (!(body.slots || []).length)
      appendFallback(root, "予約を取得できませんでした。");
    return;
  }
  appendFallback(root, "予約を取得できませんでした。");
  console.error("consultation booking failed", status, body);
}

function renderWeekMessage(element, offeredWeek) {
  if (!offeredWeek?.from || !offeredWeek?.to) return;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(new Date());
  const currentDate = new Date(
    `${parts.find((part) => part.type === "year").value}-${parts.find((part) => part.type === "month").value}-${parts.find((part) => part.type === "day").value}T00:00:00Z`,
  );
  const day = currentDate.getUTCDay();
  currentDate.setUTCDate(currentDate.getUTCDate() + (day === 0 ? 1 : 8 - day));
  const nextMonday = currentDate.toISOString().slice(0, 10);
  element.textContent =
    offeredWeek.from === nextMonday
      ? "今週の受付は終了しました。来週は次の日時で受け付けています。"
      : `今週の受付は終了しました。${offeredWeek.from}〜${offeredWeek.to}は次の日時で受け付けています。`;
}

function makeSurveyFailure(document, retry) {
  const alert = document.createElement("p");
  alert.dataset.surveyFailure = "true";
  alert.setAttribute("role", "alert");
  alert.append(document.createTextNode("送信に失敗しました。"));
  const retryButton = document.createElement("button");
  retryButton.type = "button";
  retryButton.textContent = "再送";
  retryButton.addEventListener("click", retry);
  const mail = document.createElement("a");
  mail.href = `mailto:${SURVEY_SUPPORT_EMAIL}`;
  mail.textContent = "メールでお問い合わせください。";
  alert.append(" ", retryButton, " ", mail);
  return alert;
}

export function createSurveyChangeHandler({
  document: pageDocument = document,
  fetchImpl,
  clock,
  sessionId,
  session,
  pageUrl,
  search,
}) {
  return async ({ option, checked, selectedOptions }) => {
    const fields = {
      [ENTRY_IDS.record_type]: SURVEY_RECORD_TYPE,
      [ENTRY_IDS.session_id]: sessionId,
      [ENTRY_IDS.survey_option]: option,
      [ENTRY_IDS.survey_checked]: checked ? "checked" : "unchecked",
      [ENTRY_IDS.survey_selected_all]: selectedOptions.join(" / "),
      [ENTRY_IDS.clicked_at]: clock().toISOString(),
      [ENTRY_IDS.page_url]: pageUrl,
    };
    const submit = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), SURVEY_TIMEOUT_MS);
      try {
        const response = await fetchImpl(RELAY_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: JSON.stringify({ formId: "survey", fields }),
          signal: controller.signal,
        });
        if (!response.ok)
          throw Error(`survey responded with status ${response.status}`);
        const body = await response.json();
        if (body?.result !== "ok")
          throw Error("survey submission was not accepted");
      } finally {
        clearTimeout(timeout);
      }
    };
    try {
      await submit();
      return;
    } catch (error) {
      console.error(error);
    }
    const form =
      pageDocument.getElementById("survey-form") || pageDocument.body;
    let failure = pageDocument.querySelector("[data-survey-failure]");
    const retry = async () => {
      try {
        await submit();
        failure?.remove();
      } catch (error) {
        console.error(error);
      }
    };
    if (!failure) {
      failure = makeSurveyFailure(pageDocument, retry);
      form.append(failure);
    }
  };
}

export function startDownloadCountdown({
  slot,
  webLink,
  delayMs = THANKS_DOWNLOAD_DELAY_MS,
  schedule = setTimeout,
}) {
  schedule(() => {
    const link = document.createElement("a");
    link.id = slot.id;
    link.className = "guide-button";
    link.href = "guide-7k2f9.pdf";
    link.download = "";
    link.textContent = "ダウンロード";
    link.addEventListener("click", () =>
      trackGa4Event(window, "guide_download", {}),
    );
    slot.replaceWith(link);
    webLink.hidden = false;
  }, delayMs);
}

export function initThanksPage({
  document,
  storage,
  fetchImpl,
  clock,
  pageUrl,
  search = "",
  schedule = setTimeout,
}) {
  const form = document.getElementById("survey-form");
  if (form.dataset.initialized) return;
  form.dataset.initialized = "true";
  const session = readLeadSession(storage);
  const sessionId = session?.sessionId || "direct";
  if (!form.querySelector('input[name="survey-option"]'))
    for (const option of SURVEY_OPTIONS) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "survey-option";
      input.value = option;
      label.append(input, document.createTextNode(option));
      form.append(label);
    }
  for (const input of form.querySelectorAll('input[name="survey-option"]')) {
    if (input.dataset.bound) continue;
    input.dataset.bound = "true";
    input.addEventListener("change", () => {
      const selected = [...form.querySelectorAll("input:checked")].map(
        (item) => item.value,
      );
      createSurveyChangeHandler({
        document,
        fetchImpl,
        clock,
        sessionId,
        session,
        pageUrl,
        search,
      })({
        option: input.value,
        checked: input.checked,
        selectedOptions: selected,
      });
    });
  }
  startDownloadCountdown({
    slot: document.getElementById("download-slot"),
    webLink: document.getElementById("web-version-link"),
    schedule,
  });
  const root = document.querySelector("main") || document.body;
  if (!session) {
    console.error("lead session missing");
    postConsultationSlots(fetchImpl)
      .then((body) => {
        renderWeekMessage(
          document.getElementById("week-message"),
          body.offeredWeek,
        );
        if (!renderSlotList(root, body, null, fetchImpl))
          appendFallback(root, "申込み内容が確認できません。");
      })
      .catch((error) => {
        console.error(error);
        appendFallback(root, "申込み内容が確認できません。");
      });
    return;
  }
  const cached = JSON.parse(storage?.getItem(SLOTS_STORAGE_KEY) || "null");
  if (cached?.slots) {
    renderWeekMessage(
      document.getElementById("week-message"),
      cached.offeredWeek,
    );
    if (!renderSlotList(root, cached, session, fetchImpl))
      appendFallback(root, "空き枠を取得できませんでした。");
  }
  postConsultationSlots(fetchImpl)
    .then((body) => {
      renderWeekMessage(
        document.getElementById("week-message"),
        body.offeredWeek,
      );
      if (!renderSlotList(root, body, session, fetchImpl))
        appendFallback(root, "空き枠を取得できませんでした。");
    })
    .catch((error) => {
      console.error(error);
      appendFallback(root, "空き枠を取得できませんでした。");
    });
}

if (typeof document !== "undefined" && document.getElementById("survey-form"))
  initThanksPage({
    document,
    storage: getSessionStorage(window),
    fetchImpl: (...args) => window.fetch(...args),
    clock: () => new Date(),
    pageUrl: location.href,
    schedule: (callback, delay) => setTimeout(callback, delay),
  });
