import { createSignal, onCleanup } from 'solid-js'
import { EDITOR, withBase } from '~/config'

function legacyCopy(text: string) {
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const legacyDocument = document as unknown as { execCommand?: (command: string) => boolean }
    const ok = legacyDocument.execCommand?.('copy') ?? false
    area.remove()
    return ok
  } catch {
    return false
  }
}

/**
 * 文章页右上角的操作：复制 Markdown 原文、在写作台打开。
 * 原文来自构建时生成的 /blogs/<slug>.md。
 */
export default function PostActions(props: { src: string }) {
  const [state, setState] = createSignal<'idle' | 'done' | 'failed'>('idle')
  let timer: number | undefined

  const resetLater = () => {
    if (timer) window.clearTimeout(timer)
    timer = window.setTimeout(() => setState('idle'), 1800)
  }

  onCleanup(() => {
    if (timer) window.clearTimeout(timer)
  })

  const copy = async () => {
    try {
      const response = await fetch(props.src)
      if (!response.ok) throw new Error(String(response.status))
      const text = await response.text()
      let ok = false
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
          ok = true
        }
      } catch {
        ok = false
      }
      if (!ok) ok = legacyCopy(text)
      if (!ok) throw new Error('copy failed')
      setState('done')
    } catch {
      setState('failed')
    }
    resetLater()
  }

  return (
    <div class="post-actions">
      {EDITOR.enabled && (
        <a
          class="post-action"
          href={withBase(`/editor/?from=${encodeURIComponent(props.src)}`)}
          title="在写作台打开这篇原文"
        >
          写作台打开
        </a>
      )}
      <button
        type="button"
        class="post-action"
        data-copied={state() === 'done' ? 'true' : undefined}
        title="复制完整 Markdown 原文"
        onClick={copy}
      >
        {state() === 'done' ? '已复制' : state() === 'failed' ? '复制失败' : '复制 Markdown'}
      </button>
    </div>
  )
}
