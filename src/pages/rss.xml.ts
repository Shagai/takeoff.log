import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { siteConfig } from '../data/site';
import { getPublishedPosts } from '../lib/content';
import { absoluteUrl } from '../lib/paths';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPublishedPosts();

  return rss({
    title: siteConfig.name,
    description: siteConfig.description,
    site: absoluteUrl('/', site),
    trailingSlash: true,
    customData: '<language>en</language>',
    items: posts.map(({ data }) => ({
      title: data.title,
      description: data.description,
      pubDate: new Date(`${data.publishedAt}T00:00:00.000Z`),
      link: absoluteUrl(`/entries/${data.slug}/`, site),
      categories: data.tags,
    })),
  });
};
