export const historyLimit = 50;
export type Collection = 'bookmarks' | 'history';
export type Lists = {
  version: 2;
  bookmarks: string[];
  history: string[];
  visitedAt?: Record<string, number>;
};
type Snapshot = { data: Lists; issue?: 'read' | 'format' | 'write' | 'conflict' };
type Change = (current: Lists) => Lists;
export const initial: Snapshot = { data: { version: 2, bookmarks: [], history: [] } };

export function withVisits(data: Lists, ids: string[], timestamps = data.visitedAt ?? {}): Lists {
  const history = Array.from(new Set(ids)).slice(0, historyLimit);
  const times = history.filter((id) => Object.hasOwn(timestamps, id)).map((id) => [id, timestamps[id]]);
  return {
    version: 2,
    bookmarks: data.bookmarks,
    history,
    ...(times.length ? { visitedAt: Object.fromEntries(times) } : {}),
  };
}
export function parseLists(text: string, former: Map<string, string> = new Map()): Lists {
  const value = JSON.parse(text);
  if (!value || value.version !== 2) throw Error('Unknown list version');
  function ids(list: unknown) {
    if (
      !Array.isArray(list) ||
      !list.every((item) => typeof item === 'string' && item.trim() && !/\p{Cc}/u.test(item))
    )
      throw Error('Invalid list');
    return [...new Set<string>(list.map((id) => former.get(id) ?? id))];
  }
  const stamps = new Map<string, number>();
  if (value.visitedAt !== undefined) {
    if (!value.visitedAt || typeof value.visitedAt !== 'object' || Array.isArray(value.visitedAt))
      throw Error('Invalid times');
    for (const [id, time] of Object.entries(value.visitedAt)) {
      if (
        typeof time !== 'number' ||
        !Number.isSafeInteger(time) ||
        time < 0 ||
        Number.isNaN(new Date(time).valueOf())
      )
        throw Error('Invalid timestamp');
      const key = former.get(id) ?? id;
      stamps.set(key, Math.max(time, stamps.get(key) ?? 0));
    }
  }
  return withVisits(
    { version: 2, bookmarks: ids(value.bookmarks), history: [] },
    ids(value.history),
    Object.fromEntries(stamps),
  );
}
export function visit(id: string, now: number): Change {
  return (data) => withVisits(data, [id, ...data.history], { ...data.visitedAt, [id]: now });
}
export function remove(list: Collection, id?: string): Change {
  return (data) => {
    const kept = id ? data[list].filter((key) => key !== id) : [];
    return list === 'history' ? withVisits(data, kept) : { ...data, bookmarks: kept };
  };
}
export function setBookmark(id: string, enabled: boolean): Change {
  return (data) =>
    enabled
      ? data.bookmarks.includes(id)
        ? data
        : { ...data, bookmarks: [id, ...data.bookmarks] }
      : remove('bookmarks', id)(data);
}
export function restore(list: Collection, before: Lists, id?: string): Change {
  return (current) => {
    const ids = [...current[list]];
    if (list === 'history') {
      // A different tab may have visited notes since the removal. Keep those
      // visits at the front before applying the history limit.
      if (!id) ids.push(...before.history);
      else if (before.history.includes(id) && !ids.includes(id)) {
        const older = new Set(before.history.slice(before.history.indexOf(id) + 1));
        const next = ids.findIndex(
          (key) => older.has(key) && current.visitedAt?.[key] === before.visitedAt?.[key],
        );
        ids.splice(next < 0 ? ids.length : next, 0, id);
      }
      return withVisits(current, ids, { ...before.visitedAt, ...current.visitedAt });
    }
    for (const [at, key] of before[list].entries()) {
      if ((!id || id === key) && !ids.includes(key)) ids.splice(at, 0, key);
    }
    return { ...current, bookmarks: ids };
  };
}
export function exportLists({ version, bookmarks, history }: Lists) {
  return JSON.stringify({ version, bookmarks, history }, null, 2) + '\n';
}
export function mergeLists(incoming: Lists): Change {
  return (data) =>
    withVisits({ ...data, bookmarks: [...new Set([...data.bookmarks, ...incoming.bookmarks])] }, [
      ...data.history,
      ...incoming.history,
    ]);
}

// Read before every change. Pending edits never replace a different baseline.
export function createStore(
  key: string,
  former: Map<string, string>,
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
) {
  let current = initial;
  let baseline: string | null | undefined;
  let pending = false;
  const listeners = new Set<() => void>();
  function update(next: Snapshot) {
    current = next;
    listeners.forEach((listener) => listener());
  }
  function read() {
    let raw: string | null;
    try {
      raw = storage().getItem(key);
    } catch {
      return { issue: 'read' as const };
    }
    try {
      return { raw, data: raw === null ? initial.data : parseLists(raw, former) };
    } catch {
      return { raw, issue: 'format' as const };
    }
  }
  function refresh() {
    const stored = read();
    if (pending) {
      if (stored.issue || baseline !== stored.raw)
        update({ ...current, issue: stored.issue ?? 'conflict' });
      return;
    }
    baseline = stored.raw;
    update({ data: stored.data ?? current.data, issue: stored.issue });
  }
  function change(fn: Change) {
    const stored = read();
    const data = fn(pending ? current.data : (stored.data ?? current.data));
    if (!pending) baseline = stored.raw;
    pending = true;
    if (stored.issue) return update({ data, issue: stored.issue });
    if (stored.raw !== baseline) return update({ data, issue: 'conflict' });
    const raw = JSON.stringify(data);
    try {
      storage().setItem(key, raw);
    } catch {
      return update({ data, issue: 'write' });
    }
    pending = false;
    baseline = raw;
    update({ data });
  }
  return {
    refresh,
    change,
    get: () => current,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
