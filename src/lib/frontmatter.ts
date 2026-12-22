/**
 * 写作台用的轻量 frontmatter 工具（纯函数，浏览器与构建时通用）。
 * 只解析博客文章用到的 YAML 子集：标量、行内数组、块列表。
 * 更新属性时按行替换对应字段，保留未知字段、注释与正文。
 */

export interface ArticleProps {
  title: string
  description: string
  pubDate: string
  category: string
  tags: string[]
  cover: string
  coverAlt: string
  draft: boolean
  toc: boolean
  pinned: boolean
}

export const ARTICLE_PROP_KEYS = [
  'title',
  'description',
  'pubDate',
  'category',
  'tags',
  'cover',
  'coverAlt',
  'draft',
  'toc',
  'pinned',
] as const

export type FrontmatterPatch = Partial<Record<keyof ArticleProps, string | string[] | boolean>>

export interface FrontmatterSplit {
  /** 含开头与结尾分隔线的完整属性区；没有属性区时为 null */
  raw: string | null
  /** 正文（属性区之后的部分） */
  body: string
  /** 正文在原文中的起始下标 */
  bodyStart: number
}

interface Entry {
  key: string
  value: string
  items: string[] | null
  startLine: number
  endLine: number
}

export function splitFrontmatter(source: string): FrontmatterSplit {
  const open = /^---[ \t]*\r?\n/.exec(source)
  if (!open) return { raw: null, body: source, bodyStart: 0 }
  const rest = source.slice(open[0].length)
  const close = /^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m.exec(rest)
  if (!close) return { raw: null, body: source, bodyStart: 0 }
  const end = open[0].length + close.index + close[0].length
  return { raw: source.slice(0, end), body: source.slice(end), bodyStart: end }
}

function unquote(text: string) {
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    try {
      return JSON.parse(text) as string
    } catch {
      return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\')
    }
  }
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) {
    return text.slice(1, -1).replace(/''/g, "'")
  }
  return text
}

function parseInlineArray(inner: string): string[] {
  const items: string[] = []
  let current = ''
  let quote: string | null = null
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i]
    if (quote) {
      current += ch
      if (ch === quote && inner[i - 1] !== '\\') quote = null
    } else if (ch === '"' || ch === "'") {
      quote = ch
      current += ch
    } else if (ch === ',') {
      items.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  items.push(current)
  return items.map((item) => unquote(item.trim())).filter((item) => item.length > 0)
}

function parseEntries(lines: string[]): Entry[] {
  const entries: Entry[] = []
  for (let i = 0; i < lines.length; i++) {
    const match = /^([A-Za-z_][\w-]*):(?:[ \t]*(.*))?$/.exec(lines[i])
    if (!match) continue
    const key = match[1]
    const value = (match[2] ?? '').trim()
    const entry: Entry = { key, value, items: null, startLine: i, endLine: i }
    if (value === '') {
      const items: string[] = []
      let j = i + 1
      while (j < lines.length) {
        const line = lines[j]
        if (/^\s*$/.test(line)) break
        const itemMatch = /^[ \t]+-[ \t]+(.*)$/.exec(line) ?? /^[ \t]+-[ \t]*$/.exec(line)
        if (!itemMatch) break
        items.push(unquote((itemMatch[1] ?? '').trim()))
        j++
      }
      if (j > i + 1) {
        entry.items = items
        entry.endLine = j - 1
        i = j - 1
      }
    } else if (value.startsWith('[') && value.endsWith(']')) {
      entry.items = parseInlineArray(value.slice(1, -1))
    }
    entries.push(entry)
  }
  return entries
}

function entriesOf(source: string) {
  const { raw } = splitFrontmatter(source)
  if (!raw) return new Map<string, Entry>()
  const open = /^---[ \t]*\r?\n/.exec(raw)
  const rest = raw.slice(open?.[0].length ?? 0)
  const close = /^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m.exec(rest)
  const inner = rest.slice(0, close?.index ?? rest.length)
  const lines = inner === '' ? [] : inner.replace(/\r?\n$/, '').split(/\r?\n/)
  return new Map(parseEntries(lines).map((entry) => [entry.key, entry]))
}

