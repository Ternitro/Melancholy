import { onCleanup, onMount } from 'solid-js'
import { withBase } from '~/config'

const PIN_TOP = 12

/**
 * 文章页左上角的「← 返回文稿」。
 * 页面向下滚过它原本的位置后，它会变成固定悬浮的玻璃药丸，背景随滚动渐显。
 */
export default function PostBackLink() {
  let linkRef!: HTMLAnchorElement
  let spacerRef!: HTMLSpanElement
  let pinned = false
  let left = 0
  let restingNatural = 0
  let frame = 0
  let reduce = false
  let mq: MediaQueryList | null = null

  const update = (remeasure = false) => {
    const link = linkRef
    const spacer = spacerRef
    if (!link || !spacer) return

    const pinLine = PIN_TOP
    const naturalTop = pinned ? spacer.getBoundingClientRect().top : link.getBoundingClientRect().top

    // 记录未固定时在页顶的静止位置，用来计算玻璃背景的渐显进度
    if (!pinned && window.scrollY <= 1) restingNatural = naturalTop

    const shouldPin = naturalTop <= pinLine

    if (shouldPin && !pinned) {
      const rect = link.getBoundingClientRect()
      left = rect.left
      spacer.style.width = `${Math.ceil(rect.width)}px`
      spacer.style.height = `${Math.ceil(rect.height)}px`
      spacer.hidden = false
      link.classList.add('is-pinned')
      pinned = true
    } else if (!shouldPin && pinned) {
      link.classList.remove('is-pinned')
      spacer.hidden = true
      spacer.style.width = ''
      spacer.style.height = ''
      pinned = false
    } else if (pinned && remeasure) {
      link.classList.remove('is-pinned')
      const rect = link.getBoundingClientRect()
      left = rect.left
      spacer.style.width = `${Math.ceil(rect.width)}px`
      spacer.style.height = `${Math.ceil(rect.height)}px`
      link.classList.add('is-pinned')
    }

    const clearance = Math.max(0, restingNatural - pinLine)
    const morph = Math.min(56, Math.max(1, clearance || 56))
    const travel = restingNatural - naturalTop
    let glass = pinned ? 1 : travel / morph
    glass = Math.min(1, Math.max(0, glass))
    if (reduce) glass = glass >= 0.5 ? 1 : 0

    link.style.setProperty('--post-back-glass', String(glass))
    if (pinned) {
      link.style.setProperty('--post-back-top', `${pinLine}px`)
      link.style.setProperty('--post-back-left', `${Math.max(12, left)}px`)
    } else {
      link.style.removeProperty('--post-back-top')
      link.style.removeProperty('--post-back-left')
    }
  }

  const schedule = () => {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      update()
    })
  }

  const onResize = () => update(true)
  const onMotion = () => {
    reduce = Boolean(mq?.matches)
    update(true)
  }

  onMount(() => {
    mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reduce = mq.matches
    mq.addEventListener('change', onMotion)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', onResize)
    update(true)
    onCleanup(() => {
      mq?.removeEventListener('change', onMotion)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', onResize)
      if (frame) cancelAnimationFrame(frame)
      frame = 0
    })
  })

  return (
    <div class="post-back-link-host">
      <span class="post-back-link__spacer" ref={spacerRef} hidden />
      <a class="post-back-link" href={withBase('/blogs/')} ref={linkRef}>
        ← 返回文稿
      </a>
    </div>
  )
}
