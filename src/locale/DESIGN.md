# 多语言设计 locale design

## 目标

- **DOM 优先**：语言由组件自身或最近的祖先 `lang` 属性决定，跨 Shadow DOM 沿扁平树查找，查到 `body` / `html` 为止；不读 `localStorage`、cookie 或 `navigator.language`。
- **混合语言**：同一页面不同子树可以各自使用不同语言，每个组件独立解析所在子树的语言。
- **无 Provider**：不引入 JS SDK，不要求框架上下文，配置只靠 HTML 属性。
- **一个结构基准**：`MESSAGE_SCHEMA` 定义 key 与占位符，类型、运行时校验、构建校验都从它派生。
- **完整性分级**：内置包和默认兜底包必须 key 完整；动态加载包允许不完整，缺失 key 逐条回退默认包并警告。
- **按需加载**：未注册的语言包可由 loader 异步加载；加载期间按祖先语言链回退到最近可用的语言包，都不可用才用默认包，完成后自动重渲染。
- **可预测的更新**：只有实际生效的语言包变化、或同标签语言包被替换时才触发组件重渲染。
- **共享监听**：全库只使用一个模块级 `MutationObserver`，不为每个组件实例创建监听器。

## 目录结构

```
src/locale
├── dictionary.ts   # MESSAGE_SCHEMA / MessageKey / Messages / MessageArgs / validateLocale
├── index.ts        # 注册表、BCP47 解析、loader、t()、方向判断
├── controller.ts   # LocaleController + 共享 MutationObserver
├── lang/           # 语言包源目录（构建产物 dist/locales/）
│   ├── zh-CN.json  # 唯一打包进 UI 库的内置兜底包
│   ├── en-US.json
│   └── ja-JP.json
└── test/
    ├── index.test.ts
    └── controller.test.ts
```

- 语言包文件名使用 BCP47 连字符格式 `{BCP47}.json`（如 `zh-CN.json`），每个语言一个文件，放在独立目录 `src/locale/lang/`，构建时复制到 `dist/locales/`。
- **命名约定**：凡是语法允许连字符的地方一律使用 `zh-CN` 形式（语言包文件名、字符串语言标签、HTML `lang` 属性、`registerLocale` / `setDefaultLocale` / loader key、文档示例）；只有 TS 标识符等不能包含 `-` 的地方才用 `zh_CN`（如 `import zh_CN from "./lang/zh-CN.json"`）。
- **解析兼容**：变量/属性允许下划线写法 `zh_CN`；解析时统一把 `_` 转成 `-`，大小写不敏感，`zh_CN` 与 `zh-CN` 等价，内部规范化为 BCP47 标签（`zh-CN`）用于匹配与 `lang` 标注。
- `src/locale/index.ts` 只通过 `src/index.ts` 暴露面向消费方的 API；`subscribe`、`getLocaleRevision` 仅供 `controller.ts` 内部使用。

## 语言解析

### 查找边界与优先级

组件内部从自身开始，沿扁平树向上查找最近的 `lang` 属性：

```
组件自身 lang
  → 最近祖先 lang
  → ...
  → body lang
  → html lang
  → 默认语言包
```

- 组件自身 `lang` 优先于最近祖先的 `lang`；越靠近组件的属性权重越高。
- 查到 `body` 或 `html` 上的 `lang` 即结束；`html` 也未设置时使用默认语言包。
- **不做浏览器/系统语言兜底**：不读取 `navigator.language`、`localStorage`、cookie。系统语言属于业务逻辑，由使用方自行写入 `<html lang>`。
- Shadow DOM 中查找跨过 `shadowRoot.host` 继续向上，直到 `body` / `html`。
- `lang=""` 终止继承，直接回退默认语言包。
- `auto`、空白或非法标签按未命中处理，回退默认语言包；`auto` 不是语言配置值。
- 支持混合语言：父元素 `lang="zh-CN"`、子元素 `lang="ja-JP"` 时，两个子树内的组件分别使用各自语言，互不影响。

### 目标语言包不可用时的回退

目标语言包暂不可用（未注册、加载中或加载失败）时，不直接跳默认包，而是沿祖先语言链向下找最近可用的语言包，最后才回退默认语言包：

```
目标语言（自身/最近祖先 lang）
  → 更外层祖先 lang
  → ...
  → body lang
  → html lang
  → 默认语言包
```

示例：默认兜底 `zh-CN`（A），父元素 `lang="en-US"` 且已加载（B），子元素 `lang="ja-JP"` 正在加载（C）。

- 加载期间：子元素先用 B 渲染，不显示默认语言 A。
- 加载完成：子元素切换到 C 渲染。
- 只有 B 也不可用（未加载完或加载失败）时，才回退 A 显示。
- 未设置、`lang=""`、`auto` 或非法标签直接回退默认语言包，不参与祖先语言链回退。

### 解析流程

