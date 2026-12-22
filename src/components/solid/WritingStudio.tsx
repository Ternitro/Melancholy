import { For, Match, Show, Switch, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import { Portal } from 'solid-js/web'
import { readArticleProps, splitFrontmatter, updateFrontmatter, type FrontmatterPatch } from '~/lib/frontmatter'
import { applyFormat, lineColumn, type FormatAction } from '~/lib/studio-format'
import { countWords, readingMinutes, stripMarkdown } from '~/lib/format'
import { renderPreview } from '~/lib/studio-preview'
import { enhanceContent } from '~/lib/enhance-content'
import {
  MAX_MARKDOWN_BYTES,
  createBlankSource,
  createDraftId,
  createGuideSource,
  draftFilename,
  draftTitle,
  loadStudio,
  localToday,
  saveStudio,
  type StudioDraft,
} from '~/lib/studio-storage'
import { SYNTAX_CATEGORIES, SYNTAX_ENTRIES } from '~/lib/studio-syntax'
import { withBase } from '~/config'

type PanelName = 'drafts' | 'properties' | 'syntax' | 'copy'

const PANEL_TITLES: Record<PanelName, string> = {
  drafts: '草稿',
  properties: '文章属性',
  syntax: '语法手册',
  copy: '复制 Markdown',
}

const DEFAULT_STATUS = '草稿自动保存在此浏览器'

const ICON_PATHS: Record<string, string> = {
  drafts: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
  italic: '<path d="M19 4h-9M14 20H5M15 4 9 20"/>',
  strike:
    '<path d="M4 12h16M16.5 7.5A4 4 0 0 0 12.5 5h-1a3.5 3.5 0 0 0-3.3 2.3M7.5 16.5A4 4 0 0 0 11.5 19h1a3.5 3.5 0 0 0 3.3-2.3"/>',
  heading: '<path d="M6 4v16M18 4v16M6 12h12"/>',
  quote:
    '<path d="M10 7H6a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v1a3 3 0 0 1-3 3M20 7h-4a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v1a3 3 0 0 1-3 3"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16"/>',
  codeBlock: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m9 10-2 2 2 2M15 10l2 2-2 2"/>',
  math: '<path d="M18 5H6l6 7-6 7h12M15 5v2M15 17v2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.5-1.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m21 16-5-5-9 9"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  orderedList: '<path d="M10 6h10M10 12h10M10 18h10M4 5h1v4M3.5 15.5a1.3 1.3 0 0 1 2.3.8c0 1-2 1.7-2.3 2.7h2.5"/>',
  task: '<rect x="3" y="4" width="6" height="6" rx="1"/><path d="m4.5 7 1.2 1.2L8 5.8M12 7h9M12 17h9"/><rect x="3" y="14" width="6" height="6" rx="1"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
  divider: '<path d="M4 12h16M8 7h8M8 17h8"/>',
  sliders:
    '<path d="M4 6h8M16 6h4M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 0 2 2h13v-4"/>',
  maximize: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  minimize: '<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
}

const FORMAT_BUTTONS: { action: FormatAction; icon: string; label: string }[] = [
  { action: 'heading', icon: 'heading', label: '二级标题' },
  { action: 'bold', icon: 'bold', label: '粗体（Ctrl / ⌘ + B）' },
  { action: 'italic', icon: 'italic', label: '斜体（Ctrl / ⌘ + I）' },
  { action: 'strike', icon: 'strike', label: '删除线' },
  { action: 'quote', icon: 'quote', label: '引用' },
  { action: 'ul', icon: 'list', label: '无序列表' },
  { action: 'ol', icon: 'orderedList', label: '有序列表' },
  { action: 'task', icon: 'task', label: '任务清单' },
  { action: 'code', icon: 'code', label: '行内代码' },
  { action: 'codeBlock', icon: 'codeBlock', label: '代码块' },
  { action: 'math', icon: 'math', label: '行内公式' },
  { action: 'link', icon: 'link', label: '链接（Ctrl / ⌘ + K）' },
  { action: 'image', icon: 'image', label: '图片' },
  { action: 'table', icon: 'table', label: '表格' },
  { action: 'hr', icon: 'divider', label: '分隔线' },
]

function StudioIcon(props: { name: string; size?: number }) {
  return (
    <svg
      class="studio-icon"
      xmlns="http://www.w3.org/2000/svg"
      width={props.size ?? 16}
      height={props.size ?? 16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      innerHTML={ICON_PATHS[props.name] ?? ''}
    />
  )
}

function formatUpdatedAt(value: number) {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(value))
  } catch {
    return '时间未知'
  }
}

/* ==========================================================================
   草稿面板
   ========================================================================== */

