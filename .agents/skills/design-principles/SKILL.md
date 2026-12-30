---
name: design-principles
description: Use when choosing or reviewing a reader-facing trade-off in the trilingual notes site. Decide which choices follow an existing principle and which need the owner's input.
---

# Decide who should choose

Identify the reader's entry point, intended result and cost of failure. Compare the options against the [product principles](../../../maintenance/design-and-architecture.md#product-principles) using the same reader scenario.

- **Apply a settled choice directly.** Follow the owner's explicit direction and fix regressions against established behavior. For example, restore a missing `{#lookup}` target in a translation while keeping its natural heading.
- **Check an uncertain fact.** Inspect the implementation or run a [small comparison](../empirical-research/SKILL.md). If two implementations deliver the same outcome, prefer the smaller reversible change.
- **Bring a new product choice to the owner.** When the options change what readers see or can do and no principle settles the trade-off, give a recommendation, its cost and a concrete example. Wait for that choice while continuing independent work. For an assessment alone, stop at the recommendation.

For example, “I recommend adding ‘Lookup’ to this translated heading so a search for `lookup` opens the table directly. It lengthens the heading on phones. Adding only a keyword keeps it short but opens the article at the top. Which outcome matters more here?”

## Apply the principle at the right level

- A direct link should expose the answer and its limits. A first read should explain why the example works. Keep experiments optional and the first result readable without JavaScript.
- A public directory filter can be shared. Personal queries and lists stay in the browser. If a write may lose data, preserve the original and a recovery path.
- Trace a search failure to the wording, index, ranking or interface. Fix an isolated term in its note. Fix shared behavior in the shared layer when it violates an agreed outcome.

## Learn from repeated choices

When the owner makes comparable choices for the same reason across different cases, infer the narrowest useful rule. State when it applies, what takes priority, why and where it stops. Check a counterexample. A single preference, silence or a successful experiment alone cannot establish a standing rule.

Record a durable trade-off here. Put its observable outcome in [project goals](../project-goals/SKILL.md) and cover reproducible failures with tests. At delivery, identify any rule added or changed, the decisions behind it and its exceptions. Apply it directly within that scope. Reopen the choice if evidence conflicts or a new cost appears.
