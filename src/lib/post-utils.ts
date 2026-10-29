import type { PostData } from './validation';

export type PostLike = { id: string; data: PostData };

export function isPublished(data: Pick<PostData, 'draft' | 'publishedAt'>, now = new Date()): boolean {
  return !data.draft && data.publishedAt <= now.toISOString().slice(0, 10);
}

export function sortPosts<T extends PostLike>(posts: readonly T[]): T[] {
  return [...posts].sort((a, b) => b.data.publishedAt.localeCompare(a.data.publishedAt) || b.data.logId - a.data.logId);
}

export function validateUniquePosts(posts: readonly PostLike[]): void {
  const ids = new Map<number, string>();
  const slugs = new Map<string, string>();
  for (const post of posts) {
    const duplicateId = ids.get(post.data.logId);
    if (duplicateId !== undefined) throw new Error(`Duplicate logId ${post.data.logId}: ${duplicateId} and ${post.id}. IDs must remain unique, including drafts.`);
    const duplicateSlug = slugs.get(post.data.slug);
    if (duplicateSlug !== undefined) throw new Error(`Duplicate slug "${post.data.slug}": ${duplicateSlug} and ${post.id}. Slugs must remain unique, including drafts.`);
    ids.set(post.data.logId, post.id);
    slugs.set(post.data.slug, post.id);
  }
}

export type PostMonth<T extends PostLike> = { month: string; label: string; posts: T[] };
export type PostYear<T extends PostLike> = { year: string; months: PostMonth<T>[] };

export function groupPostsByMonth<T extends PostLike>(posts: readonly T[]): PostYear<T>[] {
  const years: PostYear<T>[] = [];
  for (const post of sortPosts(posts)) {
    const year = post.data.publishedAt.slice(0, 4);
    const month = post.data.publishedAt.slice(5, 7);
    let yearGroup = years.at(-1);
    if (yearGroup?.year !== year) {
      yearGroup = { year, months: [] };
      years.push(yearGroup);
    }
    let monthGroup = yearGroup.months.at(-1);
    if (monthGroup?.month !== month) {
      const name = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(`${year}-${month}-01T00:00:00Z`));
      monthGroup = { month, label: `${name.toUpperCase()} / ${year}`, posts: [] };
      yearGroup.months.push(monthGroup);
    }
    monthGroup.posts.push(post);
  }
  return years;
}
