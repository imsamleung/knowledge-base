import Link from '@docusaurus/Link';
import { useEffect, useState } from 'react';
import { useLanguage, useLibrary } from '../useLibrary';
import { Page, EmptyList, Label } from '../ui/Shared';
import { Filter, NoMatch, useList } from '../directory/useList';
import { useSession, StorageWarning } from '../reading/Session';
import { Bookmark } from '../reading/Bookmark';
import { UnavailableItems } from '../reading/Backup';
import { Remove } from '../reading/Remove';
import { noteText, matchesFilter } from '../core/search';
import type { Note } from '../core/model';

function localDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
}

// Local days can be shorter or longer than 24 hours across a clock change.
function useCalendarDays() {
  const [now, setNow] = useState(() => new Date());
  const year = now.getFullYear(),
    month = now.getMonth(),
    day = now.getDate();
  useEffect(() => {
    const next = new Date(year, month, day + 1);
    const timer = window.setTimeout(() => setNow(new Date()), next.getTime() - Date.now());
    return () => clearTimeout(timer);
  }, [year, month, day]);
  return { today: localDate(now), yesterday: localDate(new Date(year, month, day - 1)) };
}

type Day = {
  label: string;
  relative: string;
  rows: Array<{ note: Note; time: string }>;
};

export default function History() {
  const ui = useLanguage();
  const { byId } = useLibrary();
  const { data, discard } = useSession();
  const state = useList(true);
  const { today, yesterday } = useCalendarDays();
  const days = new Map<string, Day>();
  const date = new Intl.DateTimeFormat(ui.locale, { dateStyle: 'long' });
  const clock = new Intl.DateTimeFormat(ui.locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const total = data.history.filter((id) => byId.has(id)).length;
  let count = 0;
  for (const id of data.history) {
    const note = byId.get(id);
    if (!note) continue;
    const at = data.visitedAt?.[id];
    const iso = at === undefined ? '' : localDate(new Date(at));
    const relative =
      iso === today
        ? ui.t('Today', '今天', '今天')
        : iso === yesterday
          ? ui.t('Yesterday', '昨天', '昨天')
          : '';
    const label = at === undefined ? ui.t('Earlier', '較早前', '更早') : date.format(at);
    const time = at === undefined ? '' : clock.format(at);
    if (!matchesFilter([noteText(note), label, relative, iso, time].join(' '), state.term)) continue;
    const group = days.get(iso) ?? { label, relative, rows: [] };
    group.rows.push({ note, time });
    days.set(iso, group);
    count++;
  }
  const clear = total > 0 && !state.values.q && !state.term;
  return (
    <Page
      title={ui.history}
      narrow
      actions={
        clear && (
          <button
            type="button"
            className="button"
            onClick={() => {
              discard('history');
              requestAnimationFrame(() => document.querySelector<HTMLElement>('main h1')?.focus());
            }}
          >
            {ui.t('Clear history', '清除紀錄', '清除记录')}
          </button>
        )
      }
    >
      <StorageWarning />
      <UnavailableItems list="history" count={data.history.length - total} />
      {!data.history.length && (
        <EmptyList
          icon="history"
          title={ui.t('No recent notes', '暫時未有瀏覽紀錄', '暂无浏览记录')}
          detail={ui.t(
            'The last 50 notes you open in this browser will appear here.',
            '這裏會列出你用此瀏覽器開啟的最近 50 篇筆記。',
            '这里会列出你在此浏览器中打开的最近 50 篇笔记。',
          )}
        />
      )}
      {total > 0 && (
        <>
          <Filter
            state={state}
            total={total}
            count={count}
            placeholder={ui.t('Title, tag or date', '標題、標籤或日期', '标题、标签或日期')}
            always
          />
          {!count && <NoMatch state={state} />}
          {[...days].map(([iso, { relative, label, rows }]) => (
            <section className="day" key={iso}>
              <h2>
                {relative}
                {relative ? <time dateTime={iso}>{label}</time> : label}
              </h2>
              <ul>
                {rows.map(({ note, time }) => (
                  <li key={note.id} data-entry={note.id}>
                    <time>{time}</time>
                    <Link to={note.href}>
                      <Label note={note} query={state.term} />
                    </Link>
                    <Bookmark note={note} />
                    <Remove note={note} list="history" />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </Page>
  );
}
