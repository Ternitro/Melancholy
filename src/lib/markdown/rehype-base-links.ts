import { withBase } from '../../config'

const URL_ATTRS = ['href', 'src', 'poster'] as const
const RAW_ATTR_RE = /\b(href|src|poster)="(\/(?!\/)[^"]*)"/g

interface HastNode {
  type?: string
  properties?: Record<string, unknown>
  value?: unknown
  children?: HastNode[]
}

function walk(node: HastNode) {
  if (node.type === 'element' && node.properties) {
    for (const attr of URL_ATTRS) {
      const value = node.properties[attr]
      if (typeof value === 'string') node.properties[attr] = withBase(value)
    }
  } else if (node.type === 'raw' && typeof node.value === 'string') {
    node.value = node.value.replace(RAW_ATTR_RE, (_match, attr: string, path: string) => `${attr}="${withBase(path)}"`)
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) walk(child)
  }
}

/**
 * 构建时把正文里的站内根路径（链接、图片、折叠块与卡片墙里的资源等）补上部署子路径。
 * 外链、锚点与代码块里的文本不会被改写。
 */
export function rehypeBaseLinks() {
  return (tree: HastNode) => walk(tree)
}