```mermaid
flowchart TD
    Start["组件挂载 / 祖先 lang 变化"] --> Find{"自身或最近祖先有 lang？"}
    Find -->|有| Requested["请求语言 = 最近 lang 值"]
    Find -->|无| Default["请求语言 = 默认语言"]
    Requested --> Available{"已注册语言包匹配？"}
    Default --> Available
    Available -->|有| Pack["渲染包 = 匹配包"]
    Available -->|无| Loader{"注册了 loader？"}
    Loader -->|有| Ensure["ensureLocale(tag)<br/>in-flight 去重"]
    Ensure --> Ancestor{"祖先语言链有可用语言包？"}
    Loader -->|无| Ancestor
    Ancestor -->|有| FallbackPack["渲染包 = 最近可用祖先包"]
    Ancestor -->|无| DefaultPack["渲染包 = 默认语言包"]
    FallbackPack --> Lookup["按 key 查表"]
    Pack --> Lookup
    DefaultPack --> Lookup
    Ensure -.->|包到达，通知订阅者| Rerender["组件重渲染"]
    Rerender --> Lookup
    Lookup --> InPack{"渲染包有该 key？"}
    InPack -->|有| Out["输出文案 + 占位符替换"]
    InPack -->|无| InDefault{"默认包有该 key？"}
    InDefault -->|有| OutDefault["输出默认语言文案 + 警告"]
    InDefault -->|无| OutKey["输出 key 本身 + 警告"]
```

虚线为异步路径：目标语言包未就绪时，先按祖先语言链回退到最近可用包，都不可用才用默认包渲染；注册完成后通知组件重渲染。

### 语言标签解析

`lookup()` 按以下顺序查找已注册语言包 / loader：

1. 归一化：去空白、下划线转连字符、大小写不敏感。
2. 精确匹配（`en-US`）。
3. 逐级去掉最后一个子标签（`en-GB` → `en`，`zh-Hans-CN` → `zh-Hans` → `zh`）。
4. 同语言前缀匹配（`en` → `en-US`，`zh-Hans-CN` → `zh-CN`）：标准 BCP47 lookup 不会做这一步，但 HTML 中 `lang="en"` / `lang="zh"` 很常见，需要命中区域包。同语言有多个区域包时优先默认语言，否则按注册顺序取第一个。
5. 回退默认语言包。

## 默认兜底语言

- 默认语言初始为 `zh-CN`，是唯一打包进 UI 库的语言包，模块初始化时同步登记；未设置 `lang` 时直接使用它。
- `setDefaultLocale(tag)` 可以把默认语言改为其他语言，但目标语言包必须**已同步可用**：要么内置打包，要么已通过 `registerLocale` 注册完成。
- 未同步注册的语言包不能被设为默认语言，`setDefaultLocale` 返回 `false` 并警告；不会触发异步加载或静默等待。
- 默认语言包是首屏渲染、祖先语言链也没有可用包时的最终兜底、以及缺失 key 的最终回退；如果依赖异步加载，会出现空白时间和闪烁。
- 默认语言包必须 key 完整；不完整的包不能成为默认语言。
- 默认语言决定三件事：没有 `lang` 时的显示语言、解析不到目标语言时的最终兜底、祖先语言链也没有可用包时的渲染包。
- `setDefaultLocale` 不会修改 DOM 属性；多语言站点需要同时设置 `<html lang="...">`。
- 运行时调用 `setDefaultLocale` 会通知已挂载组件重渲染。

## 语言包结构与完整性分级

- `MESSAGE_SCHEMA` 是唯一基准：每个 key 声明 `placeholders`。
- `MessageArgs<K>` 由 schema 派生：无占位符的 key 调用 `t()` 不接受第三个参数；有占位符的 key 必须传入对应字段。
- `validateLocale()` 放在 `dictionary.ts`，不依赖任何语言包：检查缺 key、多 key、非字符串、占位符集合是否一致。

完整性要求按语言包来源分级：

| 来源 | key 完整性 | 校验时机 | 失败行为 |
| --- | --- | --- | --- |
| 内置/官方包（`src/locale/lang/*.json`） | 必须完整 | 构建前 `scripts/build-locales.ts` 校验；内置 `zh-CN` 模块加载时自检 | 阻断构建 / 抛出 `LocaleValidationError` |
| 默认兜底包 | 必须完整 | `registerLocale` / `setDefaultLocale` | 拒绝注册，不改变默认语言 |
| 动态加载包（loader） | 允许不完整 | 运行时按 key 查表 | 缺失 key 逐条回退默认包，并 `console.warn` |
| 同步自定义包（`registerLocale`，非默认） | 允许缺 key | 运行时按 key 查表 | 缺失 key 逐条回退默认包，并 `console.warn` |

- 结构错误（非对象、非字符串、多余 key、占位符不一致）在注册时抛出 `LocaleValidationError`，语言包不会被登记。
- 缺 key 的警告不区分开发/生产环境，发现缺失就直接警告；同一 `tag:key` 只警告一次，避免重复刷屏。
- 内置 `zh-CN` 在模块加载时自检，结构不完整直接抛错，避免带着坏包运行。
- 同一标签重复注册会覆盖旧包，并通知已挂载组件重渲染。
- 消费方覆盖个别文案时，导入完整包后展开覆盖再注册即可：

