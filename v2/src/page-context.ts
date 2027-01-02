import { splitLanguagePath, type SiteLanguageCode } from "./site-language";
import { classifySitePath, type PageType } from "./site-page";

export type PageContext = {
  language: SiteLanguageCode;
  pageType: PageType | undefined;
  forProspectiveCustomers: boolean;
};

function classifyServedPath(path: string) {
  const classification = classifySitePath(path);
  if (classification.outcome === "classified") return classification;
  if (path.length > 1 && path.endsWith("/")) {
    return classifySitePath(path.slice(0, -1));
  }
  return classification;
}

export type PageContextClassification =
  | { outcome: "classified"; context: PageContext }
  | { outcome: "unclassified"; language: SiteLanguageCode };

export function classifyPageContext(path: string): PageContextClassification {
  const classification = classifyServedPath(path);
  if (classification.outcome === "classified") {
    return {
      outcome: "classified",
      context: {
        language: classification.language,
        pageType: classification.page.pageType,
        forProspectiveCustomers: classification.page.forProspectiveCustomers,
      },
    };
  }
  return {
    outcome: "unclassified",
    language: splitLanguagePath(path).language,
  };
}

export function pageContextFor(path: string): PageContext {
  const classification = classifyPageContext(path);
  if (classification.outcome === "classified") return classification.context;
  return {
    language: classification.language,
    pageType: undefined,
    forProspectiveCustomers: false,
  };
}
