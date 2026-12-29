# Contributing a note

Start from [the product principles](maintenance/product-design-principles.md). A direct link should answer a question without requiring a reader to work through the rest of the site. The empty state is intentional. Experiments with drafts and large collections belong in [isolated tests](maintenance/development.md#check-a-change).

## Choose the reader's question

Pick the type that matches the reason to open the page.

| Kind | Reader's question | Start with | Finish with |
| --- | --- | --- | --- |
| `concept` | Why does this happen? | A small model with named parts | Boundaries, costs and a concrete implementation |
| `how-to` | How can I reach a particular result? | The result, constraints and starting state | A check, common failures and a safe way back |
| `reference` | Which option, field or value do I need? | The interface, signature or table | A focused example and edge cases |
| `tutorial` | How do these parts work together? | A useful outcome and the minimum setup | A reproducible result that stands on its own |
| `lab` | What changes if I adjust this input? | A prediction and fixed starting inputs | Observations and what they do and do not imply |

For theory, explain the mechanism and trade-offs before naming a product. For a procedure, show the observable effect before the reader changes anything. Treat installation, replay and deeper material as optional whenever the answer can stand alone.

## Create a note

1. Check the proposed path across languages and existing links. Use the source ID without `docs/` or an extension. Prefer short lowercase words separated by hyphens. Check [the ID rules](maintenance/content-model.md#identity-and-visibility) before choosing a name.
2. Preview an outline. The preview prints to the terminal and creates no files.

   ```sh
   npm run note -- --preview concept
   ```

3. When ready to write, create your draft. Substitute your own kind, topic, slug and title.

   ```sh
   npm run note -- concept backend/cache-key "How cache keys work"
   ```

   This writes `docs/backend/cache-key.md` with `draft: true` and a draft marker. It will not overwrite a file. Use nested sections by adding another path segment. A new topic needs no registration. For JSX, remove the HTML draft marker and use `.mdx` before adding translations or links. Keep the YAML draft flag during editing.

4. Adapt the generated headings. Supply the answer, relevant context, tested examples and primary evidence. Use `## A useful section {#stable-id}` for a shared target. The page supplies H1 from the title. Replace the outline and remove `<!-- draft -->`. To preview drafts use `npm run start`. Restart after adding a path or changing catalog data.
5. Remove `draft: true` only when the note can ship. Verify production output before staging. A draft committed to a shared repository is still visible to people with repository access.

   ```sh
   npm run note -- check
   npm run check:links -- --list
   npm run verify
   ```

The first published note supplies its topic, article, search entry and sidebar in all editions. The translated editions display the English original until reviewed translations exist. Use [the translation workflow](maintenance/translation.md) for each edition.

## Link and organize

Add a short description that identifies the specific question answered. Use `keywords` for terms a reader might search and `tags` for stable cross-topic labels. Make each related link useful even when opened alone. Prefer relative file links such as `[Field names](./fields.md#names)`. The target, extension and section must exist.

Set topic names and order in `_topic.json`, categories in `_category_.json` and article order with `sidebar_position`. [Metadata examples](maintenance/content-model.md#organize-a-topic) cover the directory, sidebars and translation keys. Keep identifiers stable when retitling a note.

## Implementation walkthroughs

- Show the input, each important decision, the output and the conclusion in the page. Use small, fictional data. Preserve all units, rounding rules and boundary conditions.
- Choose `verified` only for results checked against a reproducible run. Record versions and how to reproduce the result. For modeled behavior use `simulation`. For an example chosen to teach a mechanism use `illustration`.
- Keep the first result readable without JavaScript. Put optional controls in the same article. Label the inputs, show what changed and provide a reset for stateful experiments. Keep subject code outside shared reader components.
- For diagrams, describe the important relationship in prose, provide meaningful alt text and include a description inside the SVG. Make numeric tables legible at a narrow width.
- In translations, reuse named executable snippets and preserve the sample inputs. See [MDX and tables](maintenance/content-model.md#tables-and-code) for working syntax.

## Review and submit

Read once from the beginning and once from the most useful section link. Check the layout with enlarged text. Confirm a reader can find the answer by its command, alias or field name. Keep controls and errors in the selected UI language. Verify primary links manually. Revisit the evidence before updating `last_verified`.

Run the appropriate [browser checks](maintenance/development.md#check-a-change). Review [the Git workflow](maintenance/development.md#git-workflow) before staging individual files. A suitable title would be `docs(backend): explain how a cache key selects an entry`. In the PR, record the changed URLs, translation status and checks performed.
