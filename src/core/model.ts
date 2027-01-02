export type Kind = 'reference' | 'concept' | 'how-to' | 'tutorial' | 'lab';
export type Note = {
  id: string;
  href: string;
  title: string;
  kind: Kind;
  topic: string;
  group: string;
  summary: string;
  tags: string[];
  keywords: string[];
  related: string[];
  links?: string[];
  prerequisites: string[];
  former: string[];
  fallback: boolean;
  minutes: number;
  difficulty?: string;
  verified?: string;
  lab?: string;
};
export type Group = {
  id: string;
  title: string;
  segments: { id: string; key: string; title: string }[];
  ids: string[];
};
export type Topic = { id: string; title: string; summary: string; icon: string; groups: Group[] };
export type Catalog = { topics: Topic[]; notes: Note[] };
export type SearchRow = { id: string; sections: { id: string; title: string; body: string }[] };
export type Translate = (en: string, hk: string, cn: string) => string;
export function isQuick(note: Note) {
  return note.kind === 'reference' || note.kind === 'how-to';
}
export function tagSuggestions(note: Note, notes: Note[]) {
  if (!note.tags.length) return [];
  // A tag shared by an entire topic cannot distinguish its notes. For a
  // single-note topic, compare against the library so cross-topic links work.
  const peers = notes.filter((other) => other.topic === note.topic);
  const scope = peers.length > 1 ? peers : notes;
  const useful = note.tags.filter((tag) => scope.some((other) => !other.tags.includes(tag)));
  if (!useful.length) return [];
  const linked = new Set([note.id, ...(note.links ?? [])]);
  return notes.filter(
    (other) => !linked.has(other.id) && useful.some((tag) => other.tags.includes(tag)),
  );
}
export function groupLink(topic: string, group: string) {
  return 'topic-' + topic + (group ? '/' + group : '');
}
export function topicPath(topic: string) {
  return '/topics/' + topic + '/';
}
export function topicSize(topic: Topic) {
  return topic.groups.reduce((total, group) => total + group.ids.length, 0);
}
export function categoryLabel(topic: Topic, id: string) {
  // Shared URLs may name an ancestor with no notes of its own.
  const group = topic.groups.find((g) => g.id === id || g.id.startsWith(id + '/'));
  if (!group) return undefined;
  if (group.id === id) return group.title;
  return group.segments
    .slice(0, id.split('/').length)
    .map((s) => s.title)
    .join(' / ');
}
export function indexOf(catalog: Catalog) {
  const byId = new Map(catalog.notes.map((note) => [note.id, note]));
  const topicsById = new Map(catalog.topics.map((t) => [t.id, t]));
  const formerly = new Map(catalog.notes.flatMap((n) => n.former.map((id) => [id, n.id] as const)));
  const category = new Map(
    catalog.topics.flatMap((t) => t.groups.map((g) => [groupLink(t.id, g.id), g.title] as const)),
  );
  const pathLabel = (note: Note) => {
    const name = topicsById.get(note.topic)?.title;
    return [name, note.group ? category.get(groupLink(note.topic, note.group)) : '']
      .filter(Boolean)
      .join(' › ');
  };
  return { ...catalog, byId, topicsById, formerly, pathLabel };
}
export type Library = ReturnType<typeof indexOf>;
export function typeLabel(kind: Kind, t: Translate) {
  return {
    reference: t('Reference', '參考資料', '参考资料'),
    concept: t('Concept', '概念', '概念'),
    'how-to': t('How-to', '操作指南', '操作指南'),
    tutorial: t('Tutorial', '教學', '教程'),
    lab: t('Lab', '實驗', '实验'),
  }[kind];
}
