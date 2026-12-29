# DockV UI 组件开发规范模板（Agent 专用）

> 本文件是开发 DockV UI 组件的自包含规范：包含框架主要特点、组件编码规范、代码骨架与交付清单。开发任意新组件时，可直接把本文件交给 Agent 阅读执行，无需先通读全仓库。
>
> - **占位符约定**：`<name>` 替换为小写连字符组件名（如 `tag`），`<Name>` 替换为大驼峰类名（如 `Tag`），`<NAME>` 替换为全大写下划线常量前缀（如 `TAG`），`<中文名>` 替换为组件中文称谓（如 `标签`）。复制骨架后先全局替换占位符再补业务逻辑。
> - **适用边界**：本文件只管「框架认知 + 组件设计 + 编码实现 + 组件验证」。分支命名、Commit 信息格式、SemVer 版本号、CI 与 Git Hook 等仓库协作规则见本包根目录 `AGENTS.md`。
> - **跨项目移植**：若复用到其他同构 Lit 组件库，仅需替换标签/事件前缀 `dv-` 与样式/变量前缀 `dockv`（或 `dockv-ui`）。

---

## 一、框架主要特点（Framework Profile）

### 1. 基于 Lit 的 Web Components，不绑定任何使用框架

- **跨框架通用（Framework Agnostic）**：组件基于 Lit 构建为标准 Web Components（自定义标签 `dv-*`），可在 Vue、React、Angular 等主流框架乃至纯原生 HTML 中直接使用，不依赖任何框架的运行时、指令或组件包装器。
- **双产物分发**（详见 `design/DESIGN.md`）：
  - **ES Module（`dockv-ui.es.js`）**：外置 `lit` / `iconify`，供 npm 安装 + Vite/Webpack 等现代打包器使用（**注意**：当前为单文件整体产物且组件在顶层经 `@customElement` 注册，tree-shaking 效果受限，改进方向见 `ISSUES.md` 中标题为“「支持 tree-shaking」与实际产物不符”的条目）。
  - **UMD（`dockv-ui.umd.js`）**：自包含 `lit` / `iconify` 并挂载 `window.DockvUI`，配 `<link rel="stylesheet" href="dockv-ui.css">`，原生 HTML 用 `<script>` 标签即可开箱使用（无需打包器）。
- **对组件编码的约束**：
  - 只使用 Lit 与标准 DOM API，**禁止引入 Vue / React / Angular 专属依赖、指令或生命周期假设**。
  - 与外部宿主通信只走 Web 标准三件套：**HTML attribute / JS property（配置输入）、`<slot>`（内容投影）、标准 `CustomEvent`（事件输出）**。事件必须 `bubbles: true, composed: true` 且名称全小写（`dv-change`），保证 Vue `@dv-change`、原生 `addEventListener("dv-change")` 等都能收到。
  - 对外属性优先设计为 `string` / `number` / `boolean` 等可直接写在 HTML 标签上的类型；多词属性显式映射 kebab-case attribute，确保原生 HTML 用户不写 JS 也能配置组件。

### 2. 全局配置挂在 HTML 属性上：子组件自动继承，无需 JS SDK / Provider

全局配置通过**挂载在 HTML 属性**上生效，所有子组件自动继承；**不需要引入额外配置 JS SDK，也不需要 `<Provider>` 包裹组件**。支持就近局部覆盖（例如 `<body theme-mode="dark">` 中放一个 `<dv-button theme-mode="light">`）。注意当前 CSS 选择器落地的范围（细节见 `ISSUES.md` 中标题为“`theme-mode` 选择器只覆盖 `body` 与 `:host`，任意容器与 `html` 不生效”的条目）：`theme-mode` 属性选择器目前只匹配 `body` 与组件宿主 `:host`，因此子树覆盖请挂在 `body` 或 `dv-*` 宿主上（普通 `<div theme-mode="dark">` 挂属性暂不触发变量切换；后代容器局部覆盖用 `.dockv-theme-mode-dark` 类可生效）。

- **通用优先级**：`组件自身属性 > 最近祖先的 HTML 属性 > 默认值`（越靠近组件，属性权重越高）。支持 `auto` 的全局项可通过显式写 `auto` 解除上级约束、重新走自动判断。
- **三个全局配置项：契约与源码落地现状必须分清**（契约见 `docs/global-config.md`，切勿把仅定义在文档里的机制当成已有代码工具去调用）：
  - `lang`：**代码已完整落地**（`src/locale/` 的 `LocaleController`、字典与加载器）。
  - `theme-mode`：**CSS 切换层已落地**（`global.scss` / `palette.scss` 中的 `[theme-mode="..."]` 与 `.dockv-theme-mode-*` 选择器；注：`palette.scss` 亮暗块选择器对称，但 `global.scss` 暗色块同时漏写了 `body.dockv-theme-mode-dark` 与 `:host(.dockv-theme-mode-dark)` 两个自身 class 选择器、只写了后代形式 `body .dockv-theme-mode-dark` 与 `:host .dockv-theme-mode-dark`，给 `body` 直接挂 dark class 时 L2 功能色可能不切换，测试时优先用 `theme-mode="dark"` 属性验证）；但 **`auto` 的 JS 解析器（读 localStorage/cookie/matchMedia 并注入 class）目前仅在文档契约中定义，`src/` 内尚无实现**。
  - `timezone`：**目前仅有文档契约，`src/` 与 `scripts/` 内尚无解析实现**。涉及时区的组件不要假设仓库存在现成的 timezone 解析函数，开工前先与开发者确认实现方案。

  | 属性 | 合法取值与默认 | 解析与继承规则 |
  | --- | --- | --- |
  | `theme-mode` | `light` / `dark` / `auto`（默认 `auto`） | 组件样式只消费 token 即可随 CSS 属性选择器与 `.dockv-theme-mode-light/dark` class 自动切换。契约规定 `auto` 解析链：`localStorage`（`dockv-theme-mode`）→ cookie（`dockv-theme-mode`）→ `prefers-color-scheme`，且结果只追加 `.dockv-theme-mode-*` class、不改 `theme-mode` 属性本身（**注意：该 `auto` JS 解析链当前未在 `src/` 实现**）。 |
  | `lang` | BCP 47 语言标签（如 `zh-CN`、`en-US`），默认 `zh-CN` | 依次查：组件自身 `lang` → 最近祖先 `lang` → `body` / `html` 的 `lang` → 默认语言。`lang=""` 断开继承并回退默认语言。**不读 localStorage、cookie 或浏览器语言**。目标语言包未加载完成时，沿祖先链使用最近可用的语言包，加载完成后自动切换。 |
  | `timezone`（契约未落地） | IANA 时区 ID（推荐，如 `Asia/Shanghai`）、UTC 偏移（如 `UTC+08:00`）或 `auto`（默认） | 契约规定读取最近祖先的 `timezone` 属性，`auto` 解析链与 `theme-mode` 一致（系统 API 用 `Intl.DateTimeFormat`），解析结果**只存内存不回写 DOM**（**当前 `src/` 尚无对应解析代码**）。 |

