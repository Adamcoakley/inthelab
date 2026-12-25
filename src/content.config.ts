import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Every lab is a Markdown file in src/content/labs/ with this frontmatter.
// Adding a lab = adding a new .md file that matches this shape.

const labs = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/labs',
  }),

  schema: z.object({
    // Phase 3, order 1 is Lab 3.1.
    phase: z.number(),
    order: z.number(),

    title: z.string(),

    type: z.enum([
      'lab',
      'concept',
      'challenge',
    ]),

    time: z.string().default('~30 min'),

    // Short, because type, time and cost share one line on a phone: "Free" or "~$0.02/hour".
    cost: z.string().max(12),

    // Anything else worth knowing about the cost, shown under that line.
    costNote: z.string().optional(),

    // Shown on the lab page only when it isn't simply the lab before.
    buildsOn: z.string().optional(),

    // Marks a big moment on the roadmap, like "Your first real build".
    milestone: z.string().optional(),

    // One-line description shown on the roadmap.
    summary: z.string(),

    // Recap questions live in frontmatter so Quiz renders consistently.
    questions: z.array(
      z.object({
        q: z.string(),

        options: z.array(z.string()),

        // Zero-based index of the correct option.
        correct: z.number(),

        hint: z.string(),

        explain: z.string(),
      })
    ).default([]),

    // The AWS pages this lab was checked against. Not shown on the site: use them when a lab needs updating.
    docs: z.array(z.object({ title: z.string(), url: z.string().url() })).default([]),

    draft: z.boolean().default(false),
  }),
});

export const collections = {
  labs,
};