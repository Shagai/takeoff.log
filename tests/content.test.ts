import { describe, expect, it } from 'vitest';
import { parsePostFrontmatter, postSchema } from '../src/lib/validation';
import { formatDate, formatLogId } from '../src/lib/dates';
import { readingTime } from '../src/lib/reading-time';
import { groupPostsByMonth, isPublished, sortPosts, validateUniquePosts } from '../src/lib/post-utils';

const metadata = {
  logId: 5, slug: 'a-stable-address', title: 'A title', description: 'A short description.',
  publishedAt: '2026-10-29', revision: 1, tags: ['notes'],
};

function post(logId: number, publishedAt: string, overrides = {}) {
  return { id: `source-${logId}.md`, data: postSchema.parse({ ...metadata, logId, slug: `entry-${logId}`, publishedAt, ...overrides }) };
}

describe('frontmatter validation', () => {
  it('defaults new and unspecified entries to drafts', () => {
    expect(postSchema.parse(metadata).draft).toBe(true);
  });

  it('normalizes YAML Date values to UTC date-only strings', () => {
    const data = postSchema.parse({ ...metadata, publishedAt: new Date('2024-02-29T00:00:00Z') });
    expect(data.publishedAt).toBe('2024-02-29');
  });

  it.each(['2026-02-29', '2026-02-31', '2026-13-01', '2026-00-01', '2026-10-32', '10/29/2026', '2026-1-2', '2026-10-29T00:00:00Z', '0000-01-01'])('rejects invalid calendar date %s', (publishedAt) => {
    expect(() => postSchema.parse({ ...metadata, publishedAt })).toThrow(/date|YYYY-MM-DD/i);
  });

  it('rejects invalid Date objects', () => {
    expect(() => postSchema.parse({ ...metadata, publishedAt: new Date('invalid') })).toThrow();
  });

  it.each(['2026-02-31', '!!timestamp 2026-02-31'])('rejects impossible YAML date %s before a parser can normalize it', (date) => {
    const source = `---\nlogId: 5\nslug: a-stable-address\ntitle: A title\ndescription: A description\npublishedAt: ${date}\nrevision: 1\ntags: [notes]\n---\n`;
    expect(() => parsePostFrontmatter(source, 'invalid-calendar.md')).toThrow(/invalid-calendar.md.*date|date.*YYYY-MM-DD/is);
  });

  it('rejects updates earlier than publication', () => {
    expect(() => postSchema.parse({ ...metadata, updatedAt: '2026-10-28' })).toThrow(/updatedAt.*publishedAt/i);
  });

  it.each([0, -1, 1.5])('rejects invalid permanent ID %s', (logId) => {
    expect(() => postSchema.parse({ ...metadata, logId })).toThrow(/logId/i);
  });

  it.each([0, -1, 1.5])('rejects invalid revision %s', (revision) => {
    expect(() => postSchema.parse({ ...metadata, revision })).toThrow(/revision/i);
  });

  it.each(['Hello-World', 'a/b', '../outside', 'two--hyphens', ' spaces ', ''])('rejects non-normalized slug %s', (slug) => {
    expect(() => postSchema.parse({ ...metadata, slug })).toThrow(/slug/i);
  });

  it('rejects unknown and repeated topic keys', () => {
    expect(() => postSchema.parse({ ...metadata, tags: ['unknown-topic'] })).toThrow(/topic|tags/i);
    expect(() => postSchema.parse({ ...metadata, tags: ['notes', 'notes'] })).toThrow(/unique|duplicate/i);
  });

  it.each(['title', 'description'])('rejects blank %s', (field) => {
    expect(() => postSchema.parse({ ...metadata, [field]: '   ' })).toThrow();
  });
});

describe('permanent history and ordering', () => {
  it('finds duplicate IDs even when one entry is a draft in another directory', () => {
    const entries = [post(5, '2026-10-29', { draft: false }), { ...post(5, '2026-10-29', { slug: 'different' }), id: 'nested/draft.mdx' }];
    expect(() => validateUniquePosts(entries)).toThrow(/duplicate logId.*5.*source-5.md.*nested\/draft.mdx/i);
  });

  it('finds duplicate custom slugs independently of source filenames', () => {
    const entries = [post(5, '2026-10-29'), post(9, '2026-10-28', { slug: 'entry-5' })];
    expect(() => validateUniquePosts(entries)).toThrow(/duplicate slug.*entry-5/i);
  });

  it('orders by publication day then descending ID without modifying input', () => {
    const entries = [post(5, '2026-10-28'), post(8, '2026-10-29'), post(10, '2026-10-29')];
    expect(sortPosts(entries).map(({ data }) => data.logId)).toEqual([10, 8, 5]);
    expect(entries.map(({ data }) => data.logId)).toEqual([5, 8, 10]);
  });

  it('retains identifiers and permalinks when a new entry is added', () => {
    const old = post(5, '2026-10-29', { slug: 'a-permanent-address' });
    const entries = sortPosts([old, post(20, '2026-10-30')]);
    expect(entries[1]!.data.slug).toBe('a-permanent-address');
    expect(formatLogId(entries[1]!.data.logId)).toBe('LOG_005');
    expect(formatLogId(1000)).toBe('LOG_1000');
  });

  it('groups sorted entries by UTC year and month', () => {
    const groups = groupPostsByMonth([post(1, '2025-12-31'), post(2, '2026-09-01'), post(3, '2026-10-29'), post(4, '2026-10-29')]);
    expect(groups.map(({ year, months }) => ({ year, months: months.map(({ month, label, posts }) => ({ month, label, ids: posts.map(({ data }) => data.logId) })) }))).toEqual([
      { year: '2026', months: [{ month: '10', label: 'OCTOBER / 2026', ids: [4, 3] }, { month: '09', label: 'SEPTEMBER / 2026', ids: [2] }] },
      { year: '2025', months: [{ month: '12', label: 'DECEMBER / 2025', ids: [1] }] },
    ]);
    expect(groupPostsByMonth([])).toEqual([]);
  });
});

describe('publication and presentation', () => {
  it('excludes drafts and future dates at the UTC publication boundary', () => {
    const now = new Date('2026-10-28T23:30:00-02:00');
    expect(isPublished(post(1, '2026-10-29', { draft: false }).data, now)).toBe(true);
    expect(isPublished(post(2, '2026-10-30', { draft: false }).data, now)).toBe(false);
    expect(isPublished(post(3, '2026-10-29').data, now)).toBe(false);
  });

  it('formats dates without shifting to the previous local day', () => {
    expect(formatDate('2026-01-01')).toBe('01 Jan 2026');
    expect(formatDate('2024-02-29')).toBe('29 Feb 2024');
  });

  it('estimates prose reading time while excluding fenced code and frontmatter', () => {
    const text = `---\ntitle: "${'metadata '.repeat(600)}"\n---\n\n${'word '.repeat(201)}\n\n\`\`\`cpp\n${'code '.repeat(800)}\n\`\`\`\n`;
    expect(readingTime(text)).toBe(2);
    expect(readingTime('A brief note.')).toBe(1);
  });
});
