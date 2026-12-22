import type { APIRoute, GetStaticPaths } from 'astro'
import { getPublishedEntries } from '~/lib/posts'

// 构建时把文章源文件原样作为静态资源输出，供文章页「复制 Markdown / 写作台打开」读取
const sources = import.meta.glob('/src/content/blogs/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export const getStaticPaths = (async () => {
  const entries = await getPublishedEntries()
  return entries.map((entry) => ({
    params: { slug: entry.id },
    props: { source: sources[`/src/content/blogs/${entry.id}.md`] ?? '' },
  }))
}) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) => {
  const source = (props as { source?: string }).source ?? ''
  return new Response(source, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  })
}
