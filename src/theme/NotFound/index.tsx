import Layout from '@theme/Layout';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLanguage } from '../../useLibrary';

export default function NotFound() {
  const { copy, t, allTopics } = useLanguage();
  const root = useBaseUrl('/');
  const title = t('Page not found', '找不到頁面', '找不到页面');
  return (
    <Layout title={title}>
      <main className="shell narrow missing" lang={copy.htmlLang}>
        <strong>404</strong>
        <h1>{title}</h1>
        <div className="actions">
          <a className="button primary" href={root + '#search'}>
            {t('Search notes', '搜尋筆記', '搜索笔记')}
          </a>
          <a className="button" href={root + 'topics/'}>
            {allTopics}
          </a>
        </div>
      </main>
    </Layout>
  );
}
