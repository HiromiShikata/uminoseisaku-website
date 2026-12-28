import { buildPageState, VISIT_FORM_RESPONSE_URL } from "./book-attribution.js";
import { applyPageState } from "./book-view.js";
import { GA_MEASUREMENT_ID, buildPageViewConfig, loadGtag } from "../ga.js";

const nowMs = Date.now();
const state = buildPageState({
  search: window.location.search,
  nowMs,
  pageUrl: window.location.href,
  occurredAtIso: new Date(nowMs).toISOString(),
});

applyPageState(state, {
  ticketOpen: document.getElementById("ticket-open"),
  ticketClosed: document.getElementById("ticket-closed"),
});

loadGtag(
  document,
  window,
  GA_MEASUREMENT_ID,
  buildPageViewConfig(window.location.href, state.identity),
);

fetch(VISIT_FORM_RESPONSE_URL, {
  method: "POST",
  mode: "no-cors",
  body: state.visitBody,
}).catch((error) => {
  console.error("visit log failed", error);
});
