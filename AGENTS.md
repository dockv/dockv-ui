# AGENTS.md

## 命令

```bash
pnpm dev              # 启动文档站与 Storybook
pnpm dev:docs         # 启动文档站
pnpm dev:storybook    # 启动 Storybook（6006 端口）
pnpm test             # 运行单元测试
pnpm test:browser     # 运行浏览器测试
pnpm test:coverage    # 生成单元测试覆盖率
pnpm build            # 完整构建（含类型检查）
pnpm build:types      # 生成类型声明
pnpm build:components # 构建 JS（ES + UMD）
pnpm build:styles     # 编译样式
pnpm build:locales    # 构建语言包
pnpm build:all        # 完整构建 + 文档 + Storybook
pnpm build:docs       # 构建文档站
pnpm build:storybook  # 构建 Storybook
pnpm preview:docs     # 预览文档构建产物
```

## 工作流

> 组件开发的完整框架特点、编码规范与代码骨架模板见同目录的 [AGENTS.component.md](./AGENTS.component.md)；本节为流程总览，分支命名、提交信息格式、版本与 CI 细则见本文件后续章节。多开发者协作时，按「Issue 立项 → Discussions 方案讨论 → `feat/<name>` 分支开发 → PR 合入 `main`」推进，与下述三阶段一一对应。

