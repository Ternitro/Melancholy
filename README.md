# Melancholy

> 一个以 Astro 静态生成、SolidJS 交互岛屿搭建的博客主题模板：安静的阅读体验，加上恰到好处的交互。设计致敬 [YuBlog](https://github.com/wutongyuonce/YuBlog)。

[![Astro](https://img.shields.io/badge/Astro-7.x-BC52EE)](https://astro.build)
[![SolidJS](https://img.shields.io/badge/SolidJS-1.9-2C4F7C)](https://www.solidjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-2EA44F)](./LICENSE)

站点所有页面在构建时静态生成，交互部分（导航、搜索、筛选、热力图、写作台等）以 SolidJS 岛屿按需水合；没有服务端运行时，可直接部署到任意静态托管。

模板只附带三篇介绍性质的示例文稿，分别讲清：**博客有哪些特点**、**Markdown 怎么用**、**站点怎么配置与部署**。拿到仓库后先本地跑起来，再按清单替换成自己的内容即可。

当前仓库部署在 GitHub Pages 项目页：<https://ternitro.github.io/Melancholy/>（仓库 `Ternitro/Melancholy`，`SITE.base = '/Melancholy/'`）。

## 功能特点

- **首页与写作统计**：个人名片（头像、MBTI、签名、社交链接）、按自然年切换的写作热力图、今年第几天 / 年度 / 今日时间进度条、近期文稿列表
- **文稿**：列表、多级分类与标签筛选、分页，筛选状态同步到地址栏，支持直达链接与浏览器前进后退；支持 `pinned` 置顶
- **全文搜索**：构建时生成轻量索引，`Ctrl / ⌘ + K` 打开搜索弹层，标题、标签、小标题、摘要与正文加权匹配并高亮
- **文章页**：封面与元信息、滚动高亮目录、上一篇 / 下一篇、版权卡、Giscus 评论（可选）、复制 Markdown 原文、一键在写作台打开
- **写作台**：浏览器内写 Markdown（`/editor/`），源码与博客排版实时预览分栏（可拖拽、专注模式、移动端切换），文章属性面板、可搜索语法手册、`localStorage` 多草稿、导入 / 复制 / 下载 Markdown；由 `EDITOR.enabled` 控制，设为 `false` 时不构建页面并隐藏入口
- **Markdown 扩展**：GFM、KaTeX 公式、Expressive Code 代码高亮、Mermaid、AntV Infographic、链接卡片、提醒块、折叠块、标签卡、文字特效、隐藏文字、注音、练习题、音视频与封面卡片墙，每一项都能在配置中单独开关
- **栏目**：归档时间线、标签页、拾趣（设备 / 书影 / 歌单 / 游戏）、项目、友链、关于、404
- **主题与配色**：亮 / 暗主题、五套点缀配色（原粉、紫罗兰、深紫、雾蓝、松绿）、首屏防闪烁、View Transitions 过渡与 `prefers-reduced-motion`
- **SEO 与订阅**：RSS 全文输出、Sitemap、canonical、Open Graph、`robots.txt`、搜索索引 JSON
- **可扩展**：Giscus 评论、Umami 统计、顶部公告、分组页脚、字体子集化、演示资产生成脚本
- **可访问性**：跳到正文链接、键盘焦点管理、语义化标签与 `aria` 标注、移动端适配

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 框架 | [Astro](https://astro.build) 7（静态输出） |
| 交互 | [SolidJS](https://www.solidjs.com)（`@astrojs/solid-js` 岛屿） |
| 内容 | Astro Content Collections（Markdown / MDX） |
| 代码高亮 | [astro-expressive-code](https://expressive-code.com/)（构建时）；highlight.js（写作台预览） |
| 数学公式 | remark-math + rehype-katex（构建时）；marked-katex-extension（写作台预览） |
| 写作台 | [marked](https://marked.js.org/) + DOMPurify（仅 `/editor/` 加载） |
| 图表 | mermaid、@antv/infographic（浏览器端按需加载） |
| 订阅 / 地图 | `@astrojs/rss`、`@astrojs/sitemap` |
| 语言 | TypeScript（strict） |
| 工程化 | pnpm、Prettier（含 `prettier-plugin-astro`）、`astro check`、GitHub Actions |

## 快速开始

环境要求：**Node.js >= 22.23.4**、**pnpm >= 7.1**（版本见 `.nvmrc` 与 `package.json` 的 `engines`）。

```bash
# 安装依赖
pnpm install

# 启动开发服务器（默认 http://localhost:4321/Melancholy/，与 SITE.base 对应）
pnpm dev

# 类型与模板检查 + 生产构建 + 本地预览
pnpm check
pnpm build
pnpm preview
```

构建产物在 `dist/`：只有静态 HTML、带哈希的 `_astro/*` 资源与从 `public/` 原样拷贝的文件。

## 项目结构

```text
.
├── .github/                  # CI、GitHub Pages 部署工作流与协作模板
├── public/                   # 静态资源：头像、favicon、封面、字体、robots.txt
├── scripts/
│   ├── gen-assets.mjs        # 生成演示用 SVG 资产（头像、图标、封面）
│   └── subset-font.py        # 按实际用字子集化标题字体
├── src/
│   ├── components/
│   │   ├── astro/            # 静态 Astro 组件（Footer、Icon）
│   │   └── solid/            # SolidJS 交互岛屿（导航、搜索、写作台等）
│   ├── content/
│   │   ├── blogs/            # 文章：功能一览、Markdown 指南、配置与部署指南
│   │   ├── interests/        # 拾趣：设备、书影、歌单、游戏示例
│   │   └── pages/about.md    # 关于页
│   ├── data/                 # 结构化数据：项目、友链
│   ├── layouts/BaseLayout.astro  # 全站布局、SEO 与防闪烁脚本
│   ├── lib/                  # 文章查询、日期字数、图标、frontmatter 与 Markdown 预处理
│   ├── editor/               # 写作台页面（EDITOR.enabled 时注入 /editor 路由）
│   ├── pages/                # 路由页面、原文 .md 端点、RSS 与搜索索引
│   ├── styles/               # global.css、prose.css、studio.css
│   ├── config.ts             # 站点身份、导航、配色与功能开关
│   └── content.config.ts     # 内容集合 Schema
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

## 写文章

在 `src/content/blogs/` 下新建 `.md` 文件，**文件名即文章 slug**（例如 `hello.md` 对应 `/blogs/hello/`）。也可以打开 `/editor/` 用写作台书写、实时预览后下载 `.md` 放进来。

Frontmatter 字段：

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | :---: | :---: | --- |
| `title` | string | 是 | — | 文章标题 |
| `description` | string | 否 | `''` | 摘要，用于列表、SEO、RSS 与搜索 |
| `pubDate` | date | 是 | — | 发布日期，如 `2026-12-21` |
| `lastModDate` | date | 否 | 同 `pubDate` | 最后更新日期 |
| `category` | string \| string[] | 否 | `随笔` | 分类；`技术/前端` 与 `[技术, 前端]` 等价，支持多级 |
| `tags` | string[] | 否 | `[]` | 标签 |
| `cover` | string | 否 | — | 封面路径，如 `/covers/markdown.svg` |
| `coverAlt` | string | 否 | — | 封面替代文本 |
| `draft` | boolean | 否 | `false` | 草稿不进入列表、RSS、搜索与构建路由 |
| `toc` | boolean | 否 | `true` | 是否在文章页显示目录 |
| `pinned` | boolean \| number | 否 | `false` | `true` 置顶；数字权重越大越靠前 |

```markdown
---
title: 文章标题
description: 一句话摘要
pubDate: 2026-12-21
category: [技术, 前端]
tags: [Astro, SolidJS]
cover: /covers/default.svg
---

正文从二级标题开始……
```

正文支持 GFM、`$...$` / `$$...$$` 数学公式、代码高亮、Mermaid / Infographic、提醒块、折叠块、标签卡、练习题、音视频与封面卡片墙等，完整写法与示例见站内文章 [Markdown 写作指南](./src/content/blogs/markdown-guide.md)。

其他内容：

- `src/content/interests/*.md`：拾趣条目，字段 `title`、`description`、`order`（排序，越小越靠前，默认 99）
- `src/content/pages/about.md`：关于页，字段 `title`、`subtitle`
- `src/data/projects.ts`：项目页分组与卡片
- `src/data/friends.ts`：友链分组、卡片与申请模板文字
- `public/avatar.svg`、`public/favicon.svg`、`public/covers/`：头像、站点图标与封面

## 配置说明

站点身份、导航、配色与功能开关集中在 [`src/config.ts`](./src/config.ts)：

| 导出 | 作用 |
| --- | --- |
| `SITE` | 站点完整地址（`website`，含子路径）、部署子路径（`base`，当前 `/Melancholy/`）、标题、品牌名、描述、作者、展示名、语言、默认分享图 |
| `AUTHOR_LINKS` | 首页与友链页展示的社交链接（GitHub、邮箱、RSS 等） |
| `MORE_LINKS` / `NAV_ITEMS` | 顶栏主导航与「更多」面板 |
| `ACCENT_PALETTES` | 五套点缀配色，与 `global.css` 中 `[data-accent-palette]` 一一对应 |
| `PROFILE` | 个性签名、MBTI、头像与拾趣分类图标映射 |
| `FOOTER` | 页脚开关、分隔符与分组自定义（支持 `{year}` `{name}` `{title}` `{author}` 占位符） |
| `SITE_FEATURES` | 列表分页大小（`pageSize`）与首页近期文稿条数（`recentWriting`） |
| `EDITOR` | 写作台开关（`enabled`）：设为 `false` 后不构建 `/editor/` 页面，并隐藏「更多」面板与文章页的写作台入口 |
| `MARKDOWN_FEATURES` | 正文语法逐项开关（GFM、公式、图表、提醒块、练习题、卡片墙等） |
| `CONTENT_LICENSE` | 文章页版权卡展示的协议名称与链接（默认 CC BY-NC-SA 4.0） |
| `COMMENTS` | Giscus 评论配置（默认关闭） |
| `ANNOUNCEMENT` | 顶部公告（可按 `id` 关闭） |
| `ANALYTICS` | Umami 统计配置（默认关闭） |

站内根路径通过 `withBase()` 自动补上 `SITE.base`，正文 Markdown 里的站内链接与图片由构建插件统一处理；改仓库名或换域名时同步修改 `SITE.website` 与 `SITE.base`（两者路径一致）即可，RSS、搜索索引、canonical 与 sitemap 会一起更新。

配置的详细字段、Giscus 与 Umami 开启步骤见站内文章 [配置与部署指南](./src/content/blogs/configuration-guide.md)。

## 上线前替换清单

当前仓库的站点身份与仓库地址已按 `Melancholy` / `Ternitro` 填好；如果改仓库名、换账号或搭建自己的站点，请替换：

- [x] `src/config.ts`：`SITE.website`（`https://ternitro.github.io/Melancholy/`）、`SITE.base`（`/Melancholy/`）、`title` / `brand` / `author` / `displayName`（均为 `Melancholy`）
- [x] `src/config.ts`：`AUTHOR_LINKS` 已填 GitHub `Ternitro`、邮箱 `iiieta@qq.com`；按需修改 `PROFILE`、`ANNOUNCEMENT`
- [x] `package.json`、`CONTRIBUTING.md` 与 `.github/ISSUE_TEMPLATE/config.yml` 中的仓库地址（`Ternitro/Melancholy`）
- [ ] `src/content/blogs/` 里的三篇示例文稿（不需要可直接删除）、`src/content/interests/` 示例、`src/content/pages/about.md`
- [ ] `src/config.ts` 的 `EDITOR.enabled`：对外上线且不想公开写作台时设为 `false`（页面、sitemap 与入口一并移除）
- [ ] `src/data/projects.ts`、`src/data/friends.ts` 中的示例数据
- [ ] `public/avatar.svg`、`public/favicon.svg`、`public/covers/` 中的演示素材；换成自己的图片后，把 `PROFILE.avatar` 改成对应路径
- [ ] `LICENSE` 中的版权人（当前为 `Melancholy contributors`）
- [ ] 如修改仓库名、GitHub 用户名或绑定自定义域名，同步修改 `SITE.website` 与 `SITE.base` 后重新部署

> `pnpm assets:generate` 会重新生成演示用 SVG 资产并覆盖同名文件，替换过自己的素材后不要再运行。

## 同步上游更新

主题后续的修复和新增功能会按版本发布，升级内容写在 [CHANGELOG.md](./CHANGELOG.md) 里。更新时只覆盖主题文件，保留自己的文章和配置即可：

| 类型 | 路径 | 更新方式 |
| --- | --- | --- |
| 主题文件 | `src/components/`、`src/layouts/`、`src/lib/`、`src/editor/`、`scripts/` | 直接用新版本覆盖 |
| 个人内容 | `src/content/`、`src/data/`、`public/`、`src/config.ts`、`LICENSE` | 保留自己的，不要覆盖 |
| 需要对照合并 | `src/config.ts`、`src/styles/`、`README.md`、`package.json` | 看 CHANGELOG 的升级说明手动合并 |

最简单的更新步骤：

1. 下载上游新版本
2. 把「主题文件」几个目录复制到自己的项目里覆盖
3. 自己的文章、图片和 `src/config.ts` 不用动
4. 运行 `pnpm install && pnpm check && pnpm build`，有报错就按提示和 CHANGELOG 补一下配置

用 git 的话可以这样同步（fork 的仓库有共同历史，最省事）：

```bash
git remote add upstream git@github.com:Ternitro/Melancholy.git
git fetch upstream --tags
git checkout -b sync/v1.1.0
git merge v1.1.0
```

用 GitHub 的「Use this template」创建的仓库没有共同历史，不能直接 merge，请用上面的目录覆盖方式，或者只替换主题目录：

```bash
git fetch upstream --tags
git checkout v1.1.0 -- src/components src/layouts src/lib src/editor scripts
```

> `src/config.ts` 里既有自己的站点设置，也有主题开关，更新时以自己的内容为准，只补上 CHANGELOG 里标注的新字段。

## 部署

项目构建后是纯静态文件（`dist/`），任何静态托管平台都可以部署。当前已按 GitHub Pages 项目页配置好：

| 配置项 | 当前值 |
| --- | --- |
| GitHub 仓库 | `Ternitro/Melancholy` |
| Pages 地址 | `https://ternitro.github.io/Melancholy/` |
| `SITE.website` | `https://ternitro.github.io/Melancholy/` |
| `SITE.base` | `/Melancholy/` |

### GitHub Pages

仓库内置 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)：推送到 `main` 后自动安装依赖、构建并发布到 GitHub Pages。

1. 在 GitHub 新建公开仓库 `Melancholy`（不要勾选初始化 README），把本仓库代码推送到 `main`
2. 打开仓库 **Settings → Pages**，将 **Source** 设为 **GitHub Actions**
3. 等待 **Deploy to GitHub Pages** workflow 完成，访问 `https://ternitro.github.io/Melancholy/`

GitHub Pages 地址规则（`<username>` 为 GitHub 用户名；项目页路径与仓库名大小写一致）：

- **项目页**：仓库名为 `<仓库名>` → `https://<username>.github.io/<仓库名>/`，此时 `SITE.base = '/<仓库名>/'`
- **用户站**：仓库名为 `<username>.github.io` → `https://<username>.github.io/`，此时 `SITE.base = '/'`
- **自定义域名或根路径托管**：`SITE.base = '/'`，`SITE.website` 填最终域名（结尾带 `/`）

站内链接、正文 Markdown 里的站内路径、RSS、搜索索引、canonical 与 sitemap 都会跟随 `SITE.base` 自动加前缀；改仓库名或换域名时，只需同步修改 `SITE.website` 与 `SITE.base`（两者路径保持一致）。

如果打算让其他人在 GitHub 上直接复用本仓库，可在仓库 **Settings → General → Template repository** 勾选模板仓库。

### 服务器部署：直接拉取构建产物分支

每次推送到 `main`，[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) 构建完成后，除了发布到 GitHub Pages，还会把 `dist/` 里的网站文件推送到 **`gh-pages`** 分支（文件直接位于分支根目录，并附带 `.nojekyll`），不包含源码。

服务器或宝塔面板可以只拉这个分支：

```bash
# 首次拉取
git clone -b gh-pages --depth 1 git@github.com:Ternitro/Melancholy.git site

# 后续更新
cd site
git pull --ff-only origin gh-pages
```

把 Web 服务器的站点根目录指向 `site/` 即可。该分支每次由工作流自动提交构建产物，不会把源码和文章文件带进去。

> 工作流需要向仓库写入分支，已声明 `permissions.contents: write`；如果 Actions 推送时提示权限不足，请到仓库 **Settings → Actions → General → Workflow permissions** 选择 **Read and write permissions**。

### Vercel / Netlify / Cloudflare Pages

三个平台都可以直接导入仓库，使用以下配置：

| 配置项 | 值 |
| --- | --- |
| 构建命令 | `pnpm build` |
| 输出目录 | `dist` |
| Node 版本 | `22`（与 `.nvmrc` 一致） |
| 包管理器 | pnpm（版本由 `package.json` 的 `packageManager` 指定） |

- **Vercel**：导入仓库后通常会识别为 Astro；未识别时手动填写上表
- **Netlify**：Build command 填 `pnpm build`，Publish directory 填 `dist`，环境变量设置 `NODE_VERSION=22`
- **Cloudflare Pages**：Framework preset 选 Astro 或手动填写，Node 版本设为 `22`

> 这些平台按根路径托管：迁移时把 `SITE.base` 改为 `'/'`，`SITE.website` 改为平台分配的最终域名（结尾带 `/`）并重新部署，否则资源会继续指向 `/Melancholy/...`。

### 持续集成

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) 在推送到 `main` 与 Pull Request 时执行格式检查、类型 / 模板检查与构建：

```bash
pnpm format:check
pnpm check
pnpm build
```

## 可用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动开发服务器 |
| `pnpm build` | 生产构建，输出到 `dist/` |
| `pnpm preview` | 本地预览构建产物 |
| `pnpm check` | Astro / TypeScript 类型与模板检查 |
| `pnpm format` | 用 Prettier 格式化全部代码 |
| `pnpm format:check` | 检查格式是否符合规范（CI 使用） |
| `pnpm assets:generate` | 重新生成演示用 SVG 资产（会覆盖同名文件） |
| `pnpm fonts:subset` | 按 `src/` 实际用字重新子集化标题字体（需 `fonttools`、`brotli`） |

## 协议与许可

本项目采用**代码与内容分开授权**的方式：

| 范围 | 许可 | 说明 |
| --- | --- | --- |
| 源代码（组件、页面、样式、脚本、配置文件、工作流等） | [MIT License](./LICENSE) | 可以自由使用、修改、分发、商用与闭源，只需保留版权声明与许可声明 |
| 模板自带的示例文稿、封面、头像、图标等演示素材（`src/content/`、`public/` 下的演示文件） | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) | 署名、非商业性使用、相同方式共享；站内文章页版权卡默认展示此协议 |

需要注意：

1. **MIT** 只约束代码。你可以用这套主题搭建个人或商业站点、修改任意源码，不需要开源自己的文章或站点。
2. **演示内容**（三篇示例文章、示例拾趣、演示封面与头像等）默认按 CC BY-NC-SA 4.0 提供：直接转载或改编这些内容需要署名、非商业并同样共享。替换成自己写的内容后，新内容的授权由你自行决定。
3. 站内文章页展示的内容协议由 `src/config.ts` 的 `CONTENT_LICENSE` 控制，可以改成你需要的协议（如 CC BY 4.0、保留所有权利等）；修改它不会改变仓库本身的授权。
4. 字体文件（Inter、Maple Mono、Source Han Serif CN）以 SIL Open Font License 1.1 分发；`@antv/infographic`、Astro、SolidJS、KaTeX、marked、DOMPurify、highlight.js、mermaid 等第三方依赖保留各自许可证，详情见对应依赖包内的 LICENSE 文件。
5. 设计致敬 [YuBlog](https://github.com/wutongyuonce/YuBlog)；如果你的站点基于本模板搭建，欢迎在页脚或 README 中保留一句致谢，但不是强制要求（MIT 协议本身不要求）。

## 参与贡献

欢迎提交 Issue 与 Pull Request。开始之前请阅读：

- [CONTRIBUTING.md](./CONTRIBUTING.md) —— 开发流程、提交规范与 PR 要求
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) —— 社区行为准则
- [SECURITY.md](./SECURITY.md) —— 安全问题报告方式

## 致谢

- 设计致敬 [YuBlog](https://github.com/wutongyuonce/YuBlog)
- 构建于 [Astro](https://astro.build) 与 [SolidJS](https://www.solidjs.com)
