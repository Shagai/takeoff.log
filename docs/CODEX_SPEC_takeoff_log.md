# takeoff.log — Codex implementation specification

**Status:** Approved design, implementation requested  
**Version:** 1.0 · 29 October 2026  
**Target:** Static personal technology blog hosted on GitHub Pages  
**Instruction to Codex:** Build the complete working application in the current repository. This is an implementation task, not a request for another mockup or a design proposal. Make reasonable engineering decisions where details are unspecified, document those decisions, and verify the result. Do not publish, create a GitHub repository, or push changes without the user's explicit instruction.

## 1. Product and identity

- **Name / HTML title:** `takeoff.log`
- **Visual wordmark:** `takeoff.log_` (trailing underscore in green)
- **Permanent subtitle:** `Notes from free fall into the singularity.`
- **Short description:** `Technical notes from an accelerating world.`
- **Editorial scope:** AI, C++, systems engineering, infrastructure, physics, economics, the technological future, and occasional personal observations.
- **Personality:** Thoughtful engineer's journal; technically rigorous, curious, restrained, and slightly science-fictional. The blog documents developments and predictions rather than asserting that the singularity is inevitable or has a known date.
- **Language:** English initially. No localization framework in v1.

**Design constraint:** The site must resemble a polished engineering terminal, *not* a fake full-screen terminal emulator or flashy cyberpunk dashboard. Prioritize fast loading, contrast, usability, and excellent long-form reading.

## 2. Stack and architectural constraints

Use:

- Current stable **Astro**, static output, with strict **TypeScript** and native `.astro` components.
- **Markdown and MDX**, via Astro's Content Layer / content collections (`src/content.config.ts`, `defineCollection`, `glob` loader, Zod schema). Markdown is the default authoring format; MDX enables richer technical components.
- **Plain CSS** with custom properties and component-scoped styles. Avoid Tailwind, CSS-in-JS, heavy UI libraries, and React/Vue/Svelte unless strictly necessary (none should be needed in v1).
- **Shiki** for build-time syntax highlighting; **remark-math + rehype-katex + KaTeX stylesheet** for math; GitHub-flavored Markdown for tables and footnotes.
- **Mermaid** for diagrams, loaded only on article pages that actually contain diagrams.
- Official **@astrojs/rss**, **@astrojs/sitemap**, and **@astrojs/mdx** integrations.
- Locally hosted open-source fonts (for example `@fontsource/ibm-plex-mono` and `@fontsource/source-serif-4`), without runtime font CDN dependencies.
- Minimal browser JavaScript for article progress, optional active-TOC highlighting, code-copy buttons, and diagram rendering. Everything else should work as static HTML.
- **npm**, with committed lockfile; pin a compatible current LTS Node version (prefer Node 24 if supported by the installed Astro release).

Do **not** introduce a server, database, authentication, comments backend, CMS, analytics/tracking, ad scripts, cookie banner, or client-rendered SPA. Do not require secrets for ordinary builds. Treat MDX as trusted repository-authored content; do not execute arbitrary untrusted content.

## 3. Visual design tokens

Use the approved terminal-green palette:

| Role | Value |
|---|---|
| Background | `#0D1117` |
| Main text | `#DCE5DF` |
| Muted text | `#8B9992` |
| Terminal accent | `#7EE787` |
| Borders | `#29372F` |
| Subtle panel | `#111B16` |
| Code background | `#10171C` |

Define these in a central stylesheet as CSS variables. Meet WCAG AA text contrast (adjust secondary text colors if necessary). Keep colored accents infrequent and meaningful. Use no shadows/glows beyond a nearly invisible highlight for the current timeline entry.

Typography:

- Brand, navigation, dates, entry labels, TOC, code, equations' labels, and interface: **IBM Plex Mono**.
- Long-form article prose: **Source Serif 4** (or equivalent highly readable locally hosted serif), approximately `18px / 1.8` on desktop and `16–17px / 1.75` on mobile.
- Headlines remain mono. Aim for a body measure around **65–75 characters**. Do not use monospaced body prose throughout long articles: the preview's typography toggle was a design comparison, not a requested production feature.
- Consistent responsive typography using `clamp()`; visible focus indicators and readable text at 200% zoom.

Spacing/layout:

- Main site max width approximately **1100px**, centered.
- Home/archive content primarily **760–820px** wide.
- Article layout on desktop: reading column approximately **680–720px**, plus a **190–220px** sticky table-of-contents column, with an appropriate gap.
- At narrow breakpoints, use a single reading column; do not display an intrusive sidebar.
- Subtle horizontal rules; minimal borders; no giant imagery or generic cards.

