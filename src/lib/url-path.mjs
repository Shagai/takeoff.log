/** @param {string} path @param {string} base */
export function pathWithBase(path, base = '/') {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(path)) return path;
  const prefix = `/${base.split('/').filter(Boolean).join('/')}`.replace(/\/$/, '');
  const pathname = `/${path.replace(/^\/+/, '')}`;
  if (prefix && (pathname === prefix || pathname.startsWith(`${prefix}/`))) return pathname === prefix ? `${prefix}/` : pathname;
  return `${prefix}${pathname}`;
}
