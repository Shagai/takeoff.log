import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { createPost } from '../scripts/new-post';
import { postSchema } from '../src/lib/validation';

const temporaryDirectories: string[] = [];
async function directory() {
  const path = await mkdtemp(join(tmpdir(), 'takeofflog-authoring-'));
  temporaryDirectories.push(path);
  return path;
}
afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

function source(logId: number, slug: string) {
  return `---\nlogId: ${logId}\nslug: ${slug}\ntitle: "Existing entry"\ndescription: "A note."\npublishedAt: 2026-10-29\nrevision: 1\ntags: [notes]\ndraft: true\n---\n\nUnchanged content.\n`;
}

describe('new draft authoring', () => {
  it('creates valid safe frontmatter with the current UTC date', async () => {
    const root = await directory();
    const result = await createPost('A title: "quoted"', { postsDirectory: root, now: new Date('2026-10-28T23:30:00-02:00') });
    const text = await readFile(result.filePath, 'utf8');
    const data = postSchema.parse(matter(text).data);
    expect(data).toMatchObject({ logId: 1, slug: 'a-title-quoted', title: 'A title: "quoted"', publishedAt: '2026-10-29', revision: 1, tags: ['notes'], draft: true });
    expect(text).toContain('## The idea');
  });

  it('chooses the next ID above nested drafts and a unique slug', async () => {
    const root = await directory();
    await mkdir(join(root, 'nested'));
    const existingPath = join(root, 'nested', 'renamed.mdx');
    const existing = source(41, 'hello-world');
    await writeFile(existingPath, existing);
    const result = await createPost('Héllo, world!', { postsDirectory: root, now: new Date('2026-10-29T00:00:00Z') });
    expect(result.data.logId).toBe(42);
    expect(result.data.slug).toBe('hello-world-2');
    expect(await readFile(existingPath, 'utf8')).toBe(existing);
  });

  it('does not overwrite a conflicting filename even when its frontmatter differs', async () => {
    const root = await directory();
    const blocked = join(root, '002-new-entry.md');
    const existing = source(1, 'old-address');
    await writeFile(blocked, existing);
    const result = await createPost('New entry', { postsDirectory: root });
    expect(result.filePath).not.toBe(blocked);
    expect(result.data.logId).toBe(2);
    expect(result.data.slug).toBe('new-entry-2');
    expect(await readFile(blocked, 'utf8')).toBe(existing);
  });

  it('rejects invalid existing metadata rather than reusing a hidden identity', async () => {
    const root = await directory();
    await writeFile(join(root, 'broken.md'), source(8, 'a-valid-slug').replace('logId: 8', 'logId: nope'));
    await expect(createPost('New entry', { postsDirectory: root })).rejects.toThrow(/broken.md|logId/i);
  });

  it('rejects duplicate identities already present in the source tree', async () => {
    const root = await directory();
    await writeFile(join(root, 'one.md'), source(1, 'one'));
    await writeFile(join(root, 'two.md'), source(1, 'two'));
    await expect(createPost('New entry', { postsDirectory: root })).rejects.toThrow(/duplicate logId/i);
  });

  it('rejects an empty title before writing a file', async () => {
    const root = await directory();
    await expect(createPost('  ', { postsDirectory: root })).rejects.toThrow(/title/i);
  });
});
