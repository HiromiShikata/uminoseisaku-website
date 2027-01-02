# uminoseisaku

## Merge Policy

This repository only allows squash merges. Merge commits and rebase merges are disabled.

Pull request auto-merge is configured to use the `SQUASH` method. Workflows that call
`enablePullRequestAutoMerge` must specify `mergeMethod: SQUASH` in the GraphQL mutation
or the call will fail with `Merge method merge commits are not allowed on this repository`.

## Adding a works or news article

Add a Markdown file at `v2/src/content/works/<slug>.md` or
`v2/src/content/news/<slug>.md`. Its frontmatter must include `title`, `summary`,
and `publishDate` as a real date in `YYYY-MM-DD` format, either quoted or
unquoted, for example `publishDate: "2026-05-01"`. The frontmatter title is the
page's h1, so headings in the Markdown body must start at `##`.

An article appears in the build from 00:00 Asia/Tokyo on its publish date. The
site is rebuilt at 15:17 and 18:17 UTC every day and on each push to `main`.

## Adding a development case

Each development case is one JSON file at `v2/content/cases/<slug>.json`. The file
name without `.json` is the slug, and the `slug` field must repeat it. The technologies
that a case can name are listed in `v2/content/technology-case-content.json` under
`technologies`, with their `categories`. The build reads every file in
`v2/content/cases/`, validates it, and stops with an error that names the file when
a field is missing, a field is unknown, a slug or `index` is used twice, a technology
slug does not exist, or `publishDate` is not a real date.

| Field | Required | Meaning |
| --- | --- | --- |
| `slug` | yes | Lowercase letters, digits and `-`. Same as the file name. |
| `index` | yes | Whole number of 0 or more. Sets the order in the case list. Each value is used once. |
| `title` | yes | Non-empty string. Shown as the case title and the page heading. |
| `industry` | yes | Non-empty string. The client's industry. |
| `work` | yes | Non-empty string. The kind of work done. |
| `overview` | yes | Non-empty string. A short summary. |
| `works` | yes | Non-empty array of strings. The work done, one item each. |
| `results` | yes | Array of strings. The results. A case with no results gets no detail page and is not listed on `/cases/`; it still appears, without a link, on the pages of the technologies it names. |
| `technologies` | yes | Array of `{ "slug", "usage" }`. `slug` must exist in the technology list. `usage` is a non-empty string. `grounding` is an optional string. |
| `publishDate` | no | Date as `YYYY-MM-DD`. `datedCases()` in `v2/src/technology-case/rules.ts` returns the cases that have it, newest first, for the feed. Pages do not hide a case before its date. |

A sample case. Save it as `v2/content/cases/example-inventory-system.json` to add the case; the repository does not include it:

```json
{
  "slug": "example-inventory-system",
  "index": 100,
  "title": "Inventory system for a wholesaler",
  "industry": "Wholesale",
  "work": "Back-end development",
  "overview": "Built the back end of an inventory system that replaced spreadsheets.",
  "works": [
    "Designed the stock tables and the API that the warehouse screens call."
  ],
  "results": [
    "Stock counts were checked in one place instead of three spreadsheets."
  ],
  "technologies": [
    {
      "slug": "typescript",
      "usage": "Wrote the API and the stock logic."
    }
  ],
  "publishDate": "2027-01-15"
}
```

The sample names `typescript`, which must exist in the technology list. Keep `index`
unique across cases.