```ts
import en_US from "dockv-ui/locales/en-US.json";

registerLocale("en-US", { ...en_US, "tag.remove": "Dismiss" });
```

## 按需加载

```ts
registerLocaleLoader({
  "ja-JP": () => import("dockv-ui/locales/ja-JP.json"),
});
```

- `ensureLocale(tag)` 复用同一标签的 in-flight Promise；失败后清除，下一次调用会重试。
- loader 匹配同样走 `lookup()`：请求 `ja-JP` 可以命中注册为 `ja` 的 loader，请求 `ja` 也可以命中注册为 `ja-JP` 的 loader。
- loader 返回值可以是文案对象，也可以是动态 `import()` 的模块命名空间（自动解包 `default`）。
- 加载期间按祖先语言链回退到最近可用的语言包渲染（例如父元素已加载的语言包），都不可用才用默认包；完成后通知组件重渲染。
- 加载失败由控制器 `console.warn`，不阻塞渲染，继续使用祖先链最近可用包或默认包。
- 动态加载包可以缺 key：缺 key 时逐条回退默认包，并给出警告。

## 控制器与 lang 监听

`LocaleController` 是组件侧唯一入口：

```ts
private _locale = new LocaleController(this);

// 渲染中
this._locale.t("tag.remove");
this._locale.locale; // 实际生效的语言标签，用于内部文本 lang 标注
this._locale.dir;    // 请求语言的书写方向 ltr / rtl
```

- 读取组件自身或最近祖先的 `lang`（跨 Shadow DOM / 扁平树），查到 `body` / `html` 为止。
- 自身 `lang` 优先；`lang=""` 终止继承并回到默认语言；`auto` 或非法值按未命中处理。
- 共享一个模块级 `MutationObserver`，只观察 `Document` / `ShadowRoot` 上的 `lang` 属性变更，不逐组件创建 observer。
- 每个 root 按控制器引用计数；控制器断开时递减，归零后通过 `disconnect()` + 重新 `observe()` 剩余 root 来移除，避免动态 ShadowRoot 泄漏。最后一个控制器断开时彻底 `disconnect()`。
- `refresh()` 在以下情况调用 `requestUpdate()`：
  1. 实际生效的语言标签变化；
  2. 当前生效语言包的注册版本号变化（同标签包被覆盖）；
  3. 书写方向 `dir` 变化。
- 语言包未注册但存在 loader 时，`refresh()` 触发 `ensureLocale()`，加载完成后由注册通知再次 `refresh()`。
- `dir` 按请求语言判断（`getLocaleDirection` 优先 `Intl.Locale.textInfo`，不可用时走内置 RTL 语言表），不随语言包回退改变，保证用户声明 `lang="ar"` 时布局方向正确。

## 使用

### 不使用多语言

库内置 `zh-CN` 并直接登记为语言包，不导入、不配置即可用；未设置 `lang` 时使用它。

### 使用多语言

```ts
import en_US from "dockv-ui/locales/en-US.json";
import { registerLocale, setDefaultLocale } from "dockv-ui";

registerLocale("en-US", en_US);
setDefaultLocale("en-US"); // 默认语言，也是解析不到目标语言时的兜底
```

- 多语言模式下需要的语言包都要显式注册；内置 `zh-CN` 可直接作为可选语言使用，也可以被 `registerLocale("zh-CN", ...)` 覆盖。
- 默认语言包必须同步可用且 key 完整；异步加载的包不能作为默认语言。
- `t(tag, key, values)` 是底层函数；组件内使用 `LocaleController.t(key, values)`，避免重复解析标签。
- `getEffectiveLocale(tag)` 返回实际生效的语言标签；`getLocaleDirection(tag)` 返回书写方向。

## 与旧设计的差异

| 旧设计 | 新设计 |
| --- | --- |
| 内置 `zh-CN` 不在注册表，`setDefaultLocale("zh-CN")` 永远失败 | 内置包直接登记，`isLocaleRegistered` / `setDefaultLocale` 行为一致 |
| 只做精确匹配，`lang="en"` 落回默认语言 | 精确 → 截断 → 同语言前缀 → 默认 |
| 同标签覆盖语言包不触发重渲染 | 注册版本号变化触发重渲染 |
| ShadowRoot 只增不减，动态卸载后泄漏 | root 引用计数，归零后重建 observer |
| 构建脚本只复制不校验 | 构建前按 `MESSAGE_SCHEMA` 校验全部 JSON |
| 占位符类型未约束 `t()` | `MessageArgs<K>` 约束参数表 |
| 无书写方向 | `getLocaleDirection` + `LocaleController.dir` |
| `subscribe` / `getLocaleRevision` 暴露到包根 | 收为内部 API，包根只保留消费方需要的接口 |
| 未设置 `lang` 时回退浏览器/系统语言 | 查到 `body` / `html` 为止，不读 `navigator.language` / `localStorage` / cookie |
| 所有语言包注册时都要求 key 完整 | 内置包与默认包必须完整；动态加载包允许缺 key，缺失时回退默认包并警告 |
| loader 未完成时直接回退默认包 | 先按祖先语言链回退最近可用包，祖先链都不可用才回默认包 |
