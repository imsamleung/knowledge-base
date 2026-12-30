import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import theme from '@docusaurus/theme-classic';

test('theme overrides stay within the reviewed Docusaurus extension points', () => {
  const { components } = theme.getSwizzleConfig();
  const sensitive = [];
  const internal = [];
  for (const file of readdirSync('src', { recursive: true })) {
    const path = file.replaceAll('\\', '/');
    if (!/\.[jt]sx?$/.test(path)) continue;
    const source = readFileSync(join('src', file), 'utf8');
    if (source.includes('@docusaurus/theme-common/internal')) internal.push(path);
    // Root belongs to Docusaurus core, outside the classic theme's swizzle list.
    if (!path.startsWith('theme/') || path === 'theme/Root.tsx') continue;
    const name = path.slice(6).replace(/(\/index)?\.[jt]sx?$/, '');
    const actions = components[name]?.actions;
    if (actions?.eject === 'safe') continue;
    if (actions?.wrap === 'safe' && source.includes('@theme-original/' + name)) continue;
    sensitive.push(name);
  }
  assert.deepEqual(
    sensitive.sort(),
    [
      'BackToTopButton',
      'CodeBlock/Buttons',
      'DocItem/Layout',
      'DocSidebarItems',
      'NavbarItem/DropdownNavbarItem',
    ],
    'Review changes against the installed theme and exercise the affected reader flows',
  );
  assert.deepEqual(internal, ['theme/CodeBlock/Buttons/index.tsx']);
});