Brand details:

- Top-left small path cue: `~/thoughts/`.
- On the homepage, large `takeoff.log_` wordmark followed by the exact subtitle and short description.
- Use realistic terminal prompts such as `$ ls -t entries/`, `$ cat entries/005.md`, `$ cat archive/timeline.log`, without pretending these execute commands.
- An SVG favicon based on `>_` or `t_`, with accessible/appropriate colors; a simple static social sharing image with site name and subtitle.
- No persistent blinking animation. If any cursor animation exists, it must be subtle and disabled by `prefers-reduced-motion`.

## 4. Required pages and routing

Use a common `BaseLayout.astro` for header, footer, metadata, and site navigation. Navigation items must all work.

### `/` — Homepage

- Compact top navigation: `HOME / ARCHIVE / TOPICS / ABOUT / NOW / RSS` (RSS may use a feed icon instead of text).
- Brand hero: `takeoff.log_`, the exact subtitle, and the short description.
- Command cue `$ ls -t entries/ | head`.
- List the **six most recent published entries** using simple dated rows: date, title, short description, and optional small tags. No large cards or thumbnails. Titles link to actual articles.
- Command cue `$ ls topics/`, followed by compact topic/folder links.
- A brief, editable About snippet and small footer with GitHub/RSS links.
- Provide an attractive **empty state** if nothing is published; never show invented article entries as real publications.

### `/archive/` — Chronological transmission timeline (approved design)

This page should visually reproduce the previously approved concept:

- Terminal cue `$ cat archive/timeline.log`.
- Heading: **Transmission history**.
- Short intro: `A chronological record of ideas, observations, and predictions from an accelerating world.`
- **Vertical connecting line**, circular markers, dates to the left and text to the right. Newest at the top.
- Group entries by **year**, then **month**, with readable dividers and labels (e.g. `2026`, `OCTOBER / 2026`).
- Every timeline node includes the date, permanent identifier such as `LOG_005`, title, short description, and linked topic tags.
- Highlight the most recently published entry subtly; no fake live-status claims.
- Timeline ends in `BEGINNING OF RECORD`. All entries are generated from the content collection; nothing hardcoded.
- On small screens, retain a clear vertical timeline with the date and content repositioned to avoid overflow.
- Exclude drafts and future-dated entries from production.

### `/entries/[slug]/` — Individual article

- Same global navigation and palette; breadcrumb-like terminal cue at top.
- Header includes `LOG_###`, title, summary/deck, original publication date, approximate reading time, tags, revision, and optional last-updated date.
- Default **distraction-free reading**: narrow article column, generous paragraphs, clear headings, first-class links and footnotes.
- Desktop sticky table of contents built from `h2` and `h3` headings with functioning anchors. Suppress it when the article has no meaningful headings; hide on mobile. Active-section indication should be progressive enhancement only.
- Subtle scroll-progress bar at the top of article viewport. No jumping or layout shift.
- Optional article `thesis` frontmatter may render as a restrained `>_ THE CENTRAL IDEA` panel. Omit the panel if the field is absent.
- Full technical content support per section 6.
- Bottom: `END OF ENTRY — LOG_###`, compact author block (author text configurable), links to previous/next published articles, archive link, and GitHub source/history link where available.
- Keep article URLs immutable even if title or publication date later changes.

### `/topics/` and `/topics/[slug]/`

- Index of topics with real article counts (published posts only).
- Each topic page lists matching articles in reverse chronological order using the homepage row aesthetic.
- Topic names and descriptions come from a small typed configuration file; reject unknown topic keys during validation rather than creating broken tag links.
- Initial topics: `ai`, `systems`, `cpp`, `physics`, `infrastructure`, `economics`, `futures`, `notes`. Topics with no published entries may be omitted from the visible index.

### `/about/`

- Short, editable introduction explaining the purpose of the blog and its engineering/scientific perspective.
- Use `Jorge` as an editable display name. Do not invent biographical achievements, employers, educational credentials, social handles, photos, or personal details.
- A concise explanation of the site's name and subtitle is appropriate. Editable GitHub link only when the repository identity is known.

### `/now/`

- Small, intentionally human page describing current projects, ideas, and reading.
- Content can be Markdown or data-driven, editable without modifying components.
- Display a real, manually maintained `Last updated` date. If not yet filled in, display a clear placeholder or empty state; do not fabricate current activities.

### Other routes

