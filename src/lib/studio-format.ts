/**
 * 写作台工具栏的 Markdown 格式操作（纯函数）。
 * 输入原文与选区，返回新的原文与选区，方便 textarea 直接套用。
 */

export interface EditState {
  source: string
  start: number
  end: number
}

export type FormatAction =
  | 'heading'
  | 'bold'
  | 'italic'
  | 'strike'
  | 'quote'
  | 'ul'
  | 'ol'
  | 'task'
  | 'code'
  | 'codeBlock'
  | 'math'
  | 'link'
  | 'image'
  | 'table'
  | 'hr'

/** 光标所在的 1 起始行列 */
export function lineColumn(source: string, position: number) {
  const before = source.slice(0, Math.max(0, Math.min(position, source.length)))
  const lines = before.split('\n')
  return { line: lines.length, column: lines[lines.length - 1].length + 1 }
}

function wrapInline(state: EditState, marker: string, placeholder: string): EditState {
  const { source, start, end } = state
  const selected = source.slice(start, end)
  if (selected) {
    const before = source.slice(0, start)
    const after = source.slice(end)
    if (before.endsWith(marker) && after.startsWith(marker)) {
      return {
        source: before.slice(0, -marker.length) + selected + after.slice(marker.length),
        start: start - marker.length,
        end: end - marker.length,
      }
    }
    return {
      source: before + marker + selected + marker + after,
      start: start + marker.length,
      end: end + marker.length,
    }
  }
  return {
    source: source.slice(0, start) + marker + placeholder + marker + source.slice(end),
    start: start + marker.length,
    end: start + marker.length + placeholder.length,
  }
}

/** 对选中的整行做变换，返回替换后的选区 */
function mapLines(state: EditState, transform: (lines: string[]) => string[]): EditState {
  const { source, start, end } = state
  const lineStart = source.lastIndexOf('\n', Math.max(0, start - 1)) + 1
  const effectiveEnd = end > start && source[end - 1] === '\n' ? end - 1 : end
  const nextBreak = source.indexOf('\n', effectiveEnd)
  const lineEnd = nextBreak === -1 ? source.length : nextBreak
  const lines = source.slice(lineStart, lineEnd).split('\n')
  const replaced = transform(lines).join('\n')
  return {
    source: source.slice(0, lineStart) + replaced + source.slice(lineEnd),
    start: lineStart,
    end: lineStart + replaced.length,
  }
}

const LIST_MARKER = /^(\s*)(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?/

function toggleList(state: EditState, kind: 'ul' | 'ol' | 'task'): EditState {
  return mapLines(state, (lines) => {
    const filled = lines.filter((line) => line.trim() !== '')
    if (!filled.length) return lines
    const has = (line: string) => {
      if (kind === 'ul') return /^\s*[-*+]\s+/.test(line) && !/^\s*[-*+]\s+\[[ xX]\]\s+/.test(line)
      if (kind === 'ol') return /^\s*\d+\.\s+/.test(line)
      return /^\s*[-*+]\s+\[[ xX]\]\s+/.test(line)
    }
    const allHave = filled.every(has)
    let order = 0
    return lines.map((line) => {
      if (line.trim() === '') return line
      const indent = /^(\s*)/.exec(line)?.[1] ?? ''
      const body = line.slice(indent.length).replace(LIST_MARKER, '')
      if (allHave) return indent + body
      order += 1
      if (kind === 'ol') return `${indent}${order}. ${body}`
      if (kind === 'task') return `${indent}- [ ] ${body}`
      return `${indent}- ${body}`
    })
  })
}

function toggleQuote(state: EditState): EditState {
  return mapLines(state, (lines) => {
    const filled = lines.filter((line) => line.trim() !== '')
    const allQuoted = filled.length > 0 && filled.every((line) => /^\s*>\s?/.test(line))
    return lines.map((line) => {
      if (allQuoted) return line.replace(/^(\s*)>\s?/, '$1')
      if (line.trim() === '') return '>'
      return `> ${line}`
    })
  })
}

function toggleHeading(state: EditState): EditState {
  return mapLines(state, (lines) => {
    const filled = lines.filter((line) => line.trim() !== '')
    const allHeading = filled.length > 0 && filled.every((line) => /^\s*#{1,6}\s+/.test(line))
    return lines.map((line) => {
      if (line.trim() === '') return line
      if (allHeading) return line.replace(/^(\s*)#{1,6}\s+/, '$1')
      return line.replace(/^(\s*)#{1,6}\s+/, '$1').replace(/^(\s*)/, '$1## ')
    })
  })
}

export function applyFormat(state: EditState, action: FormatAction): EditState {
  const { source, start, end } = state
  const selected = source.slice(start, end)
  switch (action) {
    case 'bold':
      return wrapInline(state, '**', '粗体文字')
    case 'italic':
      return wrapInline(state, '*', '斜体文字')
    case 'strike':
      return wrapInline(state, '~~', '删除文字')
    case 'code':
      return wrapInline(state, '`', '代码')
    case 'heading':
      return toggleHeading(state)
    case 'quote':
      return toggleQuote(state)
    case 'ul':
      return toggleList(state, 'ul')
    case 'ol':
      return toggleList(state, 'ol')
    case 'task':
      return toggleList(state, 'task')
    case 'codeBlock': {
      const content = selected || '代码'
      const before = source.slice(0, start)
      const after = source.slice(end)
      const lead = before && !before.endsWith('\n') ? '\n' : ''
      const trail = after && !after.startsWith('\n') ? '\n' : ''
      const block = `${lead}\`\`\`\n${content}\n\`\`\`\n${trail}`
      const contentStart = start + lead.length + 4
      return {
        source: before + block + after,
        start: contentStart,
        end: contentStart + content.length,
      }
    }
    case 'math': {
      const formula = selected || 'E = mc^2'
      const before = source.slice(0, start)
      const after = source.slice(end)
      const wrapped =
        Boolean(selected) &&
        before.endsWith('$') &&
        !before.endsWith('$$') &&
        after.startsWith('$') &&
        !after.startsWith('$$')
      if (wrapped) {
        return { source: before.slice(0, -1) + selected + after.slice(1), start: start - 1, end: end - 1 }
      }
      return {
        source: before + '$' + formula + '$' + after,
        start: start + 1,
        end: start + 1 + formula.length,
      }
    }
    case 'link':
    case 'image': {
      const isImage = action === 'image'
      const label = selected || (isImage ? '图片描述' : '链接文字')
      const url = 'https://'
      const prefix = isImage ? '![' : '['
      const insert = `${prefix}${label}](${url})`
      const before = source.slice(0, start)
      const after = source.slice(end)
      const base = start
      if (selected) {
        const urlStart = base + prefix.length + label.length + 2
        return { source: before + insert + after, start: urlStart, end: urlStart + url.length }
      }
      return {
        source: before + insert + after,
        start: base + prefix.length,
        end: base + prefix.length + label.length,
      }
    }
    case 'table': {
      const table = '| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |'
      const before = source.slice(0, start)
      const after = source.slice(end)
      const lead = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
      const trail = after === '' ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n'
      const insert = lead + table + trail
      const cellStart = start + lead.length + 2
      return { source: before + insert + after, start: cellStart, end: cellStart + 3 }
    }
    case 'hr': {
      const before = source.slice(0, start)
      const lead = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
      const insert = `${lead}---\n\n`
      const next = source.slice(0, start) + insert + source.slice(end)
      const caret = start + insert.length
      return { source: next, start: caret, end: caret }
    }
  }
}
