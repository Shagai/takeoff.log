# takeoff.log maintenance

- Read `docs/CODEX_SPEC_takeoff_log.md` for the approved product and visual requirements. Preserve the restrained green terminal interface, serif article prose, and vertical archive timeline.
- Keep `logId` and `slug` immutable after publication. Never derive identity from sort position, filenames, or Git commit counts. Check uniqueness across drafts as well as public posts.
- New posts are drafts by default. Use `npm run new:post -- "Title"`. Production must exclude drafts and future-dated entries from every listing, route, feed, and sitemap; development previews must be visibly labeled.
- Centralize publication rules in `src/lib/content.ts` and its helpers, and URL construction in `src/lib/paths.ts`. Respect `SITE_BASE` exactly once for links, images, metadata, and assets.
- Use native Astro and plain CSS. Add browser JavaScript only for a necessary progressive enhancement; preserve useful HTML without JavaScript. Load Mermaid only on articles that need it.
- Keep author information and current activities factual and owner-editable. Do not invent posts, personal history, social accounts, or a GitHub identity.
- MDX is trusted repository code. Do not add remote/untrusted MDX execution, tracking, server infrastructure, or secrets needed for ordinary builds.
- Verify relevant changes before claiming completion: `npm run check`, `npm test`, `npm run build`, `npm run test:build`, and `npm run test:e2e`. The production acceptance script uses an isolated temporary copy, so do not modify real posts just to test publishing. Review narrow layouts, keyboard focus, and no-JavaScript reading after interface changes.
- Update README authoring/configuration instructions when behavior changes. Report measured performance results honestly; do not claim unrun tests or Lighthouse scores.
- Do not create a remote repository, push, or deploy without the user's explicit instruction. Keep unrelated changes intact.
