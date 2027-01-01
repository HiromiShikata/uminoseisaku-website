import { articleLanguage } from "./article-schema";
import { isPublicOnDate } from "./publication";

type TranslationData = {
  lang?: "ja" | "en";
  translationOf?: string;
};

type TranslationEntry = { id: string; data: TranslationData };

export function assertArticleTranslations(
  entries: readonly TranslationEntry[],
): void {
  const entriesById = new Map(entries.map((entry) => [entry.id, entry]));
  const referencesByTarget = new Map<string, TranslationEntry[]>();

  for (const entry of entries) {
    const targetId = entry.data.translationOf;
    if (!targetId) continue;
    const target = entriesById.get(targetId);
    if (!target) {
      throw new Error(
        `${entry.id} translationOf names missing article ${targetId}`,
      );
    }
    if (target.id === entry.id) {
      throw new Error(`${entry.id} translationOf names itself`);
    }
    if (articleLanguage(entry.data) === articleLanguage(target.data)) {
      throw new Error(
        `${entry.id} translationOf names same-language article ${target.id}`,
      );
    }
    const references = referencesByTarget.get(targetId) ?? [];
    references.push(entry);
    referencesByTarget.set(targetId, references);
  }

  for (const [targetId, references] of referencesByTarget) {
    if (references.length > 1) {
      throw new Error(`${targetId} is referenced by more than one article`);
    }
    const target = entriesById.get(targetId);
    if (target?.data.translationOf) {
      throw new Error(`${target.id} is both referenced and has translationOf`);
    }
  }
}

export function translationPartnerOf<T extends TranslationEntry>(
  entries: readonly T[],
  id: string,
): T | undefined {
  const article = entries.find((entry) => entry.id === id);
  if (article?.data.translationOf) {
    return entries.find((entry) => entry.id === article.data.translationOf);
  }
  return entries.find((entry) => entry.data.translationOf === id);
}

export function publicTranslationPartner<
  T extends TranslationEntry & {
    data: TranslationData & { publishDate: string };
  },
>(entries: readonly T[], id: string, now: Date): T | undefined {
  const article = entries.find((entry) => entry.id === id);
  const partner = translationPartnerOf(entries, id);
  if (!article || !partner) return undefined;
  if (
    !isPublicOnDate(article.data.publishDate, now) ||
    !isPublicOnDate(partner.data.publishDate, now)
  ) {
    return undefined;
  }
  return partner;
}
