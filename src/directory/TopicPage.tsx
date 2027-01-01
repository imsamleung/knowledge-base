import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import { useLanguage, useLibrary } from '../useLibrary';
import { Page, More, Label, highlight } from '../ui/Shared';
import { useList, Filter, NoMatch } from './useList';
import { useCurrentGroup } from './useCurrentGroup';
import { Icon } from '../ui/Icon';
import { matchesFilter, matchingMetadata, noteText } from '../core/search';
import { categoryLabel, groupLink, isQuick, topicSize, typeLabel, type Note } from '../core/model';

function matchDetail(note: Note, group: string, query: string) {
  const title = group + ' ' + note.title;
  if (!query || matchesFilter(title, query)) return null;
  const extra = matchingMetadata(note, query, title + ' ' + note.summary);
  const detail = [note.summary, extra].filter(Boolean).join(' · ');
  return detail && <p>{highlight(detail, query)}</p>;
}

export default function TopicPage({ topicId }: { topicId: string }) {
  const ui = useLanguage();
  const { topicsById, byId } = useLibrary();
  const topic = topicsById.get(topicId)!;
  const state = useList();
  const links = useBrokenLinks();
  links.collectAnchor('references');
  const { category } = state.values;
  const jump = !state.term && !state.quick && !category && topic.groups.length >= 2;
  const current = useCurrentGroup(topic, jump);
  const total = topicSize(topic);
  const categories = new Map<string, string>();
  if (total > 6 && topic.groups.length > 1) {
    for (const group of topic.groups) {
      const trail: string[] = [];
      for (const part of group.segments) {
        trail.push(part.title);
        categories.set(part.id, trail.join(' / '));
      }
    }
  }
  const showPicker = categories.size > 0 && (!category || categories.has(category));
  const selected =
    category && (categoryLabel(topic, category) ?? ui.t('Unknown category', '未知分類', '未知分类'));
  const groups = topic.groups.flatMap((group) => {
    links.collectAnchor(groupLink(topicId, group.id));
    if (category && group.id !== category && !group.id.startsWith(category + '/')) return [];
    const items = group.ids
      .map((id) => byId.get(id)!)
      .filter(
        (note) =>
          (!state.quick || isQuick(note)) &&
          matchesFilter(group.title + ' ' + noteText(note), state.term),
      );
    return items.length ? [{ ...group, items }] : [];
  });
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const showQuick =
    state.quick ||
    (groups.some((g) => g.items.some(isQuick)) &&
      groups.some((g) => g.items.some((note) => !isQuick(note))));
  const sections = groups.map((group) => {
    const id = groupLink(topicId, group.id);
    return (
      <a key={id} href={'#' + id} aria-current={current === id ? 'location' : undefined}>
        {group.id ? group.title : ui.t('Overview', '概覽', '概览')}
        <span>{group.items.length}</span>
      </a>
    );
  });
  const jumpLabel = ui.t('Jump to section', '跳至分類', '跳至分类');
  return (
    <Page id="references" title={topic.title} actions={<More href="/topics/">{ui.allTopics}</More>}>
      <div className="directory">
        <div className="topic-tools">
          <Filter
            state={state}
            count={count === total ? ui.noteCount(total) : count + ' / ' + ui.noteCount(total)}
            total={total}
            placeholder={ui.t('Find notes', '標題或關鍵字', '标题或关键词')}
          />
          {showPicker && (
            <select
              aria-label={ui.t('Filter by category', '按分類篩選', '按分类筛选')}
              value={category}
              onChange={(event) => state.update({ category: event.target.value })}
            >
              <option value="">{ui.t('All categories', '所有分類', '所有分类')}</option>
              {Array.from(categories, ([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          )}
          <div className="filters">
            {selected && !showPicker && (
              <button
                aria-label={
                  ui.t('Remove category filter', '移除分類篩選', '移除分类筛选') + ' · ' + selected
                }
                onClick={() => {
                  state.update({ category: '' });
                  state.focusFilter();
                }}
              >
                <span>{selected}</span> ×
              </button>
            )}
            {showQuick && (
              <button
                aria-pressed={state.quick}
                onClick={(event) => {
                  state.setQuick(!state.quick);
                  state.update({});
                  state.focusFilter(event.currentTarget);
                }}
              >
                <Icon name="book" size={16} />
                {ui.quick}
              </button>
            )}
          </div>
          {jump && (
            <details
              className={'jump-menu' + (groups.length <= 8 ? ' wide-jump' : '')}
              onKeyDown={(event) => {
                if (event.key !== 'Escape' || !event.currentTarget.open) return;
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus();
              }}
            >
              <summary aria-label={jumpLabel}>
                {ui.t('Jump to', '跳至分類', '跳至分类')}
                <Icon name="down" size={16} />
              </summary>
              <nav
                aria-label={jumpLabel}
                onClick={(event) => event.currentTarget.parentElement?.removeAttribute('open')}
              >
                {sections}
              </nav>
            </details>
          )}
        </div>
        <div className="directory-grid">
          <div className="group-list">
            {!count && <NoMatch state={state} />}
            {groups.map((group) => (
              <section
                className="note-group"
                key={group.id}
                id={groupLink(topic.id, group.id)}
                tabIndex={-1}
              >
                {group.id && (
                  <h2>
                    <span>{highlight(group.title, state.term)}</span>
                    <small>{group.items.length}</small>
                  </h2>
                )}
                <ul>
                  {group.items.map((note) => (
                    <li key={note.id}>
                      <Link to={note.href}>
                        <Label note={note} query={state.term} />
                        <small className="note-kind">{typeLabel(note.kind, ui.t)}</small>
                      </Link>
                      {matchDetail(note, group.title, state.term)}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {jump && groups.length <= 8 && (
            <nav className="rail" aria-label={jumpLabel}>
              <strong>{jumpLabel}</strong>
              {sections}
            </nav>
          )}
        </div>
      </div>
    </Page>
  );
}
