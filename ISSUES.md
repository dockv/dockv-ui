# 项目开发问题清单

> 记录日期：2026-12-29
>
> 说明：本文件基于当前仓库状态做的一次开发流程与工程化审查，仅记录问题与建议，未改动任何代码。优先级按对质量与协作的影响排序。

## 概览

| 编号 | 优先级 | 问题 | 主要影响 |
| --- | --- | --- | --- |
| 1 | 高 | CI 与 Git Hook 都不运行测试 | 组件行为回归无人拦截 |
| 2 | 高 | pre-commit / pre-push 都执行完整 `build:all` | 提交极慢，易被 `--no-verify` 绕过 |
| 3 | 高 | 无 lint / format 配置 | 多开发者、多 agent 风格漂移 |
| 4 | 高 | 暗色 `class` 选择器在 `global.scss` 漏写 `body` 自身形式 | `body` 挂暗色 class 主题半明半暗，未来 `theme-mode="auto"` 必踩 |
| 5 | 高 | `theme-mode` 选择器只覆盖 `body` 与 `:host`，任意容器与 `html` 不生效 | 文档承诺的子树主题覆盖无法使用 |
| 6 | 中 | Node 版本未锁定 | 本地与 CI 环境不一致 |
| 7 | 中 | 类型声明产物包含 stories | 发布产物冗余并引用 devDependency |
| 8 | 中 | 「支持 tree-shaking」与实际产物不符 | 文档误导消费方 |
| 9 | 中 | `build` 重复执行类型检查 | 构建时间浪费 |
| 10 | 中 | 全量 CSS 包含大量进不了 Shadow DOM 的内部类死规则 | 双份样式冗余、外部覆盖心智混乱 |
| 11 | 中 | `dependencies` 与 `peerDependencies` 重复声明 `lit`/`iconify` | 消费者项目可能出现多份 `lit` 实例并存 |
| 12 | 中 | 正式使用文档展示未实现功能、不存在组件及违规警示块 | 使用者照抄官网示例即失效，规范无执行 |
| 13 | 中 | `theme-mode="auto"` 没有运行时实现 | 默认值与文档描述的自动主题均为空转 |
| 14 | 中 | Design System Token 层不完整，部分 token 语义设计不合理（如 `fill-*` 半透明） | 动画/阴影无法统一治理，控件表面与叠色语义错位 |
| 15 | 中 | Issue 模板三语混排、字段冗余，填写体验差 | 贡献者填写成本高，信息收集效率低 |
| 16 | 低 | 新增组件登记点过多且全靠手改 | 易漏登记，文档/产物不一致 |
| 17 | 低 | `dev` 脚本用 `&` 启动后台进程 | 进程残留、服务暴露局域网 |
| 18 | 低 | 发布流程存在已知取舍 | 版本/tag 不一致、preview 标签本地过期 |
| 19 | 低 | 安装了用不到的 Storybook addon | 安装与启动开销 |
| 20 | 低 | 未定稿设计草稿混入正式设计目录且文件名拼写错误 | agent/新成员易把草稿当既定组件规范参考 |


---

## 高优先级

### 1. CI 与 Git Hook 都不运行测试

- **证据**：
  - `.github/workflows/deploy.yml:58` 只执行 `pnpm build:all`。
  - `.github/workflows/release.yml` 只做构建与打包，无测试步骤。
  - `.husky/pre-commit`、`.husky/pre-push` 都只执行 `pnpm build:all`。
  - 单测仅 `src/locale/test/controller.test.ts`、`src/locale/test/index.test.ts` 两个文件；6 个组件均无单测。
  - `test:coverage` 只覆盖 `unit` 项目，覆盖率基本只反映 locale。
  - `vitest.config.ts` 中 `unit` 项目配置为 `environment: 'node'`（无 DOM 环境），直接写 Lit 组件挂载测试会失败，是组件单测空白的客观成因之一。
  - `src/stories/*.ts` 中没有任何 `play` 测试函数或断言（检索为 0），`pnpm test:browser` 当前主要退化为「story 渲染不报错」的冒烟检查，缺少交互断言。
