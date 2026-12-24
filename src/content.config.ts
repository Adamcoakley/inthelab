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

    cost: z.string().default('~$0 if torn down'),

    buildsOn: z.string().optional(),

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

    // Official AWS documentation for this lab, shown under "Go further".
    docs: z.array(z.object({ title: z.string(), url: z.string().url() })).default([]),

    draft: z.boolean().default(false),
  }),
});

export const collections = {
  labs,
};