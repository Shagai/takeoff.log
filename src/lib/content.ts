import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished, sortPosts, validateUniquePosts } from './post-utils';

export type Post = CollectionEntry<'posts'>;
export type { PostData } from './validation';
export { isPublished, sortPosts, groupPostsByMonth, validateUniquePosts } from './post-utils';

export async function getPosts({ includeDrafts = import.meta.env.DEV }: { includeDrafts?: boolean } = {}): Promise<Post[]> {
  const posts = await getCollection('posts');
  validateUniquePosts(posts);
  return sortPosts(includeDrafts ? posts : posts.filter(({ data }) => isPublished(data)));
}

/** Feeds and public counts stay public even when called by the development server. */
export async function getPublishedPosts(): Promise<Post[]> {
  return getPosts({ includeDrafts: false });
}