- **影响**：测试写了但没有任何自动触发点，组件行为（事件、表单、键盘、a11y）回归只能靠人工发现。
- **建议**：
  - CI 增加 `pnpm test` 与 `pnpm test:browser` 任务，并作为合并前必过项。
  - 组件行为测试优先在已有 `@vitest/browser-playwright` 浏览器环境下编写，或给 Stories 补充 `play` 函数（基于 `@storybook/test`）复用 `--project=storybook` 通道；优先补可取消 `dv-change` 回滚、表单重置不派事件、通知关闭按钮不触发 `onClick` 等已修过 bug 的回归用例。

### 2. pre-commit / pre-push 都执行完整 `build:all`

- **证据**：`.husky/pre-commit` 与 `.husky/pre-push` 内容相同，均执行 `pnpm build:all`（包含组件构建、VitePress 文档构建、Storybook 构建）。
- **影响**：每次 `git commit` 都要跑完整构建，耗时高，开发者容易习惯性使用 `--no-verify`，导致门禁形同虚设；与 CI 重复。
- **建议**：
  - `pre-commit` 只做快速检查（lint-staged / format / 类型检查）。
  - `pre-push` 跑 `build` + `test`。
  - 完整 `build:all` 留给 CI。

### 3. 无 lint / format 配置

- **证据**：仓库根目录无 eslint / prettier / stylelint / biome 配置文件，`package.json` 也没有对应脚本；代码风格仅靠 AGENTS 约定与人工把关。
- **影响**：多开发者、多 agent 协作时格式与规则容易漂移，review 成本上升。
- **建议**：至少引入 ESLint（TypeScript）、Stylelint（SCSS）、Prettier，并接入编辑器与 CI。

---

### 4. 暗色 `class` 选择器在 `global.scss` 漏写 `body` 自身形式

- **证据**：
  - `src/styles/global/global.scss:129-132` 暗色选择器只有 `body[theme-mode="dark"]`、`body .dockv-theme-mode-dark`（空格后代选择器）、`:host([theme-mode="dark"])`、`:host .dockv-theme-mode-dark`，漏掉了 `body.dockv-theme-mode-dark` 与 `:host(.dockv-theme-mode-dark)`；而亮色块（`:10-15`）两者都有。
  - `src/styles/global/palette.scss:208-212` 基础色盘暗色块包含 `body.dockv-theme-mode-dark`。
  - 暗色 `--dockv-color-bg-0` 为深色 `hsl(240, 8%, 9%)`（`global.scss:206`）、`--dockv-color-text-0` 为白色（`:213`），亮色对应为白底黑字（`:90`、`:97`）。
  - `docs/global-config.md:56` 的原理示例还写了代码中不存在的 `:host .dockv-theme-dark`（漏 `-mode`）。
- **影响**：在 `<body class="dockv-theme-mode-dark">` 上挂 class 时，基础色盘（`palette.scss`）翻成暗色，但功能色背景/文字（`global.scss`）仍是亮色，页面主题「半明半暗」错配。更关键的是：契约规定未来 `theme-mode="auto"` 正是通过追加 `.dockv-theme-mode-dark` class 而不改属性来切换的，`auto` 一旦实现到 `body` 上将直接命中该缺陷。
- **建议**：
  - 将 `global.scss` 暗色选择器补齐为与亮色块完全对称的 6 个选择器（补上 `body.dockv-theme-mode-dark` 与 `:host(.dockv-theme-mode-dark)`），并核对 `palette.scss` 保持一致。
  - 修正 `docs/global-config.md:56` 的错误类名为 `.dockv-theme-mode-dark` / `dockv-theme-mode-light`。

### 5. `theme-mode` 选择器只覆盖 `body` 与 `:host`，任意容器与 `html` 不生效

