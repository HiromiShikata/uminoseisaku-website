const plainText = (innerHtml) =>
  innerHtml
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s*\n\s*/g, "")
    .trim();

const firstSentence = (text) => {
  const sentence = text.match(/^.*?。/)?.[0] ?? text;
  return sentence.slice(0, 120);
};

const attributeText = (text) => text.replace(/"/g, "&quot;");

const firstMarkdownParagraph = (markdown) =>
  markdown
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, "")
        .replace(/[*_`]/g, "")
        .replace(/\s*\n\s*/g, "")
        .trim(),
    )
    .find((text) => text.length >= 20 && !text.startsWith("#"));

export function derivedDescriptionFromHtml(
  html,
  readMarkdown = /** @type {(source: string) => string | undefined} */ (
    () => undefined
  ),
) {
  const headingWithSentence = [
    ...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi),
  ]
    .map((match) => plainText(match[1]))
    .find((text) => text.includes("。"));
  if (headingWithSentence)
    return attributeText(firstSentence(headingWithSentence));
  const paragraph = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => plainText(match[1]))
    .find((text) => text.length >= 20);
  if (paragraph) return attributeText(firstSentence(paragraph));
  const markdownPath = html.match(/<div id="md" src="([^"]+)"/)?.[1];
  const markdownParagraph = markdownPath
    ? firstMarkdownParagraph(readMarkdown(markdownPath) ?? "")
    : undefined;
  if (markdownParagraph) {
    return attributeText(firstSentence(markdownParagraph));
  }
  const heading = [...html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi)]
    .map((match) => plainText(match[1]))
    .find((text) => text.length > 0);
  if (heading) return attributeText(heading);
  const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.split(" | ")[0];
  if (!title) {
    throw new Error("no text on the page to derive a description from");
  }
  return attributeText(title.trim());
}

const emptyContent = String.raw`content(?:=""|)>`;
const emptyDescriptionTags = [
  new RegExp(String.raw`<meta name="description" ${emptyContent}`, "g"),
  new RegExp(String.raw`<meta property="og:description" ${emptyContent}`, "g"),
  new RegExp(String.raw`<meta name="twitter:description" ${emptyContent}`, "g"),
];

export function fillEmptyDescriptions(
  html,
  readMarkdown = /** @type {(source: string) => string | undefined} */ (
    () => undefined
  ),
) {
  if (
    !emptyDescriptionTags.some((pattern) =>
      new RegExp(pattern.source).test(html),
    )
  ) {
    return html;
  }
  const description = derivedDescriptionFromHtml(html, readMarkdown);
  return emptyDescriptionTags.reduce(
    (output, pattern) =>
      output.replace(pattern, (tag) =>
        tag.replace(/content(?:=""|)>$/, `content="${description}">`),
      ),
    html,
  );
}
