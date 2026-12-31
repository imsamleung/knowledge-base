import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useLocation } from '@docusaurus/router';
import Link from '@docusaurus/Link';
import site from '../../site.json';
import { createStore, initial, remove, restore, type Collection } from '../core/personal';
import { useLanguage, useLibrary } from '../useLibrary';
import { Icon } from '../ui/Icon';

type Store = ReturnType<typeof createStore>;
type Undo = { run: () => void; path: string; message: string; list: Collection; target?: string };
type Controls = {
  store: Store;
  discard: (list: Collection, id?: string) => void;
  notify: (text: string) => void;
};
const Context = createContext<Controls | null>(null);
export function useSession() {
  const controls = useContext(Context);
  if (!controls) throw Error('Missing reading session');
  const { store } = controls;
  const snapshot = useSyncExternalStore(store.subscribe, store.get, () => initial);
  return { ...controls, ...snapshot, change: store.change };
}
const storageKey = site.storage + '-v1';

export function Session({ children }: { children: ReactNode }) {
  const { formerly } = useLibrary();
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const store = useMemo(() => createStore(storageKey, formerly, () => window.localStorage), [formerly]);
  const [undo, setUndo] = useState<Undo>();
  const [toast, setToast] = useState<{ text: string }>();
  useEffect(() => {
    setUndo(undefined);
  }, [pathname]);
  useEffect(() => {
    store.refresh();
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === storageKey) store.refresh();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', store.refresh);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', store.refresh);
    };
  }, [store]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(undefined), 2400);
    return () => clearTimeout(timer);
  }, [toast]);
  const controls = useMemo<Controls>(
    () => ({
      store,
      notify(text) {
        setToast({ text });
      },
      discard(list, id) {
        const before = store.get().data;
        store.change(remove(list, id));
        setToast(undefined);
        setUndo({
          path: pathname,
          list,
          target: id,
          run: () => store.change(restore(list, before, id)),
          message: !id
            ? t('History cleared', '已清除紀錄', '已清除记录')
            : list === 'history'
              ? t('Visit removed', '已移除紀錄', '已移除记录')
              : t('Bookmark removed', '已移除收藏', '已移除收藏'),
        });
      },
    }),
    [store, pathname, t],
  );
  return (
    <Context.Provider value={controls}>
      {children}
      <div className="feedback">
        {toast && (
          <span className="toast" role="status">
            {toast.text}
          </span>
        )}
        {undo && undo.path === pathname && <UndoNotice item={undo} close={() => setUndo(undefined)} />}
      </div>
    </Context.Provider>
  );
}

function UndoNotice({ item, close }: { item: Undo; close: () => void }) {
  const { t } = useLanguage();
  const { data } = useSession();
  const [remaining, setRemaining] = useState(5000);
  const [paused, setPaused] = useState(false);
  const left = useRef(5000);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    // A new save, backup import or another tab can already have restored it.
    if (item.target && data[item.list].includes(item.target)) closeRef.current();
  }, [data, item]);
  useEffect(() => {
    left.current = 5000;
    setRemaining(5000);
  }, [item]);
  function undo() {
    item.run();
    closeRef.current();
    requestAnimationFrame(() => {
      const row = Array.from(document.querySelectorAll<HTMLElement>('[data-entry]')).find(
        (el) => el.dataset.entry === item.target,
      );
      (
        row?.querySelector<HTMLElement>('a') ??
        document.querySelector<HTMLElement>('.note-actions .bookmark') ??
        document.querySelector<HTMLElement>('main h1')
      )?.focus();
    });
  }
  useEffect(() => {
    if (paused) return;
    const deadline = performance.now() + left.current;
    const tick = () => {
      left.current = Math.max(0, deadline - performance.now());
      setRemaining(left.current);
      if (!left.current) closeRef.current();
    };
    const id = window.setInterval(tick, 80);
    return () => window.clearInterval(id);
  }, [item, paused]);
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === 'z' &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey &&
        !(event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]') &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [item]);
  return (
    <div className="toast undo">
      <span role="status">{item.message}</span>
      <button
        type="button"
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onClick={undo}
      >
        <Icon name="undo" size={16} />
        {t('Undo', '復原', '撤销')}
        <span
          aria-hidden="true"
          className="timer"
          style={{
            background: 'conic-gradient(var(--accent) ' + remaining / 50 + '%, var(--border-subtle) 0)',
          }}
        >
          <span>{Math.ceil(remaining / 1000)}</span>
        </span>
      </button>
    </div>
  );
}

export function StorageWarning() {
  const { issue } = useSession();
  const { t, bookmarks } = useLanguage();
  if (!issue) return null;
  return (
    <p className="warning" role="alert">
      {t(
        'Storage unavailable or changed. Edits are temporary. Export a copy before leaving.',
        '儲存空間無法使用或資料已變更。改動只會暫存，離開前請匯出備份。',
        '存储空间不可用或数据已更改。改动只会暂存，离开前请导出备份。',
      )}{' '}
      <Link to="/bookmarks/">{bookmarks}</Link>
    </p>
  );
}
