import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const formScriptPath = resolve(
  __dirname,
  "../../docs/lp-preview/assets/lp-form.js",
);
const runScript = (): void =>
  new Function(readFileSync(formScriptPath, "utf8"))();
const pageHtml = (content: string): string =>
  `<a class="sticky" href="#inquiry" style="display:block">相談する</a>${content}`;
const formHtml = `<div class="form-card"><form id="inquiry-form"></form></div><div class="closing"></div>`;

describe("shared form script call-to-action visibility", () => {
  let callbacks: IntersectionObserverCallback[];
  let observedTargets: Element[];

  beforeEach(() => {
    callbacks = [];
    observedTargets = [];
    class IntersectionObserverStub {
      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback);
      }

      observe(target: Element): void {
        observedTargets.push(target);
      }
    }
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it.each([
    [
      "hides the sticky link while the form card is in view",
      { formCard: true, closing: false },
      "none",
    ],
    [
      "shows the sticky link after the form card leaves and before closing",
      { formCard: false, closing: false },
      "",
    ],
    [
      "hides the sticky link while the closing block is in view",
      { formCard: false, closing: true },
      "none",
    ],
  ] as const)("%s", (_description, intersections, expectedDisplay) => {
    document.body.innerHTML = pageHtml(formHtml);
    runScript();

    const formCard = document.querySelector(".form-card");
    const closing = document.querySelector(".closing");
    const sticky = document.querySelector<HTMLAnchorElement>("a.sticky");
    expect(observedTargets).toEqual([formCard, closing]);
    expect(sticky).not.toBeNull();

    callbacks[0](
      [
        {
          target: formCard as Element,
          isIntersecting: intersections.formCard,
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
    callbacks[1](
      [
        {
          target: closing as Element,
          isIntersecting: intersections.closing,
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );

    expect(sticky?.style.display).toBe(expectedDisplay);
  });

  it.each([
    [
      "without a form card",
      pageHtml('<form id="inquiry-form"></form><div class="closing"></div>'),
    ],
    [
      "without a closing block",
      pageHtml('<div class="form-card"><form id="inquiry-form"></form></div>'),
    ],
    [
      "without a sticky link",
      `<div class="form-card"><form id="inquiry-form"></form></div><div class="closing"></div>`,
    ],
  ] as const)("does not throw %s", (_description, html) => {
    document.body.innerHTML = html;

    expect(() => runScript()).not.toThrow();
  });

  it("does not hide the sticky link when IntersectionObserver is unavailable", () => {
    document.body.innerHTML = pageHtml(formHtml);
    delete (globalThis as { IntersectionObserver?: unknown })
      .IntersectionObserver;

    expect(() => runScript()).not.toThrow();
    expect(
      document.querySelector<HTMLAnchorElement>("a.sticky")?.style.display,
    ).toBe("block");
  });
});
