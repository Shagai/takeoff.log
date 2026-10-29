import { describe, expect, it } from 'vitest';
import { deploymentConfig } from '../scripts/deployment-config.mjs';
import { pathWithBase, canonicalUrl } from '../src/lib/paths';

describe('deployment addresses', () => {
  it('infers project and user Pages without inventing an account', () => {
    expect(deploymentConfig({ GITHUB_REPOSITORY: 'owner/takeoff-log' })).toEqual({ site: 'https://owner.github.io', base: '/takeoff-log/' });
    expect(deploymentConfig({ GITHUB_REPOSITORY: 'owner/owner.github.io' })).toEqual({ site: 'https://owner.github.io', base: '/' });
    expect(deploymentConfig({})).toEqual({ site: 'http://localhost:4321', base: '/' });
    expect(deploymentConfig({ GITHUB_REPOSITORY: 'owner/takeoff-log', SITE_URL: '', SITE_BASE: '' })).toEqual({ site: 'https://owner.github.io', base: '/takeoff-log/' });
  });
  it('supports an explicit custom domain and root base', () => {
    expect(deploymentConfig({ SITE_URL: 'https://journal.example/', SITE_BASE: '/', GITHUB_REPOSITORY: 'owner/repo' })).toEqual({ site: 'https://journal.example', base: '/' });
    expect(() => deploymentConfig({ SITE_URL: 'javascript:bad' })).toThrow();
    expect(() => deploymentConfig({ SITE_URL: 'https://journal.example/path/' })).toThrow();
  });
  it('applies a project base only once and preserves files and fragments', () => {
    expect(pathWithBase('/archive/', '/takeoff-log/')).toBe('/takeoff-log/archive/');
    expect(pathWithBase('/takeoff-log/archive/', '/takeoff-log/')).toBe('/takeoff-log/archive/');
    expect(pathWithBase('/favicon.svg', '/takeoff-log/')).toBe('/takeoff-log/favicon.svg');
    expect(pathWithBase('/takeoff-logarithm/', '/takeoff-log/')).toBe('/takeoff-log/takeoff-logarithm/');
    expect(pathWithBase('#heading', '/takeoff-log/')).toBe('#heading');
    expect(pathWithBase('https://example.org/', '/takeoff-log/')).toBe('https://example.org/');
  });
  it('makes canonical URLs agree with internal routes', () => {
    expect(canonicalUrl('/entries/stable/', 'https://owner.github.io', '/takeoff-log/')).toBe('https://owner.github.io/takeoff-log/entries/stable/');
    expect(canonicalUrl('/takeoff-log/', 'https://owner.github.io', '/takeoff-log/')).toBe('https://owner.github.io/takeoff-log/');
  });
});
