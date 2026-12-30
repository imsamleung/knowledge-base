import { useEffect, useState, type RefObject } from 'react';
import Link from '@docusaurus/Link';
import { useSession } from '../reading/Session';
import { useLanguage, useLibrary } from '../useLibrary';
import type { Note } from '../core/model';
import { Icon } from '../ui/Icon';
import { Label } from '../ui/Shared';
import site from '../../site.json';

export function Copy({
  section,
  text,
  label,
  describedBy,
}: {
  section?: string;
  text?: string;
  label?: string;
  describedBy?: string;
}) {
  const { notify } = useSession();
  const { t } = useLanguage();
  const name =
    label ??
    (text !== undefined
      ? t('Copy value', '複製內容', '复制内容') + ' · ' + text
      : section
        ? t('Copy section link', '複製章節連結', '复制章节链接')
        : t('Copy article link', '複製文章連結', '复制文章链接'));
  async function copy() {
    const link = new URL(window.location.href);
    link.search = '';
    link.hash = section ?? '';
    const value = text ?? link.href;
    try {
      await navigator.clipboard.writeText(value);
      notify(t('Copied', '已複製', '已复制'));
    } catch {
      window.prompt(t('Copy this text', '請複製以下文字', '请复制以下文本'), value);
    }
  }
  return (
    <button
      type="button"
      className="icon-button copy"
      onClick={copy}
      aria-label={name}
      aria-describedby={describedBy}
      title={name}
    >
      <Icon name={text !== undefined ? 'copy' : 'link'} size={section || text !== undefined ? 16 : 19} />
    </button>
  );
}

export function Connections({ note, background = false }: { note: Note; background?: boolean }) {
  const { byId, notes } = useLibrary();
  const { t, copy } = useLanguage();
  const [opened, setOpened] = useState<string>();
  const exclude = new Set([note.id, ...(background ? [] : note.prerequisites)]);
  function group(title: string, ids: string[], limit = Number.POSITIVE_INFINITY) {
    const items: Note[] = [];
    for (const id of ids) {
      const item = byId.get(id);
      if (!item || exclude.has(id)) continue;
      items.push(item);
      exclude.add(id);
      if (items.length >= limit) break;
    }
    if (!items.length) return null;
    return (
      <section className="connections" lang={copy.htmlLang}>
        <h2>{title}</h2>
        <ul>
          {items.map((item) => (
            <li
              key={item.id}
              onMouseEnter={() => setOpened(item.id)}
              onMouseLeave={() => setOpened(undefined)}
            >
              <Link
                to={item.href}
                onFocus={() => setOpened(item.id)}
                onBlur={() => setOpened(undefined)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpened(undefined);
                }}
              >
                <Label note={item} />
              </Link>
              {opened === item.id && item.summary && (
                <span className="link-preview">{item.summary}</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (background) return group(t('Background', '背景概念', '背景概念'), note.prerequisites);
  const references = notes.filter(
    (n) =>
      n.related.includes(note.id) || n.prerequisites.includes(note.id) || n.links?.includes(note.id),
  );
  const suggested = notes.filter((n) => n.tags.some((tag) => note.tags.includes(tag)));
  return (
    <>
      {group(t('Related notes', '延伸閱讀', '延伸阅读'), note.related)}
      {group(
        t('Referenced by', '引用本文', '引用本文'),
        references.map((n) => n.id),
      )}
      {group(
        t('More with these tags', '相同標籤的筆記', '相同标签的笔记'),
        suggested.map((n) => n.id),
        3,
      )}
    </>
  );
}

export function useLocalePosition(id: string, article: RefObject<HTMLElement | null>) {
  const { locale } = useLanguage();
  useEffect(() => {
    const key = site.storage + '-locale-position';
    const headings = () =>
      Array.from(
        article.current?.querySelectorAll<HTMLElement>('h2[id],h3[id],h4[id],h5[id],h6[id]') ?? [],
      );
    const offset = () =>
      (document.querySelector('.navbar')?.getBoundingClientRect().bottom ?? 0) +
      (document.querySelector('.inline-outline')?.getBoundingClientRect().height ?? 0) +
      16;
    const save = (event: MouseEvent) => {
      if (!(event.target as Element).closest('.language-switch a')) return;
      const list = headings();
      const current = list.filter((h) => h.getBoundingClientRect().top <= offset() + 1).at(-1);
      const next = current && list[list.indexOf(current) + 1];
      const y = window.scrollY + offset();
      const top = current ? window.scrollY + current.getBoundingClientRect().top : 0;
      const end = next
        ? window.scrollY + next.getBoundingClientRect().top
        : document.documentElement.scrollHeight;
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify({
            id,
            locale,
            at: Date.now(),
            heading: current?.id,
            section: (y - top) / Math.max(1, end - top),
            page: y / Math.max(1, document.documentElement.scrollHeight),
          }),
        );
      } catch {
        /* Navigation still works with storage disabled. */
      }
    };
    let frame = 0;
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.id === id && saved.locale !== locale && Date.now() - saved.at < 60000) {
          sessionStorage.removeItem(key);
          frame = requestAnimationFrame(() => {
            const fragment = decodeURIComponent(location.hash.slice(1));
            if (fragment && document.getElementById(fragment)) return;
            const list = headings();
            const index = list.findIndex((h) => h.id === saved.heading);
            const current = list[index];
            const next = list[index + 1];
            const top = current ? window.scrollY + current.getBoundingClientRect().top : 0;
            const end = next
              ? window.scrollY + next.getBoundingClientRect().top
              : document.documentElement.scrollHeight;
            const target = current
              ? top + saved.section * (end - top)
              : saved.page * document.documentElement.scrollHeight;
            if (Number.isFinite(target))
              window.scrollTo({ top: Math.max(0, target - offset()), behavior: 'instant' });
          });
        }
      }
    } catch {
      /* The fragment remains the browser's fallback. */
    }
    document.addEventListener('click', save, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('click', save, true);
    };
  }, [id, locale, article]);
}
