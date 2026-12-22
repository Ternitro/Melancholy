import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import type { PostCard } from '~/lib/posts'
import PostPreview from './PostPreview'
import Pagination from './Pagination'
import { parseTagParams } from './BlogBrowser'
import { withBase } from '~/config'

type SortMode = 'count' | 'name'

export default function TagDirectory(props: { posts: PostCard[]; pageSize: number }) {
  const tagNames = [...new Set(props.posts.flatMap((post) => post.tags))]
  // 与 BlogBrowser 相同：先输出默认视图，地址栏状态在 onMount 中套用，避免水合不一致
  const [selected, setSelected] = createSignal<string[]>([])
  const [sort, setSort] = createSignal<SortMode>('count')
  const [page, setPage] = createSignal(1)
  const [synced, setSynced] = createSignal(false)
  let rootRef: HTMLElement | undefined

  const summary = createMemo(() => {
    const counts = new Map<string, number>()
    for (const post of props.posts) {
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count }))
  })

  const sortedTags = createMemo(() => {
    const list = [...summary()]
    if (sort() === 'count') {
      return list.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'))
    }
    return list.sort((a, b) => a.name.localeCompare(b.name, 'zh'))
  })

  const filtered = createMemo(() => {
    const active = selected()
    if (!active.length) return []
    return props.posts.filter((post) => active.every((tag) => post.tags.includes(tag)))
  })
  const total = () => filtered().length
  const pageCount = () => Math.max(1, Math.ceil(total() / props.pageSize))
  const currentPage = () => Math.min(Math.max(1, page()), pageCount())
  const paged = createMemo(() => {
    const start = (currentPage() - 1) * props.pageSize
    return filtered().slice(start, start + props.pageSize)
  })
  const hrefFor = (target: number) => {
    const params = new URLSearchParams()
    for (const tag of selected()) params.append('tag', tag)
    if (target > 1) params.set('page', String(target))
    const query = params.toString()
    return withBase(query ? `/tags/?${query}` : '/tags/')
  }

  createEffect(() => {
    if (typeof window === 'undefined' || !synced()) return
    const active = selected()
    const target = hrefFor(currentPage())
    void active
    if (window.location.pathname + window.location.search !== target) {
      window.history.replaceState(window.history.state, '', target)
    }
  })

  const scrollToResults = () => {
    const el = rootRef
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const y = el.getBoundingClientRect().top + window.scrollY - 104
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' })
  }

  const toggleTag = (name: string) => {
    setSelected((current) => (current.includes(name) ? current.filter((tag) => tag !== name) : [...current, name]))
    setPage(1)
  }
  const clearTags = () => {
    setSelected([])
    setPage(1)
  }
  const changePage = (next: number) => {
    setPage(Math.min(Math.max(1, next), pageCount()))
    scrollToResults()
  }

  const readFromUrl = () => {
    const params = new URLSearchParams(window.location.search)
    setSelected(parseTagParams(params).filter((tag) => tagNames.includes(tag)))
    setPage(Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1))
  }

  onMount(() => {
    readFromUrl()
    setSynced(true)
    document.documentElement.removeAttribute('data-blog-resolving')
    window.addEventListener('popstate', readFromUrl)
    onCleanup(() => window.removeEventListener('popstate', readFromUrl))
  })

  return (
    <section class="tag-directory" ref={rootRef} aria-labelledby="tags-title">
      <div class="tags-header">
        <header class="section-heading">
          <h1 id="tags-title">标签</h1>
          <p>{summary().length} 个标签</p>
        </header>
        <div class="tags-toolbar">
          <Show when={selected().length > 0}>
            <div class="tags-selected">
              <span>已选 {selected().length} 个</span>
              <button type="button" onClick={clearTags}>
                清空
              </button>
            </div>
          </Show>
          <div class="tags-sort" role="group" aria-label="标签排序">
            <button type="button" aria-pressed={sort() === 'count'} onClick={() => setSort('count')}>
              按数量
            </button>
            <button type="button" aria-pressed={sort() === 'name'} onClick={() => setSort('name')}>
              按名称
            </button>
          </div>
        </div>
      </div>

      <div class="tags-list">
        <For each={sortedTags()}>
          {(tag) => (
            <button type="button" aria-pressed={selected().includes(tag.name)} onClick={() => toggleTag(tag.name)}>
              <span>{tag.name}</span>
              <span class="tags-count">{tag.count}</span>
            </button>
          )}
        </For>
      </div>

      <Show
        when={selected().length > 0}
        fallback={<p class="tags-hint">选择标签，查看同时包含这些标签的文稿（多个标签取交集）。</p>}
      >
        <div class="tags-results">
          <p class="sr-only" aria-live="polite">
            筛选结果共 {total()} 篇文章，第 {currentPage()} 页
          </p>
          <Show
            when={paged().length > 0}
            fallback={
              <p class="blog-empty">
                没有同时包含这些标签的文章。
                <button
                  type="button"
                  style={{ 'text-decoration': 'underline', 'text-underline-offset': '0.2em' }}
                  onClick={clearTags}
                >
                  清空标签
                </button>
              </p>
            }
          >
            <div class="tags-results__head">
              <span>
                同时包含{' '}
                {selected()
                  .map((tag) => `#${tag}`)
                  .join(' ')}{' '}
                · 共 <strong>{total()}</strong> 篇
              </span>
            </div>
            <div class="blog-list__panel">
              <For each={paged()}>
                {(post) => (
                  <div class="blog-item">
                    <div class="blog-item__inner">
                      <PostPreview post={post} />
                    </div>
                  </div>
                )}
              </For>
            </div>
            <div style={{ 'margin-top': '1.75rem' }}>
              <Pagination page={currentPage()} pageCount={pageCount()} hrefFor={hrefFor} onChange={changePage} />
            </div>
          </Show>
        </div>
      </Show>
    </section>
  )
}
