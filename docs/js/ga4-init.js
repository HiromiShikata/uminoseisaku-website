import { disableGa4, startGa4 } from "./ga4.js";
import { startAnalytics } from "./analytics.js";
import { shouldTrackVisitor } from "./analytics-gate.js";

if (shouldTrackVisitor(window)) {
  startGa4(document, window);
  startAnalytics(document, window);
} else {
  disableGa4(window);
}
