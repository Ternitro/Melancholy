/**
 * Shoka 风格 Markdown 扩展（纯字符串预处理，浏览器与构建时共用）。
 *
 * 为什么在 Markdown 解析前做字符串预处理：
 * - +++ 折叠、;;; 标签卡、{% media %} 等写法会与 GFM 的分隔线 / 列表 / 表格冲突；
 * - 生成统一的 HTML 片段后，构建端（remark 重新解析）与写作台（marked）能共用同一份结果。
 *
 * 注意：所有作者输入都会在这里转义；输出只包含本模块生成的安全标签与属性。
 */

export interface MarkdownFeatureOptions {
  gfm?: boolean
  codeHighlight?: boolean
  math?: boolean
  mermaid?: boolean
  infographic?: boolean
  linkCard?: boolean
  note?: boolean
  folding?: boolean
  tabs?: boolean
  textEffects?: boolean
  hidden?: boolean
  ruby?: boolean
  quiz?: boolean
  media?: boolean
  showcase?: boolean
}

export type ResolvedMarkdownFeatures = Required<MarkdownFeatureOptions>

const DEFAULT_FEATURES: ResolvedMarkdownFeatures = {
  gfm: true,
  codeHighlight: true,
  math: true,
  mermaid: true,
  infographic: true,
  linkCard: true,
  note: true,
  folding: true,
  tabs: true,
  textEffects: true,
  hidden: true,
  ruby: true,
  quiz: true,
  media: true,
  showcase: true,
}

export function resolveMarkdownFeatures(options?: MarkdownFeatureOptions): ResolvedMarkdownFeatures {
  return { ...DEFAULT_FEATURES, ...options }
}

/* ==========================================================================
   基础工具
   ========================================================================== */

export function escapeHtml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function escapeAttr(text: string) {
  return escapeHtml(text).replace(/'/g, '&#39;')
}

function unquote(raw: string) {
  const text = raw.trim()
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\')
  }
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) {
    return text.slice(1, -1).replace(/''/g, "'")
  }
  return text
}

/** 只允许 http(s) 与站内绝对路径，挡住 javascript: / data: 等危险协议 */
export function safeUrl(raw: string) {
  const value = raw.trim()
  if (/^https?:\/\//i.test(value)) return value
  if (/^\/(?!\/)/.test(value)) return value
  return ''
}

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url.replace(/^https?:\/\//i, '').split('/')[0]
  }
}

function parseClasses(attr: string | undefined): string[] {
  if (!attr) return []
  const classes: string[] = []
  for (const token of attr.split(/\s+/)) {
    if (!token.startsWith('.')) continue
    const name = token.slice(1)
    if (/^[A-Za-z][\w-]*$/.test(name) && !classes.includes(name)) classes.push(name)
  }
  return classes
}

/* ==========================================================================
   行内语法
   ========================================================================== */

