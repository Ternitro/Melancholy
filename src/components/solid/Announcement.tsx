import { Show, createSignal, onMount } from 'solid-js'
import { ANNOUNCEMENT } from '~/config'
import Icon from './Icon'

const STORAGE_KEY = `melancholy:announcement:${ANNOUNCEMENT.id}`

/**
 * 站点公告条：默认在页面顶部淡入；读者关闭后把 id 记在 localStorage，不再重复打扰。
 * 写在 BaseLayout 的 <main> 顶部，文章页（无顶栏）与普通页都能自然出现。
 */
export default function Announcement() {
  // 服务端直接渲染公告以占好位置，避免水合后插入把正文顶下去；
  // 已关闭公告的读者由 <head> 内联脚本在首屏前隐藏（见 BaseLayout）。
  const [visible, setVisible] = createSignal(true)
  const [shown, setShown] = createSignal(false)

  onMount(() => {
    if (!ANNOUNCEMENT.enabled) {
      setVisible(false)
      return
    }
    let dismissed = false
    if (ANNOUNCEMENT.dismissible) {
      try {
        dismissed = localStorage.getItem(STORAGE_KEY) === '1'
      } catch {
        /* 隐私模式下不持久化，按未关闭处理 */
      }
    }
    if (dismissed) {
      setVisible(false)
      return
    }
    requestAnimationFrame(() => setShown(true))
  })

  const dismiss = () => {
    setVisible(false)
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {
      /* ignore */
    }
  }

  return (
    <Show when={visible()}>
      <aside class="site-announcement" data-shown={shown() ? '' : undefined} role="region" aria-label="站点公告">
        <div class="site-announcement__inner">
          <span class="site-announcement__tag">{ANNOUNCEMENT.title}</span>
          <p class="site-announcement__text">{ANNOUNCEMENT.content}</p>
          {ANNOUNCEMENT.link && (
            <a class="site-announcement__link" href={ANNOUNCEMENT.link.href}>
              {ANNOUNCEMENT.link.label}
              <Icon name="arrowUpRight" size={13} />
            </a>
          )}
          {ANNOUNCEMENT.dismissible && (
            <button
              type="button"
              class="site-announcement__close"
              aria-label="关闭公告"
              title="关闭公告"
              onClick={dismiss}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
      </aside>
    </Show>
  )
}
