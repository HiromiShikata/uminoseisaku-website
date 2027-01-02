import { formatArticleDate } from "../article-schema";
import { articleKindLabels } from "../article-listing";
import type { ListedArticle } from "../article-listing";

export type ArticleListProps = {
  items: readonly ListedArticle[];
  showKind?: boolean;
};

export function ArticleList({ items, showKind = false }: ArticleListProps) {
  return (
    <ul className="article-list">
      {items.map((item) => (
        <li key={item.url} data-article-kind={item.kind}>
          <time dateTime={item.publishDate}>
            {formatArticleDate(item.publishDate)}
          </time>
          {showKind && (
            <span className="article-kind" data-kind={item.kind}>
              {articleKindLabels[item.kind]}
            </span>
          )}
          <a href={item.url}>{item.title}</a>
          {item.authorName && (
            <span className="article-author">{item.authorName}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
