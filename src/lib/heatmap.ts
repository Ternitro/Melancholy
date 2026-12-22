/* ==========================================================================
   写作热力：按自然年展开（周一到周日为一列，53 列撑满正文栏）
   纯函数、无服务端依赖，构建时与浏览器端共用，避免把整份日历数据序列化进 HTML。
   ========================================================================== */

import { withBase } from '~/config'

const HEATMAP_TZ = 'Asia/Shanghai'
const HEATMAP_DAY_MS = 24 * 60 * 60 * 1000

const heatmapKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: HEATMAP_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const heatmapLabelFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

export interface HeatmapPostInput {
  slug: string
  title: string
  pubDate: string
  words: number
}

/** 某个时刻在北京时间下的自然日 YYYY-MM-DD */
export function heatmapKey(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) throw new Error('Invalid Date')
  return heatmapKeyFormatter.format(date)
}

/** 中文长日期：2026年12月18日星期五 */
export function formatHeatmapLabel(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  return heatmapLabelFormatter.format(new Date(Date.UTC(year, month - 1, day))).replace(/\s/g, '')
}

function shiftHeatKey(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day) + days * HEATMAP_DAY_MS).toISOString().slice(0, 10)
}

/** 周一 = 0 */
function mondayIndex(key: string): number {
  const [year, month, day] = key.split('-').map(Number)
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7
}

export type HeatmapCell = { pad: true } | { pad?: false; key: string; count: number; level: number; label: string }

export interface HeatmapYear {
  year: number
  total: number
  activeDays: number
  words: number
  weekLabels: string[]
  weeks: HeatmapCell[][]
}

export interface HeatmapPostRef {
  title: string
  href: string
}

export interface WritingHeatmapData {
  selectedYear: number
  years: HeatmapYear[]
  postsByDate: Record<string, HeatmapPostRef[]>
}

function buildHeatmapYear(year: number, postsByDate: Record<string, HeatmapPostRef[]>): HeatmapYear {
  const yearStart = `${year}-01-01`
  const yearEnd = `${year}-12-31`
  const start = shiftHeatKey(yearStart, -mondayIndex(yearStart))
  const end = shiftHeatKey(yearEnd, 6 - mondayIndex(yearEnd))
  const weeks: HeatmapCell[][] = []
  const rawLabels: string[] = []
  let week: HeatmapCell[] = []

  for (let key = start; key <= end; key = shiftHeatKey(key, 1)) {
    const inYear = key.startsWith(`${year}-`)
    if (inYear) {
      const [, month, day] = key.split('-').map(Number)
      if (day === 1) rawLabels[weeks.length] = `${month}月`
      const count = (postsByDate[key] ?? []).length
      week.push({
        key,
        count,
        level: count === 0 ? 0 : Math.min(4, count),
        label: formatHeatmapLabel(key),
      })
    } else {
      week.push({ pad: true })
    }
    if (week.length === 7) {
      weeks.push(week)
      week = []
    }
  }

  // 占位格不算写作日；统计只看当年格子
  const cells = weeks.flat().filter((cell): cell is Exclude<HeatmapCell, { pad: true }> => !cell.pad)
  return {
    year,
    total: cells.reduce((sum, cell) => sum + cell.count, 0),
    activeDays: cells.filter((cell) => cell.count > 0).length,
    words: 0,
    // 月份标签放在包含当月 1 日的那一列
    weekLabels: weeks.map((_, index) => rawLabels[index] ?? ''),
    weeks,
  }
}

/**
 * 构建写作热力：覆盖从最早发文年份到今年（或最晚发文年份）的每个自然年，
 * 默认选中今年；全部文章按发布日期挂在 postsByDate 上供悬浮明细使用。
 */
export function buildWritingHeatmap(cards: readonly HeatmapPostInput[], now = new Date()): WritingHeatmapData | null {
  if (!cards.length) return null
  const postsByDate: Record<string, HeatmapPostRef[]> = {}
  const wordsByYear = new Map<number, number>()
  const sorted = [...cards].sort(
    (a, b) =>
      heatmapKey(a.pubDate).localeCompare(heatmapKey(b.pubDate)) || a.title.localeCompare(b.title, 'zh-Hans-CN'),
  )
  for (const card of sorted) {
    const key = heatmapKey(card.pubDate)
    const year = Number(key.slice(0, 4))
    ;(postsByDate[key] ??= []).push({ title: card.title, href: withBase(`/blogs/${card.slug}/`) })
    wordsByYear.set(year, (wordsByYear.get(year) ?? 0) + card.words)
  }

  const postYears = Object.keys(postsByDate).map((key) => Number(key.slice(0, 4)))
  const first = Math.min(...postYears)
  const last = Math.max(...postYears)
  const current = Number(heatmapKey(now).slice(0, 4))
  const end = Math.max(last, current >= first ? current : last)
  const years: HeatmapYear[] = []
  for (let year = first; year <= end; year++) {
    years.push({ ...buildHeatmapYear(year, postsByDate), words: wordsByYear.get(year) ?? 0 })
  }
  return {
    selectedYear: current >= first && current <= end ? current : last,
    years,
    postsByDate,
  }
}
