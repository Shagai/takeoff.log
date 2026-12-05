import { readFile } from 'node:fs/promises';
import { defineCollection } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { parsePostFrontmatter, postSchema } from './lib/validation';
import { validateUniquePosts } from './lib/post-utils';

// Technical demos are opt-in fixtures, not entries that consume publishing IDs.
const previewExamples = import.meta.env.DEV && process.env.TAKEOFF_LOG_EXAMPLES === '1';
const postFiles = glob({
  pattern: previewExamples ? 'examples/**/*.{md,mdx}' : 'posts/**/*.{md,mdx}',
  base: './src/content',
  // Keep every source visible: custom slugs must not overwrite another entry.
  generateId: ({ entry }) => entry,
});

const validatedPostFiles: Loader = {
  name: 'validated-post-files',
  async load(context) {
    await postFiles.load({
      ...context,
      async parseData(options) {
        if (!options.filePath) return context.parseData(options);
        const sourceData = parsePostFrontmatter(await readFile(options.filePath, 'utf8'), options.filePath);
        return context.parseData({ ...options, data: { ...options.data, ...sourceData } });
      },
    });
    validateUniquePosts(Array.from(context.store.values()).map((entry) => ({ id: entry.id, data: postSchema.parse(entry.data) })));
  },
};

export const collections = {
  posts: defineCollection({ loader: validatedPostFiles, schema: postSchema }),
};
