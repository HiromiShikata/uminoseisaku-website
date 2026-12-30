import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPocPageState } from "./poc-attribution.js";
import { applyPocPageState } from "./poc-view.js";

const pageUrl = "https://uminoseisaku.com/expo2027osaka/poc/";
const visitIso = "2027-01-20T01:00:00.000Z";
const closesAtIso = "2027-01-21T08:00:00Z";

test("the deadline switch shows the open offer before the close and the closed block from the close on, with booking always visible", () => {
  const closeMs = Date.parse(closesAtIso);
  const cases = [
    {
      name: "one millisecond before the close",
      nowMs: closeMs - 1,
      openHidden: false,
      closedHidden: true,
    },
    {
      name: "exactly at the close",
      nowMs: closeMs,
      openHidden: true,
      closedHidden: false,
    },
    {
      name: "after the close",
      nowMs: closeMs + 60 * 60 * 1000,
      openHidden: true,
      closedHidden: false,
    },
  ];
  for (const { name, nowMs, openHidden, closedHidden } of cases) {
    const elements = new Map([
      ["ticket-open", { hidden: false }],
      ["ticket-closed", { hidden: true }],
      ["booking", { hidden: false }],
    ]);
    const document = {
      getElementById: (id) => elements.get(id) ?? null,
    };
    const { state } = buildPocPageState({
      search: "",
      nowMs,
      pageUrl,
      occurredAtIso: visitIso,
    });
    applyPocPageState(state, document);
    assert.equal(elements.get("ticket-open").hidden, openHidden, name);
    assert.equal(elements.get("ticket-closed").hidden, closedHidden, name);
    assert.equal(elements.get("booking").hidden, false, name);
  }
});