- **证据**：
  - `src/styles/global/palette.scss:3-7,208-212` 与 `src/styles/global/global.scss:11-15,129-132` 的亮暗块只写了 `body[theme-mode="..."]`、`body.dockv-theme-mode-*`、`body .dockv-theme-mode-*`、`:host([theme-mode="..."])`、`:host(.dockv-theme-mode-*)` 几类选择器，没有通用的 `[theme-mode="light|dark"]`，也没有 `html` / `:root` 形式。
  - `docs/global-config.md:25` 明确承诺「将 `theme-mode` 属性挂载在任意容器元素上，该容器内的所有 DockV 组件自动切换对应色值」，`:38` 也给出了 `<div theme-mode="auto">` 示例。
  - 实测结果：
    - `<body theme-mode="dark">` ✅；
    - `<html theme-mode="dark">` ❌（无 `html[...]` 选择器，body 仍走默认亮色）；
    - `<div theme-mode="dark">` ❌（无通用属性选择器）；
    - `<div class="dockv-theme-mode-dark">` ✅（命中 `body .dockv-theme-mode-dark`，但 `body` 自身 class 受第 4 条影响）；
    - 组件宿主 `<dv-button theme-mode="dark">` ✅（命中 `:host([theme-mode="dark"])`）。
  - 文档站看起来正常，是因为 `docs/.vitepress/theme/index.ts:61-68` 把 VitePress 亮暗状态直接写到了 `body` 属性上，刚好命中唯一支持的形式。
- **影响**：文档承诺的「任意容器子树局部覆盖」实际不可用，`<div theme-mode="dark">` / `<html theme-mode="dark">` 均无效果，使用方会误以为组件库主题失效。
- **建议**：
  - 将 `palette.scss` 与 `global.scss` 的亮暗块统一改为通用选择器：`[theme-mode="light"]` / `[theme-mode="dark"]`、`.dockv-theme-mode-light/dark`，保留 `body` 默认亮色并补 `html` / `:root` 支持；Shadow 内保留并补全 `:host(...)` 形式。
  - 注意亮色块在前、暗色块在后，并验证嵌套容器（暗色 body 内 `theme-mode="light"`）的覆盖顺序；补充对应测试或 Story 验证矩阵。
  - 若短期不打算支持任意容器，则必须同步修正 `docs/global-config.md` 的承诺与示例。

## 中优先级

### 6. Node 版本未锁定

- **证据**：CI 使用 Node 26（`.github/workflows/deploy.yml`、`release.yml`）；`package.json` 只有 `devEngines.packageManager`，没有 `engines.node`；仓库根目录无 `.nvmrc`。
- **影响**：本地使用 Node 20/22 时可能出现与 CI 不一致的行为或构建差异。
- **建议**：补充 `engines.node: ">=26"` 与 `.nvmrc`（或 `.node-version`）。

### 7. 类型声明产物包含 stories

- **证据**：`tsconfig.build.json` 的 `include: ["src"]` 只排除了 `src/**/test/**`，当前 `dist/` 中存在 `dist/stories/*.stories.d.ts`，其类型引用 `@storybook/web-components-vite`（devDependency，不会随包发布）。
- **影响**：发布产物冗余，且声明文件引用了消费方不会安装的依赖类型。
- **建议**：在 `tsconfig.build.json` 中排除 `src/stories`。

### 8. 「支持 tree-shaking」与实际产物不符

- **证据**：
  - `vite.config.ts:5` 注释与 `design/DESIGN.md:10,15,28,112` 均声称 ES 产物支持 Tree-shaking / 按需加载（注：`README.md` 未作此声称；`docs/components/icon.md:415` 的「tree-shaking 说明」仅指 Iconify 图标数据按需加载，与本条无关）。
  - ES 产物为单一入口 `dockv-ui.es.js`（约 152 KB），包含全部组件。
  - `src/index.ts` 统一导出，组件模块顶层通过 `@customElement` 注册自定义元素（副作用）。
  - `package.json` 的 `exports` 只有根入口，没有按组件的子路径导出，也未声明 `sideEffects`。
- **影响**：消费方 `import { Button } from "dockv-ui"` 实际会带入全部组件，文档表述会误导使用者。
- **建议**：二选一：
  - 按组件拆分入口并补充 `exports` 子路径与 `sideEffects` 声明；
  - 或修正 `design/DESIGN.md` 与 `vite.config.ts` 注释中的 tree-shaking 表述（`AGENTS.component.md` 中的相关表述已改为说明当前受限现状）。

### 9. `build` 重复执行类型检查

- **证据**：`package.json` 中 `"build": "tsc --noEmit && pnpm build:components ..."`，而 `build:components` 内部又包含 `tsc --noEmit`。
- **影响**：完整构建多跑一遍全量类型检查，浪费构建时间。
- **建议**：去掉其中一处，保持只检查一次。

---

