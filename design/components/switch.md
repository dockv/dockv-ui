## Switch 开关组件

### 定位

`<dv-switch>` 是一个**二元状态切换控件**：用一次操作在“开 / 关”之间翻转，并立刻表达当前状态。它像电灯开关：拨过去，灯就亮；拨回来，灯就灭。用户不需要按“保存”才知道结果。

适合设置项、面板开关、表单布尔值；不适合多选（Checkbox）、互斥单选（Radio）、筛选标签（`<dv-tag checkable>`）或一次性动作（`<dv-button>`）。

#### 与 Tag `checkable` 的边界

| 场景 | 推荐组件 | 原因 |
| --- | --- | --- |
| 设置项开关、表单布尔值 | `<dv-switch>` | 语义是 `role="switch"`，强调状态与即时反馈 |
| 筛选条件、分类多选 | `<dv-tag checkable>` | 视觉是标签集合，强调“选中了哪些项” |
| 一次性动作 | `<dv-button>` | 语义是命令，不是状态 |

### 设计边界与取舍

#### 轨道内文案（v1 不做）

v1 不提供 `checked-text` / `unchecked-text`，也不把任意状态文案塞进轨道：

| 原因 | 说明 |
| --- | --- |
| 布局跳动 | 开启 / 关闭文案长度通常不同，轨道宽度或内部文字变化会让开关“抖一下” |
| 小尺寸可读性 | `sm` 档轨道高度只有 20px，多字文案、长词或图标混排容易拥挤 |
| 多语言长度 | 不同语言同一含义的长度差异很大，固定轨道宽度难以同时容纳 |
| 职责边界 | 基础 Switch 只负责布尔状态和即时反馈；状态文案属于展示层 |

推荐做法：默认插槽写固定动作名称（如“启用通知”），状态文案放在开关外部跟随 `checked` 展示；无可见标签时用 `aria-label`。

不是所有轨道内文案都会跳动。**单字符、等宽短符号或图标**在固定轨道宽度下可以保持稳定（如 `开 / 关`、`0 / 1`、✓ / ✕），适合紧凑布局、没有额外标签空间、需要色觉辅助的场景（诸如：全色盲无法通过颜色辨认开关状态和对应的值）。未来如引入，应作为受限的可选能力：

- 只接受单字符、等宽短符号或图标，不接受长文案。
- 轨道宽度固定，左右状态占位等宽，文字变化不影响布局。
- 轨道内视觉节点设置 `aria-hidden="true"`，状态仍由 `aria-checked` 播报。
- 不改变滑块尺寸、行程与现有 `size` / `shape` 几何。
- 需要独立评审 API（例如独立的 `compact` 形态或专用属性），不复用默认插槽。
- 必须同时验证小尺寸可读性、多语言、色觉辅助、减弱动效和高对比度。

#### 默认标签位置：`end`

默认 `label-position="end"`（标签在开关后），`start`（标签在开关前）作为设置行等场景的显式变体。

| 默认位置 | 位置稳定的元素 | 会随标签长度变化的元素 | 适合场景 |
| --- | --- | --- | --- |
| `end`（默认） | 开关左边界、控件列 | 组件右边界 | 通用默认、独立选项、纵向堆叠 |
| `start` | 标签左边界 | 开关位置 | 设置行，需要父容器配合固定标签列宽或整行两端对齐 |

选择 `end` 的原因：

1. **主控件位置稳定**：组件作为 `inline-flex` 使用时，开关固定在组件左边界；标签变长只会向右延伸，不会让开关左右跳动。
2. **DOM 顺序与视觉顺序一致**：当前 DOM 是 `input / 轨道 → 标签`，默认 `end` 不需要反向布局，读屏浏览顺序自然，后续做 RTL 也少一层反向逻辑。
3. **纵向堆叠自然对齐**：多个开关按列排列时，开关列自然对齐，标签从同一位置开始。
4. **与主流表单控件约定一致**：MUI `FormControlLabel` 默认 `labelPlacement="end"`，shadcn / Chakra 的 Switch 示例也采用控件在左、标签在右。

