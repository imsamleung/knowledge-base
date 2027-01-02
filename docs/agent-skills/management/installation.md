---
title: "Skill installation and testing across AI tools"
kind: how-to
description: "Deliver one set of instructions as a prompt, folder or plugin. Check what the host discovered, what actually ran and how to undo an update."
keywords: ["Agent Skills", "SKILL.md", "Codex", "Claude Code", "Gemini CLI", "OpenCode", "marketplace", "ZIP", "installation", "distribution diagram"]
tags: [agent-skills, distribution]
sidebar_position: 30
related: [agent-skills/management/skill-design, agent-skills/git/releases]
last_verified: "2027-01-02"
---

Two readers need the same work-record skill. One uses a chat window and the other installs team tools. Give the first reader a complete prompt and the second a folder or plugin. Test both with the same paragraph.

![A work-story source can become a self-contained prompt, a folder, a project ZIP or a plugin.](./figures/delivery-formats.svg)

**Try a missing-file test.** Imagine the rule separating team and individual results lives in `references/credit.md`. A prompt that says “read credit.md” will fail in a chat with no files. Embed that rule in the prompt. In the folder and ZIP, open the reference from the installed location with the source checkout unavailable.

## Choose what to deliver {#delivery}

| Delivery | When to use it | Advantage | Trade-off |
| --- | --- | --- | --- |
| Self-contained prompt | A chat interface without skills | Paste once, no installation | Manual invocation. File access and scripts need alternatives |
| One skill folder | A user wants a single task | Small, easy to inspect and remove | Missing supporting files can break it |
| Project starter or offline ZIP | A team wants a known set of skills | Reproduce a reviewed file set without fetching each package | Someone has to replace old copies and handle local edits |
| Plugin through a marketplace | Many users want discovery and managed installation | One package can deliver several workflows | Each host has its own manifest, trust settings and update behavior |

For a prompt, include the essential decision rules and any required reference text. Replace “open the attached template” with the actual fields. If a step needs a tool the chat cannot run, state that limit or offer a manual check. Avoid claiming parity with an executable workflow.

## Install in one scope {#scope}

1. Inspect the source, references, executable files and requested access first. Extract a ZIP in a temporary folder and compare it with the expected file list. Do not overwrite an existing skill with local changes.
2. Pick a project location for shared, version-specific behavior. A user-level installation is convenient across projects but may introduce a second copy. Test one scope at a time.
3. Copy the complete `work-story/` folder into the selected location. Look for a doubled directory such as `work-story/work-story/SKILL.md`. Reload the host as its documentation requires.

| Host | Project example | User example |
| --- | --- | --- |
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills/` | `~/.agents/skills/` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/` | `~/.claude/skills/` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `.agents/skills/` alias | `~/.agents/skills/` alias |
| [OpenCode](https://opencode.ai/docs/skills/) | `.agents/skills/` compatibility path | `~/.agents/skills/` compatibility path |

These are examples for loose folders. Check the installed tool version and workspace trust policy. A plugin can have its own namespaced command. For marketplace distribution, generate and validate the [Codex manifest](https://developers.openai.com/codex/plugins/build) at `.agents/plugins/marketplace.json` and the [Claude Code manifest](https://code.claude.com/docs/en/plugins/create-marketplace) at `.claude-plugin/marketplace.json` from one source.

## Test separately and roll back {#check}

Aim for the same decision in each tool. For a work-record skill, someone who supplies one paragraph and declines attachments should still get a useful draft. Start in an empty test project with fictional data and one reviewed version of the skill. You can try the [complete example](./skill-design.md#example) without an account on a code hosting service.

| Check | Passing evidence | First thing to investigate on failure |
| --- | --- | --- |
| Discovery | The host lists the intended skill and location | Wrong folder, hidden file omitted or workspace trust |
| Invocation | An explicit request runs it. A translation request leaves it idle | Duplicate names or an overly broad description |
| Behavior | The workshop example credits one check-in and leaves attendance unknown | Wrong version, missing reference or conflicting rules |
| Portability | A clean project passes without the author's checkout | Absolute paths, scripts or unstated tool dependencies |

Record tool version, package revision, scope, input and observed result. Label a path taken only from documentation as **documented**. A listing proves **discovery**. Claim **behavior tested** only for the cases actually run.

For an update, preserve the old version and local changes separately. Replace the managed files, reload and repeat the checks. If a check fails, restore the earlier folder or reinstall the previous package, then verify the loaded copy. Do not remove user records during an uninstall.
