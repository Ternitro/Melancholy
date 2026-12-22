---
title: 配置与部署指南
description: 从模板变成自己的博客：站点身份、导航、配色、页脚、评论、公告、统计、内容集合与演示资产，以及部署到 GitHub Pages 等静态托管的步骤。
pubDate: 2026-12-19
category: [指南, 配置]
tags: [配置, 部署, GitHub Pages, 教程]
cover: /covers/deploy.svg
coverAlt: 配置与部署指南封面
toc: true
---

模板默认自带一套演示数据，先跑起来，再按这篇文稿逐项替换成自己的内容。当前模板已按 GitHub Pages 项目页完成配置：

| 项目 | 当前值 |
| :--- | :--- |
| 仓库 | `https://github.com/Ternitro/Melancholy` |
| 站点地址 | `https://ternitro.github.io/Melancholy/` |
| `SITE.base` | `/Melancholy/` |

## 本地运行

环境要求：**Node.js >= 22.23.4**、**pnpm >= 7.1**（版本见 `.nvmrc` 与 `package.json` 的 `engines`）。

```bash
# 安装依赖
pnpm install

# 启动开发服务器（默认 http://localhost:4321/Melancholy/）
pnpm dev

# 类型与模板检查 + 生产构建 + 本地预览
pnpm check
pnpm build
pnpm preview
```

地址带有 `/Melancholy/` 前缀，因为开发服务器与预览服务器都沿用了 `SITE.base`；直接访问 `http://localhost:4321/` 会 404。若改成根路径部署（`SITE.base = '/'`），地址就是 `http://localhost:4321/`。

`pnpm build` 的产物在 `dist/`，里面只有静态 HTML、带哈希的 `_astro/*` 资源与从 `public/` 原样拷贝的文件，没有服务端代码。

## 站点身份：src/config.ts

站点可配置项集中在 `src/config.ts`，改完后重启 `pnpm dev` 或重新构建。

### `SITE`

| 字段 | 说明 |
| :--- | :--- |
| `website` | 站点完整地址（含子路径），结尾带 `/`，用于 canonical、RSS、sitemap 与文章永久链接 |
| `base` | 部署子路径，与 `website` 的路径部分一致：GitHub Pages 项目页为 `/Melancholy/`，用户站或自定义域名填 `/` |
| `title` | 浏览器标题与 RSS 标题 |
| `brand` | 顶栏显示的品牌名，首页也有一个仅供读屏的 `<h1>` |
| `description` | 站点描述，用于 SEO 与默认摘要 |
| `author` | 作者名，写入 `meta author` 与页脚占位符 `{author}` |
| `displayName` | 中文展示名，用于首页名片、版权卡、页脚 `{name}` |
| `lang` | 页面 `<html lang>` 与 RSS 语言，如 `zh-CN` |
| `ogImage` | 默认分享图路径 |

`src/config.ts` 同时导出三个子路径工具函数，站内根路径一律经过 `withBase()` 处理，所以改动 `SITE.base` 时全站链接会一起跟随：

| 函数 | 作用 |
| :--- | :--- |
| `withBase(path)` | 给站内根路径加子路径前缀，如 `withBase('/blogs/')` → `/Melancholy/blogs/`；外链、锚点、已带前缀的路径原样返回 |
| `stripBase(pathname)` | 去掉前缀，用于导航高亮等按站内路径判断的逻辑 |
| `absoluteUrl(path)` | 拼成绝对地址，用于 canonical、Open Graph 与文章永久链接 |

Markdown 正文里直接写 `/blogs/xxx/`、`/covers/default.svg` 这类根路径即可，构建时 `rehypeBaseLinks` 会自动补前缀，不必手写 `/Melancholy/`。

### 社交链接、导航与「更多」面板

```ts
export const AUTHOR_LINKS: AuthorLink[] = [
  { label: 'GitHub', href: 'https://github.com/Ternitro', icon: 'github' },
  { label: '邮箱', href: 'mailto:iiieta@qq.com', icon: 'mail' },
  { label: 'RSS', href: withBase('/rss.xml'), icon: 'rss' },
]
```

