import { useEffect, useRef } from 'react';
import type { Props } from '@theme/DocItem/Layout';
import ContentVisibility from '@theme/ContentVisibility';
import Content from '@theme/DocItem/Content';
import Footer from '@theme/DocItem/Footer';
import TOC from '@theme/TOC';
import TOCItems from '@theme/TOCItems';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import Link from '@docusaurus/Link';
import { useLibrary, useLanguage } from '../../../useLibrary';
import { groupLink, topicPath, typeLabel } from '../../../core/model';
import { visit } from '../../../core/personal';
import { Bookmark } from '../../../reading/Bookmark';
import { useSession, StorageWarning } from '../../../reading/Session';
import { Copy, Connections, useLocalePosition } from '../../../article/Tools';
import { Icon } from '../../../ui/Icon';

export default function Article({ children }: Props) {
  const { metadata, frontMatter, toc } = useDoc();
  const { topicsById, byId } = useLibrary();
  const ui = useLanguage();
  const { t } = ui;
  const item = byId.get(metadata.id);
  const reference = item?.kind === 'reference';
  const background = item?.prerequisites.length ? <Connections note={item} background /> : null;
  const topic = item && topicsById.get(item.topic);
  const group = topic?.groups.find((g) => g.id === item?.group);
  const { change } = useSession();
  const ref = useRef<HTMLElement>(null);
  useLocalePosition(metadata.id, ref);
  const outline = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (item) change(visit(item.id, Date.now()));
  }, [item, change]);
  const visible = frontMatter.hide_table_of_contents
    ? []
    : toc.filter(
        (h) =>
          h.level >= (frontMatter.toc_min_heading_level ?? 2) &&
          h.level <= (frontMatter.toc_max_heading_level ?? 3),
      );
  const label = t('On this page', '本頁目錄', '本页目录');
  return (
    <div className="reading-layout">
      <article ref={ref} className="note-body">
        <ContentVisibility metadata={metadata} />
        <div className="trail">
          <nav aria-label={t('Breadcrumbs', '導覽路徑', '导航路径')}>
            <Link to="/topics/">{ui.topics}</Link>
            {topic && (
              <>
                <Icon name="right" size={14} />
                <Link to={topicPath(topic.id)}>{topic.title}</Link>
              </>
            )}
            {topic &&
              group?.segments.map((segment) => (
                <span className="trail-step" key={segment.id}>
                  <Icon name="right" size={14} />
                  {topic.groups.some((g) => g.id === segment.id) ? (
                    <Link to={topicPath(topic.id) + '#' + groupLink(topic.id, segment.id)}>
                      {segment.title}
                    </Link>
                  ) : (
                    segment.title
                  )}
                </span>
              ))}
          </nav>
          {visible.length === 1 && (
            <a className="only-heading" href={'#' + visible[0].id}>
              {visible[0].value.replace(/<[^>]+>/g, '')}
            </a>
          )}
        </div>
        {visible.length > 1 && (
          <details
            className="inline-outline"
            ref={outline}
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
                event.currentTarget.open = false;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && outline.current) {
                outline.current.open = false;
                outline.current.querySelector('summary')?.focus();
              }
            }}
          >
            <summary>{label}</summary>
            <div
              onClick={(e) => {
                if ((e.target as Element).closest('a') && outline.current) outline.current.open = false;
              }}
            >
              <TOCItems toc={visible} minHeadingLevel={2} maxHeadingLevel={6} />
            </div>
          </details>
        )}
        {item?.fallback && (
          <p className="fallback">
            {t('Available in English', '本文暫時只有英文版。', '本文暂时只有英文版。')}
          </p>
        )}
        <div lang={item?.fallback ? 'en' : undefined}>
          <Content>
            <div className="note-toolbar" lang={ui.copy.htmlLang}>
              <div className="facts">
                {item && (
                  <>
                    <span>{typeLabel(item.kind, t)}</span>
                    {!reference && (
                      <span>
                        {item.minutes}
                        {t(' min read', ' 分鐘', ' 分钟')}
                      </span>
                    )}
                    {item.difficulty && <span>{item.difficulty}</span>}
                    {item.verified && (
                      <time>
                        {t('Checked', '核對', '核对')} {item.verified}
                      </time>
                    )}
                  </>
                )}
              </div>
              <div className="note-actions">
                {item?.lab && <a href="#experiment">{t('Experiment', '實驗', '实验')}</a>}
                {item && <Bookmark note={item} />}
                <Copy />
              </div>
            </div>
            <StorageWarning />
            {!reference && background}
            {children}
            {reference && background}
          </Content>
        </div>
        {item && <Connections note={item} />}
        <Footer />
      </article>
      {!!visible.length && (
        <aside className="article-outline" aria-label={label}>
          <strong>{label}</strong>
          <TOC toc={visible} minHeadingLevel={2} maxHeadingLevel={6} />
        </aside>
      )}
    </div>
  );
}
