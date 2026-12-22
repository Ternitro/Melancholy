import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import { Portal } from 'solid-js/web'
import { buildWritingHeatmap, type HeatmapCell, type HeatmapPostInput } from '~/lib/heatmap'

interface Props {
  posts: HeatmapPostInput[]
  /** 构建当天（Asia/Shanghai 的自然日），用于在服务端与浏览器端得到同一份热力图 */
  today: string
}

interface TipState {
  key: string
  label: string
  cell: HTMLElement
}

const DOW_LABELS = ['一', '', '三', '', '五', '', '']

/** 中文计数：一万以下原样，以上折算为「x.x万」 */
function formatChineseCount(count: number): string {
  if (count < 10000) return count.toLocaleString('zh-CN')
  const tenThousands = count / 10000
  const precision = tenThousands < 100 ? 1 : 0
  return `${tenThousands.toFixed(precision).replace(/\.0$/, '')}万`
}

export default function WritingHeatmap(props: Props) {
  // 只把文章的四项基础信息作为 props 传入，日历网格与标签都在两端各自推导
  const data = createMemo(() => buildWritingHeatmap(props.posts, new Date(`${props.today}T12:00:00+08:00`))!)
  const [year, setYear] = createSignal(data().selectedYear)
  const [tip, setTip] = createSignal<TipState | null>(null)
  let tipRef: HTMLDivElement | undefined
  let detailsRef: HTMLDetailsElement | undefined
  let hideTimer = 0

  const current = createMemo(() => data().years.find((item) => item.year === year()) ?? data().years[0]!)
  const tipPosts = createMemo(() => {
    const active = tip()
    return active ? (data().postsByDate[active.key] ?? []) : []
  })

  const cancelHide = () => window.clearTimeout(hideTimer)
  const scheduleHide = () => {
    cancelHide()
    hideTimer = window.setTimeout(() => {
      if (!tipRef?.contains(document.activeElement)) setTip(null)
    }, 280)
  }
  const hideTip = (restoreFocus = false) => {
    cancelHide()
    const active = tip()
    if (restoreFocus && active && tipRef?.contains(document.activeElement)) {
      active.cell.focus({ preventScroll: true })
    }
    setTip(null)
  }

  const placeTip = (state: TipState) => {
    const el = tipRef
    if (!el) return
    el.style.left = '16px'
    el.style.top = '16px'
    const anchor = state.cell.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    const left = Math.max(16, Math.min(anchor.left + anchor.width / 2 - box.width / 2, innerWidth - box.width - 16))
    const top = anchor.top - box.height - 12
    el.style.left = `${left}px`
    el.style.top = `${Math.max(16, Math.min(top >= 16 ? top : anchor.bottom + 12, innerHeight - box.height - 16))}px`
  }

  const showTip = (cell: HeatmapCell & { pad?: false }, el: HTMLElement) => {
    cancelHide()
    const state: TipState = { key: cell.key, label: cell.label, cell: el }
    setTip(state)
    queueMicrotask(() => {
      if (tipRef && tip()?.cell === el) placeTip(state)
    })
  }

  // tip 内容变化 / 尺寸变化后重新定位
  createEffect(() => {
    const active = tip()
    if (!active) return
    placeTip(active)
    queueMicrotask(() => {
      if (tip()) placeTip(active)
    })
  })

  onMount(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (!target) return
      if (target.closest('.writing-heatmap') && !target.closest('.writing-heatmap__tip')) return
      if (tipRef?.contains(target)) return
      hideTip()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && tip()) hideTip(true)
    }
    const onScroll = (event: Event) => {
      const target = event.target as Node | null
      if (target && tipRef?.contains(target)) return
      if (tipRef?.contains(document.activeElement)) return
      hideTip()
    }
    const onResize = () => {
      const active = tip()
      if (active) placeTip(active)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', onResize)
    onCleanup(() => {
      cancelHide()
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    })
  })

  const cellHandlers = (cell: HeatmapCell & { pad?: false }) => ({
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      showTip(cell, event.currentTarget as HTMLElement)
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      if (tipRef?.contains(event.relatedTarget as Node)) return
      scheduleHide()
    },
    onFocus: (event: FocusEvent) => {
      showTip(cell, event.currentTarget as HTMLElement)
    },
    onBlur: (event: FocusEvent) => {
      if (tipRef?.contains(event.relatedTarget as Node)) return
      scheduleHide()
    },
  })

  const renderCell = (cell: HeatmapCell) => {
    if (cell.pad) {
      return <span class="writing-heatmap__cell" aria-hidden="true" />
    }
    const posts = data().postsByDate[cell.key] ?? []
    const label =
      cell.count === 0 ? cell.label : `${cell.label}，${cell.count}篇：${posts.map((post) => post.title).join('、')}`

    if (cell.count === 0) {
      return (
        <span
          class="writing-heatmap__cell"
          data-level={cell.level}
          data-date={cell.key}
          aria-hidden="true"
          {...cellHandlers(cell)}
        />
      )
    }
    if (cell.count === 1) {
      return (
        <a
          class="writing-heatmap__cell"
          data-level={cell.level}
          data-date={cell.key}
          href={posts[0].href}
          aria-label={label}
          onClick={() => hideTip()}
          {...cellHandlers(cell)}
        />
      )
    }
    return (
      <button
        type="button"
        class="writing-heatmap__cell"
        data-level={cell.level}
        data-date={cell.key}
        aria-label={label}
        onClick={(event) => {
          const el = event.currentTarget
          showTip(cell, el)
          queueMicrotask(() => tipRef?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true }))
        }}
        {...cellHandlers(cell)}
      />
    )
  }

  return (
    <section class="writing-heatmap" aria-labelledby="writing-heatmap-title">
      <header class="home-section-header">
        <h2 id="writing-heatmap-title">写作热力</h2>
        <Show when={data().years.length > 1} fallback={<p class="writing-heatmap__single-year">{current().year}</p>}>
          <details class="writing-heatmap__years" ref={detailsRef}>
            <summary class="writing-heatmap__year-trigger" aria-label="年份">
              <span>{year()}</span>
              <span class="writing-heatmap__year-chevron" aria-hidden="true" />
            </summary>
            <div class="writing-heatmap__year-list" role="radiogroup" aria-label="年份">
              <For each={[...data().years].reverse()}>
                {(item) => (
                  <label class="writing-heatmap__year-option">
                    <input
                      type="radio"
                      name="writing-heatmap-year"
                      value={item.year}
                      checked={item.year === year()}
                      onChange={() => {
                        setYear(item.year)
                        hideTip()
                        detailsRef?.removeAttribute('open')
                      }}
                    />
                    {item.year}
                  </label>
                )}
              </For>
            </div>
          </details>
        </Show>
      </header>

      <p class="writing-heatmap__summary">
        <span class="writing-heatmap__count">{current().total}</span>
        <span>篇</span>
        <span aria-hidden="true">·</span>
        <span class="writing-heatmap__count">{formatChineseCount(current().words)}</span>
        <span>字</span>
        <span aria-hidden="true">·</span>
        <span class="writing-heatmap__count">{current().activeDays}</span>
        <span>天</span>
      </p>

      <div class="writing-heatmap__scroll">
        <div class="writing-heatmap__board">
          <div class="writing-heatmap__months" aria-hidden="true">
            <span class="writing-heatmap__gutter" />
            <div class="writing-heatmap__month-track">
              <For each={current().weekLabels}>{(label) => <span>{label}</span>}</For>
            </div>
          </div>
          <div class="writing-heatmap__body">
            <div class="writing-heatmap__dows" aria-hidden="true">
              <For each={DOW_LABELS}>{(label) => <span>{label}</span>}</For>
            </div>
            <div class="writing-heatmap__weeks">
              <For each={current().weeks}>
                {(week) => (
                  <div class="writing-heatmap__week">
                    <For each={week}>{(cell) => renderCell(cell)}</For>
                  </div>
                )}
              </For>
            </div>
          </div>
        </div>
      </div>

      <p class="writing-heatmap__legend" aria-hidden="true">
        <span>少</span>
        <For each={[0, 1, 2, 3, 4]}>{(level) => <span class="writing-heatmap__swatch" data-level={level} />}</For>
        <span>多</span>
      </p>

      <Portal>
        <div
          class="writing-heatmap__tip"
          role="region"
          aria-label="当天文章"
          hidden={!tip()}
          ref={tipRef}
          onPointerEnter={cancelHide}
          onPointerLeave={scheduleHide}
        >
          <Show when={tip()}>
            {(active) => (
              <>
                <p>{active().label}</p>
                <Show when={tipPosts().length > 0} fallback={<p>没有文章</p>}>
                  <For each={tipPosts()}>
                    {(post) => (
                      <a href={post.href} onClick={() => hideTip()}>
                        {post.title}
                      </a>
                    )}
                  </For>
                </Show>
              </>
            )}
          </Show>
        </div>
      </Portal>
    </section>
  )
}
