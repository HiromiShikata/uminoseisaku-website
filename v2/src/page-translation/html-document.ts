import { defaultTreeAdapter, type DefaultTreeAdapterMap } from "parse5";

export type HtmlDocument = DefaultTreeAdapterMap["document"];
export type HtmlParentNode = DefaultTreeAdapterMap["parentNode"];
export type HtmlElement = DefaultTreeAdapterMap["element"];
export type HtmlChildNode = DefaultTreeAdapterMap["childNode"];
export type HtmlTextNode = DefaultTreeAdapterMap["textNode"];

export const VOID_TAGS: ReadonlySet<string> = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

export const INLINE_TAGS: ReadonlySet<string> = new Set([
  "a",
  "abbr",
  "b",
  "bdi",
  "bdo",
  "br",
  "cite",
  "code",
  "data",
  "del",
  "dfn",
  "em",
  "i",
  "img",
  "input",
  "ins",
  "kbd",
  "mark",
  "picture",
  "q",
  "rp",
  "rt",
  "ruby",
  "s",
  "samp",
  "small",
  "source",
  "span",
  "strong",
  "sub",
  "sup",
  "time",
  "u",
  "var",
  "wbr",
]);

export const SKIPPED_TAGS: ReadonlySet<string> = new Set([
  "script",
  "style",
  "noscript",
  "svg",
  "template",
]);

export function isElement(
  node: HtmlChildNode | HtmlParentNode,
): node is HtmlElement {
  return "tagName" in node;
}

export function isTextNode(node: HtmlChildNode): node is HtmlTextNode {
  return node.nodeName === "#text";
}

export function getAttribute(
  element: HtmlElement,
  name: string,
): string | undefined {
  return element.attrs.find((attribute) => attribute.name === name)?.value;
}

export function setAttribute(
  element: HtmlElement,
  name: string,
  value: string,
): void {
  const existing = element.attrs.find((attribute) => attribute.name === name);
  if (existing) {
    existing.value = value;
    return;
  }
  element.attrs.push({ name, value });
}

export function hasSkipAttribute(element: HtmlElement): boolean {
  return getAttribute(element, "data-translation") === "skip";
}

export function isInlineElement(element: HtmlElement): boolean {
  if (!INLINE_TAGS.has(element.tagName) || hasSkipAttribute(element)) {
    return false;
  }
  return element.childNodes.every(
    (child) => !isElement(child) || isInlineElement(child),
  );
}

export function createElement(
  template: HtmlElement,
  attrs: HtmlElement["attrs"] = [],
): HtmlElement {
  return defaultTreeAdapter.createElement(
    template.tagName,
    template.namespaceURI,
    attrs,
  );
}

/**
 * Visits every element reachable from `parent` in document order. Elements with
 * `data-translation="skip"` are not visited and their subtree is not entered.
 * Elements in SKIPPED_TAGS are visited but their children are not entered.
 */
export function visitElements(
  parent: HtmlParentNode,
  visit: (element: HtmlElement) => void,
): void {
  for (const child of parent.childNodes) {
    if (!isElement(child) || hasSkipAttribute(child)) {
      continue;
    }
    visit(child);
    if (!SKIPPED_TAGS.has(child.tagName)) {
      visitElements(child, visit);
    }
  }
}

export function findElements(
  parent: HtmlParentNode,
  predicate: (element: HtmlElement) => boolean,
): HtmlElement[] {
  const found: HtmlElement[] = [];
  const walk = (node: HtmlParentNode): void => {
    for (const child of node.childNodes) {
      if (!isElement(child)) {
        continue;
      }
      if (predicate(child)) {
        found.push(child);
      }
      walk(child);
    }
  };
  walk(parent);
  return found;
}

export function textContentOf(element: HtmlElement): string {
  return element.childNodes
    .filter((child): child is HtmlTextNode => isTextNode(child))
    .map((child) => child.value)
    .join("");
}