不把 `start` 设为默认，是因为标签在左虽然符合“先阅读再操作”的设置行顺序，但会让开关位置依赖标签长度；不同长度并排时开关容易参差不齐，必须由父容器额外做固定标签列宽、grid 或整行 `space-between`。当前 `start` 通过 `row-reverse` 翻转视觉顺序，作为默认还会增加读屏顺序和后续 RTL 处理的复杂度。

因此：**组件默认优先保证主控件位置稳定和 DOM 顺序自然；设置行需要“标签左、开关右”时显式使用 `label-position="start"`，并由父布局保证对齐。**

#### 未来扩展：滑块 / 滑槽内图标（暂未实现但方向先固定）

- 不走 `icon` 字符串属性；使用命名插槽承载任意图标节点，支持 `<dv-icon>`、自定义 SVG 和第三方图标。
- 优先考虑 `thumb-on-icon` / `thumb-off-icon`；槽内图标确有需求时再增加 `track-on-icon` / `track-off-icon`，无需 `icon-position` 之类的属性。
- 图标为装饰性内容，插槽容器设置 `aria-hidden="true"`；开关状态仍由 `aria-checked` 播报，无可见标签时仍用 `aria-label`。
- `loading` 时 spinner 优先于滑块图标；插槽内容不改变轨道尺寸、inset 和行程，空插槽不占位。
- 图标能力接入前单独评审尺寸、对比度、色觉辅助、减弱动效和高对比度。

### 视觉与尺寸

#### 尺寸档位与 inset 模型

只保留三档，默认 `md`：

| size | 轨道宽 × 高 | 滑块直径 | 默认 inset | 滑块行程 | 标签字号 | 说明 |
| --- | --- | --- | --- | --- | --- | --- |
| `sm` | 36 × 20px | 16px | 2px | 16px | `--dockv-font-size-sm` | 表格、紧凑表单 |
| `md` | 44 × 24px | 20px | 2px | 20px | `--dockv-font-size-md` | 默认 |
| `lg` | 52 × 28px | 24px | 2px | 24px | `--dockv-font-size-h6` | 触屏、大号表单 |

核心模型是**滑块与滑槽的内间距 `--dockv-switch-thumb-inset`**：

```
thumb-size   = track-height - 2 × inset
thumb-travel = track-width - track-height
```

> [!IMPORTANT]
> inset 是开关比例的“总开关”：
>
> - **正数 inset**：滑块小于轨道，完全装在轨道里（iOS 风格）。
> - **负数 inset**：滑块大于轨道，上下溢出轨道，水平方向在关闭 / 开启两端分别溢出（MUI 风格）。
> - 负数 inset 时轨道和宿主都必须保持 `overflow: visible`，不能裁剪滑块；滑块阴影也要能露出来。
> - 滑块起点位于轨道起始侧 `inset` 处；开启时平移 `thumb-travel`。负 inset 时，关闭态滑块在起始端溢出，开启态滑块在结束端溢出，视觉中心仍然对齐。
> - `thumb-travel` 只取决于“轨道宽度 − 轨道高度”，不随 inset 改变；换 iOS / MUI 配方时滑动距离保持一致。

其他约定：

- 根元素 `min-height: 24px`，让 `sm` 档也有至少 24px 的点击高度，满足 WCAG 2.5.8 的最小目标尺寸。
- 标签与轨道间距默认 `8px`（`--dockv-switch-gap`）。
- 负 inset 会让滑块在视觉上超出轨道边界；如果父容器有 `overflow: hidden`，需要业务侧给开关留出外边距。

#### 轮廓形态（capsule / round / sharp）

