import { For, Show, createEffect, createSignal, onCleanup, onMount } from 'solid-js'
import { ACCENT_PALETTES, MORE_LINKS, NAV_ITEMS, withBase, type AccentId, type IconName } from '~/config'
import Icon from './Icon'
import SearchModal from './SearchModal'

export interface NavProps {
  /** 当前页面路径（构建时由 Astro 传入，静态站点不需要客户端路由） */
  pathname: string
  brand: string
  github: string
  totalPosts: number
  categories: {
    name: string
    /** 完整分类路径（多级分类以 / 连接） */
    fullPath: string
    depth: number
    count: number
    posts: { slug: string; title: string; dateShort: string; pubDate: string }[]
  }[]
  interests: { id: string; title: string; description: string; icon?: string }[]
}

function currentKey(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/blogs' || path.startsWith('/blogs/')) return 'blogs'
  if (path === '/tags') return 'tags'
  if (path === '/archives') return 'archives'
  if (path === '/interests' || path.startsWith('/interests/')) return 'interests'
  if (path === '/about' || path === '/projects' || path === '/friends' || path === '/editor') return 'more'
  return ''
}

export default function SiteNav(props: NavProps) {
  const [indicator, setIndicator] = createSignal({ left: 0, width: 0, ready: false })
  const [openMenu, setOpenMenu] = createSignal<string | null>(null)
  const [panelLeft, setPanelLeft] = createSignal(0)
  const [previewCat, setPreviewCat] = createSignal(0)
  const [accentOpen, setAccentOpen] = createSignal(false)
  const [palette, setPalette] = createSignal<AccentId>('rose')
  const [dark, setDark] = createSignal(false)
  const [hidden, setHidden] = createSignal(false)
  const [searchOpen, setSearchOpen] = createSignal(false)
  // 多级分类默认收起，按父分类路径展开；子分类是否可见取决于所有祖先都已展开
  const [expandedCats, setExpandedCats] = createSignal<ReadonlySet<string>>(new Set())
  const categoryRows = props.categories.map((cat, index) => {
    const parts = cat.fullPath.split('/')
    const ancestors: string[] = []
    for (let depth = 1; depth < parts.length; depth++) ancestors.push(parts.slice(0, depth).join('/'))
    return {
      ...cat,
      index,
      ancestors,
      hasChildren: (props.categories[index + 1]?.depth ?? -1) > cat.depth,
    }
  })
  const visibleCategories = () => categoryRows.filter((cat) => cat.ancestors.every((path) => expandedCats().has(path)))
  const toggleCategory = (cat: (typeof categoryRows)[number]) => {
    const wasExpanded = expandedCats().has(cat.fullPath)
    setExpandedCats((prev) => {
      const next = new Set(prev)
      if (wasExpanded) next.delete(cat.fullPath)
      else next.add(cat.fullPath)
      return next
    })
    // 收起时如果预览停在将被隐藏的子分类上，退回到当前分类
    const previewing = categoryRows[previewCat()]
    if (wasExpanded && previewing?.fullPath.startsWith(`${cat.fullPath}/`)) setPreviewCat(cat.index)
  }

  let headerRef: HTMLElement | undefined
  let pagesRef: HTMLDivElement | undefined
  let accentRef: HTMLDivElement | undefined
  const linkEls: Record<string, HTMLAnchorElement | undefined> = {}
  const dropdownEls: Record<string, HTMLDivElement | undefined> = {}

  const activeKey = () => currentKey(props.pathname)
  const pinned = () => Boolean(openMenu()) || accentOpen() || searchOpen()

  const accentName = () => ACCENT_PALETTES.find((item) => item.id === palette())?.name ?? '原粉'

  /* ---------- 导航指示块：当前栏目下方滑动的墨色药丸 ---------- */
  const placeIndicator = () => {
    const pages = pagesRef
    const key = activeKey()
    const el = key ? linkEls[key] : undefined
    if (!pages || !el) {
      setIndicator((value) => ({ ...value, ready: false }))
      return
    }
    setIndicator({ left: el.offsetLeft, width: el.offsetWidth, ready: true })
  }
  // 初次定位：字体就绪前先隐藏药丸，避免用回退字体的宽度量出偏移后再跳动
  const placeIndicatorInstant = () => {
    const pages = pagesRef
    if (!pages) return
    pages.dataset.indicatorReady = 'false'
    const key = activeKey()
    const el = key ? linkEls[key] : undefined
    if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth, ready: false })
  }

  /* ---------- 下拉面板位置：相对 .nav-bar__pages 计算，夹在导航宽度内 ---------- */
  const positionPanel = (kind: string) => {
    const pages = pagesRef
    const wrap = dropdownEls[kind]
    if (!pages || !wrap) return
    const trigger = wrap.querySelector<HTMLElement>('.nav-dropdown__trigger')
    const panel = wrap.querySelector<HTMLElement>('.nav-dropdown__panel')
    if (!trigger || !panel) return
    const pagesWidth = pages.clientWidth
    const panelWidth = panel.offsetWidth
    const triggerLeft = trigger.getBoundingClientRect().left - pages.getBoundingClientRect().left
    let left =
      kind === 'blogs'
        ? triggerLeft + trigger.offsetWidth / 2 - panelWidth / 2
        : triggerLeft + trigger.offsetWidth - panelWidth
    left = Math.max(4, Math.min(left, pagesWidth - panelWidth - 4))
    setPanelLeft(Math.round(left))
  }

  createEffect(() => {
    const kind = openMenu()
    if (!kind) return
    positionPanel(kind)
    // 面板内容尺寸在显示后才可测量，下一帧再校准一次
    requestAnimationFrame(() => {
      if (openMenu() === kind) positionPanel(kind)
    })
  })

  /* ---------- 主题与配色 ---------- */
  const applyDark = (next: boolean, save: boolean) => {
    document.documentElement.classList.toggle('dark', next)
    setDark(next)
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    meta?.setAttribute('content', next ? '#050505' : '#ffffff')
    if (save) {
      try {
        localStorage.setItem('theme', next ? 'dark' : 'light')
      } catch {
        /* 隐私模式下只放弃持久化 */
      }
    }
  }

  const toggleTheme = (event: MouseEvent) => {
    const next = !dark()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (typeof document.startViewTransition !== 'function' || reduce) {
      applyDark(next, true)
      return
    }
    const x = event.clientX
    const y = event.clientY
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const transition = document.startViewTransition(() => applyDark(next, true))
    transition.ready
      .then(() => {
        const clip = [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]
        document.documentElement.animate(
          { clipPath: next ? clip : clip.reverse() },
          {
            duration: 420,
            easing: 'ease-out',
            pseudoElement: next ? '::view-transition-new(root)' : '::view-transition-old(root)',
          },
        )
      })
      .catch(() => {
        /* 过渡被取消时主题已切换 */
      })
  }

  const chooseAccent = (id: AccentId) => {
    if (id === 'rose') delete document.documentElement.dataset.accentPalette
    else document.documentElement.dataset.accentPalette = id
    try {
      localStorage.setItem('accent', id)
    } catch {
      /* ignore */
    }
    setPalette(id)
    setAccentOpen(false)
  }

  onMount(() => {
    // 初始状态来自 <head> 里的防闪烁脚本
    setDark(document.documentElement.classList.contains('dark'))
    const savedPalette = document.documentElement.dataset.accentPalette as AccentId | undefined
    if (savedPalette && ACCENT_PALETTES.some((item) => item.id === savedPalette)) setPalette(savedPalette)

    placeIndicatorInstant()
    const revealIndicator = () => {
      if (pagesRef) pagesRef.dataset.indicatorReady = 'false'
      placeIndicator()
      requestAnimationFrame(() => {
        requestAnimationFrame(() => pagesRef?.removeAttribute('data-indicator-ready'))
      })
    }
    if (document.fonts?.ready) document.fonts.ready.then(revealIndicator)
    else requestAnimationFrame(revealIndicator)

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onSchemeChange = (event: MediaQueryListEvent) => {
      let stored: string | null = null
      try {
        stored = localStorage.getItem('theme')
      } catch {
        /* ignore */
      }
      if (!stored) applyDark(event.matches, false)
    }
    mq.addEventListener('change', onSchemeChange)

    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (y < 80 || y < lastY - 2) setHidden(false)
      else if (y > lastY + 2 && y > 200 && !pinned()) setHidden(true)
      lastY = y
    }

    const onResize = () => {
      placeIndicator()
      const kind = openMenu()
      if (kind) positionPanel(kind)
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (accentRef && !accentRef.contains(target)) setAccentOpen(false)
      if (openMenu()) {
        const wrap = dropdownEls[openMenu()!]
        if (!wrap || !wrap.contains(target)) setOpenMenu(null)
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((open) => !open)
        return
      }
      if (event.key === 'Escape') {
        if (searchOpen()) {
          setSearchOpen(false)
          return
        }
        if (accentOpen()) setAccentOpen(false)
        const kind = openMenu()
        if (kind) {
          setOpenMenu(null)
          linkEls[kind]?.focus()
        }
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    onCleanup(() => {
      mq.removeEventListener('change', onSchemeChange)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    })
  })

  createEffect(() => {
    if (pinned()) setHidden(false)
  })

  return (
    <header class="nav-bar" data-site-header data-scroll-hidden={hidden() ? '' : undefined} ref={headerRef}>
      <nav aria-label="主导航" class="nav-bar__inner">
        <div class="nav-bar__group nav-bar__group--left">
          <a
            class="nav-bar__brand"
            href={withBase('/')}
            aria-current={activeKey() === '' && props.pathname === '/' ? 'page' : undefined}
          >
            {props.brand}
          </a>
          <div class="nav-bar__pages" ref={pagesRef} data-indicator-ready={indicator().ready ? undefined : 'false'}>
            <span
              class="nav-bar__indicator"
              aria-hidden="true"
              data-ready={indicator().ready ? '' : undefined}
              style={{ transform: `translateX(${indicator().left}px)`, width: `${indicator().width}px` }}
            />
            <For each={NAV_ITEMS}>
              {(item) => {
                const isCurrent = () => activeKey() === item.key
                if (!item.dropdown) {
                  return (
                    <a
                      data-nav-link
                      href={item.href}
                      aria-current={isCurrent() ? 'page' : undefined}
                      data-nav-current={isCurrent() ? '' : undefined}
                      ref={(el) => (linkEls[item.key] = el)}
                    >
                      <span>{item.label}</span>
                    </a>
                  )
                }
                const kind = item.dropdown
                let wrapRef: HTMLDivElement | undefined
                let touchOpening = false
                let closeTimer: ReturnType<typeof setTimeout> | undefined
                const clearCloseTimer = () => {
                  if (closeTimer !== undefined) {
                    clearTimeout(closeTimer)
                    closeTimer = undefined
                  }
                }
                const open = () => {
                  clearCloseTimer()
                  setOpenMenu(kind)
                  if (kind === 'blogs') setPreviewCat(0)
                }
                const close = () => {
                  clearCloseTimer()
                  if (openMenu() === kind) setOpenMenu(null)
                }
                // 指针从触发项斜向移入面板时可能短暂掠过空隙，延迟关闭留出缓冲
                const scheduleClose = () => {
                  clearCloseTimer()
                  closeTimer = setTimeout(() => {
                    closeTimer = undefined
                    if (!wrapRef?.contains(document.activeElement)) close()
                  }, 180)
                }
                onCleanup(clearCloseTimer)
                return (
                  <div
                    class={`nav-dropdown nav-dropdown--${kind}`}
                    ref={(el) => {
                      wrapRef = el
                      dropdownEls[kind] = el
                    }}
                    data-open={openMenu() === kind ? '' : undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse') open()
                    }}
                    onPointerLeave={(event) => {
                      if (event.pointerType === 'mouse') scheduleClose()
                    }}
                    onFocusIn={() => open()}
                    onFocusOut={(event) => {
                      if (!(event.relatedTarget instanceof Node) || !wrapRef?.contains(event.relatedTarget)) close()
                    }}
                  >
                    <div class="nav-dropdown__trigger">
                      <a
                        data-nav-link
                        href={item.href}
                        aria-current={isCurrent() ? 'page' : undefined}
                        data-nav-current={isCurrent() ? '' : undefined}
                        aria-haspopup="true"
                        aria-expanded={openMenu() === kind}
                        ref={(el) => (linkEls[item.key] = el)}
                        onPointerDown={(event) => {
                          touchOpening = event.pointerType === 'touch' && openMenu() !== kind
                        }}
                        onClick={(event) => {
                          if (touchOpening) {
                            event.preventDefault()
                            touchOpening = false
                            open()
                          }
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'ArrowDown' || event.key === ' ') {
                            event.preventDefault()
                            open()
                            queueMicrotask(() => {
                              wrapRef?.querySelector<HTMLElement>('.nav-dropdown__panel a')?.focus()
                            })
                          }
                        }}
                      >
                        <span>{item.label}</span>
                      </a>
                    </div>
                    <div
                      class="nav-dropdown__panel"
                      style={{ '--panel-left': `${panelLeft()}px`, '--panel-translate': '0px' }}
                    >
                      <Show when={kind === 'blogs'}>
                        <div class="nav-dropdown__categories">
                          <div class="nav-dropdown__category-list">
                            <For each={visibleCategories()}>
                              {(cat) => {
                                const isExpanded = () => expandedCats().has(cat.fullPath)
                                const rowBody = (
                                  <>
                                    <span class="nav-dropdown__category-chevron" aria-hidden="true">
                                      <Show when={cat.hasChildren}>
                                        <svg viewBox="0 0 12 12" width="11" height="11">
                                          <path
                                            d="M4 2.5 7.5 6 4 9.5"
                                            fill="none"
                                            stroke="currentColor"
                                            stroke-width="1.5"
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                          />
                                        </svg>
                                      </Show>
                                    </span>
                                    <span class="nav-dropdown__category-name">{cat.name}</span>
                                    <span class="nav-dropdown__category-count">{cat.count}</span>
                                  </>
                                )
                                return (
                                  <div
                                    class="nav-dropdown__category"
                                    data-depth={cat.depth}
                                    data-expanded={cat.hasChildren && isExpanded() ? '' : undefined}
                                    style={{ '--cat-depth': String(cat.depth) }}
                                    data-preview-active={previewCat() === cat.index ? '' : undefined}
                                    onPointerEnter={(event) => {
                                      if (event.pointerType === 'mouse') setPreviewCat(cat.index)
                                    }}
                                    onFocusIn={() => setPreviewCat(cat.index)}
                                  >
                                    <Show
                                      when={cat.hasChildren}
                                      fallback={
                                        <a
                                          class="nav-dropdown__category-link"
                                          href={withBase(`/blogs/?category=${encodeURIComponent(cat.fullPath)}`)}
                                        >
                                          {rowBody}
                                        </a>
                                      }
                                    >
                                      <button
                                        type="button"
                                        class="nav-dropdown__category-link"
                                        aria-expanded={isExpanded()}
                                        onClick={() => toggleCategory(cat)}
                                      >
                                        {rowBody}
                                      </button>
                                    </Show>
                                  </div>
                                )
                              }}
                            </For>
                          </div>
                          <div class="nav-dropdown__preview-pane">
                            <For each={props.categories}>
                              {(cat, index) => (
                                <section
                                  class="nav-dropdown__preview"
                                  data-preview-active={previewCat() === index() ? '' : undefined}
                                  aria-label={`${cat.fullPath}最近文稿`}
                                >
                                  <h2>
                                    <a href={withBase(`/blogs/?category=${encodeURIComponent(cat.fullPath)}`)}>
                                      {cat.fullPath}
                                    </a>{' '}
                                    · 最近
                                  </h2>
                                  <ul>
                                    <For each={cat.posts}>
                                      {(post) => (
                                        <li>
                                          <time datetime={post.pubDate}>{post.dateShort}</time>
                                          <a href={withBase(`/blogs/${post.slug}/`)}>{post.title}</a>
                                        </li>
                                      )}
                                    </For>
                                  </ul>
                                </section>
                              )}
                            </For>
                          </div>
                        </div>
                        <a class="nav-dropdown__all" href={withBase('/blogs/')}>
                          查看全部文稿 <span>{props.totalPosts} 篇</span>
                        </a>
                      </Show>
                      <Show when={kind === 'interests'}>
                        <ul class="nav-dropdown__interests">
                          <For each={props.interests}>
                            {(interest) => (
                              <li>
                                <a href={withBase(`/interests/${interest.id}/`)}>
                                  <Show when={interest.icon}>
                                    <Icon name={interest.icon as IconName} size={17} class="nav-dropdown__icon" />
                                  </Show>
                                  <span>
                                    <strong>{interest.title}</strong>
                                    <small>{interest.description}</small>
                                  </span>
                                </a>
                              </li>
                            )}
                          </For>
                        </ul>
                      </Show>
                      <Show when={kind === 'more'}>
                        <ul class="nav-dropdown__interests">
                          <For each={MORE_LINKS}>
                            {(link) => (
                              <li>
                                <a href={link.href}>
                                  <Icon name={link.icon} size={17} class="nav-dropdown__icon" />
                                  <span>
                                    <strong>{link.title}</strong>
                                    <small>{link.description}</small>
                                  </span>
                                </a>
                              </li>
                            )}
                          </For>
                        </ul>
                      </Show>
                    </div>
                  </div>
                )
              }}
            </For>
          </div>
        </div>

        <div class="nav-bar__group nav-bar__group--right">
          <div class="nav-bar__social">
            <a href={props.github} target="_blank" rel="noopener noreferrer me" title="GitHub" aria-label="GitHub">
              <Icon name="github" size={18} />
            </a>
          </div>
          <div class="nav-bar__tools">
            <button type="button" title="搜索 (Ctrl/⌘ + K)" aria-label="搜索文稿" onClick={() => setSearchOpen(true)}>
              <Icon name="search" />
            </button>
            <div class="accent-wrap" ref={accentRef}>
              <button
                type="button"
                aria-label={`选择配色，当前${accentName()}`}
                title={`配色：${accentName()}`}
                aria-haspopup="menu"
                aria-expanded={accentOpen()}
                onClick={() => setAccentOpen((open) => !open)}
              >
                <Icon name="palette" />
                <span class="accent-switch__current" aria-hidden="true" />
              </button>
              <Show when={accentOpen()}>
                <div class="accent-menu" role="menu" aria-label="点缀配色">
                  <For each={ACCENT_PALETTES}>
                    {(item) => (
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={palette() === item.id}
                        onClick={() => chooseAccent(item.id)}
                      >
                        <span class="accent-menu__swatch" style={{ background: item.color }} aria-hidden="true" />
                        <span>{item.name}</span>
                        <span class="accent-menu__check" aria-hidden="true">
                          ✓
                        </span>
                      </button>
                    )}
                  </For>
                </div>
              </Show>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={dark()}
              aria-label="切换亮暗主题"
              title={dark() ? '切换到亮色' : '切换到暗色'}
              onClick={toggleTheme}
            >
              <Icon name={dark() ? 'moon' : 'sun'} />
            </button>
          </div>
        </div>
      </nav>
      <SearchModal open={searchOpen()} onClose={() => setSearchOpen(false)} />
    </header>
  )
}
