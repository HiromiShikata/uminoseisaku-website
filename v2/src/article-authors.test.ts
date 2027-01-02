import { describe, expect, it } from "vitest";
import {
  articleAuthorById,
  articleAuthorIds,
  authorProfileHref,
  type ArticleAuthor,
} from "./article-authors";

const fictionalAuthor: ArticleAuthor = {
  id: "fictional-author",
  name: "架空の著者",
  title: "架空の肩書き",
  profileSlug: "fictional-profile",
};

describe("article author registry", () => {
  it("registers the first author with the company-profile title", () => {
    expect(articleAuthorById("hiromi-shikata")).toMatchObject({
      name: "志方裕美",
      title: "代表取締役",
    });
    expect(articleAuthorIds).toContain("hiromi-shikata");
  });

  it("names the self-introduction article hiromi-shikata", () => {
    expect(articleAuthorById("hiromi-shikata")?.profileSlug).toBe(
      "hiromi-shikata",
    );
  });

  it("returns undefined for an unregistered id", () => {
    expect(articleAuthorById("unregistered-author")).toBeUndefined();
    expect(articleAuthorById(undefined)).toBeUndefined();
  });

  it.each([
    {
      name: "links to the profile article while it is public",
      profileSlug: "fictional-profile",
      visible: ["fictional-profile", "other"],
      expected: "/blog/fictional-profile/",
    },
    {
      name: "does not link while the profile article is unpublished",
      profileSlug: "fictional-profile",
      visible: ["other"],
      expected: null,
    },
    {
      name: "does not link when no profile article is set",
      profileSlug: null,
      visible: ["fictional-profile"],
      expected: null,
    },
  ])("$name", ({ profileSlug, visible, expected }) => {
    expect(
      authorProfileHref({ ...fictionalAuthor, profileSlug }, visible),
    ).toBe(expected);
  });
});
