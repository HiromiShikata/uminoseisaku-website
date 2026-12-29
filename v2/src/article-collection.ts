import { isPublicOnDate } from "./publication";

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

export function articleRoute(kind: "works" | "news", slug: string): string {
  return `/${kind}/${slug}/`;
}
