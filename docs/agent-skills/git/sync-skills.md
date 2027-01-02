---
title: "Keep installed skills in sync with Git"
kind: reference
description: "Compare snapshots, symlinks, Git submodules, subtrees and managed installs. Upgrade a private workspace without losing local preferences."
keywords: ["Git submodule", "git subtree", "symlink", "vendoring", "snapshot", "skill update", "pin", "marketplace", "version drift"]
tags: [git, distribution]
sidebar_position: 15
related: [agent-skills/management/installation, agent-skills/management/repositories, agent-skills/git/trace-version]
last_verified: "2027-01-02"
---

You edit a skill in its source checkout. Will the project using it change too? **Follow the path the host actually opens.** A working symlink points to live files. A copied folder, a recorded Git pointer and an imported tree each have their own update step.

![Only the live link follows this checkout from A to B. The ZIP, submodule pin and subtree retain A.](./figures/sync-behavior.svg)

The example changes the checkout on disk from **A** to **B**. A remote push alone does not update the local checkout. Even a working link can appear stale until the host reloads the skill.

## Compare copies, symlinks, submodules and subtrees {#methods}

| Method | Best fit | What you gain | What can go wrong |
| --- | --- | --- | --- |
| Copy a reviewed folder or ZIP snapshot | A small private workspace, offline use or occasional upgrades | Ordinary files, easy to inspect and restore | Local edits drift. A copied folder carries no automatic upstream history |
| Symbolic link to a checkout | One maintainer editing and trying a skill on the same machine | See edits after reload without copying | The host may ignore links. A moved checkout or another machine breaks the path |
| Git submodule | A Git-aware team wants to pin a whole external repository | The parent records an exact external commit | Extra checkout steps, access requirements and another repository to manage |
| Git subtree merge | Consumers need ordinary files from an external repository inside a normal clone | One checkout includes the imported files | Imports enlarge history and later merges can conflict with local edits |
| Host-managed plugin | Many users prefer an installer and supported updates | The host handles discovery and installation | Update and rollback options vary. Verify the installed revision |

For a private workspace with six skills that move together, a versioned ZIP and a small source record are usually sufficient. For daily editing, try a link in a disposable workspace. The same maintainer can use different methods for development and everyday use.

## Distinguish a pointer from a copy {#pointer}

A [submodule](https://git-scm.com/book/en/v2/Git-Tools-Submodules) points at an entire repository. After reviewing the URLs in `.gitmodules`, a fresh clone can populate the recorded revisions with `git submodule update --init --recursive`. The external commit must still be available. Advancing the parent requires committing its updated pointer.

A [subtree merge](https://docs.github.com/en/get-started/using-git/about-git-subtree-merges) imports files into a subdirectory. Ordinary clones get those files. The maintainer fetches and merges upstream changes deliberately. If the source contains `skills/work-story/`, importing the whole repository into `.agents/skills/work-story/` can put `SKILL.md` too deep. Either install the prepared skill folder or map the imported directory to the host's expected layout.

A catalog pin selects an upstream revision for a builder or installer. It does not create a submodule or update existing workspaces on its own.

### Diagnose a stale skill {#stale}

1. **Identify the loaded path.** A user-level copy can live alongside the project copy. Confirm which one the host selected.
2. **Read that file.** If the corrected line is missing, update the copy or the recorded pin.
3. **Try a fresh session.** If the corrected line is present but behavior differs, check the active instructions and references before repackaging.

## Update without losing local decisions {#update}

1. Record the package name, source repository, full commit, version, installed path and archive checksum if available. Keep private preferences outside the managed folder.
2. Compare the installed files with the old upstream version. Save any local edits and classify them. A personal exclusion stays private. A general attribution fix belongs in the shared skill.
3. Unpack the candidate separately. Compare file lists and inspect additions, deletions and script changes. Overlaying a ZIP can leave obsolete references behind.
4. Switch the managed copy, reload and [test the actual installation](../management/installation.md#check). On failure restore the previous copy or pointer and rerun the same test.

**Example** — The package moves from `0.2.0` to `0.2.1`. The new version repairs an attribution rule. The reader's preference to exclude volunteer placements remains in a private settings file. A successful update fixes the rule and leaves that preference intact. If the host still shows the old behavior, check for a duplicate user-level installation before changing the package again.
