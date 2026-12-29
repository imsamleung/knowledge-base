// One interpretation of the host and project prefix for the build, link checks and browser tests.
export function siteLocation(repository, env = process.env) {
  const slug = env.GITHUB_REPOSITORY || repository;
  if (!/^[a-z\d][a-z\d-]*\/[\w.-]+$/i.test(slug) || /\/\.{1,2}$/.test(slug))
    throw Error('Use owner/project for the site repository');
  const [owner, project] = slug.split('/');
  const userSite = project.toLowerCase() === owner.toLowerCase() + '.github.io';
  const baseUrl = env.SITE_BASE_URL || (userSite ? '/' : '/' + project + '/');
  const local = !env.GITHUB_REPOSITORY && owner === 'local';
  const url =
    env.SITE_URL || (local ? 'http://127.0.0.1:4317' : 'https://' + owner.toLowerCase() + '.github.io');
  if (
    !/^\/(?:[a-zA-Z0-9_.~-]+\/)*$/.test(baseUrl) ||
    baseUrl.split('/').some((part) => part === '.' || part === '..')
  )
    throw Error('SITE_BASE_URL must be a path with leading and trailing slashes');
  if (!/^https?:\/\//.test(url) || new URL(url).origin !== url)
    throw Error('SITE_URL must be an HTTP(S) origin without a trailing slash');
  return { owner, project, baseUrl, url };
}