- **对组件编码的约束**：
  - 主题切换逻辑**只交给 CSS token 层完成，组件渲染代码里不写 `if (themeMode === "dark")` 这类判断，也不自行写 `localStorage` / `matchMedia` 主题探测脚本**。`lang` 与 `dir` 统一通过 `LocaleController` 获取（见第 6 节）。
  - 组件样式通过 `var(--dockv-...)` 引用全局 token 即可自动响应局部容器上的 `theme-mode` 或 `.dockv-theme-mode-*` 覆盖，无需在 JS 中监听 `theme-mode` 属性。

### 3. 全套 CSS 色盘与分层 Token：改一处全局生效，可定制独立品牌组件包

- **三层 Token 架构（样式与逻辑分离）**：
  - **L1 基础色盘**（`src/styles/global/palette.scss`）：**16 个色相 × 10 个梯度（`0`–`9`）+ 黑白纯色**。存的是裸 `H,S%,L%` 三元组（如 `--dockv-blue-5: 216,100%,49%`），使用时必须用 `hsl()` 或 `hsla()` 包裹。另有特色扩展色盘 `palette-vocaloid.scss`（`--dockv-color-vocaloid-*`）。
  - **L2 功能色与结构色**（`src/styles/global/global.scss`）：从基础色盘引用映射出的语义色，所有功能色自带完整交互态变体（`-hover`、`-active`、`-disabled` 及浅色版 `-light`、`-light-hover`、`-light-active`）：
    - 7 组功能色：`--dockv-color-{primary|secondary|tertiary|info|success|warning|danger}`（含上述全部变体后缀）。
    - 结构色：`--dockv-color-bg-0~4`（背景层级）、`--dockv-color-text-0~3`（文本层级）、`--dockv-color-fill-0~2`（填充层级）、`--dockv-color-border`、`--dockv-color-white/black`；另有图表数据色 `--dockv-color-data-0~19`。
    - 非色彩 token 在 `variable.scss`：字号/字重/行高（`--dockv-font-size-*` 等）、圆角（`--dockv-border-radius-*`）、间距（`--dockv-spacing-*`）。
  - **L3 组件级变量**（组件自己的 `:host`）：`--dockv-<name>-*` 默认引用 L2 token，允许使用方单独微调某个组件而不影响全局。
- **为什么能「改一处全局生效」**：CSS 自定义属性沿 DOM 树向下继承，且**天然穿透 Shadow DOM 边界**。使用方只要在 `body` 或任意容器上覆盖一个基础色盘值（例如把 `--dockv-blue-5` 改成品牌主色的 HSL 三元组）或覆盖功能色 token，引用链下游的所有组件就会自动换肤，无需改任何组件 JS——因此可以用同一套组件代码生成具有独立品牌特色的 UI 组件包。
- **对组件编码的约束**：
  - **主色与状态色必须引用 L2 功能色 token**（如 `var(--dockv-color-primary)`、`var(--dockv-color-primary-hover)`、`var(--dockv-color-danger)`），不要图省事直接写 `hsl(var(--dockv-blue-5))` 当主色——否则使用方改品牌主色时你的组件不会跟着变。只有语义本身就固定对应某色相（如 Tag 的预设色板、中性灰轨道）时才直接用 L1 色盘色，且用 `hsl(var(--dockv-xxx-N))` / `hsla(...)` 包裹三元组。
  - 优先复用语义变体（`-hover`、`-active`、`-light` 等），不要自己写透明度去凑 hover 色。自定义 `color` 覆盖属性则按「JS 播种、CSS 派生」模型（见 3.2）。
  - **半透明填充 token 陷阱**：`--dockv-color-fill-0~2` 等带 alpha 的叠加色直接用于 `color-mix()` 会透出下层背景。若需要不透明的控件表面，选不透明 token（或 `hsl(var(--dockv-grey-*))` 色盘色），参考 `design/components/switch.md` 的处理。

### 4. 亮色与暗色两套主题自动适配

- **双色盘机制**：`palette.scss` 与 `global.scss` 分别为亮色和暗色模式各定义了一整套基础色盘数值与功能色映射（暗色下色盘梯度亮度重新校准以保证对比度，`grey` 色盘也会随主题翻转）。切换由 `[theme-mode="..."]` 属性选择器与 `.dockv-theme-mode-*` class 驱动。
- **对组件编码的约束**：新组件**只写一套 SCSS**！颜色全部引用 L2 功能色/结构色 token（文字用 `--dockv-color-text-*`、背景用 `--dockv-color-bg-*`、描边用 `--dockv-color-border`），亮暗切换由 token 自动完成。禁止在组件里写 `:host([theme-mode="dark"])` 重新配色，或在 JS 里判断当前是否暗色模式。

### 5. 无障碍友好（Accessibility / a11y）

无障碍是组件的内建能力，而不是留给使用方自行补丁的工作。仓库已配置 `@storybook/addon-a11y` 用于 Story 级无障碍检查，现有组件已落地以下模式，新组件必须遵守：

- **原生语义优先**：可交互控件内部优先使用原生元素承载语义与键盘行为（如 `<button>`、`<input type="checkbox" role="switch">`），不要用 `<div>` 模拟按钮。装饰性图标设置 `pointer-events: none`，避免干扰点击与读屏。
- **键盘操作与焦点可见**：
  - 支持 Tab 进入、Enter/Space 触发及组件所需的箭头键导航；`disabled` / `loading` 时阻止交互。
  - 提供清晰的 `:focus-visible` 焦点环（参考 `button.scss` 的 `2px` outline），只在 `:disabled` 等非交互状态下移除 outline，禁止无条件 `outline: none`。
  - 需要宿主 `focus()` 时把焦点交给内部原生控件时，设置 `static shadowRootOptions = { mode: "open" as const, delegatesFocus: true };`。
- **可访问名称与状态同步**：
  - 提供 `aria-label` 等属性并透传到内部原生交互元素；纯图标按钮、图标类组件必须保证有可访问名称。
  - 内部按钮的提示文案（`title` / `aria-label`）禁止硬编码，走 `LocaleController` 多语言（见第 6 节）。
  - 选中、展开、禁用等状态通过原生属性（`checked` / `disabled`）或对应 ARIA 属性同步给读屏软件。