与 `<dv-tag>` / `<dv-button>` 一致，形状直接写成布尔属性：`capsule`、`round`、`sharp`，不使用 `shape="..."` 枚举。只改轨道和滑块的圆角，不改尺寸、颜色、inset 和交互。默认形态为 `capsule`。

| 属性 | 轨道圆角 | 滑块圆角 | 视觉气质 | 适用场景 |
| --- | --- | --- | --- | --- |
| 默认 / `capsule` | `var(--dockv-border-radius-full)` | `var(--dockv-border-radius-full)`（正圆） | 现代、轻快、移动端感 | 大多数表单、设置页 |
| `round` | `var(--dockv-border-radius-md)`（6px） | `var(--dockv-border-radius-sm)`（3px） | 企业后台、设置面板、偏正式 | 后台系统、桌面端表单 |
| `sharp` | `var(--dockv-border-radius-sq)`（0） | `var(--dockv-border-radius-sq)`（0） | 终端、工具、复古、硬朗 | 工具类界面、终端风格 |

> [!NOTE]
> 同时声明多个形状属性时，按 CSS 顺序 `sharp > capsule > round` 生效，与 Tag 的类顺序一致。“长方形”不是单独形态：胶囊本身就是“长方形 + 两端全圆角”；`round` 和 `sharp` 是长方形轨道的两种圆角处理。滑块是否为圆形也由同一套形状属性控制，不额外拆 `thumb-shape`。

#### 状态外观

| 状态 | 轨道 | 滑块 | 说明 |
| --- | --- | --- | --- |
| 关（默认） | 中性灰底，兼顾背景辨识度与灰度对比 | 白色，带轻微阴影，位于起始侧 | 不抢视线，但与页面背景、开启态都能区分 |
| 关 + hover | 比默认略深 | 同上 | 只在支持 hover 的设备上生效 |
| 开 | `--dockv-switch-color`（默认 primary） | 白色，滑到结束侧 | 状态一眼可见 |
| 开 + hover | 在种子色上混 12% 黑 | 同上 | 与 Button 的 `color-mix()` 模型一致 |
| 开 + active | 在种子色上混 22% 黑 | 同上 | 按下瞬间给一点“压实”反馈 |
| 按下（未切换） | 保持当前状态色 | 增加实际宽度朝轨道中心方向拉伸（`--dockv-switch-thumb-stretch`，默认 `1.15`），保持胶囊 / 圆角轮廓 | 松手后恢复；仅 `:active` 且非禁用 / 加载时生效；不得使用 `scaleX`，否则圆形滑块会变成椭圆 |
| 焦点 | 轨道外 2px 轮廓 | 同上 | `outline-offset` 需避开负 inset 的滑块溢出，见「iOS / MUI 配方」 |
| 禁用 + 关 | `hsl(var(--dockv-grey-1))` | 不透明浅灰 | 状态仍可区分，但不可操作 |
| 禁用 + 开 | 种子色 35% + `bg-1` 混合 | 不透明降饱和 | 不能因为禁用就“看不出开没开” |
| 加载 | 保持当前开关状态 | 滑块内显示 CSS 旋转指示，颜色跟随滑槽（关闭灰 / 开启强调色） | 不改变状态，只表示“正在处理” |

> [!NOTE]
> 关闭态轨道不能过浅或过深：太接近页面背景会难以辨认控件，太接近强调色会在全色盲 / 灰度模拟下失去开关状态差异。
>
> **Switch 轨道必须是不透明控件表面**：`--dockv-color-fill-2` 是带 alpha 的叠加 token，直接用 `color-mix` 会透出页面背景（hover 甚至比默认更透明），这与 Button 的 `light` / `soft` 半透明语义不同。关闭态改用 `hsl(var(--dockv-grey-1))`，hover 用 `hsl(var(--dockv-grey-2))`，并叠加 1px `hsl(var(--dockv-grey-2))` 内描边；grey 色盘会随主题翻转，在亮 / 暗主题下兼顾边界可见性与开启 / 关闭的明度差。

