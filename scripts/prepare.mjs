import { mkdirSync, writeFileSync } from 'node:fs';
import { compile, locales } from './library.mjs';

const args = new Set(process.argv.slice(2));
const { libraries, indexes, translations, routes } = compile('.', { preview: args.has('--preview') });
for (const locale of locales) {
  const { notes, topics } = libraries[locale];
  console.log(locale, topics.length, 'topics,', notes.length, 'listed notes');
  if (locale === 'en') continue;
  for (const [type, names] of Object.entries(translations[locale]))
    if (names.length) {
      console.log(locale, type, names.length, names.slice(0, 6).join(', '), names.length > 6 ? '…' : '');
      if (args.has('--strict')) process.exitCode = 1;
    }
}
if (args.has('--check')) process.exit();
mkdirSync('.generated/public/search', { recursive: true });
const write = (name, data) => writeFileSync('.generated/' + name + '.json', JSON.stringify(data) + '\n');
write('library', { libraries, routes });
for (const locale of locales) write('public/search/' + locale, indexes[locale]);
