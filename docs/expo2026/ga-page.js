import { GA_MEASUREMENT_ID, buildPlainConfig, loadGtag } from "./ga.js";

loadGtag(
  document,
  window,
  GA_MEASUREMENT_ID,
  buildPlainConfig(window.location.href),
);
