---
title: "When should main become a release?"
kind: reference
description: "Decide which merges deserve a release, how to number 0.x packages and which commit each catalog version should select."
keywords: ["main", "Git tag", "GitHub Release", "SemVer", "prerelease", "Unreleased", "commit SHA", "rollback", "Git SHA", "release timeline"]
tags: [git, versioning]
sidebar_position: 20
related: [agent-skills/git/trace-version, agent-skills/git/github-actions]
last_verified: "2027-01-02"
---

**A merge, a release and a catalog update are three separate decisions.** Check every merge. Publish when the change is worth installing. Move the catalog pin after testing the selected version with the other packages.

![Main reaches B before package 0.2.1 ships. The catalog continues to select A until its own update.](./figures/release-timeline.svg)

**Pause at the middle column.** A developer following `main` sees B. Someone who downloads package `0.2.1` also gets B. A new installation through the catalog still gets A. Before investigating caches, ask how the user installed the skill.

## Choose a release cadence {#cadence}

| Policy | Suitable when | Benefit | Cost |
| --- | --- | --- | --- |
| On demand | Early development or a small audience | Group changes into a meaningful update | Fixes wait for a maintainer |
| Scheduled batch | Teams plan upgrades around a review window | Predictable testing and communication | Urgent fixes need an exception |
| Every eligible merge | Small independent changes, strong automated checks and quick recovery | Short wait between fix and availability | More versions, notices and catalog updates. A weak test can ship a regression |

For example, merge a README correction and a packaging refactor after checks. Collect user-visible changes under [Unreleased](https://keepachangelog.com/en/1.1.0/). If a ZIP omits a required template, publish a repair as soon as the rebuilt archive passes installation tests. A correction to a README shipped **inside** the bundle also needs a new bundle if installed users must receive it.

## Git tags, commit SHAs and release assets {#pin}

| Identifier or object | Tells you | Limitation and best use |
| --- | --- | --- |
| `main` | The current tip of a moving branch | Useful for development. Two installs can differ |
| `v0.2.0` Git tag | A human-readable name for a revision | Good release landmark. Protect it against reassignment |
| Full commit SHA | The exact Git revision | Good for catalog pins. The source must remain available and trusted |
| GitHub Release | Notes and downloadable assets associated with a tag | Good for distribution. A generated source archive may lack built files |
| SHA-256 of a ZIP | Whether bytes match a recorded checksum | Compare against a trusted value. A matching checksum alone cannot identify the publisher |

Use an [annotated tag](https://git-scm.com/book/en/v2/Git-Basics-Tagging) for a release with a message. An annotated tag has its own object ID. Resolve it to a commit before comparing revisions. In a local checkout with the tag present, `git rev-parse --verify 'v0.2.0^{commit}'` returns that commit. Compare it with the tested SHA. See [Git revision syntax](https://git-scm.com/docs/gitrevisions) and [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).

## How SemVer describes a change {#versions}

Treat skill names, required inputs, documented output fields, installation paths and supported commands as a public contract. Exact sentences from a model can vary. Test commitments such as “unknown outcomes remain unknown”.

[Semantic Versioning](https://semver.org/) treats `0.y.z` as initial development. For a project starting at `0.2.0`, the following **local policy** makes the risk visible.

| Change | During initial development | Once stable at `1.2.0` |
| --- | --- | --- |
| Compatible repair to a missing reference | `0.2.1` | `1.2.1` |
| Optional new skill, old commands preserved | `0.3.0` | `1.3.0` |
| Rename a required command or remove an output field | `0.3.0` with an explicit breaking-change notice | `2.0.0` |

Each row starts from the original version. With this policy a minor increase before 1.0 can include a breaking change, so read the release notes. `0.3.0-dev.1` has lower precedence than `0.3.0`. A prerelease string in a manifest does not by itself publish a GitHub Release.

## Release the package and catalog independently {#sequence}

1. A package release `0.2.1` fixes a missing template. Record its tested commit and the checksum of the packaged ZIP.
2. Catalog `0.5.0` still selects package `0.2.0`. Open a catalog PR with the new package version **and** full commit SHA. Rebuild the host manifests and test the combined installation.
3. If the selection is a compatible fix under the catalog's policy, publish catalog `0.5.1`. A catalog that also lists other domains can leave their pins unchanged.
4. If the new combination fails after publication, point a new catalog revision at the last known good commit and publish a correction. Inform users who already installed the faulty package how to restore it. Avoid moving an existing release tag.

The two version numbers answer different questions. A package can ship while the catalog waits, and a catalog can correct metadata without republishing the package. [Reproduce the distinction offline](./trace-version.mdx#result).
