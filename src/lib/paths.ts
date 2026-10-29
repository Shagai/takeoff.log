import { pathWithBase } from './url-path.mjs';
export { pathWithBase } from './url-path.mjs';

export function canonicalUrl(path: string, origin: string | URL, base = '/'): string {
  return new URL(pathWithBase(path, base), origin).href;
}

export function withBase(path: string): string {
  return pathWithBase(path, import.meta.env.BASE_URL || '/');
}

export function absoluteUrl(path: string, site: string | URL = import.meta.env.SITE || 'http://localhost:4321'): string {
  return canonicalUrl(path, site, import.meta.env.BASE_URL || '/');
}
