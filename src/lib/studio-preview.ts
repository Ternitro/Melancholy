/**
 * 写作台实时预览：marked 解析 GFM → highlight.js 高亮代码 → DOMPurify 净化。
 * 只在浏览器调用（服务端渲染阶段直接返回空结果）。
 */

import { Marked } from 'marked'
import markedKatex from 'marked-katex-extension'
import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import cpp from 'highlight.js/lib/languages/cpp'
import css from 'highlight.js/lib/languages/css'
import diff from 'highlight.js/lib/languages/diff'
import go from 'highlight.js/lib/languages/go'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import { MARKDOWN_FEATURES, withBase } from '~/config'
import { splitFrontmatter } from './frontmatter'
import { preprocessMarkdown } from './markdown/shoka'

hljs.registerLanguage('bash', bash)
hljs.registerLanguage('cpp', cpp)
hljs.registerLanguage('css', css)
hljs.registerLanguage('diff', diff)
hljs.registerLanguage('go', go)
hljs.registerLanguage('java', java)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('python', python)
hljs.registerLanguage('rust', rust)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('yaml', yaml)
// 常见别名
hljs.registerAliases(['js', 'jsx'], { languageName: 'javascript' })
hljs.registerAliases(['ts', 'tsx'], { languageName: 'typescript' })
hljs.registerAliases(['html', 'vue', 'svg'], { languageName: 'xml' })
hljs.registerAliases(['sh', 'shell', 'zsh'], { languageName: 'bash' })
hljs.registerAliases(['py'], { languageName: 'python' })
hljs.registerAliases(['yml'], { languageName: 'yaml' })
hljs.registerAliases(['md'], { languageName: 'markdown' })

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    code({ text, lang }) {
      const language = (lang ?? '').trim().split(/\s+/)[0]?.toLowerCase() ?? ''
      const known = language && hljs.getLanguage(language) ? language : ''
      const body = known ? hljs.highlight(text, { language: known, ignoreIllegals: true }).value : escapeHtml(text)
      return `<pre><code class="${known ? `hljs language-${known}` : 'hljs'}">${body}</code></pre>\n`
    },
  },
})
// 数学公式：与博客正文一致，$...$ 行内、$$...$$ 独立公式，由 KaTeX 渲染
marked.use(markedKatex({ throwOnError: false, nonStandard: true, strict: 'ignore' }))

const SANITIZE_OPTIONS = {
  FORBID_TAGS: ['style', 'form', 'iframe', 'object', 'embed', 'link', 'meta', 'base'],
}

// KaTeX 依赖内联 style 定位上下标、分数等结构；
// 只放行 .katex 内部的 style，Markdown 里手写的 style 仍然会被清掉
let purifyHooked = false
function ensurePurifyHook() {
  if (purifyHooked) return
  purifyHooked = true
  DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
    if (data.attrName !== 'style') return
    const element = node as Element
    if (!(element instanceof Element) || !element.closest('.katex')) data.keepAttr = false
  })
}

// 站内根路径补上部署子路径，保证写作台预览里的图片与链接在子路径部署下也正确
function prefixRootUrls(html: string): string {
  return html.replace(
    /(\s(?:href|src|poster)=")(\/(?!\/)[^"]*)"/g,
    (_match, attr: string, path: string) => `${attr}${withBase(path)}"`,
  )
}

export interface PreviewResult {
  html: string
  error: string
}

export function renderPreview(source: string): PreviewResult {
  if (typeof window === 'undefined') return { html: '', error: '' }
  try {
    ensurePurifyHook()
    const { body } = splitFrontmatter(source)
    // 与文章页共用同一套 Shoka 预处理（提醒块、折叠、标签卡、练习题、图表占位等）
    const processed = preprocessMarkdown(body, MARKDOWN_FEATURES)
    const raw = marked.parse(processed, { gfm: MARKDOWN_FEATURES.gfm }) as string
    const html = prefixRootUrls(DOMPurify.sanitize(raw, SANITIZE_OPTIONS))
    return { html, error: '' }
  } catch (error) {
    return { html: '', error: error instanceof Error ? error.message : '预览渲染失败' }
  }
}
