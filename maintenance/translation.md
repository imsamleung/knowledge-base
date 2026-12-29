# Translation and review

English is the source. Traditional Chinese uses Hong Kong terminology and `zh-Hant-HK` as the HTML language. Simplified Chinese uses `zh-Hans`. The URL directories are `zh-Hant` and `zh-Hans`. Either edition can display an English source before a translation is ready.

## Prepare a draft

For a published source with ID `backend/cache-key`, run the commands for the edition you will actually review.

```sh
npm run note -- translate zh-Hant backend/cache-key
npm run note -- translate zh-Hans backend/cache-key
```

Each command writes an ignored copy under `i18n/<locale>/drafts/`. It refuses to overwrite an existing draft or a translation already in the publication tree. To revise a published translation, edit the existing file on a dedicated branch.

| Stage | Example for Traditional Chinese |
| --- | --- |
| English source | `docs/backend/cache-key.md` |
| Local working file | `i18n/zh-Hant/drafts/backend/cache-key.md` |
| Reviewed article | `i18n/zh-Hant/docusaurus-plugin-content-docs/current/backend/cache-key.md` |
| Review ledger | `i18n/zh-Hant/source-hashes.json` |

When ready, create the destination folder and move that one reviewed file into `current`. For example, use these commands only if the paths above match the file you just translated.

```sh
mkdir -p i18n/zh-Hant/docusaurus-plugin-content-docs/current/backend
mv -n i18n/zh-Hant/drafts/backend/cache-key.md i18n/zh-Hant/docusaurus-plugin-content-docs/current/backend/cache-key.md
npm run note -- check
```

Keep the path and extension identical to the English source. Resolve article links relative to their English source path, including an English-only target. Put adjacent illustrations at the same relative path in the mirror, with localized labels and alt text. Preserve shared HTML heading IDs like `{#lookup}` so a section can be reopened in another language.

## Review the translation

1. Read the target as a standalone reference. Use the vocabulary of that audience and translate the explanation, examples, captions, headings, description and search terms naturally.
2. Compare the meaning with English. Preserve command-line flags, filenames, code, units, sample inputs and error literals. Reuse [named snippets](content-model.md#tables-and-code) where possible.
3. Keep `kind`, `tags`, `draft`, `unlisted`, `related`, `prerequisites`, `former_ids`, `lab` and `sidebar_position` consistent with the source, including array order. Match whether a flag is present. Use the same technical verification date unless the evidence has changed.
4. Build all locales, open the translated section directly, switch languages and check an English fallback. Only after comparing the translation against the current English text, record that language.

```sh
npm run verify
npm run i18n:record -- zh-Hant backend/cache-key
npm run check:i18n
npm run note -- check
```

For Simplified Chinese, repeat the review independently with `zh-Hans`. Stage the article and its matching review ledger together. The ledger contains the English file's SHA-256 digest after normalizing CRLF line endings. A matching digest means the source has not changed since that review. It does not establish the quality of the translation.

| Report | Meaning | Response |
| --- | --- | --- |
| `missing` | No translated file | Leave the English fallback until a translation is ready |
| `untracked` | Translation exists without a reviewed source revision | Compare both texts before recording |
| `stale` | English changed since review | Reconcile the changes and record again |
| `obsolete` | A ledger entry points to a file no longer present | Trace renames or removals before editing the ledger |

An orphan translation or a mismatch in behavior fields fails compilation. Incomplete coverage is reported by default. `npm run check:i18n -- --strict` makes coverage gaps fail the command. Empty catalogs need no ledger.

## Translate navigation

- Set topic labels and descriptions in the English topic's `_topic.json` using language keys. Use [the topic example](content-model.md#organize-a-topic) for the exact structure.
- Put category translations in `i18n/<locale>/docusaurus-plugin-content-docs/current.json`, beside the `current/` directory. The stable key is `sidebar.<topic>.category.<key>`. Merge into existing JSON.

```json
{
  "sidebar.backend.category.storage": {
    "message": "儲存"
  }
}
```

- The title and per-language home copy live in [site.json](../site.json). Edit shared labels in [useLibrary.ts](../src/useLibrary.ts), then check local `t(en, hk, cn)` strings. Include menu labels, dialog buttons, empty states, announcements and accessible names.
- Localize Docusaurus controls and navbar entries under [zh-Hant](../i18n/zh-Hant) and [zh-Hans](../i18n/zh-Hans). Verify both themes. Keep the site mark decorative next to the accessible site title.

## Glossary

| English | Hong Kong Traditional Chinese | Simplified Chinese |
| --- | --- | --- |
| Notes | 筆記 | 笔记 |
| All topics | 所有主題 | 所有主题 |
| Bookmarks | 我的收藏 | 我的收藏 |
| History | 瀏覽紀錄 | 浏览记录 |
| Search / filter | 搜尋 / 篩選 | 搜索 / 筛选 |
| Quick reference | 快速查閱 | 快速查阅 |
| Source code | 原始碼 | 源代码 |
| File / folder | 檔案 / 資料夾 | 文件 / 文件夹 |
| Restore / undo | 還原 / 復原 | 还原 / 撤销 |
| On this page | 本頁目錄 | 本页目录 |