- **最小点击热区与色觉辅助**：可交互控件的有效点击尺寸不小于 `24×24px`（WCAG 2.5.8，例如小尺寸开关宿主根节点保底 `min-height: 24px`）。状态表达不只依赖颜色（全色盲/灰度下需有明度、形状或图标差异辅助）；**禁用态也要保留状态差异**（如开关的禁用开态混种子色、禁用关态用中性灰，不能统一涂成同一种灰）。
- **键盘映射贴合原生控件语义**：例如 Switch 用 `Space` 切换、`Enter` 不切换（防止在 `<form>` 内按回车误触提交）；`Tab` 聚焦顺序自然，不滥用正数 `tabindex`。
- **`aria-labelledby` 不跨 Shadow 转发**：外部传入的 `aria-labelledby` 其 ID 引用跨 Shadow DOM 边界行为不稳定，不要直接转发给内部 input。外部标签文本优先放进默认插槽由内部 `<label>` 关联，无可见标签时用 `aria-label`。
- **系统级无障碍媒体查询（CSS 必须覆盖）**：
  - **减弱动态效果**：涉及旋转、位移、拉伸等非必要动画时，写 `@media (prefers-reduced-motion: reduce)` 关闭或简化动画（参考 `switch.scss`）。
  - **高对比度模式（Windows High Contrast）**：写 `@media (forced-colors: active)` 兜底，关键边界/选中态映射到系统色（如 `border-color: Highlight`），背景装饰透明化，避免高对比度下控件轮廓消失（参考 `tag.scss`、`switch.scss`）。

### 6. 国际化支持：多语言、时区、货币与本地化格式（i18n）

国际化与第 2 节的「HTML 属性全局继承」是一套组合拳：语言（`lang`）与时区（`timezone`）在全局配置契约中都定义为 HTML 属性继承，遵循「最近祖先优先」并支持子树局部覆盖；但**源码落地进度不同——`lang` 已完整实现，`timezone` 解析代码尚未实现**（见下）。

- **多语言（文案与方向）**：
  - 组件内置文案统一通过 `LocaleController`（来自 `../locale/controller.ts`）读取，参考 `notification.ts`、`tag.ts`：

    ```ts
    import { LocaleController } from "../locale/controller.ts";

    private _locale = new LocaleController(this); // 作为 Lit ReactiveController 自动监听祖先 lang 变化并触发本组件更新
    // 模板中使用：
    // this._locale.t("notification.close") —— 按 key 取当前语言文案
    // this._locale.locale                   —— 当前解析出的语言标签（如 "zh-CN"）
    // this._locale.dir                      —— 书写方向（"ltr" 或 "rtl"）
    ```

  - **语言包完整性硬约束**：官方语言包位于 `src/locale/lang/`（当前有 `zh-CN.json`、`en-US.json`、`ja-JP.json`，清单以该目录实际文件为准）。新增或修改组件文案 key 时，**必须同步维护所有官方语言包**，保持 key 与占位符一致——`pnpm build:locales` 会校验官方包完整性，缺 key 直接阻断构建。语言 key 用点分隔的小写命名空间（如 `notification.close`、`tag.remove`）。默认语言（初始 `zh-CN`）必须同步内置可用，不能依赖异步 loader。
  - **书写方向（LTR / RTL）**：`dir` 跟随最终声明的 `lang`（由 `getLocaleDirection` 计算），**不随语言包回退而改变**。含方向敏感布局的组件把 `lang=${this._locale.locale}`、`dir=${this._locale.dir}` 设置到内部根节点（如同时透传给内部 `<dv-button>` 等子组件）；CSS 布局**优先使用逻辑属性**（`padding-inline`、`margin-inline-start`、`inset-inline-end` 等）替代写死的 `left` / `right`，让 RTL 自然生效。

- **时区（日期与时间展示）**：
  - **现状提醒：`timezone` 解析逻辑目前在 `src/` 尚未实现**，仅有 `docs/global-config.md` 中的契约（读取最近祖先的 `timezone` 属性：IANA ID、UTC 偏移或 `auto`，结果只存内存不回写 DOM）。开发涉及时区的组件前，需先与开发者对齐解析模块的落地方案，不要自行假设已有工具可 import。
  - 时间格式化优先使用标准 `Intl.DateTimeFormat(locale, { timeZone, ... })` 自动处理夏令时，**禁止硬编码 `+8` 等固定偏移量**（UTC 偏移字符串无法映射 IANA 时才退化为固定偏移）。

- **货币与数字格式化（现状与未来扩展规则）**：
  - **现状说明**：当前全局 HTML 属性配置的契约包含 `theme-mode`、`lang`、`timezone`（其中 `timezone` 尚未在代码中实现）；代码与契约中均**尚未落地全局 `currency` 属性或内置货币格式化工具**。不要凭空假设存在全局 `currency` 上下文。
  - 涉及金额、百分比等本地化数字展示时：设计组件自身的 `currency` 等显式属性，内部统一用标准 `Intl.NumberFormat(locale, { style: "currency", currency })` 结合组件有效语言格式化，**禁止手动拼接货币符号或千分位字符串**。
  - 未来若新增全局货币等配置项，必须沿用本框架的统一范式：**挂载在 HTML 属性上 + 子组件继承 + 最近祖先优先**，不引入 JS Provider 或全局配置单例 SDK。

### 7. 工程实现与工具链约束

- **Shadow DOM 与样式双通道**：组件运行在 Shadow DOM（`mode: "open"`）中。
  1. **Shadow 内样式（主样式来源）**：组件用 `import styles from "../styles/components/<name>.scss?inline"` 将 SCSS 编译为字符串，再 `static styles = unsafeCSS(styles)` 注入。若组件 SCSS 首行 `@use` 了 `global.scss`（多数组件如此），其 `:host` 基础字体引用与盒模型规则也会一并编入 Shadow 样式。
  2. **全量样式表**：`src/styles/index.scss` 同时 `@use` 各组件 SCSS，经 `scripts/build-styles.ts` 编译出唯一的全量产物 `dist/dockv-ui.css`（不单独按组件拆 CSS）。**新增组件两处都必须登记**。
- **TypeScript 硬约束**（来自 `tsconfig.json`）：
  - `erasableSyntaxOnly: true`：**禁止 `enum`、命名空间、构造函数参数属性**。有限取值用 `export const XXX = [...] as const` 数组加派生联合类型。
  - `verbatimModuleSyntax: true`：纯类型导入/导出必须写 `import type` / `export type`。
  - `experimentalDecorators: true` + `useDefineForClassFields: false`：Lit 装饰器（`@customElement`、`@property`、`@state`）依赖此配置。
  - `noUnusedLocals` / `noUnusedParameters`：不允许遗留未使用的变量或参数。
  - 源码导入本地 `.ts` 文件时带扩展名（如 `./icon.ts`、`../locale/controller.ts`）。
- **浏览器范围**：支持主流浏览器最新 2 个版本（Chrome/Edge/Firefox/Safari 及基于其内核的 Electron/Tauri/WebView），不支持 IE。
- **组件文档双轨制**：
  - `design/components/<name>.md`：**设计文档**（组件定位、视觉、交互、状态、设计取舍，面向人评审，**不写代码实现方案**）。
  - `docs/components/<name>.md`：**使用文档**（API 表格 + 基础用法 + 示例 + 推荐做法，面向使用者，也是编码的契约）。
