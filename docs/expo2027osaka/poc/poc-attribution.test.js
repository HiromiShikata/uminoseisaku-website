import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPocPageState, resolveCard } from "./poc-attribution.js";

const pageUrl = "https://uminoseisaku.com/expo2027osaka/poc/";
const visitIso = "2027-01-20T01:00:00.000Z";

test("resolveCard maps the card QR parameter to poc-card, none or unknown", () => {
  const cases = [
    { name: "QR with card=poc-card", search: "?card=poc-card", expected: "poc-card" },
    { name: "no card parameter", search: "", expected: "none" },
  ];
  for (const { name, search, expected } of cases) {
    assert.equal(resolveCard(search), expected, name);
  }
});

test("buildPocPageState passes the card QR parameter through to the visit record", () => {
  const cases = [
    { name: "QR with card=poc-card", search: "?card=poc-card", card: "poc-card" },
    { name: "no card parameter", search: "", card: "none" },
  ];
  for (const { name, search, card } of cases) {
    const built = buildPocPageState({
      search,
      nowMs: Date.parse("2027-01-20T00:00:00Z"),
      pageUrl: pageUrl + search,
      occurredAtIso: visitIso,
    });
    assert.equal(built.state.card, card, name);
    assert.ok(
      Array.from(new URLSearchParams(built.visitBody).values()).includes(card),
      name,
    );
  }
});