- `/rss.xml`: valid RSS 2.0 feed for published articles, ordered newest-first and respecting base paths.
- `/sitemap-index.xml` (or the filename generated by the official sitemap integration), correctly including only public pages.
- `/robots.txt` with a correct sitemap URL.
- `/404.html`: custom themed static fallback for GitHub Pages with a working home link.

## 5. Content model and stable history

Use `src/content/posts/**/*.{md,mdx}` and a typed Content Collection with at least this frontmatter shape:

```yaml
---
logId: 5
slug: compute-is-the-new-infrastructure
title: "Compute is the new infrastructure"
description: "Power, chips, and the physical limits of scaling."
publishedAt: 2026-10-29
updatedAt: 2026-10-29
revision: 1
tags: [ai, infrastructure, economics]
thesis: "Intelligence may scale in software, but its infrastructure obeys physics."
draft: true
---
```

This is an **illustrative draft**, not a claim that the user published it. Implement Zod validation: positive integer `logId`, normalized unique `slug`, nonempty title and description, valid dates, positive integer revision, known unique topic keys, optional thesis and updated date, `draft` defaulting to **true** for safe publishing. Reject `updatedAt < publishedAt`. Use `YYYY-MM-DD` dates and UTC calendar formatting to avoid timezone off-by-one errors.

**Historical identifier rules:**

1. Display `logId=5` as `LOG_005` using minimum three-digit padding; never calculate it from list index or dynamically renumber older articles.
2. Validate uniqueness of **both** `logId` and `slug` at build/test time, including drafts.
3. Stable permalink: `/entries/<slug>/` (do not put date or `LOG_###` in the URL).
4. Dates govern archive order; ties break by descending `logId`. IDs represent a permanent entry identity, not a volatile sort position.
5. `revision` and `updatedAt` are explicitly maintained frontmatter metadata, **not** invented from Git commit count. When a public GitHub repo is configured, link to the post's actual file history on GitHub; hide that link if the URL cannot be made valid.
6. Derive reading time (approximately 200 words/minute, excluding or reasonably discounting code blocks). Display as an estimate.
7. Exclude drafts and unpublished future-dated entries from production HTML routes, archive, topic counts, RSS, and sitemap. During local development, preview drafts with an unmistakable `DRAFT` indicator.
8. A source filename can change without changing the permalink or ID. Instruct authors not to change `logId` or `slug` after publication.

Implement a simple CLI command `npm run new:post -- "Post title"` that creates a new draft with the next unused numeric `logId`, a unique normalized slug, current UTC date, revision 1, a valid starter topic, and a readable Markdown template. It must not overwrite existing files.

## 6. First-class technical content

The following are **required capabilities**, not optional future work:

**Mathematics**
- Inline `$...$` and block `$$...$$` mathematics using KaTeX.
- Clear presentation and horizontal overflow handling for long expressions, without overflow of the whole viewport.
- Allow explicit equation numbering using LaTeX `\tag{1}` (or an equivalent documented mechanism). Mathematical notation must render in normal builds with no client-side MathJax dependency.

**Source code**
- Fenced Markdown code blocks with syntax highlighting for C++, Python, Rust, Bash, TypeScript, JSON, CMake, etc.
- Language label when known; readable horizontal scrolling for long lines; accessible **Copy** control with success feedback.
- Preserve indentation, enable selecting code, and avoid oversized buttons or code widgets.
- Prefer build-time highlighting; no browser-side syntax highlighting for ordinary code.

**Diagrams, figures, and charts**
- Support fenced `mermaid` diagrams in Markdown and MDX. Exclude `mermaid` from ordinary code highlighting and transform/render it deliberately. Use Mermaid's strict security mode. Only load the Mermaid runtime on pages containing diagrams; retain a readable text/fallback when JS is disabled or rendering fails.
- Provide an MDX `Figure` component with local image, meaningful alt text, optional title/caption, and automatically responsive sizing. Standard Markdown images must also work.
- Provide basic **static SVG** `LineChart` and `BarChart` MDX components for small data-driven figures. Accept explicit numeric data, axes/units and caption; include an accessible text description or companion data table. Do not pull in an interactive dashboard framework just to render charts.
- Responsive tables, including wide technical tables that scroll within their own container on mobile; visible table headings and captions where supplied.
- GitHub-flavored footnotes, reference links, and a normal `References` heading for bibliography-style citations.

