import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ARTICLE_BODY_SELECTOR,
  findArticleBody,
  startArticleReadTracking,
} from "../../docs/js/article-read-tracking.js";

type Observer = {
  observe: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  callback: (entries: Array<{ isIntersecting: boolean }>) => void;
};

const gtagOf = vi.fn();
let observer: Observer;

beforeEach(() => {
  document.body.innerHTML = "";
  gtagOf.mockReset();
  (window as unknown as { gtag: typeof gtagOf }).gtag = gtagOf;
  observer = {
    observe: vi.fn(),
    disconnect: vi.fn(),
    callback: () => undefined,
  };
  (
    window as unknown as { IntersectionObserver: typeof IntersectionObserver }
  ).IntersectionObserver = class {
    constructor(callback: Observer["callback"]) {
      observer.callback = callback;
    }
    observe = observer.observe;
    disconnect = observer.disconnect;
  } as unknown as typeof IntersectionObserver;
});

describe("article read tracking", () => {
  it("finds the canonical article body selector", () => {
    document.body.innerHTML = "<main data-article-body><p>Article</p></main>";
    expect(ARTICLE_BODY_SELECTOR).toBe("[data-article-body], .guide-article");
    expect(findArticleBody(document)).toBe(document.querySelector("main"));

    document.body.innerHTML = '<main class="guide-article"><p>Guide</p></main>';
    expect(findArticleBody(document)).toBe(document.querySelector("main"));
  });

  it("appends one sentinel and reports the first intersection once per page view", () => {
    document.body.innerHTML = "<main data-article-body><p>Article</p></main>";
    startArticleReadTracking(document, window);
    const body = document.querySelector("main")!;
    expect(body.lastElementChild).toHaveAttribute("aria-hidden", "true");
    expect(body.lastElementChild).toHaveStyle({ height: "0px" });
    expect(observer.observe).toHaveBeenCalledWith(body.lastElementChild);

    observer.callback([{ isIntersecting: true }]);
    observer.callback([{ isIntersecting: true }]);
    expect(gtagOf).toHaveBeenCalledTimes(1);
    expect(gtagOf).toHaveBeenCalledWith("event", "article_read_complete", {
      transport_type: "beacon",
    });
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
  });

  it("fires for a short page on its first already-intersecting notification", () => {
    document.body.innerHTML = "<main data-article-body>Short</main>";
    startArticleReadTracking(document, window);
    observer.callback([{ isIntersecting: true }]);
    expect(gtagOf).toHaveBeenCalledTimes(1);
  });

  it("does not fire before the sentinel intersects, including after content moves it", () => {
    document.body.innerHTML =
      "<main data-article-body><img /><p>Article</p></main>";
    startArticleReadTracking(document, window);
    observer.callback([{ isIntersecting: false }]);
    expect(gtagOf).not.toHaveBeenCalled();
    document.querySelector("img")!.style.height = "1000px";
    observer.callback([{ isIntersecting: false }]);
    expect(gtagOf).not.toHaveBeenCalled();
    observer.callback([{ isIntersecting: true }]);
    observer.callback([{ isIntersecting: true }]);
    expect(gtagOf).toHaveBeenCalledTimes(1);
  });

  it("does nothing without an article body or IntersectionObserver", () => {
    document.body.innerHTML = "<main>Not an article</main>";
    startArticleReadTracking(document, window);
    expect(gtagOf).not.toHaveBeenCalled();
    delete (window as unknown as { IntersectionObserver?: unknown })
      .IntersectionObserver;
    document.body.innerHTML = "<main data-article-body>Article</main>";
    expect(() => startArticleReadTracking(document, window)).not.toThrow();
    expect(gtagOf).not.toHaveBeenCalled();
  });
});
