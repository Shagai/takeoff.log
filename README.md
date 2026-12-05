# takeoff.log

**Notes from free fall into the singularity.**

A static engineering journal built with Astro, TypeScript, Markdown/MDX, and plain CSS. The interface uses a restrained green terminal palette; long articles use a locally hosted serif font. No server, account system, analytics, or runtime font service is required.

The two included posts are **draft examples**. Local development shows them with a draft label. Production starts with an honest empty state until you publish your own writing.

## Run locally

Use Node **24 LTS** and npm. The dependency versions are locked in `package-lock.json`.

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro (normally `http://localhost:4321`). Development previews include drafts and future entries. Never expose the development server as the public site.

To inspect the production version, with publication filtering applied:

```sh
npm run build
npm run preview
```

Astro writes deployable files to `dist/`. There is no server process to deploy.

## Write and publish

Create an entry with:

```sh
npm run new:post -- "A question worth exploring"
```

The command scans all posts, including nested folders and drafts, then chooses the next unused numeric ID and a unique slug. It creates a Markdown draft without overwriting existing files.

Posts live in `src/content/posts/` and may use `.md` or `.mdx`:

```yaml
---
logId: 3
slug: a-question-worth-exploring
title: "A question worth exploring"
description: "A short, useful summary for readers and feed subscribers."
publishedAt: 2026-10-29
revision: 1
tags: [notes]
draft: true
---
```

- **Permanent identity:** `logId: 3` displays as `LOG_003`. The permanent URL is `/entries/a-question-worth-exploring/`. Once published, keep both `logId` and `slug` unchanged, even if you rename the file, title, or publication date. IDs are never generated from list positions.
- **Dates:** use real calendar dates in `YYYY-MM-DD` form. Publication and display use UTC calendar dates. Future entries remain excluded until a production build on or after their publication date; the workflow does not schedule future builds automatically.
- **Updates:** explicitly increment `revision` when appropriate and add `updatedAt: YYYY-MM-DD`. The update date cannot precede publication. Git commits do not alter revision metadata.
- **Topics:** use unique keys from `src/data/topics.ts`: `ai`, `systems`, `cpp`, `physics`, `infrastructure`, `economics`, `futures`, `notes`. Unknown keys fail validation. Edit the typed topic configuration to add a topic.
- **Optional thesis:** add `thesis: "The central idea in one sentence."` to show the article's central-idea panel.
- **Publish:** review the entry locally, set `draft: false`, ensure the publication date has arrived, and run the verification commands below. Omitted `draft` defaults to `true`. Publishing still requires a new build and deployment.

The homepage, archive, topics, adjacent-article navigation, RSS, and sitemap all derive from the collection. Production excludes drafts and future entries everywhere. Newest dates sort first; date ties sort by descending permanent `logId`. Reading time is an estimate at roughly 200 words/minute with fenced code discounted.

### Review a revision of a published entry

Keep the proposed revision on a local review branch and preview it with `npm run dev` at the existing entry URL. Preserve the original publication date, `logId`, `slug`, and `draft: false` for the published entry, and increment `revision` in the review branch. A local production build from that branch includes the proposed revision. Publication requires explicit approval followed by integration into `main` and deployment from `main`. For LOG_001 REV 02, the review branch is `draft/log-001-rev-02`.

## Technical writing

The two technical demos are fixtures, not publication drafts. They do not use up the real post sequence. Run `TAKEOFF_LOG_EXAMPLES=1 npm run dev` to preview the demos instead of regular drafts (browser tests enable this automatically):

- `src/content/examples/001-initializing-the-log.md`
- `src/content/examples/002-technical-demo.mdx`

Markdown supports headings and anchors, tables, blockquotes, references, footnotes, highlighted fenced code, and math. Write inline math with `$E = mc^2$`; display math uses `$$` on separate lines. Explicit equation numbers use LaTeX `\tag{1}` inside a display equation. KaTeX renders at build time.

Use a language on code fences, such as `cpp`, `python`, `rust`, `bash`, `typescript`, `json`, or `cmake`. Shiki highlights code at build time. Copy controls provide accessible feedback; code remains selectable without JavaScript. Long code, equations, and tables scroll inside their own containers.

A fenced `mermaid` block renders as a diagram only on pages that contain one. Mermaid loads locally, uses strict security mode, and retains the diagram source as a readable fallback. Avoid HTML labels or links that rely on relaxed Mermaid security.

MDX can import the native Astro `Figure`, `LineChart`, and `BarChart` components from `src/components/`. Follow the technical demo for their prop shapes. Charts are static SVG with companion data tables; no dashboard framework is loaded. Supply meaningful alt text for images and captions/units for charts. Local images can live under `public/` and should use the site's URL helper or `Figure` component in MDX so project-site paths stay correct. Markdown image paths are normalized by the technical-content processor.

MDX is executable, trusted repository-authored content. Review imported components and code as carefully as application source.

## Edit the site

| Content | File |
| --- | --- |
| Name, subtitle, description, author, About text, optional GitHub links | `src/data/site.ts` |
| Current activities and manually maintained date | `src/data/now.ts` |
| Topic names and descriptions | `src/data/topics.ts` |
| Palette, typography, layout, focus and responsive rules | `src/styles/global.css` |
| Long-form article styles | `src/styles/article.css` |
| Favicon and default social image | `public/favicon.svg`, `public/og-default.svg` |

The Now page deliberately starts empty. Fill in real activities and set `updatedAt` to the date you edit it. Keep the author biography factual. No GitHub username, account, or custom domain is assumed. To enable source/history links, set `repository: { url: 'https://github.com/OWNER/REPOSITORY', branch: 'main' }` in `src/data/site.ts` using the real public repository. `githubUrl` is an optional separate profile/repository link.

