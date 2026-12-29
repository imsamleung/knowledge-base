# Sam’s Notes

[繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md)

A Docusaurus library for looking up a command or reading an engineering note from a direct link. English, Hong Kong Traditional Chinese and Simplified Chinese share one design. The library starts empty. Each edition has a home page, topics, bookmarks, history and a localized 404. Publishing the first note creates the article routes, navigation and search data.

## Preview the empty site

Use Git, Node 22 from [.nvmrc](.nvmrc) and npm. From the repository root, run the following commands. If Node is already selected, skip `nvm use`.

```sh
nvm use
npm ci --ignore-scripts --no-fund --no-audit
npm run start -- --host 127.0.0.1 --port 4317 --no-open
```

Open `http://127.0.0.1:4317/knowledge-base/`. Development serves a single language. Stop it with Ctrl+C before changing locale or rebuilding. To switch languages in one preview, build all three.

```sh
npm run verify
npm run serve -- --host 127.0.0.1 --port 4317 --no-open
```

The production preview also serves `http://127.0.0.1:4317/knowledge-base/zh-Hant/` and `http://127.0.0.1:4317/knowledge-base/zh-Hans/`. The prefix follows [site.json](site.json) unless [overridden](maintenance/automation.md#site-address).

## Make it yours

- **Change the copy.** Set the brand, two-part heading, description and search prompt for each locale in [site.json](site.json). Keep the storage key stable on an existing site.
- **Start writing when ready.** `npm run note -- --preview concept` prints an outline without creating a file. Follow [Create a note](CONTRIBUTING.md#create-a-note) to save, translate and publish it.
- **Reuse the entire design.** `npm run new:site -- ../field-notes "Field Notes"` creates a sibling project with no articles, commits or remotes. See the [design guide and ready-to-use prompts](maintenance/DESIGN.md).
- **Work in Git.** Review [.githooks](.githooks) and run `npm run hooks` once to enable them locally. Use focused Conventional Commits. A local build never publishes the site.

Search runs in the browser. Bookmarks and reading history stay in browser storage and can be exported as JSON. A published site needs only static hosting.

## Maintenance

| Task | Guide |
| --- | --- |
| Write or review a self-contained note | [Contributing](CONTRIBUTING.md) · [Product decisions](maintenance/product-design-principles.md) |
| Configure topics, metadata, links or MDX | [Content model](maintenance/content-model.md) |
| Review localized copy and source revisions | [Translation](maintenance/translation.md) |
| Reuse the UI or find the owning module | [Design](maintenance/DESIGN.md) · [Architecture](maintenance/architecture.md) |
| Diagnose a missing or badly ranked result | [Search](maintenance/search.md) |
| Run isolated tests and review staged changes | [Development](maintenance/development.md) · [Manual checks in Traditional Chinese](ACCEPTANCE.zh-Hant.md) |
| Configure actions, branch checks and Pages | [Automation](maintenance/automation.md) |
| Work with a coding assistant | [Contributor instructions](AGENTS.md) |

Only article sources and the UI belong in the published site. Keep these guides at the repository root or in [maintenance](maintenance).
