import {
  TRANSLATION_LANGUAGE_CODES,
  type TranslationLanguageCode,
} from "./site-language";

export type PageTranslationStatus = {
  japanesePath: string;
  translatedLanguages: readonly TranslationLanguageCode[];
};

export type WaitingPagesInput = {
  pages: readonly PageTranslationStatus[];
  listedPaths: readonly string[];
  baseListedPaths: readonly string[];
};

export type WaitingPagesProblem =
  | { kind: "incomplete-unlisted"; japanesePath: string }
  | { kind: "listed-already-complete"; japanesePath: string }
  | { kind: "added-to-list"; japanesePath: string };

function isComplete(status: PageTranslationStatus): boolean {
  return TRANSLATION_LANGUAGE_CODES.every((code) =>
    status.translatedLanguages.includes(code),
  );
}

export function checkWaitingPages(
  input: WaitingPagesInput,
): WaitingPagesProblem[] {
  const { pages, listedPaths, baseListedPaths } = input;
  const problems: WaitingPagesProblem[] = [];

  for (const page of pages) {
    const listed = listedPaths.includes(page.japanesePath);
    if (!isComplete(page) && !listed) {
      problems.push({
        kind: "incomplete-unlisted",
        japanesePath: page.japanesePath,
      });
    }
    if (isComplete(page) && listed) {
      problems.push({
        kind: "listed-already-complete",
        japanesePath: page.japanesePath,
      });
    }
  }

  for (const path of listedPaths) {
    if (!baseListedPaths.includes(path)) {
      problems.push({ kind: "added-to-list", japanesePath: path });
    }
  }

  return problems;
}
