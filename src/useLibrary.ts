import { useMemo } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { usePluginData } from '@docusaurus/useGlobalData';
import site from '../site.json';
import { indexOf, type Catalog, type Translate } from './core/model';

export type Locale = keyof typeof site.locales;
export function translator(locale: Locale): Translate {
  return (en, hk, cn) => (locale === 'zh-Hant' ? hk : locale === 'zh-Hans' ? cn : en);
}

export function useLanguage() {
  const {
    i18n: { currentLocale },
  } = useDocusaurusContext();
  const locale = currentLocale as Locale;
  return useMemo(() => {
    const t = translator(locale);
    return {
      t,
      locale,
      copy: site.locales[locale],
      topics: t('Topics', '主題', '主题'),
      noteCount: (n: number) => t(n === 1 ? '1 note' : n + ' notes', n + ' 篇筆記', n + ' 篇笔记'),
      topicCount: (n: number) => t(n === 1 ? '1 topic' : n + ' topics', n + ' 個主題', n + ' 个主题'),
      allTopics: t('All topics', '所有主題', '所有主题'),
      history: t('History', '瀏覽紀錄', '浏览记录'),
      bookmarks: t('Bookmarks', '我的收藏', '我的收藏'),
      quick: t('Quick reference', '快速查閱', '快速查阅'),
      search: t('Search', '搜尋', '搜索'),
      clear: t('Clear search', '清除搜尋', '清除搜索'),
      close: t('Close', '關閉', '关闭'),
      empty: t('No notes yet', '暫時未有筆記', '暂无笔记'),
      emptyDetail: t(
        'Published notes will appear here, grouped by topic.',
        '發佈後，筆記會按主題排列。',
        '发布后，笔记会按主题排列。',
      ),
      reset: t('Reset filters', '重設篩選', '重置筛选'),
      noResults: t('No matching notes', '找不到相符的筆記', '没有匹配的笔记'),
    };
  }, [locale]);
}

export function useLibrary() {
  const data = usePluginData('notes-index') as Catalog;
  return useMemo(() => indexOf(data), [data]);
}