## GitHub Pages configuration

No remote repository has been created and nothing has been deployed by this implementation. When ready, create or choose your repository, push the project, and choose **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The workflow builds with Node 24, installs from the lockfile, runs type/content checks, unit tests, production acceptance checks and browser tests, uploads the static output, and deploys with the official GitHub Pages actions. Only pushes to `main` or manual runs on `main` can deploy. Pull requests run CI with read-only permissions. No manually configured secrets are needed.

`GITHUB_REPOSITORY` supplies the default Pages origin/base in Actions. Optional repository **Settings → Secrets and variables → Actions → Variables** override it:

| Deployment | `SITE_URL` | `SITE_BASE` |
| --- | --- | --- |
| Project repository `OWNER/takeoff-log` | inferred `https://OWNER.github.io` | inferred `/takeoff-log/` |
| User repository `OWNER/OWNER.github.io` | inferred `https://OWNER.github.io` | inferred `/` |
| Custom domain | your real origin, e.g. `https://example.com` | `/` |

`OWNER` and `example.com` are explanatory placeholders, not configured identities. Set `SITE_URL` to the origin only; set its path separately with `SITE_BASE`. Without environment configuration the site uses the local development origin. For a custom domain, also configure the domain and DNS in GitHub Pages; add `public/CNAME` with the real domain if your hosting setup needs it.

You can check a project-site build locally:

```sh
SITE_URL=https://example.com SITE_BASE=/takeoff-log/ npm run build
SITE_URL=https://example.com SITE_BASE=/takeoff-log/ npm run preview
```

Open the preview server's `/takeoff-log/` URL. Keep the same variables for build and preview. Shared URL helpers apply the base once to navigation, assets, canonical URLs, RSS, sitemap, and robots. The output includes `404.html` for GitHub Pages.

## Verification

```sh
npm ci
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:build
npm run test:e2e
```

On Linux CI, use `npx playwright install --with-deps chromium`. Browser tests require the downloaded Chromium browser.

`test:build` makes a disposable copy of the application and creates controlled published, draft, and future fixtures there. It checks both `/` and `/takeoff-log/`, then repeats with no public posts. It checks links, canonical/social metadata, assets, feed order, sitemap, robots, immutable IDs, topic membership, draft isolation, and real-browser production navigation/rendering. It removes its temporary copy even on failure and does not alter real content or `dist/`.

`test:e2e` starts an isolated development server and tests public navigation, both draft formats, keyboard focus, copying, heading anchors, math/diagrams, no-JavaScript reading, reduced motion, axe WCAG AA checks, and layouts at 320, 375, 768, and 1440 pixels. It expects the two supplied draft examples to retain their slugs; update their tests if you intentionally remove them.

Lighthouse is available as a development dependency. Measure a production preview, rather than the development server, and record the URL, viewport/profile, date, and environment with any reported scores. Automated accessibility checks complement keyboard and visual review; they do not prove complete accessibility conformance.

### Implementation verification — 29 October 2026

Verified on Node 24: clean `npm ci`, Astro type/content checks, 52 unit tests, 11 browser tests, and four isolated production build/browser scenarios (root and project base, populated and empty). Browser checks include WCAG 2.1 A/AA with axe and widths of 320, 375, 768, and 1440 pixels. An independent implementation review was completed and its URL/deployment findings were fixed with regression tests.

Lighthouse 13.6.0, using its mobile preset and simulated throttling against local production builds, measured:

| Page | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| Empty homepage (`http://127.0.0.1:4334/`) | 100 | 100 | 100 | 100 |
| Technical article (`http://127.0.0.1:4335/entries/technical-demo/`) | 100 | 100 | 100 | 100 |

The article was made public only inside a disposable local copy for measurement; the real example remains a draft. These are local lab results, not measurements of GitHub Pages or guarantees for future content. Mermaid is deferred until a diagram approaches the viewport; its cost varies with content and scrolling. The build reports a large deferred Mermaid chunk; ordinary pages do not download that runtime. Lighthouse also reports stylesheet/cache opportunities; production cache behavior is controlled by the host.

## Troubleshooting

- **An article is missing in production:** check `draft`, the UTC publication date, and whether the site was rebuilt. Seeing drafts locally is intentional.
- **Validation fails:** inspect the named file's ID, slug, known unique topics, calendar dates, and revision. IDs and slugs must be unique across all posts, including drafts.
- **Math appears as text or fails:** confirm balanced dollar delimiters and supported KaTeX syntax. Use display math for `\tag{...}`. Inspect build diagnostics; escape literal dollar signs in prose.
- **A diagram shows source instead of graphics:** confirm a `mermaid` fence and valid syntax. The source fallback is intentional if JavaScript is disabled or rendering fails. Check the browser console and that local diagram assets load beneath `SITE_BASE`.
- **Project-site CSS, images, or links return 404:** use the same `SITE_URL`/`SITE_BASE` for build and preview; open the correct base path; use `withBase()` for new internal links instead of hardcoding `/`. Do not prepend the repository path in both configuration and content.
- **Copy is unavailable:** clipboard access needs a secure origin such as HTTPS or localhost. The code remains selectable, and the copy control reports failures.
- **The browser executable is missing:** run `npx playwright install chromium` after installing dependencies.

The approved requirements are in `docs/CODEX_SPEC_takeoff_log.md`. Maintenance conventions are in `AGENTS.md`. Deployment configuration follows the [Astro GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/); feeds use the [official Astro RSS integration](https://docs.astro.build/en/recipes/rss/).
