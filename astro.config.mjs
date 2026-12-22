import { defineConfig } from 'astro/config'
import solid from '@astrojs/solid-js'
import expressiveCode from 'astro-expressive-code'
import sitemap from '@astrojs/sitemap'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { unified } from '@astrojs/markdown-remark'
import { SITE, MARKDOWN_FEATURES, EDITOR } from './src/config'
import { remarkShoka } from './src/lib/markdown/remark-shoka.ts'
import { remarkLinkCards } from './src/lib/markdown/remark-link-cards.ts'
import { rehypeBaseLinks } from './src/lib/markdown/rehype-base-links.ts'

// 语法开关统一在 src/config.ts 的 MARKDOWN_FEATURES 里调整
const features = MARKDOWN_FEATURES

// 写作台是纯前端页面：由 EDITOR.enabled 决定是否注入 /editor 路由，关闭后不会生成页面
const editorRoute = {
  name: 'melancholy-editor-route',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      if (!EDITOR.enabled) return
      injectRoute({
        pattern: '/editor',
        entrypoint: './src/editor/EditorPage.astro',
      })
    },
  },
}

const integrations = [
  editorRoute,
  // 代码块：与整体暗色正文一致的 GitHub Dark 配色、圆角与标题栏
  ...(features.codeHighlight
    ? [
        expressiveCode({
          themes: ['github-dark'],
          styleOverrides: {
            borderRadius: '0.5rem',
            codeFontFamily: "'Maple Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
            codeFontSize: '0.875rem',
            codeLineHeight: '1.7',
            uiFontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
            frames: {
              styleOverrides: {
                frameBoxShadowCssValue: 'none',
                editorBackground: '#161618',
                terminalBackground: '#161618',
                terminalTitlebarBackground: '#1d1d20',
                editorTabBarBackground: '#1d1d20',
                inlineButtonBackground: '#ffffff14',
                inlineButtonBorder: '#ffffff1f',
              },
            },
          },
        }),
      ]
    : []),
  // SolidJS 交互岛屿
  solid(),
  sitemap(),
]

const remarkPlugins = [
  // 数学公式：$...$ 行内公式与 $$...$$ 独立公式在构建时由 KaTeX 渲染成 HTML
  ...(features.math ? [remarkMath] : []),
  // Shoka 风格容器、文字特效、练习题、音视频、Mermaid / Infographic 占位
  [remarkShoka, features],
  // 独行链接 → 预览卡片（构建时抓取 Open Graph，失败自动降级）
  ...(features.linkCard ? [remarkLinkCards] : []),
]

// 正文里的站内根路径统一补上部署子路径（SITE.base）；数学公式继续由 KaTeX 渲染
const rehypePlugins = [
  rehypeBaseLinks,
  ...(features.math ? [[rehypeKatex, { throwOnError: false, strict: 'ignore' }]] : []),
]

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  devToolbar: { enabled: false },
  site: SITE.website,
  base: SITE.base,
  trailingSlash: 'ignore',
  build: {
    // 页面小样式的内联策略：CSS 不大，直接随 HTML 到达，首屏不等待外链
    inlineStylesheets: 'auto',
  },
  integrations,
  markdown: {
    shikiConfig: { wrap: false },
    // 数学公式与 Shoka 语法需要 remark / rehype 插件，改用 unified 处理器
    processor: unified({
      gfm: features.gfm,
      remarkPlugins,
      rehypePlugins,
    }),
  },
})
