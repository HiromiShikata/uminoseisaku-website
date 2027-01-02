import { articleRoute } from "./article-collection";

export type ArticleAuthor = {
  id: string;
  name: string;
  title: string;
  profileSlug: string | null;
};

// Single registry of blog authors. An article's `author` must be one of these ids.
export const articleAuthors: readonly ArticleAuthor[] = [
  {
    id: "hiromi-shikata",
    name: "志方裕美",
    title: "代表取締役",
    profileSlug: "hiromi-shikata",
  },
];

export const articleAuthorIds: readonly string[] = articleAuthors.map(
  (author) => author.id,
);

export function articleAuthorById(
  id: string | undefined,
): ArticleAuthor | undefined {
  return articleAuthors.find((author) => author.id === id);
}

// The author's name links to the self-introduction article only while that article is public.
export function authorProfileHref(
  author: ArticleAuthor,
  visibleBlogSlugs: readonly string[],
): string | null {
  if (
    author.profileSlug === null ||
    !visibleBlogSlugs.includes(author.profileSlug)
  ) {
    return null;
  }
  return articleRoute("blog", author.profileSlug);
}