> [!IMPORTANT]
> 禁用态必须保留“开 / 关”差异；开关的状态本身就是信息，不能因为禁用就统一涂成灰色。

#### 自定义颜色

沿用 Button / Tag 的“种子变量”模型：

- JS 只在 `color` 非空且合法时，向内部根节点写入：
  `--dockv-switch-color: <color>; --dockv-switch-focus-color: <color>`。
- CSS 只消费种子变量：开态背景、hover、active、焦点环、禁用开态全部从 `--dockv-switch-color` 派生。
- `color` 非法时用 `CSS.supports("color", value)` 校验，`console.error` 提示并回退主题 primary。
- 不提供预设色名列表；Switch 只需要一个强调色，预设色盘属于 Tag 的分类语义。

#### iOS / MUI 配方（通过 inset 控制）

不新增 `ios` / `material` 两个独立组件或 shape；两者都是 `capsule`，只是 `inset` 与尺寸比例不同。文档提供两套官方配方：

| 配方 | 轨道宽 × 高 | `thumb-inset` | 滑块直径 | 行程 | 颜色 | 关键点 |
| --- | --- | --- | --- | --- | --- | --- |
| iOS | 51 × 31px | `+2px` | 27px | 20px | `#34C759` | 滑块完全在轨道内；白色滑块 + 阴影；无 ripple |
| MUI | 34 × 14px | `-3px` | 20px | 20px | 主题 primary | 滑块比轨道高，上下各溢出 3px；水平方向在关闭 / 开启两端分别溢出 3px；`overflow: visible` |

按公式验算：

```
iOS：thumb = 31 - 2 × 2 = 27；travel = 51 - 31 = 20
MUI：thumb = 14 - 2 × (-3) = 20；travel = 34 - 14 = 20
```

> [!WARNING]
> MUI 配方下轨道不能写 `overflow: hidden`，否则滑块会被切成一条细片。焦点环画在轨道上时，`outline-offset` 要额外加上溢出量：`2px - min(0px, inset)`。
>
> MUI 的 hover / focus 水波纹不进入基础组件 v1，统一使用焦点环；需要复刻时通过 `part="thumb"` 或外层自定义实现。

### 交互与表单

#### 点击 / 键盘切换

用户点击轨道、点击标签文字或按 `Space`，最终都触发内部 input 的 `click`，统一在 click 上处理：

```mermaid
flowchart TD
  A["点击轨道 / 标签文字或按 Space"] --> B["内部 input click"]
  B --> C{"disabled 或 loading？"}
  C -->|是| D["preventDefault，结束"]
  C -->|否| E["next = !checked"]
  E --> F["派发可取消的 dv-change<br/>detail.checked = next"]
  F --> G{"defaultPrevented？"}
  G -->|是| H["preventDefault<br/>回滚原生预翻转，结束"]
  G -->|否| I["checked = next<br/>同步内部 input 与表单值"]
```

关键点：

- 先派发 `dv-change`；被取消时再 `preventDefault()` 让浏览器回滚原生预翻转，未取消时保留原生翻转并同步宿主状态。
- 外部 `<label for>` 或 `el.click()` 触发的宿主 click 会转发到内部 input，通过 `composedPath()` 判断来源，避免一次操作翻两次。
- 点击标签文字和按 `Space` 走同一条路径，不会出现“鼠标能取消、键盘不能取消”的分叉。
- `loading` 时保留焦点但拦截切换，避免异步请求期间用户连点把状态拨来拨去。

#### 状态与属性同步

- `checked` 变化时同步内部 input 的 `.checked` 与表单值，并反射到宿主属性。
- 外部直接设置 `el.checked = true` 不派发 `dv-change`，只更新视图与表单值。
- 外部直接改 `name` / `value` 时，表单值跟着更新。

#### 表单行为

Switch 是表单控件，采用 **Form-Associated Custom Element + `ElementInternals`**：

