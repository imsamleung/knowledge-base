# Working on the notes site

This is a trilingual Docusaurus project. Support both empty and populated libraries. Read [the product principles](maintenance/DESIGN.md#產品設計原則) before changing the interface or a note.

<!-- source-only:start -->
## Work with the owner

Use [design principles](.agents/skills/design-principles/SKILL.md) to resolve trade-offs, [project goals](.agents/skills/project-goals/SKILL.md) to define acceptance, and [empirical research](.agents/skills/empirical-research/SKILL.md) to test uncertain claims.

Apply settled decisions and routine fixes directly. For a new reader-facing trade-off, offer a recommendation, its cost and an example. Wait for the owner's choice on that point while continuing independent work. When the owner repeatedly makes the same trade-off for the same reason, distill its scope and exceptions into the relevant skills. Automate reproducible checks and report any rule changes at delivery.

<!-- source-only:end -->
## Start safely

- Inspect `git status --short --branch`, `git diff` and `git diff --cached`. Preserve unrelated changes, Git refs, ignored drafts, local databases and personal exports. Before moving anything, trace references through each locale, navigation, tests, scripts, the [starter list](scripts/starter.txt) and [Pages workflow](.github/workflows/site.yml).
- Use Git, npm and Node 22 from [.nvmrc](.nvmrc). Install from the lockfile with `npm ci --ignore-scripts --no-fund --no-audit`. Site development and verification require neither Python nor Docker. Avoid network requests in the build and tests after installing dependencies and browsers.
- The [README](README.md) indexes the guides. Keep maintenance files outside `docs`, translated article trees, `src/pages` and `static`. Use fictional fixture data. Keep secrets, private notes, employer material and personal files out of Git and the published site.

## Write and translate

- Follow [the writing workflow](CONTRIBUTING.md#create-a-note) and [content model](maintenance/content-model.md). Preview with `npm run note -- --preview concept`. Keep test notes in isolated fixtures. Use stable lowercase topic and note paths. Registration is automatic.
- Support direct lookup and a first read. Show the input, explanation, result and trade-offs in the article. Keep labs optional. Avoid forced sequences, rewards, progress tracking and reader scores.
- English is the source locale. Mirror article paths in Hong Kong Traditional Chinese and Simplified Chinese. Translate prose and alt text idiomatically. Preserve behavior fields, stable anchors, commands and inputs. Reuse named snippets. See [translation](maintenance/content-model.md#translate-and-check) before recording a review.
- Run `npm run note -- check` and `npm run check:i18n`. English may ship first. Only record a source revision after checking the translation against that exact source.

## Change the reader

- Follow the [module map](maintenance/DESIGN.md#模組分工). Keep reader components independent of subject matter. Use strict TypeScript, React function components, Prettier and [.editorconfig](.editorconfig). Update the starter list for reusable files. Exclude future notes, assets tied to them, local experiments and review ledgers.
- Respect server rendering. Use effects or event handlers for browser APIs, Docusaurus links and base URLs for internal navigation, and localized labels for visible text and accessible names. Test both color modes, keyboard focus, narrow screens and direct links.
- Preserve the [storage key and version 2 format](maintenance/DESIGN.md#資料保存與復原) shared across editions. Retain unknown IDs and leave unreadable records intact. See [search behavior](maintenance/DESIGN.md#搜尋與排序) for the separation between personal filters, public filters and article search.
- To clear generated files, inspect `npm run clean -- --dry-run` before `npm run clean`. Do not use broad directory cleanup. Standalone type checks need `npm run prepare:content` after a clean.

## Verify and deliver

- For code or article changes run `npm run verify`. For reader, navigation, integration or deployment changes also run `npm run test:e2e` after building, then the relevant [isolated scenarios](maintenance/development.md#check-a-change). Include `npm run test:scale` for large lists. Use [manual acceptance](maintenance/development.md#手動驗收) for visual and accessibility review.
- For repository guides or skills, run `npm run check` and verify documented commands and external links. Review changes in the intended languages.
- Use [focused Conventional Commits](maintenance/development.md#git-workflow). Stage explicit paths, read `git diff --cached` and run `git diff --cached --check` and `npm run check:git`. [Staged checks](maintenance/development.md#staged-checks) run with the local hooks or `npm run check:staged`. Include the lockfile with dependency changes.
- Only push, tag or publish with explicit authorization. Report the checks run, any gaps, outstanding files and the final Git state.
