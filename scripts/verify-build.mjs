import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

// All test content and build outputs live in this disposable copy. Real posts and
// the repository's dist/ are never changed, even if a build or assertion fails.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporary = await mkdtemp(join(tmpdir(), 'takeoff-log-acceptance-'));
const origin = 'https://acceptance.example';
const published = [
  { slug: 'acceptance-newest', logId: 900003, date: '2022-01-02', tags: '[ai, systems]' },
  { slug: 'acceptance-tied', logId: 900002, date: '2022-01-02', tags: '[ai]' },
  { slug: 'acceptance-older', logId: 900001, date: '2021-12-31', tags: '[notes]' },
];
const hidden = [
  { slug: 'acceptance-hidden-draft', logId: 900004, date: '2022-02-02', draft: true },
  { slug: 'acceptance-hidden-future', logId: 900005, date: '9999-12-31', draft: false },
];

function fixture({ slug, logId, date, tags = '[notes]', draft = false }) {
  return `---\nlogId: ${logId}\nslug: ${slug}\ntitle: ${slug}\ndescription: Acceptance fixture ${slug}.\npublishedAt: ${date}\nrevision: 1\ntags: ${tags}\ndraft: ${draft}\n---\n\n## Fixture heading\n\nTemporary acceptance content. This never becomes a real publication.\n\nThe equation $E = mc^2$ is rendered during the build.\n\n\`\`\`cpp\nint main() { return 0; }\n\`\`\`\n\n\`\`\`mermaid\nflowchart LR\n  Source --> Build --> Page\n\`\`\`\n`;
}

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const results = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  }));
  return results.flat();
}

async function exists(path) {
  try { return (await stat(path)).isFile(); } catch { return false; }
}

function decode(value) {
  return value.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
}