```ts
static formAssociated = true;
```

提交规则：

| 场景 | 表单提交结果 |
| --- | --- |
| `checked = true`，`name = "notify"`，`value` 未写 | 提交 `notify=on` |
| `checked = true`，`name = "notify"`，`value = "1"` | 提交 `notify=1` |
| `checked = false` | 不提交该字段（与原生 checkbox 一致） |
| 没有 `name` | 不参与提交，但组件仍可独立使用 |

提交时的数据链路：

```mermaid
flowchart TD
  subgraph sync["组件内部同步"]
    S0["checked / name / value / disabled 变化<br/>或 connected / formAssociated"] --> S1["_syncFormValue()"]
    S1 --> S2{"_effectiveDisabled？"}
    S2 -->|是| S3["setFormValue(null, state)"]
    S2 -->|否| S4{"checked？"}
    S4 -->|是| S5["setFormValue(value, state)<br/>value 默认 on"]
    S4 -->|否| S6["setFormValue(null, state)"]
    S3 --> S7["浏览器保存当前表单值"]
    S5 --> S7
    S6 --> S7
  end

  subgraph submit["表单提交"]
    A["提交按钮 / requestSubmit()"] --> B["浏览器收集表单关联元素"]
    B --> C["读取 dv-switch 当前表单值"]
    C --> D{"有 name 且表单值非 null？"}
    D -->|否| E["FormData 不包含该字段"]
    D -->|是| F["FormData 加入 name=value"]
    E --> G["提交 / new FormData(form)"]
    F --> G
  end

  S7 -.-> C
```

生命周期：

| 回调 | 行为 |
| --- | --- |
| `formResetCallback()` | 恢复到初始 `checked` 属性对应的状态；不派发 `dv-change` |
| `formDisabledCallback(disabled)` | 祖先 `<fieldset disabled>` 时进入禁用态；不修改宿主自己的 `disabled` 属性 |
| `formStateRestoreCallback(state, mode)` | 浏览器前进后退 / 自动填充恢复时，按保存的 `"true"` / `"false"` 恢复状态 |

#### 暂不做的表单能力

- **`required` 校验**：v1 不做。开关“未开启”在很多业务里是合法状态；未来如需要，可在 `ElementInternals.setValidity()` 上增量补充。
- **`readonly`**：原生 checkbox 没有 `readonly`，Switch 也不做，避免出现“能聚焦但不能改”的伪只读态。
- **`indeterminate`**：半选是 checkbox 的语义，不属于二元开关。

### 无障碍细节

#### 可访问名称

优先级从高到低：

1. 宿主 `aria-label`（转发到内部 input）。
2. 默认插槽文案（内部 `<label>` 关联 input，读屏自动读取）。
3. 都没有时，组件没有可访问名称；文档与 Storybook a11y 检查会把它标为必须补齐的用法。

> [!WARNING]
> 不把 `aria-labelledby` 直接转发给 Shadow DOM 内部 input。ARIA IDREF 跨 Shadow 边界行为不稳定；需要外部标签时，把文字放进默认插槽即可。

#### 键盘与焦点

- `Tab` 聚焦内部 input；`delegatesFocus: true` 让宿主 `focus()` 也能把焦点交给内部控件。
- `Space` 切换；`Enter` 不切换，避免在 `<form>` 中误触提交。
- 禁用态使用原生 `disabled`，不进入 Tab 序列。
- 加载态不设 `disabled`，保留焦点，只拦截切换并设置 `aria-busy="true"`。

#### RTL 与语言方向

- 标签文案由默认插槽提供，v1 不新增语言包 key，也不引入 `LocaleController`。
- v1 暂不考虑 RTL：默认 `label-position="end"` 按 LTR 文档流物理右排布（开关在左、标签在右），`start` 按物理左排布；滑块只做物理从左到右位移。后续如需支持，再通过逻辑属性与 `:dir(rtl)` 增量补齐，不影响现有 API。

