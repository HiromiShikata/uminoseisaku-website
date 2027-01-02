import {
  defaultTreeAdapter,
  html as parse5Html,
  parse,
  parseFragment,
  serialize,
} from "parse5";
import {
  findElements,
  getAttribute,
  setAttribute,
  visitElements,
  type HtmlChildNode,
  type HtmlDocument,
  type HtmlElement,
} from "./html-document";
import { buildInlineNodes } from "./inline-tags";
import {
  collectJsonLdScripts,
  collectTextSources,
  containsJapanese,
  extractPageSourceTexts,
  isTranslatableJson,
  mapJsonStrings,
  normalizeText,
} from "./source-texts";

/** Structurally matches a language of the site's language definitions. */
export type PageLanguage = {
  readonly code: string;
  readonly htmlLang: string;
  readonly hreflang: string;
  readonly urlPrefix: string | null;
  readonly ogLocale: string | null;
};

export type TranslationEntry = {
  readonly sourceText: string;
  readonly translation: string;
};

export type PageAlternate = {
  readonly hreflang: string;
  readonly href: string;
};

export type AlternateLinksInput = {
  readonly siteOrigin: string;
  readonly japanesePath: string;
  /** Every language version of the page, including Japanese. */
  readonly versions: readonly PageLanguage[];
};

export type JapanesePageInput = AlternateLinksInput & {
  readonly html: string;
  readonly switcherMarkup: string;
};

export type TranslatePageInput = AlternateLinksInput & {
  readonly html: string;
  readonly language: PageLanguage;
  readonly dictionary: readonly TranslationEntry[];
  /** Japanese paths that have a page in this language; links to them are rewritten. */
  readonly translatedPaths: ReadonlySet<string>;
  readonly switcherMarkup: string;
};

export type PageResult =
  | { readonly outcome: "complete"; readonly html: string }
  | {
      readonly outcome: "incomplete";
      readonly missingSourceTexts: readonly string[];
    };

function pageUrl(
  siteOrigin: string,
  japanesePath: string,
  language: PageLanguage,
): string {
  return `${siteOrigin}${language.urlPrefix ?? ""}${japanesePath}`;
}

export function buildAlternateLinks(
  input: AlternateLinksInput,
): PageAlternate[] {
  const english = input.versions.find((version) => version.code === "en");
  if (english === undefined) {
    throw new Error("The English version is required for x-default.");
  }
  return [
    ...input.versions.map((version) => ({
      hreflang: version.hreflang,
      href: pageUrl(input.siteOrigin, input.japanesePath, version),
    })),
    {
      hreflang: "x-default",
      href: pageUrl(input.siteOrigin, input.japanesePath, english),
    },
  ];
}

function firstElement(document: HtmlDocument, tagName: string): HtmlElement {
  const [element] = findElements(
    document,
    (candidate) => candidate.tagName === tagName,
  );
  if (element === undefined) {
    throw new Error(`The page has no <${tagName}> element.`);
  }
  return element;
}

function createHtmlElement(
  tagName: string,
  attrs: { name: string; value: string }[],
): HtmlElement {
  return defaultTreeAdapter.createElement(tagName, parse5Html.NS.HTML, attrs);
}

function detach(element: HtmlElement): void {
  defaultTreeAdapter.detachNode(element);
}

function replaceWithNodes(
  element: HtmlElement,
  nodes: readonly HtmlChildNode[],
): void {
  const parent = element.parentNode;
  if (parent === null) {
    return;
  }
  const index = parent.childNodes.indexOf(element);
  parent.childNodes.splice(index, 1, ...nodes);
  for (const node of nodes) {
    node.parentNode = parent;
  }
}

function replaceRunNodes(
  owner: HtmlElement,
  runNodes: readonly HtmlChildNode[],
  replacement: readonly HtmlChildNode[],
): void {
  const removed = new Set<HtmlChildNode>(runNodes);
  const next: HtmlChildNode[] = [];
  let inserted = false;
  for (const child of owner.childNodes) {
    if (!removed.has(child)) {
      next.push(child);
      continue;
    }
    if (!inserted) {
      next.push(...replacement);
      inserted = true;
    }
  }
  for (const node of replacement) {
    node.parentNode = owner;
  }
  owner.childNodes = next;
}

