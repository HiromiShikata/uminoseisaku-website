import { isPublicOnDate } from "./publication";
import { articleLanguage } from "./article-schema";

export function publicArticlesOn<T extends { data: { publishDate: string } }>(
  entries: readonly T[],
  now: Date,
): T[] {
  return entries
    .filter((entry) => isPublicOnDate(entry.data.publishDate, now))
    .toSorted((left, right) =>
      right.data.publishDate.localeCompare(left.data.publishDate),
    );
}

export function visibleArticles<T extends { data: { publishDate: string } }>(
  entries: readonly T[],
  now: Date,
  enabled: boolean,
): T[] {
  return enabled ? publicArticlesOn(entries, now) : [];
}

export function listedArticles<
  T extends { data: { publishDate: string; lang?: "ja" | "en" } },
>(entries: readonly T[], now: Date, enabled: boolean): T[] {
  return visibleArticles(entries, now, enabled).filter(
    (entry) => articleLanguage(entry.data) === "ja",
  );
}

export function articleRoute(kind: "works" | "news", slug: string): string {
  return `/${kind}/${slug}/`;
}
