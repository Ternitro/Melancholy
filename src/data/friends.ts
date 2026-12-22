export interface FriendLink {
  name: string
  desc: string
  href: string
  /** 头像文字（没有头像图时用文字 + 渐变底色） */
  initial: string
  hue: number
}

export interface FriendGroup {
  title: string
  description: string
  items: FriendLink[]
}

/** 友链数据：替换成真实伙伴的站点即可。 */
export const FRIEND_GROUPS: FriendGroup[] = [
  {
    title: '推荐',
    description: '示例分组：把这里换成你常读的站点。',
    items: [
      {
        name: '示例站点',
        desc: '把这里换成站点名称与一句介绍。',
        href: 'https://example.com/',
        initial: '示',
        hue: 350,
      },
    ],
  },
  {
    title: '双向',
    description: '示例分组：互相添加了友链的朋友们。',
    items: [
      {
        name: '新朋友',
        desc: '把这里换成交换了友链的站点信息。',
        href: 'https://example.com/',
        initial: '友',
        hue: 150,
      },
    ],
  },
]

/** 申请友链时展示的站点信息（右栏代码块的文字） */
export const FRIEND_APPLY_INFO = `name: Melancholy
desc: Melancholy：一个安静的 Astro 博客主题
link: https://ternitro.github.io/Melancholy/
avatar: https://ternitro.github.io/Melancholy/avatar.svg
`
