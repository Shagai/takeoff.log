# takeoff.log Implementation Plan

> **For agentic workers:** Execute the independent work packages below in the shared workspace. Use test-first checks for content, URL, and authoring behavior; finish with an independent review and integrated browser checks.

**Goal:** Build the complete static engineering journal specified by the user, ready for local authoring and GitHub Pages.

**Architecture:** Native Astro pages and components render a validated Markdown/MDX collection. Shared helpers own stable identity, publication rules, UTC dates, and base-aware URLs. Small article-only scripts progressively enhance otherwise readable HTML.

**Tech Stack:** Current stable Astro, strict TypeScript, npm, Node 24 LTS, plain CSS, Shiki, KaTeX, Mermaid, Vitest and Playwright.

**Spec:** `/Users/jorge/Downloads/CODEX_SPEC_takeoff_log.md` (copied to `docs/CODEX_SPEC_takeoff_log.md` for portability).

## Global constraints

- Name `takeoff.log`, wordmark `takeoff.log_`, subtitle `Notes from free fall into the singularity.`
- Preserve the approved green terminal palette, serif article prose, vertical archive timeline, and responsive accessibility.
- All examples are drafts. Production excludes drafts and future posts everywhere; development clearly marks previews.
- Never change existing log IDs or slugs; no invented biography, identity, publication, or current activity.
- No framework islands, tracking, server, accounts, or external runtime fonts.
- Local implementation only; no GitHub repository creation, push, or deployment.

## Review focus

1. Nested content paths and slug overrides: filename changes must preserve links and valid source-history paths.
2. Empty/all-draft collection: production must build with honest empty states, no article routes, and valid feeds.
3. Project base plus already-prefixed URLs: navigation, metadata, feeds, images, and diagram bundles must apply the base once.
4. Malformed calendar dates and date-only publication boundaries: reject impossible dates and compare in UTC.
5. No JavaScript and narrow screens: prose, diagram source, tables, equations, and links remain usable.

## Task 1 — Content and authoring (agent)

Files: `src/data/topics.ts`, `src/lib/{validation,dates,reading-time,post-utils,content}.ts`, `src/content.config.ts`, `scripts/new-post.ts`, `tests/content.test.ts`, `tests/new-post.test.ts`.

Interfaces: `topics` keyed configuration; `PostData` schema type; `Post = CollectionEntry<'posts'>`; `getPosts({includeDrafts?: boolean})`; `getPublishedPosts()`; `isPublished(data, now?)`; `sortPosts(posts)`; `formatLogId(number)`; `formatDate(YYYY-MM-DD)`; `readingTime(markdown)`; `groupPostsByMonth(posts)`; `validateUniquePosts(posts)`.

- [x] Write and run failing validation, stable-history, sorting, filtering, and CLI collision tests.
- [x] Implement the schema, collection, helpers and draft CLI; rerun tests.
- [x] Verify unknown/duplicate tags, impossible dates, metadata defaults, duplicate identity including drafts, and future exclusion.

## Task 2 — Site shell and public pages (agent)

Files: `src/styles/global.css`, `src/layouts/BaseLayout.astro`, components `SiteHeader`, `SiteFooter`, `ArticleRow`, `TimelineArchive`, `TopicTag`, `SEO`; pages home/archive/topics/about/now/404; `src/data/{site,now}.ts`; favicon and OG SVG.

Consumes content helpers above and `withBase(path)`, `absoluteUrl(path, site?)` from `src/lib/paths.ts`. `BaseLayout` props: title, description?, noindex?, article?; slot for content and named head. `ArticleRow` takes `post`; `TopicTag` takes `tag`; `TimelineArchive` takes `posts`.

- [x] Implement responsive empty and populated states from real collection data.
- [x] Add accessible navigation, metadata, footer, editable profile/now state and local fonts.
- [x] Browser-check all public routes at 375, 768, and 1440 pixels once integrated.

## Task 3 — Technical articles (primary)

Files: Astro/package configuration, URL helpers/tests, article layout/route/styles, TOC/progress/copy/Mermaid/Figure/chart components, Markdown processing plugins, two draft fixtures and local SVG image.

- [x] Pin compatible current stable dependencies and Node 24; test URL configuration for root/project/custom domains.
- [x] Implement article metadata, navigation, math/highlighting, table wrappers and heading anchors.
- [x] Add lazy Mermaid rendering with source fallback and accessible static chart components.
- [x] Add both draft fixtures, exercising Markdown and MDX technical writing.
- [x] Verify development renders both fixtures and production excludes them.

## Task 4 — Distribution and acceptance (agent then integrated)

Files: RSS/robots routes, CI/deploy workflows, README, AGENTS, Playwright config and acceptance tests.

- [x] Add feeds and GitHub Pages configuration respecting root and project bases.
- [x] Run check/unit/build and browser tests including published test fixtures and all-draft production.
- [x] Run accessibility/overflow/no-JS checks and Lighthouse where available.
- [x] Independent review, fix actionable findings, rerun relevant checks, document measured results and manual setup.

## Implementation decisions

- The directory is empty and has no Git history, so work happens directly here without an additional worktree.
- The user's request to implement the supplied approved specification authorizes implementation; no redundant design approval is needed.
- Use localhost as the honest default site origin until deployment identity is supplied; GitHub Actions infers Pages identity.
- Testing may create temporary published fixtures, but they must be removed and the final production build must contain only public real content.

## Verification record

- Implemented all four work packages with two repository drafts and no real publications or fabricated identity.
- Used Astro 7.4.4 and its explicit unified Markdown processor to retain remark/rehype math support; Node 24.22.2 used for verification.
- 52 unit tests; 11 browser tests including WCAG 2.1 A/AA, no-JS, four responsive widths, clipboard, and Mermaid.
- Four isolated production acceptance builds cover populated/empty root and project deployments.
- Independent review caught empty Actions variables, URL traversal in table cells, repeated base prefixes, and fence-variant detection. Fixed these and the browser runner's Astro foreground lifecycle.
- Local mobile Lighthouse: homepage and technical article 100 performance/accessibility/best-practices/SEO. See README for measurement limits.
- No repository, remote, push, or deployment was created. GitHub account/domain configuration remains intentionally unset.
