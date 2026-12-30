# Content model and translation

The compiler builds three catalogs from the English source and two translation trees. One note ID connects the source file, sidebar, search result, bookmark and translations. All snippets below illustrate the format. They add no material to the published site.

| Purpose | Sections |
| --- | --- |
| Reference | [Identity and visibility](#identity-and-visibility) · [Front matter](#front-matter) · [Tables and code](#tables-and-code) · [Interactive examples](#interactive-examples) · [Glossary](#glossary) |
| How-to | [Create a note](../CONTRIBUTING.md#create-a-note) · [Organize a topic](#organize-a-topic) · [Prepare a translation](#translate-and-check) · [Review the translation](#review-the-translation) · [Translate navigation](#translate-navigation) |

## Article reference

### Identity and visibility

An ID such as `backend/cache-key` maps to `docs/backend/cache-key.md` or `docs/backend/cache-key.mdx`, then to `/docs/backend/cache-key/` within the current locale. The first segment is the topic. Intermediate segments form a category path. The final segment names the note.

- Use at least two path segments. Each segment accepts lowercase ASCII letters, digits and single hyphens between words. Avoid `index`, `readme` and the parent folder name as the last segment. The topic names `tags`, `category`, `constructor` and `prototype` are reserved.
- Use one extension per ID. Keep the same extension in translated files. A custom `id` or `slug` is rejected. The number at the start of a name is part of the ID. Use metadata to change order.
- Prefer retitling a file in place. If an ID must change, update all links, metadata, translations and review entries. Set `former_ids` to preserve local list identity. An alias only maps stored IDs. Provide a separate hosting redirect if a public URL must continue working.

| State | Production route | Public lists and search | Local development |
| --- | --- | --- | --- |
| No articles | Five basic pages per language | Empty | No Docs plugin needed |
| `draft: true` | Absent | Absent | Visible with `npm run start` |
| `unlisted: true` | Direct URL | Excluded from the catalog and index | Accessible by URL |
| Published | Available in all three languages | Included | Visible |

Draft and unlisted are mutually exclusive. An unlisted document has no access control. Never put confidential material in a source file, an attachment, a test or an export committed to this repository.

### Front matter

A minimal publishable source needs a non-empty title, a supported kind and a finished body. Docusaurus supplies H1. This example shows optional fields.

```yaml
---
title: "How cache keys work"
kind: concept
description: "Decide which request fields distinguish two cache entries."
keywords: ["lookup key", "cache identity"]
tags: [caching]
sidebar_position: 10
---
```

| Field | Contract |
| --- | --- |
| `kind` | One of `concept`, `how-to`, `reference`, `tutorial` or `lab`. How-to and reference are included in quick reference. |
| `description`, `summary` | Plain text. Catalog summaries prefer description, then summary, then up to 160 characters from the first paragraph. |
| `keywords`, `tags` | Lists of distinct strings. Keywords can be localized. Use stable lowercase hyphenated tag IDs across languages. |
| `related`, `prerequisites` | Distinct published note IDs without file extensions. No self-links or unavailable targets. References show background links after the answer. Other kinds show them before the body. Related links follow both. |
| `former_ids` | Distinct prior IDs that do not conflict with any current or other former ID. |
| `difficulty`, `last_verified` | Optional display text and a quoted calendar date in `YYYY-MM-DD` format. Only set the latter after checking the claim. |
| `sidebar_position` | Finite number, default 100. Ties use the stable ID. |
| `lab` | An experiment identifier. Include one `Experiment` in the note so the toolbar can reach `#experiment`. The article kind alone does not add a control. |
| `draft`, `unlisted` | YAML booleans. Remove `<!-- draft -->` before publication. |

The reader estimates time from the indexed text and omits it on reference pages. The full build checks anchors and article URLs. `npm run note -- check` also catches links to a missing or draft Markdown file and validates translated metadata.

### Tables and code

#### Copyable tables and diagrams

A copyable table uses a marker immediately before a two-column Markdown table. Both columns need headings. The first cell of each data row contains one inline code value. The second describes when to use it.

```md
<!-- copy-column -->
| Option | Purpose |
| --- | --- |
| `--help` | Print usage information. |
```

For an ordinary right-aligned numeric column, use `---:` in the separator row. Wide tables scroll inside a keyboard-focusable region. Place a text explanation next to each diagram and use a meaningful alt label on local SVG images to enable the viewer.

For an SVG with separate paths, group the shapes using `data-lane="read"` and `data-lane="write"`. Keep the groups separate and leave common labels outside them. When both exist on a local image, the viewer can dim either path. Download always returns the source image.

#### Shared code blocks

Use short code fences for essential commands. The toolbar identifies the language and copies the code without its label. Add `implementation`, `program` or `local` after the language to fold longer supporting examples. In Markdown a shared marker names the next fenced block. For example, the English source can contain this block.

````md
<!-- shared: help -->

```bash local
node --help
```
````

At the corresponding position in a translated Markdown file, place `<!-- include: help -->` on its own line. Names use lowercase letters, digits and hyphens and are unique per source. The [preprocessor](../scripts/markdown.mjs) expands the block before indexing and rendering. Avoid HTML comment markers inside JSX. Use the Markdown form for the marker examples above.

### Interactive examples

Use `.mdx` when JSX is essential. [The MDX components](../src/theme/MDXComponents/index.tsx) register both elements below. The first case of a walkthrough is included in static output. Use a non-empty list with distinct titles. A step has a label, value and optional detail.

```mdx
<Walkthrough cases={[
  {
    title: "One value",
    kind: "illustration",
    input: "3",
    steps: [["Double", "3 × 2", "Use a fixed multiplier."]],
    result: "6"
  }
]} />

<Experiment>
  <details>
    <summary>Change the input to 4</summary>
    The same rule gives 8.
  </details>
</Experiment>
```

Set `lab: double` in the front matter if the experiment should have a toolbar shortcut. Keep essential steps outside collapsed content. Use [evidence labels](../CONTRIBUTING.md#implementation-walkthroughs) consistently. When a custom component becomes necessary, keep it in a subject folder, import it from the corresponding article and test it in isolation.

### Glossary

Use these localized terms when reviewing labels and examples. Keep maintenance instructions in English.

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

## Authoring and translation tasks

### Organize a topic

Start with a topic and add a category when readers need to choose between groups. For example, `docs/backend/http/cache-control.md` can use `kind: reference` for lookup and `tags: [caching]` to connect to other topics. Prefer headings for details within the same answer. Add deeper folders only when the extra choice helps readers. Breadcrumbs show each level and link to categories with their own listed notes.

Add a listed note under `docs/<topic>/`. The directory name supplies the default label. To customize the topic card, add `_topic.json` in that directory. For example, `docs/backend/_topic.json` can define three labels and a display position.

```json
{
  "title": { "en": "Backend", "zh-Hant": "後端", "zh-Hans": "后端" },
  "summary": {
    "en": "Services, storage and APIs",
    "zh-Hant": "服務、儲存及 API",
    "zh-Hans": "服务、存储和 API"
  },
  "position": 10,
  "icon": "server"
}
```

Names and summaries can be shared strings or language maps. Missing labels fall back to English. Choose an existing [icon](../src/ui/Icon.tsx), such as `server`, `database`, `system`, `tools`, `cloud` or `book`. A missing or unrecognized icon uses the book.

For a nested folder like `docs/backend/storage/`, optional `_category_.json` controls its label and sort order.

```json
{ "label": "Storage", "key": "storage", "position": 20 }
```

Choose a unique key within that topic. Without one, nested paths join their segments with `--`. The sidebar and directory read the same [localized category key](#translate-navigation). The page for a category is a section of the topic directory. A link to `/topics/backend/#topic-backend/storage` jumps to that section. `/topics/backend/?category=storage#references` limits quick references to that category and descendants.

### Translate and check

English can ship first. Each Chinese edition uses the English source when its translation is missing. Use Hong Kong Traditional Chinese for `zh-Hant` (HTML `zh-Hant-HK`) and Simplified Chinese for `zh-Hans`. Keep the English path and file extension under `i18n/<locale>/docusaurus-plugin-content-docs/current/`.

For an existing published `docs/backend/cache-key.md`, run the command for each edition you intend to review.

```sh
npm run note -- translate zh-Hant backend/cache-key
npm run note -- translate zh-Hans backend/cache-key
```

Each command creates an ignored working copy under `i18n/<locale>/drafts/`. It refuses to overwrite a draft or existing translation. Revise a published file in place on a focused branch.

**Publication depends on the file location.** Once a valid translation of a published note is in `current/`, the [compiler](../scripts/library.mjs) uses it even if the review record is missing or stale. Keep unfinished translations in `drafts/`. The review ledger tracks changes to the English source.

#### Review the translation

1. Read the translation on its own. Localize examples, headings, descriptions, keywords, captions and alt text. Compare the meaning with English. Preserve technical values, code, flags, literal errors, units, filenames and inputs. Reuse [named snippets](#tables-and-code).
2. Keep `kind`, `tags`, `draft`, `unlisted`, `related`, `prerequisites`, `former_ids`, `lab` and `sidebar_position` identical, including array order and the presence of each flag. Retain the verification date unless the evidence changed.
3. Keep the English relative links, including links to English-only notes. Mirror adjacent illustrations. Translate heading text and retain the same explicit ID, for example `## Lookup {/* #lookup */}` and `## 查閱 {/* #lookup */}` in MDX. Markdown accepts `{#lookup}` and `<!-- #lookup -->` at the end of a heading. Existing MDX headings with `{#lookup}` remain compatible. The compiler checks targets and duplicate IDs. Wording, section order and additional headings may vary.
4. For a new translation, confirm that the destination is unused, move the reviewed file into the matching tree and verify the build. The following shell commands use the Traditional Chinese example.

   ```sh
   mkdir -p i18n/zh-Hant/docusaurus-plugin-content-docs/current/backend
   mv -n i18n/zh-Hant/drafts/backend/cache-key.md i18n/zh-Hant/docusaurus-plugin-content-docs/current/backend/cache-key.md
   npm run note -- check
   npm run check:links -- --list
   npm run verify
   ```

5. Open the translated section in the [production preview](development-and-deployment.md#preview-and-troubleshoot). Switch languages and check the English fallback for a missing translation. Record the review only after comparing that edition with the current English file.

   ```sh
   npm run i18n:record -- zh-Hant backend/cache-key
   npm run check:i18n
   ```

6. Review `zh-Hans` independently. Stage each translation with its `i18n/<locale>/source-hashes.json` entry.

#### Review status

The SHA-256 digest of the English file after CRLF normalization detects source changes. The digest does not detect changes to the translated text. Check accuracy and fluency whenever that text changes. Empty catalogs need no ledger.

| Coverage report | Next step |
| --- | --- |
| `missing` | No translation yet. Keep the English fallback. |
| `untracked` | Compare the existing translation with its source before recording. |
| `stale` | Reconcile the changed English text and record the new review. |
| `obsolete` | Trace a rename or removal before deleting the unmatched ledger entry. |

Orphan translations, inconsistent behavior fields and missing required section targets fail compilation. Coverage gaps are reported by default. Use `npm run note -- check --strict` or `npm run check:i18n -- --strict` when full coverage is required. The link report counts distinct body, related and prerequisite destinations. A useful direct reference may have no incoming links.

#### Translate navigation

Put topic titles and descriptions in [`_topic.json`](#organize-a-topic). Merge category labels into `i18n/<locale>/docusaurus-plugin-content-docs/current.json` beside the `current/` folder. Use `sidebar.<topic>.category.<key>`, for example the following entry.

```json
{
  "sidebar.backend.category.storage": {
    "message": "儲存"
  }
}
```

Follow [the UI copy map](design-and-architecture.md#change-the-site-copy) for the home page, shared labels and Docusaurus controls. Check both themes, accessible names, announcements and empty states.