- **测试与预览**：
  - Storybook：`@storybook/web-components-vite`，stories 使用 `lit` 的 `html` 模板，**不涉及 Vue**。
  - 单元测试：Vitest（`--project=unit`），测试文件放 `src/**/test/`。
  - 手动测试页：`test/index.html` 引入 `dist` 构建产物（UMD + 全量 CSS），用于人工可视化核验。

---

## 二、开发工作流与阶段门禁

**红线：禁止直接在 `main` 分支上修改或提交；设计文档与 API 表格未经开发者确认前，禁止编写 `src/components/<name>.ts` 组件代码。**

多开发者协作时，GitHub 协作流程与本地文件产物按以下同一条主线衔接（对应仓库真实协作链：Issue 立项 → Discussions 讨论 → 分支开发 → PR 合入）：

### 阶段 1：调研、立项与设计（Issue + Discussions + 设计文档）

1. **确认目标与查重**：根据开发者描述明确本次组件与范围；检索 GitHub 是否已有对应 Issue 或 Discussion，若没有需求单则**在 GitHub 新开 Feature Issue**（说明背景、定位、预期行为，参考仓库现有 Feature Issue 模板）。已有关联 Issue 时直接沿用并记录编号。
2. **调研资料**：
   - 本地顶层规范先读：`design/DESIGN.md`、`docs/global-config.md`、`docs/tokens.md`（涉及文案再读 `src/locale/DESIGN.md`），再读 `design/`、`docs/` 下同类组件文档。
   - 线上与竞品：查阅相关历史 Issue、Pull Request、Discussion 并总结；从主流 UI 库（Semi、shadcn、Element Plus、Arco、Ant Design、MUI 等）调研视觉、交互、API 与开发者体验。
3. **方案讨论（agent 先与当前开发者聊 → GitHub 开发者间评审）**：先在当前会话中与开发者沟通设计方向并处理疑问；方案初步成形后，整理发到 **Discussions（Design 分类）** 新建设计讨论帖（与现有 Button `#12`、Switch `#54` 同模式，关联 Issue），作为**开发者与开发者之间**的方案讨论与评审渠道，收集到的意见再带回会话与当前开发者确认。
4. **新建开发分支**：方案方向明确后、**写任何文件前**，从最新 `main` 新建 `feat/<name>` 分支（全小写，如 `feat/button`；命名细则见 `AGENTS.md`「分支策略」）。后续所有文档和代码改动都在该分支进行。
5. **编写并确认设计文档**：在该分支编写 `design/components/<name>.md`（聚焦**组件设计**而非代码实现方案），根据开发者意见与 Discussion 反馈修改，**开发者确认后**进入阶段 2。

### 阶段 2：定义 API 契约（会话对齐颗粒度 → Discussion 评审 → 开发者定稿 API 表格）

- **第一步：agent 优先在当前会话与开发者对齐颗粒度**。围绕属性、事件、插槽等 API 提出具体草案、命名方案、边界取舍与理由，直接与当前开发者对话讨论、根据反馈迭代；信息或要求不明确时**先主动问当前开发者**，不要自行猜测后直接甩到 GitHub 上讨论。
- **第二步：将初步对齐的方案放到 GitHub 供开发者与开发者之间讨论确认**。把会话中初步对齐的 API 草案整理发布到对应 Discussion（或关联 Issue）中，供团队其他开发者评审与讨论；agent 负责收集这些意见并带回当前会话与开发者对齐定稿。（若当前是单人独立开发、无其他协作者参与，直接以当前开发者确认为准，不必在 GitHub 空等。）
- 由**开发者**在该分支的 `docs/components/<name>.md` 编写 API 表格，作为编码实现的唯一契约（属性名、HTML attribute、默认值、事件名、`detail` 结构都必须与之一致）。开发者完成定义并确认后进入阶段 3。
- API 表格沿用仓库现有使用文档的列头格式：
  - 属性表：`| 属性 | HTML 属性 | 说明 | 类型 | 默认值 |`（「属性」写 camelCase JS 名，「HTML 属性」写 kebab-case attribute）。
  - 事件表：`| 事件 | 说明 | 回调参数 |`；插槽表：`| 插槽 | 说明 |`。
  - 若支持外部样式定制，附 CSS 变量表与 CSS Parts 表（`| part | 说明 |`）。

### 阶段 3：实现、验证与合并（编码 → PR 合入 `main` → 版本与 Tag）

1. 在 `feat/<name>` 分支上严格按已确认的 `docs/components/<name>.md` API 表格与设计文档产出组件代码、样式、Stories、文档示例与注册项（完整清单见第五节），并运行验证命令（至少 `pnpm build` 通过）。
2. 完成后向 `main` 提交 **Pull Request**：
   - PR 标题与 Commit 遵循 `<emoji> <type>: <subject>`（如 `✨ feat: 新增按钮组件`），body 用 `- ` Markdown 列表逐项列举。
   - PR 正文关联需求 Issue（如 `Closes #<issue号>`）与对应 Discussion，按仓库 PR 模板勾选自检项；通过 CI（`pnpm build:all`）与审查后，**由开发者 merge 入 `main`**。
3. 合入 `main` 后，按 `AGENTS.md`「版本管理」与本文件第五节末尾「合并后的版本与 Tag」递增 `version` 并打 `v` 前缀 tag。

---

## 三、组件编码规范

### 3.1 命名约定

| 项目 | 规则 | 示例 |
| --- | --- | --- |
| 自定义元素标签 | `dv-{name}` | `<dv-button>` |
| 组件类名 | `{Name}`（大驼峰，无前缀） | `Button` |
| 组件源码 | `src/components/{name}.ts` | `src/components/button.ts` |
| 组件样式 | `src/styles/components/{name}.scss` | `src/styles/components/button.scss` |
| Story 文件 | `src/stories/{name}.stories.ts` | `src/stories/button.stories.ts` |
| Shadow 内 CSS 类 | `.dockv-{name}`（根类）、`.dockv-{name}-{element}`（子元素）、`.dockv-{name}-{modifier}`（修饰符） | `.dockv-button`、`.dockv-icon-spin` |
| 自定义事件 | `dv-{event}`（全小写，多词用连字符） | `dv-click`、`dv-change`、`dv-close` |
| CSS 自定义属性 | `--dockv-{name}-{property}` | `--dockv-button-height` |

### 3.2 属性与状态

- **有限取值类型**：用 `as const` 数组导出常量并派生类型，方便 Storybook `argTypes` 直接复用 options：

  ```ts
  export const BUTTON_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
  export type ButtonSize = (typeof BUTTON_SIZES)[number];

  @property({ type: String })
  size: ButtonSize = "md";
  ```

