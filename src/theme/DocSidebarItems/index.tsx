import { useEffect, useRef, useState } from 'react';
import type { Props } from '@theme/DocSidebarItems';
import Items from '@theme-original/DocSidebarItems';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useHistory } from '@docusaurus/router';
import { isActiveSidebarItem } from '@docusaurus/plugin-content-docs/client';
import useIsBrowser from '@docusaurus/useIsBrowser';
import { useLibrary, useLanguage } from '../../useLibrary';
import { matchesFilter } from '../../core/search';
import { topicPath } from '../../core/model';

function SwitchTopic({ activePath, onItemClick, tabIndex }: Props) {
  const { topics, notes } = useLibrary();
  const ui = useLanguage();
  const history = useHistory();
  const base = useBaseUrl('/');
  const box = useRef<HTMLLIElement>(null);
  const label = ui.t('Topic navigation', '主題目錄', '主题目录');
  useEffect(() => {
    // The theme owns the outer landmark. Keep any label it supplies itself.
    const sidebar = box.current?.closest('aside');
    if (!sidebar || sidebar.matches('[aria-label], [aria-labelledby]')) return;
    sidebar.setAttribute('aria-label', label);
    return () => sidebar.removeAttribute('aria-label');
  }, [label]);
  const active = notes.find((n) => base + n.href.slice(1) === activePath)?.topic;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const menu = box.current?.closest<HTMLElement>('.menu');
      const selected = menu?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!menu || !selected) return;
      const bounds = menu.getBoundingClientRect(),
        item = selected.getBoundingClientRect();
      if (item.top < bounds.top || item.bottom > bounds.bottom)
        menu.scrollTop += item.top - bounds.top - menu.clientHeight / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, [activePath]);
  return (
    <li ref={box} className="topic-switch">
      <select
        tabIndex={tabIndex}
        aria-label={ui.t('Switch topic', '切換主題', '切换主题')}
        value={active ? topicPath(active) : '/topics/'}
        onChange={(event) => {
          const href = base + event.target.value.slice(1);
          onItemClick?.({ type: 'link', href, label: event.target.selectedOptions[0].text });
          history.push(href);
        }}
      >
        {topics.map((topic) => (
          <option value={topicPath(topic.id)} key={topic.id}>
            {topic.title}
          </option>
        ))}
        <option value="/topics/">{ui.allTopics}</option>
      </select>
    </li>
  );
}

function Branch(props: Props) {
  const { items, activePath } = props;
  const links = items.filter((item) => item.type === 'link');
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const { t } = useLanguage();
  const browser = useIsBrowser();
  if (links.length <= 20 || !browser) return <Items {...props} />;
  const start = Math.max(
    0,
    Math.min(links.length - 8, links.findIndex((link) => isActiveSidebarItem(link, activePath)) - 2),
  );
  const shown = text
    ? links.filter((link) => matchesFilter(link.label, text))
    : all
      ? links
      : links.slice(start, start + 8);
  const label = t('Filter titles', '篩選標題', '筛选标题');
  return (
    <>
      <li className="filter-branch">
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          tabIndex={props.tabIndex}
          placeholder={label}
          aria-label={label}
        />
        {text ? (
          <small role="status">
            {shown.length} / {links.length}
          </small>
        ) : (
          <button
            type="button"
            tabIndex={props.tabIndex}
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all
              ? t('Show fewer', '收起', '收起')
              : t('Show all', '顯示全部', '显示全部') + ' (' + links.length + ')'}
          </button>
        )}
      </li>
      <Items {...props} items={items.filter((item) => item.type !== 'link' || shown.includes(item))} />
    </>
  );
}
export default function Sidebar(props: Props) {
  return (
    <>
      {props.level === 1 && <SwitchTopic {...props} />}
      <Branch {...props} key={props.activePath} />
    </>
  );
}
