import { z } from 'zod';
import matter from 'gray-matter';
import { parseDocument } from 'yaml';
import { topicKeys } from '../data/topics';

/** Calendar validation deliberately does not rely on Date's rollover behavior. */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1]!;
}

export const calendarDateSchema = z.preprocess((value) => {
  if (!(value instanceof Date)) return value;
  if (!Number.isFinite(value.getTime())) return undefined;
  // YAML date-only values are midnight UTC. Reject accidental time-of-day input.
  if (value.getUTCHours() || value.getUTCMinutes() || value.getUTCSeconds() || value.getUTCMilliseconds()) return undefined;
  return value.toISOString().slice(0, 10);
}, z.string().refine(isCalendarDate, 'Use a valid calendar date in YYYY-MM-DD format'));

export const postSchema = z.object({
  logId: z.number().int('logId must be an integer').positive('logId must be positive'),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be lowercase words separated by single hyphens'),
  title: z.string().trim().min(1, 'title must not be empty'),
  description: z.string().trim().min(1, 'description must not be empty'),
  publishedAt: calendarDateSchema,
  updatedAt: calendarDateSchema.optional(),
  revision: z.number().int('revision must be an integer').positive('revision must be positive'),
  tags: z.array(z.enum(topicKeys, { error: 'tags must use a known topic key' }))
    .refine((tags) => new Set(tags).size === tags.length, 'Topic keys must be unique'),
  thesis: z.string().trim().min(1, 'thesis must not be empty').optional(),
  draft: z.boolean().default(true),
}).superRefine((data, context) => {
  if (data.updatedAt && data.updatedAt < data.publishedAt) {
    context.addIssue({ code: 'custom', path: ['updatedAt'], message: 'updatedAt must not be earlier than publishedAt' });
  }
});

export type PostData = z.output<typeof postSchema>;

/** Preserve date strings before YAML timestamp coercion can hide impossible dates. */
export function parsePostFrontmatter(source: string, sourcePath = 'Post'): PostData {
  try {
    const parsed = matter(source, {
      engines: {
        yaml: (raw: string) => {
          const document = parseDocument(raw, { schema: 'core', merge: true, resolveKnownTags: false });
          if (document.errors.length) throw document.errors[0];
          return document.toJS();
        },
      },
    });
    return postSchema.parse(parsed.data);
  } catch (error) {
    throw new Error(`${sourcePath}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}
