import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import type { PostCard } from '~/lib/posts'
import PostPreview from './PostPreview'
import Pagination from './Pagination'
import { withBase } from '~/config'

interface BrowserState {
  category: string
  tags: string[]
  page: number
  rawPage: number
}

export function buildBlogQuery(state: { category: string; tags: string[] }, page: number) {
  const params = new URLSearchParams()
  if (state.category) params.set('category', state.category)
  for (const tag of state.tags) params.append('tag', tag)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function parseTagParams(params: URLSearchParams) {
  const seen = new Set<string>()
  const tags: string[] = []
  for (const value of params.getAll('tag')) {
    for (const part of value.split(',')) {
      const tag = part.trim()
      if (tag && !seen.has(tag)) {
        seen.add(tag)
        tags.push(tag)
      }
    }
  }
  return tags
}

function readState(categories: string[]): BrowserState {
  if (typeof window === 'undefined') return { category: '', tags: [], page: 1, rawPage: 1 }
  const params = new URLSearchParams(window.location.search)
  let category = params.get('category') ?? ''
  const tags = parseTagParams(params)
  const rawPage = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  // 顶栏下拉用 /blogs/#技术 这样的哈希直达分类
  const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''))
  if (hash) {
    if (!category && categories.includes(hash)) category = hash
    else if (!category && hash.startsWith('category=')) category = decodeURIComponent(hash.slice(9))
    else if (!category && !tags.length && hash.startsWith('tag=')) {
      const tag = decodeURIComponent(hash.slice(4))
      if (tag) tags.push(tag)
    }
  }
  return { category, tags, page: rawPage, rawPage }
}

export default function BlogBrowser(props: { posts: PostCard[]; pageSize: number }) {
  // 所有分类路径（含各级父分类），用于解析地址栏里的分类参数
  const categorySet = new Set<string>()
  for (const post of props.posts) {
    for (let depth = 1; depth <= post.categories.length; depth++) {
      categorySet.add(post.categories.slice(0, depth).join('/'))
    }
  }
  const categories = [...categorySet]
  // 静态页的 SSR 只能输出默认视图；地址栏里的筛选状态在 onMount 中再套用，
  // 保证水合前后 DOM 一致，也不会在套用前把默认状态写回地址栏。
  const [category, setCategory] = createSignal('')
  const [tags, setTags] = createSignal<string[]>([])
  const [page, setPage] = createSignal(1)
  const [synced, setSynced] = createSignal(false)
  let rootRef: HTMLElement | undefined

  const filtered = createMemo(() => {
    const cat = category()
    const selected = tags()
    return props.posts.filter((post) => {
      const inCategory = !cat || post.categoryPath === cat || post.categoryPath.startsWith(`${cat}/`)
      return inCategory && selected.every((tag) => post.tags.includes(tag))
    })
  })
  const total = () => filtered().length
  const pageCount = () => Math.max(1, Math.ceil(total() / props.pageSize))
  const currentPage = () => Math.min(Math.max(1, page()), pageCount())
  const paged = createMemo(() => {
    const start = (currentPage() - 1) * props.pageSize
    return filtered().slice(start, start + props.pageSize)
  })
  const hrefFor = (target: number) =>
    withBase(`/blogs/${buildBlogQuery({ category: category(), tags: tags() }, target)}`)

  // 状态变化时把规范地址写回地址栏（保留浏览器历史，不新增记录）
  createEffect(() => {
    if (typeof window === 'undefined' || !synced()) return
    const url = withBase(`/blogs/${buildBlogQuery({ category: category(), tags: tags() }, currentPage())}`)
    if (window.location.pathname + window.location.search + window.location.hash !== url) {
      window.history.replaceState(window.history.state, '', url)
    }
  })

  const scrollToTop = () => {
    const el = rootRef
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const y = el.getBoundingClientRect().top + window.scrollY - 104
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' })
  }

  const chooseCategory = (next: string) => {
    setCategory(next === category() ? category() : next)
    setPage(1)
    scrollToTop()
  }
  const removeTag = (tag: string) => {
    setTags(tags().filter((item) => item !== tag))
    setPage(1)
    scrollToTop()
  }
  const clearFilters = () => {
    setCategory('')
    setTags([])
    setPage(1)
    scrollToTop()
  }
  const changePage = (next: number) => {
    setPage(Math.min(Math.max(1, next), pageCount()))
    scrollToTop()
  }

  onMount(() => {
    const state = readState(categories)
    if (state.category) setCategory(state.category)
    if (state.tags.length) setTags(state.tags)
    if (state.rawPage > 1) setPage(state.rawPage)
    setSynced(true)
    // 深链首屏：等待期间隐藏默认视图，套用地址栏状态后再显示
    document.documentElement.removeAttribute('data-blog-resolving')

    const onPop = () => {
      const next = readState(categories)
      setCategory(next.category)
      setTags(next.tags)
      setPage(next.rawPage)
    }
    window.addEventListener('popstate', onPop)
    onCleanup(() => window.removeEventListener('popstate', onPop))
  })

  return (
    <section class="blog-browser" ref={rootRef} aria-label="文章列表">
      <p class="sr-only" aria-live="polite">
        共 {total()} 篇文章，第 {currentPage()} 页
      </p>

      <Show when={category()} fallback={<h1 class="sr-only">文章</h1>}>
        <header class="blog-category-header">
          <p class="blog-category-kicker">分类</p>
          <h1>{category().split('/').join(' / ')}</h1>
          <p class="blog-category-count">共 {total()} 篇文章</p>
        </header>
      </Show>

      <Show when={tags().length > 0}>
        <div class="blog-filters">
          <For each={tags()}>
            {(tag) => (
              <a
                href="#"
                onClick={(event) => {
                  event.preventDefault()
                  removeTag(tag)
                }}
              >
                {tag} ×
              </a>
            )}
          </For>
          <a
            href={withBase('/blogs/')}
            onClick={(event) => {
              event.preventDefault()
              clearFilters()
            }}
          >
            清空筛选
          </a>
          <Show when={!category()}>
            <span class="blog-filters__count">共 {total()} 篇</span>
            <a href={withBase('/tags/')}>全部标签</a>
          </Show>
        </div>
      </Show>

      <Show
        when={paged().length > 0}
        fallback={
          <p class="blog-empty">
            没有符合条件的文章。
            <a
              href={withBase('/blogs/')}
              onClick={(event) => {
                event.preventDefault()
                clearFilters()
              }}
            >
              清空筛选
            </a>
          </p>
        }
      >
        <div class="blog-list__panel">
          <For each={paged()}>
            {(post) => (
              <div class="blog-item">
                <div class="blog-item__inner">
                  <PostPreview post={post} onCategoryClick={chooseCategory} />
                </div>
              </div>
            )}
          </For>
        </div>
        <div style={{ 'margin-top': '1.75rem' }}>
          <Pagination page={currentPage()} pageCount={pageCount()} hrefFor={hrefFor} onChange={changePage} />
        </div>
      </Show>
    </section>
  )
}
