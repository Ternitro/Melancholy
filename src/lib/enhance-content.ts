/**
 * 正文增强（浏览器端）：按需渲染 Mermaid / Infographic 图表，并给练习题核对答案。
 * 仅在页面（文章页与写作台预览）出现对应元素时才会动态加载图表库。
 */

type InfographicInstance = { destroy?: () => void }

let mermaidLib: typeof import('mermaid').default | null = null
let mermaidTheme: string | null = null
let renderSeq = 0
let globalsInstalled = false
const infographicInstances = new WeakMap<HTMLElement, InfographicInstance>()

function escapeText(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function isDark() {
  return document.documentElement.classList.contains('dark')
}

/* ==========================================================================
   Mermaid
   ========================================================================== */

async function getMermaid() {
  if (!mermaidLib) {
    const mod = await import('mermaid')
    mermaidLib = mod.default
  }
  const theme = isDark() ? 'dark' : 'default'
  if (mermaidTheme !== theme) {
    mermaidLib.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme,
      fontFamily: '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
      suppressErrorRendering: true,
    })
    mermaidTheme = theme
  }
  return mermaidLib
}

async function renderMermaid(figure: HTMLElement) {
  const source = figure.querySelector('.shoka-diagram__source')?.textContent?.trim() ?? ''
  const canvas = figure.querySelector<HTMLElement>('.shoka-diagram__canvas')
  if (!canvas || !source) return
  try {
    const mermaid = await getMermaid()
    const { svg } = await mermaid.render(`shoka-mermaid-${++renderSeq}`, source)
    canvas.innerHTML = svg
    figure.classList.add('is-rendered')
    figure.classList.remove('is-error')
  } catch (error) {
    canvas.innerHTML = `<p class="shoka-diagram__error">Mermaid 渲染失败：${escapeText(error instanceof Error ? error.message : String(error))}</p>`
    figure.classList.add('is-error')
    figure.classList.remove('is-rendered')
  }
}

/* ==========================================================================
   Infographic（AntV Infographic）
   ========================================================================== */

async function renderInfographic(figure: HTMLElement) {
  const source = figure.querySelector('.shoka-diagram__source')?.textContent?.trim() ?? ''
  const canvas = figure.querySelector<HTMLElement>('.shoka-diagram__canvas')
  if (!canvas || !source) return
  try {
    const { Infographic } = await import('@antv/infographic')
    const previous = infographicInstances.get(figure)
    try {
      previous?.destroy?.()
    } catch {
      /* 上一次实例已销毁 */
    }
    canvas.innerHTML = ''
    const instance = new Infographic({
      container: canvas,
      width: '100%',
      padding: 0,
      theme: isDark() ? 'dark' : 'default',
    })
    infographicInstances.set(figure, instance as unknown as InfographicInstance)
    instance.render(source)
    // 库内部按帧挂载 SVG，等它出现后再显示
    for (let attempt = 0; attempt < 40 && !canvas.querySelector('svg'); attempt++) {
      await new Promise<void>((resolve) => setTimeout(resolve, 30))
    }
    const svg = canvas.querySelector('svg')
    if (!svg) throw new Error('未生成 SVG，请检查 infographic 语法')
    // 让卡片本身的背景透出来，而不是图表库的纯色底板
    svg.style.removeProperty('background-color')
    svg.querySelector(':scope > [data-element-type="background"]')?.remove()
    figure.classList.add('is-rendered')
    figure.classList.remove('is-error')
  } catch (error) {
    canvas.innerHTML = `<p class="shoka-diagram__error">Infographic 渲染失败：${escapeText(error instanceof Error ? error.message : String(error))}</p>`
    figure.classList.add('is-error')
    figure.classList.remove('is-rendered')
  }
}

function renderDiagram(figure: HTMLElement) {
  const kind = figure.dataset.diagram
  if (kind === 'mermaid') return renderMermaid(figure)
  if (kind === 'infographic') return renderInfographic(figure)
  return Promise.resolve()
}

/* ==========================================================================
   练习题批改
   ========================================================================== */

