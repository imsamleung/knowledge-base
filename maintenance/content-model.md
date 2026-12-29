# Content model

The site compiles the English source tree and two mirrors into three catalogs. The same ID connects a file, sidebar, result, bookmark and translation. Start with [the draft command](../CONTRIBUTING.md#create-a-note). All examples on this page are documentation snippets. They do not add content to the site.

## Identity and visibility

An ID such as `backend/cache-key` maps to `docs/backend/cache-key.md` or `docs/backend/cache-key.mdx`, then to `/docs/backend/cache-key/` within the current locale. The first segment is the topic. Intermediate segments form a category path. The final segment names the note.

- Use two or more lowercase ASCII segments. Separate words with a single hyphen. Avoid `index`, `readme` and the parent folder name as the last segment. The topic names `tags`, `category`, `constructor` and `prototype` are reserved.
- Use one extension per ID. Keep the same extension in translated files. A custom `id` or `slug` is rejected. The number at the start of a name is part of the ID. Use metadata to change order.
- Prefer retitling a file in place. If an ID must change, update all links, metadata, translations and review entries. Set `former_ids` to preserve local list identity. An alias only maps stored IDs. Provide a separate hosting redirect if a public URL must continue working.

| State | Production route | Public lists and search | Local development |
| --- | --- | --- | --- |
| No articles | Five basic pages per language | Empty | No Docs plugin needed |
| `draft: true` | Absent | Absent | Visible with `npm run start` |
| `unlisted: true` | Direct URL | Excluded from the catalog and index | Accessible by URL |
| Published | Available in all three languages | Included | Visible |

Draft and unlisted are mutually exclusive. An unlisted document has no access control. Never put confidential material in a source file, an attachment, a test or an export committed to this repository.

## Front matter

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
| `related`, `prerequisites` | Distinct published note IDs without file extensions. No self-links or unavailable targets. Background appears before the body. Related links are shown after it. |
| `former_ids` | Distinct prior IDs that do not conflict with any current or other former ID. |
| `difficulty`, `last_verified` | Optional display text and a quoted calendar date in `YYYY-MM-DD` format. Only set the latter after checking the claim. |
| `sidebar_position` | Finite number, default 100. Ties use the stable ID. |
| `lab` | An experiment identifier. Include one `Experiment` in the note so the toolbar can reach `#experiment`. The article kind alone does not add a control. |
| `draft`, `unlisted` | YAML booleans. Remove `<!-- draft -->` before publication. |

The reader estimates time from the indexed text and omits it on reference pages. The full build checks anchors and article URLs. `npm run note -- check` also catches links to a missing or draft Markdown file and validates translated metadata.

## Organize a topic

A new directory under `docs` becomes a topic when it has a listed note. The directory name supplies a readable default. To customize the topic card, put the following shape in `docs/backend/_topic.json`.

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

Choose a unique key within that topic. Without one, nested paths join their segments with `--`. The sidebar and directory read the same [localized category key](translation.md#translate-navigation). The page for a category is a section of the topic directory. A link to `/topics/backend/#topic-backend/storage` jumps to that section. `/topics/backend/?category=storage#references` limits quick references to that category and descendants.

## Tables and code

Place a copy marker immediately before a two-column Markdown table. Give each column a heading. The first cell of each data row contains only one inline code value. The second describes when to use it.

```md
<!-- copy-column -->
| Option | Purpose |
| --- | --- |
| `--help` | Print usage information. |
```

For an ordinary right-aligned numeric column, use `---:` in the separator row. Wide tables scroll inside a keyboard-focusable region. Place a text explanation next to each diagram and use a meaningful alt label on local SVG images to enable the viewer.

For an SVG with separate paths, group the shapes using `data-lane="read"` and `data-lane="write"`. Keep the groups separate and leave common labels outside them. When both exist on a local image, the viewer can dim either path. Download always returns the source image.

Use short code fences for essential commands. The toolbar identifies the language and copies the code without its label. Add `implementation`, `program` or `local` after the language to fold longer supporting examples. In Markdown a shared marker names the next fenced block. For example, the English source can contain this block.

````md
<!-- shared: help -->

```bash local
node --help
```
````

At the corresponding position in a translated Markdown file, place `<!-- include: help -->` on its own line. Names use lowercase letters, digits and hyphens and are unique per source. The [preprocessor](../scripts/markdown.mjs) expands the block before indexing and rendering. Avoid HTML comment markers inside JSX. Use the Markdown form for the marker examples above.

## Interactive examples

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

## Translate and check

Mirror the original path, supply local labels and retain the behavioral fields listed in [translation](translation.md). Run the following commands after editing.

```sh
npm run note -- check
npm run check:links -- --list
npm run check:i18n
npm run verify
```

The link report counts unique destinations in the body, related notes and prerequisites. A note with no incoming references can still be useful through a direct link. The report is a review aid. Use `npm run note -- check --strict` when complete translation coverage is required.
