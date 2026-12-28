import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildIdentityEventParams,
  buildPageLocation,
  buildPageViewConfig,
  buildPlainConfig,
  buildQrValue,
  buildUtmParams,
  loadGtag,
  readIdentity,
  sanitizeIdentity,
  STAFF_NUMBER_BY_SLUG,
} from "./ga.js";

test("sanitizeIdentity accepts only 1-40 chars of a-z, 0-9 and hyphen", () => {
  const cases = [
    { value: "namecard", expected: "namecard" },
    { value: "s01", expected: "s01" },
    { value: "new-card-2", expected: "new-card-2" },
    { value: "a", expected: "a" },
    { value: "a".repeat(40), expected: "a".repeat(40) },
    { value: "a".repeat(41), expected: null },
    { value: "", expected: null },
    { value: "Namecard", expected: null },
    { value: "name card", expected: null },
    { value: "s01\n", expected: null },
    { value: "志方", expected: null },
    { value: "a_b", expected: null },
    { value: "<script>", expected: null },
    { value: "a&utm_source=x", expected: null },
    { value: null, expected: null },
    { value: undefined, expected: null },
  ];
  for (const { value, expected } of cases) {
    assert.equal(sanitizeIdentity(value), expected, JSON.stringify(value));
  }
});

test("readIdentity reads card and staff and drops invalid values", () => {
  const cases = [
    { search: "?card=namecard&staff=s01", card: "namecard", staff: "s01" },
    { search: "?card=desk", card: "desk", staff: null },
    { search: "", card: null, staff: null },
    { search: "?staff=s02", card: null, staff: "s02" },
    { search: "?card=Desk&staff=s01", card: null, staff: "s01" },
    { search: "?card=desk&staff=%E5%BF%97%E6%96%B9", card: "desk", staff: null },
    { search: "?card=&staff=", card: null, staff: null },
    { search: "?card=unknown-new-card&staff=s99", card: "unknown-new-card", staff: "s99" },
    { search: "?card=a&card=b", card: "a", staff: null },
    { search: "?other=1", card: null, staff: null },
    { search: "?r=kotegawa", card: "namecard", staff: "s02" },
    { search: "?r=shikata", card: "namecard", staff: "s01" },
    { search: "?r=takeda", card: "namecard", staff: "s15" },
    { search: "?r=kotegawa&card=desk", card: "desk", staff: "s02" },
    { search: "?r=kotegawa&staff=s09", card: "namecard", staff: "s09" },
    { search: "?r=unknown", card: null, staff: null },
    { search: "?r=__proto__", card: null, staff: null },
    { search: "?r=", card: null, staff: null },
  ];
  for (const { search, card, staff } of cases) {
    assert.deepEqual(readIdentity(search), { card, staff }, search);
  }
});

test("buildUtmParams always carries medium and campaign, source and content only when present", () => {
  const cases = [
    {
      identity: { card: "namecard", staff: "s01" },
      expected: {
        utm_source: "namecard",
        utm_medium: "qr",
        utm_campaign: "aiagent-expo-2026",
        utm_content: "s01",
      },
    },
    {
      identity: { card: "desk", staff: null },
      expected: {
        utm_source: "desk",
        utm_medium: "qr",
        utm_campaign: "aiagent-expo-2026",
      },
    },
    {
      identity: { card: null, staff: null },
      expected: { utm_medium: "qr", utm_campaign: "aiagent-expo-2026" },
    },
  ];
  for (const { identity, expected } of cases) {
    assert.deepEqual(buildUtmParams(identity), expected);
  }
});

test("buildPageLocation replaces the query with the utm parameters", () => {
  const cases = [
    {
      url: "https://uminoseisaku.com/expo2026/book/?card=namecard&staff=s01",
      identity: { card: "namecard", staff: "s01" },
      expected:
        "https://uminoseisaku.com/expo2026/book/?utm_source=namecard&utm_medium=qr&utm_campaign=aiagent-expo-2026&utm_content=s01",
    },
    {
      url: "https://uminoseisaku.com/expo2026/book/?card=desk&fbclid=zzz#top",
      identity: { card: "desk", staff: null },
      expected:
        "https://uminoseisaku.com/expo2026/book/?utm_source=desk&utm_medium=qr&utm_campaign=aiagent-expo-2026",
    },
    {
      url: "https://uminoseisaku.com/expo2026/book/",
      identity: { card: null, staff: null },
      expected:
        "https://uminoseisaku.com/expo2026/book/?utm_medium=qr&utm_campaign=aiagent-expo-2026",
    },
  ];
  for (const { url, identity, expected } of cases) {
    assert.equal(buildPageLocation(url, identity), expected);
  }
});

