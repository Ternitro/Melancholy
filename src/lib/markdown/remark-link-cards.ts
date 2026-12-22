/**
 * 独行链接 → 链接预览卡片（构建时抓取 Open Graph 元数据）。
 *
 * - 仅处理「段落里只有一个 http(s) 链接」的情况；
 * - 抓取失败时降级为只含域名与链接文字的卡片，不影响构建；
 * - 元数据缓存在 node_modules/.cache/melancholy-link-cards.json，7 天内不重复请求。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { escapeAttr, escapeHtml, hostOf, safeUrl } from './shoka'

interface MdNode {
  type: string
  value?: string
  url?: string
  children?: MdNode[]
  [key: string]: unknown
}

interface CardMeta {
  title?: string
  desc?: string
  image?: string
  site?: string
}

interface CacheEntry {
  at: number
  meta: CardMeta
}

type CacheMap = Record<string, CacheEntry>

const CACHE_FILE = join(process.cwd(), 'node_modules', '.cache', 'melancholy-link-cards.json')
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000
let cache: CacheMap | null = null

function loadCache(): CacheMap {
  if (cache) return cache
  try {
    if (existsSync(CACHE_FILE)) {
      const parsed = JSON.parse(readFileSync(CACHE_FILE, 'utf8')) as unknown
      if (parsed && typeof parsed === 'object') {
        cache = parsed as CacheMap
        return cache
      }
    }
  } catch {
    /* 缓存损坏时重新抓取 */
  }
  cache = {}
  return cache
}

function saveCache(data: CacheMap) {
  try {
    mkdirSync(dirname(CACHE_FILE), { recursive: true })
    writeFileSync(CACHE_FILE, JSON.stringify(data, null, 2), 'utf8')
  } catch {
    /* 写缓存失败不影响构建 */
  }
}

function decodeEntities(text: string) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function readAttr(tag: string, name: string) {
  const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)
  if (!match) return ''
  return decodeEntities(match[1] ?? match[2] ?? match[3] ?? '').trim()
}

function resolveHttpUrl(raw: string, base: string) {
  if (!raw) return ''
  try {
    const url = new URL(raw, base)
    return /^https?:$/.test(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function parseHtmlMeta(html: string, baseUrl: string): CardMeta {
  const meta: Record<string, string> = {}
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0]
    const key = (readAttr(tag, 'property') || readAttr(tag, 'name')).toLowerCase()
    const content = readAttr(tag, 'content')
    if (key && content && !(key in meta)) meta[key] = content
  }
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
  const rawImage = meta['og:image'] || meta['og:image:url'] || meta['twitter:image'] || meta['twitter:image:src'] || ''
  const siteName = meta['og:site_name'] || ''
  return {
    title: meta['og:title'] || meta['twitter:title'] || (titleTag ? decodeEntities(titleTag[1]).trim() : ''),
    desc: meta['og:description'] || meta['description'] || meta['twitter:description'] || '',
    image: resolveHttpUrl(rawImage, baseUrl),
    site: siteName || hostOf(baseUrl),
  }
}

async function fetchCardMeta(url: string): Promise<CardMeta> {
  const store = loadCache()
  const cached = store[url]
  if (cached && Date.now() - cached.at < CACHE_TTL) return cached.meta

  let meta: CardMeta = {}
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(4500),
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; MelancholyLinkCard/1.0)',
        accept: 'text/html,application/xhtml+xml',
      },
    })
    const type = response.headers.get('content-type') ?? ''
    if (response.ok && type.includes('html')) {
      const html = (await response.text()).slice(0, 400_000)
      meta = parseHtmlMeta(html, response.url || url)
    } else {
      meta = { title: '', site: hostOf(url) }
    }
  } catch {
    meta = { site: hostOf(url) }
  }
  store[url] = { at: Date.now(), meta }
  saveCache(store)
  return meta
}

function nodeText(node: MdNode): string {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? ''
  return (node.children ?? []).map(nodeText).join('')
}

function standaloneLink(paragraph: MdNode): { url: string; text: string } | null {
  if (paragraph.type !== 'paragraph' || !paragraph.children) return null
  const meaningful = paragraph.children.filter((child) => !(child.type === 'text' && !(child.value ?? '').trim()))
  if (meaningful.length !== 1) return null
  const only = meaningful[0]
  if (only.type !== 'link') return null
  const url = safeUrl(only.url ?? '')
  if (!/^https?:\/\//.test(url)) return null
  return { url, text: nodeText(only).trim() }
}

function renderLinkEmbed(url: string, fallbackText: string, meta: CardMeta) {
  const host = hostOf(url)
  const title = meta.title || fallbackText || host
  const desc = meta.desc || ''
  const image = meta.image ? safeUrl(meta.image) : ''
  const site = meta.site || host
  return [
    `<a class="shoka-link-embed" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">`,
    '<span class="shoka-link-embed__body">',
    `<span class="shoka-link-embed__site">${escapeHtml(site)}</span>`,
    `<strong class="shoka-link-embed__title">${escapeHtml(title)}</strong>`,
    desc ? `<span class="shoka-link-embed__desc">${escapeHtml(desc)}</span>` : '',
    `<span class="shoka-link-embed__url">${escapeHtml(host)}</span>`,
    '</span>',
    image
      ? `<img class="shoka-link-embed__image" src="${escapeAttr(image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
      : '',
    '</a>',
  ].join('')
}

export function remarkLinkCards() {
  return async (tree: MdNode) => {
    const tasks: { parent: MdNode; index: number; url: string; text: string }[] = []
    const walk = (node: MdNode) => {
      const children = node.children
      if (!children) return
      for (let index = 0; index < children.length; index++) {
        const child = children[index]
        const link = standaloneLink(child)
        if (link) tasks.push({ parent: node, index, ...link })
        else walk(child)
      }
    }
    walk(tree)
    if (tasks.length === 0) return

    const metas = await Promise.all(tasks.map((task) => fetchCardMeta(task.url)))
    tasks.forEach((task, index) => {
      task.parent.children![task.index] = {
        type: 'html',
        value: renderLinkEmbed(task.url, task.text, metas[index]),
      }
    })
  }
}
