import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const publicPaths = ['/', '/archive/', '/topics/', '/about/', '/now/'];
const articlePaths = ['/entries/initializing-the-log/', '/entries/technical-demo/'];

async function expectNoOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(widths.content, 'Only inner code, equation, and table containers may scroll').toBeLessThanOrEqual(widths.viewport + 1);
}

test('public pages have complete metadata and working navigation', async ({ page, request }) => {
  for (const path of publicPaths) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `http://127.0.0.1:4322${path}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^http:\/\/127\.0\.0\.1:4322\//);
    await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute('href', /\/rss\.xml$/);
  }

  for (const path of [...publicPaths, '/rss.xml']) {
    await expect(page.locator(`header nav a[href="${path}"]`)).toHaveCount(1);
    expect((await request.get(path)).ok()).toBeTruthy();
  }

  const missing = await page.goto('/this-page-does-not-exist/');
  expect(missing?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('main')).toContainText('404');
  await expect(page.locator('main a[href="/"]').first()).toBeVisible();
});

test('skip link and visible keyboard focus reach the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skipLink = page.locator('a:focus');
  await expect(skipLink).toContainText(/skip/i);
  await expect(skipLink).toBeVisible();
  const focusStyle = await skipLink.evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(focusStyle).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main/);
});

test('both draft formats render technical content and immutable labels', async ({ page }) => {
  for (const [index, path] of articlePaths.entries()) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator('main')).toContainText('DRAFT');
    await expect(page.locator('main')).toContainText(`LOG_00${index + 1}`);
    await expect(page.locator('.article-body')).toBeVisible();
    await expect(page.locator('.article-body .katex').first()).toBeVisible();
    await expect(page.locator('.article-body pre code span').first()).toBeVisible();
    await expect(page.locator('a[data-footnote-ref]').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /copy/i }).first()).toBeVisible();
    await expect(page.locator('[data-mermaid]')).toHaveCount(1);
    await page.locator('[data-mermaid]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-mermaid] svg')).toBeVisible({ timeout: 20_000 });

    const heading = page.locator('.article-body h2[id]').first();
    const headingId = await heading.getAttribute('id');
    expect(headingId).toBeTruthy();
    await page.locator(`a[href="#${headingId}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`#${headingId}$`));
  }

  await expect(page.locator('.article-body figure')).not.toHaveCount(0);
  await expect(page.locator('.article-body svg')).not.toHaveCount(0);
  const images = page.locator('.article-body img');
  expect(await images.count()).toBeGreaterThan(0);
  for (const image of await images.all()) {
    await expect(image).toHaveAttribute('alt', /\S/);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
});

test('copy control provides feedback and copies the original code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/entries/technical-demo/');
  const copy = page.getByRole('button', { name: /copy/i }).first();
  await copy.click();
  await expect(page.getByText(/copied/i).first()).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard.trim().length).toBeGreaterThan(0);
  expect(await page.locator('.article-body pre code').first().innerText()).toContain(clipboard.trim());
});

for (const width of [320, 375, 768, 1440]) {
  test(`public pages and technical writing fit ${width}px screens`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    for (const path of [...publicPaths, ...articlePaths]) {
      await page.goto(path);
      await expectNoOverflow(page);
      const navLinks = page.locator('header nav a');
      for (const link of await navLinks.all()) await expect(link).toBeVisible();
      if (width < 768 && path.startsWith('/entries/')) {
        await expect(page.getByRole('navigation', { name: /contents/i })).toBeHidden();
      }
    }
  });
}

test('primary content and diagram source remain usable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const path of articlePaths) {
    await page.goto(`http://127.0.0.1:4322${path}`);
    await expect(page.locator('.article-body')).toBeVisible();
    await expect(page.locator('.article-body .katex').first()).toBeVisible();
    const fallback = page.locator('[data-mermaid] details');
    await expect(fallback).toHaveAttribute('open', '');
    await expect(fallback.locator('pre')).toBeVisible();
    await expect(fallback.locator('pre')).toContainText(/graph|flowchart|sequenceDiagram/);
  }
  await context.close();
});

test('representative pages pass automated WCAG AA checks', async ({ page }) => {
  for (const path of ['/', '/archive/', '/entries/technical-demo/']) {
    await page.goto(path);
    if (path.startsWith('/entries/')) {
      await page.locator('[data-mermaid]').scrollIntoViewIfNeeded();
      await expect(page.locator('[data-mermaid] svg')).toBeVisible({ timeout: 20_000 });
    }
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations, `${path}: ${JSON.stringify(results.violations, null, 2)}`).toEqual([]);
  }
});

test('reduced-motion preference does not introduce persistent animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/entries/technical-demo/');
  const infiniteAnimations = await page.evaluate(() =>
    Array.from(document.querySelectorAll('body *')).filter((element) => {
      const style = getComputedStyle(element);
      return style.animationName !== 'none' && style.animationIterationCount === 'infinite';
    }).map((element) => element.tagName),
  );
  expect(infiniteAnimations).toEqual([]);
});
