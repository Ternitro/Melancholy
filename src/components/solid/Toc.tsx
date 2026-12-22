import { For, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import Icon from './Icon'

export interface TocHeading {
  depth: number
  slug: string
  text: string
}

interface TocNode extends TocHeading {
  children: TocNode[]
}

function buildTree(headings: TocHeading[]): TocNode[] {
  const roots: TocNode[] = []
  const stack: TocNode[] = []
  for (const heading of headings) {
    const node: TocNode = { ...heading, children: [] }
    while (stack.length && stack[stack.length - 1].depth >= node.depth) stack.pop()
    if (stack.length) stack[stack.length - 1].children.push(node)
    else roots.push(node)
    stack.push(node)
  }
  return roots
}

function TocBranch(props: { nodes: TocNode[]; active: string; onNavigate?: () => void }) {
  return (
    <For each={props.nodes}>
      {(node) => (
        <li>
          <a
            class="toc-link"
            href={`#${node.slug}`}
            data-toc-link=""
            aria-current={props.active === node.slug ? 'true' : undefined}
            onClick={() => props.onNavigate?.()}
          >
            {node.text}
          </a>
          <Show when={node.children.length > 0}>
            <ul>
              <TocBranch nodes={node.children} active={props.active} onNavigate={props.onNavigate} />
            </ul>
          </Show>
        </li>
      )}
    </For>
  )
}

export default function Toc(props: { headings: TocHeading[] }) {
  const headings = () => props.headings
  const tree = createMemo(() => buildTree(headings()))
  const [active, setActive] = createSignal(headings()[0]?.slug ?? '')
  const [progress, setProgress] = createSignal(0)
  const [railOpen, setRailOpen] = createSignal(false)
  const [panelOpen, setPanelOpen] = createSignal(false)

  onMount(() => {
    let frame = 0
    const findHeading = (slug: string) =>
      document.getElementById(slug) ?? document.getElementById(decodeURIComponent(slug))

    const update = () => {
      frame = 0
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0)
      const list = headings()
      if (!list.length) return
      const activationLine = 120
      let current = list[0].slug
      for (const heading of list) {
        const el = findHeading(heading.slug)
        if (!el) continue
        if (el.getBoundingClientRect().top <= activationLine) current = heading.slug
        else break
      }
      if (max > 0 && window.scrollY >= max - 2) current = list[list.length - 1].slug
      setActive(current)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // 图片、字体加载会改变版面高度，高亮位置要跟着校准
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    document.fonts?.ready.then(schedule)

    onCleanup(() => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer.disconnect()
    })
  })

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const scrollToBottom = () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
  }

  return (
    <Show when={headings().length > 0}>
      <aside class="desktop-aside">
        <nav id="toc-sidebar" class="desktop-toc" aria-label="目录">
          <ul class="desktop-toc__list">
            <TocBranch nodes={tree()} active={active()} />
          </ul>
        </nav>
      </aside>

      <div class="mobile-toc">
        <Show when={panelOpen()}>
          <nav class="toc-panel" aria-label="目录面板">
            <p class="toc-panel__title">目录</p>
            <For each={headings()}>
              {(heading) => (
                <a
                  href={`#${heading.slug}`}
                  data-depth={heading.depth}
                  aria-current={active() === heading.slug ? 'true' : undefined}
                  onClick={() => {
                    setPanelOpen(false)
                    setRailOpen(false)
                  }}
                >
                  {heading.text}
                </a>
              )}
            </For>
          </nav>
        </Show>
        <Show when={railOpen() && !panelOpen()}>
          <div class="mobile-toc__rail" role="toolbar" aria-label="阅读工具">
            <button type="button" aria-label="回到顶部" title="回到顶部" onClick={scrollToTop}>
              <Icon name="arrowUp" size={18} />
            </button>
            <button
              type="button"
              aria-label="打开目录"
              title="目录"
              aria-expanded={panelOpen()}
              onClick={() => setPanelOpen((open) => !open)}
            >
              <Icon name="list" size={18} />
            </button>
            <button type="button" aria-label="滚到底部" title="滚到底部" onClick={scrollToBottom}>
              <Icon name="arrowDown" size={18} />
            </button>
          </div>
        </Show>
        <button
          type="button"
          class="mobile-toc__fab"
          aria-label={railOpen() ? '收起阅读工具' : '展开阅读工具'}
          aria-expanded={railOpen()}
          onClick={() => {
            const next = !railOpen()
            setRailOpen(next)
            if (!next) setPanelOpen(false)
          }}
        >
          <svg class="mobile-toc__ring" viewBox="0 0 44 44" aria-hidden="true">
            <circle
              cx="22"
              cy="22"
              r="19.5"
              pathLength="100"
              stroke-dasharray="100"
              stroke-dashoffset={100 - progress() * 100}
            />
          </svg>
          <Icon name={railOpen() ? 'close' : 'list'} size={18} />
        </button>
      </div>
    </Show>
  )
}
