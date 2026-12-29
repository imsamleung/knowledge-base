import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import { useLocation } from '@docusaurus/router';
import { useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { translator, type Locale } from '../../useLibrary';
import site from '../../../site.json';

export default function NotFound() {
  const { i18n, siteConfig } = useDocusaurusContext();
  const { pathname } = useLocation();
  const [locale, setLocale] = useState(i18n.currentLocale as Locale);
  const base = siteConfig.baseUrl.replace(/(?:zh-Hant|zh-Hans)\/$/, '');
  useEffect(() => {
    const part = pathname.slice(base.length).split('/')[0];
    if (Object.hasOwn(site.locales, part)) setLocale(part as Locale);
  }, [base, pathname]);
  const t = translator(locale);
  const root = base + (locale === 'en' ? '' : locale + '/');
  const title = t('Page not found', '找不到頁面', '找不到页面');
  return (
    <Layout title={title}>
      <Head>
        <html lang={site.locales[locale].htmlLang} />
      </Head>
      <main className="shell narrow missing" lang={site.locales[locale].htmlLang}>
        <strong>404</strong>
        <h1>{title}</h1>
        <div className="actions">
          <a className="button primary" href={root + '#search'}>
            {t('Search notes', '搜尋筆記', '搜索笔记')}
          </a>
          <a className="button" href={root + 'topics/'}>
            {t('All topics', '所有主題', '所有主题')}
          </a>
        </div>
      </main>
    </Layout>
  );
}