/** 行内需原样保留的区域：反斜杠转义、行内代码、行内 / 独立公式 */
const INLINE_PROTECTED_RE = /\\[\s\S]|`[^`\n]*`|\$\$[^$\n]+\$\$|\$[^$\n]+\$/g
const CODE_SPAN_RE = /(`+)([^`\n]*?)\1/g

function transformSegment(segment: string, f: ResolvedMarkdownFeatures): string {
  let text = segment

  // 注音：{汉字^かんじ}、{文字^=全词注音}、{文字^*}(着重点)
  if (f.ruby) {
    text = text.replace(/\{([^{}^.\n][^{}^\n]*?)\^([^{}\n]+?)\}/g, (_, base: string, annotation: string) => {
      if (annotation === '*') return `<span class="shoka-emphasis">${escapeHtml(base)}</span>`
      const reading = annotation.startsWith('=') ? annotation.slice(1) : annotation
      return `<ruby>${escapeHtml(base)}<rp>(</rp><rt>${escapeHtml(reading)}</rt><rp>)</rp></ruby>`
    })
  }

  // 隐藏文字：!!内容!! 与 !!内容!!{.blur}
  if (f.hidden) {
    text = text.replace(/(?<!!)!!([^\s!][^!\n]*?)!!(?:\{([^{}\n]+)\})?/g, (_, content: string, attr?: string) => {
      const classes = parseClasses(attr)
      if (classes.includes('blur')) {
        return `<span class="shoka-spoiler shoka-spoiler--blur" tabindex="0">${escapeHtml(content)}</span>`
      }
      return `<span class="shoka-spoiler" role="button" tabindex="0">${escapeHtml(content)}</span>`
    })
  }

  if (f.textEffects) {
    // 下划线：++文字++{.wavy .primary}
    text = text.replace(
      /(?<![\\+])\+\+([^\s+](?:[^+\n]*[^\s+])?)\+\+(?:\{([^{}\n]+)\})?/g,
      (_, content: string, attr?: string) => {
        const classes = parseClasses(attr).filter((name) => name !== 'kbd')
        const cls = ['shoka-ins', ...classes].join(' ')
        return `<ins class="${cls}">${escapeHtml(content)}</ins>`
      },
    )
    // 高亮：==文字==
    text = text.replace(/(?<![=\\])(?<![\\])==([^\s=](?:[^=\n]*[^\s=])?)==(?!=)/g, (_, content: string) => {
      return `<mark class="shoka-mark">${escapeHtml(content)}</mark>`
    })
    // 行内属性：[文字]{.class #id} / [Ctrl]{.kbd}
    text = text.replace(/(?<!!)\[([^\]\n]+)\]\{([^{}\n]+)\}/g, (match, content: string, attr: string) => {
      const classes = parseClasses(attr)
      if (classes.length === 0) return match
      if (classes.includes('kbd')) return `<kbd class="${classes.join(' ')}">${escapeHtml(content)}</kbd>`
      return `<span class="${classes.join(' ')}">${escapeHtml(content)}</span>`
    })
    // 下标 / 上标（单波浪线 / 单脱字符，不能碰到 ~~删除线~~）
    text = text.replace(/(?<![~\\])~([^\s~\n]+)~(?!~)/g, (_, content: string) => `<sub>${escapeHtml(content)}</sub>`)
    text = text.replace(/(?<![\\^])\^([^\s^\n]+)\^(?!\^)/g, (_, content: string) => `<sup>${escapeHtml(content)}</sup>`)
  }

  return text
}

/** 处理一行普通 Markdown 文本里的 Shoka 行内语法；代码与公式片段原样保留 */
export function transformInline(text: string, features: ResolvedMarkdownFeatures): string {
  if (!text) return text
  if (!features.textEffects && !features.hidden && !features.ruby) return text
  let out = ''
  let last = 0
  INLINE_PROTECTED_RE.lastIndex = 0
  for (let match = INLINE_PROTECTED_RE.exec(text); match !== null; match = INLINE_PROTECTED_RE.exec(text)) {
    if (match.index > last) out += transformSegment(text.slice(last, match.index), features)
    out += match[0]
    last = match.index + match[0].length
  }
  if (last < text.length) out += transformSegment(text.slice(last), features)
  return out
}

/** 给不能走 Markdown 二次解析的片段（标题、题干、解析）用：支持行内代码与全部行内语法 */
function renderRich(text: string, f: ResolvedMarkdownFeatures): string {
  let out = ''
  let last = 0
  CODE_SPAN_RE.lastIndex = 0
  for (let match = CODE_SPAN_RE.exec(text); match !== null; match = CODE_SPAN_RE.exec(text)) {
    if (match.index > last) out += transformInline(text.slice(last, match.index), f)
    out += `<code>${escapeHtml(match[2])}</code>`
    last = match.index + match[0].length
  }
  if (last < text.length) out += transformInline(text.slice(last), f)
  return out
}

/* ==========================================================================
   块级渲染器
   ========================================================================== */

interface RenderContext {
  counters: { tab: number; quiz: number }
}

function renderDiagram(kind: 'mermaid' | 'infographic', source: string) {
  const label = kind === 'mermaid' ? 'Mermaid' : 'Infographic'
  return [
    `<figure class="shoka-diagram shoka-diagram--${kind}" data-diagram="${kind}">`,
    `<div class="shoka-diagram__canvas" aria-label="${label} 图表"></div>`,
    `<pre class="shoka-diagram__source"><code>${escapeHtml(source)}</code></pre>`,
    '</figure>',
  ].join('\n')
}

function renderNote(type: string, noIcon: boolean, inner: string) {
  return [
    `<div class="shoka-note shoka-note--${type}${noIcon ? ' shoka-note--no-icon' : ''}" role="note">`,
    '<div class="shoka-note__body">',
    '',
    inner,
    '',
    '</div>',
    '</div>',
  ].join('\n')
}

function renderCollapse(style: string, title: string, inner: string, f: ResolvedMarkdownFeatures) {
  return [
    `<details class="shoka-collapse shoka-collapse--${style}">`,
    `<summary class="shoka-collapse__summary">${renderRich(title, f)}</summary>`,
    '<div class="shoka-collapse__body">',
    '',
    inner,
    '',
    '</div>',
    '</details>',
  ].join('\n')
}

function renderTabs(
  groupId: string,
  panels: { name: string; inner: string }[],
  f: ResolvedMarkdownFeatures,
  ctx: RenderContext,
) {
  const uid = `shoka-tabs-${ctx.counters.tab++}`
  const lines: string[] = ['', `<div class="shoka-tabs" data-tab-group="${escapeAttr(groupId)}">`]
  panels.forEach((_, index) => {
    lines.push(
      `<input class="shoka-tabs__radio" type="radio" name="${uid}" id="${uid}-${index}"${index === 0 ? ' checked' : ''}>`,
    )
  })
  panels.forEach((panel, index) => {
    lines.push(`<label class="shoka-tabs__label" for="${uid}-${index}">${renderRich(panel.name, f)}</label>`)
  })
  lines.push('<div class="shoka-tabs__panels">')
  panels.forEach((panel) => {
    lines.push('<div class="shoka-tabs__panel" role="tabpanel">', '', panel.inner, '', '</div>')
  })
  lines.push('</div>', '</div>', '')
  return lines.join('\n')
}

/** 轻量解析 YAML 风格的列表（只支持 `- key: value` 与紧随其后的缩进 key: value） */
function parseKeyValueList(inner: string): Record<string, string>[] {
  const items: Record<string, string>[] = []
  let current: Record<string, string> | null = null
  for (const rawLine of inner.split('\n')) {
    const line = rawLine.replace(/\t/g, '  ')
    if (!line.trim()) continue
    const dash = /^\s*-\s+(.*)$/.exec(line)
    if (dash) {
      current = {}
      items.push(current)
      const content = dash[1].trim()
      const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(content)
      if (kv) current[kv[1]] = unquote(kv[2])
      else current.url = unquote(content)
      continue
    }
    const kv = /^\s+([A-Za-z_][\w-]*):\s*(.*)$/.exec(line)
    if (kv && current) current[kv[1]] = unquote(kv[2])
  }
  return items
}

interface MediaItem {
  name: string
  url: string
  poster: string
}

function toMediaItems(rows: Record<string, string>[]): MediaItem[] {
  return rows
    .map((row) => ({
      name: row.name || row.title || '',
      url: safeUrl(row.url || row.src || ''),
      poster: safeUrl(row.poster || row.cover || ''),
    }))
    .filter((item) => item.url !== '')
}

function renderMedia(kind: 'audio' | 'video', items: MediaItem[]) {
  if (items.length === 0) return ''
  const body = items
    .map((item) => {
      const name = item.name ? `<span class="shoka-media__name">${escapeHtml(item.name)}</span>` : ''
      if (kind === 'audio') {
        return [
          '<div class="shoka-media__item">',
          name,
          `<audio controls preload="metadata" src="${escapeAttr(item.url)}"></audio>`,
          '</div>',
        ].join('')
      }
      const poster = item.poster ? ` poster="${escapeAttr(item.poster)}"` : ''
      return [
        '<div class="shoka-media__item">',
        `<video controls preload="metadata" playsinline src="${escapeAttr(item.url)}"${poster}></video>`,
        name,
        '</div>',
      ].join('')
    })
    .join('')
  return `<figure class="shoka-media shoka-media--${kind}">${body}</figure>`
}

const SHOWCASE_PLACEHOLDER =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="3" y="4" width="18" height="16" rx="2"></rect>' +
  '<circle cx="8.5" cy="9.5" r="1.5"></circle>' +
  '<path d="M21 15l-4.5-4.5L7 20"></path>' +
  '</svg>'

const SHOWCASE_RATIO_CLASS: Record<string, string> = {
  square: '',
  poster: ' shoka-showcase--poster',
  wide: ' shoka-showcase--wide',
}

/**
 * 通用封面卡片墙：音乐 / 游戏 / 电影 / 书籍共用。
 * 字段：name（必填）、meta、note、cover、badge、url，
 * 并兼容 artist / director / author / desc、poster / image、rating、link 等别名。
 */
function renderShowcase(rows: Record<string, string>[], ratio: string) {
  const cards = rows
    .map((row) => {
      const name = row.name || row.title || ''
      if (!name) return ''
      const cover = safeUrl(row.cover || row.poster || row.image || '')
      const meta = row.meta || row.artist || row.director || row.author || row.desc || ''
      const note = row.note || ''
      const badge = row.badge || row.rating || ''
      const url = safeUrl(row.url || row.link || '')
      const media = [
        '<span class="shoka-showcase__media">',
        cover
          ? `<img class="shoka-showcase__cover" src="${escapeAttr(cover)}" alt="" loading="lazy" decoding="async">`
          : `<span class="shoka-showcase__cover shoka-showcase__cover--empty">${SHOWCASE_PLACEHOLDER}</span>`,
        badge ? `<span class="shoka-showcase__badge">${escapeHtml(badge)}</span>` : '',
        '</span>',
      ].join('')
      const body = [
        '<span class="shoka-showcase__body">',
        `<strong class="shoka-showcase__name">${escapeHtml(name)}</strong>`,
        meta ? `<small class="shoka-showcase__meta">${escapeHtml(meta)}</small>` : '',
        note ? `<em class="shoka-showcase__note">${escapeHtml(note)}</em>` : '',
        '</span>',
      ].join('')
      const title = ` title="${escapeAttr(name)}"`
      return url
        ? `<a class="shoka-showcase__card" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer"${title}>${media}${body}</a>`
        : `<div class="shoka-showcase__card"${title}>${media}${body}</div>`
    })
    .join('')
  if (!cards) return ''
  return `<div class="shoka-showcase${SHOWCASE_RATIO_CLASS[ratio] ?? ''}">${cards}</div>`
}

