import { describe, expect, it } from "vitest";
import {
  articleRoute,
  listedArticles,
  publicArticlesOn,
  visibleArticles,
} from "./article-collection";

type ArticleEntry = {
  id: string;
  data: { publishDate: string; lang?: "ja" | "en" };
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

describe("visibleArticles", () => {
  it.each([
    { enabled: false, expected: [] },
    {
      enabled: true,
      expected: ["new", "same-date-first", "boundary", "old"],
    },
  ])(
    "returns %s articles according to the feature flag",
    ({ enabled, expected }) => {
      const result = visibleArticles(
        entries,
        new Date("2026-03-02T15:00:00.000Z"),
        enabled,
      );
      expect(result.map((entry) => entry.id)).toEqual(expected);
    },
  );
});

describe("listedArticles", () => {
  it.each([
    { enabled: false, expected: [] },
    { enabled: true, expected: ["new", "same-date-first", "boundary", "old"] },
  ])("keeps only public Japanese articles when enabled is $enabled", ({ enabled, expected }) => {
    const result = listedArticles(
      [
        ...entries,
        { id: "english", data: { publishDate: "2026-03-04", lang: "en" as const } },
      ],
      new Date("2026-03-02T15:00:00.000Z"),
      enabled,
    );
    expect(result.map((entry) => entry.id)).toEqual(expected);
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
