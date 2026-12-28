export const GA_MEASUREMENT_ID = "G-PJBZK43MYZ";
export const GTAG_SCRIPT_URL = "https://www.googletagmanager.com/gtag/js";
export const CAMPAIGN_MEDIUM = "qr";
export const CAMPAIGN_NAME = "aiagent-expo-2026";

const IDENTITY_PATTERN = /^[a-z0-9-]{1,40}$/;

export function sanitizeIdentity(value) {
  if (typeof value !== "string") {
    return null;
  }
  return IDENTITY_PATTERN.test(value) ? value : null;
}

export const STAFF_NUMBER_BY_SLUG = Object.freeze({
  shikata: "s01",
  kotegawa: "s02",
  mangyo: "s03",
  matsuo: "s04",
  hirose: "s05",
  kawamata: "s06",
  ishii: "s07",
  hattori: "s08",
  ryu: "s09",
  motoba: "s10",
  takaishi: "s11",
  sato: "s12",
  emi: "s13",
  hamamoto: "s14",
  takeda: "s15",
});
export const DEFAULT_SLUG_CARD = "namecard";

export function readIdentity(search) {
  const params = new URLSearchParams(search);
  const slug = params.get("r");
  const slugStaff = Object.hasOwn(STAFF_NUMBER_BY_SLUG, slug)
    ? STAFF_NUMBER_BY_SLUG[slug]
    : null;
  const card =
    sanitizeIdentity(params.get("card")) ??
    (slugStaff === null ? null : DEFAULT_SLUG_CARD);
  const staff = sanitizeIdentity(params.get("staff")) ?? slugStaff;
  return { card, staff };
}

export function buildQrValue(identity) {
  if (!identity.card) {
    return null;
  }
  return identity.staff ? `${identity.card}_${identity.staff}` : identity.card;
}

export function buildUtmParams(identity) {
  const utm = {};
  if (identity.card) {
    utm.utm_source = identity.card;
  }
  utm.utm_medium = CAMPAIGN_MEDIUM;
  utm.utm_campaign = CAMPAIGN_NAME;
  if (identity.staff) {
    utm.utm_content = identity.staff;
  }
  return utm;
}

export function buildPageLocation(pageUrl, identity) {
  const url = new URL(pageUrl);
  url.search = "";
  url.hash = "";
  for (const [key, value] of Object.entries(buildUtmParams(identity))) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

export function buildIdentityEventParams(identity) {
  const params = {};
  if (identity.card) {
    params.card = identity.card;
  }
  if (identity.staff) {
    params.staff = identity.staff;
  }
  return params;
}

export const QR_EVENT_NAME = "qr_scan";

export function buildPageViewConfig(pageUrl, identity) {
  const events = [];
  const params = buildIdentityEventParams(identity);
  if (Object.keys(params).length > 0) {
    events.push({ name: QR_EVENT_NAME, params });
  }
  return { page_location: buildPageLocation(pageUrl, identity), events };
}

export function buildPlainConfig(pageUrl) {
  const url = new URL(pageUrl);
  return { page_location: `${url.origin}${url.pathname}`, events: [] };
}

// The Google tag sends its own page_view as soon as gtag.js loads, from
// `set` values only, so the sanitized page_location is set before it loads.
export function loadGtag(doc, win, measurementId, config) {
  win.dataLayer = win.dataLayer || [];
  win.gtag = function gtag() {
    win.dataLayer.push(arguments);
  };
  win.gtag("set", { page_location: config.page_location });
  win.gtag("js", new Date());
  win.gtag("config", measurementId);
  for (const event of config.events) {
    win.gtag("event", event.name, event.params);
  }
  const script = doc.createElement("script");
  script.async = true;
  script.src = `${GTAG_SCRIPT_URL}?id=${encodeURIComponent(measurementId)}`;
  doc.head.appendChild(script);
  return script;
}
