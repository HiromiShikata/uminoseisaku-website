const emptyContent = String.raw`content(?:=""|)>`;
const emptyDescriptionTags = [
  new RegExp(String.raw`<meta name="description" ${emptyContent}`, "g"),
  new RegExp(String.raw`<meta property="og:description" ${emptyContent}`, "g"),
  new RegExp(String.raw`<meta name="twitter:description" ${emptyContent}`, "g"),
];
const emptyJsonLdDescription = /"description":""/g;
const hasEmptyDescription = (html) =>
  emptyDescriptionTags.some((pattern) =>
    new RegExp(pattern.source).test(html),
  ) || new RegExp(emptyJsonLdDescription.source).test(html);

const attributeText = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const jsonStringText = (text) =>
  JSON.stringify(text)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");

// `describe` is called only for a page whose description is empty, so a
// page that already carries its own text never needs an entry.
export function fillEmptyDescriptions(html, describe) {
  if (!hasEmptyDescription(html)) {
    return html;
  }
  const description = describe();
  const attribute = attributeText(description);
  const filledHtml = emptyDescriptionTags.reduce(
    (output, pattern) =>
      output.replace(pattern, (tag) =>
        tag.replace(/content(?:=""|)>$/, `content="${attribute}">`),
      ),
    html,
  );
  return filledHtml.replace(
    emptyJsonLdDescription,
    `"description":${jsonStringText(description)}`,
  );
}
