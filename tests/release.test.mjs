import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { load } from 'js-yaml';
import { checkRelease, latestRun } from '../scripts/check-release.mjs';

const workflow = load(readFileSync('.github/workflows/site.yml', 'utf8'));
const sha = 'a'.repeat(40);
const base = 'b'.repeat(40);
const older = 'c'.repeat(40);

function fixture(pull = true) {
  const pr = pull
    ? {
        number: 17,
        title: 'fix(reader): restore focus',
        state: 'OPEN',
        isDraft: false,
        isCrossRepository: false,
        baseRefName: 'main',
        baseRefOid: base,
        headRefName: 'fix/focus',
        headRefOid: sha,
        mergeStateStatus: 'CLEAN',
        reviewDecision: '',
      }
    : undefined;
  const run = {
    id: 83,
    run_number: 7,
    path: '.github/workflows/site.yml',
    event: pull ? 'pull_request' : 'push',
    head_sha: sha,
    head_branch: pr?.headRefName ?? 'main',
    status: 'completed',
    conclusion: 'success',
    pull_requests: pull ? [{ number: pr.number, base: { sha: base }, head: { sha } }] : [],
  };
  const jobs = ['verify', 'libraries', 'deploy'].map((key) => ({
    run_id: run.id,
    name: workflow.jobs[key].name,
    head_sha: sha,
    conclusion: pull && key === 'deploy' ? 'skipped' : 'success',
  }));
  return { sha, main: pull ? base : sha, pr, run, jobs };
}

test('PR validation skips deployment while a main push must publish', () => {
  for (const pull of [true, false]) {
    const state = fixture(pull);
    checkRelease(state);
    state.jobs[2].conclusion = pull ? 'success' : 'skipped';
    assert.throws(() => checkRelease(state), /Publish to GitHub Pages/);
  }
});

test('a pending or failed run supersedes an earlier success for the same PR', () => {
  const state = fixture();
  const next = { ...state.run, run_number: 8, status: 'queued', conclusion: null };
  const unrelated = { ...next, run_number: 9, pull_requests: [{ number: 19 }] };
  state.run = latestRun([state.run, unrelated, next], 17);
  assert.equal(state.run, next);
  assert.throws(() => checkRelease(state), /pending/);
  next.status = 'completed';
  next.conclusion = 'failure';
  assert.throws(() => checkRelease(state), /did not pass/);
});

test('the PR, reviewed head, tested base and review state must still agree', () => {
  for (const change of [
    { number: 42 },
    { headRefOid: older },
    { baseRefOid: older },
    { baseRefName: 'preview' },
    { isDraft: true },
    { isCrossRepository: true },
    { state: 'CLOSED' },
    { title: 'Unreviewed change' },
    { mergeStateStatus: 'BLOCKED' },
    { reviewDecision: 'CHANGES_REQUESTED' },
  ]) {
    const state = fixture();
    Object.assign(state.pr, change);
    assert.throws(() => checkRelease(state), JSON.stringify(change));
  }
  const state = fixture();
  state.run.pull_requests[0].base.sha = older;
  assert.throws(() => checkRelease(state), /Retest/);
});

test('a successful conclusion cannot hide missing, stale or skipped checks', () => {
  for (const change of [{ conclusion: 'skipped' }, { head_sha: older }, { run_id: 81 }]) {
    const state = fixture();
    Object.assign(state.jobs[1], change);
    assert.throws(() => checkRelease(state), /Isolated reader checks/);
  }
  const state = fixture();
  state.jobs.shift();
  assert.throws(() => checkRelease(state), /Site and commit checks/);
});

test('Pages verification rejects stale main and unrelated events, branches and revisions', () => {
  const state = fixture(false);
  assert.throws(() => checkRelease({ ...state, main: older }), /different revision/);
  for (const change of [
    { head_sha: older },
    { head_branch: 'preview' },
    { event: 'pull_request' },
    { path: '.github/workflows/other.yml' },
  ])
    assert.throws(() => checkRelease({ ...state, run: { ...state.run, ...change } }));
});
