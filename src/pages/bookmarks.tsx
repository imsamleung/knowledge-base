import Link from '@docusaurus/Link';
import { useState } from 'react';
import { useLanguage, useLibrary } from '../useLibrary';
import { Page, EmptyList, Label, highlight } from '../ui/Shared';
import { Filter, NoMatch, useList } from '../directory/useList';
import Backup, { UnavailableItems } from '../reading/Backup';
import { Remove } from '../reading/Remove';
import { useSession, StorageWarning } from '../reading/Session';
import { noteText, matchesFilter } from '../core/search';
import type { Note } from '../core/model';

export default function Bookmarks() {
  const ui = useLanguage();
  const { data } = useSession();
  const { byId, topics, topicsById } = useLibrary();
  const state = useList(true);
  const { category, tags, order, limit } = state.values;
  const [expanded, setExpanded] = useState(false);
  const all = data.bookmarks.map((id) => byId.get(id)).filter((n): n is Note => !!n);
  const available = new Set(all.map((n) => n.topic));
  const scoped = all.filter((n) => !category || category === n.topic);
  const names = [...new Set([...tags, ...scoped.flatMap((n) => n.tags)])];
  const notes = scoped.filter(
    (note) =>
      tags.every((tag) => note.tags.includes(tag)) &&
      matchesFilter(noteText(note) + ' ' + topicsById.get(note.topic)?.title, state.term),
  );
  if (order === 'title') notes.sort((a, b) => a.title.localeCompare(b.title, ui.locale));
  function toggle(tag: string) {
    state.update({ tags: tags.includes(tag) ? tags.filter((v) => v !== tag) : [...tags, tag] });
  }
  return (
    <Page title={ui.bookmarks} actions={<Backup />}>
      <StorageWarning />
      <UnavailableItems list="bookmarks" count={data.bookmarks.length - all.length} />
      {!data.bookmarks.length && (
        <EmptyList
          icon="bookmark"
          title={ui.t('No bookmarks yet', '暫時未有收藏', '暂无收藏')}
          detail={ui.t(
            'Use the bookmark beside a note title to save it here.',
            '按筆記標題旁的書籤，便可在這裏重閱。',
            '点击笔记标题旁的书签，即可在这里重新阅读。',
          )}
        />
      )}
      {all.length > 0 && (
        <>
          <Filter
            state={state}
            total={all.length}
            count={notes.length}
            placeholder={ui.t('Title, keyword or tag', '標題、關鍵字或標籤', '标题、关键词或标签')}
            always
          />
          <div className="filters">
            {(available.size > 1 || category) && (
              <select
                value={category}
                aria-label={ui.topics}
                onChange={(e) => state.update({ category: e.target.value, tags: [] })}
              >
                <option value="">{ui.allTopics}</option>
                {topics
                  .filter((item) => available.has(item.id) || item.id === category)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
              </select>
            )}
            <select
              aria-label={ui.t('Sort', '排序', '排序')}
              value={order}
              onChange={(e) => state.update({ order: e.target.value === 'title' ? 'title' : 'recent' })}
            >
              <option value="recent">{ui.t('Recently saved', '最近收藏', '最近收藏')}</option>
              <option value="title">{ui.t('Title A–Z', '標題 A–Z', '标题 A–Z')}</option>
            </select>
            {(category || tags.length > 0 || state.term) && (
              <button type="button" onClick={state.reset}>
                {ui.reset}
              </button>
            )}
          </div>
          {!!names.length && (
            <div className="filters tags">
              {names
                .filter((_, i) => i < 6 || expanded || tags.includes(names[i]))
                .map((tag) => {
                  const count = notes.filter((n) => n.tags.includes(tag)).length;
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={tags.includes(tag)}
                      onClick={() => toggle(tag)}
                    >
                      {tags.includes(tag) ? '✓ ' : ''}
                      {tag} <small>{count}</small>
                    </button>
                  );
                })}
              {names.length > 6 && (
                <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                  {expanded
                    ? ui.t('Show fewer', '收起', '收起')
                    : ui.t('All tags', '所有標籤', '所有标签')}
                </button>
              )}
            </div>
          )}
          {!notes.length ? (
            <NoMatch state={state} />
          ) : (
            <ul className="saved-grid">
              {notes.slice(0, limit).map((note) => (
                <li className="saved-card" key={note.id} data-entry={note.id}>
                  <small>{topicsById.get(note.topic)?.title}</small>
                  <Remove list="bookmarks" note={note} />
                  <h2>
                    <Link to={note.href}>
                      <Label note={note} query={state.term} />
                    </Link>
                  </h2>
                  <p>{highlight(note.summary, state.term)}</p>
                  <div className="filters tags">
                    {note.tags.map((tag) => (
                      <button
                        type="button"
                        key={tag}
                        aria-pressed={tags.includes(tag)}
                        onClick={() => toggle(tag)}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {notes.length > limit && (
            <button type="button" className="button load-more" onClick={state.more}>
              {ui.t('Show more', '顯示更多', '显示更多')}
            </button>
          )}
        </>
      )}
    </Page>
  );
}
