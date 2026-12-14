---
title: Global Config 全局配置
---

# Global Config 全局配置

全局配置通过**挂载在 HTML 属性**上生效，所有子组件自动继承。不需要引入 JS SDK，不需要 Provider 包裹。

> [!tip]
> - 每个组件都支持**独立配置**，组件属性的优先级高于全局配置
> - 全局配置对标的是「你想让整个应用统一某个行为」的场景

## 主题模式（theme-mode）

控制所有组件的浅色 / 暗色模式。

| 值 | 说明 |
|---|---|
| `auto` | 自动判断，优先级：localStorage > cookie > 浏览器/系统偏好（`prefers-color-scheme`）（默认） |
| `light` | 亮色模式 |
| `dark` | 暗色模式 |

### 使用方式

将 `theme-mode` 属性挂载在任意容器元素上，该容器内的所有 DockV 组件自动切换对应色值。

或使用 class 类名 `dockv-theme-mode-light` / `dockv-theme-mode-dark`

```html
<!-- 全局暗色 -->
<body theme-mode="dark">
  <dv-button>我是暗色风格</dv-button>

  <!-- 子树强制亮色（暗色应用中嵌入亮色组件） -->
  <dv-button theme-mode="light">我是亮色风格</dv-button>

  <!-- 子树恢复自动判断（不跟随上级 dark，重新走 auto 解析链） -->
  <div theme-mode="auto">
    <dv-button>跟随系统/缓存偏好</dv-button>
  </div>

  <div class="dockv-theme-mode-light">
    <dv-button>子组件会跟随父容器改变</dv-button>
  </div>
</body>
```

### 原理

组件内部通过 CSS 变量 `--dockv-color-*` 承载色值。色盘切换有两种触发方式：

- **属性选择器**：`[theme-mode="dark"]` — 用于显式指定的 `light` / `dark`
- **CSS class**：`.dockv-theme-mode-dark` / `.dockv-theme-mode-light` — 用于 `auto` 自动解析

```scss
body[theme-mode="dark"], .dockv-theme-mode-dark, :host([theme-mode="dark"]), :host .dockv-theme-dark {
  --dockv-red-0: 359,85%,23%;
  --dockv-red-1: 0,80%,31%;
}
```

组件自身**不写任何 theme-mode 判断逻辑**。

> [!tip] auto 的实现策略
> `auto` 解析结果通过 **CSS class** 挂载到 DOM 上（如 `.dockv-theme-mode-dark`），**不修改 `theme-mode` 属性本身**。这样既满足 CSS 选择器的触发需求，又保留了属性上的原始意图。后续 localStorage 切换时只需替换 class。
>
> CSS 自定义属性（`--dockv-*`）会沿 DOM 树向下继承，**穿透 Shadow DOM 边界**，因此在 `<body>` 上加一个 class 即可让所有子孙 Web Component 自动切换色盘，无需逐个组件处理。

---

## 国际化

### 语言（lang）

组件内置文案和无障碍标签会跟随最近的 `lang` 属性。`lang` 写在哪一层，哪一层下面的组件就用哪种语言；组件自己写 `lang` 时只影响它自己。

```html
<html lang="zh-CN">
  <body>
    <!-- 跟随 html 的中文 -->
    <dv-tag closable>标签</dv-tag>

    <!-- 整块切到英文 -->
    <div lang="en-US">
      <dv-tag closable>Tag</dv-tag>
    </div>

    <!-- 整块切到日文；组件自身 lang 再覆盖成英文 -->
    <div lang="ja-JP">
      <dv-tag closable>タグ</dv-tag>
      <dv-tag lang="en-US" closable>Tag</dv-tag>
    </div>
  </body>
</html>
```

上面每个 `<dv-tag closable>` 的关闭按钮，`aria-label` 和悬停提示会分别显示「移除标签」「Remove tag」「タグを削除」；通知组件关闭按钮的读屏文案也会跟随。

#### 组件怎么找语言

组件按下面的顺序找语言，找到就停：

1. 组件自己的 `lang`；
2. 最近一层祖先元素的 `lang`，一层层往上找；
3. `body` 或 `html` 上的 `lang`；
4. 都没有，使用默认语言（初始是内置的 `zh-CN`）。

- 不会读取 `localStorage`、cookie 或 `navigator.language`；想跟随浏览器语言，需要业务代码自己把结果写到 `<html lang>`。
- `lang=""` 表示这里断开继承，不再往上找，直接使用默认语言。
- `lang="auto"`、空白或写错的值当作没有设置，回退默认语言。
- 同一页面可以混用多种语言，父级和子级互不影响。
- 查找可以跨 Shadow DOM。

#### 语言包还没加载好时显示什么

如果当前语言包正在加载、未注册或加载失败，组件会先沿祖先链往上找最近一个已经可用的语言包，最后才使用默认语言。例如：

