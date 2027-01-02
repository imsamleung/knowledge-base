---
title: "Trace a catalog pin across two Git repositories"
kind: tutorial
description: "Use two disposable local repositories to show why a package update does not change a pinned catalog and how to undo just the catalog update."
keywords: ["catalog pin", "Git SHA", "git show", "git revert", "offline exercise", "VERSION", "main"]
tags: [git, versioning]
sidebar_position: 40
related: [agent-skills/management/repositories, agent-skills/git/releases]
last_verified: "2027-01-02"
---

## Predict the selected version {#result}

A package has moved to `0.2.1`. An installer reads a catalog that still selects the commit for `0.2.0`. **It gets `0.2.0`** if it honors the pin. The table shows what changes when you update the catalog and then undo only that update.

| Action | Package `main` | Version selected by the catalog |
| --- | --- | --- |
| Record the first package commit in the catalog | `0.2.0` | `0.2.0` |
| Advance only the package | `0.2.1` | `0.2.0` |
| Commit the new pin in the catalog | `0.2.1` | `0.2.1` |
| Revert the catalog's last change | `0.2.1` | `0.2.0` |

Here `VERSION` is a tiny stand-in for a package manifest. `PIN` holds the full Git commit ID. Each comparison reads files from committed revisions, so editing an uncommitted file has no effect.

## Try it offline {#run}

Use a fresh terminal with `sh`, `mktemp` and Git supporting [`git init -b main`](https://git-scm.com/docs/git-init). The example was verified with Git 2.47.0. No network, AI tool or GitHub account is needed. The script makes two repositories under a new temporary directory, sets a fictional identity locally and leaves them there for inspection. It neither installs a skill nor publishes anything.

Run the whole block together. If you only want to predict the outcome, read each call to `show_lab_versions` and match it with a row above.

<!-- shared: pin-demo -->

```bash
sh <<'SH'
set -eu
lab=$(mktemp -d)
cd "$lab"
printf 'Lab: %s\n' "$lab"
for repo in package catalog
do
  git init -q -b main "$repo"
  git -C "$repo" config user.name 'Example Author'
  git -C "$repo" config user.email 'author@example.invalid'
done

commit_package_version() {
  printf '%s\n' "$1" > package/VERSION
  git -C package add VERSION
  git -C package commit -qm "Set version to $1"
}

pin_package_revision() {
  git -C package rev-parse HEAD > catalog/PIN
  git -C catalog add PIN
  git -C catalog commit -qm 'Select package revision'
}

show_lab_versions() {
  pin=$(git -C catalog show HEAD:PIN)
  current=$(git -C package show main:VERSION)
  selected=$(git -C package show "$pin:VERSION")
  printf 'main=%s selected=%s\n' "$current" "$selected"
}

commit_package_version 0.2.0
pin_package_revision
show_lab_versions

commit_package_version 0.2.1
show_lab_versions

pin_package_revision
show_lab_versions

git -C catalog revert --no-edit HEAD >/dev/null
show_lab_versions
SH
```

## Check the result {#verify}

After the temporary path, expect these four lines.

<!-- shared: pin-result -->

```text
main=0.2.0 selected=0.2.0
main=0.2.1 selected=0.2.0
main=0.2.1 selected=0.2.1
main=0.2.1 selected=0.2.0
```

[`git show`](https://git-scm.com/docs/git-show) reads `HEAD:PIN` in the **catalog**, then reads `VERSION` at that commit in the **package**. Resolving the package SHA in the catalog repository would fail. A shallow package checkout may also lack the pinned commit. Fetch the specified revision from the approved source and fail clearly if unavailable. Falling back to `main` would change the result silently.

[`git revert`](https://git-scm.com/docs/git-revert) adds a new catalog commit that restores the previous selection. The package history stays intact. This exercise checks revision selection only. Existing installations, release assets and model behavior need separate checks.

To explore further, run the block again with the final revert omitted. The last line now selects `0.2.1`. When finished, remove only the temporary directory printed by that run.
