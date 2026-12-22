---
title: 博客特点与功能一览
description: Melancholy 主题模板能做什么：静态生成、交互岛屿、全文搜索、写作台、Markdown 扩展、主题配色与部署能力。
pubDate: 2026-12-21
category: [指南, 主题]
tags: [Astro, SolidJS, 主题模板, 功能介绍]
cover: /covers/astro-solid.svg
coverAlt: Melancholy 主题功能一览封面
pinned: true
toc: true
---

**Melancholy** 是一个以 [Astro](https://astro.build) 静态生成、[SolidJS](https://www.solidjs.com) 交互岛屿搭建的博客主题模板。页面在构建时输出纯静态 HTML，只有需要响应操作的部分才在浏览器里水合，没有服务端运行时，可以直接部署到任意静态托管。

> 这套外观与交互设计致敬 [YuBlog](https://github.com/wutongyuonce/YuBlog)；本站是面向主题模板重新整理过的版本，只保留介绍功能、写法与配置的示例文稿。

## 设计思路

```mermaid
flowchart LR
  MD[Markdown 文稿] --> Build[Astro 构建]
  Build --> HTML[静态 HTML 与 RSS]
  HTML --> Islands[SolidJS 岛屿按需水合]
```

- **静态优先**：首页、文稿列表、归档、文章正文、关于等都在构建时生成，不依赖后端接口。
- **按需交互**：顶栏与搜索在加载后立即水合，热力图在主线程空闲时水合，目录与时间进度在滚动到附近时才水合。
- **变量驱动样式**：没有原子化 CSS 框架，设计变量集中在 `src/styles/global.css`，主题与点缀配色靠 CSS 变量切换。
- **配置集中**：站点身份、导航、页脚、功能开关都在 `src/config.ts`，内容校验交给 Astro Content Collections 的 Schema。

## 页面与内容

### 首页

首页是一张个人名片加写作概览：

- 展示头像、名称、MBTI、个性签名、社交链接与 RSS 入口
- **写作热力图**：按自然年展示每天的写作情况，可切换年份，悬浮或键盘聚焦查看当天文章与字数
- **时间进度**：今年第几天、年度进度与今日进度，每 30 秒自动刷新
- **近期笔墨**：按置顶权重与发布日期取最近若干篇，条数由 `SITE_FEATURES.recentWriting` 控制

### 文稿、标签与归档

- **文稿列表**：卡片式展示封面、标题、摘要、分类、标签、发布日期、字数与预计阅读时间
- **多级分类**：`category: [技术, 前端]` 或 `技术/前端` 都表示两级分类，父分类自动汇总子孙分类的文章
- **筛选与分页**：分类、标签筛选与分页状态同步到地址栏，支持直达链接与浏览器前进后退；顶栏下拉也能按分类浏览
- **置顶**：`pinned: true` 或填写数字权重，权重越大越靠前
- **标签页**：汇总全部标签，可按标签筛选后分页浏览
- **归档页**：按年份的时间线，展示每年文章数与分类角标

### 全文搜索

构建时由 `src/pages/search-index.json.ts` 生成一份轻量 JSON 索引，搜索引擎第一次打开弹层时才加载。按下 `Ctrl / ⌘ + K` 或点击顶栏搜索按钮唤起弹层：

- 标题、标签、小标题、摘要与正文分层加权匹配
- 多个关键词要求同时命中，结果摘出命中片段并高亮
- 支持键盘上下选择、回车跳转与 `Esc` 关闭

### 文章页

- 封面、标题、发布日期、最后更新日期、分类、字数、阅读时长与置顶标记
- 右侧**目录**随滚动高亮当前小节，窄屏自动收起
- 文末提供上一篇 / 下一篇导航
- **版权卡**：作者、原文链接与内容许可协议（取自 `SITE` 与 `CONTENT_LICENSE`）
- **文章操作**：一键复制 Markdown 原文，或把原文送进写作台作为草稿打开
- **评论**：可选的 Giscus 评论区，默认关闭，配置后按需加载
- 只有正文确实包含数学公式时，页面才引入 KaTeX 样式与字体

### 写作台

打开 `/editor/`（顶栏「更多 → 写作台」）即可在浏览器里写 Markdown，预览按博客正文排版渲染：

- 桌面双栏、可拖拽分栏；窄屏切换「编辑 / 预览」；支持专注模式（`Esc` 退出）
- `Ctrl / ⌘ + B / I / K`、`Ctrl / ⌘ + S`、`Tab` 缩进等快捷键
- **文章属性面板**直接改写源码里的 frontmatter，保留未知字段与注释
- **语法手册**可搜索、可按分类筛选，一键把模板插入光标处
- 多篇草稿自动保存在浏览器 `localStorage`，刷新后恢复
- 导入小于 5 MB 的 UTF-8 Markdown 文件；复制完整 Markdown 或下载 `.md`
- 已发布文章在构建时额外输出原文 `/blogs/<slug>.md` 端点，供「复制 Markdown / 写作台打开」读取

写作台只在浏览器端渲染与存储，**不会直接改动磁盘文件**；要保存成文章，请把下载的 `.md` 放进 `src/content/blogs/`。

### 拾趣、项目、友链与关于

- **拾趣**：设备、书影、歌单、游戏等自定分类，每个分类是一篇 Markdown，支持封面卡片墙与图标映射
- **项目页**：按分类分组的卡片，由 `src/data/projects.ts` 驱动
- **友链页**：分组卡片、申请步骤与站点信息模板，由 `src/data/friends.ts` 驱动
- **关于页**：`src/content/pages/about.md`，支持完整 Markdown 与扩展语法
- **404 页**与跳转正文链接等无障碍细节

## 主题与阅读体验

- **亮 / 暗主题**：默认跟随系统，手动切换后记在本地；首屏前内联脚本确定主题，避免闪烁
- **五套点缀配色**：原粉、紫罗兰、深紫、雾蓝、松绿，在 `src/config.ts` 的 `ACCENT_PALETTES` 与 `global.css` 中对应
- **View Transitions**：支持的浏览器里，亮暗切换以点击位置为圆心扩散；尊重 `prefers-reduced-motion`
- **响应式**：手机、平板与宽屏三档布局，宽屏时两侧给目录留出空间，正文保持舒适版心
- **排版**：中文正文、标题、引用、表格、代码块与提示块各有一套样式，媒体可以适度突破版心

## Markdown 写作能力

基础语法来自 CommonMark 与 GFM，扩展语法由 `src/lib/markdown/shoka.ts` 在解析前预处理，**每一项都可以在 `MARKDOWN_FEATURES` 里单独开关**：

| 类别 | 能力 |
| :--- | :--- |
| GFM | 表格、任务清单、删除线、自动链接 |
| 代码高亮 | Expressive Code，GitHub Dark 配色、标题栏与复制按钮 |
| 数学公式 | `$...$` 行内公式与 `$$...$$` 独立公式，构建时由 KaTeX 渲染 |
| 图表 | Mermaid 流程图 / 时序图，AntV Infographic 信息图，浏览器端按需加载 |
| 链接卡片 | 独占一段的链接自动抓取 Open Graph 生成预览卡片；`{% links %}` 手写友链卡片 |
| 内容块 | 六种提醒块、折叠块、标签卡 |
| 文字特效 | 下划线、波浪线、着重点、高亮、上下标、彩色文字、标签与按键 |
| 互动 | 隐藏文字、注音、单选 / 多选 / 判断 / 填空练习题 |
| 媒体与卡片 | 音频、视频；`{% showcase %}` 方形 / 2:3 海报 / 16:9 横图的封面卡片墙 |

写法示例与完整字段见 [Markdown 写作指南](/blogs/markdown-guide/)。

## 订阅、SEO 与可访问性

- **RSS**：`/rss.xml` 输出全文，正文渲染失败时退回摘要
- **Sitemap**：构建时生成 `sitemap-index.xml`
- **页面元信息**：canonical、Open Graph、Twitter Card、`robots.txt`、语言与作者
- **搜索索引**：`/search-index.json` 只包含已发布文章
- **可访问性**：跳到正文链接、键盘焦点管理、语义化标签、`aria` 标注、`prefers-reduced-motion`

## 工程化

- **TypeScript strict**：`pnpm check` 同时检查类型与 Astro 模板
- **Prettier**：统一格式，CI 中执行 `pnpm format:check`
- **GitHub Actions**：内置 CI（格式、检查、构建）与 GitHub Pages 部署工作流
- **可配置扩展**：Giscus 评论、Umami 统计、顶部公告、页脚分组、演示资产生成与字体子集化
- **内容 Schema**：frontmatter 字段类型写错会在构建时直接报错

## 技术栈

| 类别 | 选型 |
| :--- | :--- |
| 框架 | Astro 7（静态输出） |
| 交互 | SolidJS 1.9（`@astrojs/solid-js` 岛屿） |
| 内容 | Astro Content Collections（Markdown / MDX） |
| 代码高亮 | astro-expressive-code（构建时）；highlight.js（写作台预览） |
| 数学公式 | remark-math + rehype-katex（构建时）；marked-katex-extension（写作台预览） |
| 写作台 | marked + DOMPurify（仅 `/editor/` 加载） |
| 图表 | mermaid、@antv/infographic（按需动态加载） |
| 订阅 / 地图 | @astrojs/rss、@astrojs/sitemap |
| 语言与工具 | TypeScript、pnpm、Prettier |

## 这个模板里带了什么

模板只附带三篇示例文稿，方便先了解再替换：

1. [博客特点与功能一览](/blogs/blog-features/)（本篇）
2. [Markdown 写作指南](/blogs/markdown-guide/)：文章属性与全部正文语法
3. [配置与部署指南](/blogs/configuration-guide/)：站点配置、内容数据与上线步骤

搭建自己的博客时，把这三篇和「拾趣」「项目」「友链」「关于」里的示例数据换成自己的内容即可。
