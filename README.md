# Sam’s Notes

[繁體中文](README.zh-Hant.md) · [简体中文](README.zh-Hans.md)

A trilingual Docusaurus site for engineering notes. Readers can open a section directly, search for a command and save a note in their browser. Authors can start with an empty site and add English notes before the Chinese translations are ready.

## Preview all three languages

This first run builds a local copy without publishing or adding articles. Use Git, npm and Node 22.14 or later in the 22.x line. If you already selected a compatible Node version, skip `nvm use`.

1. From a fresh checkout, install the locked dependencies and start the preview. `npm ci` replaces the local dependency directory.

   ```sh
   nvm use
   npm ci --ignore-scripts --no-fund --no-audit
   npm run build
   npm run serve -- --host 127.0.0.1 --port 4317 --no-open
   ```

2. Open the English home page at `http://127.0.0.1:4317/knowledge-base/`. Switch to Hong Kong Traditional Chinese and Simplified Chinese. You should stay on the home page with localized controls.
3. Open **All topics**. An empty site shows a message and has no sample notes. Return home, press `/` and check that the search field has focus.
4. Stop the server with Ctrl+C. To inspect an outline without writing a file, run `npm run note -- --preview concept`.

If the address differs, check the [site prefix](maintenance/development-and-deployment.md#site-address). For live editing, use the [single-language development server](maintenance/development-and-deployment.md#prepare-a-checkout).

## Find a guide

| Need | Start here |
| --- | --- |
| **Tutorial** · Try the site locally | [Preview all three languages](#preview-all-three-languages) |
| **How-to** · Publish or maintain a note | [Create a note](CONTRIBUTING.md#create-a-note) · [Organize a topic](maintenance/content-and-translation.md#organize-a-topic) · [Translate and check](maintenance/content-and-translation.md#translate-and-check) |
| **How-to** · Change the site | [Edit the copy](maintenance/design-and-architecture.md#change-the-site-copy) · [Troubleshoot search](maintenance/design-and-architecture.md#troubleshoot-search) · [Preview and troubleshoot](maintenance/development-and-deployment.md#preview-and-troubleshoot) |
| **How-to** · Verify and release | [Choose checks](maintenance/development-and-deployment.md#check-a-change) · [Manual acceptance](maintenance/development-and-deployment.md#manual-acceptance) · [Git workflow](maintenance/development-and-deployment.md#git-workflow) · [GitHub Pages](maintenance/development-and-deployment.md#set-up-and-maintain-publication) |
| **Reference** · Look up a contract | [Article fields](maintenance/content-and-translation.md#front-matter) · [Layout](maintenance/design-and-architecture.md#visual-design) · [Module map](maintenance/design-and-architecture.md#module-map) · [CI events](maintenance/development-and-deployment.md#events-and-gates) |
| **Explanation** · Understand design decisions | [Product principles](maintenance/design-and-architecture.md#product-principles) · [Architecture](maintenance/design-and-architecture.md#architecture) · [Search and ranking](maintenance/design-and-architecture.md#search-and-ranking) · [Storage and recovery](maintenance/design-and-architecture.md#storage-and-recovery) |

## Contribute

Use the [contribution guide](CONTRIBUTING.md) to report a problem or propose a change. The [pull request template](.github/pull_request_template.md) shows what reviewers need. [AGENTS.md](AGENTS.md) guides coding assistants. Keep [maintenance guides](maintenance) in English and outside the published article trees.
