import { describe, expect, it } from "vitest";
import { articleKinds } from "./article-collection";
import { kindFromQuery, kindsPresent, newsListing } from "./article-listing";
import {
  companyFactRows,
  companyProfile,
  pressContact,
} from "./company-profile";

const entry = (id: string, publishDate: string) => ({
  id,
  data: { title: `${id} title`, publishDate },
});

const empty = { news: [], press: [], works: [], blog: [] };
const now = new Date("2026-06-01T00:00:00+09:00");

describe("newsListing", () => {
  it("merges every kind into one list, newest first, with the kind's URL", () => {
    const rows = newsListing(
      {
        news: [entry("n", "2026-01-10")],
        press: [entry("p", "2026-03-01")],
        works: [entry("w", "2026-02-01")],
        blog: [entry("b", "2026-01-20")],
      },
      now,
      true,
    );
    expect(rows.map((row) => [row.kind, row.url])).toEqual([
      ["press", "/press/p/"],
      ["works", "/works/w/"],
      ["blog", "/blog/b/"],
      ["news", "/news/n/"],
    ]);
  });

  it("hides every item dated after now and every item while articles are disabled", () => {
    const entries = { ...empty, press: [entry("future", "2027-12-31")] };
    expect(newsListing(entries, now, true)).toEqual([]);
    expect(
      newsListing({ ...empty, press: [entry("p", "2026-01-01")] }, now, false),
    ).toEqual([]);
  });

  it("offers only the kinds that have a published item", () => {
    const rows = newsListing(
      { ...empty, blog: [entry("b", "2026-01-20")] },
      now,
      true,
    );
    expect(kindsPresent(rows)).toEqual(["blog"]);
  });
});

describe("kindFromQuery", () => {
  it.each(articleKinds)("accepts %s", (kind) => {
    expect(kindFromQuery(kind)).toBe(kind);
  });

  it.each([null, "", "Press", "unknown"])("ignores %s", (value) => {
    expect(kindFromQuery(value)).toBeUndefined();
  });
});

describe("company profile", () => {
  it("takes issuer, contact and boilerplate from one place", () => {
    expect(companyProfile.name).toBe("海野制作株式会社");
    expect(pressContact.email).toBe("contact@uminoseisaku.com");
    const labels = companyFactRows().map((row) => row.label);
    expect(labels).toEqual([
      "会社名",
      "英語名",
      "代表者",
      "本店所在地",
      "創業",
      "設立",
      "資本金",
      "事業内容",
      "URL",
    ]);
  });
});