#### CSS Parts

| part | 说明 |
| --- | --- |
| `switch` | 内部根 `<label>` |
| `track` | 轨道 |
| `thumb` | 滑块 |
| `label` | 标签文字容器 |

### API

#### 属性

| 属性 | JS 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `checked` | `checked` | `boolean` | `false` | 当前是否开启；反射到宿主属性 |
| `disabled` | `disabled` | `boolean` | `false` | 禁用交互，使用原生 `disabled` 语义 |
| `loading` | `loading` | `boolean` | `false` | 加载中：禁止切换、显示加载指示、保留焦点 |
| `size` | `size` | `"sm" \| "md" \| "lg"` | `"md"` | 尺寸档位；非法值回退 `md` |
| `capsule` | `capsule` | `boolean` | `false` | 胶囊形状（默认形态） |
| `round` | `round` | `boolean` | `false` | 圆角矩形形状 |
| `sharp` | `sharp` | `boolean` | `false` | 直角矩形形状 |
| `color` | `color` | `string` | `""` | 自定义强调色；为空或非法时回退主题 primary |
| `name` | `name` | `string` | `""` | 表单字段名 |
| `value` | `value` | `string` | `"on"` | 开启时提交的表单值；未开启时不提交 |
| `label-position` | `labelPosition` | `"start" \| "end"` | `"end"` | 标签相对开关的位置；默认在开关后 |
| `aria-label` | `ariaLabel` | `string` | `""` | 转发给内部 input 的无障碍名称 |

`disabled` 优先级高于 `loading`：两者同时为 `true` 时显示禁用态，不显示加载指示。

#### 插槽

| 插槽 | 说明 |
| --- | --- |
| `default` | 开关旁的说明文字；为空时使用 `aria-label` 提供可访问名称 |

> [!TIP]
> 不提供 `active-value` / `inactive-value` 业务值映射；业务值由调用方在 `dv-change` 中使用 `detail.checked` 转换，组件只负责布尔状态。

> [!NOTE]
> 不提供 `icon` 属性来替代默认插槽。Iconify 字符串只能覆盖部分图标；第三方图标、自定义 SVG、`<dv-icon>` 以及图标加文字的组合仍然只能通过 slot 传入。v1 通过默认插槽统一承载标签与图标，无可见标签时用 `aria-label` 提供名称。
>
> 自闭合写法只是 Vue / JSX 的语法糖，原始 HTML / Lit 模板仍需闭合标签；不为了自结束标签移除插槽。

#### 事件

| 事件 | 触发时机 | `detail` | 可取消 |
| --- | --- | --- | --- |
| `dv-change` | 用户尝试切换状态时，在状态提交之前触发 | `{ checked: boolean, originalEvent: Event, value: string }` | 是 |

规则：

1. `detail.checked` 是**切换后的新值**。当前关闭时点击，拿到 `true`。
2. 回调里调用 `e.preventDefault()`，组件不会翻转状态，也不会更新表单值。
3. 程序化修改 `checked`、表单重置和状态恢复不会触发 `dv-change`。
4. `disabled` 或 `loading` 时不触发事件。
5. 事件统一 `bubbles: true`、`composed: true`；v1 只派发 `dv-change`，不额外派发原生 `change` / `input`。

```html
<dv-switch checked @dv-change=${(e: CustomEvent) => {
  if (!confirm("确定要关闭吗？")) e.preventDefault();
}}>启用通知</dv-switch>
```

#### CSS 变量