function DraftsPanel(props: {
  drafts: StudioDraft[]
  activeId: string
  onOpen: (id: string) => void
  onDelete: (id: string) => void
  onNew: () => void
}) {
  return (
    <div class="studio-drafts">
      <div class="studio-drafts__bar">
        <p class="studio-panel-hint">草稿只保存在当前浏览器，下载 Markdown 即可带走完整原文。</p>
        <button type="button" class="studio-btn studio-btn--primary" onClick={props.onNew}>
          <StudioIcon name="plus" />
          <span>新建文章</span>
        </button>
      </div>
      <ul class="studio-draft-list">
        <For each={props.drafts}>
          {(draft) => (
            <li class="studio-draft" data-current={draft.id === props.activeId ? 'true' : undefined}>
              <button type="button" class="studio-draft__open" onClick={() => props.onOpen(draft.id)}>
                <span class="studio-draft__title">{draftTitle(draft.source)}</span>
                <span class="studio-draft__meta">
                  <Show when={draft.id === props.activeId}>
                    <span class="studio-badge">正在编辑</span>
                  </Show>
                  <Show when={draft.importedFrom}>
                    <span class="studio-badge">博客原文副本</span>
                  </Show>
                  <span>{formatUpdatedAt(draft.updatedAt)}</span>
                </span>
              </button>
              <button
                type="button"
                class="studio-icon-btn"
                aria-label={`删除草稿「${draftTitle(draft.source)}」`}
                title="删除草稿"
                onClick={() => props.onDelete(draft.id)}
              >
                <StudioIcon name="trash" />
              </button>
            </li>
          )}
        </For>
      </ul>
    </div>
  )
}

/* ==========================================================================
   文章属性面板
   ========================================================================== */

function PropertiesPanel(props: { source: string; categories: string[]; onChange: (next: string) => void }) {
  const initial = readArticleProps(props.source)
  const [title, setTitle] = createSignal(initial.title)
  const [description, setDescription] = createSignal(initial.description)
  const [pubDate, setPubDate] = createSignal(initial.pubDate)
  const [category, setCategory] = createSignal(initial.category)
  const [tagsText, setTagsText] = createSignal(initial.tags.join(', '))
  const [cover, setCover] = createSignal(initial.cover)
  const [coverAlt, setCoverAlt] = createSignal(initial.coverAlt)
  const [draft, setDraft] = createSignal(initial.draft)
  const [toc, setToc] = createSignal(initial.toc)
  const [pinned, setPinned] = createSignal(initial.pinned)

  const commit = (patch: FrontmatterPatch) => props.onChange(updateFrontmatter(props.source, patch))

  return (
    <div class="studio-form">
      <label class="studio-field studio-field--full">
        <span>标题</span>
        <input
          class="studio-input"
          type="text"
          value={title()}
          placeholder="文章标题"
          onInput={(event) => {
            const value = event.currentTarget.value
            setTitle(value)
            commit({ title: value })
          }}
        />
      </label>
      <label class="studio-field studio-field--full">
        <span>摘要</span>
        <textarea
          class="studio-textarea"
          rows="2"
          value={description()}
          placeholder="一句话摘要，用于列表、SEO、RSS 与搜索"
          onInput={(event) => {
            const value = event.currentTarget.value
            setDescription(value)
            commit({ description: value })
          }}
        />
      </label>
      <label class="studio-field">
        <span>发布日期</span>
        <input
          class="studio-input"
          type="date"
          value={pubDate()}
          onInput={(event) => {
            const value = event.currentTarget.value
            setPubDate(value)
            commit({ pubDate: value })
          }}
        />
      </label>
      <label class="studio-field">
        <span>分类（多级用 / 分隔）</span>
        <input
          class="studio-input"
          type="text"
          list="studio-category-list"
          value={category()}
          placeholder="随笔 或 技术 / 前端"
          onInput={(event) => {
            const value = event.currentTarget.value
            setCategory(value)
            commit({ category: value })
          }}
        />
        <datalist id="studio-category-list">
          <For each={props.categories}>{(item) => <option value={item} />}</For>
        </datalist>
      </label>
      <label class="studio-field studio-field--full">
        <span>标签（用逗号分隔）</span>
        <input
          class="studio-input"
          type="text"
          value={tagsText()}
          placeholder="Astro, SolidJS"
          onInput={(event) => {
            const value = event.currentTarget.value
            setTagsText(value)
            const tags = value
              .split(/[,，]/)
              .map((item) => item.trim())
              .filter(Boolean)
            commit({ tags })
          }}
        />
      </label>
      <label class="studio-field">
        <span>封面地址</span>
        <input
          class="studio-input"
          type="text"
          value={cover()}
          placeholder="/covers/default.svg"
          onInput={(event) => {
            const value = event.currentTarget.value
            setCover(value)
            commit({ cover: value })
          }}
        />
      </label>
      <label class="studio-field">
        <span>封面替代文本</span>
        <input
          class="studio-input"
          type="text"
          value={coverAlt()}
          placeholder="描述封面内容"
          onInput={(event) => {
            const value = event.currentTarget.value
            setCoverAlt(value)
            commit({ coverAlt: value })
          }}
        />
      </label>
      <label class="studio-check">
        <input
          type="checkbox"
          checked={draft()}
          onChange={(event) => {
            const value = event.currentTarget.checked
            setDraft(value)
            commit({ draft: value })
          }}
        />
        <span>
          草稿
          <small>草稿不会进入构建、RSS 与搜索</small>
        </span>
      </label>
      <label class="studio-check">
        <input
          type="checkbox"
          checked={toc()}
          onChange={(event) => {
            const value = event.currentTarget.checked
            setToc(value)
            commit({ toc: value })
          }}
        />
        <span>
          显示目录
          <small>文章页右侧 / 移动端浮动目录</small>
        </span>
      </label>
      <label class="studio-check">
        <input
          type="checkbox"
          checked={pinned()}
          onChange={(event) => {
            const value = event.currentTarget.checked
            setPinned(value)
            commit({ pinned: value })
          }}
        />
        <span>
          置顶文章
          <small>列表、归档与邻近文章优先展示</small>
        </span>
      </label>
    </div>
  )
}

