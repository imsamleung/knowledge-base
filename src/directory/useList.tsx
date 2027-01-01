import { useCallback, useEffect, useRef, useState } from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import { useHistory, useLocation } from '@docusaurus/router';
import { useLanguage } from '../useLibrary';
import { Icon } from '../ui/Icon';
import { Empty } from '../ui/Shared';

type Options = { q: string; category: string; tags: string[]; order: 'recent' | 'title'; limit: number };
type Snapshot = { values: Options; top: number; href: string };
const returns = new Map<string, Snapshot>();
const page = 24;
const defaults: Options = { q: '', category: '', tags: [], order: 'recent', limit: page };

function publicFilters(search: string) {
  const query = new URLSearchParams(search);
  return { ...defaults, q: query.get('q') || '', category: query.get('category') || '' };
}

export function useList(personal = false) {
  const hydrated = useIsBrowser();
  const history = useHistory();
  const location = useLocation();
  const key = () => location.pathname + '@' + (history.location.key || 'initial');
  const saved = useRef(returns.get(key())).current;
  const [values, setValues] = useState<Options>(
    () => saved?.values ?? (personal ? defaults : publicFilters(location.search)),
  );
  const [term, setTerm] = useState(values.q);
  const [pressing, setPressing] = useState(false);
  const [quick, setQuick] = useState(location.hash === '#references');
  const previous = useRef(values);
  useEffect(() => {
    setQuick(location.hash === '#references');
  }, [location.hash]);
  useEffect(() => {
    // A link to the same directory or browser Back can change just the query.
    if (personal) return;
    const next = publicFilters(location.search);
    if (next.q !== previous.current.q || next.category !== previous.current.category) {
      previous.current = next;
      setValues(next);
    }
  }, [location.search, personal]);
  useEffect(() => {
    if (!personal) return;
    const hold = (event: PointerEvent) => {
      if ((event.target as Element)?.closest?.('main [data-entry]')) setPressing(true);
    };
    const release = () => setPressing(false);
    window.addEventListener('pointerdown', hold, true);
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerdown', hold, true);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      window.removeEventListener('blur', release);
    };
  }, [personal]);
  useEffect(() => {
    if (!personal || values.q === term) {
      setTerm(values.q);
      return;
    }
    // Keep the card under the pointer until the reader finishes the gesture.
    if (pressing) return;
    const id = window.setTimeout(() => setTerm(values.q), 150);
    return () => window.clearTimeout(id);
  }, [values.q, personal, term, pressing]);
  const syncUrl = useCallback(() => {
    if (personal || previous.current === values || history.location.pathname !== location.pathname)
      return;
    previous.current = values;
    const query = new URLSearchParams(history.location.search);
    for (const name of ['category', 'q'] as const) {
      if (values[name]) query.set(name, values[name]);
      else query.delete(name);
    }
    const search = query.toString();
    const hash = quick ? '#references' : '';
    if (search !== history.location.search.slice(1) || hash !== history.location.hash)
      history.replace({ pathname: location.pathname, search: search ? '?' + search : '', hash });
  }, [values, quick, personal, history, location.pathname]);
  useEffect(() => {
    if (personal || previous.current === values) return;
    const timer = window.setTimeout(syncUrl, 150);
    return () => clearTimeout(timer);
  }, [values, personal, syncUrl]);
  useEffect(() => {
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      const target = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href]')).find(
        (link) => link.href === saved.href,
      );
      window.scrollTo({ top: saved.top, behavior: 'instant' });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [saved]);
  useEffect(() => {
    const remember = (event: MouseEvent) => {
      const link = (event.target as Element)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      // Save pending edits before navigation cancels the debounce timer.
      syncUrl();
      if (!link.closest('main') || link.pathname === window.location.pathname) return;
      const entry = key();
      returns.delete(entry);
      returns.set(entry, { values, top: window.scrollY, href: link.href });
      if (returns.size > 30) returns.delete(returns.keys().next().value!);
    };
    document.addEventListener('click', remember, true);
    return () => document.removeEventListener('click', remember, true);
  }, [values, history, location.pathname, syncUrl]);
  function update(next: Partial<Options>) {
    setValues((current) => ({ ...current, limit: page, ...next }));
    if (next.q !== undefined && (!personal || !next.q)) setTerm(next.q);
    if (personal && next.q === undefined) setTerm(values.q);
  }
  function focusFilter(previousControl?: HTMLElement) {
    requestAnimationFrame(() => {
      if (previousControl?.isConnected) return;
      (
        document.querySelector<HTMLElement>('main .filter input') ??
        document.querySelector<HTMLElement>('main h1')
      )?.focus();
    });
  }
  function reset() {
    update(defaults);
    focusFilter();
  }
  // Static HTML has no query string or fragment. Apply the URL only after
  // React has attached to the same list that the server rendered.
  return {
    values: hydrated ? values : defaults,
    term: !hydrated ? '' : personal ? term : values.q,
    quick: hydrated && quick,
    setQuick,
    personal,
    update,
    reset,
    focusFilter,
    more: () => update({ limit: values.limit + page }),
  };
}
export type ListState = ReturnType<typeof useList>;

export function Filter({
  state,
  total,
  count,
  placeholder,
  always = false,
}: {
  state: ListState;
  total: number;
  count: number | string;
  placeholder?: string;
  always?: boolean;
}) {
  const ui = useLanguage();
  if (!always && total <= 6 && !state.values.q && !state.values.category) return null;
  const label = ui.t('Filter', '篩選', '筛选');
  return (
    <div className="filter">
      <label className="filter-box">
        <Icon name="search" />
        <input
          data-personal-filter={state.personal ? '' : undefined}
          value={state.values.q}
          placeholder={placeholder ?? label + '…'}
          aria-label={label}
          type="search"
          onChange={(e) => state.update({ q: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
              state.update({ q: '' });
              state.focusFilter(e.currentTarget);
            }
          }}
        />
        {state.values.q && (
          <button
            type="button"
            className="icon-button"
            aria-label={ui.clear}
            onClick={() => {
              state.update({ q: '' });
              state.focusFilter();
            }}
          >
            <Icon name="close" />
          </button>
        )}
      </label>
      <span className="count" role="status">
        {typeof count === 'number' ? count + ' / ' + total : count}
      </span>
    </div>
  );
}

export function NoMatch({ state }: { state: ListState }) {
  const ui = useLanguage();
  return (
    <Empty icon="search" title={ui.noResults}>
      <button type="button" className="button" onClick={state.reset}>
        {ui.reset}
      </button>
    </Empty>
  );
}