test("buildIdentityEventParams and buildPageViewConfig carry only the present values", () => {
  const cases = [
    { identity: { card: "namecard", staff: "s01" }, params: { card: "namecard", staff: "s01" } },
    { identity: { card: "desk", staff: null }, params: { card: "desk" } },
    { identity: { card: null, staff: null }, params: {} },
  ];
  for (const { identity, params } of cases) {
    assert.deepEqual(buildIdentityEventParams(identity), params);
    const config = buildPageViewConfig(
      "https://uminoseisaku.com/expo2026/book/",
      identity,
    );
    assert.deepEqual(
      config.events,
      Object.keys(params).length === 0 ? [] : [{ name: "qr_scan", params }],
    );
    assert.match(config.page_location, /utm_campaign=aiagent-expo-2026/);
  }
});

test("loadGtag queues set, js, config and events in dataLayer and appends the gtag script", () => {
  const appended = [];
  const doc = {
    createElement: (tag) => ({ tag }),
    head: { appendChild: (el) => appended.push(el) },
  };
  const win = {};
  const script = loadGtag(doc, win, "G-TEST123456", {
    page_location: "https://uminoseisaku.com/expo2026/book/?utm_source=desk",
    events: [{ name: "qr_scan", params: { card: "desk" } }],
  });
  assert.deepEqual(
    [...win.dataLayer].map((entry) => [...entry].map((v) => (v instanceof Date ? "date" : v))),
    [
      ["set", { page_location: "https://uminoseisaku.com/expo2026/book/?utm_source=desk" }],
      ["js", "date"],
      ["config", "G-TEST123456"],
      ["event", "qr_scan", { card: "desk" }],
    ],
  );
  assert.equal(script.async, true);
  assert.equal(
    script.src,
    "https://www.googletagmanager.com/gtag/js?id=G-TEST123456",
  );
  assert.deepEqual(appended, [script]);
});

test("every booth slug maps to a distinct valid staff number", () => {
  const numbers = Object.values(STAFF_NUMBER_BY_SLUG);
  assert.equal(numbers.length, 15);
  assert.equal(new Set(numbers).size, 15);
  for (const number of numbers) {
    assert.equal(sanitizeIdentity(number), number);
  }
});

test("the page location sent to GA never contains the surname slug", () => {
  const identity = readIdentity("?r=kotegawa");
  const location = buildPageLocation(
    "https://uminoseisaku.com/expo2026/book/?r=kotegawa",
    identity,
  );
  assert.equal(location.includes("kotegawa"), false);
  assert.equal(location.includes("r="), false);
  assert.match(location, /utm_content=s02/);
  assert.deepEqual(buildIdentityEventParams(identity), { card: "namecard", staff: "s02" });
});

test("buildQrValue joins card and staff and is absent without a card", () => {
  const cases = [
    { identity: { card: "namecard", staff: "s01" }, expected: "namecard_s01" },
    { identity: { card: "desk", staff: null }, expected: "desk" },
    { identity: { card: null, staff: "s01" }, expected: null },
    { identity: { card: null, staff: null }, expected: null },
  ];
  for (const { identity, expected } of cases) {
    assert.equal(buildQrValue(identity), expected);
  }
});

test("the GA4 measurement id has the G- form", async () => {
  const { GA_MEASUREMENT_ID } = await import("./ga.js");
  assert.match(GA_MEASUREMENT_ID, /^G-[A-Z0-9]{6,}$/);
});

test("buildPlainConfig sends the page URL without query or hash, so a surname slug never reaches GA", () => {
  const cases = [
    { url: "https://uminoseisaku.com/expo2026/?r=kotegawa", expected: "https://uminoseisaku.com/expo2026/" },
    { url: "https://uminoseisaku.com/expo2026/it-support/?r=sato&card=x#top", expected: "https://uminoseisaku.com/expo2026/it-support/" },
    { url: "https://uminoseisaku.com/expo2026/", expected: "https://uminoseisaku.com/expo2026/" },
  ];
  for (const { url, expected } of cases) {
    assert.deepEqual(buildPlainConfig(url), { page_location: expected, events: [] });
  }
});
