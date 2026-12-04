import { defineCollection, z } from "astro:content";

/**
 * The editor writes an untouched optional field as an empty string, which a
 * plain `.optional()` would reject. Treat empty as absent.
 */
const blankToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());

/**
 * The journal collection. One Markdown file per post, in src/content/journal/.
 * The filename becomes the URL slug, so `my-post.md` lives at /dildaily/my-post.
 *
 * These fields are mirrored in public/admin/config.yml — if you add a field
 * here, add it there too, or the editor won't know about it.
 */
const journal = defineCollection({
  type: "content",
  schema: z.object({
    /** Headline, shown on the index and as the page <h1>. */
    title: z.string(),
    /**
     * Publish date. Posts are listed newest first.
     * Coerced, so it accepts both a YAML date and a quoted string.
     */
    date: z.coerce.date(),
    /** One- or two-sentence summary for the index and social cards. */
    excerpt: z.string(),
    /** Short category label shown as a tag. */
    tag: z.string().default("Insights"),
    /** Byline. */
    author: z.string().default("DilDaily"),
    /** Hide from the site without deleting the file. */
    draft: z.boolean().default(false),
    /**
     * Only for posts that live somewhere else (e.g. the old Blogspot).
     * Set this and the index links straight out; leave it blank for
     * normal posts and the body below is rendered on growwithkma.com.
     */
    externalUrl: blankToUndefined(z.string().url()),
    /** Optional lead image, as a path under /public (e.g. /posts/cover.jpg). */
    cover: blankToUndefined(z.string()),
    /** Describe the lead image for screen readers and when it fails to load. */
    coverAlt: blankToUndefined(z.string()),
  }),
});

export const collections = { journal };
