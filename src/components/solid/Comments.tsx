import { onCleanup, onMount } from 'solid-js'
import { COMMENTS } from '~/config'

function isConfigured() {
  return COMMENTS.enabled && Boolean(COMMENTS.repo && COMMENTS.repoId && COMMENTS.categoryId)
}

/**
 * GitHub 评论（Giscus）：在挂载后注入 giscus.app 客户端脚本，
 * 并跟随站点亮暗主题切换 iframe 主题。
 */
export default function Comments() {
  let hostRef: HTMLDivElement | undefined

  onMount(() => {
    if (!isConfigured() || !hostRef) return
    const dark = () => document.documentElement.classList.contains('dark')
    const themeName = () => (dark() ? COMMENTS.themeDark : COMMENTS.themeLight)

    const script = document.createElement('script')
    script.src = 'https://giscus.app/client.js'
    script.async = true
    script.crossOrigin = 'anonymous'
    const attrs: Record<string, string> = {
      'data-repo': COMMENTS.repo,
      'data-repo-id': COMMENTS.repoId,
      'data-category': COMMENTS.category,
      'data-category-id': COMMENTS.categoryId,
      'data-mapping': COMMENTS.mapping,
      'data-strict': COMMENTS.strict,
      'data-reactions-enabled': COMMENTS.reactionsEnabled,
      'data-emit-metadata': '0',
      'data-input-position': COMMENTS.inputPosition,
      'data-theme': themeName(),
      'data-lang': COMMENTS.lang,
      'data-loading': 'lazy',
    }
    for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value)
    hostRef.appendChild(script)

    let lastDark = dark()
    const syncTheme = () => {
      const iframe = document.querySelector<HTMLIFrameElement>('iframe.giscus-frame')
      iframe?.contentWindow?.postMessage({ giscus: { setConfig: { theme: themeName() } } }, 'https://giscus.app')
    }
    const observer = new MutationObserver(() => {
      const next = dark()
      if (next === lastDark) return
      lastDark = next
      syncTheme()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    onCleanup(() => {
      observer.disconnect()
      script.remove()
    })
  })

  if (!isConfigured()) {
    return (
      <p class="post-comments__unconfigured">
        已开启 GitHub 评论，但尚未填写 Giscus 配置：请在 <code>src/config.ts</code> 的 <code>COMMENTS</code> 中补全
        repoId 与 categoryId。
      </p>
    )
  }

  return <div class="giscus" ref={hostRef} />
}
