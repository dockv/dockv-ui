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

### 多语言（lang）

#### 看效果

点下面的按钮切换语言，标签和通知卡片关闭按钮的 `aria-label`、悬停提示会跟着变：

<LocaleDemo />

#### 使用方法

`lang` 写在任意一层容器或组件上即可；写在哪层，哪层下面的组件就用哪种语言。组件自己的 `lang` 优先于祖先。

```html
<html lang="zh-CN">
  <body>
    <dv-tag closable>标签</dv-tag>

    <div lang="en-US">
      <dv-tag closable>Tag</dv-tag>
    </div>

    <div lang="ja-JP">
      <dv-tag closable>タグ</dv-tag>
      <dv-tag lang="en-US" closable>Tag</dv-tag>
    </div>
  </body>
</html>
```

查找顺序：

1. 组件自己的 `lang`；
2. 最近的祖先 `lang`，一层层往上；
3. `body` / `html` 的 `lang`；
4. 都没有，使用默认语言（初始为内置 `zh-CN`）。

- 不读取 `localStorage`、cookie 或浏览器语言；要跟随浏览器语言，由业务代码自己写 `<html lang>`。
- `lang=""` 断开继承，直接回退默认语言；`auto`、空白或非法值也回退默认语言。
- 同一页面可混用多种语言，互不影响。
- 当前语言包还没加载好时，先用祖先链上最近可用的语言包，实在没有才用默认语言。例如 `<html lang="zh-CN"><div lang="en-US"><div lang="ja-JP">` 中，日文包加载完前先用英文显示，加载完自动切日文。

#### 语言包与切换

默认只有内置的 `zh-CN`，其他语言需要先注册：

```ts
import en_US from "dockv-ui/locales/en-US.json";
import { registerLocale } from "dockv-ui";

registerLocale("en-US", en_US);
```

官方语言包文件放在 `dist/locales/`，文件名用连字符：`zh-CN.json`、`en-US.json`、`ja-JP.json`。HTML `lang`、字符串标签和 API 参数都用连字符；只有 TS 变量名不能带 `-` 时才用 `zh_CN`。解析兼容大小写和下划线。

匹配顺序：精确匹配（`en-US`）→ 去掉最后一个子标签（`en-GB` → `en`）→ 同语言前缀（`en` → `en-US`）→ 默认语言。

运行时改 `lang` 即可切换，已渲染的组件会自动更新：

```ts
document.documentElement.lang = "ja-JP";
```

只切换局部时，改对应容器的 `lang`：

```ts
document.querySelector("#japanese-section")?.setAttribute("lang", "ja-JP");
```

默认语言初始为 `zh-CN`，也可以改：

```ts
import en_US from "dockv-ui/locales/en-US.json";
import { registerLocale, setDefaultLocale } from "dockv-ui";

registerLocale("en-US", en_US);
setDefaultLocale("en-US");
```

- 默认语言包必须同步可用且 key 完整，不能靠异步 loader，否则首屏会空白或闪烁。
- `setDefaultLocale()` 只改默认值，不会修改 DOM；没有 `lang` 的组件会使用新的默认语言。

#### 按需加载

```ts
import { registerLocaleLoader } from "dockv-ui";

registerLocaleLoader({
  "ja-JP": () => import("dockv-ui/locales/ja-JP.json"),
});
```

组件发现当前语言未注册但配置了 loader 时会自动加载：加载期间先用祖先链回退显示，加载完成自动切换，失败则给出警告并继续用回退语言。

#### 自定义与覆盖

可以覆盖官方包的个别文案，也可以只写部分 key：

```ts
import en_US from "dockv-ui/locales/en-US.json";
import { registerLocale } from "dockv-ui";

// 覆盖个别文案
registerLocale("en-US", { ...en_US, "tag.remove": "Dismiss" });

// 只写部分 key（非默认语言包）
registerLocale("ja-JP", { "tag.remove": "削除" });
```

完整性规则：

| 来源 | 是否必须完整 | 不完整时 |
|---|---|---|
| 内置/官方包 | 必须完整 | `pnpm build:locales` 构建前校验失败，阻断构建 |
| 默认兜底包 | 必须完整 | 注册或设为默认时拒绝 |
| 动态加载包（loader） | 可以缺 key | 缺的 key 回退默认包，并警告 |
| 同步自定义包（非默认） | 可以缺 key | 缺的 key 回退默认包，并警告 |

- 缺 key 时直接警告，不区分开发/生产环境；同一 `tag:key` 只警告一次。
- 非对象、非字符串、多余 key、占位符不一致属于结构错误，注册时抛出 `LocaleValidationError`，不会登记。

#### 书写方向

`getLocaleDirection(tag)` 返回 `"ltr"` 或 `"rtl"`，`LocaleController.dir` 使用它；方向跟随声明的 `lang`，不会因为语言包回退而改变。`tag`、`notification` 等需要方向的组件会设置内部 `dir`。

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

#### 使用方式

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
