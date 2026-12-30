# Development, verification and deployment

[Setup](#prepare-a-checkout) · [Tests](#check-a-change) · [Preview and troubleshooting](#preview-and-troubleshoot) · [Git workflow](#git-workflow) · [GitHub Pages](#github-actions-and-pages) · [手動驗收](#手動驗收)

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
| Staged files before a commit | `npm run check:staged` · [What the hook checks](#staged-checks) |
| Source or articles | `npm run verify` |
| Search and relationships | `npm run evaluate:search` and `npm run check:links -- --list` · [Search cases](DESIGN.md#排查搜尋) |
| Language coverage | `npm run check:i18n` or `npm run note -- check --strict` |
| Layout, reader behavior or deployments | `npm run test:e2e` after building, then [manual checks](#手動驗收) |
| Empty site at the domain root | `SITE_BASE_URL=/ npm run test:empty` |
| First published note | `npm run test:first` |
| Full article and personal tools | `npm run test:reader` |
| Directory, batch loading and long sidebars | `npm run test:scale` |

`npm run check` checks the Git index and non-merge commits, local guide links, heading targets and npm commands, formatting, Oxlint and the content model. It also checks the guides a new site would receive after removing source-only instructions.

`npm run verify` runs those checks, prepares the catalog, then runs strict TypeScript and Node tests before starting the production build. The final HTML inspection checks routes, language, canonical URLs, local links, anchors, assets and search membership. Use `npm run format` to reformat code and review its diff.

Before the first browser run, install Chromium with `npx playwright install chromium`. Each suite starts its own static server. Keep its port free.

[Playwright](../playwright.config.ts) uses 1440×900 desktop and 390×844 touch contexts with additional narrow-screen checks. `test:e2e` reads the real build on port 4371. The other four scenarios use ports 4372–4375. To move a single suite, set `NOTES_TEST_PORT=4471` on its command. Use `npm run test:reader -- --grep "shared filters"` to focus a case.

[Isolated projects](../tests/isolated.mjs) copy the UI and build configuration into temporary workspaces, point them to the installed modules and generate fictional input. Empty, first and reader builds run all locales. Scale builds English with 20 topics and 364 notes. The runner removes the temporary workspace on exit. Failure traces and screenshots may remain in `test-results/`. Treat them as local debugging data.

## Preview and troubleshoot

```sh
npm run build
npm run serve -- --host 127.0.0.1 --port 4317 --no-open
```

Skip the build step after a successful `npm run verify`. Open the [local URL for each locale](#手動驗收) under the [configured prefix](#site-address). Check a deep link and switch languages.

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

When adding or moving shared files, update [the starter manifest](../scripts/starter.txt) in the same commit. Keep notes, translated bodies, machine settings and experiments out of it. Update package versions and `package-lock.json` together and rerun verification after dependency changes.

Before a remote operation, check `git remote -v` and confirm the destination. A local commit does not publish the site.

### Staged checks

After `npm run hooks`, [pre-commit](../.githooks/pre-commit) runs the same [check](../scripts/check-staged.mjs) as `npm run check:staged`. It reads the Git index in a temporary directory using the installed dependencies. It leaves unstaged edits and generated files in the working tree alone.

- Every staged change gets whitespace, ignored-path and selected private-value checks. The hook checks local links, anchors, script names and the [starter manifest](../scripts/starter.txt) against the files being committed.
- Changes limited to root Markdown guides, maintenance guides, the PR template or project skills stop there. The [guide checker](../scripts/check-guides.mjs) validates skill names, descriptions and instructions when present.
- Other changes, including articles, run Prettier, Oxlint, content compilation, TypeScript and Node tests in that order. Correct the first failure, stage the intended fix and retry. Review dependency changes and refresh installed packages when the lockfile changes.

For example, a corrected link in the editor still fails if the staged link is broken. Inspect `git diff --cached` and `git diff` separately. Full production builds and browser tests remain part of [verification](#check-a-change). A fresh clone needs its own hook setup. CI runs independently.

## GitHub Actions and Pages

### Events and gates

The [workflow](../.github/workflows/site.yml) starts with no token permissions. Both validation jobs have read-only content access, disable saved checkout credentials and use the [locked install](../.github/actions/install/action.yml).

| Event | Checks | Publish |
| --- | --- | --- |
| PR to `main`, including title edits | Both jobs and the proposed squash title | Never |
| Merge queue | Both jobs | Never |
| Push to `main` | Both jobs | After both pass |
| Manual run | Both jobs | Only from `main` with `publish` enabled |
| Other branch push without a PR | No push trigger | Never |

**Site and commit checks** uses full history, verifies the actionlint archive digest, passes the PR title through an environment variable, runs `npm run verify` and `npm run test:e2e` and checks for unintended changes. A publishing run uploads that exact `build` directory. **Isolated reader checks** runs all four fixture suites and checks that the checkout remains clean.

Only **Publish to GitHub Pages** gets `pages: write` and `id-token: write`. It uses the `github-pages` environment and the verified artifact without a checkout. Deployments run one at a time. A newer PR run can cancel an older one. See [GitHub Actions guidance](https://docs.github.com/en/actions/reference/security/secure-use) and the [Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

### Site address

[The resolver](../scripts/location.mjs) uses `GITHUB_REPOSITORY` in Actions and the `repository` field in [site.json](../site.json) as the local default. An owner site named `owner.github.io` uses `/`. Other repositories default to `/<project>/`. A newly generated `local/<project>` uses `http://127.0.0.1:4317` as its local canonical origin until a host is chosen.

| Repository variable | Meaning | Example |
| --- | --- | --- |
| `SITE_URL` | HTTP(S) origin with no path or trailing slash | `https://notes.example.org` |
| `SITE_BASE_URL` | Site path with both slashes, before language prefixes | `/` or `/reference/` |

Leave the variables unset for ordinary project Pages. For a custom host, configure the domain through the host and set the two matching variables under the repository's Actions variables. These are public site settings. Keep secrets out of them. Rehearse a custom path in a subshell to keep later builds on default settings.

```sh
(
  export SITE_URL=https://notes.example.org
  export SITE_BASE_URL=/reference/
  npm run verify
  npm run test:e2e
)
```

This overwrites the local build. Run `npm run build` again before serving with the default address.

### Set up and maintain publication

1. Confirm the remote, repository visibility, public files and default branch. Choose **Pages → Build and deployment → Source → GitHub Actions**. Restrict `github-pages` to `main` and add environment approvals if needed.
2. Allow the pinned actions. Start with a manual run with `publish` off. Protect `main` against force pushes. Require **Site and commit checks** and **Isolated reader checks** for PRs once they have run. Leave deployment out of PR requirements. Use the PR title for squash merges.
3. Treat a push to `main` as a release. Check the reported Pages URL, language switches, search and a missing route. Record the deployed commit and run URL.

[Dependabot settings](../.github/dependabot.yml) schedule npm and GitHub Actions updates on Mondays, Hong Kong time. Review grouped updates, lockfile changes and upstream releases. Keep action commit IDs and release comments in sync. For actionlint, verify the Linux AMD64 archive against its [release checksum](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) and change both version and digest. Run `actionlint .github/workflows/site.yml` and `node --test tests/automation.test.mjs`. See the [Dependabot reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) for configuration options.

For PR failures, reproduce the first failing [local check](#check-a-change) or edit the PR title if that alone failed. For deployment failures, check the ref, event, `publish` input, validation jobs, Pages source and environment approvals. Artifacts expire after one day. A new verified run on current `main` can replace one. To undo a release, prepare a focused revert PR on a clean branch with `git revert --no-commit <commit>`. Review and verify before committing. The next verified `main` release publishes the correction.

## 手動驗收

先按[測試對照表](#check-a-change)執行相關檢查，再啟動[三語預覽](#preview-and-troubleshoot)。使用獨立的瀏覽器設定檔及虛構備份，避免改動日常使用的收藏及紀錄。若已更改[部署路徑](#site-address)，請替換下表的網址前綴。

| 語言 | 本機網址 | HTML 語言 |
| --- | --- | --- |
| English | `http://127.0.0.1:4317/knowledge-base/` | `en` |
| 繁體中文 | `http://127.0.0.1:4317/knowledge-base/zh-Hant/` | `zh-Hant-HK` |
| 简体中文 | `http://127.0.0.1:4317/knowledge-base/zh-Hans/` | `zh-Hans` |

桌面以 1440×900 開始，手機測 390×844 和 320×650。額外測一次 150% 字體、短橫向視窗、僅鍵盤及減少動態效果。每個語言至少切換一次深淺色。記錄裝置、瀏覽器、路徑、操作及實際結果。

### 空白網站

- [ ] 執行 `npm run note -- check --strict`。空站應為零篇公開筆記、零條文章路徑。建置檢查列出三種語言，每種五個 HTML 頁面，搜尋索引均為空陣列。
- [ ] 首頁有站名、兩段式標題、搜尋、按主題瀏覽及空白提示。沒有示範卡、文章、博客、預設標籤、假收藏或虛構紀錄。
- [ ] 點「所有主題」後可返回首頁。收藏頁交代如何收藏並可還原備份，沒有資料時停用備份。紀錄頁沒有清除按鈕。
- [ ] 在首頁按 `/`，鍵盤焦點進入搜尋。按 Ctrl+K 或 ⌘K，對話框提供三個常用入口。用方向鍵和 Enter 導覽，按 Esc 關閉。輸入文字後看到當前語言的空白提示。
- [ ] 切換語言後仍在相同頁面。從每種語言的首頁網址加上 `missing-page/`，應收到 404。確認頁名、返回所有主題及搜尋按鈕。點搜尋後應返回相應語言的首頁並聚焦輸入框。
- [ ] 關閉 JavaScript 後重新開啟首頁，仍可閱讀標題、空白提示並連到所有主題。

### 導覽和無障礙

- [ ] 1440px 時站名、主要連結及右側操作沒有重疊。手機打開抽屜，可用 Tab、Shift+Tab 巡覽，Esc 關閉後回到觸發按鈕。320px 時仍可切換語言和明暗。
- [ ] Tab 焦點一直可見，沒有被置頂欄或通知遮蓋。按鈕名稱能交代操作及對象。用讀屏軟件確認每頁一個主要標題、搜尋框名稱、結果狀態和對話框名稱。
- [ ] 在中文輸入法選字時按 Enter 只會選字。輸入欄內的 `/` 可正常輸入。鍵盤可關閉選單及對話框，焦點有合理去向。
- [ ] 長標題、放大字體及闊表格不會令整頁橫向捲動。表格、程式碼及放大圖表在各自範圍可捲動。
- [ ] 深淺模式下可辨識內文、次要資訊、邊界及焦點。啟用減少動態效果後，回到頁首不會平滑捲動。

### 有文章時的測試

空站可用[隔離測試](#check-a-change)驗證以下情境。需要人手覆核時，在獨立的測試副本加入虛構筆記，保留正式內容目錄原狀。

| 情境 | 核對結果 |
| --- | --- |
| 首篇英文筆記 | 三語目錄各有一個主題。中文頁保留本地化控制項及英文原文提示。沒有多餘的篩選或空目錄。 |
| 草稿及未列出的筆記 | 正式建置排除草稿。未列出的筆記可透過直接連結開啟，不會出現在公開目錄或搜尋結果。 |
| 大型目錄 | 首頁最多六個主題，窄版四個。完整目錄可找到最後一個主題。分類跳轉保留全部文章，篩選才收窄清單。上一頁還原批次、位置及焦點。 |
| 分享目錄 | 帶 `q`、`category` 和 `#references` 的網址可直接開啟及重載，沒有 React 初始化錯誤。重設篩選保留快速查閱範圍。 |
| 搜尋失敗 | 模擬索引下載失敗，確認輸入仍在。恢復連線後重試，選擇結果能到正確的語言和章節。 |
| 直接進入章節 | 標題在置頂欄下方。複製整篇時移除查詢和片段，複製章節保留正確片段。切換語言後仍讀到對應段落。 |
| 文章工具 | 只複製表格指定值。程式碼展開後可讀，複製不帶工具列文字。放大圖表、切換讀寫路徑、用方向鍵移動、重設並以 Esc 返回。首個實作結果在停用 JavaScript 後可讀。 |
| 收藏與紀錄 | 同一文章跨語言只佔一個 ID。按住卡片期間不會因搜尋結果更新而移位。私人篩選不寫入網址，收藏、紀錄及備份不會進入建置輸出。紀錄最多 50 篇。移除後可在五秒內復原，聚焦復原按鈕會暫停倒數。 |
| 備份與故障 | 匯出檔不包含時間。相同檔案連續匯入不會複製項目。錯誤版本或大於 12 MiB 的檔案會被拒絕。無法讀取的本機值保留原狀，並顯示警告。 |

### 交付紀錄

確認工作目錄和暫存區沒有混入個人資料、測試文章、建置檔或截圖。交付時分開列出自動測試、實際人手檢查及未驗證的環境。GitHub 工作流程的結果以相應的 Actions 執行紀錄為準。
