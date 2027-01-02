import {
  articleKinds,
  articleRoute,
  publicArticlesOn,
} from "./article-collection";
import type { ArticleKind } from "./article-collection";

export const articleKindLabels: Record<ArticleKind, string> = {
  news: "お知らせ",
  press: "プレスリリース",
  works: "実績",
  blog: "技術ブログ",
};

export type ListedArticle = {
  kind: ArticleKind;
  id: string;
  title: string;
  publishDate: string;
  url: string;
  authorName?: string;
};

type Entry = { id: string; data: { title: string; publishDate: string } };

export function newsListing(
  entries: Record<ArticleKind, readonly Entry[]>,
  now: Date,
  enabled: boolean,
): ListedArticle[] {
  if (!enabled) return [];
  const rows = articleKinds.flatMap((kind) =>
    publicArticlesOn(entries[kind], now).map((entry) => ({
      kind,
      id: entry.id,
      title: entry.data.title,
      publishDate: entry.data.publishDate,
      url: articleRoute(kind, entry.id),
    })),
  );
  return rows.toSorted(
    (left, right) =>
      right.publishDate.localeCompare(left.publishDate) ||
      articleKinds.indexOf(left.kind) - articleKinds.indexOf(right.kind) ||
      left.id.localeCompare(right.id),
  );
}

export function kindsPresent(rows: readonly ListedArticle[]): ArticleKind[] {
  return articleKinds.filter((kind) => rows.some((row) => row.kind === kind));
}

export function kindFromQuery(value: string | null): ArticleKind | undefined {
  return articleKinds.find((kind) => kind === value);
}
