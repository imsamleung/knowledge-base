# Development and Git

## Prepare a checkout

Use Git, Node 22.14 or later in the 22.x line, and npm. CI reads the Node major release from [.nvmrc](../.nvmrc). The minimum supported version is in [package.json](../package.json). The site uses TypeScript, React, Docusaurus and Node scripts. There is no Python, Docker, database or hosted search dependency.

```sh
git status --short --branch
git diff
git diff --cached
nvm use
npm ci --ignore-scripts --no-fund --no-audit
npm run hooks
npm run start -- --host 127.0.0.1 --port 4317 --no-open
```

Select a compatible Node 22 version directly if you do not use nvm. `npm ci` recreates the dependency directory. Inspect [.githooks](../.githooks) before opting in. `npm run hooks` sets `core.hooksPath` in this repository only, replacing any previous local hook path. CI runs the repository checks independently.

Development includes drafts and serves one language at a time. Add `--locale zh-Hant` or `--locale zh-Hans` after the npm argument separator. Stop the server before a production build. The catalog is prepared at startup, so restart after changing file paths, visibility, topic metadata, headings or search content.

## Check a change

| Situation | Run from the project root |
| --- | --- |
| Guides only | `npm run check`, test documented commands and open external links |
| Source or articles | `npm run verify` |
| Search and relationships | `npm run evaluate:search` and `npm run check:links -- --list` |
| Language coverage | `npm run check:i18n` or `npm run note -- check --strict` |
| Layout, reader behavior or deployments | `npm run test:e2e` after building, then [manual checks](../ACCEPTANCE.zh-Hant.md) |
| Empty site at the domain root | `SITE_BASE_URL=/ npm run test:empty` |
| First published note | `npm run test:first` |
| Full article and personal tools | `npm run test:reader` |
| Directory, batch loading and long sidebars | `npm run test:scale` |

`npm run check` inspects the Git index and non-merge commit subjects, checks formatting, runs Oxlint, checks guide paths, anchors and known npm commands, then validates content. `npm run verify` adds Node tests, a fresh production build with HTML inspection, and strict type checking. Run `npm run format` for code formatting and review the resulting diff.

For browser tests, install the matching Chromium once. The tests start their own static servers. Leave the project preview stopped on those ports.

```sh
npx playwright install chromium
npm run verify
npm run test:e2e
SITE_BASE_URL=/ npm run test:empty
npm run test:first
npm run test:reader
npm run test:scale
```

[Playwright](../playwright.config.ts) uses 1440×900 desktop and 390×844 touch contexts with additional narrow-screen checks. `test:e2e` reads the real build on port 4371. The other four scenarios use ports 4372–4375. To move a single suite, set `NOTES_TEST_PORT=4471` on its command. Use `npm run test:reader -- --grep "shared filters"` to focus a case.

[Isolated projects](../tests/isolated.mjs) copy the UI and build configuration into temporary workspaces, point them to the installed modules and generate fictional input. Empty, first and reader builds run all locales. Scale builds English with 20 topics and 364 notes. The runner removes the temporary workspace on exit. Failure traces and screenshots may remain in `test-results/`. Treat them as local debugging data.

## Preview and troubleshoot

```sh
npm run build
npm run serve -- --host 127.0.0.1 --port 4317 --no-open
```

Open `http://127.0.0.1:4317/knowledge-base/` or the [configured prefix](automation.md#site-address). Check a deep link and the language chooser in this all-locale preview. After a successful `npm run verify` you already have a build.

| Symptom | First check |
| --- | --- |
| Missing generated imports | Run `npm run prepare:content` before `npm run typecheck` |
| An article is missing | Inspect draft and unlisted flags, then run `npm run note -- check` and restart |
| A translation points to a missing page | Compare the exact English path and extension, source and translated anchors and reviewed status |
| Correct locally but broken under Pages | Use identical `SITE_URL` and `SITE_BASE_URL` values for build, serve and browser tests |
| Playwright reports an occupied port | Use a different `NOTES_TEST_PORT`. Keep unrelated processes running |
| Lockfile and installed packages diverge | Review dependency changes and run a fresh install using a compatible Node 22 release |

For a clean rebuild, stop running servers and inspect the list first. Only proceed with the second command when the listed paths contain disposable build output.

```sh
npm run clean -- --dry-run
npm run clean
npm run prepare:content
npm run typecheck
```

[Cleanup](../scripts/clean.mjs) is limited to `.docusaurus`, `.generated`, `build`, `playwright-report` and `test-results`. It refuses tracked paths and top-level symlinks. Keep drafts, databases, personal backups and unique files outside those directories.

## Git workflow

Use a focused branch from a verified main and review any existing edits before switching. The project follows [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) with the local rules below.

1. Choose a type from `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style` and `test`. Add a short lowercase kebab-case scope when useful. Describe the effect in an imperative phrase. A breaking change uses `!` and an explanation in the body.
2. Keep the subject within 72 characters, without a trailing full stop or spaces. Separate an optional body with a blank line. The checker exempts the automated `build(deps)` and `ci(actions)` prefixes from the length limit. Use the same convention in PR titles.
3. Stage only reviewed paths. Inspect the staged patch, including generated lockfile changes if dependencies changed. The pre-commit guard checks whitespace, ignored files and selected private-value patterns. Review for private data manually as well.
4. Commit related changes together. The local commit-msg hook checks a proposed message. CI also validates all reachable non-merge commits. A new project has no commits until its first intentional snapshot.

The following example assumes you have already changed the English guide on a focused branch.

```sh
git add -- README.md
git diff --cached
git diff --cached --check
npm run check:git
git commit -m "docs(readme): explain the local preview"
npm run check:commits
git status --short --branch
```

For a new reusable file, add its exact path to [the starter manifest](../scripts/starter.txt) in the same commit and exercise [the generator](DESIGN.md#建立另一個空站) from that commit. Keep content, translated bodies, machine settings and experiments out of the manifest. Update package versions and `package-lock.json` together. Rerun verification after dependency changes.

Before any remote operation, inspect `git remote -v` and confirm the intended repository. A fresh history is independent of a previous repository at the same path. Prefer a new empty remote when establishing a new project. Keep any existing shared history intact. [Automation](automation.md) describes branch checks and deployment.
