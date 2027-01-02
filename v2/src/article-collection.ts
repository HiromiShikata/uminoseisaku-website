import { isPublicOnDate } from "./publication";

export const articleKinds = ["news", "press", "works", "blog"] as const;
export type ArticleKind = (typeof articleKinds)[number];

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

export function articleRoute(kind: ArticleKind, slug: string): string {
  return `/${kind}/${slug}/`;
}
