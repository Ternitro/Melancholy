import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import { Portal } from 'solid-js/web'
import { withBase } from '~/config'

export interface SearchDoc {
  title: string
  href: string
  description: string
  category: string
  tags: string[]
  date: string
  headings: string[]
  content: string
}

interface Scored {
  doc: SearchDoc
  score: number
  excerpt: string
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function tokenize(query: string) {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function Highlight(props: { text: string; tokens: string[] }) {
  const parts = createMemo(() => {
    if (!props.tokens.length) return [props.text]
    const re = new RegExp(`(${props.tokens.map(escapeRegExp).join('|')})`, 'gi')
    return props.text.split(re)
  })
  return <For each={parts()}>{(part, index) => (index() % 2 === 1 ? <mark>{part}</mark> : <>{part}</>)}</For>
}

export default function SearchModal(props: { open: boolean; onClose: () => void }) {
  const [docs, setDocs] = createSignal<SearchDoc[] | null>(null)
  const [failed, setFailed] = createSignal(false)
  const [query, setQuery] = createSignal('')
  const [active, setActive] = createSignal(0)
  let inputRef: HTMLInputElement | undefined
  let listRef: HTMLDivElement | undefined

  const loadIndex = () => {
    if (docs() || failed()) return
    fetch(withBase('/search-index.json'))
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: SearchDoc[]) => setDocs(data))
      .catch(() => setFailed(true))
  }

  const tokens = createMemo(() => tokenize(query()))

  const results = createMemo<Scored[]>(() => {
    const list = docs()
    const terms = tokens()
    if (!list || !terms.length) return []
    const scored: Scored[] = []
    for (const doc of list) {
      const title = doc.title.toLowerCase()
      const tags = doc.tags.join(' ').toLowerCase()
      const desc = doc.description.toLowerCase()
      const heads = doc.headings.join(' ').toLowerCase()
      const content = doc.content.toLowerCase()
      let score = 0
      let matchedAll = true
      for (const term of terms) {
        const inTitle = title.includes(term)
        const inTags = tags.includes(term)
        const inHeads = heads.includes(term)
        const inDesc = desc.includes(term)
        const inContent = content.includes(term)
        if (!inTitle && !inTags && !inHeads && !inDesc && !inContent) {
          matchedAll = false
          break
        }
        if (inTitle) score += title.startsWith(term) ? 60 : 40
        if (inTags) score += 24
        if (inHeads) score += 14
        if (inDesc) score += 10
        if (inContent) score += 4
      }
      if (!matchedAll) continue

      let excerpt = doc.description || doc.content.slice(0, 90)
      let firstHit = -1
      for (const term of terms) {
        const at = content.indexOf(term)
        if (at >= 0 && (firstHit < 0 || at < firstHit)) firstHit = at
      }
      if (firstHit >= 0) {
        const start = Math.max(0, firstHit - 42)
        const end = Math.min(doc.content.length, firstHit + 96)
        excerpt = `${start > 0 ? '…' : ''}${doc.content.slice(start, end)}${end < doc.content.length ? '…' : ''}`
      }
      scored.push({ doc, score, excerpt })
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 12)
  })

  createEffect(() => {
    if (props.open) {
      loadIndex()
      document.body.classList.add('no-scroll')
      queueMicrotask(() => {
        inputRef?.focus()
        inputRef?.select()
      })
    } else {
      document.body.classList.remove('no-scroll')
    }
  })

  createEffect(() => {
    // 关键词变化后回到第一条结果
    tokens()
    setActive(0)
  })

  createEffect(() => {
    const current = listRef?.querySelector<HTMLElement>('[aria-selected="true"]')
    current?.scrollIntoView({ block: 'nearest' })
  })

  const go = (index: number) => {
    const item = results()[index]
    if (item) window.location.href = item.doc.href
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const count = results().length
    if (event.key === 'Escape') {
      event.preventDefault()
      props.onClose()
      return
    }
    if (!count) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % count)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index - 1 + count) % count)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      go(active())
    }
  }

  const onGlobalKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && props.open) props.onClose()
  }
  onMount(() => {
    document.addEventListener('keydown', onGlobalKey)
    onCleanup(() => {
      document.removeEventListener('keydown', onGlobalKey)
      document.body.classList.remove('no-scroll')
    })
  })

  return (
    <Portal>
      <Show when={props.open}>
        <div class="search-backdrop" onClick={props.onClose} />
        <section class="search-panel" role="dialog" aria-modal="true" aria-label="搜索文稿" onKeyDown={onKeyDown}>
          <label class="search-bar">
            <svg
              class="icon search-bar__icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              placeholder="搜索文稿标题、标签与正文…"
              autocomplete="off"
              spellcheck={false}
              aria-label="搜索关键词"
              value={query()}
              onInput={(event) => setQuery(event.currentTarget.value)}
            />
            <Show when={query()}>
              <button
                type="button"
                class="search-bar__clear"
                aria-label="清空搜索"
                onClick={() => {
                  setQuery('')
                  inputRef?.focus()
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </Show>
          </label>

          <div class="search-results" ref={listRef} role="listbox" aria-label="搜索结果">
            <Show when={failed()}>
              <p class="search-feedback">索引加载失败，请稍后重试。</p>
            </Show>
            <Show when={!failed() && !docs()}>
              <p class="search-feedback">正在加载索引…</p>
            </Show>
            <Show when={docs() && !tokens().length}>
              <p class="search-feedback">输入关键词，搜索全部文稿的标题、标签与正文。</p>
            </Show>
            <Show when={docs() && tokens().length > 0}>
              <Show
                when={results().length}
                fallback={<p class="search-feedback">没有找到与「{query().trim()}」相关的文稿。</p>}
              >
                <p class="search-results__group" aria-hidden="true">
                  文稿 · {results().length} 条结果
                </p>
                <For each={results()}>
                  {(item, index) => (
                    <a
                      class="search-result-item"
                      role="option"
                      aria-selected={index() === active() ? 'true' : 'false'}
                      href={item.doc.href}
                      onMouseEnter={() => setActive(index())}
                      onClick={(event) => {
                        event.preventDefault()
                        go(index())
                      }}
                    >
                      <span class="search-result-title">
                        <Highlight text={item.doc.title} tokens={tokens()} />
                      </span>
                      <span class="search-result-excerpt">
                        <Highlight text={item.excerpt} tokens={tokens()} />
                      </span>
                      <span class="search-result-meta">
                        {item.doc.category} · {item.doc.date} ·{' '}
                        {item.doc.tags
                          .slice(0, 3)
                          .map((tag) => `#${tag}`)
                          .join(' ')}
                      </span>
                    </a>
                  )}
                </For>
              </Show>
            </Show>
          </div>

          <footer class="search-shortcuts" aria-label="键盘快捷键">
            <span>
              <kbd class="search-kbd-key">↑</kbd>
              <kbd class="search-kbd-key">↓</kbd> 选择
            </span>
            <span>
              <kbd class="search-kbd-key">↵</kbd> 打开
            </span>
            <span>
              <kbd class="search-kbd-key">esc</kbd> 关闭
            </span>
          </footer>
        </section>
      </Show>
    </Portal>
  )
}
