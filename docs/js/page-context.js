export const PAGE_TYPE_ATTRIBUTE = "data-page-type";

export function readPageContext(doc) {
  const root = doc.documentElement;
  if (!root) return {};
  const pageType = root.getAttribute(PAGE_TYPE_ATTRIBUTE);
  const pageLanguage = root.getAttribute("lang");
  return {
    content_group: pageType ? pageType : null,
    page_language: pageLanguage ? pageLanguage : null,
  };
}
