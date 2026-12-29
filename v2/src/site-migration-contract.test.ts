import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import characterization from "./test-fixtures/site-characterization.json";
import inlineStyleSelectors from "./test-fixtures/site-inline-style-selectors.json";

const repositoryRoot = resolve(__dirname, "..", "..");
const siteRoot = resolve(repositoryRoot, "_site");
const sourceRoot = resolve(repositoryRoot, "v2", "src");
const pagesRoot = resolve(sourceRoot, "pages");

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

function builtHtmlPages(): string[] {
  return filesUnder(siteRoot)
    .filter((path) => path.endsWith(".html"))
    .map((path) => path.slice(siteRoot.length + 1).replaceAll("\\", "/"))
    .filter((path) => !path.startsWith("storybook/"));
}

function pageOutput(relativePath: string): string {
  return readFileSync(resolve(siteRoot, relativePath), "utf8");
}

function isRedirect(html: string): boolean {
  return /<meta\b[^>]*\bhttp-equiv=["']refresh["']/i.test(html);
}

function isNoindex(html: string): boolean {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].some((match) => {
    const tag = match[0];
    return (
      /\bname=["']robots["']/i.test(tag) &&
      /\bcontent=["'][^"']*\bnoindex\b/i.test(tag)
    );
  });
}

function sitemapPagePaths(): Set<string> {
  const sitemap = readFileSync(resolve(siteRoot, "sitemap.xml"), "utf8");
  return new Set(
    [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => {
      const pathname = new URL(match[1]).pathname;
      return pathname.endsWith(".html")
        ? pathname.slice(1)
        : pathname === "/"
          ? "index.html"
          : `${pathname.slice(1)}index.html`;
    }),
  );
}

function renderedText(document: Document): string {
  const body = document.body?.cloneNode(true) as HTMLElement | null;
  if (!body) return "";
  body
    .querySelectorAll("script,style,noscript,template,.js-back-to-top")
    .forEach((element) => element.remove());
  return (body?.textContent ?? "").replace(/\s/g, "");
}

function stylesheetContents(page: string): string[] {
  const document = new JSDOM(pageOutput(page)).window.document;
  const inlineStyles = [...document.querySelectorAll("style")].map(
    (style) => style.textContent ?? "",
  );
  const linkedStyles = [
    ...document.querySelectorAll('link[rel="stylesheet"][href]'),
  ]
    .map((link) => link.getAttribute("href")?.split("?")[0] ?? "")
    .filter((href) => href.endsWith(".css"))
    .map((href) => {
      try {
        return resolve(
          siteRoot,
          new URL(href, `https://site.test/${page}`).pathname.slice(1),
        );
      } catch {
        return "";
      }
    })
    .filter((path) => path !== "" && existsSync(path))
    .map((path) => readFileSync(path, "utf8"));
  return [...inlineStyles, ...linkedStyles];
}

function hasNonTokenViolatingRule(styles: string[], selector: string): boolean {
  const normalizedSelector = selector.replace(/\s/g, "");
  return styles.some((style) =>
    [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some((match) => {
      const normalizedRuleSelector = match[1].replace(/\s/g, "");
      return (
        normalizedRuleSelector.includes(normalizedSelector) &&
        !containsDisallowedColourLiteral(match[2])
      );
    }),
  );
}

const pages = builtHtmlPages();
const sitemapPages = sitemapPagePaths();
const excludedThemeScripts = new Set([
  "vendor/bootstrap/js/bootstrap.min.js",
  "vendor/jquery.easing.js",
  "vendor/jquery.back-to-top.js",
  "vendor/jquery.smooth-scroll.js",
  "vendor/jquery.wow.min.js",
  "vendor/swiper/js/swiper.jquery.min.js",
  "vendor/masonry/jquery.masonry.pkgd.min.js",
  "vendor/masonry/imagesloaded.pkgd.min.js",
  "js/layout.min.js",
  "js/components/wow.min.js",
  "js/components/swiper.min.js",
  "js/components/masonry.min.js",
]);
const excludedContractScriptSources = new Set([
  "vendor/jquery.min.js",
  "vendor/jquery-migrate.min.js",
  "js/founding-years.js",
]);
function isExcludedContractScript(script: { src: string; inline: string }) {
  return (
    excludedThemeScripts.has(script.src) ||
    excludedContractScriptSources.has(script.src) ||
    (script.src === "" && script.inline.includes("marked(")) ||
    (script.src === "" && script.inline.includes("years-in-business"))
  );
}
const legacyThemePattern =
  /(?:^|\/)css\/layout[^"']*\.css|(?:^|\/)vendor\/bootstrap\/css\/[^"']*\.css/i;
const cssColourNames =
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgrey darkgreen darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray grey green greenyellow honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgrey lightgreen lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent";
const colourLiteralPattern = new RegExp(
  `#[\\da-fA-F]{3,8}\\b|\\b(?:rgb|rgba|hsl|hsla)\\s*\\(|\\b(?:${cssColourNames.replaceAll(" ", "|")})\\b`,
  "i",
);
const allowedColourValuePattern =
  /\b(?:transparent|currentcolor|inherit|initial|unset|none)\b/gi;

function declarationValues(styles: string, inline: boolean): string[] {
  const withoutCommentsAndUrls = styles
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/url\([^)]*\)/gi, "");
  const declarationPattern = inline
    ? /(?:^|;)\s*([\w-]+)\s*:\s*([^;]*)/g
    : /(?:^|[;{}])\s*([\w-]+)\s*:\s*([^;{}]*)/g;

  return [...withoutCommentsAndUrls.matchAll(declarationPattern)]
    .filter(([_, property]) => !property.startsWith("--"))
    .map(([, _, value]) => value.replace(/var\([^)]*\)/gi, ""));
}

function containsDisallowedColourLiteral(
  styles: string,
  inline = false,
): boolean {
  return declarationValues(styles, inline).some((value) =>
    colourLiteralPattern.test(value.replace(allowedColourValuePattern, "")),
  );
}

describe("Astro site migration contracts", () => {
  it("removes hand-written fragments and raw HTML page imports", () => {
    expect(existsSync(resolve(sourceRoot, "fragments"))).toBe(false);
    const rawImports = filesUnder(pagesRoot)
      .filter((path) => path.endsWith(".astro"))
      .flatMap((path) => {
        const source = readFileSync(path, "utf8");
        return source.includes("?raw") ? [path] : [];
      });
    expect(rawImports).toEqual([]);
  });

  it("does not load the page assets replaced by the Astro sources", () => {
    const replacedAssetPattern =
      /(?:^|\/)(?:css\/(?:services|top)\.css|js\/founding-years\.js)$/;
    const violations = pages.flatMap((page) => {
      const document = new JSDOM(pageOutput(page)).window.document;
      return [...document.querySelectorAll("link[href],script[src]")]
        .map(
          (element) =>
            element.getAttribute("href") ?? element.getAttribute("src") ?? "",
        )
        .filter((url) => replacedAssetPattern.test(url))
        .map((url) => `${page}: ${url}`);
    });
    expect(violations).toEqual([]);
  });

  it("fills the founding years on the about page with its bundled script", () => {
    const { document } = new JSDOM(pageOutput("about.html")).window;
    const scripts = [...document.querySelectorAll("script:not([src])")];
    for (const script of scripts) {
      if (script.textContent?.includes("years-in-business")) {
        runInNewContext(script.textContent, { document });
      }
    }
    expect(
      document.getElementById("years-since-founding")?.textContent,
    ).toMatch(/^\d+$/);
  });

  it("does not link legacy theme stylesheets", () => {
    const violations = pages.flatMap((page) =>
      [...pageOutput(page).matchAll(/<link[^>]+href=["']([^"']+\.css)["']/gi)]
        .filter((match) => legacyThemePattern.test(match[1]))
        .map((match) => `${page}: ${match[1]}`),
    );
    expect(violations).toEqual([]);
  });

  it("does not link or ship animate.css", () => {
    const linkedPages = pages.filter((page) =>
      [
        ...pageOutput(page).matchAll(/<link[^>]+href=["']([^"']+\.css)["']/gi),
      ].some((match) => match[1].split("?")[0].endsWith("css/animate.css")),
    );
    expect(linkedPages).toEqual([]);
    expect(existsSync(resolve(siteRoot, "css/animate.css"))).toBe(false);
  });

  it("keeps linked and inline styles on the token colour system", () => {
    const linkedStylesheets = new Set(
      pages.flatMap((page) =>
        [...pageOutput(page).matchAll(/<link[^>]+href=["']([^"']+\.css)["']/gi)]
          .map((match) => match[1].split("?")[0])
          .filter(
            (href) =>
              !href.includes("astro-assets/") && !href.includes("vendor/"),
          )
          .map((href) =>
            resolve(
              siteRoot,
              new URL(href, `https://site.test/${page}`).pathname.slice(1),
            ),
          ),
      ),
    );
    const stylesheetViolations = [...linkedStylesheets].flatMap((path) => {
      if (!existsSync(path)) return [];
      return containsDisallowedColourLiteral(readFileSync(path, "utf8"))
        ? [path]
        : [];
    });
    const inlineViolations = pages.flatMap((page) => {
      const output = pageOutput(page);
      const blocks = [
        ...output.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),
        ...output.matchAll(/\sstyle=["']([^"']*)["']/gi),
      ];
      return blocks.some((match) =>
        containsDisallowedColourLiteral(
          match[1],
          match[0].startsWith(" style="),
        ),
      )
        ? [page]
        : [];
    });
    expect([...stylesheetViolations, ...inlineViolations]).toEqual([]);
  });

  it("does not render CSS rule text or page style marker attributes", () => {
    const cssRuleTextPattern =
      /(?:^|[\s>])(?:[#.]?[a-z][\w-]*|[#.][\w-]+)(?:\s+(?:[#.]?[a-z][\w-]*|[#.][\w-]+|\*))?\s*\{\s*[\w-]+\s*:\s*[^}]+\}/i;
    const violations = pages.flatMap((page) => {
      const document = new JSDOM(pageOutput(page)).window.document;
      const text = renderedText(document);
      const pageViolations = [];
      if (cssRuleTextPattern.test(text))
        pageViolations.push(`${page}: CSS rule text`);
      if (document.querySelector("[data-page-style]")) {
        pageViolations.push(`${page}: data-page-style`);
      }
      return pageViolations;
    });
    expect(violations).toEqual([]);
  });

  it("uses only executable script types on built pages", () => {
    const violations = pages.flatMap((page) => {
      const document = new JSDOM(pageOutput(page)).window.document;
      return [...document.querySelectorAll("script")]
        .filter(
          (script) =>
            !["", "module", "text/javascript", "application/ld+json"].includes(
              script.getAttribute("type") ?? "",
            ),
        )
        .map((script) => `${page}: ${script.getAttribute("type") ?? ""}`);
    });
    expect(violations).toEqual([]);
  });

  it("preserves original inline style selectors in token-safe CSS rules", () => {
    const violations = Object.entries(inlineStyleSelectors).flatMap(
      ([page, selectors]) =>
        selectors
          .filter(
            (selector) =>
              !hasNonTokenViolatingRule(stylesheetContents(page), selector),
          )
          .map((selector) => `${page}: ${selector}`),
    );
    expect(violations).toEqual([]);
  });

  it.each([
    {
      styles: "color: var(--color-white); white-space: nowrap",
      expected: false,
    },
    { styles: "color: #fff", expected: true },
    { styles: "background: red", expected: true },
  ])(
    "detects colour literals in declaration values",
    ({ styles, expected }) => {
      expect(containsDisallowedColourLiteral(styles, true)).toBe(expected);
    },
  );

  it.each(Object.keys(characterization).sort())(
    "preserves the current public contract for %s",
    (page) => {
      const expected = characterization[page as keyof typeof characterization];
      const document = new JSDOM(pageOutput(page)).window.document;
      const forms = [...document.querySelectorAll("form")].map((form) => ({
        action: form.getAttribute("action") ?? "",
        method: (form.getAttribute("method") ?? "get").toLowerCase(),
        fields: [...form.querySelectorAll("input,select,textarea,button")].map(
          (field) => ({
            tag: field.tagName.toLowerCase(),
            name: field.getAttribute("name") ?? "",
            type: field.getAttribute("type") ?? "",
          }),
        ),
      }));
      expect(renderedText(document)).toBe(expected.bodyText.replace("Top", ""));
      expect(
        [...document.querySelectorAll("a:not(.js-back-to-top)")].map(
          (anchor) => anchor.getAttribute("href") ?? "",
        ),
      ).toEqual(
        expected.anchors.filter((href) => href !== "javascript:void(0);"),
      );
      expect(forms).toEqual(expected.forms);
      expect(
        [...document.querySelectorAll("img")].map((image) => ({
          src: image.getAttribute("src") ?? "",
          alt: image.getAttribute("alt") ?? "",
        })),
      ).toEqual(expected.images);
      expect(
        [...document.querySelectorAll("script")]
          .filter(
            (script) =>
              script.getAttribute("type")?.toLowerCase() !==
              "application/ld+json",
          )
          .map((script) => ({
            src: script.getAttribute("src") ?? "",
            inline: script.getAttribute("src")
              ? ""
              : (script.textContent ?? ""),
          }))
          .filter((script) => !isExcludedContractScript(script)),
      ).toEqual(
        expected.scripts.filter((script) => !isExcludedContractScript(script)),
      );
      expect(document.querySelector("title")?.textContent ?? "").toBe(
        expected.title,
      );
      const description =
        document
          .querySelector('meta[name="description"]')
          ?.getAttribute("content") ?? "";
      if (page === "index.html") {
        expect(description).toBe(
          "ソフトウェアの設計・開発・運用、セキュリティ改善、AIエージェントの導入を支援します。",
        );
      } else if (expected.metaDescription === "" && sitemapPages.has(page)) {
        expect(description).not.toBe("");
      } else if (expected.metaDescription !== "") {
        expect(description).toBe(expected.metaDescription);
      }
      for (const id of expected.requiredElementIds)
        expect(
          document.getElementById(id),
          `${page} missing #${id}`,
        ).not.toBeNull();
      for (const className of expected.requiredClassNames)
        expect(
          document.querySelector(`.${className}`),
          `${page} missing .${className}`,
        ).not.toBeNull();
      for (const dataAttribute of expected.requiredDataAttributes)
        expect(
          document.querySelector(`[${dataAttribute}]`),
          `${page} missing [${dataAttribute}]`,
        ).not.toBeNull();
    },
  );
});
