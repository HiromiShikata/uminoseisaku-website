import { startArticleReadTracking } from "./article-read-tracking.js";
import { startClarity } from "./clarity.js";
import { startCtaTracking } from "./cta-tracking.js";
import { startWebVitalsTracking } from "./web-vitals-tracking.js";

export function startAnalytics(doc, win) {
  for (const start of [
    () => startClarity(doc, win),
    () => startCtaTracking(doc, win),
    () => startArticleReadTracking(doc, win),
    () => startWebVitalsTracking(win),
  ]) {
    try {
      start();
    } catch (error) {
      console.error(error);
    }
  }
}
