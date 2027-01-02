import { describe, expect, it } from "vitest";
import { staffExitPage } from "./staff-exit-page.ts";

describe("staffExitPage", () => {
  it("renders the complete staff exit screen document and visible banners", () => {
    const html = staffExitPage();

    expect(html.startsWith("<!doctype html>")).toBe(true);
    for (const id of ["guidance", "connection-banner", "printer-banner", "hour-current", "hour-previous", "print-button"]) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain("通信が切れています");
    expect(html).toContain("プリンタが応答していません");
  });
});
