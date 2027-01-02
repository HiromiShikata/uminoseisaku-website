# uminoseisaku

## Merge Policy

This repository only allows squash merges. Merge commits and rebase merges are disabled.

Pull request auto-merge is configured to use the `SQUASH` method. Workflows that call
`enablePullRequestAutoMerge` must specify `mergeMethod: SQUASH` in the GraphQL mutation
or the call will fail with `Merge method merge commits are not allowed on this repository`.

## Adding articles

Every article kind uses the same frontmatter. All three fields are required, and an
unknown key or a missing field fails the build:

- `title`: the page's h1. Headings in the Markdown body must start at `##`.
- `summary`: the listing text and the page description.
- `publishDate`: a real date in `YYYY-MM-DD` format, quoted or unquoted, for example
  `publishDate: "2026-05-01"`.

An article appears in the build from 00:00 Asia/Tokyo on its publish date; a later
date stays hidden until that day. The site is rebuilt at 15:17 and 18:17 UTC every
day and on each push to `main`. Dated articles also appear in `/rss.xml`.

### Press release

- Location: `v2/src/content/press/<slug>.md`
- Output: `/press/<slug>/`, a row in `/press/` and in `/news/` (kind: press release),
  the sitemap, and the feed.
- Fields: `title`, `summary`, `publishDate`. The issuer, the press contact, and the
  company boilerplate come from `v2/src/company-profile.ts`, not from the file, so
  change them there.
- Sample file:

```markdown
---
title: Example press release title
summary: One sentence shown in the list and the feed.
publishDate: "2026-05-01"
---

Body text in Markdown.
```

### News

- Location: `v2/src/content/news/<slug>.md`
- Output: `/news/<slug>/`, a row in `/news/` (kind: お知らせ), the sitemap, and the feed.
- Fields: `title`, `summary`, `publishDate`.
- Optional fields (blog only):
  - `author`: an id registered in `v2/src/article-authors.ts`. An unregistered id fails the build. The author's name and title show under the title.
  - `image`: a path under `/img/`, such as `/img/blog/<slug>.png`, whose file is in `docs/`. It shows before the body and sets `og:image`. The build fails when the file is missing.
  - `imageAlt`: the alt text of `image`. It is required whenever `image` is set.
- An article with `author` gets a consultation block after its body, with links to the advisory services section and to the 30-minute online consultation booking.
- Sample file: use the press release sample above, with the same fields.

### Works

- Location: `v2/src/content/works/<slug>.md`
- Output: `/works/<slug>/`, a row in `/works/` and in `/news/` (kind: 実績), the
  sitemap, and the feed.
- Fields: `title`, `summary`, `publishDate`.
- Sample file: use the press release sample above, with the same fields.

### Blog

- Location: `v2/src/content/blog/<slug>.md`
- Output: `/blog/<slug>/`, a row in `/blog/` and in `/news/` (kind: 技術ブログ), the
  sitemap, and the feed.
- `/blog/` stays out of the menus and the sitemap while no post is published.
- Fields: `title`, `summary`, `publishDate`.
- Sample file: use the press release sample above, with the same fields.

### News list filter

`/news/` lists every kind newest first. `/news/?kind=press` (also `news`, `works`,
`blog`) shows one kind. A kind with no published item is not offered as a filter.
