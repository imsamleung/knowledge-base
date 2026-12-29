import Link from '@docusaurus/Link';
import { useLanguage, useLibrary } from '../useLibrary';
import { Page, EmptyList, Label } from '../ui/Shared';
import { Filter, NoMatch, useList } from '../directory/useList';
import { useSession, StorageWarning } from '../reading/Session';
import { Bookmark } from '../reading/Bookmark';
import { Remove } from '../reading/Remove';
import { noteText, matchesFilter } from '../core/search';
import type { Note } from '../core/model';

export default function History() {
  const ui = useLanguage();
  const { byId } = useLibrary();
  const { data, discard } = useSession();
  const state = useList(true);
  const days = new Map<string, Array<{ note: Note; time: string }>>();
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
    const day = at === undefined ? ui.t('Earlier', '較早前', '更早') : date.format(at);
    const time = at === undefined ? '' : clock.format(at);
    if (!matchesFilter([noteText(note), day, time].join(' '), state.term)) continue;
    const rows = days.get(day) ?? [];
    rows.push({ note, time });
    days.set(day, rows);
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
      {!total ? (
        <EmptyList
          icon="history"
          title={ui.t('No recent notes', '暫時未有瀏覽紀錄', '暂无浏览记录')}
          detail={ui.t(
            'The last 50 notes you open in this browser will appear here.',
            '這裏會列出你用此瀏覽器開啟的最近 50 篇筆記。',
            '这里会列出你在此浏览器中打开的最近 50 篇笔记。',
          )}
        />
      ) : (
        <>
          <Filter state={state} total={total} count={count} always />
          {!count && <NoMatch state={state} />}
          {[...days].map(([day, rows]) => (
            <section className="day" key={day}>
              <h2>{day}</h2>
              <ul>
                {rows.map(({ note, time }) => (
                  <li key={note.id} data-entry={note.id}>
                    <time>{time}</time>
                    <Link to={note.href}>
                      <Label note={note} />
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
