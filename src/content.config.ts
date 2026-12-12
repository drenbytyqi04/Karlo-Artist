import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/*
 * Works and projects share the same shape: a title, a year, optional
 * material/dimensions, and a list of photos with a per-photo caption.
 * The Markdown body is the description.
 */
const imageList = (image: () => any) =>
  z
    .array(
      z.object({
        src: image(),
        caption: z.string().optional(),
        alt: z.string().optional(),
        // Text folded under this photo behind an "Info +" toggle
        info: z.string().optional(),
        // For a series shown as a grid: each piece's own title and year
        title: z.string().optional(),
        year: z.union([z.number(), z.string()]).optional(),
      }),
    )
    .default([]);

const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/works' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      year: z.union([z.number(), z.string()]).optional(),
      material: z.string().optional(),
      dimensions: z.string().optional(),
      images: imageList(image),
      // "grid" shows the photos as a series (3 per row, title and year under each)
      layout: z.enum(['stack', 'grid']).default('stack'),
      // Optional sound file in public/audio/, shown as a player under the text
      audio: z.string().optional(),
      // Show the sound player after this many photos (0 = above the photos)
      audioAfter: z.number().int().min(0).default(0),
      // Videos (e.g. Vimeo links) placed between the photos, with optional "Info +" text
      videos: z
        .array(z.object({ url: z.string().default(''), after: z.number().int().min(0).default(0), info: z.string().optional() }))
        .default([]),
      // Optional video file in public/video/, shown as a player under the text
      video: z.string().optional(),
      // Position among works of the same year (lower comes first)
      order: z.number().default(0),
      // Shown before all other works on the Works page, whatever its year
      pinned: z.boolean().default(false),
      // Shown below another work, on that work's page (its file name, e.g. "the-history-of-misery-part-1")
      partOf: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      year: z.union([z.number(), z.string()]).optional(),
      // Grey line on the projects index, e.g. "Since 2022 · Butoc, Pristina"
      meta: z.string().optional(),
      // Short text on the projects index
      summary: z.string().optional(),
      // Thumbnail on the projects index when the project has no photos of its own
      cover: image().optional(),
      // Lines under the cover on the project page
      coverCaption: z.array(z.string()).optional(),
      layout: z.enum(['stack', 'grid']).default('stack'),
      video: z.string().optional(),
      material: z.string().optional(),
      dimensions: z.string().optional(),
      images: imageList(image),
      order: z.number().default(0),
      draft: z.boolean().default(false),
    }),
});

/*
 * Exhibitions held within a project (e.g. each year of On Top Residency).
 * File: src/content/exhibitions/<project>/<slug>.md
 */
const exhibitions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/exhibitions' }),
  schema: ({ image }) =>
    z.object({
      project: z.string(),
      title: z.string(),
      artist: z.string(),
      year: z.number(),
      place: z.string().optional(),
      dates: z.string().optional(),
      images: imageList(image),
      draft: z.boolean().default(false),
    }),
});

/*
 * Fixed pages whose text is edited in the admin panel (/admin):
 * home.md, about.md and contact.md. Every field is optional because
 * each page uses only some of them.
 */
const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // Homepage
      copyright: z.string().optional(),
      slides: z.array(z.object({ src: image(), title: z.string().default('') })).optional(),
      // About
      quote: z.string().optional(),
      portrait: image().optional(),
      portraitAlt: z.string().optional(),
      portraitCaption: z.string().optional(),
      cv: z.string().optional(),
      // Contact
      rows: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
    }),
});

const texts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/texts' }),
  schema: z.object({
    title: z.string(),
    author: z.string(),
    year: z.union([z.number(), z.string()]),
    // Position on the Text page (lower comes first)
    order: z.number().default(0),
    draft: z.boolean().default(false),
  }),
});

export const collections = { works, projects, exhibitions, texts, pages };
