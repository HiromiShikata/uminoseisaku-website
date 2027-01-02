import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArticleList } from "./ArticleList";
import type { ListedArticle } from "../article-listing";

const base: ListedArticle = {
  kind: "blog",
  id: "fictional-blog",
  title: "架空の技術ブログ",
  publishDate: "2026-01-06",
  url: "/blog/fictional-blog/",
};

describe("ArticleList author name", () => {
  it("shows the author name on a row whose article has an author", () => {
    const markup = renderToStaticMarkup(
      <ArticleList items={[{ ...base, authorName: "架空の著者" }]} />,
    );
    expect(markup).toContain('<span class="article-author">架空の著者</span>');
  });

  it("renders no author element on a row without an author", () => {
    const markup = renderToStaticMarkup(<ArticleList items={[base]} />);
    expect(markup).not.toContain("article-author");
  });
});