function renderFriendLinks(rows: Record<string, string>[]) {
  const cards = rows
    .map((row) => {
      const url = safeUrl(row.url || '')
      if (!url) return ''
      const site = row.site || row.name || hostOf(url)
      const desc = row.desc || row.description || ''
      const owner = row.owner || ''
      const image = safeUrl(row.image || row.avatar || '')
      const avatar = image
        ? `<img class="shoka-link-card__avatar" src="${escapeAttr(image)}" alt="" loading="lazy" decoding="async">`
        : ''
      return [
        `<a class="shoka-link-card" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">`,
        avatar,
        '<span class="shoka-link-card__body">',
        `<strong>${escapeHtml(site)}</strong>`,
        desc ? `<small>${escapeHtml(desc)}</small>` : '',
        owner ? `<em>${escapeHtml(owner)}</em>` : '',
        '</span>',
        '</a>',
      ].join('')
    })
    .join('')
  if (!cards) return ''
  return `<div class="shoka-links">${cards}</div>`
}

/* ==========================================================================
   练习题
   ========================================================================== */

const QUIZ_LABELS = { single: '单选题', multi: '多选题', judge: '判断题', fill: '填空题' } as const

function renderFillQuestion(text: string, f: ResolvedMarkdownFeatures) {
  const gapRe = /\[([^\]\n]+)\]\{([^{}\n]*\bgap\b[^{}\n]*)\}/g
  let out = ''
  let last = 0
  for (let match = gapRe.exec(text); match !== null; match = gapRe.exec(text)) {
    if (match.index > last) out += renderRich(text.slice(last, match.index), f)
    const answer = match[1]
    const size = Math.min(18, Math.max(3, answer.length + 2))
    out += `<input class="shoka-quiz__gap" type="text" size="${size}" data-answer="${escapeAttr(answer)}" aria-label="填空" autocomplete="off" spellcheck="false">`
    last = match.index + match[0].length
  }
  if (last < text.length) out += renderRich(text.slice(last), f)
  return out
}

