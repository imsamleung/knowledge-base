---
title: "Direct commits, GitHub Flow or Git Flow?"
kind: reference
description: "Compare direct integration, short pull requests and long-lived release branches. Pick merge rules that keep a small skill repository easy to review and undo."
keywords: ["GitHub Flow", "Git Flow", "trunk-based development", "branch protection", "squash merge", "pull request", "main", "develop", "branch strategy"]
tags: [git, collaboration]
sidebar_position: 10
related: [agent-skills/git/releases, agent-skills/git/github-actions, agent-skills/decision-guide]
last_verified: "2027-01-02"
---

## When GitHub Flow is a good fit {#models}

| Method | Suitable when | Benefit | Cost |
| --- | --- | --- | --- |
| Commit directly to `main` | A private experiment with one author and a cheap undo | Fast feedback and little ceremony | A mistake reaches the shared branch before independent checks finish |
| Short branch and pull request (GitHub Flow) | A small public package or catalog | Review a focused diff, preview it and require checks | Opening a PR and waiting for CI takes time |
| `develop` plus release and hotfix branches (Git Flow) | Multiple supported lines need stabilization and backports | Isolate fixes for a released line while the next version evolves | More merges, conflict resolution and risk of forgetting a backport |

For a small public skill repository, use **short branches from a healthy `main`**. Merge a reviewed change when it is ready. Decide [when to publish](./releases.md#cadence) separately.

[Trunk-based development](https://dora.dev/capabilities/trunk-based-development/) is about frequent integration. Direct commits and very short reviewed branches can both fit. A feature branch that lives for weeks loses much of that benefit. Compare [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) with the [original Git Flow model and its author's later advice](https://nvie.com/posts/a-successful-git-branching-model/).

## Walk through one pull request {#pr}

A standalone prompt drops the rule about unknown outcomes. The skill folder still works. The change belongs in the package's prompt generator and its tests.

1. Confirm the working tree is clean and the local base matches the intended `main`. Start `fix/preserve-unknown-outcomes` from that base. Keep unrelated work on its existing branch.
2. Include a fictional failing input, the expected outcome and the corrected generated prompt. Leave personal records out of the diff.
3. Open a pull request (PR) to `main`. Explain what changed, what stayed the same and which install formats were tested. Check that the ZIP works without the source tree.
4. Merge after checks pass and review comments are resolved. Delete the merged branch. If a catalog needs a new pin, make that a separate change **after the package revision exists**.

Choose names that describe intent. `feature/portfolio-review` adds behavior, `fix/missing-reference` restores it, `docs/install-guide` changes guidance, `refactor/prompt-renderer` preserves behavior and `chore/update-actions` maintains tooling. These prefixes are a team convention. Git does not attach release semantics to them.

## Pick a merge method {#merge}

| Method | Keeps | Cost | Use it for |
| --- | --- | --- | --- |
| Squash | One commit per PR | Intermediate commit identities disappear from main | A focused change with exploratory commits |
| Merge commit | Original commits and the branch boundary | More graph detail and a more involved revert | A series whose internal history matters |
| Rebase and merge | A linear series of individual changes | Rewritten commit IDs and an obligation to curate each commit | Several independently useful steps |

For a squash, write a title that can stand alone, such as `fix(prompt): preserve unknown outcomes`. If release tooling reads commit messages, validate the **final** message. The branch name and intermediate messages may never reach the release tool. See [GitHub merge methods](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/about-pull-request-merges).

## Protect the integration point {#protection}

Use a [branch rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) for `main`. Require a PR, the checks that actually run on every PR and resolution of review conversations. Block force pushes and deletion. A solo maintainer can require a PR with zero mandatory approvals. Add an independent approval once another reviewer is available. A required check skipped by a path filter can leave a PR waiting indefinitely.

If a merged change breaks a prompt, prepare a revert PR and rerun the failing example. [Git revert](https://git-scm.com/docs/git-revert) records an inverse change. If a package has shipped, issue a corrected version and review the catalog pin too. Reverting the branch cannot replace installed files.
