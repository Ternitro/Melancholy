import rss from '@astrojs/rss'
import type { APIRoute } from 'astro'
import { render } from 'astro:content'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { getPublishedEntries, parseCategoryPath } from '~/lib/posts'
import { SITE, withBase } from '~/config'

export const GET: APIRoute = async (context) => {
  const entries = await getPublishedEntries()
  const container = await AstroContainer.create()

  const items = []
  for (const entry of entries) {
    let content = `<p>${entry.data.description}</p>`
    try {
      const { Content } = await render(entry)
      content = await container.renderToString(Content)
    } catch {
      // 正文渲染失败时退回摘要，至少保证订阅源可用
    }
    items.push({
      title: entry.data.title,
      pubDate: entry.data.pubDate,
      description: entry.data.description,
      link: withBase(`/blogs/${entry.id}/`),
      categories: [...parseCategoryPath(entry.data.category), ...entry.data.tags],
      content,
    })
  }

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.website,
    trailingSlash: true,
    items,
    customData: `<language>${SITE.lang}</language>`,
  })
}
