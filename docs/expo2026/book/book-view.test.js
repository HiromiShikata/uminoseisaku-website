import { test } from "node:test";
import assert from "node:assert/strict";
import { applyPageState } from "./book-view.js";

test("applyPageState shows the open ticket block before the close and the closed block after it", () => {
  const cases = [
    { name: "offer open", offerOpen: true, openHidden: false, closedHidden: true },
    { name: "offer closed", offerOpen: false, openHidden: true, closedHidden: false },
  ];
  for (const { name, offerOpen, openHidden, closedHidden } of cases) {
    const view = {
      ticketOpen: { hidden: false },
      ticketClosed: { hidden: true },
    };
    applyPageState({ offerOpen }, view);
    assert.equal(view.ticketOpen.hidden, openHidden, name);
    assert.equal(view.ticketClosed.hidden, closedHidden, name);
  }
});