**Readable technical writing**
- `h2`/`h3` anchor links, blockquotes, lists, definition-like content if practical, inline code, and consistent code/figure numbering styles.
- Maintain strong visual distinction between prose, equations, figures, and code, without turning each into a brightly colored card.
- Demonstrate all features with one `.md` and one `.mdx` example stored as **drafts**. These are fixtures for development, not published opinions or posts.

## 7. Components and proposed project layout

Use roughly this structure, adapting where Astro conventions require:

```text
.github/workflows/
  ci.yml
  deploy.yml
public/
  favicon.svg
  og-default.svg
src/
  components/
    SiteHeader.astro
    SiteFooter.astro
    ArticleRow.astro
    TimelineArchive.astro
    TopicTag.astro
    TableOfContents.astro
    ReadingProgress.astro
    CodeCopy.astro
    Figure.astro
    LineChart.astro
    BarChart.astro
    MermaidDiagram.astro
    SEO.astro
  content/
    posts/
      001-initializing-the-log.md
      002-technical-demo.mdx
  content.config.ts
  data/
    site.ts
    topics.ts
  layouts/
    BaseLayout.astro
    ArticleLayout.astro
  lib/
    content.ts
    paths.ts
    dates.ts
    reading-time.ts
    validation.ts
  pages/
    index.astro
    archive/index.astro
    topics/index.astro
    topics/[slug].astro
    entries/[slug].astro
    about.astro
    now.astro
    rss.xml.ts
    robots.txt.ts
    404.astro
  styles/
    global.css
    article.css
scripts/
  new-post.mjs (or .ts)
tests/
  ...
astro.config.mjs
package.json
package-lock.json
tsconfig.json
README.md
```

The structure is guidance, not an excuse for unnecessary files or duplicate logic. Centralize published-post filtering, sorting, tag validation, URL generation, and formatting in reusable helpers.

## 8. GitHub Pages and URL correctness

The repository may be a **project site** such as `https://USERNAME.github.io/takeoff-log/`, a **user site** such as `https://USERNAME.github.io/`, or eventually a **custom domain**. No GitHub username or custom domain has yet been specified: **do not invent one**.

- Configure `site` and `base` correctly using build environment configuration. Prefer `SITE_URL` and `SITE_BASE` overrides, with reasonable GitHub Actions inference from `GITHUB_REPOSITORY` for default GitHub Pages deployments.
- For a project repository named `takeoff-log`, default to base path `/takeoff-log/`; for `USERNAME.github.io`, default to `/`; for custom domains support `/` explicitly.
- Centralize URL helpers and apply the base exactly **once** to all navigation, pages, styles, favicon, social metadata, canonical links, RSS items, and sitemap. Never hardcode root-absolute paths that break when served under `/takeoff-log/`.
- Set `trailingSlash: 'always'` (or use a consistently tested equivalent), and make internal/absolute canonical URLs agree.
- Use an official Astro-to-GitHub-Pages Actions workflow: install with lockfile, check/test/build, upload, deploy with `pages: write` and `id-token: write` permissions and the `github-pages` environment. Deploy on pushes to `main` and `workflow_dispatch`, not on pull requests.
- A separate CI workflow should run type checks, validation, unit tests, and build on PRs. If using shared jobs, avoid accidentally deploying unreviewed pull requests.
- Document GitHub repository **Settings → Pages → Source: GitHub Actions**.
- Ensure GitHub Pages correctly serves `/404.html` and that all assets and article links work under the configured base.
- Do not deploy or push on behalf of the user unless instructed.

Reference documentation for implementation:
- https://docs.astro.build/en/guides/deploy/github/
- https://docs.astro.build/en/guides/content-collections/
- https://docs.astro.build/en/guides/syntax-highlighting/
- https://docs.astro.build/en/recipes/rss/

## 9. Accessibility, performance, and SEO

- Semantic HTML: `<header>`, `<nav>`, `<main>`, `<article>`, `<time>`, `<figure>`, and `<footer>` where appropriate; exactly one primary `h1` per page.
- Working skip-to-content link, visible keyboard focus, keyboard-accessible controls, descriptive link text, meaningful image alt attributes, responsive article headings, and `prefers-reduced-motion` support.
- No horizontal overflow at **320px** viewport width except intentional inner scrolling for code, equations, or tables.
- Primary content must be readable without JavaScript. Progress bar, code-copy, active TOC, and rendered Mermaid are enhancements, not blockers.
- Preload only critical self-hosted font assets; avoid unnecessary external calls. Avoid large JavaScript bundles; lazy-load Mermaid.
- Unique page titles and descriptions, absolute canonical URLs, Open Graph/Twitter meta, default OG graphic, RSS autodiscovery, valid sitemap and robots.txt, and `BlogPosting` JSON-LD on entries.
- No traffic tracking, analytics, or third-party embeds by default.
- Aim for Lighthouse mobile performance **90+** and accessibility **95+** on representative pages where feasible; document measured results and any constraints. Do not claim perfect scores without running the tests.

