import { describe, expect, it } from "vitest";
import { articleRoute, publicArticlesOn } from "./article-collection";

type ArticleEntry = {
  id: string;
  data: { publishDate: string };
};

const entries: readonly ArticleEntry[] = [
  { id: "old", data: { publishDate: "2026-03-01" } },
  { id: "new", data: { publishDate: "2026-03-03" } },
  { id: "boundary", data: { publishDate: "2026-03-02" } },
  { id: "same-date-first", data: { publishDate: "2026-03-03" } },
];

describe("publicArticlesOn", () => {
  it("filters at the publication boundary and sorts newest first stably", () => {
    const result = publicArticlesOn(
      entries,
      new Date("2026-03-02T15:00:00.000Z"),
    );
    expect(result.map((entry) => entry.id)).toEqual([
      "new",
      "same-date-first",
      "boundary",
      "old",
    ]);
  });
});

describe("articleRoute", () => {
  it.each([
    {
      kind: "works" as const,
      slug: "fictional-work",
      expected: "/works/fictional-work/",
    },
    {
      kind: "news" as const,
      slug: "fictional-news",
      expected: "/news/fictional-news/",
    },
  ])("builds the $kind route", ({ kind, slug, expected }) => {
    expect(articleRoute(kind, slug)).toBe(expected);
  });
});