async function build(base) {
  await rm(join(temporary, 'dist'), { recursive: true, force: true });
  await rm(join(temporary, '.astro'), { recursive: true, force: true });
  const result = spawnSync(process.execPath, [join(temporary, 'node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: temporary,
    env: { ...process.env, SITE_URL: origin, SITE_BASE: base, GITHUB_REPOSITORY: '', ASTRO_TELEMETRY_DISABLED: '1' },
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.status !== 0) {
    process.stdout.write(result.stdout ?? '');
    process.stderr.write(result.stderr ?? '');
    throw new Error(`Production build failed for base ${base} (exit ${result.status}).`);
  }
}

async function verify(base, expectedPosts) {
  const output = join(temporary, 'dist');
  const outputFiles = await files(output);
  const textFiles = outputFiles.filter((file) => /\.(html|xml|txt)$/.test(file));
  const pages = outputFiles.filter((file) => file.endsWith('.html'));
  const site = `${origin}${base}`;
  const pageURL = (file) => {
    const path = relative(output, file).split(sep).join('/').replace(/index\.html$/, '');
    return new URL(path, site);
  };

  async function verifyURL(value, fromURL, label, checkFragment = false) {
    if (!value || /^(data:|mailto:|tel:|javascript:)/i.test(value)) return;
    const url = new URL(decode(value), fromURL);
    if (url.origin !== origin) return;
    assert(url.pathname.startsWith(base), `${label}: URL escapes base ${base}: ${url}`);
    if (base !== '/') assert(!url.pathname.startsWith(`${base}${base.slice(1)}`), `${label}: doubled base: ${url}`);
    let path = decodeURIComponent(url.pathname.slice(base.length));
    if (!path || path.endsWith('/')) path += 'index.html';
    const target = resolve(output, path);
    assert(target.startsWith(`${output}${sep}`), `${label}: invalid output path: ${url}`);
    assert(await exists(target), `${label}: missing target ${url.pathname}`);
    if (checkFragment && url.hash && target.endsWith('.html')) {
      const targetHTML = await readFile(target, 'utf8');
      const id = decodeURIComponent(url.hash.slice(1));
      assert(targetHTML.includes(`id="${id}"`) || targetHTML.includes(`id='${id}'`), `${label}: missing anchor ${url}`);
    }
  }

  for (const file of pages) {
    const html = await readFile(file, 'utf8');
    const route = pageURL(file);
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, `${route}: expected one h1`);
    const canonical = /<link\b(?=[^>]*\brel="canonical")(?=[^>]*\bhref="([^"]+)")[^>]*>/i.exec(html)?.[1];
    assert(canonical, `${route}: missing canonical`);
    if (!file.endsWith(`${sep}404.html`)) assert.equal(decode(canonical), route.href, `${route}: incorrect canonical`);
    for (const match of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
      // The 404 canonical describes the error route rather than an output file.
      if (file.endsWith(`${sep}404.html`) && match[2] === canonical) continue;
      await verifyURL(match[2], route, relative(output, file), match[1] === 'href');
    }
    for (const match of html.matchAll(/<meta\b(?=[^>]*(?:property|name)="(?:og:image|twitter:image|og:url)")(?=[^>]*content="([^"]+)")[^>]*>/g)) {
      if (file.endsWith(`${sep}404.html`) && match[1] === canonical) continue;
      await verifyURL(match[1], route, 'social metadata');
    }
  }

  for (const file of outputFiles.filter((path) => path.endsWith('.css'))) {
    const css = await readFile(file, 'utf8');
    for (const match of css.matchAll(/url\(\s*["']?([^\s)"']+)["']?\s*\)/g)) {
      await verifyURL(match[1], pageURL(file), relative(output, file));
    }
  }

  const publicText = (await Promise.all(textFiles.map((file) => readFile(file, 'utf8')))).join('\n');
  for (const post of hidden) assert(!publicText.includes(post.slug), `Hidden content leaked: ${post.slug}`);
  const entryFiles = pages.filter((file) => relative(output, file).startsWith(`entries${sep}`));
  assert.equal(entryFiles.length, expectedPosts.length, 'Unexpected article routes');

  const rss = await readFile(join(output, 'rss.xml'), 'utf8');
  assert.match(rss, /<rss\b[^>]*version="2\.0"/);
  assert.equal((rss.match(/<item>/g) ?? []).length, expectedPosts.length, 'Incorrect RSS item count');
  const links = [...rss.matchAll(/<link>([^<]+)<\/link>/g)].map((match) => decode(match[1]));
  assert.equal(links[0], site, 'Incorrect RSS channel URL');
  assert.deepEqual(links.slice(1), expectedPosts.map((post) => `${site}entries/${post.slug}/`), 'Incorrect RSS ordering or links');
  for (const link of links) await verifyURL(link, site, 'RSS');

  const sitemapIndex = await readFile(join(output, 'sitemap-index.xml'), 'utf8');
  for (const match of sitemapIndex.matchAll(/<loc>([^<]+)<\/loc>/g)) await verifyURL(match[1], site, 'sitemap index');
  const sitemapFiles = outputFiles.filter((file) => /sitemap-\d+\.xml$/.test(file));
  assert(sitemapFiles.length, 'Missing sitemap pages');
  const sitemap = (await Promise.all(sitemapFiles.map((file) => readFile(file, 'utf8')))).join('\n');
  for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) await verifyURL(match[1], site, 'sitemap');
  for (const post of expectedPosts) assert(sitemap.includes(`${site}entries/${post.slug}/`), `Article missing from sitemap: ${post.slug}`);
  assert(!sitemap.includes('/404'), 'Error page must not appear in sitemap');
  const robots = await readFile(join(output, 'robots.txt'), 'utf8');
  assert(robots.includes(`Sitemap: ${site}sitemap-index.xml`), 'Incorrect robots sitemap URL');
  assert(await exists(join(output, '404.html')), 'Missing GitHub Pages fallback');

  for (const route of ['index.html', 'archive/index.html']) {
    const html = await readFile(join(output, route), 'utf8');
    let previous = -1;
    for (const post of expectedPosts) {
      const position = html.indexOf(`entries/${post.slug}/`);
      assert(position > previous, `${route}: articles are missing or incorrectly ordered`);
      previous = position;
    }
  }
  if (expectedPosts.length) {
    const archive = await readFile(join(output, 'archive/index.html'), 'utf8');
    for (const post of expectedPosts) assert(archive.includes(`LOG_${post.logId}`), 'Archive changed a stable identity');
    for (const year of ['2022', '2021']) assert(archive.includes(year), `Missing archive year ${year}`);
    assert.match(archive, /JANUARY|January/);
    assert.match(archive, /DECEMBER|December/);
    const ai = await readFile(join(output, 'topics/ai/index.html'), 'utf8');
    assert(ai.includes('acceptance-newest') && ai.includes('acceptance-tied') && !ai.includes('acceptance-older'), 'Incorrect topic membership');
  } else {
    assert(!sitemap.includes('/entries/'), 'Empty site exposes article routes');
    assert(!publicText.includes('acceptance-newest'), 'Removed published fixture persisted in output');
  }
  console.log(`✓ ${base}: ${expectedPosts.length} published entries; canonical, links, assets, RSS, sitemap, robots, and draft isolation`);
}

