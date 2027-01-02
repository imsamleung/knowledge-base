---
title: "Design GitHub Actions for skill repositories"
kind: how-to
description: "Plan CI, downloadable previews and controlled publication. Compare manual dispatch, tag triggers and Release Please using one missing-file failure."
keywords: ["GitHub Actions", "workflow_dispatch", "pull_request", "CI", "Release Please", "upload-artifact", "Dependabot", "SHA-256", "CI pipeline"]
tags: [git, github-actions, distribution]
sidebar_position: 30
related: [agent-skills/git/branching, agent-skills/git/releases]
last_verified: "2027-01-02"
---

A reviewer needs to **try the actual ZIP before anyone publishes it**. Start with a local build that works in a clean checkout. In this design a pull request produces a preview, and a separate approval allows a trusted job to create a release draft.

![A failed CI run sends the PR back for repair. A successful preview leads to a check of main and approval of the release commit.](./figures/actions-gates.svg)

**Why check twice?** A PR preview describes its tested revision. A squash merge creates a different commit on `main`. Test the final revision, record its full SHA, then build and verify the release in a trusted job. Never promote untrusted PR files just because their names match.

## Divide CI, previews and releases {#jobs}

| Suggested workflow | Trigger | Result and benefit | Cost or boundary |
| --- | --- | --- | --- |
| `ci.yml` | `pull_request` targeting `main` and `push` to `main` | Fast feedback before merge and a check of the integrated revision | Two runs can duplicate work. Keep the required check small |
| `preview.yml` | PR or manual request | A temporary ZIP and SHA-256 checksum for testing the actual delivery | Uses storage and expires. Seven days is an example retention policy |
| `release.yml` | `workflow_dispatch` for an approved revision on `main` | A tagged draft release with reviewed assets | A maintainer must authorize and finish publication |

If previews are cheap, build them in a CI job and remove the second workflow. For expensive cross-tool tests, let a reviewer request a preview. GitHub describes [event filters](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) and [workflow artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data). A temporary artifact can expire before a reader tries to install it.

## Check the right repository {#checks}

| Target | Check in a clean checkout | Failure this catches |
| --- | --- | --- |
| Domain package | Validate names, descriptions, relative references and examples. Build each promised format and inspect its file list | A prompt loses a required rule or a single-skill ZIP relies on another folder |
| Catalog | Resolve each approved source at its full commit SHA. Compare its name and version, regenerate host manifests and assemble the bundle | Pin and version disagree, or a developer's local checkout hides a missing dependency |
| Installed package | Extract into a clean project, list the skills and try a positive and a negative request | Discovery works but a broad trigger runs the wrong skill |

[actions/checkout](https://github.com/actions/checkout) normally fetches one commit. Fetch the catalog's pinned sources explicitly into separate paths. Check allowed repositories before fetching and treat incoming files as data. If a test requires a model or credentials, state which checks remain manual. Keep private inputs out of logs and archives.

## Catch a ZIP that installs nothing {#zip}

The working tree contains `.agents/skills/work-story/SKILL.md`. Tests pass there. A preview uploads the raw directory and the downloaded artifact is missing the skill. [actions/upload-artifact](https://github.com/actions/upload-artifact#uploading-hidden-files) ignores hidden files and directories by default.

1. Stage an allowlist of deliverables. Include required paths such as `.agents/` or `.claude-plugin/` for the selected format. Exclude `.git/`, credentials and personal records.
2. Create a named ZIP from the staged files. Inspect the archive entries, including dot directories. Compute its checksum.
3. Upload the ZIP and checksum. [Download the artifact](https://github.com/actions/download-artifact) in a clean job, verify the checksum, extract the inner ZIP and assert the expected path exists. Test those files.
4. If the check fails, keep publication blocked. Enabling every hidden file in the repository risks distributing secrets.

**Acceptance test.** Give the reviewer only the downloaded ZIP. The installed folder should contain `.agents/skills/work-story/SKILL.md` and every referenced file. If the host finds the name but cannot open a reference, discovery passed and the package still failed.

## Choose one release trigger {#triggers}

| Trigger | Best fit | Benefit | Cost |
| --- | --- | --- | --- |
| [Manual dispatch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) | Infrequent releases | A maintainer selects the moment and candidate | The workflow must exist on the default branch. Validate the selected ref and version |
| Push of a release tag | Teams already review and protect tags | A single Git operation starts packaging | `v*` also matches invalid versions. Check the exact version and commit before publishing |
| [Release Please](https://github.com/googleapis/release-please-action) | Frequent changes with consistent [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) | Maintains a release PR, proposed version and changelog | Needs permissions and configuration. A poor squash title can misclassify a change |

Choose one owner for creating the tag and release. Two workflows doing both can race. Release Please still needs explicit packaging and upload steps for custom ZIPs.

## Protect the publishing step {#guardrails}

Give untrusted PR checks read-only repository access and no publishing secrets. Pin third-party actions to reviewed full commit SHAs. Use [Dependabot](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuring-dependabot-version-updates) to propose updates. Limit `contents: write` to the trusted release job that needs it. See [GitHub Actions security guidance](https://docs.github.com/en/actions/reference/security/secure-use) and [job permissions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).

For a manual release, require the approved `main` commit, rebuild and test it in a trusted run, then carry the same verified bytes into the draft. Check that the tag resolves to that commit. [GitHub CLI's `--verify-tag`](https://cli.github.com/manual/gh_release_create) checks tag existence. It cannot establish that you selected the intended commit. Review filenames, checksums and release notes before publishing. A failed check leaves the candidate unpublished.