function normalizeDate(value: string) {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim())
  return match ? match[1] : value.trim()
}

/** 从原文读取文章属性（缺省值与 src/content.config.ts 的 Schema 保持一致） */
export function readArticleProps(source: string): ArticleProps {
  const entries = entriesOf(source)
  const text = (key: string, fallback = '') => {
    const entry = entries.get(key)
    if (!entry) return fallback
    if (entry.items) return entry.items.join(', ')
    return unquote(entry.value)
  }
  const bool = (key: string, fallback: boolean) => {
    const entry = entries.get(key)
    if (!entry) return fallback
    const value = unquote(entry.value).toLowerCase()
    if (value === 'true' || value === 'yes') return true
    if (value === 'false' || value === 'no') return false
    return fallback
  }
  const tagsEntry = entries.get('tags')
  const tags = tagsEntry ? (tagsEntry.items ?? (tagsEntry.value ? [unquote(tagsEntry.value)] : [])) : []
  return {
    title: text('title'),
    description: text('description'),
    pubDate: normalizeDate(text('pubDate')),
    category: text('category', '随笔') || '随笔',
    tags,
    cover: text('cover'),
    coverAlt: text('coverAlt'),
    draft: bool('draft', false),
    toc: bool('toc', true),
    pinned: bool('pinned', false),
  }
}

function needsQuotes(value: string) {
  if (value === '') return true
  if (/^\s|\s$/.test(value)) return true
  if (/^[-?:,[\]{}#&*!|>'"%@`]/.test(value)) return true
  if (/:\s| #|\n/.test(value)) return true
  if (/^(true|false|null|yes|no|on|off|~)$/i.test(value)) return true
  if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(value)) return true
  return false
}

function serializeScalar(value: string) {
  if (!needsQuotes(value)) return value
  const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')
  return `"${escaped}"`
}

function serializeField(key: string, value: string | string[] | boolean): string[] {
  if (Array.isArray(value)) {
    if (value.length === 0) return [`${key}: []`]
    return [`${key}:`, ...value.map((item) => `  - ${serializeScalar(item)}`)]
  }
  if (typeof value === 'boolean') return [`${key}: ${value ? 'true' : 'false'}`]
  return [`${key}: ${serializeScalar(value)}`]
}

/**
 * 把属性改动写回原文：
 * - 已有字段原地替换（含块列表的多行），保留其它字段、注释与正文
 * - 新字段追加到属性区末尾；没有属性区时按标准顺序新建
 */
export function updateFrontmatter(source: string, patch: FrontmatterPatch): string {
  const keys = ARTICLE_PROP_KEYS.filter((key) => patch[key] !== undefined)
  if (!keys.length) return source

  const split = splitFrontmatter(source)
  if (!split.raw) {
    const lines = keys.flatMap((key) => serializeField(key, patch[key]!))
    const body = source.replace(/^\r?\n/, '')
    return `---\n${lines.join('\n')}\n---\n${body ? `\n${body}` : ''}`
  }

  const raw = split.raw
  const openMatch = /^---[ \t]*\r?\n/.exec(raw)
  const openLine = openMatch?.[0] ?? '---\n'
  const rest = raw.slice(openLine.length)
  const closeMatch = /^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m.exec(rest)
  const closeLine = closeMatch?.[0] ?? '---\n'
  const inner = rest.slice(0, closeMatch?.index ?? rest.length)
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'

  let lines = inner === '' ? [] : inner.replace(/\r?\n$/, '').split(/\r?\n/)
  for (const key of keys) {
    const replacement = serializeField(key, patch[key]!)
    const existing = parseEntries(lines).find((entry) => entry.key === key)
    if (existing) {
      lines = [...lines.slice(0, existing.startLine), ...replacement, ...lines.slice(existing.endLine + 1)]
    } else {
      lines = [...lines, ...replacement]
    }
  }

  const innerText = lines.length ? lines.join(eol) + eol : ''
  return openLine + innerText + closeLine + source.slice(raw.length)
}
