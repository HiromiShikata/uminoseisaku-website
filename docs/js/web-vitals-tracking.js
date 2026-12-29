import { onCLS, onINP, onLCP } from "./vendor/web-vitals/web-vitals.js";
import { trackGa4Event } from "./ga4.js";

function report(win, eventName, multiplier, metric) {
  trackGa4Event(win, eventName, {
    metric_rating: metric.rating,
    value: Math.round(metric.value * multiplier),
  });
}

export function startWebVitalsTracking(win) {
  onLCP((metric) => report(win, "LCP", 1, metric));
  onINP((metric) => report(win, "INP", 1, metric));
  onCLS((metric) => report(win, "CLS", 1000, metric));
}
