import type { Library, Note, SearchRow } from './model';

export function fold(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}
function queryParts(input: string) {
  let text = fold(input)
    .replace(/^(?:what (?:is|are)|define)\s+/, '')
    .replace(/^(?:什麼是|什么是|何謂|何谓)\s*/, '')
    .replace(/(?:是甚麼|是什麼|是什么)?\s*[?？]$/, '')
    .trim();
  if (!text) return [];
  const terms = Array.from(text.matchAll(/"([^"]+)"|[^\s"]+/g), (m) => m[1] || m[0]);
  return Array.from(new Set(terms.filter(Boolean)));
}
function position(text: string, term: string, start = 0) {
  const short = /^[a-z0-9]{1,4}$/.test(term);
  for (let at = text.indexOf(term, start); at !== -1; at = text.indexOf(term, at + 1)) {
    if (!short || at === 0 || !/[a-z0-9]/.test(text[at - 1])) return at;
  }
  return -1;
}
function match(text: string, term: string) {
  return position(text, term) !== -1;
}

// Normalization can expand a ligature or collapse whitespace. Keep the displayed
// spelling and never cut through a combining sequence in the original snippet.
let graphemes: Intl.Segmenter | undefined;
function originalOffsets(text: string) {
  const offsets: [number, number][] = [];
  let space = false;
  graphemes ??= new Intl.Segmenter();
  for (const { segment, index } of graphemes.segment(text)) {
    const width = fold(segment).length;
    if (width || (!space && offsets.length)) {
      for (let i = 0; i < (width || 1); i++) offsets.push([index, index + segment.length]);
    }
    space = !width;
  }
  return offsets;
}

export function matchRanges(text: string, query: string) {
  const normalized = fold(text);
  const matches: [number, number][] = [];
  for (const word of queryParts(query)) {
    let start = position(normalized, word);
    while (start !== -1) {
      const end = start + word.length;
      matches.push([start, end]);
      start = position(normalized, word, end);
    }
  }
  if (!matches.length) return matches;
  const unchanged = normalized.length === text.length && normalized === text.toLowerCase();
  const offsets = unchanged || !Intl.Segmenter ? null : originalOffsets(text);
  const ranges: [number, number][] = [];
  for (const [i, j] of matches.sort((a, b) => a[0] - b[0])) {
    const start = offsets?.[i]?.[0] ?? i;
    const end = offsets?.[j - 1]?.[1] ?? j;
    const previous = ranges.at(-1);
    if (previous && previous[1] > start) previous[1] = Math.max(end, previous[1]);
    else ranges.push([start, end]);
  }
  return ranges;
}
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) return near(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
export function noteText(n: Note) {
  return [n.title, n.summary, n.href, ...n.keywords, ...n.tags].join(' ');
}
export function matchesFilter(text: string, query: string) {
  const normalized = fold(text);
  return queryParts(query).every((term) => match(normalized, term));
}
// Explain a match on hidden fields without repeating the title or snippet.
export function matchingMetadata(note: Note, query: string, visible: string) {
  const text = fold(visible);
  const missing = queryParts(query).filter((word) => !match(text, word));
  if (!missing.length) return '';
  const fields = [...note.tags.map((tag) => '#' + tag), ...note.keywords, note.href];
  const details = new Set<string>();
  for (const word of missing) {
    const field = fields.find((value) => match(fold(value), word));
    if (field) details.add(field);
  }
  return [...details].join(' · ');
}
export type Hit = { note: Note; score: number; anchor: string; section: string; summary: string };

export function validIndex(value: unknown, library: Library): value is SearchRow[] {
  if (!Array.isArray(value) || value.length !== library.notes.length) return false;
  const seen = new Set<string>();
  for (const entry of value) {
    if (
      !entry ||
      !library.byId.has(entry.id) ||
      seen.has(entry.id) ||
      !Array.isArray(entry.sections) ||
      !entry.sections.length
    )
      return false;
    if (
      !entry.sections.every(
        (s: SearchRow['sections'][number]) =>
          s && typeof s.title === 'string' && typeof s.id === 'string' && typeof s.body === 'string',
      )
    )
      return false;
    seen.add(entry.id);
  }
  return true;
}

export function makeSearch(library: Library, rows: SearchRow[]) {
  const vocabulary = new Map<string, number>();
  const prepared = rows.map((row) => {
    const note = library.byId.get(row.id)!;
    const title = fold(note.title);
    const sections = row.sections.map((section) => ({
      ...section,
      heading: fold(section.title),
      text: fold(section.body),
    }));
    const terms = fold([...note.keywords, ...note.tags].join(' '));
    const rest = fold([note.summary, note.id, library.pathLabel(note)].join(' '));
    const all = [title, terms, rest, ...sections.flatMap((s) => [s.heading, s.text])].join(' ');
    for (const word of new Set(all.match(/\b[a-z]{5,32}\b/g)))
      vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1);
    return { note, title, sections, terms, rest, all };
  });
  function rank(words: string[], topic: string) {
    const hits: Hit[] = [];
    if (!words.length) return hits;
    const phrase = words.join(' ');
    for (const row of prepared) {
      if (topic && row.note.topic !== topic) continue;
      if (!words.every((word) => match(row.all, word))) continue;
      const exact = row.title === phrase;
      let score = exact ? 500 : row.title.includes(phrase) ? 110 : 0;
      let best = 0,
        anchor = '',
        section = '',
        summary = row.note.summary;
      for (const word of words)
        score += match(row.title, word)
          ? 50
          : match(row.terms, word)
            ? 30
            : match(row.rest, word)
              ? 9
              : 0;
      if (!exact)
        for (const part of row.sections) {
          let coverage = 0,
            heading = 0;
          for (const word of words) {
            if (match(part.heading, word)) {
              coverage++;
              heading++;
            } else if (match(part.text, word)) coverage++;
          }
          const weight = coverage * (words.length + 1) + heading;
          if (weight > best) {
            best = weight;
            anchor = part.id;
            section = part.title;
            const at = Math.max(
              0,
              Math.min(...words.map((w) => position(part.text, w)).filter((i) => i >= 0)) - 36,
            );
            const start = Number.isFinite(at) ? at : 0;
            summary = part.body
              ? (start ? '…' : '') +
                part.body.slice(start, start + 168) +
                (part.body.length > start + 168 ? '…' : '')
              : row.note.summary;
          }
        }
      hits.push({ note: row.note, score: score + Math.min(40, best), anchor, section, summary });
    }
    return hits
      .sort((a, b) => b.score - a.score || a.note.id.localeCompare(b.note.id, 'en'))
      .slice(0, 10);
  }
  return (input: string, topic = '') => {
    const words = queryParts(input);
    const hits = rank(words, topic);
    if (
      !hits.length &&
      words.length === 1 &&
      !input.includes('"') &&
      /^[a-z]{5,32}$/.test(words[0]) &&
      !vocabulary.has(words[0])
    ) {
      const suggestions = [...vocabulary]
        .filter(([candidate]) => near(candidate, words[0]))
        .sort((a, b) => b[1] - a[1]);
      for (const [corrected] of suggestions) {
        const alternative = rank([corrected], topic);
        if (alternative.length) return { hits: alternative, corrected };
      }
    }
    return { hits, corrected: '' };
  };
}
