import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import { useLanguage, useLibrary } from '../useLibrary';
import { Page, More, Label } from '../ui/Shared';
import { useList, Filter, NoMatch } from './useList';
import { matchesFilter, noteText } from '../core/search';
import { categoryLabel, groupLink, isQuick, topicSize, typeLabel } from '../core/model';

export default function TopicPage({ topicId }: { topicId: string }) {
  const ui = useLanguage();
  const { topicsById, byId } = useLibrary();
  const topic = topicsById.get(topicId)!;
  const state = useList();
  const links = useBrokenLinks();
  links.collectAnchor('references');
  const { category } = state.values;
  const jump = !state.term && !state.quick && !category && topic.groups.length >= 2;
  const total = topicSize(topic);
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
  const sections = groups.map((group) => (
    <a key={group.id} href={'#' + groupLink(topicId, group.id)}>
      {group.title}
      <span>{group.items.length}</span>
    </a>
  ));
  const jumpLabel = ui.t('Jump to section', '跳至分類', '跳至分类');
  return (
    <Page title={topic.title} actions={<More href="/topics/">{ui.allTopics}</More>}>
      <div className="directory" id="references">
        <Filter state={state} count={count + ' / ' + ui.noteCount(total)} total={total} />
        <div className="filters">
          {selected && (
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
            <summary>{jumpLabel}</summary>
            <nav onClick={(event) => event.currentTarget.parentElement?.removeAttribute('open')}>
              {sections}
            </nav>
          </details>
        )}
        <div className="directory-grid">
          <div>
            {!count && <NoMatch state={state} />}
            {groups.map((group) => (
              <section className="note-group" key={group.id} id={groupLink(topic.id, group.id)}>
                {(group.id || groups.length > 1) && (
                  <h2>
                    {group.title} <small>{group.items.length}</small>
                  </h2>
                )}
                <ul>
                  {group.items.map((note) => (
                    <li key={note.id}>
                      <Link to={note.href}>
                        <Label note={note} />
                        <small>{typeLabel(note.kind, ui.t)}</small>
                      </Link>
                      {state.term && !matchesFilter(note.title, state.term) && (
                        <p>{[note.summary, ...note.keywords].join(' · ')}</p>
                      )}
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
