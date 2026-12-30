# Architecture

The runtime is a static Docusaurus site. Node prepares the catalog and renders HTML. React adds search, filters, dialogs and browser-local lists after the page opens. No application server or external search service is required in production.

[Build and delivery](#build-and-delivery) · [Module map](#where-to-make-a-change) · [Navigation](#navigation-and-rendering-boundaries) · [Search and filtering](#search-and-filtering) · [Storage and recovery](#storage-and-recovery)

## Build and delivery

1. [site.json](../site.json) supplies the three locales, identity, home copy and browser storage prefix. [location.mjs](../scripts/location.mjs) resolves the origin and deployment prefix for Docusaurus, HTML inspection and Playwright.
2. [library.mjs](../scripts/library.mjs) walks the English tree, validates paths, parses YAML and reads the translation mirrors. It compiles metadata, typed relationships, summaries and section text. [markdown.mjs](../scripts/markdown.mjs) also supplies shared code expansion and table annotations to the build.
3. [prepare.mjs](../scripts/prepare.mjs) writes a catalog and route list to `.generated/library.json`. Search bodies go into `.generated/public/search/<locale>.json`. Both outputs are local build inputs. Recreate them through the scripts.
4. [docusaurus.config.ts](../docusaurus.config.ts) always includes the static pages, classic theme, sitemap and `notes-index` plugin. It passes only the current language's catalog to React. Topic pages use generated routes with a topic ID. The Docs plugin loads only when at least one article route is eligible. [sidebars.ts](../sidebars.ts) builds each topic's tree from the canonical ordering.
5. [useLibrary.ts](../src/useLibrary.ts) exposes the current catalog and localized UI. Article identity stays stable across language changes. Search loads section bodies when needed. [Root](../src/theme/Root.tsx) hosts the session across client-side navigation.
6. Docusaurus renders static HTML with trailing slashes. [check-build.mjs](../scripts/check-build.mjs) inspects every generated HTML file and verifies the deployment prefix, canonical URLs, local resources and anchors, one main heading, expected routes and search membership. It rejects symbolic links in output. Browser tests exercise hydration and interaction.

A clean build with no articles contains five HTML pages per language. With one listed article, the generated catalog, index, topic and sidebar change together. An unlisted route alone can enable Docs without creating a public topic. Missing translations use the source text in a localized shell.

## Where to make a change

| Concern | Start here | Verify |
| --- | --- | --- |
| Brand, language or homepage copy | [site.json](../site.json), [labels](../src/useLibrary.ts), [navbar](../docusaurus.config.ts) | All three paths, both palettes, 320px |
| Default path, hosting or asset URLs | [Location](../scripts/location.mjs), [Pages](automation.md) | Root and project prefixes |
| Palette and sizes | [Palette](../src/styles/palette.css), [styles entry](../src/styles/site.css) | [Visual rules](DESIGN.md#畫面規格) |
| Catalog, title, group or ordering | [Compiler](../scripts/library.mjs), [model](../src/core/model.ts), [sidebars](../sidebars.ts) | `npm run note -- check`, `npm run test:first` |
| Topic cards and directory | [Pages](../src/pages), [directory](../src/directory), [list controls](../src/ui/Shared.tsx) | URL filters, return focus and long titles |
| Search request or ranking | [Find](../src/search/Find.tsx), [search](../src/core/search.ts) | [Ranking and browser tests](#check-search) |
| Article toolbar, sections or related reading | [Layout](../src/theme/DocItem/Layout/index.tsx), [article tools](../src/article/Tools.tsx) | Direct fragments, copy, language switch and keyboard preview |
| Code, tables, diagrams or optional interactions | [MDX components](../src/theme/MDXComponents), [inline code](../src/theme/CodeInline), [annotations](../scripts/markdown.mjs) | `npm run test:reader` |
| Long navigation or drawer | [Sidebar](../src/theme/DocSidebarItems/index.tsx), [mobile navigation](../src/theme/Navbar/MobileSidebar/index.tsx) | `npm run test:scale` |
| Bookmarks and history | [Store](../src/core/personal.ts), [session](../src/reading/Session.tsx), [backup](../src/reading/Backup.tsx) | Corruption, duplicate imports, two tabs and undo |
| Independent projects | [Creator](../scripts/new-site.mjs), [explicit file list](../scripts/starter.txt) | Generate from a commit and verify in a new folder |

## Navigation and rendering boundaries

Use `@docusaurus/Link` for app routes and `useBaseUrl` for site-relative assets. Keep locale-independent paths in the catalog. Never hard-code a GitHub owner, language or project prefix in a shared link. A translated note can link to a source with no translation through its English relative Markdown path.

Static markup must be usable before React loads. Read URL filters into the displayed list after hydration and defer storage, clipboard and viewport access to browser effects or user actions. A direct section link takes precedence over a saved reading position. Preserve keyboard focus on dismissal and on return from an article.

Keep routes and components independent of subject matter. New article assets belong beside the note. Subject-specific React code can live in `src/labs/<topic>/` once needed. Keep it out of the reusable site manifest.

## Search and filtering

The global dialog searches article sections. Each list filters the fields it displays or uses for navigation. A section match can therefore be absent from the topic overview.

| Entry point | Data searched | State |
| --- | --- | --- |
| Home and the global dialog | Title, aliases, tags, summary, ID, topic path, headings and section bodies | Query stays in the current control |
| Topic overview | Topic name, summary and category labels | Shareable `q` and optional `#references` |
| One topic | Group name and the note's title, summary, URL, aliases and tags | Shareable `q`, `category` and `#references` |
| Sidebar | Sibling link labels | Local to the open branch |
| Bookmarks | Note metadata, topic name and selected tags | In-memory query, order, topic, tags and batch |
| History | Note metadata, localized dates and times | In-memory query |

### Index and ranking

1. [The compiler](../scripts/library.mjs) splits each listed note into its introduction and heading sections. A row holds a note ID and `{id, title, body}` sections. The production index excludes drafts and unlisted notes. A missing translation contributes English text to that edition.
2. [Find](../src/search/Find.tsx) uses the catalog for shortcuts and recent activity. The first non-empty query in a populated library fetches `search/<locale>.json` under the active base URL. Queries stay in the browser. [Index validation](../src/core/search.ts) requires one row per known ID and checks every section. The browser drops failed or incomplete responses from the cache and keeps the query for Retry.
3. The search engine normalizes Unicode with NFKC, lowercases text, collapses whitespace and recognizes common English and Chinese question forms. Quotes keep a phrase together. All distinct terms must match in one note within the selected topic scope. Terms of one to four ASCII letters or digits require a leading boundary, so `git` matches `.gitignore` and skips `digit`.
4. Exact titles lead to the article top. Other matches favor titles, keywords and tags over summary and path metadata. The section covering the most terms wins, with heading matches breaking ties. Results show an excerpt. Equal scores sort by note ID. The list stops at ten.
5. With no hits, a single unknown English word of 5–32 letters may match a one-edit correction, including an adjacent swap. Quotes disable correction.

See [keyboard controls and return behavior](DESIGN.md#搜尋篩選與返回) for shortcuts, focus and input method handling.

### Check search

Use the [test commands](development.md#check-a-change) for search, the built site, the reader and large lists. Add a [unit case](../tests/search.test.mjs) for each ranking change with an expected ID and fragment, a competing note and a query that should return nothing. Cover Chinese word boundaries and commands with punctuation.

The [reader fixture](../tests/fixture.mjs) supplies `FIX-42` in a temporary project. [Browser tests](../tests/browser/reader.spec.ts) check that it leads to `#lookup` in all three languages and that a partial index can be retried. The [large library test](../tests/browser/scale.spec.ts) checks a scoped hit near the end of a list. Keep test data out of published directories.

### Diagnose a missing result

- Run `npm run note -- check` and confirm the article is listed and uses the expected ID. A new path needs a fresh preparation step. Restart the development server after catalog changes.
- Inspect `.generated/library.json` for eligibility and `.generated/public/search/<locale>.json` for section text. A missing translation can explain an English result in a Chinese edition.
- If the network request fails, compare the asset URL with the active project and language prefixes. Use Retry after fixing the asset or deploying a consistent build.
- For an unexpected fragment, check the heading's explicit ID in every edition, then run `npm run check:build` against a matching build. For a valid alias with an unexpected rank, add a regression case before changing scores.

## Storage and recovery

| Scope | Data | Lifetime |
| --- | --- | --- |
| Generated static files | Listed metadata and per-language search sections | Replaced on build |
| Module memory | Successful search requests and up to 30 return positions with filters and focus targets | Current page session |
| Session storage | `sam-notes-locale-position` with article, locale, time, section and relative offset | Used on a language switch within 60 seconds |
| Local storage | `sam-notes-v1` with `version: 2`, `bookmarks`, `history` and optional `visitedAt` | Shared by the three editions on the same origin |
| Exported JSON | Version and ID arrays only | Managed by the reader |

The store reads the current value before applying an edit. It refreshes on storage changes and page restoration. If reading, parsing or persisting fails, edits stay in memory and the reader sees a warning. A changed baseline blocks overwriting a different tab's data after a failed write. Keep a temporary export before reloading. Inspect the original data separately.

The catalog resolves `former_ids` and hides unavailable entries without dropping their saved IDs. Imports merge after existing entries. The history bound is 50 distinct IDs. Imported visits without timestamps appear in the earlier group. Each independent site needs a distinct storage prefix, even if a different path shares the same origin.
