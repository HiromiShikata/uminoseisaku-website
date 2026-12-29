import { trackGa4Event } from "./ga4.js";

const trackedDocuments = new WeakSet();
const CTA_ANCESTOR_SELECTOR = "a[href], button";

function ctaWithDataId(element) {
  let current = element;
  while (current instanceof Element) {
    if (current.hasAttribute("data-cta-id")) return current;
    current = current.parentElement;
  }
  return null;
}

function ctaTarget(element) {
  return element.closest(CTA_ANCESTOR_SELECTOR);
}

export function classifyCta(element) {
  const target = ctaTarget(element);
  const dataIdElement = ctaWithDataId(element);
  const source = target || dataIdElement || element;
  const href = source.getAttribute?.("href") || "";

  if (href.toLowerCase().startsWith("mailto:"))
    return { kind: "contact_email" };
  if (href.toLowerCase().startsWith("tel:")) return { kind: "contact_phone" };
  if (href.startsWith("https://calendar.app.google/")) {
    return { kind: "consultation_booking" };
  }
  if (source.getAttribute?.("data-select-kind") === "consultation") {
    return { kind: "consultation_request" };
  }
  if (source.getAttribute?.("data-select-kind") === "download") {
    return { kind: "download_request" };
  }
  if (dataIdElement) return { kind: "custom" };
  return null;
}

function locationId(element) {
  let current = element;
  while (current instanceof Element) {
    if (current.id) return current.id;
    current = current.parentElement;
  }
  return "page";
}

function ctaElements(doc) {
  return [...doc.querySelectorAll(CTA_ANCESTOR_SELECTOR)].filter((element) =>
    classifyCta(element),
  );
}

export function resolveCtaId(element, doc) {
  const explicit = ctaWithDataId(element);
  if (explicit) return explicit.getAttribute("data-cta-id");

  const classification = classifyCta(element);
  if (!classification) return "page";
  const target = ctaTarget(element) || element;
  const base = `${locationId(target)}/${classification.kind}`;
  const index = ctaElements(doc).findIndex((candidate) => candidate === target);
  const priorCount = ctaElements(doc)
    .slice(0, index + 1)
    .filter((candidate) => {
      const candidateClass = classifyCta(candidate);
      return (
        candidateClass &&
        `${locationId(candidate)}/${candidateClass.kind}` === base
      );
    }).length;
  return priorCount > 1 ? `${base}-${priorCount}` : base;
}

export function startCtaTracking(doc, win) {
  if (trackedDocuments.has(doc)) return;
  trackedDocuments.add(doc);
  doc.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const classification = classifyCta(event.target);
    if (!classification) return;
    trackGa4Event(win, "cta_click", {
      cta_id: resolveCtaId(event.target, doc),
    });
  });
}
