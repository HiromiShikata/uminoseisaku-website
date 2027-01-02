import type { TranslationLanguageCode } from "./site-language";

export type TranslationEntry = {
  sourceText: string;
  translation: string;
};

export type TranslationDictionary = {
  language: TranslationLanguageCode;
  entries: readonly TranslationEntry[];
};

export type PageTranslation =
  | { outcome: "complete"; translations: readonly string[] }
  | { outcome: "incomplete"; missingSourceTexts: readonly string[] };

export function lookupTranslation(
  dictionary: TranslationDictionary,
  sourceText: string,
): string | null {
  const entry = dictionary.entries.find(
    (candidate) => candidate.sourceText === sourceText,
  );
  return entry ? entry.translation : null;
}

export function translatePageTexts(
  dictionary: TranslationDictionary,
  sourceTexts: readonly string[],
): PageTranslation {
  const translations: string[] = [];
  const missingSourceTexts: string[] = [];
  for (const sourceText of sourceTexts) {
    const translation = lookupTranslation(dictionary, sourceText);
    if (translation === null) {
      if (!missingSourceTexts.includes(sourceText)) {
        missingSourceTexts.push(sourceText);
      }
    } else {
      translations.push(translation);
    }
  }
  if (missingSourceTexts.length > 0) {
    return { outcome: "incomplete", missingSourceTexts };
  }
  return { outcome: "complete", translations };
}

export function unusedTranslationEntries(
  dictionary: TranslationDictionary,
  usedSourceTexts: readonly string[],
): TranslationEntry[] {
  const used = new Set(usedSourceTexts);
  return dictionary.entries.filter((entry) => !used.has(entry.sourceText));
}

export function duplicateSourceTexts(
  entries: readonly TranslationEntry[],
): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.sourceText)) duplicates.add(entry.sourceText);
    seen.add(entry.sourceText);
  }
  return [...duplicates];
}