/* ==========================================================================
   语法手册面板
   ========================================================================== */

function SyntaxPanel(props: { onInsert: (source: string) => void }) {
  const [query, setQuery] = createSignal('')
  const [category, setCategory] = createSignal<string>('全部')
  const [expanded, setExpanded] = createSignal<string | null>(SYNTAX_ENTRIES[0]?.id ?? null)

  const filtered = createMemo(() => {
    const keyword = query().trim().toLowerCase()
    return SYNTAX_ENTRIES.filter((entry) => {
      if (category() !== '全部' && entry.category !== category()) return false
      if (!keyword) return true
      const haystack = [entry.label, entry.category, entry.description, entry.source, ...(entry.notes ?? [])]
        .join(' ')
        .toLowerCase()
      return haystack.includes(keyword)
    })
  })

  return (
    <div class="studio-syntax">
      <input
        class="studio-input studio-syntax__search"
        type="search"
        value={query()}
        placeholder="搜索语法，例如：表格、代码块、标签…"
        aria-label="搜索语法"
        onInput={(event) => setQuery(event.currentTarget.value)}
      />
      <div class="studio-syntax__cats" role="tablist" aria-label="语法分类">
        <For each={['全部', ...SYNTAX_CATEGORIES]}>
          {(item) => (
            <button
              type="button"
              role="tab"
              class="studio-chip"
              classList={{ 'is-active': category() === item }}
              aria-selected={category() === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          )}
        </For>
      </div>
      <Show
        when={filtered().length > 0}
        fallback={<p class="studio-syntax__empty">没有找到匹配的语法，换个关键词试试。</p>}
      >
        <ul class="studio-syntax__list">
          <For each={filtered()}>
            {(entry) => {
              const open = () => expanded() === entry.id
              return (
                <li class="studio-syntax__item" classList={{ 'is-open': open() }}>
                  <button
                    type="button"
                    class="studio-syntax__toggle"
                    aria-expanded={open()}
                    onClick={() => setExpanded(open() ? null : entry.id)}
                  >
                    <span>{entry.label}</span>
                    <small>{entry.category}</small>
                    <StudioIcon name="chevron" />
                  </button>
                  <Show when={open()}>
                    <div class="studio-syntax__detail">
                      <p class="studio-syntax__desc">{entry.description}</p>
                      <pre class="studio-syntax__code">
                        <code>{entry.source}</code>
                      </pre>
                      <Show when={entry.notes?.length}>
                        <ul class="studio-syntax__notes">
                          <For each={entry.notes}>{(note) => <li>{note}</li>}</For>
                        </ul>
                      </Show>
                      <div class="studio-syntax__actions">
                        <button
                          type="button"
                          class="studio-btn studio-btn--primary"
                          onClick={() => props.onInsert(entry.source)}
                        >
                          <StudioIcon name="plus" />
                          <span>插入模板</span>
                        </button>
                      </div>
                    </div>
                  </Show>
                </li>
              )
            }}
          </For>
        </ul>
      </Show>
    </div>
  )
}

/* ==========================================================================
   复制面板（剪贴板受限时的降级）
   ========================================================================== */

function CopyPanel(props: { source: string }) {
  let ref: HTMLTextAreaElement | undefined
  onMount(() => {
    ref?.focus({ preventScroll: true })
    ref?.select()
  })
  return (
    <div class="studio-copy">
      <p>浏览器未允许自动复制。下方已选中完整原文，可长按或按 Ctrl / ⌘ + C 复制。</p>
      <textarea ref={ref} readOnly value={props.source} aria-label="完整 Markdown 原文" />
    </div>
  )
}

/* ==========================================================================
   写作台主体
   ========================================================================== */

export default function WritingStudio(props: { categories?: string[] }) {
  const today = localToday()
  const guideSource = createGuideSource(today)

  const [ready, setReady] = createSignal(false)
  const [drafts, setDrafts] = createSignal<StudioDraft[]>([])
  const [activeId, setActiveId] = createSignal('')
  const [source, setSource] = createSignal('')
  const [previewSource, setPreviewSource] = createSignal('')
  const [status, setStatus] = createSignal(DEFAULT_STATUS)
  const [error, setError] = createSignal('')
  const [panel, setPanel] = createSignal<PanelName | null>(null)
  const [focusMode, setFocusMode] = createSignal(false)
  const [split, setSplit] = createSignal(50)
  const [mobileTab, setMobileTab] = createSignal<'edit' | 'preview'>('edit')
  const [cursor, setCursor] = createSignal({ line: 1, column: 1 })

  let editorRef: HTMLTextAreaElement | undefined
  let fileRef: HTMLInputElement | undefined
  let previewRef: HTMLDivElement | undefined
  let stageRef: HTMLDivElement | undefined
  let saveTimer: number | undefined
  let previewTimer: number | undefined
  let statusTimer: number | undefined
  let dragging = false

  const docTitle = createMemo(() => readArticleProps(source()).title.trim() || '未命名文章')
  const preview = createMemo(() => renderPreview(previewSource()))
  const previewProps = createMemo(() => readArticleProps(previewSource()))
  const previewBody = createMemo(() => splitFrontmatter(previewSource()).body)
  const words = createMemo(() => countWords(stripMarkdown(previewBody())))
  const minutes = createMemo(() => readingMinutes(words()))
  const previewHasBody = createMemo(() => previewBody().trim().length > 0)

  const flashStatus = (message: string) => {
    setStatus(message)
    if (statusTimer) window.clearTimeout(statusTimer)
    statusTimer = window.setTimeout(() => setStatus(DEFAULT_STATUS), 2600)
  }

  const focusEditor = (position?: number) => {
    queueMicrotask(() => {
      const el = editorRef
      if (!el) return
      el.focus({ preventScroll: true })
      if (typeof position === 'number') el.setSelectionRange(position, position)
      updateCursor()
    })
  }

  const updateCursor = () => {
    const el = editorRef
    if (!el) return
    setCursor(lineColumn(el.value, el.selectionStart))
  }

  /* ---------- 草稿读写 ---------- */

  const persistNow = () => {
    if (!ready()) return true
    const list = drafts().map((draft) =>
      draft.id === activeId() ? { ...draft, source: source(), updatedAt: Date.now() } : draft,
    )
    setDrafts(list)
    const ok = saveStudio({ drafts: list, activeId: activeId() })
    if (!ok) setError('浏览器存储不可用或已满，请及时复制或下载文章。')
    return ok
  }

  const flushSave = () => {
    if (saveTimer) {
      window.clearTimeout(saveTimer)
      saveTimer = undefined
    }
    if (ready()) persistNow()
  }

  createEffect(() => {
    source()
    if (!ready()) return
    if (saveTimer) window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(() => {
      saveTimer = undefined
      persistNow()
    }, 500)
  })

  createEffect(() => {
    const value = source()
    if (!ready()) return
    if (previewTimer) window.clearTimeout(previewTimer)
    previewTimer = window.setTimeout(() => setPreviewSource(value), 160)
  })

  // 预览更新后增强图表与练习题（新出现的 Mermaid / Infographic 才会动态加载渲染库）
  createEffect(() => {
    preview()
    requestAnimationFrame(() => enhanceContent(previewRef))
  })

  createEffect(() => {
    const on = focusMode() && ready()
    document.body.classList.toggle('no-scroll', on)
  })

  const activateDraft = (id: string) => {
    if (id === activeId()) {
      setPanel(null)
      return
    }
    flushSave()
    const target = drafts().find((draft) => draft.id === id)
    if (!target) {
      setError('草稿不存在或已损坏，请检查本地备份。')
      return
    }
    setActiveId(id)
    setSource(target.source)
    setPreviewSource(target.source)
    setError('')
    setPanel(null)
    saveStudio({ drafts: drafts(), activeId: id })
    setMobileTab('edit')
    focusEditor()
  }

  const newDraft = () => {
    flushSave()
    const draft: StudioDraft = { id: createDraftId(), source: createBlankSource(today), updatedAt: Date.now() }
    const list = [draft, ...drafts()]
    setDrafts(list)
    setActiveId(draft.id)
    setSource(draft.source)
    setPreviewSource(draft.source)
    setPanel(null)
    setError('')
    saveStudio({ drafts: list, activeId: draft.id })
    flashStatus('已新建草稿')
    setMobileTab('edit')
    focusEditor(draft.source.length)
  }

  const deleteDraft = (id: string) => {
    const target = drafts().find((draft) => draft.id === id)
    if (!target) return
    if (!window.confirm(`删除「${draftTitle(target.source)}」的浏览器草稿？`)) return
    flushSave()
    let list = drafts().filter((draft) => draft.id !== id)
    if (!list.length) {
      const fallback: StudioDraft = { id: createDraftId(), source: guideSource, updatedAt: Date.now() }
      list = [fallback]
    }
    setDrafts(list)
    if (id === activeId()) {
      const fallback = list[0]
      setActiveId(fallback.id)
      setSource(fallback.source)
      setPreviewSource(fallback.source)
      saveStudio({ drafts: list, activeId: fallback.id })
    } else {
      saveStudio({ drafts: list, activeId: activeId() })
    }
    flashStatus('已删除草稿')
  }

  /* ---------- 导入 / 导出 ---------- */

  const importFromBlog = async (path: string) => {
    let url: URL
    try {
      url = new URL(path, location.origin)
    } catch {
      setError('只能导入本站文章的 Markdown 原文。')
      return
    }
    const blogPrefix = withBase('/blogs/')
    const rest = url.pathname.startsWith(blogPrefix)
      ? url.pathname.slice(blogPrefix.length)
      : url.pathname.startsWith('/blogs/')
        ? url.pathname.slice('/blogs/'.length)
        : null
    if (url.origin !== location.origin || rest === null || !/^[^\s]+\.md$/.test(rest) || url.pathname.includes('..')) {
      setError('只能导入本站文章的 Markdown 原文，链接中的地址无效。')
      return
    }
    const cleanPath = url.pathname
    const existing = drafts().find((draft) => draft.importedFrom === cleanPath)
    if (existing) {
      activateDraft(existing.id)
      flashStatus('已打开之前导入的文章副本')
      return
    }
    flashStatus('正在从博客导入原文…')
    try {
      const response = await fetch(cleanPath)
      if (!response.ok) throw new Error(String(response.status))
      const text = await response.text()
      if (!text.trim()) throw new Error('empty')
      flushSave()
      const draft: StudioDraft = {
        id: createDraftId(),
        source: text,
        updatedAt: Date.now(),
        filename: cleanPath.split('/').pop() || 'article.md',
        importedFrom: cleanPath,
      }
      const current = drafts().filter((item) => !(item.id === activeId() && item.source === guideSource))
      const list = [draft, ...current]
      setDrafts(list)
      setActiveId(draft.id)
      setSource(text)
      setPreviewSource(text)
      setError('')
      saveStudio({ drafts: list, activeId: draft.id })
      flashStatus('已导入博客原文，修改只保存在此浏览器')
      focusEditor(text.length)
    } catch {
      setStatus(DEFAULT_STATUS)
      setError('导入失败：请确认原文地址有效（/blogs/<文章>.md），且当前页面可访问该文件。')
    }
  }

  const pickFile = () => fileRef?.click()

  const onFileChange = async (event: Event & { currentTarget: HTMLInputElement }) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (file.size > MAX_MARKDOWN_BYTES) {
      setError('请导入小于 5 MB 的 Markdown 文件。')
      return
    }
    try {
      const buffer = await file.arrayBuffer()
      const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
      flushSave()
      const draft: StudioDraft = { id: createDraftId(), source: text, updatedAt: Date.now(), filename: file.name }
      const list = [draft, ...drafts()]
      setDrafts(list)
      setActiveId(draft.id)
      setSource(text)
      setPreviewSource(text)
      setError('')
      saveStudio({ drafts: list, activeId: draft.id })
      flashStatus('已导入 Markdown 文件')
      setMobileTab('edit')
      focusEditor(text.length)
    } catch {
      setError('文件无法读取，请使用 UTF-8 编码的 Markdown 文件。')
    }
  }

  const copyMarkdown = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(source())
      flashStatus('已复制完整 Markdown')
    } catch {
      setPanel('copy')
      flashStatus('请在原文选区中选择复制')
    }
  }

  const downloadMarkdown = () => {
    const draft = drafts().find((item) => item.id === activeId()) ?? {
      id: '',
      source: source(),
      updatedAt: Date.now(),
    }
    const filename = draftFilename(draft)
    const blob = new Blob([source()], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    flashStatus(`已下载 ${filename}`)
  }

  /* ---------- 编辑与格式 ---------- */

  const runFormat = (action: FormatAction) => {
    const el = editorRef
    if (!el) return
    const result = applyFormat({ source: source(), start: el.selectionStart, end: el.selectionEnd }, action)
    if (result.source !== source()) setSource(result.source)
    queueMicrotask(() => {
      el.focus({ preventScroll: true })
      el.setSelectionRange(result.start, result.end)
      updateCursor()
    })
    setMobileTab('edit')
  }

  const insertTemplate = (template: string) => {
    const el = editorRef
    const current = source()
    const bodyStart = splitFrontmatter(current).bodyStart
    const start = el ? el.selectionStart : current.length
    const end = el ? el.selectionEnd : current.length
    if (start < bodyStart || end < bodyStart) {
      setPanel(null)
      setError('请将光标放在正文中再插入模板，文章属性请在属性面板中编辑。')
      return
    }
    const next = current.slice(0, start) + template + current.slice(end)
    setSource(next)
    setError('')
    setPanel(null)
    setMobileTab('edit')
    flashStatus('已插入模板')
    focusEditor(start + template.length)
  }

  const onEditorKeyDown = (event: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) => {
    const el = event.currentTarget
    const mod = event.ctrlKey || event.metaKey
    if (event.key === 'Tab' && !event.shiftKey && !mod && !event.altKey) {
      event.preventDefault()
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = source().slice(0, start) + '  ' + source().slice(end)
      setSource(next)
      queueMicrotask(() => {
        el.setSelectionRange(start + 2, start + 2)
        updateCursor()
      })
      return
    }
    if (mod && !event.altKey && !event.shiftKey) {
      const key = event.key.toLowerCase()
      if (key === 'b') {
        event.preventDefault()
        runFormat('bold')
      } else if (key === 'i') {
        event.preventDefault()
        runFormat('italic')
      } else if (key === 'k') {
        event.preventDefault()
        runFormat('link')
      } else if (key === 's') {
        event.preventDefault()
        flushSave()
        flashStatus('草稿已保存在此浏览器')
      }
    }
  }

  const onEditorInput = (event: Event & { currentTarget: HTMLTextAreaElement }) => {
    setSource(event.currentTarget.value)
    updateCursor()
  }

  /* ---------- 预览交互 ---------- */

  createEffect(() => {
    const result = preview()
    if (result.error) return
    queueMicrotask(() => {
      const root = previewRef
      if (!root) return
      root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((link) => {
        const href = link.getAttribute('href') ?? ''
        if (/^https?:\/\//i.test(href)) {
          link.target = '_blank'
          link.rel = 'noopener noreferrer'
        }
      })
    })
  })

  const onPreviewClick = (event: MouseEvent) => {
    const anchor = (event.target as HTMLElement | null)?.closest('a')
    if (!anchor) return
    const href = anchor.getAttribute('href') ?? ''
    if (!href) return
    event.preventDefault()
    if (href.startsWith('#')) {
      const id = decodeURIComponent(href.slice(1))
      previewRef
        ?.querySelector(`[id="${id.replace(/"/g, '\\"')}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    try {
      window.open(new URL(href, location.href).href, '_blank', 'noopener,noreferrer')
    } catch {
      /* 无效链接忽略 */
    }
  }

  /* ---------- 分栏拖拽 ---------- */

  const onResizeStart = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
    event.preventDefault()
    dragging = true
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onResizeMove = (event: PointerEvent) => {
    if (!dragging || !stageRef) return
    const rect = stageRef.getBoundingClientRect()
    if (!rect.width) return
    const ratio = ((event.clientX - rect.left) / rect.width) * 100
    setSplit(Math.min(72, Math.max(28, Math.round(ratio))))
  }
  const onResizeEnd = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
    dragging = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }
  const onResizeKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setSplit((value) => Math.max(28, value - 4))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setSplit((value) => Math.min(72, value + 4))
    }
  }

  /* ---------- 生命周期 ---------- */

  onMount(() => {
    const snapshot = loadStudio()
    let list = snapshot.drafts
    let active = snapshot.activeId
    if (!list.length) {
      const draft: StudioDraft = { id: createDraftId(), source: guideSource, updatedAt: Date.now() }
      list = [draft]
      active = draft.id
      saveStudio({ drafts: list, activeId: active })
    }
    const current = list.find((draft) => draft.id === active) ?? list[0]
    setDrafts(list)
    setActiveId(current.id)
    setSource(current.source)
    setPreviewSource(current.source)
    setReady(true)
    focusEditor(current.source.length)

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (panel()) {
        event.preventDefault()
        setPanel(null)
      } else if (focusMode()) {
        event.preventDefault()
        setFocusMode(false)
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushSave()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pagehide', flushSave)
    document.addEventListener('visibilitychange', onVisibility)

    const from = new URLSearchParams(location.search).get('from')
    if (from) {
      history.replaceState(null, '', location.pathname + location.hash)
      void importFromBlog(from)
    }

    onCleanup(() => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pagehide', flushSave)
      document.removeEventListener('visibilitychange', onVisibility)
      if (saveTimer) window.clearTimeout(saveTimer)
      if (previewTimer) window.clearTimeout(previewTimer)
      if (statusTimer) window.clearTimeout(statusTimer)
      document.body.classList.remove('no-scroll')
      if (ready()) persistNow()
    })
  })

  return (
    <Show when={ready()} fallback={<div class="studio studio--loading">正在打开写作台…</div>}>
      <div
        class="studio"
        classList={{ 'is-focus': focusMode() }}
        data-mobile-tab={mobileTab()}
        data-focus={focusMode() ? 'true' : undefined}
      >
        <input
          ref={fileRef}
          class="sr-only"
          type="file"
          accept=".md,.markdown,.mdx,text/markdown,text/plain"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onFileChange}
        />

        <header class="studio-top">
          <div class="studio-top__identity">
            <h1 class="studio-title">写作台</h1>
            <span class="studio-doc-title" title={docTitle()}>
              {docTitle()}
            </span>
          </div>
          <div class="studio-top__actions">
            <button
              type="button"
              class="studio-btn"
              classList={{ 'is-active': panel() === 'drafts' }}
              title="草稿列表"
              onClick={() => setPanel(panel() === 'drafts' ? null : 'drafts')}
            >
              <StudioIcon name="drafts" />
              <span class="studio-btn__text">草稿</span>
            </button>
            <button type="button" class="studio-btn" title="新建文章" onClick={newDraft}>
              <StudioIcon name="plus" />
              <span class="studio-btn__text">新建</span>
            </button>
            <button type="button" class="studio-btn" title="导入 Markdown 文件（小于 5 MB）" onClick={pickFile}>
              <StudioIcon name="upload" />
              <span class="studio-btn__text">导入</span>
            </button>
            <button type="button" class="studio-btn" title="复制完整 Markdown" onClick={copyMarkdown}>
              <StudioIcon name="copy" />
              <span class="studio-btn__text">复制</span>
            </button>
            <button
              type="button"
              class="studio-btn studio-btn--primary"
              title="下载完整 Markdown"
              onClick={downloadMarkdown}
            >
              <StudioIcon name="download" />
              <span class="studio-btn__text">下载 MD</span>
            </button>
          </div>
        </header>

        <div class="studio-toolbar">
          <div class="studio-format" role="toolbar" aria-label="Markdown 格式">
            <For each={FORMAT_BUTTONS}>
              {(item) => (
                <button
                  type="button"
                  class="studio-tool"
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => runFormat(item.action)}
                >
                  <StudioIcon name={item.icon} />
                </button>
              )}
            </For>
          </div>
          <div class="studio-tools">
            <div class="studio-mobile-tabs" role="tablist" aria-label="编辑与预览切换">
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab() === 'edit'}
                onClick={() => setMobileTab('edit')}
              >
                编辑
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab() === 'preview'}
                onClick={() => setMobileTab('preview')}
              >
                预览
              </button>
            </div>
            <button
              type="button"
              class="studio-btn"
              classList={{ 'is-active': panel() === 'properties' }}
              title="文章属性"
              aria-label="文章属性"
              onClick={() => setPanel(panel() === 'properties' ? null : 'properties')}
            >
              <StudioIcon name="sliders" />
              <span class="studio-btn__text">属性</span>
            </button>
            <button
              type="button"
              class="studio-btn"
              classList={{ 'is-active': panel() === 'syntax' }}
              title="语法手册"
              aria-label="语法手册"
              onClick={() => setPanel(panel() === 'syntax' ? null : 'syntax')}
            >
              <StudioIcon name="book" />
              <span class="studio-btn__text">语法</span>
            </button>
            <button
              type="button"
              class="studio-btn"
              classList={{ 'is-active': focusMode() }}
              title={focusMode() ? '退出专注模式（Esc）' : '专注模式'}
              aria-label={focusMode() ? '退出专注模式' : '专注模式'}
              onClick={() => setFocusMode((value) => !value)}
            >
              <StudioIcon name={focusMode() ? 'minimize' : 'maximize'} />
              <span class="studio-btn__text">{focusMode() ? '退出' : '专注'}</span>
            </button>
          </div>
        </div>

        <Show when={error()}>
          <div class="studio-error" role="alert">
            <span>{error()}</span>
            <button type="button" aria-label="关闭提示" onClick={() => setError('')}>
              <StudioIcon name="close" />
            </button>
          </div>
        </Show>

        <div class="studio-stage" ref={stageRef} style={{ '--studio-split': `${split()}%` }}>
          <section class="studio-pane studio-pane--editor" aria-label="Markdown 源码">
            <header class="studio-pane__head">
              <span>Markdown</span>
              <span class="studio-pane__hint">源码</span>
            </header>
            <textarea
              ref={editorRef}
              class="studio-editor"
              value={source()}
              spellcheck={false}
              autocomplete="off"
              autocapitalize="off"
              wrap="soft"
              placeholder="在这里写下 Markdown…"
              aria-label="Markdown 源码"
              onInput={onEditorInput}
              onKeyDown={onEditorKeyDown}
              onClick={updateCursor}
              onKeyUp={updateCursor}
              onSelect={updateCursor}
            />
          </section>

          <div
            class="studio-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label="调整源码与预览宽度"
            aria-valuemin={28}
            aria-valuemax={72}
            aria-valuenow={split()}
            tabIndex={0}
            onPointerDown={onResizeStart}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeEnd}
            onPointerCancel={onResizeEnd}
            onKeyDown={onResizeKey}
          />

          <section class="studio-pane studio-pane--preview" aria-label="实时预览">
            <header class="studio-pane__head">
              <span>实时预览</span>
              <span class="studio-pane__hint">博客排版</span>
            </header>
            <div class="studio-preview-scroll">
              <Show
                when={!preview().error}
                fallback={<p class="studio-preview__error">预览渲染失败：{preview().error}</p>}
              >
                <article class="studio-article">
                  <header class="studio-article__head">
                    <h1 class="studio-article__title">{previewProps().title || '未命名文章'}</h1>
                    <Show when={previewProps().description}>
                      <p class="studio-article__desc">{previewProps().description}</p>
                    </Show>
                    <div class="studio-article__meta">
                      <span>
                        {(previewProps().category || '随笔')
                          .split('/')
                          .map((part) => part.trim())
                          .join(' / ')}
                      </span>
                      <span>{previewProps().pubDate || '未设置日期'}</span>
                      <span>{words()} 字</span>
                      <span>{minutes()} 分钟</span>
                      <Show when={previewProps().pinned}>
                        <span class="studio-badge">置顶</span>
                      </Show>
                      <Show when={previewProps().draft}>
                        <span class="studio-badge">草稿</span>
                      </Show>
                    </div>
                    <Show when={previewProps().tags.length > 0}>
                      <div class="studio-article__tags">
                        <For each={previewProps().tags}>{(tag) => <span>#{tag}</span>}</For>
                      </div>
                    </Show>
                  </header>
                  <Show
                    when={previewHasBody()}
                    fallback={<p class="studio-preview__empty">正文还是空的，在左侧写点什么吧。</p>}
                  >
                    <div
                      class="prose markdown-content studio-article__body"
                      ref={previewRef}
                      innerHTML={preview().html}
                      onClick={onPreviewClick}
                    />
                  </Show>
                </article>
              </Show>
            </div>
          </section>
        </div>

        <footer class="studio-status">
          <div class="studio-status__left">
            <span>
              第 {cursor().line} 行 · 第 {cursor().column} 列
            </span>
            <span>
              {words()} 字 · {source().length.toLocaleString()} 字符
            </span>
          </div>
          <div class="studio-status__right">{status()}</div>
        </footer>

        <Portal>
          <Show when={panel()}>
            {(name) => (
              <>
                <div class="studio-backdrop" onClick={() => setPanel(null)} />
                <section
                  class={`studio-modal studio-modal--${name()}`}
                  role="dialog"
                  aria-modal="true"
                  aria-label={PANEL_TITLES[name()]}
                >
                  <header class="studio-modal__head">
                    <h2>{PANEL_TITLES[name()]}</h2>
                    <button
                      type="button"
                      class="studio-icon-btn"
                      aria-label="关闭面板"
                      title="关闭（Esc）"
                      onClick={() => setPanel(null)}
                    >
                      <StudioIcon name="close" size={18} />
                    </button>
                  </header>
                  <div class="studio-modal__body">
                    <Switch>
                      <Match when={name() === 'drafts'}>
                        <DraftsPanel
                          drafts={drafts()}
                          activeId={activeId()}
                          onOpen={activateDraft}
                          onDelete={deleteDraft}
                          onNew={newDraft}
                        />
                      </Match>
                      <Match when={name() === 'properties'}>
                        <PropertiesPanel
                          source={source()}
                          categories={props.categories ?? []}
                          onChange={(next) => {
                            setSource(next)
                            setError('')
                          }}
                        />
                      </Match>
                      <Match when={name() === 'syntax'}>
                        <SyntaxPanel onInsert={insertTemplate} />
                      </Match>
                      <Match when={name() === 'copy'}>
                        <CopyPanel source={source()} />
                      </Match>
                    </Switch>
                  </div>
                </section>
              </>
            )}
          </Show>
        </Portal>
      </div>
    </Show>
  )
}
