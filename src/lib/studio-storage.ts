/**
 * 写作台草稿：只保存在当前浏览器的 localStorage。
 * 所有读写都包在 try/catch 里，存储不可用时由调用方提示用户下载备份。
 */

import { readArticleProps } from './frontmatter'

export interface StudioDraft {
  id: string
  source: string
  updatedAt: number
  /** 导入或下载时使用的文件名 */
  filename?: string
  /** 从博客原文导入时的路径，如 /blogs/hello-solid-astro.md */
  importedFrom?: string
}

export interface StudioSnapshot {
  drafts: StudioDraft[]
  activeId: string | null
}

const STORAGE_KEY = 'melancholy:studio:v1'

export const MAX_MARKDOWN_BYTES = 5 * 1024 * 1024

export function localToday(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function createDraftId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function baseFrontmatter(today: string) {
  return [
    '---',
    'title: 未命名文章',
    "description: ''",
    `pubDate: ${today}`,
    'category: 随笔',
    'tags: []',
    "cover: ''",
    "coverAlt: ''",
    'draft: false',
    'toc: true',
    '---',
    '',
    '',
  ].join('\n')
}

/** 新建空白文章：只有属性区和空正文 */
export function createBlankSource(today: string) {
  return baseFrontmatter(today)
}

/** 首次进入写作台时的引导草稿：正文附一段简短说明 */
export function createGuideSource(today: string) {
  return `${baseFrontmatter(today)}## 从这里开始

在左侧写下 Markdown，右侧会按博客的排版实时预览。

- 顶部「文章属性」可以修改标题、日期、分类与标签
- 「语法手册」可以搜索语法并插入模板
- 草稿自动保存在当前浏览器，记得下载 Markdown 备份
`
}

export function draftTitle(source: string) {
  return readArticleProps(source).title.trim() || '未命名文章'
}

export function draftFilename(draft: StudioDraft) {
  if (draft.filename) return draft.filename
  const title = draftTitle(draft.source)
  const base =
    title
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'untitled'
  return `${base}.md`
}

export function loadStudio(): StudioSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { drafts: [], activeId: null }
    const parsed = JSON.parse(raw) as Partial<StudioSnapshot>
    const drafts = Array.isArray(parsed.drafts)
      ? parsed.drafts.filter(
          (item): item is StudioDraft =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.source === 'string' &&
            typeof item.updatedAt === 'number',
        )
      : []
    const activeId =
      typeof parsed.activeId === 'string' && drafts.some((d) => d.id === parsed.activeId)
        ? parsed.activeId
        : (drafts[0]?.id ?? null)
    return { drafts, activeId }
  } catch {
    return { drafts: [], activeId: null }
  }
}

export function saveStudio(snapshot: StudioSnapshot) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
    return true
  } catch {
    return false
  }
}
