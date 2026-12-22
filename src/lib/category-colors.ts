/** 分类到一对浅/暗主题色的确定性映射，供归档页的彩色分类角标使用。 */
const PALETTE = [
  { light: '#9c4a62', dark: '#e7a1b5' },
  { light: '#476d89', dark: '#7fafd2' },
  { light: '#52735c', dark: '#7fd298' },
  { light: '#6b5a9e', dark: '#b9a4f0' },
  { light: '#94652c', dark: '#e9b877' },
  { light: '#3f7c7a', dark: '#7fd0cc' },
  { light: '#8a4f8f', dark: '#d9a3de' },
] as const

export function categoryColor(category: string) {
  let hash = 0
  for (const ch of category) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  return PALETTE[hash % PALETTE.length]
}
