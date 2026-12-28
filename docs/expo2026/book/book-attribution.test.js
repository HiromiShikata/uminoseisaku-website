import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CARD_OWNER_SLUGS,
  CLOSES_AT_MS,
  VISIT_ENTRY_IDS,
  VISIT_EVENT,
  buildPageState,
  buildVisitBody,
  isTicketOfferOpen,
  resolveCardOwner,
} from "./book-attribution.js";

test("the valid slugs are exactly the 15 booth members listed for the cards", () => {
  assert.deepEqual(
    [...CARD_OWNER_SLUGS],
    [
      "shikata",
      "kotegawa",
      "mangyo",
      "matsuo",
      "hirose",
      "ishii",
      "kawamata",
      "sato",
      "emi",
      "hamamoto",
      "hattori",
      "ryu",
      "motoba",
      "takaishi",
      "takeda",
    ],
  );
});

test("resolveCardOwner maps the r parameter to a slug, none or unknown", () => {
  const cases = [
    { name: "a valid slug", search: "?r=kotegawa", expected: "kotegawa" },
    { name: "every slug is accepted", search: "?r=takeda", expected: "takeda" },
    { name: "no r parameter", search: "", expected: "none" },
    { name: "r present with other parameters only", search: "?utm_source=x", expected: "none" },
    { name: "empty r", search: "?r=", expected: "unknown" },
    { name: "unknown slug", search: "?r=nobody", expected: "unknown" },
    { name: "case differs from the slug", search: "?r=Kotegawa", expected: "unknown" },
    { name: "slug with surrounding space", search: "?r=%20kotegawa", expected: "unknown" },
  ];
  for (const { name, search, expected } of cases) {
    assert.equal(resolveCardOwner(search), expected, name);
  }
});

test("buildVisitBody sends the event, card owner, page URL and time to the response entries", () => {
  const body = new URLSearchParams(
    buildVisitBody("kotegawa", "https://uminoseisaku.com/expo2026/book/?r=kotegawa", "2026-12-14T12:00:00.000Z"),
  );
  assert.equal(body.get(VISIT_ENTRY_IDS.event), VISIT_EVENT);
  assert.equal(body.get(VISIT_ENTRY_IDS.cardOwner), "kotegawa");
  assert.equal(body.get(VISIT_ENTRY_IDS.pageUrl), "https://uminoseisaku.com/expo2026/book/?r=kotegawa");
  assert.equal(body.get(VISIT_ENTRY_IDS.occurredAt), "2026-12-14T12:00:00.000Z");
});

test("the ticket offer is open until the close time and closed from it on", () => {
  const cases = [
    { name: "one millisecond before the close", nowMs: CLOSES_AT_MS - 1, open: true },
    { name: "exactly at the close", nowMs: CLOSES_AT_MS, open: false },
    { name: "after the close", nowMs: CLOSES_AT_MS + 60000, open: false },
  ];
  for (const { name, nowMs, open } of cases) {
    assert.equal(isTicketOfferOpen(nowMs), open, name);
  }
});

test("buildPageState derives the card owner, offer state and visit body from one clock reading", () => {
  const cases = [
    {
      name: "before the close with a slug",
      search: "?r=hirose",
      nowMs: CLOSES_AT_MS - 1,
      owner: "hirose",
      staff: "s05",
      offerOpen: true,
    },
    {
      name: "after the close with a slug",
      search: "?r=hirose",
      nowMs: CLOSES_AT_MS,
      owner: "hirose",
      staff: "s05",
      offerOpen: false,
    },
    {
      name: "missing r keeps the page usable and records none",
      search: "",
      nowMs: CLOSES_AT_MS - 1,
      owner: "none",
      staff: null,
      offerOpen: true,
    },
    {
      name: "unknown r records unknown",
      search: "?r=nobody",
      nowMs: CLOSES_AT_MS + 1,
      owner: "unknown",
      staff: null,
      offerOpen: false,
    },
  ];
  for (const { name, search, nowMs, owner, staff, offerOpen } of cases) {
    const state = buildPageState({
      search,
      nowMs,
      pageUrl: "https://uminoseisaku.com/expo2026/book/" + search,
      occurredAtIso: "2026-12-14T12:00:00.000Z",
    });
    assert.equal(state.cardOwner, owner, name);
    assert.equal(state.offerOpen, offerOpen, name);
    assert.equal(state.identity.staff, staff, name);
    assert.equal(new URLSearchParams(state.visitBody).get(VISIT_ENTRY_IDS.cardOwner), owner, name);
  }
});
