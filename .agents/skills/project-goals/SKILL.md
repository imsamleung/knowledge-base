---
name: project-goals
description: Use when defining acceptance criteria or deciding whether a change to the notes site is ready to deliver. Match each affected reader or author outcome to automated evidence and human review.
---

# Define what success looks like

A reader can find, open, cite and revisit a reliable answer in any edition. An author can start with an empty site and publish incrementally. Select only the affected rows. State the starting condition, action, expected result and existing behavior most at risk. Give a baseline and reason for any new threshold.

| Area | Observable outcome | Where to check |
| --- | --- | --- |
| Empty site and first note | Each locale starts with five HTML pages, complete home copy and zero topics, note routes or index entries. One listed English note creates one topic. Both Chinese editions identify the English fallback. | `npm run test:empty` and `npm run test:first` |
| Content and translation | Drafts have no production routes. Unlisted notes open directly. Both stay out of public search. Translations preserve behavior fields and explicit source targets. Record a review only after comparing both texts. | `npm run note -- check`, `npm run check:build` after a build and [translation review](../../../maintenance/content-and-translation.md#review-the-translation) |
| Reading and citation | A first read explains inputs, decisions and results. A section link exposes the value, version and limits. Switching languages preserves the section. Copied values are exact. | [Read and reproduce the example](../../../CONTRIBUTING.md#implementation-walkthroughs) and run `npm run test:reader` |
| Reader regressions | Start at the visible control in a real browser. Compare the same notes, list state and viewport across builds. Check what readers can see, where the action takes them and what Back restores. Allow reflow for long titles and larger text. | [Manual acceptance](../../../maintenance/development-and-deployment.md#manual-acceptance), [single topic](../../../tests/browser/first.spec.ts) and [large directory](../../../tests/browser/scale.spec.ts) |
| Search and lists | In the [reader fixture](../../../tests/browser/reader.spec.ts), `FIX-42` reaches `fields/values/table#lookup` in every locale. A partial index can be retried without retyping. Returning to a long list restores position and focus. | `npm run evaluate:search`, `npm run test:reader` and `npm run test:scale` |
| Personal data | Changing languages and importing twice preserve one item per ID. Removal is reversible. Private filters stay out of URLs. Unreadable data survives. | [Storage tests](../../../tests/personal.test.mjs), [list tests](../../../tests/browser/scale.spec.ts) and `npm run test:e2e` |
| Accessibility | Keyboard and touch users can finish the task at desktop and narrow widths in both themes. Focus remains visible after dismissal. Static HTML includes the body and first worked result. | `npm run test:e2e`, `npm run test:reader` and [manual acceptance](../../../maintenance/development-and-deployment.md#manual-acceptance) |
| Deployment | Root and project prefixes resolve every locale and canonical URL. PRs validate only. Publishing requires both checks and an eligible event. | [Address tests](../../../tests/location.test.mjs), `npm run check:build`, [release conditions](../../../maintenance/development-and-deployment.md#events-and-gates) and the actual run for online claims |

## Turn stable requirements into checks

When a [recurring decision](../design-principles/SKILL.md#learn-from-repeated-choices) establishes an observable outcome, update the relevant row. Look for an existing check first. Put data contracts in types or the compiler, ranking and state transitions in unit tests, and focus and navigation in browser tests. Verify a passing case and a failing case using the [existing checks](../../../maintenance/development-and-deployment.md#check-a-change). Keep one-off preferences out of hard limits.

For planning, describe how to verify the outcome. For implementation, follow [AGENTS.md](../../../AGENTS.md) and report the observed results. Separate automated checks, manual review and live deployment evidence. Name any untested conditions.
