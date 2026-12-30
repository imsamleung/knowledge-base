import Link from '@docusaurus/Link';
import BackToTop from '@theme/BackToTopButton';
import type { PropTagsListPage } from '@docusaurus/plugin-content-docs';
import { PageMetadata } from '@docusaurus/theme-common';
import { useLanguage } from '../useLibrary';
import { matchesFilter } from '../core/search';
import { Filter, NoMatch, useList } from './useList';
import { More } from '../ui/Shared';

export default function Tags({ tags }: PropTagsListPage) {
  const ui = useLanguage();
  const state = useList();
  const title = ui.t('Tags', '標籤', '标签');
  const visible = tags.filter((t) => matchesFilter([t.label, t.description].join(' '), state.term));
  return (
    <>
      <PageMetadata title={title} />
      <main className="shell narrow subpage">
        <header className="page-heading">
          <h1 tabIndex={-1}>{title}</h1>
          <More href="/topics/">{ui.allTopics}</More>
        </header>
        <Filter state={state} total={tags.length} count={visible.length} />
        {visible.length ? (
          <ul className="tag-list">
            {visible.map((tag) => (
              <li key={tag.permalink}>
                <Link href={tag.permalink}>
                  #{tag.label} <small>{tag.count}</small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <NoMatch state={state} />
        )}
      </main>
      <BackToTop />
    </>
  );
}