- `AUTHOR_LINKS`：首页名片与友链页使用的链接，`icon` 必须是 `IconName` 里已有的图标名（如 `github`、`mail`、`rss`、`bilibili`）
- `MORE_LINKS`：「更多」面板里的卡片入口（关于、项目、友链，以及由 `EDITOR.enabled` 控制的写作台）
- `NAV_ITEMS`：顶栏主导航；`key` 与 `dropdown` 决定面板装配方式，一般只改 `label` 与排序

### 页脚 `FOOTER`

`items` 的每一项是一个「组」，组内片段以空格连接，组与组之间用 `separator` 分隔。文本片段支持 `{year}`、`{name}`、`{title}`、`{author}` 占位符，链接片段写 `label` 与 `href`；`external` 可强制新窗口打开（http 链接默认就是外部链接）。设为 `enabled: false` 可隐藏整个页脚。

```ts
items: [
  [{ text: '© {year}', muted: true }, { label: '{name}', href: withBase('/') }],
  [{ label: '备案号', href: 'https://beian.miit.gov.cn/' }, { label: 'RSS', href: withBase('/rss.xml') }],
]
```

### 个人资料 `PROFILE`

| 字段 | 说明 |
| :--- | :--- |
| `motto` | 首页个性签名 |
| `mbti` | 首页名称旁的小标签 |
| `avatar` | 头像路径，默认 `/avatar.svg`；换成自己的图片后改成对应路径（如 `/avatar.jpg`） |
| `interestIcons` | 拾趣分类图标映射，键是 `src/content/interests/` 下的文件名，值是 `IconName` |

### 配色与内容协议

- `ACCENT_PALETTES`：五套点缀配色（原粉、紫罗兰、深紫、雾蓝、松绿），`id` 与 `global.css` 里的 `[data-accent-palette]` 一一对应；增删配色时两边要同步
- `CONTENT_LICENSE`：文章页版权卡展示的协议名称与链接，默认 CC BY-NC-SA 4.0
- `SITE_FEATURES.pageSize`：文稿列表与标签页每页篇数，默认 `8`
- `SITE_FEATURES.recentWriting`：首页「近期笔墨」显示条数，默认 `5`

## 功能开关

### 正文语法 `MARKDOWN_FEATURES`

每一项都可设为 `false` 单独关闭，写作台预览会同步生效：

| 键 | 控制内容 |
| :--- | :--- |
| `gfm` | 表格、任务清单、删除线、自动链接 |
| `codeHighlight` | 代码块高亮（Expressive Code） |
| `math` | 数学公式（remark-math + rehype-katex） |
| `mermaid` / `infographic` | 代码块图表（浏览器端按需加载） |
| `linkCard` | 独行链接预览卡片与 `{% links %}` 卡片 |
| `note` / `folding` / `tabs` | 提醒块 `:::`、折叠块 `+++`、标签卡 `;;;` |
| `textEffects` | 下划线、高亮、上下标与 `[文字]{.class}` |
| `hidden` | `!!隐藏文字!!` 与 `{.blur}` |
| `ruby` | 注音 `{汉字^注音}` 与着重点 |
| `quiz` | 单选 / 多选 / 判断 / 填空题 |
| `media` | `{% media audio/video %}` 音视频 |
| `showcase` | `{% showcase %}` 封面卡片墙 |

### 写作台 `EDITOR`

`enabled` 默认 `true`，构建时会生成 `/editor/` 页面。设为 `false` 后不注入该路由（`dist/editor/` 与 sitemap 里都不会出现），同时隐藏「更多」面板的写作台入口和文章页的「写作台打开」按钮；写作台是纯前端工具，本身不写服务器，按需决定是否对外公开即可。

### 公告 `ANNOUNCEMENT`

显示在所有页面顶部，读者关闭后按 `id` 记在浏览器本地，不再显示同一条公告。换一条新公告时记得改 `id`；不需要时把 `enabled` 设为 `false`。

