---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: DockV UI
  text: 不挑框架！一个原生 Web 的 UI 组件库
  image: { src: "logo.png", alt: "" }
  tagline: 轻量、框架无关的原生 Web Components 组件库
  actions:
    - theme: brand
      text: 组件
      link: /components
---

<div class="home-badges" align="center">

[![](https://github.com/dockv/dockv-ui/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/dockv/dockv-ui/actions/workflows/deploy.yml) [![](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/dockv/dockv-ui/blob/main/LICENSE) [![](https://img.shields.io/github/discussions/dockv/dockv-ui?label=Discussions&color=green&logo=github&logoColor=white)](https://github.com/dockv/dockv-ui/discussions) [![](https://img.shields.io/github/issues/dockv/dockv-ui?label=Issues&color=red&logo=github&logoColor=white)](https://github.com/dockv/dockv-ui/issues) [![](https://img.shields.io/badge/GitHub-dockv%2Fdockv--ui-181717?logo=github&logoColor=white)](https://github.com/dockv/dockv-ui)

</div>

::: important 开发阶段说明

DockV UI 目前仍处于快速开发与验证迭代阶段，尚未发布正式 npm 包。

组件 API、设计令牌或构建流程可能频繁发生破坏性变更，请勿在生产环境中依赖。

如需提前体验，可从 [Releases](https://github.com/dockv/dockv-ui/releases) 下载构建包（`dockv-ui-<版本>.zip`，`preview` 为最新 main 预览构建），解压后得到 `dist` 目录，内含 ES Module、UMD 与 CSS 等产物，可按下方「构建产物」与 UMD 方式引入使用。

:::

## 开始使用

准备好开始使用 **DockV UI** 了吗？ 让我们快速的安装它吧！

::: code-group

```shell [pnpm]
pnpm add dockv-ui@latest
```

```shell [npm]
npm install dockv-ui@latest
```

```shell [bun]
bun install dockv-ui@latest
```

```shell [yarn]
yarn add dockv-ui@latest
```

:::

## 使用方式

### ES Module（推荐）

```typescript
import { Icon } from "dockv-ui";
import "dockv-ui/styles";
```

### UMD（通用兼容）

```html
<script src="dockv-ui.umd.js"></script>
<link rel="stylesheet" href="dockv-ui.css" />
<script>
  const icon = new DockvUI.Icon()
  document.body.appendChild(icon)
</script>
```

## 构建产物

| 格式      | 文件                  | 适用场景                      |
| --------- | --------------------- | ----------------------------- |
| ES Module | `dockv-ui.es.js`      | 现代打包工具（Vite、Webpack） |
| UMD       | `dockv-ui.umd.js`     | 传统项目、`<script>` 标签引入 |
| CSS       | `dockv-ui.css` | 所有场景都需要引入            |

## 浏览器支持

- ✅ Chrome / Chromium / Edge（最新 2 版）
- ✅ Firefox（最新 2 版）
- ✅ Safari（最新 2 版）
- ⚠️ Electron / Tauri / WebView（自动兼容）
- ❌ IE 及以下版本

<script setup>
import { VPTeamMembers } from 'vitepress/theme'

const members = [
  {
    avatar: 'https://avatars.githubusercontent.com/u/64683147?s=200&v=4',
    name: '是一只栗子啊',
    title: '',
    links: [
      { icon: 'github', link: 'https://github.com/chairowell' },
    ]
  },
  {
    avatar: 'https://avatars.githubusercontent.com/u/297214806?s=200&v=4',
    name: 'DockV',
    title: '',
    links: [
      { icon: 'github', link: 'https://github.com/dockv' },
    ]
  },
]
</script>

## Developer

<VPTeamMembers size="small" :members />