### 10. 全量 CSS 包含大量进不了 Shadow DOM 的内部类死规则

- **证据**：
  - 组件 TS 通过 `import styles from "../styles/components/<name>.scss?inline"` 与 `unsafeCSS` 将内部样式注入 Shadow Root；同时 `src/styles/index.scss` 又将所有组件 SCSS 编译进 `dist/dockv-ui.css`。
  - 实测当前 `dist/dockv-ui.css`（约 90 KB）的 245 个规则块中，有 176 个块只含 `.dockv-*` 内部类选择器而不含 `:host`（如 `.dockv-icon`、`.dockv-icon svg`）——它们位于 document 样式表中，无法选中 Shadow Root 内部元素。外部 CSS 真正必需提供的是 `palette.scss` 基础色盘三元组与 `body` 上的 `--dockv-color-*` 全局 token。
  - 文档已开始教用户使用 `!important` 覆盖 `:host` 变量（`docs/components/button.md:401`）。
- **影响**：JS（`?inline`）与 CSS 产物重复背负样式，全量 CSS 大部分为死代码；使用者误以为写 `.dockv-*` 类选择器或引入全量 CSS 即可定制内部样式，结果被 Shadow DOM 隔离挡住；组件样式选择器挂载位置不统一还诱发了裸 `:host` 覆盖外部暗色 token 的历史 bug（PR #15）。
- **建议**：
  - 将对外分发的 `dockv-ui.css` 收敛为「纯全局 Token 层」（`palette.scss`、`variable.scss` 及 `global.scss` 中挂在 `body` 上的 token 映射），组件内部类样式只保留在 Shadow DOM 的 `?inline` 样式中。
  - 调整 `test/index.html` 与文档中的样式定制指引，统一引导使用 CSS 变量覆盖与 `::part`（按需补充 `part`），减少 `!important` 教程。

### 11. `dependencies` 与 `peerDependencies` 重复声明 `lit` / `@iconify/iconify`

- **证据**：`package.json` 的 `dependencies` 与 `peerDependencies` 一字不差地同时声明了 `"lit": "^3.3.3"` 与 `"@iconify/iconify": "^3.1.1"`；而 `vite.config.ts` 的 ES 构建又按 `peerDependencies` 将这两个包外置，注释明确「由用户项目提供，避免重复打包」。
- **影响**：`dependencies` 会被 npm 当作包的直接依赖装入依赖树，`peerDependencies` 又要求宿主提供，两者同时声明语义自相矛盾；当宿主 Lit 版本不完全重合时容易出现两份 `lit` 实例并存（Lit 对多实例敏感，可能引发响应式更新或装饰器异常），也增加依赖审计噪音。
- **建议**：明确唯一策略并二选一清理：推荐将 `lit` 与 `@iconify/iconify` 放在 `peerDependencies` 并在 `devDependencies` 中保留本地开发构建所需版本，`dependencies` 中移除重复项；若希望作为普通依赖自动安装，则只保留 `dependencies` 并重新评估构建外置策略。

### 12. 正式使用文档展示未实现功能、不存在组件及违规警示块

- **证据**：
  - `docs/global-config.md:217,222,227` 的使用示例使用 `<dv-date-picker>`，但 `src/components/` 中并不存在 DatePicker 组件。
  - 同一文档中 `timezone` 整节、`theme-mode="auto"` 的 `localStorage` / `cookie` / 系统偏好自动解析被写成现成可用功能，但 `src/` 中没有任何对应实现（检索 `timezone` 在 `src`/`scripts` 零命中，主题自动探测无 `localStorage`/`matchMedia` 读取代码）。
  - `docs/` 中存在多处违反 `AGENTS.md` 警示块规范的 `> [!...]` 写法（规范要求仅允许 `NOTE`、`TIP`、`IMPORTANT`、`WARNING`、`CAUTION` 五种且类型标记**全大写**）：
    - 非标准类型大写：`notification.md:292,330`（`[!INFO]`）、`:453`（`[!DANGER]`）。
    - 非标准类型小写：`button.md:176,277,461`（`[!info]`）、`:483`（`[!danger]`）；`icon.md:41,90,381`（`[!info]`）、`:425`（`[!danger]`）。
    - 标准类型小写（违反全大写要求）：`[!tip]`（`global-config.md:9,64,207`、`tokens.md:5`、`icon.md:142`、`button.md:127`）与 `[!warning]`（`icon.md:412`、`button.md:374,423`、`notification.md:542`）。
