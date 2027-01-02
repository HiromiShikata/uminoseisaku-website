import { defaultTreeAdapter } from "parse5";
import {
  createElement,
  VOID_TAGS,
  type HtmlChildNode,
  type HtmlElement,
} from "./html-document";

const TAG_MARKER = /<(\/?)(\d+)(\/?)>/g;

/**
 * Rebuilds a translated text that uses the numbered markers of a source text
 * (`<1>...</1>`, `<2/>`) into child nodes. Each marker can only clone the
 * original inline element with the same number, so the translation never
 * becomes HTML: every other character stays a text node.
 *
 * Returns null unless every original inline element is used exactly once and
 * the markers are well nested.
 */
export function buildInlineNodes(
  translation: string,
  inlineElements: readonly HtmlElement[],
): HtmlChildNode[] | null {
  const topLevel: HtmlChildNode[] = [];
  const openElements: HtmlElement[] = [];
  const openNumbers: number[] = [];
  const used = new Set<number>();
  const append = (node: HtmlChildNode): void => {
    const parent = openElements[openElements.length - 1];
    if (parent) {
      defaultTreeAdapter.appendChild(parent, node);
    } else {
      topLevel.push(node);
    }
  };
  let cursor = 0;
  for (const marker of translation.matchAll(TAG_MARKER)) {
    const index = marker.index ?? 0;
    const text = translation.slice(cursor, index);
    if (text.length > 0) {
      append(defaultTreeAdapter.createTextNode(text));
    }
    cursor = index + marker[0].length;
    const [, closingSlash, digits, selfClosingSlash] = marker;
    const number = Number(digits);
    const isClosing = closingSlash === "/";
    const isSelfClosing = selfClosingSlash === "/";
    if (isClosing) {
      if (isSelfClosing) {
        return null;
      }
      const openNumber = openNumbers.pop();
      openElements.pop();
      if (openNumber !== number) {
        return null;
      }
      continue;
    }
    const original = inlineElements[number - 1];
    if (original === undefined || used.has(number)) {
      return null;
    }
    used.add(number);
    const isVoid = VOID_TAGS.has(original.tagName);
    if (isSelfClosing) {
      if (!isVoid) {
        return null;
      }
      append(
        createElement(
          original,
          original.attrs.map((attribute) => ({ ...attribute })),
        ),
      );
      continue;
    }
    if (isVoid) {
      return null;
    }
    const element = createElement(
      original,
      original.attrs.map((attribute) => ({ ...attribute })),
    );
    append(element);
    openElements.push(element);
    openNumbers.push(number);
  }
  const rest = translation.slice(cursor);
  if (rest.length > 0) {
    append(defaultTreeAdapter.createTextNode(rest));
  }
  if (openElements.length > 0 || used.size !== inlineElements.length) {
    return null;
  }
  return topLevel;
}
