import { trackGa4Event } from "./ga4.js";

export const ARTICLE_BODY_SELECTOR = "[data-article-body], .guide-article";

export function findArticleBody(doc) {
  return doc.querySelector(ARTICLE_BODY_SELECTOR);
}

export function startArticleReadTracking(doc, win) {
  const articleBody = findArticleBody(doc);
  if (!articleBody) {
    if (doc.readyState === "loading") {
      doc.addEventListener(
        "DOMContentLoaded",
        () => startArticleReadTracking(doc, win),
        {
          once: true,
        },
      );
    }
    return;
  }
  if (typeof win.IntersectionObserver !== "function") return;

  const sentinel = doc.createElement("div");
  sentinel.setAttribute("aria-hidden", "true");
  sentinel.style.height = "0px";
  articleBody.append(sentinel);

  let reported = false;
  const observer = new win.IntersectionObserver((entries) => {
    if (reported || !entries.some((entry) => entry.isIntersecting)) return;
    reported = true;
    trackGa4Event(win, "article_read_complete", {});
    observer.disconnect();
  });
  observer.observe(sentinel);
}