async function smokeBrowser(browser, base, expectedPosts) {
  const output = join(temporary, 'dist');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.woff2': 'font/woff2', '.txt': 'text/plain' };
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      if (!pathname.startsWith(base)) { response.writeHead(404).end(); return; }
      let path = pathname.slice(base.length);
      if (!path || path.endsWith('/')) path += 'index.html';
      const target = resolve(output, path);
      if (!target.startsWith(`${output}${sep}`) || !await exists(target)) { response.writeHead(404).end(); return; }
      response.writeHead(200, { 'Content-Type': types[extname(target)] ?? 'application/octet-stream' });
      response.end(await readFile(target));
    } catch { response.writeHead(500).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  const serverOrigin = `http://127.0.0.1:${address.port}`;
  const context = await browser.newContext({ viewport: { width: 375, height: 900 } });
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('requestfailed', (request) => failures.push(`${request.url()}: ${request.failure()?.errorText}`));
  page.on('response', (response) => { if (response.status() >= 400) failures.push(`${response.url()}: ${response.status()}`); });
  try {
    const paths = ['', 'archive/', 'topics/', 'about/', 'now/', '404.html'];
    if (expectedPosts.length) paths.push(`entries/${expectedPosts[0].slug}/`, 'topics/ai/');
    for (const path of paths) {
      const response = await page.goto(`${serverOrigin}${base}${path}`, { waitUntil: 'networkidle' });
      assert.equal(response?.status(), 200, `Production route failed: ${base}${path}`);
      assert.equal(await page.locator('h1').count(), 1);
      const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      assert(sizes[0] <= sizes[1] + 1, `Production overflow on ${base}${path}`);
      if (path.startsWith('entries/')) {
        assert(await page.locator('.katex').count(), 'Production math was not rendered');
        await page.locator('[data-mermaid]').scrollIntoViewIfNeeded();
        await page.locator('[data-mermaid] svg').waitFor({ state: 'visible', timeout: 20_000 });
        assert(await page.getByRole('button', { name: /copy/i }).count(), 'Production code-copy control missing');
        const otherPost = page.locator(`main a[href="${base}entries/${expectedPosts[1].slug}/"]`).first();
        assert(await otherPost.count(), 'Previous/next article navigation missing');
        await otherPost.click();
        assert(new URL(page.url()).pathname === `${base}entries/${expectedPosts[1].slug}/`, 'Previous/next navigation failed');
      }
    }
    assert.deepEqual(failures, [], `Browser errors for ${base}`);
    console.log(`✓ ${base}: production Chromium navigation, technical rendering, assets, and mobile layout`);
  } finally {
    await context.close();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

let browser;
try {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.astro', '.git', '.github', '.codex', '.agents', '.aws', 'test-results', 'playwright-report', 'docs'].includes(entry.name)) continue;
    if (entry.name.startsWith('.env')) continue;
    await cp(join(root, entry.name), join(temporary, entry.name), { recursive: true });
  }
  await symlink(join(root, 'node_modules'), join(temporary, 'node_modules'), 'dir');
  const content = join(temporary, 'src/content/posts');
  await rm(content, { recursive: true, force: true });
  await mkdir(content, { recursive: true });
  for (const post of [...published, ...hidden]) await writeFile(join(content, `${post.slug}.md`), fixture(post));
  browser = await chromium.launch();

  for (const base of ['/', '/takeoff-log/']) {
    await build(base);
    await verify(base, published);
    await smokeBrowser(browser, base, published);
  }
  for (const post of published) await rm(join(content, `${post.slug}.md`));
  for (const base of ['/', '/takeoff-log/']) {
    await build(base);
    await verify(base, []);
    await smokeBrowser(browser, base, []);
  }
  console.log('Production acceptance passed. Repository content and dist/ were untouched.');
} finally {
  await browser?.close();
  await rm(temporary, { recursive: true, force: true });
}
