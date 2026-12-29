import type { Config, LoadContext, Plugin } from '@docusaurus/types';
import type { UserThemeConfig } from '@docusaurus/theme-common';
import { themes } from 'prism-react-renderer';
import data from './.generated/library.json';
import site from './site.json';
import annotations from './scripts/markdown.mjs';
import type { Catalog } from './src/core/model';

const [owner, project] = (process.env.GITHUB_REPOSITORY || site.repository).split('/');
const baseUrl =
  process.env.SITE_BASE_URL || (project === owner + '.github.io' ? '/' : '/' + project + '/');
const url = process.env.SITE_URL || 'https://' + owner + '.github.io';
if (
  !/^\/(?:[a-zA-Z0-9_.~-]+\/)*$/.test(baseUrl) ||
  baseUrl.split('/').some((part) => part === '.' || part === '..')
)
  throw Error('SITE_BASE_URL must be a path with leading and trailing slashes');
if (new URL(url).origin !== url || !/^https?:\/\//.test(url))
  throw Error('SITE_URL must be an HTTP(S) origin without a trailing slash');
const locales = Object.keys(site.locales);
const scope = baseUrl.replaceAll('.', '\\.');
const includeDocs = data.routes.length > 0;

function notesIndex({ i18n, baseUrl: localizedBase }: LoadContext): Plugin {
  const catalog = (data.libraries as Record<string, Catalog>)[i18n.currentLocale];
  return {
    name: 'notes-index',
    configureWebpack: () => ({
      module: {
        rules: [
          {
            test: /\.mdx?$/,
            include: /[\\/](docs|i18n)[\\/]/,
            enforce: 'pre',
            loader: require.resolve('./scripts/snippets.mjs'),
          },
        ],
      },
    }),
    contentLoaded({ actions }) {
      actions.setGlobalData(catalog);
      for (const topic of catalog.topics)
        actions.addRoute({
          path: localizedBase + 'topics/' + topic.id + '/',
          component: '@site/src/directory/TopicPage.tsx',
          props: { topicId: topic.id },
          exact: true,
        });
    },
  };
}

const themeConfig: UserThemeConfig = {
  colorMode: { defaultMode: 'dark', respectPrefersColorScheme: false },
  navbar: {
    title: site.title,
    logo: { alt: '', src: 'img/mark.svg', width: 30, height: 30 },
    items: [
      {
        label: 'Topics',
        to: '/topics/',
        position: 'left',
        activeBaseRegex: '^' + scope + '(?:(?:' + locales.join('|') + ')/)?(?:docs|topics)(?:/|$)',
      },
      { label: 'Bookmarks', to: '/bookmarks/', position: 'left' },
      { label: 'History', to: '/history/', position: 'left' },
      { type: 'search', position: 'right' },
      { type: 'localeDropdown', position: 'right' },
    ],
  },
  docs: { sidebar: { autoCollapseCategories: true, hideable: true } },
  prism: {
    theme: themes.github,
    darkTheme: themes.vsDark,
    additionalLanguages: ['bash', 'python', 'sql', 'diff', 'yaml', 'java'],
  },
};
const config: Config = {
  title: site.title,
  tagline: site.tagline,
  favicon: 'img/mark.svg',
  url,
  baseUrl,
  organizationName: owner,
  projectName: project,
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  // Keep fonts addressable through the local static server on a non-root path.
  trailingSlash: process.env.npm_lifecycle_event === 'serve' ? undefined : true,
  markdown: { format: 'detect', hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: {
    defaultLocale: 'en',
    locales,
    localeConfigs: Object.fromEntries(
      Object.entries(site.locales).map(([id, { label, htmlLang }]) => [id, { label, htmlLang }]),
    ),
  },
  staticDirectories: ['static', '.generated/public'],
  themes: [['@docusaurus/theme-classic', { customCss: './src/styles/site.css' }]],
  plugins: [notesIndex, '@docusaurus/plugin-content-pages', '@docusaurus/plugin-sitemap'],
  themeConfig,
};
// An empty repository is a publishable site. Never synthesize a placeholder article.
if (includeDocs)
  config.plugins!.push([
    '@docusaurus/plugin-content-docs',
    {
      sidebarPath: './sidebars.ts',
      numberPrefixParser: false,
      beforeDefaultRemarkPlugins: [annotations],
      showLastUpdateTime: false,
      showLastUpdateAuthor: false,
    },
  ]);
export default config;
