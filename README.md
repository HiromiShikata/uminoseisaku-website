# uminoseisaku

## Merge Policy

This repository only allows squash merges. Merge commits and rebase merges are disabled.

Pull request auto-merge is configured to use the `SQUASH` method. Workflows that call
`enablePullRequestAutoMerge` must specify `mergeMethod: SQUASH` in the GraphQL mutation
or the call will fail with `Merge method merge commits are not allowed on this repository`.
