# Site design and architecture

Use this guide to understand the design, find the code behind a reader feature or change the interface in all three languages.

| Purpose | Sections |
| --- | --- |
| Explanation | [Product principles](#product-principles) · [Architecture](#architecture) · [Search and ranking](#search-and-ranking) · [Storage and recovery](#storage-and-recovery) |
| Reference | [Module map](#module-map) · [Visual design](#visual-design) · [Reader interactions](#reader-interactions) |
| How-to | [Change the site copy](#change-the-site-copy) · [Copy prompt](#codex-prompt-for-copy-changes) · [Troubleshoot search](#troubleshoot-search) · [Manual acceptance](development-and-deployment.md#manual-acceptance) |

## Design rationale

### Product principles

A reader can start at any note or section. Before changing a page, identify what the reader needs to do, how they will return and how they can recover if the action fails.

| Reader's goal | What the page provides | How to review it |
| --- | --- | --- |
| Understand a concept | A question, a model, the mechanism, an example and its limits. Link to background material when useful. | Can someone explain the result after reading this page alone? |
| Look up a value or procedure | A linkable section with the answer, applicable versions, units and limitations. Make frequently reused values easy to copy. | Open the section directly. Can the reader see its heading and find the answer before installing anything? |

- **Match the size of the library.** Keep navigation, search, language controls and a localized empty state at zero notes. Let the first published note create its topic. As the collection grows, distinguish similar results with summaries, separate jumps from filters and restore position and focus on return.
- **Let readers choose their route.** Organize notes by topic. Keep experiments optional and on the same page. Avoid required sequences, rewards or scores. Preserve the article and first worked result in static HTML.
- **Support multiple input methods.** Use links for navigation and buttons for actions. Make hover information available to keyboard and touch users. Preserve visible focus, usable targets and reduced motion in both themes.
- **Preserve meaning across languages.** Keep controls in the selected language and identify English fallbacks. Use stable section targets and retain technical values, arguments and units.
- **Protect personal data.** Public directory filters can be shared. Keep personal queries, visit times and collections in the browser. Support export, merge and undo. Preserve unreadable data and use isolated fixtures for research.

### Architecture

```text
site.json + docs/ + i18n/
  └─ scripts/library.mjs → scripts/prepare.mjs
       ├─ .generated/library.json → routes, sidebar and locale catalog
       └─ .generated/public/search/<locale>.json → loaded on first query

Catalog + src/pages/ + src/theme/ + src/styles/
  └─ Docusaurus → build/ → scripts/check-build.mjs
       ├─ static HTML in three languages
       └─ React adds search, filters, reading tools and personal lists
```

A note has one identity across languages. Deriving it from the English path lets the author add a topic without registering routes. Retitling the note keeps bookmarks intact. Moving it requires a [plan for IDs and old URLs](content-and-translation.md#identity-and-visibility).

The [compiler](../scripts/library.mjs) derives each stable ID from the path under `docs/`. Topic and category metadata are optional. The [site configuration](../docusaurus.config.ts) exposes only the current locale's catalog to React. It loads the Docs plugin when there are article routes. A library with only unlisted notes still supports direct links and has an empty public catalog and search index.

### Search and ranking

Global search answers “Where is this value mentioned?” and indexes individual sections. A list answers “Which of these entries match?” using a smaller set of fields. A query can therefore find a section even when it finds no topic card.

The browser downloads the section index only when someone searches a populated library. This keeps the initial page smaller, at the cost of a request on first use. The query stays in the browser. If the request fails, the reader can retry without retyping.

| Entry point | Fields | State |
| --- | --- | --- |
| Home and global dialog | Title, keywords, tags, summary, ID, topic path, section headings and text | Current control |
| All topics | Topic title, summary and category names | Shareable `q` and `#references` |
| One topic | Group label, note title, summary, URL, keywords and tags | Also accepts `category` |
| Sidebar | Sibling link labels | Current branch |
| Bookmarks and history | Note metadata, plus topic names for bookmarks or local dates and times for history | In memory only |

1. Each locale's index holds an introduction and sections with `id`, `title` and `body` for each listed note. The index omits MDX imports and exports while retaining code examples in the article. Search previews separate table cells with `·` and rows or list items with `•` so adjacent values remain readable. Missing translations use English. Validate every section and require one row per public ID. Discard failed or incomplete responses so Retry can fetch a fresh copy.
2. Normalize the query with NFKC, lowercase it, collapse spaces and handle common English and Chinese question forms. Quoted phrases stay together. Every distinct term must match the same note in scope. Terms of one to four ASCII letters or digits require a leading boundary. For example, `git` matches `.gitignore` and skips `digit`.
3. An exact title opens the note at the top. Other matches favor titles, then keywords and tags, then summaries and paths. Select the section covering the most terms. Prefer heading matches on a tie. Break equal note scores by ID.
4. If nothing matches a single unknown word of 5–32 English letters, try a one-edit spelling correction, including adjacent transpositions. Quotes disable correction.

### Storage and recovery

A shared key keeps a single collection when the reader switches languages. Browsers scope local storage to an origin, so two projects on different paths need different prefixes. The key suffix and the data format have separate versions. Renaming a key would hide existing lists.

| Browser storage | Key | Contents |
| --- | --- | --- |
| `sessionStorage` | `sam-notes-locale-position` | Article, locale, time, section and relative position for a [language switch](#read-and-cite) |
| `localStorage` | `sam-notes-v1` | `version: 2`, `bookmarks`, `history` and optional `visitedAt` shared across all three locales on this origin |

Read the latest value before editing. Refresh on changes from other tabs and on page restoration. Resolve previous IDs through `former_ids`. Keep unknown IDs in storage and backups. Show only available notes in the lists. If entries are unavailable, display their count and a path to backup without revealing IDs. Reserve the empty message for a genuinely empty list.

If reading, parsing or writing fails, warn the reader and keep pending edits in memory. Preserve unreadable values and avoid overwriting changes from another tab after a failed write. [Export the current lists](#bookmarks-history-and-backups) before reloading and inspect the original value separately.

## Interface and code reference

### Module map

| Change | Start here |
| --- | --- |
| Identity, styles or hosting | [Site copy](#change-the-site-copy), [styles](../src/styles/site.css), [URL resolution](../scripts/location.mjs), [Pages settings](development-and-deployment.md#site-address) |
| Articles, groups and ordering | [Content model](content-and-translation.md), [catalog types](../src/core/model.ts), [sidebars](../sidebars.ts), [locale data](../src/useLibrary.ts) |
| Topic cards, lists and navigation | [Pages](../src/pages), [directory](../src/directory), [shared controls](../src/ui/Shared.tsx), [sidebar](../src/theme/DocSidebarItems/index.tsx), [drawer focus](../src/ui/useDrawerFocus.ts) |
| Search and returning to lists | [Search UI](../src/search/Find.tsx), [ranking](../src/core/search.ts), [list state](../src/directory/useList.tsx) |
| Articles and interactive content | [Layout](../src/theme/DocItem/Layout/index.tsx), [tools](../src/article/Tools.tsx), [MDX components](../src/theme/MDXComponents), [copyable values](../src/theme/MDXComponents/Code.tsx), [Markdown processing](../scripts/markdown.mjs) |
| Personal lists and recovery | [Root](../src/theme/Root.tsx), [session](../src/reading/Session.tsx), [storage model](../src/core/personal.ts), [backups](../src/reading/Backup.tsx) |
| Build and validation | [Content preparation](../scripts/prepare.mjs), [Docusaurus configuration](../docusaurus.config.ts), [localized 404 fallback](../scripts/build-404.mjs), [HTML checks](../scripts/check-build.mjs) |

Keep shared components independent of subject matter. Store illustrations beside their notes and topic-specific components in `src/labs/<topic>/`. Use `@docusaurus/Link` for internal routes and `useBaseUrl` for assets so links work under project and language prefixes.

Render readable HTML first. Apply filters from the URL after hydration so the server and client initially display the same list. Access storage, the clipboard and viewport dimensions in effects or event handlers.

### Visual design

The following values describe the current implementation. When you change a component, compare the rendered page with its linked styles and update the affected values here.

#### Home and navigation

This sketch shows the empty state. The recent note belongs below the search field when one is available.

```text
[Mark  Site name]  Topics  Bookmarks  History       Search  Language  Theme

                            Engineering notes
                  [ Search notes, commands, APIs…       / ]

Browse by topic                                             All topics →
┌───────────────────────────────────────────────────────────────────────┐
│                               Book icon                               │
│                              No notes yet                             │
│           Published notes will appear here, grouped by topic.         │
└───────────────────────────────────────────────────────────────────────┘
```

- The brand links home. The 3.875rem desktop bar marks the current section. Search, language and theme controls sit on the right. Use a compact search icon on home, on mobile and below 46rem of available bar width. Keep the full site name, wrapping it on phones and hiding the decorative mark if needed. The search button keeps its accessible name and keyboard shortcut.
- Center the two-part H1 on a subtle 19px dot grid. Cap the search field at 42rem wide and give it at least 3.65rem of height. The empty panel has rounded corners, a dashed border, a book icon, a status and a short explanation. Keep **All topics** available.
- The first listed note replaces the empty panel with a topic card. Show up to six topics, or four in a narrow container. Show the latest available visit and up to three entries each for bookmarks and quick reference. Pick one quick reference per topic, then prefer different categories in directory order. Link straight to the filtered directory when only one topic has quick references. Hide empty groups.
- On mobile, move navigation into a drawer. Keep language, theme and search in the bar. Support Tab and Shift+Tab in the drawer. Escape closes it and returns focus to the trigger.

#### Page structure

| Page | Reading order | Behavior |
| --- | --- | --- |
| [Home](../src/pages/index.tsx) `/` | Heading, search, recent note, topics, optional lists | Focusing search offers shortcuts even on an empty site. Typing then explains that there are no notes. |
| [All topics](../src/pages/topics.tsx) `/topics/` | Heading, tags link, filter, topic cards | Count visible topics and notes separately. The card heading opens the topic. Category links show note counts. Omit absent categories and tags. |
| [Topic](../src/directory/TopicPage.tsx) `/topics/<topic>/` | Topic name, return link, filters, groups, notes | Jumping marks the current section and keeps the list intact. The category picker narrows larger directories to the chosen branch. Omit the repeated topic heading for root notes. Keep named category headings. Show the summary and relevant metadata for matches outside the title. |
| [Tags](../src/directory/TagsPage.tsx) `/docs/tags/` | Labels and counts | Follow Docusaurus permalinks to the [matching notes](../src/directory/TagPage.tsx). An empty site has no tags link. |
| [Note](../src/theme/DocItem/Layout/index.tsx) `/docs/<topic>/<slug>/` | Breadcrumbs, title, kind, verification date, actions | Omit reading time on references. Show the answer before background links on references. Keep prerequisites above other kinds of notes. |
| [Bookmarks](../src/pages/bookmarks.tsx) `/bookmarks/` | Heading, backup, restore, filters, sorting, cards | Explain how to save a first note and allow restore while empty. Keep removal separate from opening a note. |
| [History](../src/pages/history.tsx) `/history/` | Local date, time, note, save and remove actions | Offer bulk clearing only for a nonempty, unfiltered history. |
| [Missing page](../src/theme/NotFound/index.tsx) | 404, localized heading, search and all topics | Pages serves one root 404. Before hydration, select the markup and scripts for the URL's locale. Keep the original address and status. Without JavaScript the root fallback stays in English. The search link opens `/#search` in the selected language and focuses the field. |

#### Color, typography and spacing

[Site styles](../src/styles/site.css) load the [palette](../src/styles/palette.css) and map it to Infima. The site starts in dark mode and remembers the reader's theme choice. Code uses the GitHub and VS Dark themes.

| CSS variable | Light | Dark | Use |
| --- | --- | --- | --- |
| `--surface-page` | `#fff` | `#0b1120` | Page and navigation |
| `--surface-sidebar` | `#f8fafc` | `#0f172a` | Sidebar, cards and table headers |
| `--surface-raised` | `#fff` | `#1e293b` | Inputs and overlays |
| `--surface-selected` | `#eef2ff` | `#23304b` | Selected or hovered items |
| `--surface-code` | `#f1f5f9` | `#1c2741` | Inline code |
| `--text-primary` | `#0f172a` | `#f1f5f9` | Headings |
| `--text-body` | `#26344a` | `#d6deec` | Body text |
| `--text-muted` | `#475569` | `#a2b1c8` | Summaries, hints and counts |
| `--border-subtle` | `#e2e8f0` | `#28354c` | Dividers |
| `--border-control` | `#79869a` | `#74839d` | Control boundaries |
| `--accent` | `#4f46e5` | `#a5b4fc` | Links and emphasis |
| `--focus-ring` | `#4f46e5` | `#818cf8` | Keyboard focus |
| `--success` | `#047454` | `#6ee7bc` | Success and selected topic icons |
| `--warning` | `#92400e` | `#fbd38d` | Warnings and selected topic icons |
| `--danger` | `#b42335` | `#fda4af` | Destructive actions |

- Bundle Inter for Latin text and JetBrains Mono for code. Traditional Chinese fallbacks are PingFang HK, Noto Sans HK, Noto Sans TC and Microsoft JhengHei. Simplified Chinese uses PingFang SC, Noto Sans SC and Microsoft YaHei. No external font service is needed.
- The home heading uses `clamp(2.4rem, 4.4vw, 3.45rem)`, weight 700 and line height 1.15. Narrow layouts use `clamp(1.8rem, 8.6vw, 2.4rem)`. Article text is 1.04rem with line height 1.75 in English and 1.82 in Chinese. At viewport widths up to 740px the text is 1rem.
- Limit the site to 1480px, browsing to 1144px, narrow collections to 840px and article text to 48rem. Use `clamp(1rem, 3.5vw, 2.75rem)` gutters. Topic columns have a 19.75rem minimum capped at the available width, with 1rem gaps.
- Use radii of 8px for controls, 10px for panels and 14px for cards. Aim for a 44px minimum height on primary targets. The focus outline is 2px with a 3px offset. Color changes take 150ms. [Reduced motion](../src/styles/motion.css) disables animations, transitions and smooth scrolling.

#### Responsive layout

Check the available container width as well as the viewport, especially with a sidebar, enlarged text or a phone in landscape.

| Condition | Layout |
| --- | --- |
| Viewport ≥1280px | The [reader](../src/styles/reader.css) has a topic sidebar, article and 15rem sticky table of contents. Label the landmarks **Topic navigation** and **On this page** in the reader’s language. Release the right column when there are no sections. |
| Viewport 997–1279px | The sidebar is `clamp(256px, 19vw, 272px)` wide. Show a single section link or an expandable table of contents above the text. |
| Viewport ≤996px | A drawer replaces desktop navigation and the sidebar. [Language controls](../src/styles/navigation.css) switch to an icon at 560px and below. Allow the site name to wrap. When the navigation container is narrower than `calc(210px + 3.5rem)`, hide the decorative mark to leave room for the name and four touch targets. |
| Library container <19.75rem | Reduce topic card spacing. Place a history title on its own row above the time and actions. |
| Library container ≤41rem | Limit home to four topics. Stack bookmarks and quick references. |
| Library container ≥39rem or ≥60rem | The bookmarks page uses two or three columns, respectively. |
| Directory container ≥60rem | An unfiltered topic with two to eight groups gets a 16rem jump rail. Use a disclosure menu in narrower containers or for more groups. |
| Note list ≥46rem after the rail | Show two columns for titles. Keep a single column when matches need explanatory text or the available measure shrinks. |
| Article container ≤36rem | Stack the cells of each copyable row. Keep ordinary wide tables scrollable by keyboard within their own regions. |
| Viewport width ≤620px or height ≤500px | Home search suggestions push the directory down. Keep the selected link in place until the click completes. The search dialog uses 96vw with a maximum height of 98dvh. Keep the close control available. |
| Viewport height ≤420px | Release sticky dates, category headings, inline contents and jump navigation to leave space for reading. |

### Reader interactions

#### Search, filter and return

| Action | Expected behavior |
| --- | --- |
| Press `/` | [SearchBar](../src/theme/SearchBar/index.tsx) focuses the home search or a visible personal filter when available. Otherwise it opens search. Leave typed slashes and active input method composition alone. |
| Press Ctrl+K or ⌘K | Open the global dialog. With an empty query, [Find](../src/search/Find.tsx) offers up to three recent notes and three bookmarks, skipping duplicates, unavailable IDs and the current note, then shortcuts to topics, bookmarks and history. |
| Search for a code, phrase or Chinese term | Fetch the locale's index on the first nonempty query in a populated library. Show up to ten [ranked results](#search-and-ranking). Allow topic scoping when multiple topics exist. On failure keep the query and offer Retry. |
| Review search results | Group recent notes, bookmarks and shortcuts. Highlight matching terms in titles, paths, section headings and excerpts. If a term only matches a tag, keyword or public note path, show the matching field. Keep the original text and indicate saved notes. |
| Use the keyboard | Select the first available option when a query changes. Up and Down change the selection. Enter opens the indicated option. During composition, leave Enter to the input method. Escape dismisses suggestions or closes the dialog. See [search styles](../src/styles/search.css). |
| Follow `/topics/<topic>/?category=<group>#references` | Limit the group and its descendants to how-to and reference notes. A reset clears the query and category while keeping quick reference active. An ordinary [category link](../src/directory/TopicCard.tsx) only jumps. |
| Return from a note | [List state](../src/directory/useList.tsx) updates the visible list immediately and the public URL after 150ms or before following a link. Restore filters, loaded batches, scroll position and link focus on return. Keep up to 30 return positions in memory. |
| Navigate a long sidebar | With over 20 sibling links, [sidebar items](../src/theme/DocSidebarItems/index.tsx) initially show eight near the active note after hydration. Readers can filter or expand the list. Static HTML includes all links. |

Hide public filters at six or fewer entries when there is no query or category. Only offer quick reference when it can narrow the list or is already active. Use localized labels for selected categories and stable path IDs in URLs. Offer reset on an empty result. If the input disappears after reset, move focus to the H1. A populated personal list always has a filter and keeps its query in memory.

#### Read and cite

- **Copy a link.** [Article tools](../src/article/Tools.tsx) keep the site and locale prefixes. Remove the query and fragment for a whole-note link. Add the chosen `#id` for a section link. Offer manual copying when clipboard access fails.
- **Switch languages.** Prefer a valid URL fragment. Otherwise restore the relative position in the matching section, then the proportion of the page. Only reuse a saved position for the same note in a different locale within one minute. Mark English fallback content.
- **Copy a field or code sample.** Copy only the selected table value or code. Keep short examples visible. Label code by language, allow wrapping and fold longer supporting examples. Use [table markers and shared code blocks](content-and-translation.md#tables-and-code) to keep values consistent.
- **Inspect a diagram.** The [SVG viewer](../src/theme/MDXComponents/Img.tsx) uses the alt text as its name. The full diagram opens the viewer, with a localized zoom label below the image so the control leaves the drawing visible. Zoom by 25 percentage points from 100% to 500% and pan with arrow keys. Press `0` to reset both zoom and position. Escape returns focus to the original diagram button. When a local SVG has both read and write lanes, highlight either or show all. Download the original file. Explain the diagram in the article.
- **Compare outcomes.** A [walkthrough](../src/theme/MDXComponents/index.tsx) presents the input, decisions, optional detail and result. Use [evidence labels](../CONTRIBUTING.md#implementation-walkthroughs). Render the first case as static HTML. An optional `Experiment` on the same page can expose `#experiment` in the toolbar.
- **Continue reading.** After the body and background, show curated notes, incoming references and up to three tag-based suggestions. Deduplicate links and skip suggested notes already linked in the body. Ignore tags shared by every note in the source topic. For a single-note topic, compare against the whole library. Reveal summaries on hover or keyboard focus. [Back to top](../src/theme/BackToTopButton/index.tsx) appears after `min(60% of viewport height, 420px)` of scrolling, focuses the H1 and preserves the URL.

#### Bookmarks, history and backups

- Show bookmarks in batches of 24, ordered by recent save or localized title. Apply text, topic and all selected tags together. Hold a pending filter while a card is pressed. Changing topics clears selected tags and preserves search and sort. With more than six tags, show six initially or two on narrow screens. Keep selected tags removable when collapsed.
- Keep the latest 50 distinct note IDs in history. Revisiting a note in another language updates its position and local timestamp. Show **Today** and **Yesterday** alongside local dates. Support searches by those labels, local dates, `YYYY-MM-DD`, time and note details. Group entries without a timestamp under **Earlier**.
- Offer undo for five seconds after removal. Pause the timer while the button has focus. Support Ctrl+Z or ⌘Z on the same page outside editors and dialogs. Preserve newer visits when enforcing the limit. Dismiss a removal notice if another tab, a save or an import already restored that item.
- On the bookmarks page, [Back up and Restore](../src/reading/Backup.tsx) work locally. Export the version and ID lists without visit timestamps. Accept valid version 2 backups up to 12 MiB. Merge without duplicating existing items or changing their order. See [storage and recovery](#storage-and-recovery) for failure handling.

## Change and troubleshoot the site

### Change the site copy

English (`en`) is the default. Hong Kong Traditional Chinese uses `zh-Hant` in URLs and `zh-Hant-HK` in HTML. Simplified Chinese uses `zh-Hans` for both. A language switch should keep the reader on the same page. Paths below omit the origin, deployment prefix and optional language prefix.

| Change | Where to edit | What to preserve |
| --- | --- | --- |
| Site name, tagline or repository | `title`, `tagline` and `repository` in [site.json](../site.json) | Update all three README titles with the site name. Check [deployment overrides](development-and-deployment.md#site-address). |
| Home heading | `locales.<locale>.heading` in [site.json](../site.json) | Supply two nonempty strings. The second uses the accent color. Keep a trailing space on the first English string where needed. |
| Page description and search hint | `description` and `placeholder` in the same locale | Use examples of the values or commands readers will search for. |
| Shared labels and accessible names | [useLibrary.ts](../src/useLibrary.ts) and component calls to `t(en, hk, cn)` | Check empty states, menus, announcements, buttons and 404 recovery in each locale. |
| Docusaurus controls | `code.json` and `docusaurus-theme-classic/navbar.json` under [zh-Hant](../i18n/zh-Hant) and [zh-Hans](../i18n/zh-Hans) | Keep message keys stable. |
| Mark, colors or fonts | [Site mark and favicon](../static/img/mark.svg), [palette](../src/styles/palette.css) and [font licenses](../static/licenses) | Update license files with any font changes. |
| Personal lists | `storage` in [site.json](../site.json) | Keep the prefix when renaming the site so existing bookmarks and history remain available. |

#### Codex prompt for copy changes

Fill in the fields you want to change and remove unused placeholders. Separate the two heading parts with `|`.

```text
Read maintenance/design-and-architecture.md and update the site copy using the values below.
Keep the existing text for omitted fields. Preserve the space between English words.
Use natural Hong Kong Traditional Chinese and Simplified Chinese for their respective audiences.
Check the navigation, empty states, accessible names and 404 page in all three languages.
Keep the current URLs, storage key, interactions and layout. Do not create articles.
Run npm run verify and npm run test:e2e. Report the changed files and results.

Site name  <name>
en         <first part | second part>  <description>  <search hint>
zh-Hant    <first part | second part>  <description>  <search hint>
zh-Hans    <first part | second part>  <description>  <search hint>
```

### Troubleshoot search

1. Run `npm run note -- check` to validate sources and `npm run prepare:content` to refresh generated data. Check eligibility in `.generated/library.json` and section text in `.generated/public/search/<locale>.json`. Restart the development server after catalog changes.
2. If the download fails, check the asset URL against the active project and locale prefixes. For the wrong section, compare [explicit heading IDs](content-and-translation.md#review-the-translation) across translations and run `npm run check:build` on the matching production build.
3. Before changing ranking, add a [search test](../tests/search.test.mjs) with an expected ID and fragment, a competing note and a query that should miss. Run `npm run evaluate:search`. [Reader tests](../tests/browser/reader.spec.ts) cover `FIX-42` reaching `#lookup` across locales and retrying a partial index. [Scale tests](../tests/browser/scale.spec.ts) cover a scoped result near the end of a long list.

For a wording issue in one note, follow [Create a note](../CONTRIBUTING.md#create-a-note) and [Translate and check](content-and-translation.md#translate-and-check). For a change to shared search behavior, choose the [relevant tests](development-and-deployment.md#check-a-change) and review [manual acceptance](development-and-deployment.md#manual-acceptance).
