import {
  getAttribute,
  isElement,
  isInlineElement,
  isTextNode,
  SKIPPED_TAGS,
  textContentOf,
  VOID_TAGS,
  visitElements,
  type HtmlChildNode,
  type HtmlDocument,
  type HtmlElement,
} from "./html-document";

const JAPANESE_CHARACTER =
  /[\u3041-\u3096\u30a1-\u30fa\u30fc\u3400-\u4dbf\u4e00-\u9fff\uff66-\uff9f]/;
const TAG_MARKER = /<\/?\d+\/?>/g;
const URL_VALUE = /^https?:\/\//;
const ATTRIBUTE_NAMES_WITH_TEXT: readonly string[] = [
  "alt",
  "title",
  "aria-label",
  "placeholder",
];
const META_TEXT_NAMES: ReadonlySet<string> = new Set([
  "description",
  "og:title",
  "og:description",
  "og:site_name",
  "og:image:alt",
]);
const BUTTON_INPUT_TYPES: ReadonlySet<string> = new Set([
  "button",
  "submit",
  "reset",
]);

export function containsJapanese(text: string): boolean {
  return JAPANESE_CHARACTER.test(text);
}

export function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export type ElementTextSource = {
  kind: "element-text";
  text: string;
  owner: HtmlElement;
  runNodes: HtmlChildNode[];
  inlineElements: HtmlElement[];
};

export type AttributeTextSource = {
  kind: "attribute";
  text: string;
  owner: HtmlElement;
  attributeName: string;
};

export type TextSource = ElementTextSource | AttributeTextSource;

export type JsonLdScript = {
  element: HtmlElement;
  raw: string;
  value: unknown;
  parsed: boolean;
};

function renderNodes(
  nodes: readonly HtmlChildNode[],
  inlineElements: HtmlElement[],
): string {
  let rendered = "";
  for (const node of nodes) {
    if (isTextNode(node)) {
      rendered += node.value;
      continue;
    }
    if (!isElement(node)) {
      continue;
    }
    inlineElements.push(node);
    const number = inlineElements.length;
    if (VOID_TAGS.has(node.tagName)) {
      rendered += `<${number}/>`;
      continue;
    }
    const inner = normalizeText(renderNodes(node.childNodes, inlineElements));
    rendered += `<${number}>${inner}</${number}>`;
  }
  return rendered;
}

function elementTextSource(owner: HtmlElement): ElementTextSource | null {
  const runs: HtmlChildNode[][] = [];
  let current: HtmlChildNode[] = [];
  for (const child of owner.childNodes) {
    if (child.nodeName === "#comment") {
      continue;
    }
    if (isTextNode(child) || (isElement(child) && isInlineElement(child))) {
      current.push(child);
      continue;
    }
    if (current.length > 0) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length > 0) {
    runs.push(current);
  }
  if (runs.length === 0) {
    return null;
  }
  const inlineElements: HtmlElement[] = [];
  const renderedRuns: string[] = [];
  const keptRuns: HtmlChildNode[][] = [];
  for (const run of runs) {
    const mark = inlineElements.length;
    const rendered = normalizeText(renderNodes(run, inlineElements));
    if (rendered.replace(TAG_MARKER, "").trim().length === 0) {
      inlineElements.length = mark;
      continue;
    }
    renderedRuns.push(rendered);
    keptRuns.push(run);
  }
  if (renderedRuns.length === 0) {
    return null;
  }
  return {
    kind: "element-text",
    text: renderedRuns.join(" "),
    owner,
    runNodes: keptRuns.flat(),
    inlineElements,
  };
}

function attributeSourceNames(element: HtmlElement): string[] {
  if (element.tagName === "meta") {
    const key = (
      getAttribute(element, "name") ??
      getAttribute(element, "property") ??
      ""
    ).toLowerCase();
    if (META_TEXT_NAMES.has(key) || key.startsWith("twitter:")) {
      return ["content"];
    }
    return [];
  }
  if (
    element.tagName === "input" &&
    BUTTON_INPUT_TYPES.has((getAttribute(element, "type") ?? "").toLowerCase())
  ) {
    return ["value"];
  }
  return ATTRIBUTE_NAMES_WITH_TEXT.filter(
    (name) => getAttribute(element, name) !== undefined,
  );
}

/** Collects body text, attribute, title and meta texts of every element outside skipped subtrees. */
export function collectTextSources(document: HtmlDocument): TextSource[] {
  const sources: TextSource[] = [];
  visitElements(document, (element) => {
    if (SKIPPED_TAGS.has(element.tagName)) {
      return;
    }
    for (const attributeName of attributeSourceNames(element)) {
      const text = normalizeText(getAttribute(element, attributeName) ?? "");
      if (text.length > 0) {
        sources.push({
          kind: "attribute",
          text,
          owner: element,
          attributeName,
        });
      }
    }
    if (isInlineElement(element)) {
      return;
    }
    const source = elementTextSource(element);
    if (source !== null) {
      sources.push(source);
    }
  });
  return sources;
}

export function isJsonLdElement(element: HtmlElement): boolean {
  return (
    element.tagName === "script" &&
    (getAttribute(element, "type") ?? "").toLowerCase().includes("ld+json")
  );
}

export function collectJsonLdScripts(document: HtmlDocument): JsonLdScript[] {
  const scripts: JsonLdScript[] = [];
  visitElements(document, (element) => {
    if (!isJsonLdElement(element)) {
      return;
    }
    const raw = textContentOf(element);
    try {
      scripts.push({ element, raw, value: JSON.parse(raw), parsed: true });
    } catch {
      scripts.push({ element, raw, value: undefined, parsed: false });
    }
  });
  return scripts;
}

function isTranslatableJsonString(
  value: string,
  key: string | undefined,
): boolean {
  return key !== "@type" && !URL_VALUE.test(value) && containsJapanese(value);
}

/** Returns a copy of `value` whose translatable strings are replaced by `replace`; keys and `@type` values are never changed. */
export function mapJsonStrings(
  value: unknown,
  replace: (text: string, key: string | undefined) => string,
  key?: string,
): unknown {
  if (typeof value === "string") {
    return replace(value, key);
  }
  if (Array.isArray(value)) {
    return value.map((item) => mapJsonStrings(item, replace, key));
  }
  if (value !== null && typeof value === "object") {
    const mapped: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value)) {
      mapped[childKey] = mapJsonStrings(childValue, replace, childKey);
    }
    return mapped;
  }
  return value;
}

export function japaneseJsonStrings(value: unknown): string[] {
  const found: string[] = [];
  mapJsonStrings(value, (text, key) => {
    if (isTranslatableJsonString(text, key)) {
      found.push(normalizeText(text));
    }
    return text;
  });
  return found;
}

export function isTranslatableJson(
  text: string,
  key: string | undefined,
): boolean {
  return isTranslatableJsonString(text, key);
}

/** Every source text of a page without translating it: one entry per distinct normalized text. */
export function extractPageSourceTexts(document: HtmlDocument): string[] {
  const texts = new Set<string>();
  for (const source of collectTextSources(document)) {
    texts.add(source.text);
  }
  for (const script of collectJsonLdScripts(document)) {
    if (script.parsed) {
      for (const text of japaneseJsonStrings(script.value)) {
        texts.add(text);
      }
    } else if (containsJapanese(script.raw)) {
      texts.add(normalizeText(script.raw));
    }
  }
  return [...texts];
}
