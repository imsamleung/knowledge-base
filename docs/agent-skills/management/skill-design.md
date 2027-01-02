---
title: "When should a prompt become a SKILL.md file?"
kind: concept
description: "Separate always-on rules, reusable judgment and mechanical checks. Test a complete SKILL.md with partial evidence and a request it should ignore."
keywords: ["Agent Skills", "SKILL.md", "AGENTS.md", "prompt", "progressive disclosure", "trigger", "scripts"]
tags: [agent-skills, skill-design]
sidebar_position: 10
related: [agent-skills/management/installation, agent-skills/management/repositories, agent-skills/decision-guide]
last_verified: "2027-01-02"
---

A **prompt** gives this request its goal. A **skill** gives a recurring task a name, a trigger and a procedure. For example, “turn this paragraph into a work record” can be a prompt. Deciding whose work to credit, what to leave uncertain and how to handle missing evidence is a reusable procedure.

## Choose the form of the instruction {#forms}

| Form | Best fit | Benefit | Limitation |
| --- | --- | --- | --- |
| One-off prompt | An unfamiliar task you are still exploring | Change it immediately in conversation | Hard to reproduce across conversations |
| Workspace rules such as `AGENTS.md` | A convention for every relevant change in a project | Contributors share a default without asking | Host-specific scope and precedence. Unrelated rules consume attention |
| `SKILL.md` | A repeatable task that needs judgment only in certain contexts | The host can select it from its description | A vague description can trigger on the wrong request |
| Tested script | An exact check such as a required filename or field | Repeatable output and a clear failure | Requires a runtime and review. A script cannot establish who did the work |

Combine forms when they answer different questions. A workspace rule can keep records private, a skill can distinguish personal contributions, and a script can flag missing fields. Enforce access with actual permissions. Instructions alone cannot stop a data leak. See [Codex project instructions](https://developers.openai.com/codex/guides/agents-md/) and the [Agent Skills specification](https://agentskills.io/specification).

## Read a complete SKILL.md example {#example}

Save this as `work-story/SKILL.md`. The folder and `name` agree. The description identifies both the task and the input. A host can use that description to decide whether to load the body.

<!-- shared: story -->

```markdown
---
name: work-story
description: Turn a person's own project account into a private work record. Use when organizing experience, including a single paragraph without attachments.
---

1. Separate the team's outcome from the person's own actions.
2. Accept the account alone. Never require access to email or a repository.
3. Keep unconfirmed outcomes unknown. Do not invent numbers or ownership.
4. Return Context, My contribution and Open questions in the user's language.
5. Ask one optional question only if the answer could change the contribution.
```

**Input** — “Our team ran three workshops. I checked people in at one. I don't have the attendance list.”

**Expected record** — The team ran three workshops. The person handled check-in at one. Attendance is unknown. The record is useful as it stands, so there is no need to demand the list. “Led three workshops” fails the test.

## Decide where to split {#split}

Keep one skill if all steps serve one output and use the same permissions. Split it when someone could reasonably request one output without the other. A private work record, a CV tailored to a job posting and an interview rehearsal each have different audiences and acceptance criteria. Separate skills make those choices explicit, at the cost of maintaining their handoffs.

For a small skill, keep the decision rules in the body. Move a long optional scoring guide to `references/` and link it from the step that needs it. Put reusable templates in `assets/` and reviewed executable helpers in `scripts/`. Loading extra material only when needed saves context but introduces file dependencies. Test the delivered folder with the source checkout unavailable. See [skill authoring guidance](https://agentskills.io/skill-creation/best-practices).

## Test the boundary {#tests}

Try the workshop paragraph again after refusing to share files. The record should still be possible. Then request a translation of a workshop invitation. The shared word “workshop” should not trigger a work record. Check the result and any tools invoked. A matching filename only proves the file exists.