function renderQuiz(
  question: string,
  classes: string[],
  parsedOptions: { text: string; correct: boolean }[],
  explanation: string[],
  f: ResolvedMarkdownFeatures,
  ctx: RenderContext,
) {
  const uid = `shoka-quiz-${ctx.counters.quiz++}`
  let type: keyof typeof QUIZ_LABELS
  let options = parsedOptions
  if (classes.includes('fill')) {
    type = 'fill'
  } else if (parsedOptions.length > 0) {
    type = classes.includes('multi') ? 'multi' : 'single'
  } else {
    type = 'judge'
    const expectedTrue = classes.includes('true')
    options = [
      { text: '正确', correct: expectedTrue },
      { text: '错误', correct: !expectedTrue },
    ]
  }

  const questionHtml = type === 'fill' ? renderFillQuestion(question, f) : renderRich(question, f)
  let optionsHtml = ''
  if (type !== 'fill') {
    const inputType = type === 'multi' ? 'checkbox' : 'radio'
    optionsHtml =
      '<div class="shoka-quiz__options">' +
      options
        .map(
          (option, index) =>
            `<label class="shoka-quiz__option" data-correct="${option.correct ? 'true' : 'false'}">` +
            `<input type="${inputType}" name="${uid}" value="${index}">` +
            `<span class="shoka-quiz__option-text">${renderRich(option.text, f)}</span>` +
            '</label>',
        )
        .join('') +
      '</div>'
  }

  const explanationHtml =
    explanation.length > 0
      ? '<details class="shoka-quiz__answer"><summary>查看解析</summary><div class="shoka-quiz__answer-body">' +
        explanation.map((line) => renderRich(line, f)).join('<br>') +
        '</div></details>'
      : ''

  return [
    `<div class="shoka-quiz" data-quiz="${type}" role="group" aria-label="${QUIZ_LABELS[type]}">`,
    `<div class="shoka-quiz__head"><span class="shoka-quiz__badge">${QUIZ_LABELS[type]}</span></div>`,
    `<p class="shoka-quiz__question">${questionHtml}</p>`,
    optionsHtml,
    '<div class="shoka-quiz__actions">',
    '<button type="button" class="shoka-quiz__check" data-quiz-check>核对答案</button>',
    '<span class="shoka-quiz__result" role="status" aria-live="polite"></span>',
    '</div>',
    explanationHtml,
    '</div>',
  ].join('\n')
}

