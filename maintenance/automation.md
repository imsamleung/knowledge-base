# GitHub Actions and Pages

The repository contains [one workflow](../.github/workflows/site.yml), a [shared installation action](../.github/actions/install/action.yml), [Dependabot settings](../.github/dependabot.yml) and a [pull request template](../.github/pull_request_template.md). They take effect in a GitHub repository with the corresponding services enabled. A local commit has no publishing effect.

## Events and gates

| Event | Checks | Pages artifact and deployment |
| --- | --- | --- |
| PR targeting `main`, including a title edit | Both jobs, plus proposed squash title | Disabled |
| Merge queue check | Both jobs | Disabled |
| Push to `main` | Both jobs | Publish the verified build after both pass |
| Manual run | Both jobs | Only from `main` with the boolean `publish` enabled |
| Push to another branch without a PR | No push trigger | Disabled |

The workflow starts with empty token permissions. Both validation jobs request read-only access to repository contents. They use hosted Ubuntu runners, disable saved checkout credentials, read [.nvmrc](../.nvmrc), cache npm downloads and install the lockfile with lifecycle scripts disabled.

- **Site and commit checks** fetches full history for the message check, verifies a pinned actionlint download with SHA-256, and passes PR titles through an environment variable. It runs `npm run verify` and `npm run test:e2e`. A clean checkout is required before uploading the exact `build` directory on a publishing run.
- **Isolated reader checks** builds temporary projects for a root-hosted empty site, a first note, the trilingual reader and large lists. The job checks for changes in the checkout afterward.
- **Publish to GitHub Pages** depends on both validations and uses the `github-pages` environment. Only this job requests `pages: write` and `id-token: write`. It consumes the run's artifact without checking out the code. Deployments are serialized. A newer PR run can cancel older validation for the same PR.

The workflow follows GitHub's [secure use guidance](https://docs.github.com/en/actions/reference/security/secure-use) for immutable action references and handling untrusted inputs. The [Pages deployment guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) documents the artifact, environment and identity requirements.

## Site address

[The resolver](../scripts/location.mjs) uses `GITHUB_REPOSITORY` in Actions and the `repository` field in [site.json](../site.json) as the local default. An owner site named `owner.github.io` uses `/`. Other repositories default to `/<project>/`. A newly generated `local/<project>` uses `http://127.0.0.1:4317` as its local canonical origin until a host is chosen.

| Repository variable | Meaning | Example |
| --- | --- | --- |
| `SITE_URL` | HTTP(S) origin with no path or trailing slash | `https://notes.example.org` |
| `SITE_BASE_URL` | Site path with both slashes, before language prefixes | `/` or `/reference/` |

Leave the variables unset for ordinary project Pages. For a custom host, configure the domain through the host and set the two matching variables under the repository's Actions variables. These are public site settings. Keep secrets out of them. Rehearse a custom path in a subshell to keep later builds on default settings.

```sh
(
  export SITE_URL=https://notes.example.org
  export SITE_BASE_URL=/reference/
  npm run verify
  npm run test:e2e
)
```

This overwrites the local build. Run `npm run build` again before serving with the default address.

## Enable publication deliberately

1. Confirm the remote owner and repository, its visibility and the intended public content. Check that the default branch is `main`. Use an empty destination for independent history. Connecting a Git remote or changing an existing repository is a separate decision.
2. In GitHub settings choose **Pages → Build and deployment → Source → GitHub Actions**. Restrict the `github-pages` environment to `main`. Add review requirements if publication needs a human approval.
3. Enable Actions and permit the pinned actions used by the workflow. Use a branch ruleset for `main` with PR review as appropriate, prevent force pushes and require **Site and commit checks** and **Isolated reader checks** after they have run. Leave the deployment job out of the PR requirements.
4. Configure squash merging to use the PR title. A normal PR validates both that title and the actual branch commits. Start with a manual run with `publish` off when diagnosing a configuration.
5. A push to `main` is a release event. After deployment, follow the reported Pages URL, switch languages, test a missing route and query search. For a new empty library expect five HTML pages per edition and zero article routes. Record the deployed commit and run URL.

## Keep the checks current

[Dependabot](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) checks npm packages at 09:00 and GitHub Actions at 09:30 on Mondays, Hong Kong time. Related Docusaurus and React packages are grouped. Review compatibility, action owners, exact revisions and the complete lockfile diff. The message prefixes are `build(deps)` and `ci(actions)`. No job automatically merges dependency changes.

External actions use full commit IDs with release comments. Check the upstream release and its commit before updating both. When changing actionlint, verify the Linux AMD64 archive digest from the matching [upstream release](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) and change the version and checksum together. Test YAML with `actionlint .github/workflows/site.yml` and run `node --test tests/automation.test.mjs`. The local [workflow tests](../tests/automation.test.mjs) check permissions, pinning, the publish gate and the script names.

## Recover from a failure

- For a failed PR, fix the first failing check and reproduce it using [the local commands](development.md#check-a-change). A title-only failure can be corrected by editing the PR title.
- For a failed deployment, inspect the ref, event, publish input, both validation results, Pages source and environment approvals. Artifacts are retained for one day. A new verified run from current main can generate a fresh artifact.
- To withdraw a bad change, open a focused revert PR. Use `git revert --no-commit <commit>` on a clean branch, inspect the patch, verify and commit with a subject such as `revert(reader): restore the previous heading layout`. The next verified main build publishes the correction. Avoid rewriting shared branches.
