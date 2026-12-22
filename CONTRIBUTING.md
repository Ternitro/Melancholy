# 贡献指南

感谢你愿意为 Melancholy 做出改进。无论是报告问题、修正文案，还是提交新功能，都请先阅读以下约定。

## 行为准则

参与本项目即表示同意遵守 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

## 报告问题

- 提交前先搜索已有 Issue，避免重复
- 使用仓库提供的 Issue 模板，尽量写清：复现步骤、期望结果、实际结果、运行环境（Node / pnpm 版本、操作系统、浏览器）
- 涉及界面问题请附截图；涉及构建或运行时错误请附完整报错信息
- 安全相关问题请勿公开提交 Issue，按 [SECURITY.md](./SECURITY.md) 的方式私下报告

## 开发流程

```bash
# 1. 克隆并安装依赖
git clone https://github.com/Ternitro/Melancholy.git
cd melancholy
pnpm install

# 2. 从 main 创建分支
git switch -c feat/your-feature

# 3. 开发并验证
pnpm dev
pnpm format
pnpm check
pnpm build
```

提交 Pull Request 前，请确认以下检查全部通过：

```bash
pnpm format:check
pnpm check
pnpm build
```

## 提交信息

提交信息使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/v1.0.0/) 格式：

```text
<type>(<scope>): <简短描述>
```

常用 `type`：`feat`（新功能）、`fix`（修复）、`docs`（文档）、`style`（格式）、`refactor`（重构）、`perf`（性能）、`chore`（构建 / 依赖 / 配置）。示例：

```text
feat(search): 支持按标签过滤搜索结果
fix(search): 修复空关键词时的搜索结果
docs(readme): 补充 GitHub Pages 部署说明
```

## 代码规范

- 使用 TypeScript（`strict`）与 SolidJS / Astro 约定写法
- 代码格式由 Prettier 统一（无分号、单引号、行宽 120），提交前运行 `pnpm format`
- 组件放在 `src/components/solid/`（交互）或 `src/components/astro/`（静态），通用逻辑放在 `src/lib/`
- 站点文案、导航、配色等可配置项集中在 `src/config.ts`，避免散落在组件中
- 注释与用户可见文案使用中文；注释解释「为什么」而非复述代码
- 不要提交 `dist/`、`.astro/` 等本地生成文件

## Pull Request

- 一个 PR 只做一件事，保持改动聚焦
- 描述中说明：改了什么、为什么改、如何验证；界面改动请附前后对比截图
- 关联相关 Issue（如 `Closes #12`）
- 新增或修改行为时同步更新 `README.md` / `docs/` 中的说明
- 保持现有 UI 风格与无障碍体验（键盘操作、焦点管理、`prefers-reduced-motion`）

## 发布说明

版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)，变更记录在 [CHANGELOG.md](./CHANGELOG.md) 中维护。
