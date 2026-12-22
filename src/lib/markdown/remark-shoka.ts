/**
 * Astro remark 插件：把 Shoka 扩展语法预处理后重新解析为 mdast。
 *
 * Astro 的 Markdown 管线先解析原始文本，再依次执行 remark 插件；
 * 这里在最早的插件阶段读取原始正文（file.value），用与主解析器一致的
 * 语法扩展（GFM / math）重新解析预处理后的文本并替换子节点，
 * 后续的 remark-rehype、rehype-raw、KaTeX、expressive-code 会照常工作。
 */
import type { Root } from 'mdast'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { preprocessMarkdown, resolveMarkdownFeatures, type MarkdownFeatureOptions } from './shoka'

export function remarkShoka(options?: MarkdownFeatureOptions) {
  const features = resolveMarkdownFeatures(options)

  const parser = unified().use(remarkParse)
  if (features.gfm) parser.use(remarkGfm)
  if (features.math) parser.use(remarkMath)

  return (tree: Root, file: { value?: unknown }) => {
    const raw = typeof file.value === 'string' ? file.value : String(file.value ?? '')
    if (!raw) return
    const processed = preprocessMarkdown(raw, features)
    if (processed === raw) return
    const next = parser.parse(processed) as Root
    tree.children = next.children
  }
}
