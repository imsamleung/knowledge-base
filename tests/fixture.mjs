import { cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { docRoot } from '../scripts/library.mjs';

// Keep all documents, generated files and browser storage in disposable projects.
export function fixture(root, mode) {
  const put = (name, content) => {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  };
  const source = (name, body, headers = '', kind = 'reference') =>
    '---\ntitle: ' +
    JSON.stringify(name) +
    '\nkind: ' +
    kind +
    '\n' +
    headers +
    '\n---\n\n' +
    body +
    '\n';
  for (const item of [
    'src',
    'scripts',
    'static',
    'tsconfig.json',
    'docusaurus.config.ts',
    'package.json',
    'sidebars.ts',
    'site.json',
  ]) {
    cpSync(item, join(root, item), { recursive: true });
  }
  for (const lang of ['zh-Hant', 'zh-Hans']) {
    for (const file of ['code.json', 'docusaurus-theme-classic/navbar.json']) {
      const name = 'i18n/' + lang + '/' + file;
      cpSync(name, join(root, name));
    }
  }
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'junction');
  mkdirSync(join(root, 'docs'));
  if (mode === 'empty') return;
  if (mode === 'first') {
    put('docs/first/entry.md', source('One entry', '## Label {#label}\n\nA single detail.'));
    return;
  }
  if (mode === 'scale') {
    for (let i = 1; i <= 20; i++) {
      const id = 'service-' + String(i).padStart(2, '0');
      put(
        'docs/' + id + '/_topic.json',
        JSON.stringify({
          title: 'Service ' + i,
          position: i,
          icon: ['server', 'tools', 'database'][i % 3],
          summary: 'A test of navigation and long localized headings.',
        }),
      );
      for (let n = 1; n <= (i === 1 ? 60 : 16); n++) {
        const group = i === 1 && n > 48 ? 'route-' + (n - 48) : 'calls';
        put(
          'docs/' + id + '/' + group + '/item-' + String(n).padStart(2, '0') + '.md',
          source(
            'Request ' + i + ' · Entry ' + n + ' and a long title that wraps on smaller screens',
            '## Status {#status}\n\nTEST-' + i + '-' + n + ' is a test value.',
            'tags: [task, group-' +
              (n % 12) +
              ']\nkeywords: [alias-' +
              i +
              '-' +
              n +
              ']\nsidebar_position: ' +
              n,
          ),
        );
      }
    }
    return;
  }
  if (mode !== 'reader') throw Error('Unknown fixture');
  put(
    'docs/examples/_topic.json',
    JSON.stringify({ title: { en: 'Examples', 'zh-Hant': '例子', 'zh-Hans': '示例' } }),
  );
  put('docs/examples/checks/basics.md', source('Basics', 'Check the expected value.', '', 'concept'));
  put(
    'docs/examples/archive/events/incoming.md',
    source(
      'Incoming events',
      '## Check a sample event {#check}',
      'prerequisites: [examples/checks/basics]',
      'how-to',
    ),
  );
  put('docs/examples/checks/http/_category_.json', '{"label":"HTTP","key":"http"}');
  put(
    'docs/fields/_topic.json',
    JSON.stringify({
      title: { en: 'Field notes', 'zh-Hant': '欄位筆記', 'zh-Hans': '字段笔记' },
      summary: 'Test labels and values.',
      icon: 'system',
    }),
  );
  put('docs/fields/values/_category_.json', '{"label":"Values","key":"values","position":1}');
  put(
    'docs/fields/values/trace.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="320" viewBox="0 0 800 320"><desc>Two test boxes</desc><rect width="800" height="320" fill="#eef2ff"/><path d="M100 160H700" stroke="#4338ca" stroke-width="6"/><circle data-lane="read" cx="200" cy="160" r="80" fill="#818cf8"/><circle data-lane="write" cx="600" cy="160" r="80" fill="#4338ca"/></svg>',
  );
  for (const [locale, title, section, value, category] of [
    ['en', 'Read a sample value', 'Lookup table', 'Name', 'Values'],
    ['zh-Hant', '查閱欄位內容', '速查表', '名稱', '欄位'],
    ['zh-Hans', '查询字段内容', '速查表', '名称', '字段'],
  ]) {
    const md = [
      locale === 'en' ? 'Use these labels to check the sample.' : '查看測試資料。',
      '## ' + section + ' {#lookup}',
      '<!-- copy-column -->\n| ID | ' + value + ' |\n| --- | --- |\n| `FIX-42` | ' + value + ' |',
      '![Diagram](./trace.svg)',
      '## Details <!-- #details -->',
      locale === 'en'
        ? '<!-- shared: output -->\n\n```bash local\nprintf "fixed"\n```'
        : '<!-- include: output -->',
      'Background text for a temporary browser test. '.repeat(55),
      '## Further reading {#end}',
      '[Other](../other.md)',
    ];
    if (locale !== 'en') {
      put(
        docRoot(locale) + '.json',
        JSON.stringify({
          'sidebar.fields.category.values': { message: category },
          'sidebar.examples.category.checks': { message: locale === 'zh-Hant' ? '檢查' : '检查' },
          'sidebar.examples.category.http': {
            message: locale === 'zh-Hant' ? 'HTTP 回應' : 'HTTP 响应',
          },
        }),
      );
      cpSync(
        join(root, 'docs/fields/values/trace.svg'),
        join(root, docRoot(locale), 'fields/values/trace.svg'),
      );
    }
    put(
      docRoot(locale) + '/fields/values/table.md',
      source(
        title,
        md.join('\n\n'),
        'tags: [inspect]\nprerequisites: [fields/other]\nrelated: [fields/other, examples/checks/basics]\nkeywords: [test-token]',
      ),
    );
    put(
      docRoot(locale) + '/examples/checks/http/result.mdx',
      source(
        'HTTP · ' + title,
        [
          '## **' + section + '** {/* #result */}',
          '`MDX-1234`',
          '## ' + value + ' {#legacy}',
          '```bash\nprintf "' + 'sample '.repeat(30) + 'end"\n```',
        ].join('\n\n'),
      ),
    );
  }
  put(
    'docs/fields/other.md',
    source(
      'Another note',
      '## One heading {#only}\n\nThis text only exists in English.',
      'tags: [inspect]',
    ),
  );
  put('docs/fields/secret.md', source('Unlisted fixture', 'Direct address only.', 'unlisted: true'));
  put('docs/fields/unpublished.md', source('Unpublished fixture', 'Unfinished.', 'draft: true'));
  put(
    'docs/examples/run.mdx',
    source(
      'Walkthrough test',
      [
        'Change a sample.',
        '<Walkthrough cases={[{title:"A",kind:"illustration",input:"one",steps:[["Read","one","detail"]],result:"first result"},{title:"B",kind:"simulation",input:"two",steps:[["Read","two"]],result:"second result"}]} />',
        '<Experiment><details><summary>Try</summary>Extra</details></Experiment>',
      ].join('\n\n'),
      'lab: run',
      'lab',
    ),
  );
}
