export const GA4_MEASUREMENT_ID = "G-PJBZK43MYZ";
export const GTAG_SCRIPT_URL = "https://www.googletagmanager.com/gtag/js";
export const CONTACT_EVENT_NAME = "inquiry_contact_click";
export const BOOKING_EVENT_NAME = "consultation_booking_click";
export const FORM_EVENT_NAME = "inquiry_form_submit";
const clickTrackingDocuments = new WeakSet();

export function classifyLinkHref(href) {
  if (!href) return null;
  const normalizedHref = href.toLowerCase();
  if (normalizedHref.startsWith("mailto:")) return { name: CONTACT_EVENT_NAME, params: { contact_method: "email" } };
  if (normalizedHref.startsWith("tel:")) return { name: CONTACT_EVENT_NAME, params: { contact_method: "phone" } };
  if (href.startsWith("https://calendar.app.google/")) return { name: BOOKING_EVENT_NAME, params: { link_url: href } };
  return null;
}

export function hasGa4Config(win) {
  return (win.dataLayer || []).some((entry) => {
    const command = Array.from(entry);
    return command[0] === "config" && command[1] === GA4_MEASUREMENT_ID;
  });
}

function ensureGtag(win) {
  win.dataLayer = win.dataLayer || [];
  win.gtag = win.gtag || function gtag() {
    win.dataLayer.push(arguments);
  };
}

export function trackGa4Event(win, name, params) {
  ensureGtag(win);
  win.gtag("event", name, { ...params, transport_type: "beacon" });
}

export function trackFormSubmit(win, formName) {
  trackGa4Event(win, FORM_EVENT_NAME, { form_name: formName });
}

const QUERY_EXCLUDED_PATH = "/expo2026/giveaway";

export function isQueryExcludedPath(pathname) {
  return pathname === QUERY_EXCLUDED_PATH || pathname.startsWith(`${QUERY_EXCLUDED_PATH}/`);
}

export function removeQueryFromExcludedPath(win) {
  const { pathname, search, hash } = win.location;
  if (!isQueryExcludedPath(pathname) || search === "") return;
  win.history.replaceState(win.history.state, "", `${pathname}${hash}`);
}

export function startGa4(doc, win) {
  removeQueryFromExcludedPath(win);
  if (!hasGa4Config(win)) {
    ensureGtag(win);
    win.gtag("js", new Date());
    win.gtag("config", GA4_MEASUREMENT_ID);
    if (!Array.from(doc.scripts).some((script) => script.src.startsWith(GTAG_SCRIPT_URL))) {
      const script = doc.createElement("script");
      script.async = true;
      script.src = `${GTAG_SCRIPT_URL}?id=${GA4_MEASUREMENT_ID}`;
      doc.head.append(script);
    }
  }
  win.uminoGa4 = { trackFormSubmit: (formName) => trackFormSubmit(win, formName) };
  if (!clickTrackingDocuments.has(doc)) {
    clickTrackingDocuments.add(doc);
    doc.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!anchor) return;
      const classifiedLink = classifyLinkHref(anchor.getAttribute("href"));
      if (classifiedLink) trackGa4Event(win, classifiedLink.name, classifiedLink.params);
    });
  }
}
