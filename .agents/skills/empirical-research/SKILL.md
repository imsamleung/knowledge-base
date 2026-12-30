---
name: empirical-research
description: Use when a proposed feature, search result, performance claim or technical constraint in the notes site needs evidence. Compare the current behavior with a candidate in isolation. Skip routine fixes with a known answer.
---

# Test the assumption that could change the decision

Start with the [product principles](../../../maintenance/design-and-architecture.md#product-principles) and the relevant [acceptance criteria](../project-goals/SKILL.md). Identify one variable, the expected improvement for a reader and a result that would disprove it. Check the [owning module](../../../maintenance/design-and-architecture.md#module-map), existing tests and locked dependencies first. For an external constraint, verify the relevant version against official documentation. Stop when the available evidence answers the question.

## Choose the smallest useful comparison

- Reproduce the baseline. Keep inputs, locale and operation constant across variants. Change one factor and include a case that should remain unchanged. Use [isolated fixtures](../../../tests/fixture.mjs), fictional data and separate browser profiles. Preserve real notes, translations and personal lists.
- For ranking, compare the note ID, position and fragment in [search tests](../../../tests/search.test.mjs). Use [browser scenarios](../../../maintenance/development-and-deployment.md#check-a-change) for focus, loading and language switches. For timing claims, report versions, device, data size, cache state, repeat count and variability. If normal variation covers the difference, call the result inconclusive.
- For a reproducible bug, demonstrate a failing regression test before verifying the fix. Check comprehension and natural wording by reading the page or observing a reader. Do not collect reader activity.

## Can a query open the table directly?

Use separate `reader` fixtures for the baseline and each variant. Keep the `fields/values/table` note and its `{#lookup}` target fixed. Run [compile](../../../scripts/library.mjs) for each variant. Build the library with [indexOf](../../../src/core/model.ts). Pass that library and its matching locale index to [makeSearch](../../../src/core/search.ts). Compare the first hit for `lookup` in `zh-Hant` and `zh-Hans`.

| Change from the baseline | Observed first hit in both Chinese editions |
| --- | --- |
| Keep the localized heading unchanged | No match |
| Add `lookup` only to `keywords` | Correct note, top of page |
| Append `（Lookup）` only to the localized heading | Correct note at `#lookup` |

Check that `FIX-42` and the original localized heading still lead to the section, the full note title opens the top, `FIX-99-no-hit` returns nothing and English `lookup` still reaches the section. Repeat the comparison when the fixture or ranker changes. These results explain the search effect in this case. They leave the choice of bilingual headings to the owner.

Report the conditions, observations, limitations and recommendation. If asked only to investigate, leave production files unchanged. For a [new reader-facing choice](../design-principles/SKILL.md), take the evidence and a concrete example back to the owner.