- **属性反射（`reflect: true`）按「样式/状态是否需要在宿主属性上匹配」决定，不一刀切**：
  - **需要 `:host([attr=...])` 属性选择器驱动样式/布局时反射**：如 `disabled`、`loading`、`checked`，以及需要 `:host([direction="vertical"])` 改变排布方向的 `divider.direction`、尺寸变量定义在 `:host` 尺寸选择器上的 `switch.size`。
  - **只在内部模板类名或内联样式消费时不反射**：如 `button` 的 `size`（尺寸类加在内部元素上）、`type` 与 `color`（避免污染宿主 DOM）。决定前先想清楚对应 SCSS 选择器挂在 `:host` 还是内部类上，不要照抄其他组件的 `reflect` 配置。
- **互斥维度用单值枚举，独立状态才用布尔（Issue #53 教训）**：`checked`、`disabled`、`loading`、`closable` 等可独立叠加的状态用布尔属性；同一维度互斥的外观选项（如形状）必须用单一枚举属性 `shape`，**禁止拆成 `capsule` / `round` / `sharp` 这类可同时为 `true` 的布尔属性**（否则 DOM 属性互相矛盾，只能靠 CSS 类覆盖顺序决定外观）。内部必须把 `shape` 归一化为唯一形状类，非法枚举值回退默认形态；不要使用多个类名的 CSS 优先级充当隐式优先级规则。
- **多词属性映射**：JS 属性用驼峰，HTML attribute 用 kebab-case，**必须显式写 `attribute`**（Lit 默认把驼峰映射为全小写 `borderradius`，不写 `attribute` 时 `border-radius` 完全不生效，且文档示例会触发 Vue `vue/attribute-hyphenation` lint 报错，见 Issue #44 / PR #50）：

  ```ts
  @property({ type: String, attribute: "icon-position" })
  iconPosition: "left" | "right" = "left";
  ```

  文档与示例中 HTML attribute 只写 kebab-case（JS property 才写 camelCase），不写 `borderradius` 这类全小写别名。原生 HTML 中自定义元素**必须写闭合标签**（`<dv-<name>></dv-<name>>`），示例里不要写自闭合 `<dv-<name> />`（自闭合只是 Vue / JSX 的语法糖，原生 HTML 解析器不支持）。

- **原生行为隔离**：按钮类组件的颜色语义 `type` 与原生表单行为分离，表单行为命名为 `nativeType`（`attribute: "native-type"`，默认 `"button"`），禁止互相透传。
- **布尔属性默认 `false`**：`@property({ type: Boolean, reflect: true }) disabled = false;`。
- **内部状态**：不对外暴露的内部数据用 `@state()` 声明，字段名加下划线前缀（如 `@state() private _svgHTML = ""`），私有方法/计算属性同样加 `_` 前缀。
- **自定义颜色模型（JS 播种、CSS 派生，Issue #33 / PR #38 / PR #55）**：支持 `color` 覆盖主题色时遵守以下硬规则：
  - JS **只注入 1 个种子变量**（如 `--dockv-button-color: ...`），禁止在 JS 里拼接十几条 hover / active / 各变体内联变量；派生色统一在 SCSS 里用 `var(--dockv-<name>-local-bg, color-mix(in srgb, var(--dockv-<name>-color) 85%, #000))` 回退链派生，JS 不与 SCSS 重复计算同一变量。
  - **`var()` 回退陷阱**：`var(target, fallback)` 只在 `target` 未定义时启用 fallback！如果预设 `type` 类已经定义了具体色值变量，种子色写在 fallback 里不会生效。因此设置非预设 `color` 时要走消费种子变量的路径（如 Button / Tag 设置自定义 `color` 时不再输出 `type` 色板类），并保证 `color` 不反射到宿主属性。
  - **写入位置匹配派生层位置**：若 SCSS 的派生颜色变量定义在 `:host` 上，种子必须写到宿主 `this.style.setProperty("--dockv-<name>-color", this.color)`——因为 `:host` 上的派生变量在宿主层就完成计算，写到内部子元素上不会触发它重算（参考 `switch.ts` 的 `_syncHostColor`）；若派生全在内部子元素类上，写内部根元素 `_getInlineStyle()` 内联 `style` 即可。
  - **不破坏外部内联变量与非法值兜底**：用私有标志位记录是否由组件写过宿主变量，清空或遇到非法色时只移除自己写入的属性，**绝不误删使用方在外部 `style="--dockv-<name>-color: ..."` 传入的变量**。用 `CSS.supports("color", value)` 校验合法性（非浏览器环境放行），非法时 `console.error` 提示一次并回退主题默认色。

### 3.3 样式规范（SCSS）

- 组件 SCSS 首行通常引入全局样式：`@use "../../styles/global/global.scss" as *;`（**沿用现有组件这一固定写法**：从 `src/styles/components/` 上溯两级到包根再进 `styles/global/`，不要随手改成别的相对路径）（现有 6 个组件中 Button/Switch/Tag/Divider/Notification 均引入，`icon.scss` 是例外未引入）。该文件注入的 `:host` 规则只含基础字体引用（`var(--dockv-font-family-base)` 等）与 `box-sizing`，颜色 token 定义在 `body[...]` 等外部选择器上、不在裸 `:host` 上，因此不会压过外部暗色主题。组件自身 `:host` 再补充 `display` 与私有布局变量即可。
- 组件级变量统一在 `:host` 中声明默认值，并优先回退到全局 token；`:host` 中补 `display` 与 `box-sizing: border-box`：

  ```scss
  :host {
    /* 组件自有档位变量 + 当前生效变量（与 button.scss 同构，不虚构全局高度 token） */
    --dockv-<name>-md-height: 32px;
    --dockv-<name>-height: var(--dockv-<name>-md-height);
    --dockv-<name>-border-radius: var(--dockv-border-radius-sm);

    display: inline-block;
    box-sizing: border-box;
    vertical-align: middle;
  }
  ```

- **选择器分工**：
  - 宿主属性驱动的状态用 `:host([disabled])`、`:host([direction="vertical"])`。
  - Shadow 内部结构与伪类用 `.dockv-<name>`、`.dockv-<name>-item` 及 `:hover`、`:focus-visible`、`:disabled`。
  - 组件尺寸档位（`xs`/`sm`/`md`/`lg`/`xl`）只改尺寸类上的 CSS 变量，让基础类统一消费变量，避免每个档位复制整套布局。