function setScriptText(script: HtmlElement, text: string): void {
  const node = defaultTreeAdapter.createTextNode(text);
  node.parentNode = script;
  script.childNodes = [node];
}

/** JSON is escaped so a translated string cannot close the script element or break out of it. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value, null, 2).replace(
    /[<>&\u2028\u2029]/g,
    (character) =>
      `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

function applyAlternates(
  document: HtmlDocument,
  alternates: readonly PageAlternate[],
): void {
  const head = firstElement(document, "head");
  const existing = findElements(
    head,
    (element) =>
      element.tagName === "link" &&
      (getAttribute(element, "rel") ?? "")
        .toLowerCase()
        .split(/\s+/)
        .includes("alternate") &&
      getAttribute(element, "hreflang") !== undefined,
  );
  for (const element of existing) {
    detach(element);
  }
  for (const alternate of alternates) {
    const link = createHtmlElement("link", [
      { name: "rel", value: "alternate" },
      { name: "hreflang", value: alternate.hreflang },
      { name: "href", value: alternate.href },
    ]);
    defaultTreeAdapter.appendChild(head, link);
  }
}

function applySwitcher(document: HtmlDocument, switcherMarkup: string): void {
  const switchers: HtmlElement[] = [];
  visitElements(document, (element) => {
    if (getAttribute(element, "data-language-switcher") !== undefined) {
      switchers.push(element);
    }
  });
  for (const switcher of switchers) {
    replaceWithNodes(switcher, parseFragment(switcherMarkup).childNodes);
  }
}

function finish(document: HtmlDocument, originalHtml: string): string {
  const serialized = serialize(document);
  const doctype = /^\s*(<!doctype[^>]*>)/i.exec(originalHtml)?.[1];
  return doctype === undefined
    ? serialized
    : serialized.replace(/^<!DOCTYPE[^>]*>/i, doctype);
}

/** Adds the hreflang alternates and the language switcher to the Japanese page; its other markup is unchanged. */
export function localizeJapanesePage(input: JapanesePageInput): string {
  const document = parse(input.html);
  applyAlternates(document, buildAlternateLinks(input));
  applySwitcher(document, input.switcherMarkup);
  return finish(document, input.html);
}

function upsertHeadLink(head: HtmlElement, rel: string, href: string): void {
  const [existing] = findElements(
    head,
    (element) =>
      element.tagName === "link" && getAttribute(element, "rel") === rel,
  );
  if (existing !== undefined) {
    setAttribute(existing, "href", href);
    return;
  }
  defaultTreeAdapter.appendChild(
    head,
    createHtmlElement("link", [
      { name: "rel", value: rel },
      { name: "href", value: href },
    ]),
  );
}

function setHeadMetaProperty(
  head: HtmlElement,
  property: string,
  content: string,
): void {
  const [existing] = findElements(
    head,
    (element) =>
      element.tagName === "meta" &&
      getAttribute(element, "property") === property,
  );
  if (existing !== undefined) {
    setAttribute(existing, "content", content);
    return;
  }
  defaultTreeAdapter.appendChild(
    head,
    createHtmlElement("meta", [
      { name: "property", value: property },
      { name: "content", value: content },
    ]),
  );
}

function applyLanguageMeta(
  document: HtmlDocument,
  language: PageLanguage,
  languageUrl: string,
): void {
  const head = firstElement(document, "head");
  setAttribute(firstElement(document, "html"), "lang", language.htmlLang);
  upsertHeadLink(head, "canonical", languageUrl);
  setHeadMetaProperty(head, "og:url", languageUrl);
  for (const locale of findElements(
    head,
    (element) =>
      element.tagName === "meta" &&
      getAttribute(element, "property") === "og:locale",
  )) {
    detach(locale);
  }
  if (language.ogLocale !== null) {
    defaultTreeAdapter.appendChild(
      head,
      createHtmlElement("meta", [
        { name: "property", value: "og:locale" },
        { name: "content", value: language.ogLocale },
      ]),
    );
  }
}

