import Link from '@docusaurus/Link';
import BackToTop from '@theme/BackToTopButton';
import type { PropTagDocList } from '@docusaurus/plugin-content-docs';
import Unlisted from '@theme/ContentVisibility/Unlisted';
import { PageMetadata } from '@docusaurus/theme-common';
import { useLanguage, useLibrary } from '../useLibrary';
import { matchesFilter, noteText } from '../core/search';
import { typeLabel } from '../core/model';
import { Filter, NoMatch, useList } from './useList';
import { Label } from '../ui/Shared';

export default function TagPage({ tag }: { tag: PropTagDocList }) {
  const ui = useLanguage();
  const { byId, pathLabel } = useLibrary();
  const state = useList();
  const title = '#' + tag.label;
  const visible = tag.items.filter((item) => {
    const note = byId.get(item.id);
    return matchesFilter(note ? pathLabel(note) + ' ' + noteText(note) : item.title, state.term);
  });
  return (
    <>
      <PageMetadata title={title} description={tag.description} />
      <main className="shell narrow subpage">
        {tag.unlisted && <Unlisted />}
        <header className="page-heading">
          <h1 tabIndex={-1}>{title}</h1>
          <Link href={tag.allTagsPath}>{ui.t('All tags', '所有標籤', '所有标签')}</Link>
        </header>
        {tag.description && <p>{tag.description}</p>}
        <Filter state={state} total={tag.items.length} count={visible.length} />
        {visible.length ? (
          <ul className="tag-entries">
            {visible.map((item) => {
              const note = byId.get(item.id);
              return (
                <li key={item.id}>
                  {note && (
                    <small>
                      {pathLabel(note)} · {typeLabel(note.kind, ui.t)}
                    </small>
                  )}
                  <h2>
                    <Link href={item.permalink}>{note ? <Label note={note} /> : item.title}</Link>
                  </h2>
                  <p>{note?.summary || item.description}</p>
                </li>
              );
            })}
          </ul>
        ) : (
          <NoMatch state={state} />
        )}
      </main>
      <BackToTop />
    </>
  );
}
