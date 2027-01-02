import { pageContextParams } from "./ga4.js";

export const CLARITY_PROJECT_ID = "zzocpq5hlv";

export function startClarity(doc, win = globalThis) {
  const parent = doc.head || doc.body;
  if (!parent || parent.querySelector('script[src*="clarity.ms/tag/"]')) return;

  // The tag script expects window.clarity to exist, as Clarity's own snippet defines it.
  if (typeof win.clarity !== "function") {
    win.clarity = function clarityQueue() {
      (win.clarity.q = win.clarity.q || []).push(arguments);
    };
  }

  for (const [key, value] of Object.entries(pageContextParams(doc))) {
    win.clarity("set", key, value);
  }

  const script = doc.createElement("script");
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
  parent.append(script);
}