/* ==========================================================================
   块级预处理
   ========================================================================== */

const NOTE_TYPES = '(?:default|primary|info|success|warning|danger)'
const NOTE_OPEN_RE = new RegExp(`^:::(${NOTE_TYPES})(?:\\s+(no-icon))?\\s*$`)
const COLLAPSE_OPEN_RE = /^\+\+\+(\S*)\s*(.*?)\s*$/
const TAB_OPEN_RE = /^;;;(\S+)\s+(.+?)\s*$/

function processBlocks(source: string, f: ResolvedMarkdownFeatures, ctx: RenderContext, depth: number): string {
  if (depth > 8) return source
  const lines = source.split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    /* ---------- 代码围栏：普通代码原样保留，mermaid / infographic 转图表容器 ---------- */
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      const marker = fence[1]
      const closeRe = new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}\\s*$`)
      let j = i + 1
      while (j < lines.length && !closeRe.test(lines[j])) j++
      const hasClose = j < lines.length
      const info = fence[2].trim()
      const lang = info.split(/\s+/)[0]?.toLowerCase() ?? ''
      if ((lang === 'mermaid' && f.mermaid) || (lang === 'infographic' && f.infographic)) {
        const inner = lines.slice(i + 1, j).join('\n')
        out.push('', renderDiagram(lang as 'mermaid' | 'infographic', inner), '')
      } else {
        out.push(...lines.slice(i, hasClose ? j + 1 : j))
      }
      i = hasClose ? j + 1 : j
      continue
    }

    /* ---------- 独立公式块原样保留 ---------- */
    if (/^\s*\$\$/.test(line)) {
      const trimmed = line.trim()
      if (trimmed.length > 2 && trimmed.endsWith('$$')) {
        out.push(line)
        i++
        continue
      }
      let j = i + 1
      while (j < lines.length && !lines[j].trim().endsWith('$$')) j++
      out.push(...lines.slice(i, j < lines.length ? j + 1 : j))
      i = j < lines.length ? j + 1 : j
      continue
    }

    /* ---------- 提醒块：:::type [no-icon] ... ::: ---------- */
    if (f.note) {
      const note = NOTE_OPEN_RE.exec(line)
      if (note) {
        let j = i + 1
        let nest = 1
        while (j < lines.length && nest > 0) {
          if (/^:::\s*$/.test(lines[j])) nest--
          else if (NOTE_OPEN_RE.test(lines[j])) nest++
          if (nest === 0) break
          j++
        }
        if (j < lines.length) {
          const inner = processBlocks(lines.slice(i + 1, j).join('\n'), f, ctx, depth + 1)
          out.push('', renderNote(note[1], note[2] === 'no-icon', inner), '')
          i = j + 1
          continue
        }
      }
    }

    /* ---------- 折叠块：+++style 标题 ... +++ ---------- */
    if (f.folding) {
      const head = COLLAPSE_OPEN_RE.exec(line)
      if (head && !/^\+\+\+\s*$/.test(line)) {
        let style = 'default'
        let title = head[2]
        if (/^(default|primary|info|success|warning|danger)$/.test(head[1])) {
          style = head[1]
        } else {
          title = `${head[1]} ${head[2]}`.trim()
        }
        let j = i + 1
        let nest = 1
        while (j < lines.length && nest > 0) {
          if (/^\+\+\+\s*$/.test(lines[j])) nest--
          else if (COLLAPSE_OPEN_RE.test(lines[j]) && !/^\+\+\+\s*$/.test(lines[j])) nest++
          if (nest === 0) break
          j++
        }
        if (j < lines.length) {
          const inner = processBlocks(lines.slice(i + 1, j).join('\n'), f, ctx, depth + 1)
          out.push('', renderCollapse(style, title, inner, f), '')
          i = j + 1
          continue
        }
      }
    }

    /* ---------- 标签卡：;;;组名 标签名 ... ;;;（同组连续多个合并） ---------- */
    if (f.tabs) {
      const tab = TAB_OPEN_RE.exec(line)
      if (tab) {
        const groupId = tab[1]
        const panels: { name: string; inner: string }[] = []
        let cursor = i
        let closed = false
        while (cursor < lines.length) {
          const open = TAB_OPEN_RE.exec(lines[cursor])
          if (!open || open[1] !== groupId) break
          let j = cursor + 1
          let nest = 1
          while (j < lines.length && nest > 0) {
            if (/^;;;\s*$/.test(lines[j])) nest--
            else if (TAB_OPEN_RE.test(lines[j])) nest++
            if (nest === 0) break
            j++
          }
          if (j >= lines.length) break
          panels.push({
            name: open[2],
            inner: processBlocks(lines.slice(cursor + 1, j).join('\n'), f, ctx, depth + 1),
          })
          closed = true
          cursor = j + 1
          let probe = cursor
          while (probe < lines.length && lines[probe].trim() === '') probe++
          if (
            probe < lines.length &&
            TAB_OPEN_RE.test(lines[probe]) &&
            TAB_OPEN_RE.exec(lines[probe])?.[1] === groupId
          ) {
            cursor = probe
          } else {
            break
          }
        }
        if (closed && panels.length > 0) {
          out.push(renderTabs(groupId, panels, f, ctx))
          i = cursor
          continue
        }
      }
    }

    /* ---------- 媒体：{% media audio|video %} ... {% endmedia %} ---------- */
    if (f.media) {
      const mediaBlock = /^\{%\s*media\s+(audio|video)\s*%\}$/.exec(line.trim())
      if (mediaBlock) {
        let j = i + 1
        while (j < lines.length && lines[j].trim() !== '{% endmedia %}') j++
        if (j < lines.length) {
          const html = renderMedia(
            mediaBlock[1] as 'audio' | 'video',
            toMediaItems(parseKeyValueList(lines.slice(i + 1, j).join('\n'))),
          )
          if (html) out.push('', html, '')
          i = j + 1
          continue
        }
      }
      const singleMedia = /^\{%\s*(audio|video)\s+(\S+)(?:\s+(.+?))?\s*%\}$/.exec(line.trim())
      if (singleMedia) {
        const url = safeUrl(unquote(singleMedia[2]))
        const html = url
          ? renderMedia(singleMedia[1] as 'audio' | 'video', [
              { name: singleMedia[3] ? unquote(singleMedia[3]) : '', url, poster: '' },
            ])
          : ''
        if (html) {
          out.push('', html, '')
          i++
          continue
        }
      }
    }

    /* ---------- 封面卡片墙：{% showcase [square|poster|wide] %} ... {% endshowcase %} ---------- */
    if (f.showcase) {
      const showcase = /^\{%\s*showcase(?:\s+(\S+))?\s*%\}$/.exec(line.trim())
      if (showcase) {
        const ratio = (showcase[1] ?? 'square').toLowerCase()
        let j = i + 1
        while (j < lines.length && lines[j].trim() !== '{% endshowcase %}') j++
        if (j < lines.length) {
          const html = renderShowcase(parseKeyValueList(lines.slice(i + 1, j).join('\n')), ratio)
          if (html) out.push('', html, '')
          i = j + 1
          continue
        }
      }
    }

    /* ---------- 友链卡片：{% links %} ... {% endlinks %} ---------- */
    if (f.linkCard && line.trim() === '{% links %}') {
      let j = i + 1
      while (j < lines.length && lines[j].trim() !== '{% endlinks %}') j++
      if (j < lines.length) {
        const html = renderFriendLinks(parseKeyValueList(lines.slice(i + 1, j).join('\n')))
        out.push('', html || '<!-- links: empty -->', '')
        i = j + 1
        continue
      }
    }

    /* ---------- 练习题：- 题干{.quiz} + 缩进选项 + 可选引用解析 ---------- */
    if (f.quiz) {
      const quizLine = /^[-*]\s+(.+?)\s*\{([^{}]*)\}\s*$/.exec(line)
      if (quizLine && parseClasses(quizLine[2]).includes('quiz')) {
        const optionLines: string[] = []
        let j = i + 1
        while (j < lines.length) {
          const current = lines[j]
          if (current.trim() === '') {
            let probe = j + 1
            while (probe < lines.length && lines[probe].trim() === '') probe++
            if (probe < lines.length && /^\s+/.test(lines[probe]) && !/^\s*>/.test(lines[probe])) {
              j = probe
              continue
            }
            break
          }
          if (/^\s+/.test(current)) {
            optionLines.push(current)
            j++
            continue
          }
          break
        }
        const parsedOptions: { text: string; correct: boolean }[] = []
        for (const optionLine of optionLines) {
          const option = /^\s+[-*]\s+(.+?)\s*(?:\{([^{}]*)\})?\s*$/.exec(optionLine)
          if (!option) continue
          const classes = parseClasses(option[2])
          parsedOptions.push({ text: option[1], correct: classes.includes('correct') })
        }
        const explanation: string[] = []
        let k = j
        while (k < lines.length && lines[k].trim() === '') k++
        let hasExplanation = false
        while (k < lines.length && /^\s*>/.test(lines[k])) {
          explanation.push(lines[k].replace(/^\s*>\s?/, ''))
          hasExplanation = true
          k++
        }
        if (hasExplanation) j = k
        out.push('', renderQuiz(quizLine[1], parseClasses(quizLine[2]), parsedOptions, explanation, f, ctx), '')
        i = j
        continue
      }
    }

    /* ---------- 普通文本行：只做行内语法转换 ---------- */
    out.push(transformInline(line, f))
    i++
  }

  return out.join('\n')
}

/**
 * 预处理整篇 Markdown 正文（不含 frontmatter）。
 * 返回可直接交给 remark / marked 解析的 Markdown + HTML 混合文本。
 */
export function preprocessMarkdown(source: string, options?: MarkdownFeatureOptions): string {
  const features = resolveMarkdownFeatures(options)
  const normalized = source.replace(/\r\n?/g, '\n')
  return processBlocks(normalized, features, { counters: { tab: 0, quiz: 0 } }, 0)
}