1. **调研、立项与设计（GitHub Issue → Discussions → 设计文档确认）**
   - 确认需求与查重：根据开发者的描述明确本次开发的组件与范围，检索 [GitHub 仓库](https://github.com/dockv/dockv-ui) 是否已有对应 Issue 或 Discussion；若没有需求单，在 GitHub 新开 Feature Issue（说明需求背景、组件定位与预期行为，参考现有 Feature Issue 模板）。
   - 阅读与调研：阅读 `design/DESIGN.md`、`docs/global-config.md`、`docs/tokens.md` 及 `design/`、`docs/` 下同类组件的设计文档与使用文档；总结相关历史 Issue、Pull Request、Discussion，并收集主流 UI 库资料（见「参考资料」）。
   - 讨论方案（先会话内对齐，再 GitHub 评审）：agent 先在与开发者的当前对话中沟通设计方向与初步方案，信息不足时主动向开发者追问；方案初步成形后，整理发到 GitHub **Discussions（Design 分类）** 新建设计讨论帖（关联对应 Issue），供**开发者与开发者之间**讨论评审，再将讨论意见带回会话与开发者对齐（若纯单人开发无外部协作者，可直接与开发者确认跳过等待外部讨论）。
   - 新建开发分支：方案方向明确后、**写入任何仓库文件前**，从最新 `main` 新建分支 `feat/<name>`（全部小写，如 `feat/tag`）。后续设计文档、使用文档与代码都在该分支上修改和提交，**禁止直接在 `main` 分支上修改或提交**。
   - 编写设计文档：在该分支的 `design/components/<name>.md` 编写设计文档（格式参考该目录已有文档，聚焦**组件设计**而非具体实现方案），结合开发者补充意见与 Discussion 反馈调整，**开发者确认后**进入下一阶段。

2. **定义 API 契约（会话内对齐颗粒度 → GitHub 评审 → 开发者定稿 API 表格）**
   - **优先与当前开发者直接讨论（会话内优先）**：agent 优先在当前对话中与开发者对齐颗粒度，围绕属性、事件、插槽等提出具体的 API 草案、备选方案与取舍建议，根据开发者的追问与补充迭代。信息不足或有歧义时**先主动询问当前开发者**，不要把尚未成形的问题直接丢到 GitHub 上代替当面沟通。
   - **GitHub 用于开发者之间的讨论确认**：API 方案在当前会话中初步对齐后，将其整理发布到对应的 GitHub Discussion（或关联 Issue）中，供**开发者与开发者之间**讨论与评审确认；agent 将 GitHub 上的外部意见汇总带回当前会话与开发者对齐，直至方案定稿。
   - 在该分支由开发者编写 `docs/components/<name>.md`，定义 API 表格（属性、HTML 属性、事件、插槽等）。该 API 表格是实现阶段的契约依据，开发者完成定义并确认后再开始编码。

3. **实现、验证与合并（编码验证 → PR 合入 `main` → 版本与 Tag）**
   - 在该分支上依据已确认的 `docs/components/<name>.md` API 表格与设计文档实现 `src/components/<name>.ts`（Lit 组件）与 `src/styles/components/<name>.scss`，并在 `src/index.ts` 中导出组件类与类型（模块导入时的 `@customElement` 副作用会注册标签）。
   - 补全 `docs/components/<name>.md` 的其余使用文档内容（基础用法、示例、推荐做法等），确保与已定义的 API 一致；在 `src/styles/index.scss` 汇总样式、`docs/components/index.md` 添加总览卡片、`docs/.vitepress/config.ts` 添加侧边栏入口。
   - 文档站 `config.ts` 已将 `dv-*` 识别为原生自定义元素（`isCustomElement`），通常无需在 `docs/.vitepress/theme/index.ts` 注册 Vue 包装组件，但需确保使用组件的文档页或演示组件已 import 组件模块，避免标签未升级。
   - 创建 `src/stories/<name>.stories.ts` 验证展示方式；补充 `test/index.html` 手动测试项，运行 `pnpm build` 及必要的构建检查。
   - 向 `main` 提交 Pull Request：标题遵循 `<emoji> <type>: <subject>`（如 `✨ feat: 新增按钮组件`），正文用 `- ` 无序列表逐项列举改动并关联需求 Issue（如 `Closes #<issue号>`）；CI 构建与审查通过后，由开发者 merge 入 `main`。
   - 合并入 `main` 后，按本文件「版本管理」一节递增版本号、更新 `package.json` 并打对应的 `v` 前缀 git tag。

## 参考资料

推荐参考的 UI 库：
  - [semi design](https://semi.design/)
  - [shadcn UI](https://ui.shadcn.com/)
  - [Element Plus](https://element-plus.org/zh-CN/)
  - [Kun UI](https://ui.kungal.com/)
  - [MUI](https://mui.com/)
  - [arco design](https://arco.design/)
  - [Ant Design](https://ant.design/index-cn)

不同编程语言，但是可以参考的 UI 库：
  - [Miuix](https://compose-miuix-ui.github.io/miuix/zh_CN/)
  - [MyGO!](https://mygo.run/zh)
  - [CPUI](https://cpui.io/zh-cn/)

## 命名约定

- 自定义元素标签：`dv-{name}`（如 `<dv-button>`、`<dv-icon>`）。
- 组件类名：`{Name}`，不带前缀（如 `Icon`）。
- 源码文件：`src/components/{name}.ts`（如 `src/components/icon.ts`）。
- 样式文件：`src/styles/components/{name}.scss`（如 `src/styles/components/icon.scss`）。
- 组件内 CSS 类：`dockv-{name}-{element}`（如 `.dockv-icon-spin`）。
- 自定义事件：`dv-{event-name}`（如 `dv-click`）。
- CSS 自定义属性：`--dockv-{name}-{property}`（如 `--dockv-icon-size-md`）。

## 架构

- **组件库**：Lit（Web Components），参考示例见 `src/components/icon.ts`。入口文件 `src/index.ts` 导出所有组件。
- **Storybook**：框架为 `@storybook/web-components-vite`。stories 位于 `src/stories/`，使用 `html` 标签模板直接引入并渲染 Lit 组件，不涉及 Vue。
- **文档站**：VitePress，通过 `.github/workflows/deploy.yml` 部署到 GitHub Pages。

## TypeScript 配置

- `erasableSyntaxOnly: true`：禁止使用枚举、构造函数参数属性、命名空间；需要时使用 `import type`。
- `verbatimModuleSyntax: true`：纯类型导入/导出必须使用 `import type` 和 `export type`。
- `noUnusedLocals: true`、`noUnusedParameters: true`。
- `experimentalDecorators: true` + `useDefineForClassFields: false`：Lit 的 `@property()` 和 `@customElement()` 装饰器所必需。

## 测试

- **自动化测试**：Vitest，单元测试位于 `src/**/test/`，用 `pnpm test` 运行；`pnpm test:browser` 运行 Storybook 浏览器测试。
- **手动测试**：`test/index.html` 是 **手动测试页**，引入 `dist` 构建产物（UMD + 全量 CSS），覆盖各组件主要属性 / 事件 / API 的可视化验证。改动组件后需先执行 `pnpm build` 生成最新 `dist` 产物（若同时改动了文档站或 Storybook 则执行 `pnpm build:all`），再打开该页查看实际渲染效果。

## 分支策略

- `main` 为受保护分支：**禁止直接在 `main` 上任何提交、修改**（含直接 push）。
- 所有功能 / 修复 / 文档 / 构建改动都必须**先新建独立分支**，通过 Pull Request 合入 `main`。
- 分支命名采用**斜杠命名空间**风格，格式 `类型/简短描述`（全部小写，描述用连字符 `-` 连接），类型模块如下：
  - `feat/*`：新功能 / 新组件（如 `feat/button`、`feat/divider`）。
  - `fix/*`：缺陷修复（如 `fix/notification-close`）。
  - `docs/*`：文档改动（如 `docs/readme-alert`）。
  - `chore/*`：构建 / CI / 配置等杂项（如 `chore/ci-upgrade`）。

## CI

- 推送到 `main` 以及面向 `main` 的 PR 会触发 `.github/workflows/deploy.yml`，执行 `pnpm build:all`；推送到 `main` 时还会把 VitePress 文档站部署到 GitHub Pages。构建环境为 Node 26 与 pnpm 11.11.0。

## Git Hook（本地验证）

- 仓库配置了 Husky 本地钩子（见 `.husky/`），**对任意分支的 commit / push 生效**，不受 CI 只跑 `main` 限制：
  - `pre-commit` 与 `pre-push` 均执行 `pnpm build:all`（类型检查 + JS + 样式 + 类型声明 + 文档 + Storybook）。
  - 构建失败会**阻止**该次 commit / push，作为提交前的编译验证兜底。

## 提交规范

- 提交信息（commit message）采用 **Angular 风格**：`<emoji> <type>: <subject>`（如 `✨ feat: 新增按钮组件`），`type` 前需带上面对应的 emoji：
  - `🎉` `init`：项目初始化。
  - `✨` `feat`：新功能 / 新组件。
  - `🐛` `fix`：缺陷修复。
  - `📃` `docs`：文档改动。
  - `🌈` `style`：样式 / 格式调整（不影响逻辑）。
  - `🦄` `refactor`：重构，不新增功能也不修 bug。
  - `🎈` `perf`：性能优化。
  - `🧪` `test`：新增 / 修改测试。
  - `🔧` `build`：构建脚本 / 依赖等改动。
  - `🐳` `ci`：CI 配置文件改动。
  - `↩` `revert`：回滚提交。
- body 若含多项内容，需用 `- ` 写成 Markdown 无序列表，逐项列举（如 `- 修复关闭按钮无法点击。`、`- 补全类型导出。`）。
- PR 的标题与 Commit 提交信息保持一致，同样使用 `<emoji> <type>: <subject>` 格式；PR body 若含多项内容也需用 `- ` 写成 Markdown 无序列表逐项列举。

## 版本管理

- 所有版本号严格遵循 [SemVer 语义化版本规范](https://semver.org/lang/zh-CN/)：格式 `主版本.次版本.修订版本`（如 `1.2.3`），可带 `-预发布版本`（如 `1.2.3-beta.1`）。
- 版本字段与 tag 一一对应，遵循仓库现有 `v` 前缀风格：
  - `package.json` 的 `version` 字段不带 `v`（如 `0.2.0-beta.1`）。
  - `git tag` 与 GitHub Release 标签带 `v` 前缀（如 `v0.2.0-beta.1`）；`.github/workflows/release.yml` 仅由推送 `v*` tag 触发（带 `-` 等预发布后缀的 tag 会自动标记为 `--prerelease`），不带 `v` 前缀不会触发发布流程。
- **递增规则**：
  - 新增组件（向后兼容的新增功能）：升次版本号 `y`（`x.y.z` → `x.(y+1).0`）。新组件的预览版本依旧带 `-beta` 后缀提示（如 `1.0.0` 之后新增组件发 `1.1.0-beta.1`）。
  - Bug 修复（向后兼容的缺陷修复）：升修订版本号 `z`（`x.y.z` → `x.y.(z+1)`）。
  - 破坏性变更：`0.x` 开发阶段升次版本号 `y`；发布 `1.0.0` 之后破坏性变更**必须升主版本号 `x`**，并在 changelog / Release notes 中明确写出破坏性变更说明。
- **预发布序号（日常迭代统一 `-beta.N`）**：
  - 日常预发布迭代统一使用 `-beta.N` 且 `N` 递增（首个预发布从 `-beta.1` 开始，如 `0.2.0-beta.1` → `0.2.0-beta.2`）。
  - 仅当确定某版本只发一次预发布时，才可使用无序号 `-beta`（如 `0.2.0-beta`）。
  - **SemVer 排序坑**：`0.2.0-beta < 0.2.0-beta.1 < 0.2.0-beta.2`（无序号 `-beta` 优先级低于 `-beta.N`）。一旦发过 `-beta.N`，后续预发布必须继续递增 `N`，**绝不能退回无序号 `-beta`**（包管理器会判定它是更旧的版本）。
- **修改 `version` 与打 tag 的时机（防合并覆盖回退）**：
  - 前提是组件开发已完成、向 `main` 推送并通过 PR merge 合入 `main`（`main` 受保护，禁止直推）。
  - **`feat/*`、`fix/*` 等功能或修复分支一律禁止修改 `package.json` 的 `version`**。只在合入 `main` 后，在 `main` 上的独立 release 提交（如 `🔧 build: 发布 v0.2.0-beta.1`）中修改 `version` 并打对应 `v` 前缀 tag。
  - 教训案例：此前曾在分支提交 `49e541a` 提前改 `version` 并打 `v0.1.1-beta`，后续 merge `5ff318f` 把 `main` 的 `package.json` 版本覆盖回了旧值，导致 tag 与 `version` 不一致。
  - `version` 修改与 tag 创建由开发者确认后执行；Agent 可协助给出修改建议与 `git tag` 命令，不得在未合并前自行打 tag 或推送。
- **GitHub Release 与 npm 发布规则**：
  - 当前 CI 推 `v*` tag 只创建 **GitHub Release**（`release.yml` 中没有 `npm publish` 步骤，预发布版自动标为 prerelease）。
  - 向 npm 发布包时：**预发布版本（带 `-beta` 后缀）使用 `npm publish --tag beta` 发布**，不影响普通用户默认安装；**正式发布 npm 包时才去除 `-beta` 等预发布后缀**（如 `0.2.0-beta.2` 稳定后发布为 `0.2.0`），发默认的 `latest` tag。
  - 当前处于 `0.x` 快速验证阶段；整体版本稳定后升到 `1.0.0` 正式发布。库升到 `1.0.0` 后，新组件的预览版本依然带 `-beta` 后缀作为预发布提示。

## 文档

- 文档标点符号统一：完整叙述句句末添加句号；短列举、专有名词、链接等不加句号。
- 警示块（alert/容器）**仅可使用五种标准类型**：`NOTE`、`TIP`、`IMPORTANT`、`WARNING`、`CAUTION`。类型标记需**全大写**。渲染环境不同语法不同，**写文档前先判断目标平台**，GitHub 与 VitePress 两套用法如下：

  **GitHub 渲染（README、PR、Issue 等）**：GitHub 不支持行内标题与自定义容器，只能使用引用块 `> [!TYPE]`，标题一律用 `####` 作为正文首行，标题与正文之间空一行：

  ```markdown
  > [!WARNING]
  >
  > #### 警告标题
  >
  > 警告正文内容。
  ```

  **VitePress 渲染（docs/ 下的使用/设计文档等）**：VitePress 兼容上文 GitHub 引用块语法，并额外支持行内标题与自定义容器。内容较少用行内标题写法：

  ```markdown
  > [!IMPORTANT] 重要标题
  >
  > 正文内容。
  ```

  包裹内容较多时使用自定义容器 `::: TYPE` 便于排版与增删，结尾用 `:::` 闭合：

  ```markdown
  ::: tip 提示标题
  正文段落一。

  正文段落二。
  :::
  ```