```html
<html lang="zh-CN">              <!-- 默认兜底：中文 -->
  <div lang="en-US">              <!-- 英文包已加载 -->
    <div lang="ja-JP">            <!-- 日文包正在加载 -->
      <dv-tag closable></dv-tag>  <!-- 先用英文显示，日文包到了再切日文 -->
    </div>
  </div>
</html>
```

- 加载期间先用 `en-US` 显示，不会先闪一下中文。
- 日文包加载完成后自动切换为日文。
- 如果 `en-US` 也没准备好，才使用默认的 `zh-CN`。
- 未设置、`lang=""`、`auto` 或非法值直接回退默认语言，不走祖先链回退。

解析结果只保存在组件内部，不会修改宿主上的 `lang`；组件生成的文本会带上实际生效的 `lang`，方便读屏器正确朗读。运行时修改自身或祖先的 `lang`，组件会自动重新渲染。

### 语言包

官方语言包在 `dist/locales/` 下，每个语言一个 JSON 文件，例如：

```
dist/locales/zh-CN.json
dist/locales/en-US.json
dist/locales/ja-JP.json
```

- 文件名使用 BCP47 连字符格式：`zh-CN.json`。
- HTML 的 `lang`、字符串语言标签、`registerLocale` / `setDefaultLocale` / loader key 都优先写连字符形式（`zh-CN`、`en-US`）。
- 只有 TS 变量名等不能包含 `-` 的地方才用下划线（`zh_CN`、`en_US`）。
- 解析时兼容下划线写法与大小写：`zh_CN` 等价于 `zh-CN`。
- 标签匹配顺序：精确匹配（`en-US`）→ 逐级去掉最后一个子标签（`en-GB` → `en`）→ 同语言前缀（`en` → `en-US`）→ 默认语言。同语言有多个区域包时优先默认语言。

#### 注册语言包

默认只内置 `zh-CN`，其他语言需要显式注册：

```ts
import en_US from "dockv-ui/locales/en-US.json";
import { registerLocale } from "dockv-ui";

registerLocale("en-US", en_US);
```

注册后，页面上写 `<html lang="en-US">` 或任意祖先 `lang="en-US"` 就会生效。

#### 默认语言

默认语言初始是内置的 `zh-CN`，也可以改成其他语言：

```ts
import en_US from "dockv-ui/locales/en-US.json";
import { registerLocale, setDefaultLocale } from "dockv-ui";

registerLocale("en-US", en_US);
setDefaultLocale("en-US");
```

- 默认语言包必须已经同步可用（内置打包或提前 `registerLocale`），不能靠异步 loader；否则首屏会空白或闪烁。
- 默认语言包必须包含全部 key，不完整的包不能成为默认语言。
- 未同步注册时调用 `setDefaultLocale()` 会返回 `false` 并给出警告。
- `setDefaultLocale()` 只改默认值，不会自动修改 DOM；没有写 `lang` 的组件会使用新的默认语言。若要整页切换，仍建议同步设置 `<html lang>`。
- 内置 `zh-CN` 可以直接 `setDefaultLocale("zh-CN")` 切回。

#### 动态切换语言

页面运行中直接改 `lang` 即可，已挂载的组件会自动重新渲染：

```ts
// 用户点击语言切换按钮时
document.documentElement.lang = "ja-JP";
```

前提是 `ja-JP` 已经注册，或者已经配置了按需加载 loader。只想切换某个区域时，也可以修改那个容器上的 `lang`：

```ts
document.querySelector("#japanese-section")?.setAttribute("lang", "ja-JP");
```

#### 按需加载语言包

语言包不在首屏加载时，可以注册 loader：

```ts
import { registerLocaleLoader } from "dockv-ui";

registerLocaleLoader({
  "ja-JP": () => import("dockv-ui/locales/ja-JP.json"),
});
```

组件发现当前语言没有注册但配置了 loader 时，会自动调用 `ensureLocale()` 加载：

- 加载期间先按祖先语言链回退显示，全部不可用才使用默认包。
- 加载完成后自动重新渲染为目标语言。
- 加载失败会给出警告，继续使用祖先链最近可用包或默认包。
- loader 匹配同样支持基础语言：请求 `ja` 可以命中注册为 `ja-JP` 的 loader，反过来也可以。

#### 自定义语言包 / 覆盖文案

可以基于官方包只改其中几条：

```ts
import en_US from "dockv-ui/locales/en-US.json";
import { registerLocale } from "dockv-ui";

registerLocale("en-US", {
  ...en_US,
  "tag.remove": "Dismiss",
});
```

也可以只写部分 key（非默认语言包）：

```ts
registerLocale("en-US", {
  "tag.remove": "Dismiss",
});
```

文案完整性规则：

