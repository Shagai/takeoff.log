/** Keep origin separate from base so URLs cannot acquire the project prefix twice. */
export function deploymentConfig(env = process.env) {
  const [owner, repository] = (env.GITHUB_REPOSITORY || '').split('/');
  const inferredSite = owner && repository ? `https://${owner}.github.io` : 'http://localhost:4321';
  const origin = new URL(env.SITE_URL || inferredSite);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error('SITE_URL must be an http(s) origin without a path. Configure its path with SITE_BASE.');
  }
  const inferredBase = repository && repository.toLowerCase() !== `${owner}.github.io`.toLowerCase() ? `/${repository}/` : '/';
  // GitHub Actions expands unset repository variables to empty strings.
  const input = env.SITE_BASE?.trim() || (env.SITE_URL ? '/' : inferredBase);
  if (/[?#\\]/.test(input) || input.includes('..') || input.includes('://')) throw new Error('SITE_BASE must be a URL path, such as /takeoff-log/.');
  const base = `/${input.split('/').filter(Boolean).join('/')}${input.split('/').filter(Boolean).length ? '/' : ''}`;
  return { site: origin.origin, base };
}
