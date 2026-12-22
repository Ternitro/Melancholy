import { onMount } from 'solid-js'
import { enhanceContent } from '~/lib/enhance-content'

/** 文章页正文增强：客户端按需渲染 Mermaid / Infographic，并接管练习题批改 */
export default function ContentEnhance() {
  onMount(() => {
    const root = document.querySelector<HTMLElement>('.post-content')
    // 等一帧，确保正文与标题锚点都已完成布局
    requestAnimationFrame(() => enhanceContent(root))
  })
  return null
}