function normalizeAnswer(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function gradeQuiz(quiz: HTMLElement) {
  const type = quiz.dataset.quiz
  const result = quiz.querySelector<HTMLElement>('.shoka-quiz__result')
  const details = quiz.querySelector<HTMLDetailsElement>('details.shoka-quiz__answer')
  if (details) details.open = true

  const setResult = (ok: boolean, text: string) => {
    if (!result) return
    result.textContent = text
    result.classList.toggle('is-correct', ok)
    result.classList.toggle('is-wrong', !ok)
  }

  if (type === 'fill') {
    const gaps = [...quiz.querySelectorAll<HTMLInputElement>('.shoka-quiz__gap')]
    if (gaps.length === 0) return
    let allOk = true
    for (const gap of gaps) {
      const answers = (gap.dataset.answer ?? '').split('|').map(normalizeAnswer).filter(Boolean)
      const ok = answers.includes(normalizeAnswer(gap.value))
      gap.classList.toggle('is-correct', ok)
      gap.classList.toggle('is-wrong', !ok)
      if (!ok) allOk = false
    }
    setResult(allOk, allOk ? '全部填写正确' : '还没填对，对照解析再试试')
    return
  }

  const labels = [...quiz.querySelectorAll<HTMLElement>('.shoka-quiz__option')]
  const checked = labels.filter((label) => label.querySelector<HTMLInputElement>('input')?.checked)
  if (checked.length === 0) {
    quiz.classList.remove('is-graded')
    setResult(false, '请先选择答案')
    return
  }
  quiz.classList.add('is-graded')
  labels.forEach((label) => label.classList.toggle('is-picked', checked.includes(label)))

  const isCorrectOption = (label: HTMLElement) => label.dataset.correct === 'true'
  let ok: boolean
  if (type === 'multi') {
    const correctLabels = labels.filter(isCorrectOption)
    ok = checked.length === correctLabels.length && checked.every(isCorrectOption)
  } else {
    ok = isCorrectOption(checked[0])
  }
  setResult(ok, ok ? '回答正确' : '回答错误，正确答案已标出')
}

/* ==========================================================================
   全局事件与主题切换（只安装一次）
   ========================================================================== */

function installGlobals() {
  if (globalsInstalled || typeof document === 'undefined') return
  globalsInstalled = true

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null
    const button = target?.closest<HTMLElement>('[data-quiz-check]')
    if (!button) return
    const quiz = button.closest<HTMLElement>('.shoka-quiz')
    if (quiz) gradeQuiz(quiz)
  })

  let lastDark = isDark()
  const observer = new MutationObserver(() => {
    const dark = isDark()
    if (dark === lastDark) return
    lastDark = dark
    document.querySelectorAll<HTMLElement>('.shoka-diagram[data-diagram][data-enhanced="1"]').forEach((figure) => {
      void renderDiagram(figure)
    })
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
}

/* ==========================================================================
   懒渲染：图表进入视口附近才加载 Mermaid / Infographic 及其资源
   ========================================================================== */

let diagramObserver: IntersectionObserver | null = null
const observingDiagrams = new WeakSet<HTMLElement>()

function startRender(figure: HTMLElement) {
  if (figure.dataset.enhanced === '1') return
  figure.dataset.enhanced = '1'
  void renderDiagram(figure)
}

function queueDiagram(figure: HTMLElement) {
  if (figure.dataset.enhanced === '1' || observingDiagrams.has(figure)) return
  if (typeof IntersectionObserver === 'undefined') {
    startRender(figure)
    return
  }
  if (!diagramObserver) {
    diagramObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const target = entry.target as HTMLElement
          diagramObserver?.unobserve(target)
          observingDiagrams.delete(target)
          startRender(target)
        }
      },
      { rootMargin: '240px 0px' },
    )
  }
  observingDiagrams.add(figure)
  diagramObserver.observe(figure)
}

/** 扫描并增强一个容器内的图表与练习题；重复调用只会处理新出现的元素 */
export function enhanceContent(root: HTMLElement | null | undefined) {
  if (!root || typeof document === 'undefined') return
  installGlobals()
  root.querySelectorAll<HTMLElement>('.shoka-diagram[data-diagram]').forEach(queueDiagram)
}