| 来源 | 是否必须完整 | 不完整时 |
|---|---|---|
| 内置/官方包（`src/locale/lang/*.json`） | 必须完整 | `pnpm build:locales` 构建前校验失败，缺 key、多 key、占位符不一致、非字符串值都会阻断构建 |
| 默认兜底包 | 必须完整 | 注册或设为默认时拒绝 |
| 动态加载包（loader） | 可以缺 key | 缺失的 key 回退默认包，并给出警告 |
| 同步自定义包（`registerLocale`，非默认） | 可以缺 key | 缺失的 key 回退默认包，并给出警告 |

- 缺 key 时直接给出警告，不区分开发/生产环境；同一 `tag:key` 只警告一次。
- 非对象、非字符串、多余 key、占位符不一致属于结构错误，注册时抛出 `LocaleValidationError`，语言包不会被登记。
- 内置 `zh-CN` 在模块加载时自检，结构不完整直接抛错。

#### 书写方向

`getLocaleDirection(tag)` 根据声明的语言返回 `"ltr"` 或 `"rtl"`，`LocaleController.dir` 使用它；方向跟随声明的 `lang`，不会因为语言包回退而改变。`tag` 和 `notification` 等需要方向的组件会用它设置内部 `dir`。

### 时区（timezone）

控制日期/时间相关组件展示和计算所用的时区。

| 格式 | 示例 | 说明 |
|---|---|---|
| `auto` | — | 自动判断（默认值），优先级：localStorage > cookie > 浏览器/系统 |
| UTC 偏移 | `UTC+08:00`、`UTC-05:00` | 与 UTC 的偏移量 |
| IANA 时区 ID | `Asia/Shanghai`、`America/New_York` | 自动处理夏令时 |

> [!tip]
> - 推荐使用 IANA 时区 ID（如 `Asia/Shanghai`），它会自动计算夏令时偏移。
> - UTC 偏移写法（如 `UTC+08:00`）内部会尝试映射到 IANA ID，映射不存在时视为固定偏移。
> - `auto` 在子树局部覆盖上级时区时使用。

### 使用方式

```html
<!-- 全局北京时间 -->
<body timezone="Asia/Shanghai">
  <dv-date-picker></dv-date-picker>
</body>

<!-- 子树使用纽约时区 -->
<div timezone="America/New_York">
  <dv-date-picker></dv-date-picker>
</div>

<!-- 子树恢复自动判断 -->
<div timezone="auto">
  <dv-date-picker></dv-date-picker>
</div>
```

组件内部通过读取**最近祖先**的 `timezone` 属性决定时区。`auto` 的解析优先级与 `theme-mode` 相同（localStorage > cookie > 浏览器/系统），解析结果仅存在于组件内部，不回写 DOM。

---

## 设计思路

### 为什么用 HTML 属性而不是 JS API？

```
❌  JS API:  DockV.config({ theme: 'dark' })   → 需要引入额外的 JS，框架耦合
✅  HTML 属性: <body theme-mode="dark">        → 零侵入，原生 HTML，任何框架都能用
```

Web Components 的天生优势就是**靠近 DOM**。用 HTML 属性做全局配置，不需要 Provider Context、不需要 runtime config，组件自己通过属性选择器和祖先查询就能获取配置值。

### 优先级链

```
组件属性 > 最近祖先的 HTML 属性 > 默认值
```

示例:

```html
<body theme-mode="dark">
  <dv-button theme-mode="light">  ← 组件属性覆盖全局，这个按钮是亮色
  </dv-button>
  <dv-button>                     ← 没有组件属性，继承 body 的 dark
  </dv-button>
</body>
```

`theme-mode`、`lang`、`timezone` 适用相同优先级规则：越靠近组件的属性权重越高。

- `theme-mode`、`timezone` 支持 `auto`，可显式声明以解除上级约束、重新走自动判断。
- `lang` 是标准 HTML 属性，只按自身与最近祖先解析，查到 `body` / `html` 为止，不参与 `auto` 链，也不读取浏览器/系统语言。
- 目标语言包暂不可用时，沿祖先语言链回退到最近可用的语言包，最后才使用默认语言。

### `auto` 的通用解析规则

`auto` 仅适用于 `theme-mode` / `timezone`，是它们的**隐式默认值**，也支持显式声明。解析优先级统一为：

```
localStorage 中的 dockv-{key} 偏好
        ↓ 未找到
document.cookie 中的 dockv-{key}
        ↓ 未找到
浏览器/系统原生 API（prefers-color-scheme / Intl.DateTimeFormat）
```

`timezone` 的解析结果保持在组件内存中（纯读，不回写 DOM）。`theme-mode` 因 CSS 依赖，通过追加 `.dockv-theme-mode-dark` / `.dockv-theme-mode-light` class 触发色盘切换，不修改 `theme-mode` 属性本身。