- **禁止在裸 `:host` 里写死全局 token 的默认值（PR #15 严重暗色 bug 教训）**：Shadow 内 `:host` 特异性等同 `(0, 1, 0)`，若在组件 `:host` 里给 `--dockv-color-*` 等全局变量赋死值，会盖过外部 `body[theme-mode="dark"]` 继承进来的同名变量，导致暗色 token 传不进来。组件 `:host` 里**只定义 `--dockv-<name>-*` 私有变量**并以 `var(--dockv-color-...)` 引用全局 token 作默认值（这也是 `@use global.scss` 不会压暗色的原因：它的颜色 token 挂在 `body` / `:host([theme-mode=...])` 上，不挂在裸 `:host` 上）。
- **优先级注意**：`:host` 的特异性相当于类选择器 `(0, 1, 0)`，外部用户用裸元素选择器 `dv-<name>` 覆盖组件私有变量会被压住（需 `!important` 或更高优先级选择器）。文档的「推荐做法 / 样式定制」中应如实提示这一点。
- **实色层级与半透明叠色分工（Issue #43 / PR #49）**：浮层、通知卡片、下拉面板等需要遮挡底层内容的表面，背景用不透明的层级 token `var(--dockv-color-bg-0~4)`（如通知用 `bg-3`），禁止用半透明的 `--dockv-color-fill-*` 当容器底色。而 `light` / `soft` 变体的设计语义就是半透明浅色叠底，在亮暗两套主题下透明度语义必须保持一致（不要亮色写不透明、暗色写半透明）。
- **slot 样式必须包真实 wrapper（Discussion #22）**：`<slot>` 是透传节点，给它设 `padding` 不产生盒模型效果，`::slotted(*)` 也匹配不到裸文本节点！需要给插槽内容加间距或做 flex 对齐时，用一层真实 `<div>` 包裹 `<slot>` 并把 `padding` / `display` 加在这个 wrapper 上。
- **内部图片与图标防撑爆、防拖拽（Issue #19、#30 / PR #39）**：内部 `<img>` 或图标容器在 `size="inherit"`、紧凑按钮等场景下必须有确定的高度兜底（如给容器默认高度 `1em` 再由内联高度覆盖），否则 `<img height="100%">` 找不到参照会按原图像素展开并反向撑大容器。装饰性 `<img>` 补齐 `-webkit-user-drag: none`、`user-select: none`、`pointer-events: none`，使鼠标拖拽与右键行为与 SVG 图标一致。
- **字体继承，不写死字体栈（Issue #40 / PR #45）**：组件内部文字统一 `font-family: inherit`（宿主由全局 `:host` 提供 `--dockv-font-family-base`），全局已按 `:lang()` 自动切换简/繁/日/韩字体栈顺序，组件内不要自行写死 CJK 字体名，避免汉字串成日文/繁体字形。
- **暴露 CSS Parts 供外部定制**：Shadow 内的核心结构子块通过 `part="..."` 暴露给外部 `dv-<name>::part(...)` 选择器定制。命名用简短语义小写单词、**不带 `dockv-` 前缀**（如根块 `part="button"`、轨道 `part="track"`、滑块 `part="thumb"`，与现有组件一致），并在使用文档中列出 CSS Parts 表。
- **动态值与图标**：只有运行时计算的值（如自定义宽高、颜色种子、旋转角度）写内联 `style`；固定视觉规则留在 SCSS。装饰性内部图标设置 `pointer-events: none`，让点击与提示落回原生交互元素。

### 3.4 事件规范

- 组件自定义事件统一 `dv-*` 命名，使用 `CustomEvent` 派发，基础配置必须带 `bubbles: true, composed: true`（确保能穿透 Shadow DOM 冒泡到外部监听者）：

  ```ts
  this.dispatchEvent(
    new CustomEvent("dv-click", {
      bubbles: true,
      composed: true,
      detail: { originalEvent: e },
    }),
  );
  ```

- **值变更事件（如 `dv-change`）额外要求可取消（`cancelable: true`）**：先算出新值、派发事件，若 `ev.defaultPrevented` 为 `true` 则回滚/阻止本次变更，不修改组件状态。这样外部可以通过 `e.preventDefault()` 拦截变更。
- **载荷类型导出**：`detail` 有固定结构时导出对应的 `XxxEventDetail` 接口（如 `SwitchChangeEventDetail`），通常包含业务字段与 `originalEvent: Event`。
- **状态拦截**：`disabled`、`loading` 期间拦截内部交互，不触发点击与变更事件（纯展示组件如 Divider 则不派发任何自定义事件，也不拦截原生事件）。
- **只由用户交互派发变更事件（Discussion #54）**：外部用 JS 直接改 property（如 `el.checked = true`）、表单重置（`formResetCallback`）、浏览器状态恢复只更新视图与表单值，**不派发 `dv-change`**。`detail` 里携带的是**提交后的新值**（如 `checked: next`）。组件只派发约定的 `dv-*` 事件，不重复派发原生 `change` / `input` 制造双通道。
- **内部子组件防双冒泡（Issue #32 真实事故 / PR #37）**：在组件内部组合已有组件（如 `<dv-button>` 的 `dv-click` 带 `composed: true` 会穿透 Shadow DOM 冒泡到宿主）时，点击一次局部按钮会同时触发「子组件 `dv-click` 冒泡」和「内部原生 `click` 冒泡到容器后再次手动 dispatch」两条链路，导致外部回调执行两次！规范做法：
  - 局部子操作区（如关闭按钮容器）同时拦截其自定义事件与原生 `click` 并调用 `stopPropagation()`；
  - 容器级点击处理中用 `event.composedPath()` 判断点击来源，排除内部操作区节点（参考 `notification.ts`）。
- **宿主点击转发防重入**：把外部 `<label for>` 或 `el.click()` 对宿主的点击转发给内部原生 input 时，用 `event.composedPath()` 判断事件是否已源自内部 input，避免一次操作触发两次状态翻转。

### 3.5 插槽与表单关联

- **插槽优先级用原生 fallback**：需要「slot 有内容用 slot，否则用属性渲染」时，优先把默认内容写进 `<slot>fallback</slot>`，让浏览器原生处理，避免 JS 监听 `slotchange` 带来的时序与同步问题（参考 `icon.ts`）。确实需要按 slot 内容调整布局时，用 `slotchange` 维护 `@state` 标志位。
- **表单关联（Form-Associated Custom Elements）**：可参与表单提交的控件声明 `static formAssociated = true`，在构造函数中获取 `this.attachInternals()`（类型 `ElementInternals`）并同步表单值（参考 `src/components/switch.ts`）：
  - **提交语义对齐原生控件**：如勾选类控件开启时提交 `name=value`（`value` 默认 `"on"`），未勾选不提交；无 `name` 不参与提交但仍可独立交互；值或 `name` 变化时同步 `setFormValue`。
  - **生命周期回调**：实现 `formResetCallback()`（恢复初始属性对应的状态，**不派发 `dv-change`**）、`formDisabledCallback(disabled)`（响应祖先 `<fieldset disabled>`：组件内部用 `_effectiveDisabled = this.disabled || _formDisabled` 合成有效禁用态，**不修改宿主自身的 `disabled` 属性**）、`formStateRestoreCallback(state, mode)`（恢复浏览器前进后退/自动填充状态，不派发事件）。
  - **不造伪原生能力**：原生控件没有的能力不硬加（如 checkbox/switch 没有 `readonly`，不做「能聚焦但不能改」的伪只读；`indeterminate` 属于 Checkbox 而非 Switch）。
