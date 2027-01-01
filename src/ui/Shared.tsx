import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import BackToTop from '@theme/BackToTopButton';
import { Icon, type IconName } from './Icon';
import { useLanguage } from '../useLibrary';
import type { Note } from '../core/model';
import { matchRanges } from '../core/search';

export function Page({
  title,
  id,
  narrow,
  actions,
  children,
}: {
  title: string;
  id?: string;
  narrow?: boolean;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Layout title={title}>
      <main id={id} className={'shell subpage' + (narrow ? ' narrow' : '')}>
        <header className="page-heading">
          <h1 tabIndex={-1}>{title}</h1>
          {actions}
        </header>
        {children}
      </main>
      <BackToTop />
    </Layout>
  );
}

export function Empty({
  icon = 'book',
  title,
  detail,
  children,
}: {
  icon?: IconName;
  title?: string;
  detail?: string;
  children?: ReactNode;
}) {
  const ui = useLanguage();
  return (
    <section className="empty-state">
      {icon === 'book' ? (
        <EmptyBook />
      ) : (
        <span className="empty-icon">
          <Icon name={icon} size={26} />
        </span>
      )}
      <h2>{title || ui.empty}</h2>
      {(detail || !title) && <p>{detail || ui.emptyDetail}</p>}
      {children}
    </section>
  );
}

function EmptyBook() {
  return (
    <svg
      className="empty-book"
      width="140"
      height="78"
      viewBox="0 0 140 78"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="70" cy="66" rx="47" ry="5" fill="currentColor" opacity=".09" />
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <g opacity=".6" strokeWidth="1.6">
          <path d="M18 34h8m-4-4v8m88-23h10m-5-5v10M8 52h4m108-5h8m-4-4v8" />
          <circle cx="36" cy="14" r="1.8" />
          <circle cx="104" cy="63" r="1.4" />
        </g>
        <path
          d="M32 28q18-5 38 4 20-9 38-4v33c-16-3-28-1-38 4-10-5-22-7-38-4z"
          fill="currentColor"
          fillOpacity=".13"
          strokeWidth="1.75"
        />
        <path
          d="M70 61c-7-6-19-9-33-6V20q21-3 33 8 12-11 33-8v35c-14-3-26 0-33 6Z"
          fill="var(--surface-page)"
          strokeWidth="1.8"
        />
        <path
          d="M70 29v32M44 29q10-.5 18 4m-18 4q10-.5 18 4m-18 4q6 0 11 2m23-14q7-4 18-4m-18 12q7-4 18-4m-18 12q5-3 10-3"
          opacity=".54"
          strokeWidth="1.7"
        />
        <path d="M84 23v12l5-4 4 2V20l-9 2Z" fill="currentColor" />
      </g>
    </svg>
  );
}

export function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="more-link" to={href}>
      {children}
      <Icon name="arrow" size={16} />
    </Link>
  );
}
export function highlight(text: string, query: string) {
  if (!query) return text;
  const parts: ReactNode[] = [];
  let from = 0;
  for (const [start, end] of matchRanges(text, query)) {
    parts.push(
      text.slice(from, start),
      <mark className="match" key={start}>
        {text.slice(start, end)}
      </mark>,
    );
    from = end;
  }
  return parts.length ? [...parts, text.slice(from)] : text;
}
export function Label({ note, query = '' }: { note: Note; query?: string }) {
  return (
    <>
      <span lang={note.fallback ? 'en' : undefined}>{highlight(note.title, query)}</span>
      {note.fallback && (
        <small className="english" lang="en">
          English
        </small>
      )}
    </>
  );
}
export function EmptyList({
  icon,
  title,
  detail,
}: {
  icon: 'bookmark' | 'history';
  title: string;
  detail: string;
}) {
  const ui = useLanguage();
  return (
    <Empty icon={icon} title={title} detail={detail}>
      <More href="/topics/">{ui.allTopics}</More>
    </Empty>
  );
}
