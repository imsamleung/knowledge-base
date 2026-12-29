# Architecture

The runtime is a static Docusaurus site. Node prepares the catalog and renders HTML. React adds search, filters, dialogs and browser-local lists after the page opens. No application server or external search service is required in production.

## From an empty directory to a reader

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
| Search request or ranking | [Find](../src/search/Find.tsx), [search](../src/core/search.ts) | `npm run evaluate:search` and [browser cases](search.md#check-a-change) |
| Article toolbar, sections or related reading | [Layout](../src/theme/DocItem/Layout/index.tsx), [article tools](../src/article/Tools.tsx) | Direct fragments, copy, language switch and keyboard preview |
| Code, tables, diagrams or optional interactions | [MDX components](../src/theme/MDXComponents), [inline code](../src/theme/CodeInline), [annotations](../scripts/markdown.mjs) | `npm run test:reader` |
| Long navigation or drawer | [Sidebar](../src/theme/DocSidebarItems/index.tsx), [mobile navigation](../src/theme/Navbar/MobileSidebar/index.tsx) | `npm run test:scale` |
| Bookmarks and history | [Store](../src/core/personal.ts), [session](../src/reading/Session.tsx), [backup](../src/reading/Backup.tsx) | Corruption, duplicate imports, two tabs and undo |
| Independent projects | [Creator](../scripts/new-site.mjs), [explicit file list](../scripts/starter.txt) | Generate from a commit and verify in a new folder |

## Navigation and rendering boundaries

Use `@docusaurus/Link` for app routes and `useBaseUrl` for site-relative assets. Keep locale-independent paths in the catalog. Never hard-code a GitHub owner, language or project prefix in a shared link. A translated note can link to a source with no translation through its English relative Markdown path.

Static markup must be usable before React loads. Read URL filters into the displayed list after hydration and defer storage, clipboard and viewport access to browser effects or user actions. A direct section link takes precedence over a saved reading position. Preserve keyboard focus on dismissal and on return from an article.

Keep routes and components independent of subject matter. New article assets belong beside the note. Subject-specific React code can live in `src/labs/<topic>/` once needed. Keep it out of the reusable site manifest.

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
