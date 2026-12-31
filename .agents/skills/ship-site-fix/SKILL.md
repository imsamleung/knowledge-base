---
name: ship-site-fix
description: Use when asked to fix a reproducible bug in this notes site and deliver it through a branch, PR or verified Pages release. For an audit alone, report evidence and leave the checkout and remote unchanged.
---

# Ship a reader fix

Use the scope already agreed with the owner. A branch push, a PR and a merge that publishes to Pages have different effects. Perform only the requested actions. Keep unrelated changes on their own branches. For ordered releases, finish the live checks for one before merging the next.

## Reproduce and repair

1. Follow [AGENTS.md](../../../AGENTS.md). Inspect the working tree, index, remote and current `main`. Start from the verified base on a focused branch or resume the owner's existing branch. Protect unrelated edits and personal data.
2. Record the route, locale, viewport, input and observed failure. Use a separate browser profile with fictional lists. Add a regression test in the [appropriate suite](../../../maintenance/development-and-deployment.md#check-a-change) and confirm it fails for the expected reason.
3. Fix the cause and repeat the failing case. Preserve a nearby working case. For a new reader trade-off, follow the [design principles](../design-principles/SKILL.md).
4. Run `npm run verify:reader` with Node 22. Recheck the original steps in the actual browser and follow [manual acceptance](../../../maintenance/development-and-deployment.md#manual-acceptance). On a failure, inspect its trace, repair and rerun. Keep local screenshots and private data out of Git.

## Commit and check the PR

Follow the [Git workflow](../../../maintenance/development-and-deployment.md#git-workflow). Stage explicit paths, inspect `git diff --cached` and run `git diff --cached --check`, `npm run check:git` and `npm run check:staged`. Make focused Conventional Commits. Review the complete diff against the base before pushing the named branch. Use the [PR template](../../../.github/pull_request_template.md) and a valid squash title. Reuse the branch's open PR when one exists.

For an authorized same-repository squash merge, set `repo` to the verified owner and repository, `pr` to the PR number, `head` to the full reviewed branch SHA and `title` to the reviewed PR title. Use the authenticated GitHub CLI from that checkout.

```sh
gh pr checks "$pr" --repo "$repo" --watch --fail-fast &&
  npm run check:release -- pr "$pr" "$head" &&
  gh pr merge "$pr" --repo "$repo" --squash --match-head-commit "$head" --subject "$title"
```

If the workflow has yet to start, wait for it. Inspect failed jobs and check for changes to the head, base or title. Reproduce failures locally and push a follow-up fix when needed. Verify the new run against the latest reviewed revision. Respect reviews, branch protections and merge queues. Never force push or bypass a failed check.

## Verify the release

Confirm the PR is merged and read its actual merge commit with `gh pr view "$pr" --repo "$repo" --json state,mergeCommit,url`. Set `merged` to that full SHA. Find the matching `site.yml` push run on `main`, set `run` to its ID and follow it through deployment.

```sh
gh run watch "$run" --repo "$repo" --exit-status &&
  npm run check:release -- pages "$merged"
```

Open the reported Pages address in a fresh browser context. Verify the changed behavior, each language, search, a deep link and 404 recovery. Compare the live catalog to the expected empty or populated build. If deployment or live acceptance fails, pause subsequent merges, diagnose the exact revision and follow [recovery guidance](../../../maintenance/development-and-deployment.md#recover-from-a-failure). Report PRs, reviewed and deployed SHAs, run links, observations, gaps and final Git state.
