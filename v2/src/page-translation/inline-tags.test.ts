/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import { parseFragment, serialize } from "parse5";
import { buildInlineNodes } from "./inline-tags";
import type { HtmlElement } from "./html-document";

function originalElements(html: string): HtmlElement[] {
  const fragment = parseFragment(html);
  const elements: HtmlElement[] = [];
  const walk = (node: { childNodes: unknown[] }): void => {
    for (const child of node.childNodes as {
      tagName?: string;
      childNodes?: unknown[];
    }[]) {
      if (child.tagName !== undefined) {
        elements.push(child as HtmlElement);
        walk(child as { childNodes: unknown[] });
      }
    }
  };
  walk(fragment);
  return elements;
}

function rebuilt(translation: string, sourceHtml: string): string | null {
  const nodes = buildInlineNodes(translation, originalElements(sourceHtml));
  if (nodes === null) {
    return null;
  }
  const fragment = parseFragment("");
  for (const node of nodes) {
    node.parentNode = fragment;
    fragment.childNodes.push(node);
  }
  return serialize(fragment);
}

describe("buildInlineNodes", () => {
  const source = '<a href="/x" class="l">Hi</a> and <img src="/a.png" alt="A">';
  it.each([
    {
      name: "rebuilds markers with the original attributes",
      translation: "<1>Hola</1> y <2/>",
      expected: '<a href="/x" class="l">Hola</a> y <img src="/a.png" alt="A">',
    },
    {
      name: "escapes text that is not a marker",
      translation: "<1>a &amp; b</1> <2/> 5 < 6",
      expected:
        '<a href="/x" class="l">a &amp;amp; b</a> <img src="/a.png" alt="A"> 5 &lt; 6',
    },
    {
      name: "keeps a tag that is not a marker as escaped text",
      translation: "<1>x</1><img src=q onerror=y><2/>",
      expected:
        '<a href="/x" class="l">x</a>&lt;img src=q onerror=y&gt;<img src="/a.png" alt="A">',
    },
    {
      name: "rejects a marker that names no inline element",
      translation: "<3>x</3><1>y</1><2/>",
      expected: null,
    },
    {
      name: "rejects a source element that the translation drops",
      translation: "<1>only</1>",
      expected: null,
    },
    {
      name: "rejects a void marker used as a pair",
      translation: "<1>a</1><2>b</2>",
      expected: null,
    },
    {
      name: "rejects mismatched closing markers",
      translation: "<1>a</2><2/>",
      expected: null,
    },
  ])("$name", ({ translation, expected }) => {
    const result = rebuilt(translation, source);
    if (expected === null) {
      expect(result).toBeNull();
      return;
    }
    expect(result).toBe(expected);
  });
});
