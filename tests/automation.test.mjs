import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from 'js-yaml';
import { validateMessage } from '../scripts/commits.mjs';

const read = (file) => load(readFileSync(file, 'utf8'));
const workflow = read('.github/workflows/site.yml');
const install = read('.github/actions/install/action.yml');
const { verify, libraries, deploy } = workflow.jobs;
const steps = [...Object.values(workflow.jobs).flatMap((job) => job.steps), ...install.runs.steps];

test('only the artifact consumer can request deployment credentials', () => {
  assert.deepEqual(workflow.permissions, {});
  assert.equal(workflow.on.pull_request_target, undefined);
  assert.deepEqual(workflow.on.push.branches, ['main']);
  assert.equal(workflow.on.workflow_dispatch.inputs.publish.default, false);
  for (const job of [verify, libraries]) {
    assert.deepEqual(job.permissions, { contents: 'read' });
    const checkout = job.steps.find((step) => step.uses?.startsWith('actions/checkout@'));
    assert.equal(checkout.with['persist-credentials'], false);
  }
  assert.deepEqual(deploy.permissions, { pages: 'write', 'id-token': 'write' });
  assert.deepEqual(new Set(deploy.needs), new Set(['libraries', 'verify']));
  assert.equal(deploy.environment.name, 'github-pages');
  assert.equal(deploy.steps.length, 1);
  assert.match(deploy.steps[0].uses, /^actions\/deploy-pages@/);
  const upload = verify.steps.find((step) => step.uses?.startsWith('actions/upload-pages-artifact@'));
  assert.equal(upload.with.path, 'build');
  assert.equal(upload.if, deploy.if);
  assert.equal(
    deploy.if.trim().replace(/\s+/g, ' '),
    "github.ref == 'refs/heads/main' && (github.event_name == 'push' || (github.event_name == 'workflow_dispatch' && inputs.publish))",
  );
});

test('actions are pinned and the proposed title is passed as data', () => {
  for (const { uses, run } of steps) {
    if (uses && !uses.startsWith('./')) assert.match(uses, /^[\w./-]+@[a-f0-9]{40}$/);
    if (run) assert.doesNotMatch(run, /github\.event\.pull_request\./);
  }
  const title = verify.steps.find((step) => step.env?.PR_TITLE);
  assert.equal(title.run, 'npm run check:commits -- --title');
  assert.equal(
    verify.steps.find((step) => step.uses?.startsWith('actions/checkout@')).with['fetch-depth'],
    0,
  );
  const lint = verify.steps.find((step) => step.run?.includes('actionlint'));
  assert.match(lint.env.CHECKSUM, /^[a-f0-9]{64}$/);
  assert.match(lint.run, /sha256sum --check/);
});

test('the automated checks call existing scripts and cover every isolated library', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  const commands = steps.flatMap(({ run = '' }) =>
    [...run.matchAll(/npm run ([\w:-]+)/g)].map((m) => m[1]),
  );
  for (const command of commands) assert.ok(scripts[command], command);
  for (const job of ['verify', 'test:e2e', 'test:empty', 'test:first', 'test:reader', 'test:scale'])
    assert.ok(commands.includes(job), job);
});

test('dependency updates use accepted commit prefixes', () => {
  const { updates } = read('.github/dependabot.yml');
  assert.deepEqual(
    new Set(updates.map((item) => item['package-ecosystem'])),
    new Set(['npm', 'github-actions']),
  );
  for (const item of updates)
    assert.equal(validateMessage(item['commit-message'].prefix + ': update dependency group'), null);
});
