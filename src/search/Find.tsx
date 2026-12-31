import { useEffect, useId, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLanguage, useLibrary } from '../useLibrary';
import { makeSearch, validIndex } from '../core/search';
import type { Library, Note } from '../core/model';
import { useSession } from '../reading/Session';
import { Icon } from '../ui/Icon';
import { Label } from '../ui/Shared';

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
  const list = useId();
  const [value, setValue] = useState('');
  const [query, setQuery] = useState('');
  const [rank, setRank] = useState<Rank>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [open, setOpen] = useState(modal);
  const [topic, setTopic] = useState('');
  const [selected, select] = useState(-1);
  const typing = useRef(false);
  const term = query.trim();
  const active = modal || open;
  const load = active && !!term && notes.length > 0;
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
      select(-1);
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
      select(-1);
    }
  }
  function update(next: string) {
    setValue(next);
    if (!typing.current) setQuery(next);
    select(-1);
    setOpen(true);
  }
  const { hits, corrected } = term && rank ? rank(term, topic) : { hits: [], corrected: '' };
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
  const suggestions = term ? [] : [...recent(data.history), ...recent(data.bookmarks)];
  const shortcuts = [
    ['/topics/', ui.allTopics],
    ['/bookmarks/', ui.bookmarks],
    ['/history/', ui.history],
  ];
  const size = term ? hits.length : suggestions.length + shortcuts.length;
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
    onMouseMove: () => choose(i),
  });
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
          aria-activedescendant={
            active && selected >= 0 && selected < size ? list + '-' + selected : undefined
          }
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
              document.getElementById(list + '-' + Math.max(0, selected))?.click();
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
        <div className="suggestions">
          {term && topics.length > 1 && (
            <select
              value={topic}
              aria-label={ui.topics}
              onChange={(event) => {
                setTopic(event.target.value);
                select(-1);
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
            {!term &&
              suggestions.map((note, i) => (
                <Link key={note.id} to={note.href} {...choice(i)}>
                  <Icon name="note" />
                  <Label note={note} />
                </Link>
              ))}
            {!term &&
              shortcuts.map(([href, label], i) => (
                <Link key={href} to={href} {...choice(i + suggestions.length)}>
                  <Icon name={i === 0 ? 'layers' : i === 1 ? 'bookmark' : 'history'} />
                  {label}
                  <Icon name="arrow" size={15} />
                </Link>
              ))}
            {hits.map(({ note, anchor, section, summary }, i) => (
              <Link
                className="result"
                key={note.id}
                to={note.href + (anchor ? '#' + anchor : '')}
                {...choice(i)}
              >
                <small>{pathLabel(note)}</small>
                <strong>
                  <Label note={note} />
                  {section && ' › ' + section}
                </strong>
                {!!summary && <span>{summary}</span>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