- **可访问性与多语言**：交互语义、a11y 属性透传、`prefers-reduced-motion` / `forced-colors` 遵守第一节第 5 小节；内置文案、`lang` 继承、`dir` 方向与语言包维护遵守第一节第 6 小节。
- **内部依赖**：组件内部用到其他已有组件（如 `<dv-icon>`）时，直接 `import "./icon.ts";` 确保其自定义元素已注册。

---

## 四、代码骨架模板（复制后全局替换占位符）

### 4.1 `src/components/<name>.ts`

```ts
import { LitElement, html, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js"; // 如需内部非公开状态再加 state
import styles from "../styles/components/<name>.scss?inline";

/** <Name> 尺寸预设（档位取值以 API 表格为准，如 Button 5 档、Switch 3 档） */
export const <NAME>_SIZES = ["sm", "md", "lg"] as const;
export type <Name>Size = (typeof <NAME>_SIZES)[number];

/** dv-click 事件载荷（如组件无事件，删除本接口与相关代码） */
export interface <Name>ClickEventDetail {
  /** 触发本次点击的原生事件 */
  originalEvent: Event;
}

/**
 * <Name> <中文名>组件
 *
 * 一句话说明组件的核心职责与结构。
 */
@customElement("dv-<name>")
export class <Name> extends LitElement {
  /** 组件样式（通过 Vite ?inline 编译为纯 CSS 字符串） */
  static styles = unsafeCSS(styles);

  /** 尺寸预设 */
  @property({ type: String })
  size: <Name>Size = "md";

  /** 是否禁用（反射到宿主属性，供 :host([disabled]) 使用） */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** 展示文本/值（纯输入属性；按 API 表格增删） */
  @property({ type: String })
  value = "";

  /**
   * 内部点击处理：拦截禁用态并向外派发一次自定义事件
   * @param e - 原生点击事件
   */
  private _handleClick(e: MouseEvent): void {
    if (this.disabled) return;
    this.dispatchEvent(
      new CustomEvent<<Name>ClickEventDetail>("dv-click", {
        bubbles: true,
        composed: true,
        detail: { originalEvent: e },
      }),
    );
  }

  /** 渲染方法 */
  protected override render() {
    return html`
      <button
        type="button"
        part="<name>"
        class="dockv-<name> dockv-<name>-${this.size}"
        ?disabled=${this.disabled}
        @click=${this._handleClick}
      >
        <slot>${this.value}</slot>
      </button>
    `;
  }
}

/** 扩展 HTMLElementTagNameMap，让 TypeScript 认识 <dv-<name>> 标签 */
declare global {
  interface HTMLElementTagNameMap {
    "dv-<name>": <Name>;
  }
}
```

> 注：
> - 不需要事件的纯展示组件删掉事件接口与 `_handleClick`，不要保留无用的空方法或示例字段。
> - 需要内部非公开状态时才引入 `state` 装饰器用 `@state()` 声明，且**必须在 `render()` 中实际读取**——只赋值不读取会触发 `noUnusedLocals`（TS6133）编译失败。
> - 若组件是**状态变更类**（如 Switch、Checkbox），不要用点击直接硬改展示值；应按 3.4 节实现可取消的 `dv-change`：先算 `next`（如 `const next = !this.checked`）→ 派发 `cancelable: true` 的 `dv-change` → 若 `ev.defaultPrevented` 则回滚，未取消才提交新值。

### 4.2 `src/styles/components/<name>.scss`

```scss
@use "../../styles/global/global.scss" as *;

:host {
  /* 组件自有档位变量与默认尺寸（当前取 md） */
  --dockv-<name>-sm-height: 24px;
  --dockv-<name>-md-height: 32px;
  --dockv-<name>-lg-height: 40px;
  --dockv-<name>-height: var(--dockv-<name>-md-height);

  /* 引用全局圆角 token 作默认值，不写死色值 */
  --dockv-<name>-border-radius: var(--dockv-border-radius-sm);
  --dockv-<name>-text: var(--dockv-color-text-0);
  --dockv-<name>-bg: var(--dockv-color-bg-1);

  display: inline-block;
  box-sizing: border-box;
  vertical-align: middle;
}

.dockv-<name> {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  height: var(--dockv-<name>-height);
  border-radius: var(--dockv-<name>-border-radius);
  color: var(--dockv-<name>-text);
  background: var(--dockv-<name>-bg);
  font-family: inherit;
  cursor: pointer;
}

.dockv-<name>:disabled {
  cursor: not-allowed;
}

/* ===== 尺寸预设：只覆盖当前生效变量 ===== */
.dockv-<name>-sm {
  --dockv-<name>-height: var(--dockv-<name>-sm-height);
}
.dockv-<name>-md {
  --dockv-<name>-height: var(--dockv-<name>-md-height);
}
.dockv-<name>-lg {
  --dockv-<name>-height: var(--dockv-<name>-lg-height);
}

/* ===== 宿主属性状态（依赖 reflect: true） ===== */
:host([disabled]) .dockv-<name> {
  opacity: 0.6;
}

/* ===== 无障碍媒体查询：按需保留 ===== */
@media (forced-colors: active) {
  .dockv-<name> {
    border: 1px solid ButtonText;
  }
}
```

### 4.3 `src/stories/<name>.stories.ts`

```ts
import { html } from "lit";
import type { Meta, StoryObj } from "@storybook/web-components-vite";

import { <Name>, <NAME>_SIZES } from "../components/<name>.ts";
if (!customElements.get("dv-<name>")) {
  customElements.define("dv-<name>", <Name>);
}

const meta: Meta = {
  title: "Components/<Name>",
  tags: ["autodocs"],
  component: "dv-<name>",
  argTypes: {
    size: {
      control: { type: "select" },
      options: [...<NAME>_SIZES],
      description: "尺寸预设",
      table: { defaultValue: { summary: "md" } },
    },
    disabled: {
      control: { type: "boolean" },
      description: "是否禁用",
      table: { defaultValue: { summary: "false" } },
    },
  },
};

export default meta;
type Story = StoryObj;

/** 基础用法 */
export const Default: Story = {
  args: { size: "md", disabled: false },
  render: (args) => html`
    <dv-<name> size=${args.size} ?disabled=${args.disabled}>内容</dv-<name>>
  `,
};
```

---

## 五、交付物与注册清单（Done Checklist）

组件开发完成时，逐项核对以下文件，**漏掉任何一项都会导致产物不完整**：

- [ ] `design/components/<name>.md`：设计文档已编写并经开发者确认。
- [ ] `docs/components/<name>.md`：API 表格由开发者定义；已补全 frontmatter（`title: <Name> <中文名>`）、一句话简介、基础用法、示例、推荐做法与样式定制说明，示例代码与渲染结果一致。
- [ ] `src/components/<name>.ts`：按 API 表格实现，包含 `declare global` 的 `HTMLElementTagNameMap`。
- [ ] `src/styles/components/<name>.scss`：样式编写完成。
- [ ] **`src/index.ts` 导出**：导出组件类与公开类型（注意使用 `export type`），例如：

  ```ts
  // dv-<name> <中文名>组件
  export { <Name> } from "./components/<name>.ts";
  export type { <Name>Size, <Name>ClickEventDetail } from "./components/<name>.ts";
  ```

  注意：`export { <Name> } from "./components/<name>.ts"` 会执行模块顶层的 `@customElement` 装饰器，从而完成标签注册。
