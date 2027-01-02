---
title: "Choose how to manage Agent Skills"
kind: reference
description: "Choose what to share, where it belongs and when to release it. Compare four setups and follow a change from source to installation."
keywords: ["Agent Skills", "SKILL.md", "workflows", "skill catalog", "GitHub Flow", "main", "release"]
tags: [agent-skills, git]
sidebar_position: 1
related: [agent-skills/management/repositories, agent-skills/git/branching, agent-skills/git/releases]
last_verified: "2027-01-02"
---

Start with the smallest setup that keeps private inputs under the right person's control. Add a package when another workspace needs the same behavior. Add a catalog when readers need to find or combine independently maintained packages.

## Choose a starting point {#setups}

| Situation | Start here | What you gain | Cost or reason to change |
| --- | --- | --- | --- |
| One person wants a CV from one paragraph | A prompt and a private draft | No installation or Git history needed | The person has to repeat the rules next time |
| One team repeats a review | A project skill in the team's repository | Instructions and examples travel with changes | Other teams have to copy it to reuse it |
| Several people want the same workflow with different records | One reusable domain package and private workspaces | One fix can serve everyone without sharing records | Someone must publish updates and test an installation |
| Different domains have their own maintainers and release dates | One repository per domain and a catalog with pinned versions | A single place to discover tested combinations | Each upgrade needs a second change in the catalog |

A solo maintainer with six related career skills can keep all six in one package. If there is already a cross-domain catalog, keep just the package location, version and commit there. Review each change in a short pull request and release on demand. That saves one person from maintaining six release pipelines.

## Find the decision you need {#decisions}

| Question | Compare |
| --- | --- |
| Which instructions should run only on request? | [Prompt, project rules, skill or script](./management/skill-design.md#forms) |
| Which files can become public? | [Private workspace, domain repository, monorepo and catalog](./management/repositories.md#models) |
| How can someone use it in another AI tool? | [Prompt, skill folder, plugin or offline bundle](./management/installation.md#delivery) |
| How do I update a private copy? | [Snapshot, symlink, Git submodule or subtree](./git/sync-skills.md#methods) |
| Should work start on a branch? | [Direct commits, GitHub Flow and Git Flow](./git/branching.md#models) |
| Does every merge need a release? | [On demand, by schedule or after each eligible change](./git/releases.md#cadence) |
| Which GitHub Actions should run? | [Checks, previews and publication](./git/github-actions.md#jobs) |
| Why does the installer still get the old version? | [Try a two-repository Git exercise offline](./git/trace-version.md#result) |

## Follow one change {#example}

A reader reports that a CV draft credits them with the whole team's work. Keep the original paragraph private. Reproduce the problem with a fictional paragraph. Change the attribution rule and its test **in the domain package**.

If the package is already shared, review the fix, preview the exact files and publish a corrected version. If a catalog selects versions, update its pin after testing the package. Finally, check the version installed in the reader's workspace. A package fix can be correct while an existing installation still uses the previous instructions.

If the only error is the date in one person's record, correct that private record. No package or catalog release is needed.
