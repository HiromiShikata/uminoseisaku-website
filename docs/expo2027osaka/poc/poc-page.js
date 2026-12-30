import {
  buildPocPageState,
  buildPocPageViewConfig,
} from "./poc-attribution.js";
import { applyPocPageState } from "./poc-view.js";
import { VISIT_FORM_RESPONSE_URL } from "../../expo2026/book/book-attribution.js";
import { GA_MEASUREMENT_ID, loadGtag } from "../../expo2026/ga.js";

const nowMs = Date.now();
const built = buildPocPageState({
  search: window.location.search,
  nowMs,
  pageUrl: window.location.href,
  occurredAtIso: new Date(nowMs).toISOString(),
});

applyPocPageState(built.state, document);

loadGtag(
  document,
  window,
  GA_MEASUREMENT_ID,
  buildPocPageViewConfig(window.location.href, built.identity),
);

fetch(VISIT_FORM_RESPONSE_URL, {
  method: "POST",
  mode: "no-cors",
  body: built.visitBody,
}).catch((error) => {
  console.error("visit log failed", error);
});