- [ ] **`src/styles/index.scss` 汇总**：在组件样式区域追加一行 `@use "./components/<name>.scss" as *;`。
- [ ] `src/stories/<name>.stories.ts`：覆盖默认态、尺寸矩阵、状态（disabled/loading 等）及关键插槽组合的 Story。
- [ ] **文档站导航与组件加载**（重要，按以下真实机制处理）：
  - 在 `docs/.vitepress/config.ts` 的 `themeConfig.sidebar` 对应分组（如 Base 基础、Form 表单、Layout 布局、Display 展示、Feedback 反馈）中追加 `{ text: '<Name> | <中文名>', link: '/components/<name>' }`（归入新分组时自行新增分组块）。
  - 在 `docs/components/index.md`（组件总览页）对应分组的网格容器内追加一张 `<Card title="<Name> | <中文名>" link="/components/<name>">...</Card>` 展示卡片（参照现有卡片用组件核心视觉做缩略展示）。
  - `config.ts` 已配置 `isCustomElement` 识别 `dv-*`，**新组件默认不需要在 `docs/.vitepress/theme/index.ts` 注册 Vue 包装组件**（Vue 不会把 `isCustomElement` 标签交给 `app.component` 解析）。说明：该文件目前已为 Button/Switch/Notification/Tag 保留了一份历史兜底包装组件，新组件不必盲目跟随。
  - 但 `dv-<name>` 标签必须确保 JS 模块已被页面加载，否则浏览器只会渲染未升级的空标签。保证组件模块在使用它的文档页或演示 `.vue` 组件中被 import（例如在 `docs/components/<name>.md` 的 `<script setup>` 中写 `import "../../src/index.ts";` 或 `import { <Name> } from "../../src/index.ts";`）。
  - 仅当确实需要让 Vue 把组件当组件解析（而非原生标签）时，才参考 `theme/index.ts` 中 `DockvButton` 的 `defineComponent` + `h("dv-...", ...)` 写法处理。

- [ ] `test/index.html`：补充该组件主要属性、事件与 API 的手动验证区块（该页使用 `dist` 的 UMD + 全量 CSS，无需手动 import 单组件；**打开验证前必须先跑 `pnpm build` 更新 `dist` 产物**（`build` 已产出 JS/CSS/类型/语言包），否则会看到旧代码效果）。
- [ ] 自动化测试（按需）：如有单元测试，放在 `src/**/test/` 下，用 Vitest 编写。

### 合并后的版本与 Tag（开发者主导）

组件代码完成并通过 PR merge 合入 `main` 后，才进入版本发布步骤（详细规则见 `AGENTS.md`「版本管理」，核心约束如下）：

- **功能/修复分支禁止改 `version`**：`feat/*`、`fix/*` 分支一律不动 `package.json` 的 `version`，防止 merge 冲突或把已发布版本覆盖回旧值。只在合入 `main` 后，于 `main` 的独立 release 提交中修改 `version` 并打 `git tag`。
- **版本号格式与递增**：`package.json` 的 `version` 不带 `v`（如 `0.2.0-beta.1`），git tag 带 `v` 前缀（如 `v0.2.0-beta.1`）。新增组件升次版本 `y`（新组件预览版依旧带 `-beta` 提示），Bug 修复升修订版本 `z`；`0.x` 阶段破坏性变更升 `y`，`1.0.0` 之后破坏性变更升 `x` 并在 changelog / Release notes 写明破坏性变更。版本稳定后升 `1.0.0`。
- **预发布序号（统一 `-beta.N`）**：日常预发布统一用 `-beta.1`、`-beta.2` 递增；仅当确定某版本只发一次预发布时才用无序号 `-beta`。注意 SemVer 排序 `0.2.0-beta < 0.2.0-beta.1`——发过 `-beta.N` 后**严禁退回无序号 `-beta`**，严禁同名 tag 重复打。
- **发布执行**：打 tag 由开发者执行，Agent 不自行 push `main` 或打 tag。当前推 `v*` tag 由 CI 创建 GitHub Release（预发布自动标 prerelease），不自动发 npm。向 npm 发包时预发布版（带 `-beta`）用 `npm publish --tag beta`，正式版去除 `-beta` 后缀后才发默认的 `latest`。

---

## 六、验证与文档写作规范

### 6.1 验证命令（在包根目录 `packages/ui` 执行）

| 命令 | 验证内容 | 何时运行 |
| --- | --- | --- |
| `pnpm test` | Vitest 单元测试 | 编写/改动了单测或组件逻辑后 |
| `pnpm build` | `tsc --noEmit` 类型检查 + ES/UMD + 样式 + 类型声明 + 语言包（完整生成 `dist/` 产物） | 每次组件实现完成后（必跑）；打开 `test/index.html` 手动验证前 |
| `pnpm test:browser` | Storybook 浏览器测试 | 需要验证 Story 渲染或交互时 |
| `pnpm build:all` | `pnpm build` + 文档站构建 + Storybook 构建 | 提交前完整构建检查，或改动了文档站 / Storybook 需一并验证时 |

> 环境提示：项目要求 Node 26 与 pnpm 11（`package.json` `devEngines` 要求 `>=11.11.0 <12.0.0`）。若终端找不到 `pnpm` / `node`，先检查 PATH 配置。验证未通过时先修复，不要交付未通过类型检查与构建的代码。

### 6.2 文档规范（写 `docs/` 与 `design/` 时遵守）

- **标点**：完整叙述句句末加句号 `。`；短列举、专有名词、链接等不加句号。
- **警示块类型**：引用块 `> [!TYPE]` **只允许使用五种标准类型且全大写**：`NOTE`、`TIP`、`IMPORTANT`、`WARNING`、`CAUTION`。**禁止使用 `INFO`、`DANGER` 等其他类型，也不要写成小写的 `[!tip]`、`[!warning]`**（注意区分：`> [!TYPE]` 引用块要求全大写；下方 VitePress 自定义容器 `::: tip` 支持小写写法）。
- **按渲染平台选语法**：
  - **VitePress（`docs/`、`design/` 内文件）**：内容少用行内标题引用块，内容多用自定义容器：

    ```markdown
    > [!IMPORTANT] 重要标题
    >
    > 正文内容。

    ::: tip 提示标题
    正文段落一。

    正文段落二。
    :::
    ```

  - **GitHub（README、PR、Issue）**：不支持行内标题与自定义容器，统一用引用块加四级标题：

    ```markdown
    > [!WARNING]
    >
    > #### 警告标题
    >
    > 警告正文内容。
    ```
