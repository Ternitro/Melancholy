import type { APIRoute } from 'astro'
import { getPublishedEntries, toPostCard } from '~/lib/posts'
import { stripMarkdown } from '~/lib/format'
import { withBase } from '~/config'

/** 构建时生成的轻量搜索索引，搜索弹层第一次打开时才请求。 */
export const GET: APIRoute = async () => {
  const entries = await getPublishedEntries()
  const docs = entries.map((entry) => {
    const body = entry.body ?? ''
    const card = toPostCard(entry)
    const headings = [...body.matchAll(/^#{2,4}\s+(.+)$/gm)].map((match) => match[1].replace(/[#*`_[\]]/g, '').trim())
    return {
      title: card.title,
      href: withBase(`/blogs/${card.slug}/`),
      description: card.description,
      category: card.categoryPath,
      tags: card.tags,
      date: card.dateDot,
      headings,
      content: stripMarkdown(body),
    }
  })

  return new Response(JSON.stringify(docs), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