function rewriteInternalLinks(
  document: HtmlDocument,
  urlPrefix: string,
  translatedPaths: ReadonlySet<string>,
): void {
  visitElements(document, (element) => {
    if (
      element.tagName !== "a" ||
      getAttribute(element, "hreflang") !== undefined
    ) {
      return;
    }
    const href = getAttribute(element, "href");
    if (href === undefined || !href.startsWith("/") || href.startsWith("//")) {
      return;
    }
    const pathEnd = href.search(/[?#]/);
    const path = pathEnd === -1 ? href : href.slice(0, pathEnd);
    if (translatedPaths.has(path)) {
      setAttribute(element, "href", `${urlPrefix}${href}`);
    }
  });
}

/**
 * Translates one Japanese page into `input.language`. The result is complete
 * only when every Japanese source text has a translation; otherwise the
 * missing texts are returned and no HTML is produced.
 */
export function translateJapanesePage(input: TranslatePageInput): PageResult {
  if (input.language.urlPrefix === null) {
    throw new Error("A translated page needs a URL prefix for its language.");
  }
  const document = parse(input.html);
  const translations = new Map<string, string>();
  for (const entry of input.dictionary) {
    if (!translations.has(entry.sourceText)) {
      translations.set(entry.sourceText, entry.translation);
    }
  }
  const missing = new Set<string>();
  const updates: (() => void)[] = [];

  for (const source of collectTextSources(document)) {
    const translation = translations.get(source.text);
    if (translation === undefined) {
      if (containsJapanese(source.text)) {
        missing.add(source.text);
      }
      continue;
    }
    if (source.kind === "attribute") {
      updates.push(() =>
        setAttribute(source.owner, source.attributeName, translation),
      );
      continue;
    }
    const nodes = buildInlineNodes(translation, source.inlineElements);
    if (nodes === null) {
      missing.add(source.text);
      continue;
    }
    updates.push(() => replaceRunNodes(source.owner, source.runNodes, nodes));
  }

  const languageUrl = pageUrl(
    input.siteOrigin,
    input.japanesePath,
    input.language,
  );
  const japaneseUrl = pageUrl(input.siteOrigin, input.japanesePath, {
    code: "ja",
    htmlLang: "ja",
    hreflang: "ja",
    urlPrefix: null,
    ogLocale: null,
  });
  for (const script of collectJsonLdScripts(document)) {
    if (!script.parsed) {
      if (containsJapanese(script.raw)) {
        missing.add(normalizeText(script.raw));
      }
      continue;
    }
    const next = mapJsonStrings(script.value, (text, key) => {
      if (key === "inLanguage") {
        return input.language.htmlLang;
      }
      if (text === japaneseUrl) {
        return languageUrl;
      }
      if (!isTranslatableJson(text, key)) {
        return text;
      }
      const translation = translations.get(normalizeText(text));
      if (translation === undefined) {
        missing.add(normalizeText(text));
        return text;
      }
      return translation;
    });
    if (JSON.stringify(next) !== JSON.stringify(script.value)) {
      updates.push(() => setScriptText(script.element, serializeJsonLd(next)));
    }
  }

  if (missing.size > 0) {
    return { outcome: "incomplete", missingSourceTexts: [...missing] };
  }
  for (const update of updates) {
    update();
  }
  rewriteInternalLinks(
    document,
    input.language.urlPrefix,
    input.translatedPaths,
  );
  applyLanguageMeta(document, input.language, languageUrl);
  const versions = input.versions.some(
    (version) => version.code === input.language.code,
  )
    ? input.versions
    : [...input.versions, input.language];
  applyAlternates(document, buildAlternateLinks({ ...input, versions }));
  applySwitcher(document, input.switcherMarkup);
  return { outcome: "complete", html: finish(document, input.html) };
}

/** Source texts of one page as the translation dictionary keys: every distinct normalized text. */
export function extractSourceTexts(html: string): string[] {
  return extractPageSourceTexts(parse(html));
}
