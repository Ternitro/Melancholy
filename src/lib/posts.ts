import { getCollection, type CollectionEntry } from 'astro:content'
import { PROFILE, withBase } from '~/config'
import { countWords, formatCnDate, formatDotDate, formatRelativeDate, formatShortDate, readingMinutes } from './format'

export type BlogEntry = CollectionEntry<'blogs'>

/** 列表、搜索、归档共用的轻量文章模型（可直接作为 Solid 岛屿的 props） */
export interface PostCard {
  slug: string
  title: string
  description: string
  /** 分类层级（从一级到末级），如 ['技术', '前端'] */
  categories: string[]
  /** 末级分类名（列表角标、颜色映射使用） */
  category: string
  /** 完整分类路径，如「技术/前端」，筛选与 URL 参数使用 */
  categoryPath: string
  tags: string[]
  /** ISO 字符串 */
  pubDate: string
  pubDateLabel: string
  dateShort: string
  dateDot: string
  relative: string
  words: number
  minutes: number
  cover?: string
  coverAlt?: string
  /** 是否置顶 */
  pinned: boolean
  /** 置顶权重：true = 1，数字越大越靠前 */
  pinWeight: number
}

export interface CategoryPostRef {
  slug: string
  title: string
  dateShort: string
  pubDate: string
}

/** 多级分类树节点：count 与 posts 都包含所有子孙分类 */
export interface CategoryNode {
  name: string
  fullPath: string
  depth: number
  count: number
  posts: CategoryPostRef[]
  children: CategoryNode[]
}

/** 顶栏下拉用的扁平分类（按树前序遍历，带 depth 缩进） */
export interface FlatCategory {
  name: string
  fullPath: string
  depth: number
  count: number
  posts: CategoryPostRef[]
}

export interface InterestSummary {
  id: string
  title: string
  description: string
  icon?: string
}

/** frontmatter 的 category 支持字符串（可用 / 分隔层级）或字符串数组 */
export function parseCategoryPath(value: string | string[]): string[] {
  const raw = Array.isArray(value) ? value : value.split('/')
  const parts = raw
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 8)
  return parts.length > 0 ? parts : ['随笔']
}

/** pinned 支持布尔或数字；true 记为 1，数字越大越靠前，false / 0 不置顶 */
export function parsePinWeight(value: boolean | number): number {
  if (value === true) return 1
  if (value === false) return 0
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

export function isPublished(entry: BlogEntry, now = new Date()) {
  return !entry.data.draft && entry.data.pubDate.getTime() <= now.getTime()
}

/** 已发布文章：置顶优先（权重降序），其余按发布日期倒序；草稿不进生产、RSS 与搜索 */
export async function getPublishedEntries() {
  const entries = await getCollection('blogs')
  const now = new Date()
  return entries
    .filter((entry) => isPublished(entry, now))
    .sort(
      (a, b) =>
        parsePinWeight(b.data.pinned) - parsePinWeight(a.data.pinned) ||
        b.data.pubDate.getTime() - a.data.pubDate.getTime() ||
        a.id.localeCompare(b.id),
    )
}

export function toPostCard(entry: BlogEntry, now = new Date()): PostCard {
  const { data, body } = entry
  const words = countWords(body ?? '')
  const categories = parseCategoryPath(data.category)
  const pinWeight = parsePinWeight(data.pinned)
  return {
    slug: entry.id,
    title: data.title,
    description: data.description,
    categories,
    category: categories[categories.length - 1]!,
    categoryPath: categories.join('/'),
    tags: data.tags,
    pubDate: data.pubDate.toISOString(),
    pubDateLabel: formatCnDate(data.pubDate),
    dateShort: formatShortDate(data.pubDate),
    dateDot: formatDotDate(data.pubDate),
    relative: formatRelativeDate(data.pubDate, now),
    words,
    minutes: readingMinutes(words),
    cover: data.cover ? withBase(data.cover) : undefined,
    coverAlt: data.coverAlt,
    pinned: pinWeight > 0,
    pinWeight,
  }
}

export async function getPostCards() {
  const entries = await getPublishedEntries()
  const now = new Date()
  return entries.map((entry) => toPostCard(entry, now))
}

interface MutableCategoryNode {
  name: string
  fullPath: string
  depth: number
  count: number
  posts: CategoryPostRef[]
  children: MutableCategoryNode[]
  map: Map<string, MutableCategoryNode>
}

/** 多级分类树：父节点的 count 与 posts 汇总所有子孙分类，同级按文章数降序 */
export function buildCategoryTree(cards: PostCard[]): CategoryNode[] {
  const roots: MutableCategoryNode[] = []
  const rootMap = new Map<string, MutableCategoryNode>()
  for (const card of cards) {
    let map = rootMap
    let siblings = roots
    for (let depth = 0; depth < card.categories.length; depth++) {
      const name = card.categories[depth]!
      let node = map.get(name)
      if (!node) {
        node = {
          name,
          fullPath: card.categories.slice(0, depth + 1).join('/'),
          depth,
          count: 0,
          posts: [],
          children: [],
          map: new Map(),
        }
        map.set(name, node)
        siblings.push(node)
      }
      node.count += 1
      if (node.posts.length < 4) {
        node.posts.push({ slug: card.slug, title: card.title, dateShort: card.dateShort, pubDate: card.pubDate })
      }
      map = node.map
      siblings = node.children
    }
  }
  const finalize = (nodes: MutableCategoryNode[]): CategoryNode[] =>
    nodes
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'))
      .map(({ map: _map, children, ...node }) => ({ ...node, children: finalize(children) }))
  return finalize(roots)
}

/** 把分类树摊平为带缩进深度的列表（顶栏下拉使用） */
export function flattenCategories(nodes: CategoryNode[]): FlatCategory[] {
  const result: FlatCategory[] = []
  const walk = (list: CategoryNode[]) => {
    for (const node of list) {
      result.push({
        name: node.name,
        fullPath: node.fullPath,
        depth: node.depth,
        count: node.count,
        posts: node.posts,
      })
      walk(node.children)
    }
  }
  walk(nodes)
  return result
}

/** 所有分类路径及其祖先路径（供地址栏深链解析） */
export function categoryPathsOf(cards: PostCard[]): string[] {
  const set = new Set<string>()
  for (const card of cards) {
    for (let depth = 1; depth <= card.categories.length; depth++) {
      set.add(card.categories.slice(0, depth).join('/'))
    }
  }
  return [...set]
}

export function groupByYear(cards: PostCard[]) {
  const map = new Map<number, PostCard[]>()
  for (const card of cards) {
    const year = new Date(card.pubDate).getUTCFullYear()
    ;(map.get(year) ?? map.set(year, []).get(year)!).push(card)
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([year, items]) => ({ year, items }))
}

export async function getInterests(): Promise<InterestSummary[]> {
  const entries = await getCollection('interests')
  return entries
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry) => ({
      id: entry.id,
      title: entry.data.title,
      description: entry.data.description,
      icon: PROFILE.interestIcons[entry.id],
    }))
}
