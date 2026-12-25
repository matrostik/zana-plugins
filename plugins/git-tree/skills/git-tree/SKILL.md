---
name: git-tree
description: Inspect project Git history, commit topology, branch/tag/stash refs, commit comparisons, file diffs, file history, blame, and commit search using the Git Tree plugin (`zcc git-tree` CLI and `git_tree_inspect` tool).
---

# Git Tree Skill

Use the Git Tree plugin when inspecting a project's commit tree/graph, comparing two commits or branches, reviewing uncommitted changes, finding when or why code changed, or checking remotes and stashes.

## CLI Usage

```bash
zcc git-tree repos --project <projectId>
zcc git-tree log --project <projectId> [--max-count 50] [--branches main,feature/foo]
zcc git-tree details --project <projectId> --commit <sha>
zcc git-tree compare --project <projectId> --from <baseSha> --to <headSha>
zcc git-tree diff --project <projectId> --commit <sha> --file <relPath>
zcc git-tree history --project <projectId> --file <relPath> [--commit <sha>] [--max-count 100]
zcc git-tree blame --project <projectId> --file <relPath> [--commit <sha>] [--lines 10,40]
zcc git-tree search --project <projectId> "<text>" [--in message|code]
zcc git-tree remotes --project <projectId>
```

## Agent Tool (`git_tree_inspect`)

Call `git_tree_inspect` with:
- `action: "log"` — Retrieve structured commits, parents, branches, tags, stashes, and uncommitted change summary.
- `action: "details"` — Retrieve full commit metadata and changed file list for `commit`.
- `action: "compare"` — Compare changed files between `fromCommit` and `toCommit`.
- `action: "diff"` — Retrieve unified and split diff hunks for `filePath` in `commit` (or between `fromCommit` and `toCommit`).
- `action: "history"` — List the commits that changed `filePath`, newest first, following renames. Each entry has the name the file had then.
- `action: "blame"` — Find the commit that last changed each line of `filePath`; pass `lines: "10,40"` for a range. Use `commit: "*"` to include uncommitted lines, which have `commit: null`.
- `action: "search"` — Search every branch and tag for `query`: in messages, authors and hashes, or with `searchIn: "code"` for commits that added or removed that exact text.

In uncommitted changes (`commit: "*"`), a partly staged file is listed twice in `details`, told apart by `staged`.
