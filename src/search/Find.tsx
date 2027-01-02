import { useEffect, useId, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLanguage, useLibrary } from '../useLibrary';
import { makeSearch, matchingMetadata, validIndex } from '../core/search';
import { typeLabel, type Library, type Note } from '../core/model';
import { useSession } from '../reading/Session';
import { Icon } from '../ui/Icon';
import { highlight, Label } from '../ui/Shared';

type Rank = ReturnType<typeof makeSearch>;
const indexes = new Map<string, Promise<Rank>>();
function request(url: string, library: Library) {
  const ready = indexes.get(url);
  if (ready) return ready;
  const pending = fetch(url)
    .then(async (response) => {
      if (!response.ok) throw Error('Search request failed');
      const data: unknown = await response.json();
      if (!validIndex(data, library)) throw Error('Search index is incomplete');
      return makeSearch(library, data);
    })
    .catch((error) => {
      indexes.delete(url);
      throw error;
    });
  indexes.set(url, pending);
  return pending;
}

export function Find({ close }: { close?: () => void }) {
  const modal = !!close;
  const ui = useLanguage();
  const { t } = ui;
  const library = useLibrary();
  const { topics, notes, byId, pathLabel } = library;
  const { data } = useSession();
  const { pathname, hash } = useLocation();
  const base = useBaseUrl('/');
  const url = useBaseUrl('/search/' + ui.locale + '.json');
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useId();
  const [value, setValue] = useState('');
  const [query, setQuery] = useState('');
  const [rank, setRank] = useState<Rank>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [open, setOpen] = useState(modal);
  const [topic, setTopic] = useState('');
  const [cursor, select] = useState(0);
  const typing = useRef(false);
  const term = query.trim();
  const active = modal || open;
  const load = active && !!term && notes.length > 0;
  useEffect(() => {
    if (active) panel.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [active, term, topic, rank]);
  useEffect(() => {
    if (!load || rank) return;
    let subscribed = true;
    setFailed(false);
    request(url, library).then(
      (search) => {
        if (subscribed) setRank(() => search);
      },
      () => {
        if (subscribed) setFailed(true);
      },
    );
    return () => {
      subscribed = false;
    };
  }, [load, url, library, rank, attempt]);
  useEffect(() => {
    if (!modal && hash === '#search') input.current?.focus();
  }, [modal, hash]);
  useEffect(() => {
    if (modal || !open) return;
    const outside = (event: Event) => {
      // In-flow suggestions must stay put until the pressed link receives its click.
      const target = event.target;
      if (!(target instanceof Element) || container.current?.contains(target)) return;
      if (event.type === 'focusin') {
        if (!target.matches(':focus-visible')) return;
        // On short screens closing the results moves the next link up by a whole panel.
        if (target.closest('main'))
          requestAnimationFrame(() => {
            if (document.activeElement === target) target.scrollIntoView({ block: 'nearest' });
          });
      }
      setOpen(false);
      select(0);
    };
    document.addEventListener('click', outside, true);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('click', outside, true);
      document.removeEventListener('focusin', outside);
    };
  }, [modal, open]);
  function dismiss() {
    if (close) close();
    else {
      setOpen(false);
      select(0);
    }
  }
  function update(next: string) {
    setValue(next);
    if (!typing.current) setQuery(next);
    select(0);
    setOpen(true);
  }
  const { hits, corrected } = term && rank ? rank(term, topic) : { hits: [], corrected: '' };
  const words = corrected || term;
  const excluded = new Set<string>();
  function recent(ids: string[]) {
    const result: Note[] = [];
    for (const id of ids) {
      const note = byId.get(id);
      if (!note || excluded.has(id) || base + note.href.slice(1) === pathname) continue;
      result.push(note);
      excluded.add(id);
      if (result.length === 3) break;
    }
    return result;
  }
  const history = term ? [] : recent(data.history);
  const bookmarks = term ? [] : recent(data.bookmarks);
  const personalCount = history.length + bookmarks.length;
  const shortcuts = [
    ['/topics/', ui.allTopics],
    ['/bookmarks/', ui.bookmarks],
    ['/history/', ui.history],
  ];
  const size = term ? hits.length : personalCount + shortcuts.length;
  const selected = cursor < size ? cursor : 0;
  function choose(index: number, scroll = false) {
    select(index);
    if (scroll)
      requestAnimationFrame(() =>
        document.getElementById(list + '-' + index)?.scrollIntoView({ block: 'nearest' }),
      );
  }
  const choice = (i: number) => ({
    id: list + '-' + i,
    role: 'option',
    'aria-selected': i === selected,
    onClick: dismiss,
    onFocus: () => choose(i),
    onMouseMove: () => choose(i),
  });
  function savedMark(note: Note) {
    if (!data.bookmarks.includes(note.id)) return null;
    const label = t('Bookmarked', '已收藏', '已收藏');
    return (
      <span className="saved-mark" role="img" aria-label={label} title={label}>
        <Icon name="bookmark" solid size={15} />
      </span>
    );
  }
  function resultContext(note: Note, section: string, summary: string) {
    const path = pathLabel(note);
    const visible = [path, note.title, section, summary].join(' ');
    const extra = matchingMetadata(note, words, visible);
    return (
      <small>
        {savedMark(note)}
        {highlight(path, words)} · {typeLabel(note.kind, t)}
        {extra && <> · {highlight(extra, words)}</>}
      </small>
    );
  }
  function suggestions(title: string, items: Note[], icon: 'history' | 'note', offset: number) {
    if (!items.length) return null;
    return (
      <div role="group" aria-label={title}>
        <div className="result-heading" aria-hidden="true">
          {title}
        </div>
        {items.map((note, i) => (
          <Link key={note.id} to={note.href} {...choice(i + offset)}>
            <Icon name={icon} size={17} />
            <Label note={note} />
            {savedMark(note)}
          </Link>
        ))}
      </div>
    );
  }
  const goTo = t('Go to', '前往', '前往');
  const waiting = load && !rank && !failed;
  const status = !term
    ? ''
    : !notes.length
      ? ui.empty
      : failed
        ? t('Could not load the search index.', '未能載入搜尋索引。', '无法加载搜索索引。')
        : waiting
          ? t('Searching…', '搜尋中…', '正在搜索…')
          : !hits.length
            ? ui.noResults
            : t('Results', '搜尋結果', '搜索结果') + ' · ' + hits.length;
  return (
    <div
      ref={container}
      className={modal ? 'dialog-search' : 'home-search'}
      role="search"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || typing.current || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        if (!modal) input.current?.focus();
        dismiss();
      }}
    >
      <div className="query-box">
        <Icon name="search" size={22} />
        <input
          type="search"
          id={modal ? 'global-search' : 'search'}
          ref={input}
          autoComplete="off"
          spellCheck={false}
          value={value}
          placeholder={ui.copy.placeholder}
          aria-label={ui.search}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={active ? list : undefined}
          aria-expanded={active}
          aria-activedescendant={active && size ? list + '-' + selected : undefined}
          onChange={(event) => update(event.target.value)}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onCompositionStart={() => {
            typing.current = true;
          }}
          onCompositionEnd={(event) => {
            typing.current = false;
            update(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (typing.current || event.nativeEvent.isComposing) return;
            if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && size) {
              event.preventDefault();
              setOpen(true);
              choose(
                event.key === 'ArrowDown'
                  ? (selected + 1) % size
                  : selected < 1
                    ? size - 1
                    : selected - 1,
                true,
              );
            }
            if (event.key === 'Enter' && active && size) {
              event.preventDefault();
              document.getElementById(list + '-' + selected)?.click();
            }
          }}
        />
        {value ? (
          <button
            className="icon-button"
            aria-label={ui.clear}
            type="button"
            onClick={() => {
              update('');
              input.current?.focus();
            }}
          >
            <Icon name="close" />
          </button>
        ) : (
          !modal && <kbd>/</kbd>
        )}
        {modal && (
          <button className="dismiss" onClick={dismiss} aria-label={ui.close}>
            Esc
          </button>
        )}
      </div>
      {active && (
        <div className="suggestions" ref={panel}>
          {term && topics.length > 1 && (
            <select
              value={topic}
              aria-label={ui.topics}
              onChange={(event) => {
                setTopic(event.target.value);
                select(0);
              }}
            >
              <option value="">{ui.allTopics}</option>
              {topics.map((entry) => (
                <option value={entry.id} key={entry.id}>
                  {entry.title}
                </option>
              ))}
            </select>
          )}
          {corrected && (
            <p>
              {t('Showing results for', '以下是這個詞語的結果', '以下为该词的结果')}{' '}
              <strong>{corrected}</strong>
            </p>
          )}
          {term && (
            <p className="result-count" role="status">
              {status}
            </p>
          )}
          {term && failed && (
            <button className="button" onClick={() => retry(attempt + 1)}>
              {t('Retry', '重試', '重试')}
            </button>
          )}
          <div id={list} role="listbox" aria-label={ui.search} className="results">
            {!term && (
              <>
                {suggestions(ui.history, history, 'history', 0)}
                {suggestions(ui.bookmarks, bookmarks, 'note', history.length)}
                <div role="group" aria-label={goTo}>
                  {!!personalCount && (
                    <div className="result-heading" aria-hidden="true">
                      {goTo}
                    </div>
                  )}
                  {shortcuts.map(([href, label], i) => (
                    <Link key={href} to={href} {...choice(i + personalCount)}>
                      <Icon name={i === 0 ? 'layers' : i === 1 ? 'bookmark' : 'history'} />
                      {label}
                      <Icon name="arrow" size={15} />
                    </Link>
                  ))}
                </div>
              </>
            )}
            {hits.map(({ note, anchor, section, summary }, i) => (
              <Link
                className="result"
                key={note.id}
                to={note.href + (anchor ? '#' + anchor : '')}
                {...choice(i)}
              >
                {resultContext(note, section, summary)}
                <strong>
                  <Label note={note} query={words} />
                  {section && <span className="result-section"> › {highlight(section, words)}</span>}
                </strong>
                {!!summary && <span>{highlight(summary, words)}</span>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
