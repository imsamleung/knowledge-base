import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import site from '../site.json' with { type: 'json' };
import { siteLocation } from './location.mjs';
import { validateMessage } from './commits.mjs';

export function latestRun(runs, number) {
  return runs
    .filter((run) =>
      number ? run.pull_requests.some((pr) => pr.number === number) : run.head_branch === 'main',
    )
    .sort((a, b) => b.run_number - a.run_number)[0];
}

// A green run alone can include skipped jobs. Bind the checks to the reviewed
// head and the main revision that the PR was actually tested against.
export function checkRelease({ sha, main, pr, run, jobs }) {
  assert.equal(run.path, '.github/workflows/site.yml', 'Unexpected workflow');
  assert.equal(run.event, pr ? 'pull_request' : 'push', 'Unexpected event');
  assert.equal(run.head_sha, sha, 'Workflow head changed');
  assert.equal(run.status, 'completed', 'Run is still pending');
  assert.equal(run.conclusion, 'success', 'Workflow did not pass');
  if (pr) {
    assert.equal(pr.state, 'OPEN', 'PR is closed');
    assert.equal(pr.isDraft, false, 'PR is a draft');
    assert.equal(pr.isCrossRepository, false, 'Review fork contributions separately');
    assert.equal(pr.baseRefName, 'main', 'Unexpected PR target');
    assert.equal(pr.baseRefOid, main, 'PR base changed');
    assert.equal(pr.headRefOid, sha, 'PR head changed');
    assert.equal(pr.headRefName, run.head_branch, 'Unexpected source branch');
    assert.equal(validateMessage(pr.title), null, 'Invalid squash title');
    assert.equal(pr.mergeStateStatus, 'CLEAN', 'PR is not ready to merge');
    assert.ok(!pr.reviewDecision || pr.reviewDecision === 'APPROVED', 'Review outstanding');
    const association = run.pull_requests.find((entry) => entry.number === pr.number);
    assert.equal(association?.head.sha, sha, 'Run does not cover this PR');
    assert.equal(association?.base.sha, main, 'Retest against current main');
  } else {
    assert.equal(run.head_branch, 'main', 'Expected a main push');
    assert.equal(main, sha, 'A different revision is now on main');
  }
  for (const [name, expected] of [
    ['Site and commit checks', 'success'],
    ['Isolated reader checks', 'success'],
    ['Publish to GitHub Pages', pr ? 'skipped' : 'success'],
  ]) {
    const matches = jobs.filter(
      (job) => job.name === name && job.head_sha === sha && job.run_id === run.id,
    );
    assert.equal(matches.length, 1, 'Expected one matching job for ' + name);
    assert.equal(matches[0].conclusion, expected, name + ' must report ' + expected);
  }
}

function inspect(args) {
  const [mode, number] = args;
  const sha = args.at(-1);
  const pull = mode === 'pr' && args.length === 3 && /^[1-9]\d*$/.test(number);
  const pages = mode === 'pages' && args.length === 2;
  if (!(pull || pages) || !/^[0-9a-f]{40}$/.test(sha))
    throw Error('Use check:release -- pr <number> <full-sha> or check:release -- pages <full-sha>');
  const { owner, project } = siteLocation(site.repository);
  const repo = owner + '/' + project;
  const gh = (...params) => JSON.parse(execFileSync('gh', params, { encoding: 'utf8' }));
  const api = (path) => gh('api', 'repos/' + repo + '/' + path);
  const query = 'event=' + (pull ? 'pull_request' : 'push') + '&head_sha=' + sha;
  const { workflow_runs: runs } = api('actions/workflows/site.yml/runs?' + query);
  const run = latestRun(runs, pull ? Number(number) : undefined);
  if (!run) throw Error('No matching site workflow found for ' + repo + ' at ' + sha);
  console.log(run.html_url, run.status, run.conclusion ?? '');
  const { jobs } = api('actions/runs/' + run.id + '/jobs');
  const fields =
    'number,state,isDraft,isCrossRepository,baseRefName,baseRefOid,headRefName,headRefOid,title,mergeStateStatus,reviewDecision';
  const pr = pull ? gh('pr', 'view', number, '--repo', repo, '--json', fields) : undefined;
  const main = api('git/ref/heads/main').object.sha;
  checkRelease({ sha, main, pr, run, jobs });
  console.log('Verified', pull ? 'PR #' + number : 'Pages deployment', repo, sha);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    inspect(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