- **影响**：`docs/` 是对外发布到 GitHub Pages 的正式使用文档，使用者照抄示例会渲染出未定义的空标签，或配置了不生效的属性，直接损害组件库可信度；仓库自身文档也未遵守自定义的文档规范。
- **建议**：
  - 未实现功能的设计契约移至 `design/` 规划文档，或在 `docs/global-config.md` 对应小节顶部用标准 `::: warning 规划中（尚未实现）` 容器明确标注；移除 `<dv-date-picker>` 示例，待组件落地后再补使用示例。
  - 批量规范上述警示块：`info`（含大写）按语境改为 `NOTE` 或 `TIP`，`danger`（含大写）改为 `WARNING` 或 `CAUTION`，小写 `tip` / `warning` 统一改为全大写 `TIP` / `WARNING`。
  - 在 CI 或校验脚本中扫描 `> \[!...\]` 引用块，仅允许全大写的 5 种类型，非法即报错阻断。

### 13. `theme-mode="auto"` 没有运行时实现

- **证据**：
  - `src/` 与 `scripts/` 中检索不到 `localStorage`、`cookie`、`matchMedia` / `prefers-color-scheme` 或任何 `theme-mode` 解析代码，只有 `global.scss` / `palette.scss` 的静态 CSS 选择器。
  - `docs/global-config.md:19` 将 `auto` 定义为默认值，`:65`、`:271-281` 描述了「localStorage → cookie → 系统偏好」解析链与「只追加 `.dockv-theme-mode-*` class、不改属性」的机制，但均未实现。
  - `docs/.vitepress/theme/index.ts:61-68` 的亮暗同步只是文档站自己的 VitePress 主题切换，直接写 `body` 的 `theme-mode` 属性，不属于组件库运行时。
  - 当前 `<body theme-mode="auto">` 或省略属性时不会命中任何暗色规则，实际固定表现为默认亮色。
- **影响**：`theme-mode="auto"` 成为空转配置，默认值语义与文档描述不符；即便未来补齐解析器，也会先撞上第 4 条（`body` 自身暗色 class 缺选择器）与第 5 条（任意容器不生效）。
- **建议**：
  - 明确实现形态后补运行时：可选「导入即自动初始化」的全局脚本，或导出的 `initTheme()` / `ThemeController`；解析顺序保持 localStorage `dockv-theme-mode` → cookie → `prefers-color-scheme`，结果只追加 `.dockv-theme-mode-light/dark` class，不修改 `theme-mode` 属性。
  - 监听系统主题变化（`matchMedia` change）与存储变化，并用 MutationObserver 处理动态新增的 `theme-mode="auto"` 容器；若采用自动初始化，需保证与 `LocaleController` 类似的共享 observer、可释放。
  - 在实现前，至少在 `docs/global-config.md` 标注 `auto` 尚未实现；实现后补充对应测试（含嵌套容器与显式 `auto` 解除上级约束）。

---

### 14. Design System Token 层不完整，部分 token 语义设计不合理（如 `fill-*` 半透明）

> 背景：规划中的 🟣 第三层 Design System（Token + DSM + Theme + Scoped Theme）需要统一承载颜色、阴影、动画等设计决策，目前组件层仍散落大量未收口的局部变量与硬编码值。