## 10. Tests and acceptance criteria

Use a lightweight unit-test framework and browser smoke tests (for example Vitest + Playwright, with axe accessibility checks if available). Provide npm scripts: `dev`, `build`, `preview`, `check`, `test`, `test:e2e`, and `new:post` (plus lint/format scripts if configured).

**Core tests:**

1. **Content validation:** duplicate log IDs, duplicate slugs, unknown topic, invalid date, and invalid revision fail with useful messages.
2. **History stability:** adding a new article never renumbers previous `LOG_###` IDs or changes existing permalinks.
3. **Sorting:** archive is newest-first, grouped by year/month, and date ties use the specified ID ordering.
4. **Draft isolation:** drafts/future-dated entries do not appear in production index, archive, topics, RSS, sitemap, or generated article routes; local draft preview is clearly labeled.
5. **Rendering:** both `.md` and `.mdx` sample articles render math, highlighted code, copy buttons, footnotes, Mermaid, figures, and charts. Mermaid has a usable non-JS fallback.
6. **Navigation:** Home, Archive, Topics, About, Now, RSS, article links, previous/next, heading anchors, and 404 all work.
7. **Responsive:** verify at approximately 375px, 768px, and 1440px widths. Check no page-wide overflow, accessible nav, responsive images/figures, and no article sidebar on small screens.
8. **Deployment:** build and smoke-test with both root `/` and project base `/takeoff-log/`; specifically validate canonical, RSS, CSS/JS assets, favicon, and all internal links. Build must also work when no entries are published.
9. **Accessibility:** check contrast, heading hierarchy, keyboard navigation, copy button labels/status, focus styling, and reduced-motion handling.
10. **No regressions:** `npm ci`, `npm run check`, `npm run test`, `npm run build`, and browser smoke tests all succeed.

## 11. Content and publishing policy

- Include a tasteful, polished **empty state** on public pages before the owner publishes their first real entry.
- Ship **two clearly marked draft examples**: one introductory Markdown post (e.g. `Initializing the log`) and one technical MDX showcase using KaTeX, C++, Mermaid, figures and a simple SVG chart. They should provide useful local visual previews without passing off fabricated opinions as authored public content.
- Do not fabricate a bio, social accounts, professional history, future posts, or published dates.
- New articles are created as `draft: true` and must be explicitly changed to `draft: false` for publication.
- `README.md` must explain: setup, local preview (including drafts), creating a post, editing metadata, publishing, assigning stable IDs, updating `Now`, configuring GitHub Pages for project/user/custom domains, and troubleshooting math/Mermaid/assets.
- Provide an `AGENTS.md` with concise project-specific maintenance conventions for future Codex runs: stable log IDs/slugs, no unnecessary JavaScript, preserve archive design, tests before completion, and no deployment without approval.

## 12. Codex work sequence and final deliverables

1. Inspect the existing repository; do not overwrite unrelated work. If it is empty, scaffold the Astro/TypeScript project.
2. Implement design tokens, base layout, navigation, page templates, and responsive site styles.
3. Implement validated Markdown/MDX content collections, immutable log IDs, and reusable content/URL helpers.
4. Implement the homepage, chronological timeline archive, article page, topics, About, Now, and empty states.
5. Implement all technical content features: math, syntax highlighting/copy, Mermaid, figures, static charts, tables, and footnotes.
6. Add RSS, SEO, sitemap, 404, tests, CI, and GitHub Pages deployment workflow.
7. Add draft sample posts, README, AGENTS.md, and `new:post` command.
8. Run the full test/build suite; resolve failures rather than leaving TODOs for required functionality.
9. Give a concise final implementation report: files created, decisions made, test results, commands to run locally, and any *manual* GitHub Pages steps remaining. Clearly identify anything not implemented.

**Definition of done:** This is a real, responsive, accessible, static GitHub Pages blog that visually matches the approved dark-green terminal concept. The Homepage has simple dated entry rows; the Archive has the **vertical transmission-history timeline**; articles have excellent long-form typography and first-class technical content; all content comes from Git-tracked Markdown/MDX files with stable `LOG_###` IDs. A user can clone the repository, run it locally, author a draft, publish it, and deploy it through GitHub Actions without maintaining a server.