### 评论 `COMMENTS`（Giscus）

默认关闭。开启步骤：

1. 准备一个公开的 GitHub 仓库，在仓库 **Settings → General → Features** 里勾选 **Discussions**
2. 打开 [giscus.app/zh-CN](https://giscus.app/zh-CN)，依次填写仓库名并授权 Giscus App，选择 Discussion 分类
3. 把页面生成的 `data-repo`、`data-repo-id`、`data-category`、`data-category-id` 填进 `COMMENTS`，并将 `enabled` 设为 `true`

其余字段（`mapping`、`strict`、`reactionsEnabled`、`inputPosition`、`lang`、`themeLight`、`themeDark`）按需调整即可。

### 统计 `ANALYTICS.umami`

默认关闭。填入 `scriptUrl` 与 `websiteId` 并把 `enabled` 设为 `true`；自建实例再填 `hostUrl`，需要限制统计域名时填 `domains`（逗号分隔）。开启后脚本写入所有页面的 `<head>`。

## 内容与数据

### 文章 `src/content/blogs/*.md`

文件名即 slug，frontmatter 字段见 [Markdown 写作指南](/blogs/markdown-guide/)。模板里的三篇示例文稿可以直接删除或改写。

### 拾趣 `src/content/interests/*.md`

字段 `title`、`description`、`order`（排序，越小越靠前，默认 99）。分类图标在 `PROFILE.interestIcons` 里按文件名映射；模板自带 `gear`、`media`、`music`、`game` 四个示例，可以按自己的想法增删文件并同步映射。

### 关于 `src/content/pages/about.md`

字段 `title`、`subtitle`，正文是「关于」页内容。

### 项目、友链与静态资源

- `src/data/projects.ts`：项目页的分组与卡片，追加对象即可
- `src/data/friends.ts`：友链分组、卡片与申请模板文字 `FRIEND_APPLY_INFO`
- `public/avatar.svg`、`public/favicon.svg`、`public/covers/`：头像、站点图标与封面，替换成自己的图片
- `public/fonts/`：站内字体；修改文案后可用 `pnpm fonts:subset` 按 `src/` 实际用字重新子集化标题字体（需要 `fonttools`、`brotli`）
- `pnpm assets:generate` 会重新生成演示用 SVG 资产并**覆盖同名文件**，替换过自己的素材后不要再运行

## 写作台

`pnpm dev` 或构建后打开 `withBase('/editor/')`（当前即 `/Melancholy/editor/`），可以在浏览器里写 Markdown、看实时预览、管理文章属性与多篇草稿。详细用法与快捷键见 [Markdown 写作指南](/blogs/markdown-guide/)。不想对外公开时，把 `src/config.ts` 的 `EDITOR.enabled` 设为 `false` 即可。

## 上线前替换清单

当前模板已按 Melancholy（仓库 `Ternitro/Melancholy`、站点 `https://ternitro.github.io/Melancholy/`）填好以下内容；若你要把它变成自己的博客，再逐项改掉：

- [x] `src/config.ts`：`SITE.website`、`base`、`title`、`brand`、`description`、`author`、`displayName`
- [x] `src/config.ts`：`AUTHOR_LINKS` 的 GitHub、邮箱与 RSS；`COMMENTS.repo`、`ANNOUNCEMENT.link`
- [x] `package.json` 的 `name`、`description`、`homepage`、`repository`、`bugs`，`CONTRIBUTING.md` 与 `.github/ISSUE_TEMPLATE/config.yml` 中的仓库地址
- [x] `src/content/pages/about.md`、`src/data/projects.ts`、`src/data/friends.ts` 的申请模板
- [ ] 若换成自己的仓库或用户名：同步改上表所有地址，以及 `src/config.ts` 的 `SITE.website` 与 `SITE.base`
- [ ] 不想对外公开写作台：把 `src/config.ts` 的 `EDITOR.enabled` 设为 `false`
- [ ] 三篇示例文稿（可删可改）、`src/content/interests/` 示例、友链示例卡片
- [ ] `public/avatar.svg`、`public/favicon.svg`、`public/covers/` 与 `public/fonts/` 中的素材
- [ ] `LICENSE` 中的版权人

## 部署到 GitHub Pages

仓库内置 `.github/workflows/deploy.yml`：推送到 `main` 后自动安装依赖、构建并发布到 GitHub Pages。模板已内置子路径支持，项目页与用户站都能直接用。

### 独立仓库部署步骤（当前配置）

1. 在 GitHub 新建一个公开仓库，仓库名为 `Melancholy`，**不要**勾选初始化 README、.gitignore 或 License，保持空仓库
2. 在本地模板项目里推送：

   ```bash
   git remote add origin https://github.com/Ternitro/Melancholy.git
   git push -u origin main
   ```

3. 打开仓库 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**
4. 等 **Deploy to GitHub Pages** workflow 跑完，访问 `https://ternitro.github.io/Melancholy/`

### GitHub Pages 地址规则

| 部署形态 | 仓库名 | 访问地址 | `SITE.website` | `SITE.base` |
| :--- | :--- | :--- | :--- | :--- |
| 项目页（当前） | 任意，如 `Melancholy` | `https://<用户名>.github.io/<仓库名>/` | `https://<用户名>.github.io/<仓库名>/` | `/<仓库名>/` |
| 用户站 | `<用户名>.github.io` | `https://<用户名>.github.io/` | `https://<用户名>.github.io/` | `/` |
| 自定义域名 | 任意 | `https://blog.example.com/` | `https://blog.example.com/` | `/` |

要点：

- `SITE.base` 必须与 `SITE.website` 的路径部分一致（都带首尾 `/`），改了一个就要同步改另一个
- 仓库名决定子路径。想换仓库名，先改这两项再推送
- 当前模板所有站内链接、`public/` 资产、Markdown 正文链接、RSS、sitemap、搜索索引与写作台预览都已按 `withBase()` 输出，不需要额外改页面代码
- 自定义域名绑定在 **Settings → Pages → Custom domain**；绑定后记得把 `SITE.website` 改成该域名、`SITE.base` 改成 `/`

### 其他静态托管

Vercel、Netlify、Cloudflare Pages 都可以直接导入仓库，构建配置一致：

| 配置项 | 值 |
| :--- | :--- |
| 构建命令 | `pnpm build` |
| 输出目录 | `dist` |
| Node 版本 | `22`（与 `.nvmrc` 的 `22.23.4` 一致） |
| 包管理器 | pnpm（版本由 `package.json` 的 `packageManager` 指定） |

- **Vercel**：导入仓库后框架会自动识别为 Astro；如未识别，手动填写上表即可
- **Netlify**：Build command 填 `pnpm build`，Publish directory 填 `dist`，在环境变量里设置 `NODE_VERSION=22`
- **Cloudflare Pages**：Framework preset 选 Astro 或手动填写构建命令 `pnpm build`、输出目录 `dist`，设置 Node 版本为 `22`

这些平台默认部署在域名根路径：除了把 `SITE.website` 改成最终域名，还要把 `SITE.base` 改成 `/`，否则资源会继续带 `/Melancholy/` 前缀而 404。

## 常见问题

**改完配置不生效？** `src/config.ts` 与 `MARKDOWN_FEATURES` 在构建时读取，修改后重启 `pnpm dev`；部署平台需要重新触发构建。

**草稿在哪里？** `draft: true` 的文章不会进入列表、RSS、搜索与构建路由；写作台草稿保存在浏览器 `localStorage`，换浏览器或清理站点数据会丢失。

**构建时卡在链接卡片？** 独行链接卡片会在构建时请求目标站点抓取 Open Graph 信息，元数据缓存在 `node_modules/.cache/melancholy-link-cards.json`（7 天）；网络不可用时自动降级，不会导致构建失败。

**想改协议？** 代码许可看根目录 `LICENSE`，文章内容协议改 `src/config.ts` 的 `CONTENT_LICENSE` 即可，详见根目录 `README.md` 的「协议与许可」一节。