##### 尺寸、形状与布局

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--dockv-switch-sm-height` / `-width` | `20px` / `36px` | `sm` 轨道尺寸 |
| `--dockv-switch-md-height` / `-width` | `24px` / `44px` | `md` 轨道尺寸 |
| `--dockv-switch-lg-height` / `-width` | `28px` / `52px` | `lg` 轨道尺寸 |
| `--dockv-switch-track-height` / `-width` | 由当前 `size` 档位推导 | 当前生效轨道尺寸；从宿主传入时优先于 `size` 档位 |
| `--dockv-switch-thumb-inset` | `2px` | 滑块与滑槽的内间距；正数内嵌（iOS），负数溢出（MUI） |
| `--dockv-switch-thumb-size` | `calc(track-height - inset * 2)` | 滑块直径 |
| `--dockv-switch-thumb-travel` | `calc(track-width - track-height)` | 滑块行程 |
| `--dockv-switch-thumb-stretch` | `1.15` | 按下未切换时滑块宽度拉伸比例（保持胶囊 / 圆角轮廓，不是 `scaleX`）；减弱动效下为 `1` |
| `--dockv-switch-track-radius` | 由形状属性写入 | 轨道圆角；默认 / `capsule` 全圆角，`round` 6px，`sharp` 0 |
| `--dockv-switch-thumb-radius` | 由形状属性写入 | 滑块圆角；默认 / `capsule` 全圆角，`round` 3px，`sharp` 0 |
| `--dockv-switch-gap` | `8px` | 轨道与标签间距 |
| `--dockv-switch-label-font-size` | `var(--dockv-font-size-md)` | 标签字号 |
| `--dockv-switch-label-color` | `var(--dockv-color-text-0)` | 标签文字颜色 |
| `--dockv-switch-focus-offset` | `calc(2px - min(0px, inset))` | 焦点环偏移；负 inset 时自动避开滑块溢出 |

> [!IMPORTANT]
> 轨道和宿主都保持 `overflow: visible`。`--dockv-switch-thumb-inset` 为负数时，滑块本来就应该溢出轨道；任何一层 `overflow: hidden` 都会把 MUI 配方切坏。

##### 颜色与状态

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--dockv-switch-color` | `var(--dockv-color-primary)` | 自定义色种子；`color` 属性写入 |
| `--dockv-switch-track-off-bg` | `hsl(var(--dockv-grey-1))` | 关闭态轨道填充；不透明中性灰，随主题翻转 |
| `--dockv-switch-track-off-bg-hover` | `hsl(var(--dockv-grey-2))` | 关闭态 hover |
| `--dockv-switch-track-off-ring` | `hsl(var(--dockv-grey-2))` | 关闭态 1px 内描边；避免浅填充接近背景 |
| `--dockv-switch-track-on-bg` | `var(--dockv-switch-color)` | 开启态轨道 |
| `--dockv-switch-track-on-bg-hover` | 种子色混 12% 黑 | 开启态 hover |
| `--dockv-switch-track-on-bg-active` | 种子色混 22% 黑 | 开启态按下 |
| `--dockv-switch-thumb-bg` | `var(--dockv-color-white)` | 滑块颜色 |
| `--dockv-switch-thumb-shadow` | 轻阴影 | 滑块与轨道的边界 |
| `--dockv-switch-spinner-color` | 跟随滑槽颜色 | 加载指示颜色；关闭跟随关闭轨道，开启跟随开启轨道 |
| `--dockv-switch-focus-color` | 种子色 / primary | 焦点环颜色 |
| `--dockv-switch-disabled-track-bg` | `hsl(var(--dockv-grey-1))` | 禁用 + 关 |
| `--dockv-switch-disabled-on-bg` | 种子色 35% + `bg-1` 混合 | 禁用 + 开 |
| `--dockv-switch-disabled-thumb-bg` | 白色 70% + `bg-1` 混合 | 禁用滑块 |
| `--dockv-switch-transition-duration` | `250ms` | 过渡时长（轨道颜色、滑块位移与按下拉伸共用） |
| `--dockv-switch-transition-easing` | `cubic-bezier(0.4, 0, 0.2, 1)` | 过渡曲线 |

外部只需要覆盖上面的语义变量，不需要直接改内部类名。`part` 用于极端定制，不作为常规主题入口。
