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
