# Search and filtering

Choose the component by the reader's goal. The same word can legitimately match a section in global search and produce no matches in the topic overview.

| Entry point | Data searched | State |
| --- | --- | --- |
| Home and the global dialog | Title, aliases, tags, summary, ID, topic path, headings and section bodies | Query stays in the current control |
| Topic overview | Topic name, summary and category labels | Shareable `q` and optional `#references` |
| One topic | Group name and the note's title, summary, URL, aliases and tags | Shareable `q`, `category` and `#references` |
| Sidebar | Sibling link labels | Local to the open branch |
| Bookmarks | Note metadata, topic name and selected tags | In-memory query, order, topic, tags and batch |
| History | Note metadata, localized dates and times | In-memory query |

## How the result is chosen

1. [The compiler](../scripts/library.mjs) separates each article into an introduction and heading sections. Each row has an ID and a list of `{id, title, body}` sections. Drafts and unlisted files never enter the production index. A missing translation contributes English text to its edition.
2. [Find](../src/search/Find.tsx) reuses the catalog for shortcuts and recent activity. An empty library never needs to fetch a search index. The first real query fetches the localized `search/<locale>.json` through the active base URL. The query itself is processed in the browser.
3. [The index validator](../src/core/search.ts) checks section shapes, unique known IDs and a complete set of rows. A failed or partial request is evicted from the cache. Retrying retains the query. The build also checks each section target against rendered HTML.
4. Normalize Unicode with NFKC, lowercase and collapse whitespace. Recognize common English and Chinese question forms. Quoted phrases stay together. Each distinct term must match somewhere within the same article. Short ASCII identifiers require a leading boundary, so `git` matches `.gitignore` and skips `digit`.
5. Exact titles lead to the top of the article. Other matches favor titles, keywords and tags over summary or path metadata. The section with greatest coverage wins, with a preference for matching headings. Results include a short excerpt. Equal scores sort by ID. At most ten results appear.
6. A single unknown English word of 5–32 letters with no direct hits may receive a one-edit suggestion. An adjacent swap also qualifies. Quoting suppresses correction. A topic selection limits the search to that topic.

Press `/` for the visible home or personal search field, or to open search from an article. Ctrl+K and ⌘K open the global dialog. Use arrow keys and Enter to select a result. Esc dismisses it. During input method composition the browser handles selection.

## Check a change

```sh
npm run evaluate:search
npm run check:links -- --list
npm run verify
npm run test:e2e
npm run test:reader
npm run test:scale
```

The [unit cases](../tests/search.test.mjs) exercise quoted phrases, short identifiers, English and Chinese forms, incomplete indexes and spelling. The [reader fixture](../tests/fixture.mjs) supplies `FIX-42` only in a temporary project. Its match should point to `#lookup` in all three languages. The [browser suite](../tests/browser/reader.spec.ts) also forces a partial index and retries. The [large library](../tests/browser/scale.spec.ts) checks a scoped hit far down a list.

For a new relevance rule, add an expected ID and fragment, a plausible competing article and a query that should return nothing. Check Chinese phrase boundaries and commands containing punctuation. Verify behavior in the real build after adding an article. Never ship trial content to make a test pass.

## Diagnose a missing result

- Run `npm run note -- check` and confirm the article is listed and uses the expected ID. A new path needs a fresh preparation step. Restart the development server after catalog changes.
- Inspect `.generated/library.json` for eligibility and `.generated/public/search/<locale>.json` for section text. A missing translation can explain an English result in a Chinese edition.
- If the network request fails, compare the asset URL with the active project and language prefixes. Use Retry after fixing the asset or deploying a consistent build.
- For an unexpected fragment, check the heading's explicit ID in every edition, then run `npm run check:build` against a matching build. For a valid alias with an unexpected rank, add a regression case before changing scores.
