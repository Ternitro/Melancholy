import type { IconName } from '~/config'

export interface ProjectItem {
  id: string
  link: string
  desc: string
  icon?: IconName
}

export interface ProjectGroup {
  category: string
  items: ProjectItem[]
}

/** 项目页数据：按分类分组展示，想加项目直接往数组里追加。 */
export const PROJECTS: ProjectGroup[] = [
  {
    category: '主题模板',
    items: [
      {
        id: 'Melancholy',
        link: 'https://github.com/Ternitro/Melancholy',
        desc: '你现在看到的博客主题：Astro 静态生成 + SolidJS 交互岛屿。',
        icon: 'code',
      },
    ],
  },
]
