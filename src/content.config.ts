import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const blogs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blogs' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    pubDate: z.coerce.date(),
    lastModDate: z.coerce.date().optional(),
    // 多级分类：category: 技术/前端 或 category: [技术, 前端]
    category: z.union([z.string(), z.array(z.string())]).default('随笔'),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    draft: z.boolean().default(false),
    toc: z.boolean().default(true),
    // 置顶：true / 数字权重（越大越靠前）
    pinned: z.union([z.boolean(), z.number()]).default(false),
  }),
})

const interests = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/interests' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    order: z.number().default(99),
  }),
})

const pages = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().default(''),
  }),
})

export const collections = { blogs, interests, pages }
