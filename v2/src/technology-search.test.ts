import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 60_000 });

const technologyIndexPath = resolve(
  __dirname,
  "../../_site/technologies/index.html",
);
const searchScriptPath = resolve(
  __dirname,
  "../../docs/js/technology-search.js",
);

const loadTechnologyIndex = (query: string): void => {
  document.open();
  document.write(readFileSync(technologyIndexPath, "utf8"));
  document.close();
  window.history.replaceState(null, "", `/technologies/${query}`);
  new Function(readFileSync(searchScriptPath, "utf8"))();
};

const visibleNames = (): string[] =>
  Array.from(document.querySelectorAll<HTMLLIElement>(".tech-index > li"))
    .filter((item) => !item.hidden)
    .map((item) => item.getAttribute("data-name") ?? "");

const countText = (): string | null =>
  document.getElementById("tech-count")?.textContent ?? null;

const allNames = (): string[] =>
  Array.from(document.querySelectorAll<HTMLLIElement>(".tech-index > li")).map(
    (item) => item.getAttribute("data-name") ?? "",
  );

beforeEach(() => {
  window.history.replaceState(null, "", "/technologies/");
});

describe("technology index search", () => {
  it("shows every technology and the full count with no query", () => {
    loadTechnologyIndex("");
    const names = allNames();
    expect(names.length).toBeGreaterThan(0);
    expect(visibleNames()).toEqual(names);
    expect(countText()).toBe(`${names.length}件`);
  });

  it.each([
    ["the query in the URL filters by the name", "?q=type", "type"],
    ["an upper-case query matches the lower-case name", "?q=REACT", "react"],
    ["a query with surrounding spaces is trimmed", "?q=%20vite%20", "vite"],
  ])("%s", (_name, query, term) => {
    loadTechnologyIndex(query);
    const expected = allNames().filter((name) => name.includes(term));
    expect(expected.length).toBeGreaterThan(0);
    expect(visibleNames()).toEqual(expected);
    expect(countText()).toBe(`${expected.length}件`);
  });

  it("hides every category and shows zero when nothing matches", () => {
    loadTechnologyIndex("?q=no-such-technology-name");
    expect(visibleNames()).toEqual([]);
    expect(countText()).toBe("0件");
    const categories = Array.from(
      document.querySelectorAll<HTMLElement>(".tech-category"),
    );
    expect(categories.length).toBeGreaterThan(0);
    expect(categories.every((category) => category.hidden)).toBe(true);
  });

  it("writes the typed query into the URL and removes it when cleared", () => {
    loadTechnologyIndex("");
    const input = document.getElementById("tech-q") as HTMLInputElement;
    input.value = "react";
    input.dispatchEvent(new Event("input"));
    expect(new URL(window.location.href).searchParams.get("q")).toBe("react");
    expect(countText()).toBe(
      `${allNames().filter((name) => name.includes("react")).length}件`,
    );
    input.value = "   ";
    input.dispatchEvent(new Event("input"));
    expect(new URL(window.location.href).searchParams.has("q")).toBe(false);
    expect(countText()).toBe(`${allNames().length}件`);
  });
});
