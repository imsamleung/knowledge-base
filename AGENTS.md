# Work on the notes site

The Docusaurus site supports empty and populated libraries in English, Hong Kong Traditional Chinese and Simplified Chinese. Read the [product principles](maintenance/design-and-architecture.md#product-principles) before changing notes or reader behavior.

## Work with the owner

| Decision | Use |
| --- | --- |
| Which reader outcome takes priority? | [Design principles](.agents/skills/design-principles/SKILL.md) |
| What evidence would show the change is ready? | [Project goals](.agents/skills/project-goals/SKILL.md) |
| Which uncertain claim needs a comparison? | [Empirical research](.agents/skills/empirical-research/SKILL.md) |
| How should an authorized fix reach Pages? | [Ship a reader fix](.agents/skills/ship-site-fix/SKILL.md) |

Apply settled decisions and routine fixes directly. For a new reader-facing trade-off, offer a recommendation, its cost and an example. Wait for the owner's choice on that point while continuing independent work. When the same rationale recurs across decisions, update the relevant skills, automate reproducible checks and report the rule, evidence and exceptions at delivery.

## Before editing

- Inspect `git status --short --branch`, `git diff` and `git diff --cached`. Preserve unrelated edits, Git history and tags, ignored drafts, local databases and exports. Trace moves or deletions across locales, navigation, scripts, tests and the [Pages workflow](.github/workflows/site.yml).
- Use Git, npm and [Node 22](.nvmrc). Follow [checkout setup](maintenance/development-and-deployment.md#prepare-a-checkout) for a fresh install. Keep builds and tests offline after installing dependencies and browsers. Site verification needs neither Python nor Docker.
- Use fictional data in isolated fixtures. Keep secrets, private notes, employer material and personal exports out of Git and published files.

## Choose the relevant guide

- **Repository documentation.** Write maintenance guides and project skills in English. Preserve the language of each localized README, glossary entry, example translation and reader-facing string. Follow the [documentation conventions](CONTRIBUTING.md#maintain-repository-documentation). Keep guides outside `docs`, translated article trees, `src/pages` and `static`.
- **Articles.** Follow [Create a note](CONTRIBUTING.md#create-a-note) and the [content model](maintenance/content-and-translation.md). Use stable lowercase paths. Make first reads and direct lookups work independently. Show the input, explanation, result and limits. Keep labs optional. Avoid forced sequences, rewards and progress tracking.
- **Translation.** English may ship first. Mirror source paths, preserve behavioral fields, explicit anchors, commands and inputs, and localize prose and alt text. Reuse named snippets. Run `npm run note -- check` and `npm run check:i18n`. [Record a review](maintenance/content-and-translation.md#review-the-translation) only after comparing the translation with that source revision.
- **Reader code.** Use the [module map](maintenance/design-and-architecture.md#module-map), strict TypeScript, React function components, Prettier and [.editorconfig](.editorconfig). Localize visible and accessible labels. Use Docusaurus links and base URLs. Defer browser APIs to effects or event handlers. Keep shared code topic-independent.
- **Reader data.** Preserve the [shared version 2 storage format](maintenance/design-and-architecture.md#storage-and-recovery), unknown IDs, unreadable values and [private queries](maintenance/design-and-architecture.md#search-and-ranking).

## Verify and deliver

| Change | Checks |
| --- | --- |
| Guides or skills | Run `npm run check` and verify documented commands and external links |
| Code or content | `npm run verify` |
| Reader, navigation, integration or deployment | After building, add `npm run test:e2e`, affected [isolated scenarios](maintenance/development-and-deployment.md#check-a-change) and [manual acceptance](maintenance/development-and-deployment.md#manual-acceptance). Include `npm run test:scale` for large lists. |

Preview `npm run clean -- --dry-run` before [cleanup](maintenance/development-and-deployment.md#clean-generated-files). After cleanup, run `npm run prepare:content` before standalone type checking.

Use [focused Conventional Commits](maintenance/development-and-deployment.md#git-workflow). Include the lockfile with dependency changes. Stage explicit paths, review `git diff --cached` and run `git diff --cached --check` and `npm run check:git`. The [pre-commit checks](maintenance/development-and-deployment.md#staged-checks) also run through `npm run check:staged`.

Push, tag or publish only with explicit authorization. Report checks, gaps, outstanding files and final Git state.
