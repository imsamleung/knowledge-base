# Contribute to the notes site

Choose the smallest change that answers a reader's or maintainer's question. Start with the [local preview](README.md#preview-all-three-languages) if you are new to this repository.

| Goal | Where to start |
| --- | --- |
| Report a problem or suggest an improvement | [Describe the problem](#describe-the-problem) |
| Write or translate a note | [Choose the note type](#choose-the-readers-question) · [Create a note](#create-a-note) · [Translate it](maintenance/content-and-translation.md#translate-and-check) |
| Change the site | [Find the relevant module](maintenance/design-and-architecture.md#module-map) · [Choose tests](maintenance/development-and-deployment.md#check-a-change) |
| Improve the guides or agent instructions | [Maintain repository documentation](#maintain-repository-documentation) |
| Submit a change | [Review and submit](#review-and-submit) |

## Describe the problem

Include the affected route or command, the smallest steps that reproduce the issue, the expected result and what happened. For visual or translation issues, add the locale, browser and viewport. Redact private URLs, personal lists and sensitive details from examples, screenshots and logs.

## Write a note

Follow the [product principles](maintenance/design-and-architecture.md#product-principles). A reader opening a section directly should be able to answer a question without working through the rest of the site. Keep practice articles and sample collections in [isolated tests](maintenance/development-and-deployment.md#check-a-change).

### Choose the reader's question

Choose one primary purpose. The five values below are the site's supported article kinds. Keep optional experiments inside the note they explain.

| Kind | Reader's question | Start with | Finish with |
| --- | --- | --- | --- |
| `concept` | Why does this happen? | A small model with named parts | Boundaries, costs and a concrete implementation |
| `how-to` | How can I reach a particular result? | The result, constraints and starting state | A check, common failures and a safe way back |
| `reference` | Which option, field or value do I need? | The interface, signature or table | A focused example and edge cases |
| `tutorial` | Can I learn this by trying it? | A concrete outcome and the minimum setup | A reproducible result with checkpoints the reader can recognize |
| `lab` | What changes if I adjust this input? | A prediction and fixed starting inputs | Observations and what they do and do not imply |

For theory, explain the mechanism and trade-offs before naming a product. For a procedure, show the observable effect before the reader changes anything. Treat installation, replay and deeper material as optional whenever the answer can stand alone.

In a reference, put the lookup table or signature near the top. Keep essential limits, version requirements and warnings next to the affected value or command. The site places optional background links after the reference body. For the other four kinds, it shows those links before the body. Keep required setup and safety steps in the article itself.

### Create a note

1. Check the proposed path across languages and existing links. Use the source ID without `docs/` or an extension. Prefer short lowercase words separated by hyphens. Check [the ID rules](maintenance/content-and-translation.md#identity-and-visibility) before choosing a name.
2. Preview an outline. The preview prints to the terminal and creates no files.

   ```sh
   npm run note -- --preview concept
   ```

3. When ready to write, create your draft. Substitute your own kind, topic, slug and title.

   ```sh
   npm run note -- concept backend/cache-key "How cache keys work"
   ```

   Expect `docs/backend/cache-key.md` with `draft: true` and a draft marker. The tool refuses to overwrite an existing note. Use another path segment for a nested section. A new topic needs no registration.

   If the example needs JSX, switch to `.mdx` and remove the HTML draft marker before adding translations or links. Keep the YAML draft flag during editing.

4. Adapt the generated headings. Supply the answer, relevant context, tested examples and primary evidence. The page supplies H1 from the title. Give sections a stable target such as `## Options {#options}` in Markdown or `## Options {/* #options */}` in MDX. Replace the outline and remove `<!-- draft -->`. To preview drafts, run `npm run start`. Restart after adding a path or changing catalog data. Stop the development server before a production build.
5. Remove `draft: true` only when the note can ship. Verify production output before staging. A draft committed to a shared repository is still visible to people with repository access.

   ```sh
   npm run note -- check
   npm run check:links -- --list
   npm run verify
   ```

The first listed note creates its topic, article, search entry and sidebar in all editions. Each Chinese edition falls back to English while its translation is missing. Keep unfinished translations in the [local drafts folder](maintenance/content-and-translation.md#translate-and-check). A translation in the publication tree can ship even without a recorded review.

### Link and organize

Add a short description that identifies the specific question answered. Use `keywords` for terms a reader might search and `tags` for stable cross-topic labels. Make each related link useful even when opened alone. Prefer relative file links such as `[Field names](./fields.md#names)`. The target, extension and section must exist.

Set topic names and order in `_topic.json`, categories in `_category_.json` and article order with `sidebar_position`. [Metadata examples](maintenance/content-and-translation.md#organize-a-topic) cover the directory, sidebars and translation keys. Keep identifiers stable when retitling a note.

### Implementation walkthroughs

- Show the input, each important decision, the output and the conclusion in the page. Use small, fictional data. Preserve all units, rounding rules and boundary conditions.
- Choose `verified` only for results checked against a reproducible run. Record versions and how to reproduce the result. For modeled behavior use `simulation`. For an example chosen to teach a mechanism use `illustration`.
- Keep the first result readable without JavaScript. Put optional controls in the same article. Label the inputs, show what changed and provide a reset for stateful experiments. Keep subject code outside shared reader components.
- For diagrams, describe the important relationship in prose, provide meaningful alt text and add a description inside the SVG. Check numeric tables at a narrow width.
- In translations, reuse named executable snippets and preserve the sample inputs. See [MDX and tables](maintenance/content-and-translation.md#tables-and-code) for working syntax.

## Maintain repository documentation

Use English for maintenance guides and skills. Keep the three READMEs aligned by task and use the appropriate language for each reader-facing text, translation example and glossary entry.

Follow the [Diátaxis documentation types](https://diataxis.fr/) at the section level. Use [Google's procedure guidelines](https://developers.google.com/style/procedures) when a task needs a sequence of steps.

- **Tutorials** guide a first attempt. Give the reader one achievable outcome and a way to recognize it.
- **How-to guides** help someone finish a task. State prerequisites and side effects before commands, put steps in execution order and show how to verify the result.
- **References** document a contract. Match the implementation's field names, paths and defaults. Keep one authoritative description and link to it from other guides.
- **Explanations** cover why a choice was made, its trade-offs and the conditions under which it applies.

Start with the [documentation index](README.md#find-a-guide). Keep repository guidance outside published article trees. Name each guide in `maintenance/` for its subject, using lowercase words separated by hyphens and the `.md` extension. For example, [design-and-architecture.md](maintenance/design-and-architecture.md) covers the interface and the code behind it.

Keep standard filenames such as `AGENTS.md`, `CONTRIBUTING.md` and `SKILL.md`. Preserve the locale tags in `README.zh-Hant.md` and `README.zh-Hans.md`. When renaming a guide or heading, update relative links in all three READMEs, other guides, skills and examples. Run `npm run check:docs` before staging the changes together.

Put shared agent instructions in [AGENTS.md](AGENTS.md). For a project skill, follow the [Agent Skills guidance](https://agentskills.io/skill-creation/best-practices). Describe when it applies and the specific decision it supports. Test the instructions on a realistic case and a case outside their scope.

## Review and submit

1. Work on a [focused branch](maintenance/development-and-deployment.md#git-workflow). Preserve existing edits. For a changed article, read from the start and from the most useful section link. Check the primary evidence before updating `last_verified`.
2. Run the [checks for your change](maintenance/development-and-deployment.md#check-a-change). For guides, run `npm run check`, verify links and try changed commands in a disposable checkout. For reader changes, test affected locales, fallbacks, enlarged text, keyboard navigation and search by command or alias.
3. Stage reviewed paths and inspect `git diff --cached`. Check for private data and generated files.
4. Use a Conventional Commit title such as `docs(backend): explain how a cache key selects an entry`. In the [pull request template](.github/pull_request_template.md), explain the outcome, how to reproduce it, what was verified and what remains untested.
