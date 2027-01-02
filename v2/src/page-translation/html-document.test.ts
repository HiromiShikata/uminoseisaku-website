/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import { parse } from "parse5";
import {
  findElements,
  isInlineElement,
  textContentOf,
  visitElements,
  type HtmlDocument,
} from "./html-document";

function documentOf(html: string): HtmlDocument {
  return parse(html) as unknown as HtmlDocument;
}

describe("visitElements", () => {
  it.each([
    {
      name: "visits elements in document order",
      html: "<div><p>a</p><span>b</span></div>",
      expected: ["html", "head", "body", "div", "p", "span"],
    },
    {
      name: "visits a skipped element but does not enter its children",
      html: "<style><b>x</b></style><p>y</p>",
      expected: ["html", "head", "style", "body", "p"],
    },
    {
      name: "does not visit a data-translation skip subtree",
      html: '<div data-translation="skip"><p>x</p></div><p>y</p>',
      expected: ["html", "head", "body", "p"],
    },
  ])("$name", ({ html, expected }) => {
    const tags: string[] = [];
    visitElements(documentOf(html), (element) => tags.push(element.tagName));
    expect(tags).toEqual(expected);
  });
});

describe("isInlineElement", () => {
  it.each([
    {
      name: "inline element with inline children",
      html: "<span><b>x</b></span>",
      tag: "span",
      expected: true,
    },
    {
      name: "inline element with a block child",
      html: "<span><div>x</div></span>",
      tag: "span",
      expected: false,
    },
    {
      name: "block element",
      html: "<div>x</div>",
      tag: "div",
      expected: false,
    },
    {
      name: "inline element with a skip attribute",
      html: '<span data-translation="skip">x</span>',
      tag: "span",
      expected: false,
    },
  ])("$name", ({ html, tag, expected }) => {
    const [element] = findElements(
      documentOf(html),
      (candidate) => candidate.tagName === tag,
    );
    expect(isInlineElement(element)).toBe(expected);
  });
});

describe("textContentOf", () => {
  it.each([
    {
      name: "concatenates direct text children only",
      html: "<p>a<b>b</b>c</p>",
      tag: "p",
      expected: "ac",
    },
    {
      name: "is empty for a void element",
      html: "<p><img></p>",
      tag: "img",
      expected: "",
    },
  ])("$name", ({ html, tag, expected }) => {
    const [element] = findElements(
      documentOf(html),
      (candidate) => candidate.tagName === tag,
    );
    expect(textContentOf(element)).toBe(expected);
  });
});
