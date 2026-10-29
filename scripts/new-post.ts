import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parsePostFrontmatter, postSchema, type PostData } from '../src/lib/validation';
import { validateUniquePosts } from '../src/lib/post-utils';

const defaultPostsDirectory = fileURLToPath(new URL('../src/content/posts/', import.meta.url));

function normalizeSlug(title: string): string {
  return title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100).replace(/-$/, '') || 'entry';
}

async function listPosts(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry): Promise<string[]> => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listPosts(path);
    return entry.isFile() && /\.(md|mdx)$/.test(entry.name) ? [path] : [];
  }));
  return nested.flat();
}

function template(data: PostData): string {
  return `---\nlogId: ${data.logId}\nslug: ${data.slug}\ntitle: ${JSON.stringify(data.title)}\ndescription: ${JSON.stringify(data.description)}\npublishedAt: ${data.publishedAt}\nrevision: 1\ntags: [notes]\ndraft: true\n---\n\n<!-- Keep logId and slug unchanged after publication. Set draft: false only when ready. -->\n\n## The idea\n\nStart with the observation, question, or claim you want to explore.\n\n## References\n\nAdd sources and links that support the entry.\n`;
}

export async function createPost(title: string, options: { postsDirectory?: string; now?: Date } = {}): Promise<{ filePath: string; data: PostData }> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) throw new Error('Provide a nonempty post title. Usage: npm run new:post -- "Post title"');
  const directory = resolve(options.postsDirectory ?? defaultPostsDirectory);
  await mkdir(directory, { recursive: true });
  const existing = await Promise.all((await listPosts(directory)).map(async (filePath) => ({
    id: filePath, data: parsePostFrontmatter(await readFile(filePath, 'utf8'), filePath),
  })));
  validateUniquePosts(existing);
  const logId = existing.reduce((max, post) => Math.max(max, post.data.logId), 0) + 1;
  const usedSlugs = new Set(existing.map(({ data }) => data.slug));
  const stem = normalizeSlug(trimmedTitle);
  const now = options.now ?? new Date();
  const publishedAt = now.toISOString().slice(0, 10);
  for (let suffix = 1; ; suffix += 1) {
    const slug = suffix === 1 ? stem : `${stem}-${suffix}`;
    if (usedSlugs.has(slug)) continue;
    const data = postSchema.parse({ logId, slug, title: trimmedTitle, description: 'A brief summary of this entry.', publishedAt, revision: 1, tags: ['notes'], draft: true });
    const filePath = join(directory, `${String(logId).padStart(3, '0')}-${slug}.md`);
    try {
      // Exclusive creation makes a filename collision safe even after scanning.
      await writeFile(filePath, template(data), { encoding: 'utf8', flag: 'wx' });
      return { filePath, data };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue;
      throw error;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  createPost(process.argv.slice(2).join(' ')).then(({ filePath }) => {
    console.log(`Created draft: ${filePath}`);
  }).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
