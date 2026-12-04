import { getCollection, type CollectionEntry } from "astro:content";

export type JournalPost = CollectionEntry<"journal">;

/**
 * Published posts, newest first.
 * Drafts show up while you're running the site locally so you can preview
 * them, and are left out of the real build.
 */
export async function getPublishedPosts(): Promise<JournalPost[]> {
  const posts = await getCollection("journal", ({ data }) =>
    import.meta.env.PROD ? data.draft !== true : true
  );
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** A post's own page, or the external site it was originally published on. */
export function postHref(post: JournalPost): string {
  return post.data.externalUrl ?? `/dildaily/${post.slug}`;
}

export function isExternal(post: JournalPost): boolean {
  return Boolean(post.data.externalUrl);
}

/**
 * Frontmatter dates are parsed as UTC midnight, so format in UTC too —
 * otherwise a post dated the 30th reads as the 29th west of Greenwich.
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** 2026-07-30, for <time datetime="…"> and structured data. */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Rough reading time, for the post header. */
export function readingTime(body: string): string {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}
