import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const indexPath = resolve(__dirname, "../../_site/index.html");

describe("docs/index.html in-page links", () => {
  it("links only to sections that exist on the page", () => {
    document.open();
    document.write(
      readFileSync(indexPath, "utf8").replace(/<style[\s\S]*?<\/style>/g, ""),
    );
    document.close();
    const links = [
      ...document.querySelectorAll<HTMLAnchorElement>("a[href^='#']"),
    ];
    expect(links.length).toBeGreaterThan(0);
    const missing = links
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => document.getElementById(href.slice(1)) === null);
    expect(missing).toEqual([]);
  });
});
