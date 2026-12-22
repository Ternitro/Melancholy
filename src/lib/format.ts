/** 日期与文字统计工具（全部按 UTC 取日期，避免时区把凌晨的文章挪到前一天）。 */

export function pad2(n: number) {
  return String(n).padStart(2, '0')
}

/** 2026 年 12 月 18 日 */
export function formatCnDate(input: Date | string) {
  const d = typeof input === 'string' ? new Date(input) : input
  return `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`
}

/** 12.18 */
export function formatShortDate(input: Date | string) {
  const d = typeof input === 'string' ? new Date(input) : input
  return `${pad2(d.getUTCMonth() + 1)}.${pad2(d.getUTCDate())}`
}

/** 2026.12.18 */
export function formatDotDate(input: Date | string) {
  const d = typeof input === 'string' ? new Date(input) : input
  return `${d.getUTCFullYear()}.${pad2(d.getUTCMonth() + 1)}.${pad2(d.getUTCDate())}`
}

/** 相对日期：今天 / 昨天 / N 天前 / M 月 D 日 */
export function formatRelativeDate(input: Date | string, now = new Date()) {
  const d = typeof input === 'string' ? new Date(input) : input
  const a = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((b - a) / 86_400_000)
  if (days <= 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 30) return `${days} 天前`
  if (d.getUTCFullYear() === now.getFullYear()) {
    return `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`
  }
  return formatDotDate(d)
}

const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g
const LATIN_RE = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g

/** 中文按字、英文按词统计字数 */
export function countWords(text: string) {
  const cjk = text.match(CJK_RE)?.length ?? 0
  const latin = text.match(LATIN_RE)?.length ?? 0
  return cjk + latin
}

/** 按每分钟约 350 字估算阅读时间（不足 1 分钟按 1 分钟） */
export function readingMinutes(words: number) {
  return Math.max(1, Math.round(words / 350))
}

/** 粗略去掉 Markdown 语法，用于搜索索引与摘要 */
export function stripMarkdown(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/[*_~]{1,3}/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
