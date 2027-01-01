# Development, verification and deployment

Start with the [local preview](../README.md#preview-all-three-languages) if this is your first visit. The commands below assume a POSIX shell in the project root.

| Purpose | Sections |
| --- | --- |
| How-to · Develop | [Prepare a checkout](#prepare-a-checkout) · [Preview and troubleshoot](#preview-and-troubleshoot) · [Clean generated files](#clean-generated-files) |
| How-to · Deliver | [Git workflow](#git-workflow) · [Set up publication](#set-up-and-maintain-publication) · [Test a custom address](#test-a-custom-address) · [Recover from a failure](#recover-from-a-failure) |
| Reference | [Test selection](#check-a-change) · [Staged checks](#staged-checks) · [GitHub Actions and Pages](#github-actions-and-pages) · [Site address](#site-address) |
| Review checklist | [Empty site](#empty-site) · [Accessibility](#navigation-and-accessibility) · [Populated library](#populated-library) · [Report results](#report-results) |

## Local development

### Prepare a checkout

Use Git, Node 22.14 or later in the 22.x line, and npm. CI reads the Node major release from [.nvmrc](../.nvmrc). The minimum supported version is in [package.json](../package.json). The site uses TypeScript, React, Docusaurus and Node scripts. It builds and runs locally without Python, Docker, a database or a hosted search service.

Inspect your working tree before installing packages. Skip `nvm use` if a compatible Node version is already selected. `npm ci` recreates the dependency directory.

```sh
git status --short --branch
git diff
git diff --cached
nvm use
npm ci --ignore-scripts --no-fund --no-audit
```

Review [.githooks](../.githooks) before enabling the local checks with `npm run hooks`. This replaces `core.hooksPath` in this checkout only. CI runs separately.

Start the development server in the language you want to edit. Run one command at a time.

```sh
npm run start -- --host 127.0.0.1 --port 4317 --no-open
npm run start -- --locale zh-Hant --host 127.0.0.1 --port 4317 --no-open
npm run start -- --locale zh-Hans --host 127.0.0.1 --port 4317 --no-open
```

Development includes drafts. Stop the server with Ctrl+C before changing locale or building for production. The catalog is prepared at startup, so restart after changing file paths, visibility, topic metadata, headings or search content.

### Preview and troubleshoot

If `npm run verify` already succeeded for the current files, skip the build command.

```sh
npm run build
npm run serve -- --host 127.0.0.1 --port 4317 --no-open
```

Open the [local URL for each locale](#manual-acceptance) under the [configured prefix](#site-address). Check a deep link and switch languages.

| Symptom | First check |
| --- | --- |
| Missing generated imports | Run `npm run prepare:content` before `npm run typecheck` |
| An article is missing | Inspect draft and unlisted flags, then run `npm run note -- check` and restart |
| A translation points to a missing page | Compare the exact English path and extension, source and translated anchors and reviewed status |
| Correct locally but broken under Pages | Use identical `SITE_URL` and `SITE_BASE_URL` values for build, serve and browser tests |
| Playwright reports an occupied port | Use a different `NOTES_TEST_PORT`. Keep unrelated processes running |
| Lockfile and installed packages diverge | Review dependency changes and run a fresh install using a compatible Node 22 release |

#### Clean generated files

For a clean rebuild, stop the project servers you started and preview the files to remove.

```sh
npm run clean -- --dry-run
```

If the list contains only disposable build output, run the cleanup and regenerate the data needed by TypeScript.

```sh
npm run clean
npm run prepare:content
npm run typecheck
```

[Cleanup](../scripts/clean.mjs) is limited to `.docusaurus`, `.generated`, `build`, `playwright-report` and `test-results`. It refuses tracked paths and top-level symlinks. Keep drafts, databases, personal backups and unique files outside those directories.

## Release tasks

### Git workflow

Use a focused branch from a verified `main` and review any existing edits before switching. The project follows [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) with the local rules below.

1. Choose a type from `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style` and `test`. Add a short lowercase kebab-case scope when useful. Describe the effect in an imperative phrase. A breaking change uses `!` and an explanation in the body.
2. Keep the subject within 72 characters, without a trailing full stop or spaces. Separate an optional body with a blank line. The checker exempts the automated `build(deps)` and `ci(actions)` prefixes from the length limit. Use the same convention in PR titles.
3. Stage only reviewed paths. Inspect the staged patch, including generated lockfile changes if dependencies changed. Review personal data manually as well as running the [staged checks](#staged-checks).
4. Commit related changes together. The local commit-msg hook checks a proposed message. CI also validates all reachable non-merge commits.

The following example assumes you have already changed the English guide on a focused branch.

```sh
git add -- README.md
git diff --cached
git diff --cached --check
npm run check:staged
git commit -m "docs(readme): explain the local preview"
npm run check:commits
git status --short --branch
```

Update package versions and `package-lock.json` together and rerun verification after dependency changes.

For a Docusaurus upgrade, run `npx docusaurus swizzle @docusaurus/theme-classic --list --typescript`. Compare the installed theme with the [override test](../tests/theme.test.mjs). Prefer plugin options and supported wrappers. Check the article layout, code copying and wrapping, back-to-top focus, sidebar filtering and language menu before accepting a change to that test. The code toolbar uses the theme’s internal context to copy the same code that Prism displays.

Before a remote operation, check `git remote -v` and confirm the destination. A local commit does not publish the site.

For a requested reader fix, follow [Ship a reader fix](../.agents/skills/ship-site-fix/SKILL.md) from a failing example through [release verification](#verify-a-release). Keep independent changes in separate PRs so each published version can be checked on its own.

### Set up and maintain publication

See the [event and deployment conditions](#events-and-gates) before enabling publication. A push to `main` can publish the site.

1. Confirm the remote, repository visibility, public files and default branch. Choose **Pages → Build and deployment → Source → GitHub Actions**. Restrict `github-pages` to `main` and add environment approvals if needed.
2. Allow the pinned actions. Start with a manual run with `publish` off. Protect `main` against force pushes. Require **Site and commit checks** and **Isolated reader checks** for PRs once they have run. Leave deployment out of PR requirements. Use the PR title for squash merges.
3. After a release, check the reported Pages URL, language switches, search and a missing route. Record the deployed commit and run URL.

#### Update dependency checks

[Dependabot settings](../.github/dependabot.yml) schedule npm and GitHub Actions updates on Mondays, Hong Kong time. Review grouped updates, lockfile changes and upstream releases. Keep action commit IDs and release comments in sync. For actionlint, verify the Linux AMD64 archive against its [release checksum](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) and change both version and digest. Run `actionlint .github/workflows/site.yml` and `node --test tests/automation.test.mjs`. See the [Dependabot reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) for configuration options.

### Test a custom address

Use the [site variables](#site-address) in a subshell to keep later builds on the default settings. This example overwrites the local build. Run `npm run build` again before serving at the default address.

```sh
(
  set -e
  export SITE_URL=https://notes.example.org
  export SITE_BASE_URL=/reference/
  npm run verify
  npm run test:e2e
)
```

### Recover from a failure

- **PR validation.** Reproduce the first failing [local check](#check-a-change). If the title alone failed, edit the PR title.
- **Deployment.** Check the ref, event, `publish` input, both validation jobs, Pages source and environment approvals. Artifacts expire after one day. A new verified run on current `main` can replace an expired artifact.
- **Published regression.** Prepare a focused revert PR on a clean branch with `git revert --no-commit <commit>`. Review and verify before committing. The next verified `main` release publishes the correction.

## Verification reference

### Check a change

| Situation | Run from the project root |
| --- | --- |
| Guides or skills only | `npm run check`, run the changed examples in isolation and open external links |
| Staged files before a commit | `npm run check:staged` · [What the hook checks](#staged-checks) |
| Source or articles | `npm run verify` |
| Full reader verification, including all four isolated libraries | `npm run verify:reader`, then [manual acceptance](#manual-acceptance) |
| Search and relationships | `npm run evaluate:search` and `npm run check:links -- --list` · [Search cases](design-and-architecture.md#troubleshoot-search) |
| Language coverage | `npm run check:i18n` reports gaps. Use `npm run note -- check --strict` to fail on gaps. |
| Layout, reader behavior or deployments | `npm run test:e2e` after building, then [manual checks](#manual-acceptance) |
| Empty site at the domain root | `SITE_BASE_URL=/ npm run test:empty` |
| First published note | `npm run test:first` |
| Full article and personal tools | `npm run test:reader` |
| Directory, batch loading and long sidebars | `npm run test:scale` |

`npm run check` validates the Git index, non-merge commit messages, formatting, Oxlint rules and content. Its `npm run check:docs` step checks [maintenance guide filenames](../CONTRIBUTING.md#maintain-repository-documentation), local paths, heading targets and npm script names in guides and skills. Review external URLs and command arguments separately.

`npm run verify` adds catalog preparation, strict TypeScript checks and Node tests before the production build. The final HTML inspection checks routes, language, canonical URLs, local links, anchors, assets and search membership. Use `npm run format` to reformat code and review its diff.

Before the first browser run, install Chromium with `npx playwright install chromium`. Each suite starts its own static server. Keep its port free.

[Playwright](../playwright.config.ts) uses 1440×900 desktop and 390×844 touch contexts with additional narrow-screen checks. `test:e2e` reads the real build on port 4371. The other four scenarios use ports 4372–4375. To move a single suite, set `NOTES_TEST_PORT=4471` on its command. Use `npm run test:reader -- --grep "shared filters"` to focus a case.

`npm run verify:reader` runs `npm run verify`, the real build's browser suite and each isolated scenario in table order. It stops on the first failure. The default browser is Chromium. With the corresponding browsers installed, run `NOTES_BROWSER=chrome npm run test:e2e` or `NOTES_BROWSER=webkit npm run test:reader` to repeat a suite in a separate profile. The WebKit copy test captures writes inside its test page. Use Chromium to verify clipboard permissions.

[Isolated projects](../tests/isolated.mjs) copy the UI and build configuration into temporary workspaces, point them to the installed modules and generate fictional input. Empty, first and reader builds run all locales. Scale builds English with 20 topics and 364 notes. The runner removes the temporary workspace on exit. Failure traces and screenshots may remain in `test-results/`. Treat them as local debugging data.

### Staged checks

After `npm run hooks`, [pre-commit](../.githooks/pre-commit) runs the same [check](../scripts/check-staged.mjs) as `npm run check:staged`. It reads the Git index in a temporary directory using the installed dependencies. It leaves unstaged edits and generated files in the working tree alone.

- Every staged change gets whitespace, ignored-path and selected private-value checks. The hook checks maintenance guide filenames, local links, anchors and script names against the files being committed.
- Changes limited to root Markdown guides, maintenance guides, the PR template or project skills stop there. For each skill, the [guide checker](../scripts/check-guides.mjs) checks that its name matches its folder, the description has 1–1024 characters and the body has content. Review when the skill should apply and how it handles a real request separately.
- Other changes, including articles, run Prettier, Oxlint, content compilation, TypeScript and Node tests in that order. Correct the first failure, stage the intended fix and retry. Review dependency changes and refresh installed packages when the lockfile changes.

For example, a corrected link in the editor still fails if the staged link is broken. Inspect `git diff --cached` and `git diff` separately. Full production builds and browser tests remain part of [verification](#check-a-change). A fresh clone needs its own hook setup. CI runs independently.

## GitHub Actions and Pages

For setup or recovery, see [release tasks](#release-tasks).

### Events and gates

The [workflow](../.github/workflows/site.yml) starts with no token permissions. Both validation jobs have read-only content access, disable saved checkout credentials and use the [locked install](../.github/actions/install/action.yml).

| Event | Checks | Publish |
| --- | --- | --- |
| PR to `main`, including title edits | Both jobs and the proposed squash title | Never |
| Merge queue | Both jobs | Never |
| Push to `main` | Both jobs | After both pass |
| Manual run | Both jobs | Only from `main` with `publish` enabled |
| Other branch push without a PR | No push trigger | Never |

The **Site and commit checks** job uses full history, verifies the actionlint archive digest, passes the PR title through an environment variable, runs `npm run verify` and `npm run test:e2e` and checks for unintended changes. A publishing run uploads that exact `build` directory. The **Isolated reader checks** job runs all four fixture suites and checks that the checkout remains clean.

Only the **Publish to GitHub Pages** job gets `pages: write` and `id-token: write`. It uses the `github-pages` environment and the verified artifact without a checkout. Deployments run one at a time. A newer PR run can cancel an older one. See [GitHub Actions guidance](https://docs.github.com/en/actions/reference/security/secure-use) and the [Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

### Verify a release

The [release check](../scripts/check-release.mjs) reads GitHub through an authenticated `gh` CLI. It is separate from offline site verification. Confirm the repository in [site.json](../site.json) or `GITHUB_REPOSITORY` matches the intended remote. Use full 40-character commit IDs.

| When | Command and expected evidence |
| --- | --- |
| Before merging a same-repository PR | `npm run check:release -- pr "$pr" "$head"` checks the reviewed head, the tested base against current `main`, the squash title, review state and merge readiness. Both validation jobs must pass and deployment must be skipped. |
| After a merge | `npm run check:release -- pages "$merged"` checks the resulting commit on `main`. Both validation jobs and deployment must pass in the matching push run. |

Each command prints the matching run URL when available and exits unsuccessfully on missing, incomplete or conflicting evidence. Neither command changes GitHub. Open the deployed site and check the affected routes, language switching, search and a missing page before starting another release.

### Site address

[The resolver](../scripts/location.mjs) uses `GITHUB_REPOSITORY` in Actions and the `repository` field in [site.json](../site.json) as the local default. An owner site named `owner.github.io` uses `/`. Other repositories default to `/<project>/`. The canonical origin defaults to `https://<owner>.github.io`. Running a local preview does not change the canonical URLs.

| Repository variable | Meaning | Example |
| --- | --- | --- |
| `SITE_URL` | HTTP(S) origin with no path or trailing slash | `https://notes.example.org` |
| `SITE_BASE_URL` | Site path with both slashes, before language prefixes | `/` or `/reference/` |

Leave the variables unset for ordinary project Pages. For a custom host, configure the domain through the host and set the two matching variables under the repository's Actions variables. These are public site settings. Keep secrets out of them.

## Manual acceptance

Run the relevant [automated checks](#check-a-change), then start a [production preview](#preview-and-troubleshoot). Use a separate browser profile and fictional backups to protect personal lists. Adjust the prefix below if you changed the [site address](#site-address).

| Edition | Local URL | HTML language |
| --- | --- | --- |
| English | `http://127.0.0.1:4317/knowledge-base/` | `en` |
| Hong Kong Traditional Chinese | `http://127.0.0.1:4317/knowledge-base/zh-Hant/` | `zh-Hant-HK` |
| Simplified Chinese | `http://127.0.0.1:4317/knowledge-base/zh-Hans/` | `zh-Hans` |

Start at 1440×900 on desktop and 390×844 and 320×650 on mobile. Include 150% text size, a short landscape viewport, keyboard-only navigation and reduced motion. Switch between light and dark in each affected locale. Record the device, browser, route, actions and observed result.

For a regression, repeat the task in both builds with the same public notes, fictional lists, locale, theme and viewport. Start from the control a reader can see. Check the direct URL separately. Record any extra steps, obscured headings or lost focus. Compare how many complete links fit before scrolling, allowing for longer titles and larger text. Label simulated phone sizes separately from physical devices.

### Empty site

- [ ] Run `npm run note -- check --strict`. Expect zero listed notes and article routes. The production build has five HTML pages per locale and empty search indexes.
- [ ] Confirm the brand, two-part heading, search field, topic section and empty message. Check for stray article cards, blog posts, tags, bookmarks or visits.
- [ ] Open **All topics** and return home. With empty personal lists, **Bookmarks** explains how to save a note, allows restore and disables backup. **History** offers no bulk clear action.
- [ ] Press `/` on the home page to focus search. Open the dialog with Ctrl+K or ⌘K. Check all three shortcuts, move with arrow keys, select with Enter and dismiss with Escape. Typing a query should show the localized empty state.
- [ ] Switch languages on the same route. Append `missing-page/` to each home URL and expect HTTP 404. Check the heading and topics link. Choose search and confirm focus returns to the home input in that locale.
- [ ] Reload home with JavaScript disabled. Check the heading, empty message and link to **All topics**.

### Navigation and accessibility

- [ ] Check the desktop brand, links and actions for overlap. At 150% text size, check the full name and search icon at 997px and 1081px. On mobile, navigate the drawer with Tab and Shift+Tab, press Escape and confirm focus returns to its trigger. Language and theme controls remain usable at 320px.
- [ ] Follow the focus indicator past sticky bars and notices. Check that button names identify their action and target. With a screen reader, verify one main heading, the search field name, result announcements and dialog names.
- [ ] On a wide article, distinguish the topic navigation from the page outline by name. Read a heading alone, then focus its copy button and confirm it identifies the section. On a phone, open home search suggestions and follow a topic card with one tap.
- [ ] During Chinese input method composition, Enter should select a candidate without navigating. Type `/` inside an input. Close menus and dialogs with the keyboard and confirm the next focus position.
- [ ] Enlarge text and check long titles and wide tables. The page should fit the viewport. Tables, code and zoomed diagrams may scroll within their own regions.
- [ ] Inspect body text, hints, borders and focus in both themes. With reduced motion enabled, **Back to top** should jump immediately.

### Populated library

Use the [isolated scenarios](#check-a-change) when the real site is empty. For hands-on review, add fictional notes only in a disposable checkout.

| Scenario | Expected result |
| --- | --- |
| First English note | Each locale has one topic. Both Chinese editions keep localized controls and mark the English source. No redundant filters or empty sections appear. |
| Draft and unlisted notes | Drafts have no production route. Unlisted notes open by direct URL. Neither appears in public lists or search. |
| Quick reference | From home, open the filtered list directly when only one topic qualifies. With several topics, choose one first. Check that both page titles clear the navigation bar. |
| Large directory | Home shows up to six topics, or four on narrow screens. Reach the last topic. Jump to a category without narrowing the list. Select a category to narrow it, open a note and go back to the previous filters, batch, position and focus. |
| Shared directory link | Reload a URL with `q`, `category` and `#references` without a hydration error. Reset preserves the quick reference scope. |
| Search results | Find a saved note by a tag and a section by a code sample. Check the highlighted term, saved indicator and selected option. Move the selection with an arrow key and confirm Enter opens that destination. |
| Failed search | Interrupt the index request. The query remains intact. Restore connectivity, retry and follow the result to the correct language and section. |
| Direct section link | The heading clears the sticky bar. Copying the note removes the query and fragment. Copying a section includes its fragment. Switching languages preserves the corresponding section. |
| Article tools | Copy only the selected table value. Expand code and copy it without toolbar labels. Zoom a diagram, toggle read and write paths, pan with arrow keys, reset and return with Escape. Read the first worked result without JavaScript. |
| Bookmarks and history | A note uses one ID across locales. Pressed cards stay in place during filtering. Private filters stay out of URLs. Personal data stays out of builds. History has at most 50 IDs. Undo is available for five seconds and pauses on focus. |
| History dates and unavailable notes | Filter by the local word for yesterday and by the same calendar date in `YYYY-MM-DD` form. For unavailable notes, check that only their count is visible and a backup retains their IDs. |
| Backup and failure recovery | Exports omit visit times. Repeated imports add no duplicates. Reject unsupported versions and files over 12 MiB. Warn on unreadable local data and preserve the original value. |

### Report results

Review the working tree and index for personal data, test notes, generated files and screenshots. List automated results, manual observations and unverified environments separately. Report a GitHub Actions or deployment result only when you have the corresponding run.
