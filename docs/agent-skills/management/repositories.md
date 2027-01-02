---
title: "Organize skills across repositories"
kind: reference
description: "Choose a repository boundary by access, ownership and release cadence. Separate private records, skill source, catalog metadata and installed copies."
keywords: ["Agent Skills", "monorepo", "multi-repo", "skill registry", "catalog", "marketplace", "private workspace", "domain repository", "architecture diagram"]
tags: [agent-skills, git]
sidebar_position: 20
related: [agent-skills/management/skill-design, agent-skills/git/trace-version, agent-skills/decision-guide]
last_verified: "2027-01-02"
---

A maintainer can share the rule “credit only the person’s own work” without sharing a single CV. Keep the instructions in a package, the selected revision in a catalog and the personal account in a private workspace.

![Installation reads a catalog pin and the selected package files, then writes the skill locally. Personal records remain separate.](./figures/repository-boundaries.svg)

**Trace the three arrows.** Read the commit from the catalog. Fetch that commit from the package repository. Write the installed copy locally. Enlarge the diagram to isolate reads and writes. A local installer in this design has no reason to upload personal records.

## Compare a monorepo with separate repositories {#models}

![One repository allows a single PR across two folders. Separate domain repositories can feed different versions into one catalog.](./figures/release-boundaries.svg)

The left side shows a convenient way to coordinate one change. The right side lets the catalog upgrade `career` to `0.2.1` while `writing` stays at `0.4.0`. A monorepo can also version packages separately if its release tooling supports that.

| Layout | Best fit | Benefit | Cost |
| --- | --- | --- | --- |
| All private in one workspace | Personal experiments or confidential team procedures | One checkout and one access policy | Sharing a skill later requires careful extraction |
| Private workspace plus a reusable domain package | Several users share a process but supply different data | Publish one set of rules without publishing records | Keep installations current and maintain examples separately |
| One monorepo with a folder per domain | The same maintainers change domains together | One pull request can update all affected skills and tests | Shared permissions and broader CI. Independent versions need extra tooling |
| One repository per domain plus a catalog | Different owners, permissions or release schedules | Each team can release independently. Readers get one entry point | Cross-repository checks, version pins and an extra update per upgrade |
| One repository per skill | A skill has its own distribution, license or access constraints | Precise ownership and small releases | Many manifests, reviews and support channels for related changes |

Start a shared domain with a single package. Add a second repository for a second domain when it needs an independent lifecycle. Add a catalog when discovery or selecting a tested combination becomes a recurring problem. One repository can publish multiple packages.

### When does splitting pay off? {#split-cost}

Suppose the career and documentation teams share a template. If every edit needs both domains tested and released together, a monorepo lets one PR change the template and both callers. If the documentation team must be able to defer a change, separate versions let its catalog entry stay pinned while the career entry moves ahead. You pay for that independence with a second review of the selected version.

## Give each file one owner {#ownership}

Consider a public catalog called `agent-skills`, a domain package called `career-vault-skills` and a private workspace called `career-vault`. These are illustrative names. The same arrangement works for other domains.

| Where to edit | Owns | Example change |
| --- | --- | --- |
| Private workspace | Personal accounts, evidence, preferences and generated documents | Correct a date or exclude an engagement from a CV |
| Domain package | `skills/<name>/SKILL.md`, references, fictional tests and packaging rules | Correct how the skill handles missing evidence |
| Catalog | Package location, version and exact Git commit | Select an already tested package revision |
| Generated host manifests and installed copies | Outputs derived from the sources above | Rebuild or reinstall. Feed reusable fixes back to the source |

In this design, maintain `catalog.json` once and generate each host's marketplace file from it. A catalog points to packages. A bundle contains their files. A catalog can be small and easy to refresh, while an offline user needs a bundle. Regenerate the manifests in CI and fail if they differ from the committed files. A stale manifest can direct one host to a different version.

## Group by outcome and name by domain {#names}

A career package can offer `career-story` for records, `career-evidence-review` for checking claims, `career-vault-review` for workspace consistency, `career-cv` for CVs, `career-interview-prep` for practice and `career-portfolio` for portfolio drafts. People can use one without running all six. A shared release works while the skills change together.

Keep a stable machine name across languages. Localize display names, descriptions and examples in the documentation. Maintaining three independent copies of each procedure multiplies the risk that one misses a fix. Split the instructions by locale only if the rules themselves differ and someone tests each edition.

## Extract a skill from a private workspace {#privacy}

Create a clean destination and copy only reviewed, reusable instructions and their required files. Replace real inputs with invented examples. Inspect staged changes, history intended for publication, generated archives and logs for filenames, identities, URLs and credentials. Never publish the private repository just to share a folder.

[Git ignore patterns](https://git-scm.com/docs/gitignore) do not untrack files already in Git. If a credential escaped, revoke or rotate it first and follow the host's [sensitive-data removal guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository). Deleting the latest copy alone leaves earlier revisions accessible.