- **证据**：
  - **缺失公共 token 类别**：`src/styles/global/variable.scss` 只有字体、字号/字重/行高、圆角、间距、图标尺寸等 token，没有阴影（elevation）、动效时长/缓动（motion）、层级（z-index）、透明度等统一 token。
  - **阴影散落硬编码**：`notification.scss:8` 的 `--dockv-notification-shadow: 0 4px 12px rgba(0, 0, 0, 0.12)`、`switch.scss:24` 的 `--dockv-switch-thumb-shadow`、`switch.scss:193` 的轨道内描边 `box-shadow` 均各自写值，无全局阴影层级可复用。
  - **动效参数散落硬编码**：`notification.scss:18-22` 自行定义进出场时长/缓动/位移，`switch.scss:74-75` 自定义 `250ms` 与 `cubic-bezier(0.4, 0, 0.2, 1)`，`button.scss:57-61` 直接写 `0.1s`，`icon.scss:25` 写死 `2s linear infinite`；组件间无法统一调整节奏，也缺少全局 `prefers-reduced-motion` 的统一降级开关。
  - **`fill-*` 半透明语义错位**：`global.scss:85-87`（亮色）与 `:201-203`（暗色）把 `--dockv-color-fill-0~2` 定义为带 alpha 的叠加色（如亮色 `hsla(0, 0%, 0%, 0.04)`）。它适合做 hover/active 叠层，但一旦被当作控件表面背景，就会透出下层内容；`switch.scss:37-59` 已因「轨道必须是不透明控件」被迫改用 `hsl(var(--dockv-grey-*))` 与 `color-mix(..., var(--dockv-color-bg-1))` 绕开 `fill-*`。
  - **色觉/对比度与叠色冲突**：全色盲/高对比度下需要靠明度差与不透明边界保证识别，而半透明填充与下层 `bg-*` 混合后的实际色值不可控，容易既达不到对比度又难以和 `bg-color` 对齐（参见 [Issue #43](https://github.com/dockv/dockv-ui/issues/43) 的讨论）。
- **影响**：设计系统无法「一处改、全局生效」地统一阴影与动效；组件各自发明参数，后续做 DSM/Theme 时难以收敛；`fill-*` 同时承担「半透明叠层」与「控件表面」两种语义，导致组件在无障碍对比度、亮暗主题、叠色场景下反复打补丁，使用方也难以预测覆盖结果。
- **建议**：
  - 在全局 token 层补齐设计系统基础类别：阴影层级（如 `--dockv-shadow-1~5`）、动效（`--dockv-duration-*`、`--dockv-easing-*`，配合统一的 `prefers-reduced-motion` 策略）、`z-index`、焦点环等，并让组件私有变量回退到这些公共 token。
  - 明确区分「半透明叠加色」与「不透明控件表面色」：`fill-*` 仅用于叠层/状态反馈；控件表面统一使用不透明 token（如新增语义化的 `surface-*` 或继续使用 `bg-*`），禁止把 `fill-*` 当背景底色。对需要对比度兜底的组件，提供专门的语义 token（如禁用态表面色），不要用 `color-mix` 临时拼凑。
  - 为 token 建立文档与校验：在 `docs/tokens.md` 标明每个 token 的语义、适用场景与禁用场景；补充暗色/亮色、`forced-colors`、全色盲模拟下的检查方式；新组件接入前先对齐 token 映射表。
  - 该问题属于架构级改造，建议在冻结新组件期间与第 4、17、18 条主题问题一起设计（Scoped Theme 需要通用选择器与完整 token 层同时到位）。

### 15. Issue 模板三语混排、字段冗余，填写体验差

- **证据**：
  - `.github/ISSUE_TEMPLATE/bug_report.yml` 与 `feature_request.yml` 中所有字段 `label` 均为「中文 | English | 日本語」三语并列，`description` 与 `placeholder` 又各自重复三语；而 `description` 实际只有英文，与三语 `label` 不一致，视觉上非常拥挤。
  - `feature_request.yml` 共 5 个 textarea（`description`、`motivation`、`behavior`、`design-reference`、`additional`）加 `checklist`、`contribute`：`description` 与 `motivation` 语义高度重叠，`design-reference` 与 `additional` 可合并为补充材料。
  - `bug_report.yml` 必填项多达 10 个（3 条必选 checklist + `description`、`steps`、`expected`、`actual`、`version`、`browser`、`os`、`usage`）：浏览器 / 系统 / 使用方式拆成 3 个独立 input，`expected` 与 `actual` 拆成 2 个必填 textarea，简单问题也要填很久。
  - `bug_report.yml` 的 `reproduction-code` 使用 `render: html`，但 placeholder 里放的是 Markdown 代码围栏，预览渲染可能不按预期显示为代码块。
  - `config.yml` 的 `contact_links`（Discussion / README）同样是三语混排。
- **影响**：贡献者填写成本高，模板文字淹没用户实际填写内容；维护者收集到的信息结构不统一、效率低；模板语言也与仓库中文为主的 README、docs、design 文档风格不一致。
- **建议**：
  - 统一语言策略：推荐中文单语（与仓库文档一致），或中英双语（`label` 中文 + 一行英文说明）；不再三语堆叠。
  - Feature Request 精简：合并 `description` + `motivation` 为「需求与场景」，合并 `design-reference` + `additional` 为「参考与补充」，保留「期望行为」与贡献意愿；前置检查合并为 1 条。
  - Bug Report 精简：前置检查合并为 1 条；`browser` / `os` / `usage` 合并为一个「环境信息」字段（用示例占位），保留 `version`；`expected` 改为选填或与 `actual` 合并；复现代码去掉 `render: html`；总必填项从 10 个降到 4–5 个。
  - `config.yml` 的 `contact_links` 同步改为单语；修改后用 GitHub Issue Form 预览校验必填项与占位符渲染。

## 低优先级

### 16. 新增组件登记点过多且全靠手改

- **证据**：新增一个组件需要同步修改 `src/index.ts`、`src/styles/index.scss`、`docs/.vitepress/config.ts`（侧边栏）、`docs/components/index.md`（卡片）、`test/index.html`、`src/stories/<name>.stories.ts`，以及 `design/` 与 `docs/` 下的文档。
- **影响**：漏改任意一处都会出现「文档有、产物没有」或「组件能渲染、样式没编进去」等问题。
- **建议**：编写生成器或 CI 校验脚本，检查导出、样式汇总、侧边栏、总览卡片、stories、文档是否齐全。

### 17. `dev` 脚本用 `&` 启动后台进程

- **证据**：`"dev": "pnpm dev:docs --host & pnpm dev:storybook"`。
- **影响**：前台进程退出后后台 docs 进程不会自动清理，容易残留并占用端口；`--host` 会把文档服务暴露到局域网。
- **建议**：使用 `concurrently` 或 `pnpm -r --parallel` 统一管理子进程与退出信号；确认是否真的需要 `--host`。

### 18. 发布流程存在已知取舍

- **证据**：
  - `release.yml` 只创建 GitHub Release，不自动发布 npm。
  - `preview` 标签由 CI 每次 push `main` 强制前移，本地已存在的同名标签不会随 `git fetch` 自动更新。
  - 历史事故：`v0.1.1-beta` 标签指向的提交中 `package.json` 为 `0.1.1-beta`，但后续合并把 `main` 的 `package.json` 覆盖回 `0.1.0-beta`。
- **影响**：版本与 tag 可能不一致；本地 `preview` 标签长期过期，容易误判最新预览。
- **建议**：
  - 增加 CI 校验：`v*` tag 名（去 `v`）必须等于 `package.json` 的 `version`，且 `main` 版本不低于最新版本 tag。
  - 文档说明 `preview` 标签需要 `git fetch --tags --force origin` 才能同步，或改用远程跟踪引用查看。
  - 明确未来 npm 发布步骤（预发布 `--tag beta`，正式版去 `-beta` 发 `latest`）。

### 19. 安装了用不到的 Storybook addon

- **证据**：`.storybook/main.ts` 的 addons 中包含 `@storybook/addon-onboarding`。
- **影响**：组件库文档站通常不需要新手引导，增加安装与启动开销。
- **建议**：确认无使用后移除。

---

### 20. 未定稿设计草稿混入正式设计目录且文件名拼写错误

- **证据**：`design/components/from.md` 文件名将表单 `form` 拼写为 `from`；该文件是 Switch 开发阶段遗留的「表单非法态设计草稿」（见 PR #55 说明），却与 `button.md`、`switch.md`、`tag.md` 等正式组件设计文档平级放在 `design/components/` 下。
- **影响**：`AGENTS.md` 与 `AGENTS.component.md` 的工作流均要求 agent 在阶段 1 重点阅读 `design/components/` 下的设计文档以理解组件框架与规范。零上下文的 agent 容易把这份未定稿草稿（以及错误的 `from` 命名）当作现有设计约定进行引用和模仿。
- **建议**：将该草稿移入 `design/drafts/`（或 `design/proposals/`）目录，重命名为语义清晰的名字（如 `form-validation.md`）并在文首标注「未定稿草稿」；正式 `design/components/<name>.md` 只保留已定稿或按组件粒度编写的文档。
