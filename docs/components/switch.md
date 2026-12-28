---
title: Switch 开关
---

# Switch 开关

用于表达单一二元状态（开 / 关）的基础控件，像电灯开关一样拨一下立即翻转并保存结果。

## 基础用法

使用 `<dv-switch>` 标签，默认关闭；加 `checked` 默认开启。

<div style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start">
  <dv-switch>默认关闭</dv-switch>
  <dv-switch checked>默认开启</dv-switch>
</div>

```html
<dv-switch>默认关闭</dv-switch>
<dv-switch checked>默认开启</dv-switch>
```

## 标签与位置（slot / label-position）

默认插槽用于放置开关旁的说明文字，点击文字也能切换。标签默认在开关后面（`end`）：开关固定在组件左边界，标签变长只向右延伸。需要设置行“标签在左、开关在右”时，使用 `label-position="start"`。

> [!NOTE] 默认位置取舍
> 默认 `end` 让开关位置不随标签长度变化，DOM 顺序与视觉顺序一致；`start` 适合设置行，但需要父容器配合整行两端对齐或固定标签列宽，否则不同长度的标签会让开关左右错位。

<div style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start">
  <dv-switch checked>标签在后（默认）</dv-switch>
  <dv-switch checked label-position="start">标签在前（设置行）</dv-switch>
  <dv-switch checked label-position="end">标签在后（显式 end）</dv-switch>
  <dv-switch checked aria-label="不可见标签的开关"></dv-switch>
</div>

```html
<dv-switch checked>标签在后（默认）</dv-switch>
<dv-switch checked label-position="start">标签在前（设置行）</dv-switch>
<dv-switch checked label-position="end">标签在后（显式 end）</dv-switch>
<dv-switch checked aria-label="不可见标签的开关"></dv-switch>
```

> [!TIP] 无障碍
> 没有默认插槽文字时，最好通过 `aria-label` 提供可访问名称，否则读屏的无障碍用户不知道这个开关控制什么。

### 文案跟随开关状态

推荐把开关标签写成固定的控制对象，把“已开启 / 已关闭”等状态文案放在开关外部，随 `checked` 变化。这样不会改变开关宽度，也不会让读屏把状态词当成控件名称。

<SwitchStatusDemo />

```vue
<template>
  <div class="setting-row">
    <dv-switch :checked="enabled" -change="enabled = .detail.checked">
      启用通知
    </dv-switch>
    <span aria-live="polite">{{ enabled ? "已开启" : "已关闭" }}</span>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const enabled = ref(false);
</script>
```

不推荐把状态词直接放进默认插槽：

```html
<!-- 不推荐：读屏名称会随状态变化，文案长度也可能引发布局跳动 -->
<dv-switch checked>{{ enabled ? "已开启" : "已关闭" }}</dv-switch>
```

如果确实需要轨道内状态提示，只考虑单字符、等宽短符号或图标（如 `开 / 关`、`0 / 1`），作为紧凑布局的独立扩展，不要把任意长文案塞进轨道。

## 尺寸（size）

提供 `sm`、`md`、`lg` 三档，默认 `md`。

<div style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start">
  <dv-switch size="sm" checked>小</dv-switch>
  <dv-switch size="md" checked>中</dv-switch>
  <dv-switch size="lg" checked>大</dv-switch>
</div>

```html
<dv-switch size="sm" checked>小</dv-switch>
<dv-switch size="md" checked>中</dv-switch>
<dv-switch size="lg" checked>大</dv-switch>
```

| size | 轨道宽 × 高 | 默认滑块直径 | 默认行程 |
| :--: | :----------: | :----------: | :------: |
| `sm` | 36 × 20px | 16px | 16px |
| `md` | 44 × 24px | 20px | 20px |
| `lg` | 52 × 28px | 24px | 24px |

## 形状（shape）

形状通过 `shape` 属性设置：`capsule`、`round`、`sharp`，默认形态为 `capsule`。

<div style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start">
  <dv-switch shape="capsule" checked>胶囊</dv-switch>
  <dv-switch shape="round" checked>圆角矩形</dv-switch>
  <dv-switch shape="sharp" checked>直角矩形</dv-switch>
</div>

```html
<dv-switch shape="capsule" checked>胶囊</dv-switch>
<dv-switch shape="round" checked>圆角矩形</dv-switch>
<dv-switch shape="sharp" checked>直角矩形</dv-switch>
```

| `shape` | 轨道 / 滑块 |
| --- | --- |
| `capsule`（默认） | 两端全圆角 + 正圆 |
| `round` | 圆角矩形 + 圆角方块 |
| `sharp` | 直角矩形 + 直角方块 |

## 颜色（color）

`color` 支持任意合法 CSS 颜色（HEX / RGB / HSL / `var(--x)`），默认使用主题 primary。

<div style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start">
  <dv-switch checked color="#34C759">系统绿</dv-switch>
  <dv-switch checked color="var(--dockv-color-vocaloid-miku)">初音未来绿</dv-switch>
  <dv-switch checked color="rgb(255, 165, 0)">自定义橙</dv-switch>
  <dv-switch checked color="hsl(350, 78%, 55%)">自定义红</dv-switch>
</div>

```html
<dv-switch checked color="#34C759">系统绿</dv-switch>
<dv-switch checked color="var(--dockv-color-vocaloid-miku)">初音未来绿</dv-switch>
<dv-switch checked color="rgb(255, 165, 0)">自定义橙</dv-switch>
<dv-switch checked color="hsl(350, 78%, 55%)">自定义红</dv-switch>
```

> [!CAUTION] 颜色为非法 CSS 值时，组件会输出 `console.error` 并回退默认 primary。

## 禁用与加载（disabled / loading）

`disabled` 使用原生禁用语义，不进入 Tab 顺序；`loading` 保留焦点、禁止切换，并在滑块内显示加载指示。加载指示颜色跟随滑槽：关闭时为灰色，开启时为强调色。

<div style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start">
  <dv-switch disabled>关闭并禁用</dv-switch>
  <dv-switch checked disabled>开启并禁用</dv-switch>
  <dv-switch loading>加载中</dv-switch>
  <dv-switch checked loading>加载中（开启）</dv-switch>
  <dv-switch disabled loading>禁用优先</dv-switch>
</div>

```html
<dv-switch disabled>关闭并禁用</dv-switch>
<dv-switch checked disabled>开启并禁用</dv-switch>
<dv-switch loading>加载中</dv-switch>
<dv-switch checked loading>加载中（开启）</dv-switch>
<dv-switch disabled loading>禁用优先</dv-switch>
```

## iOS / MUI 风格配方

开关比例由 `--dockv-switch-thumb-inset` 控制：正数让滑块内嵌在轨道里，负数让滑块溢出轨道。两者都是 `shape="capsule"`，不需要额外组件。

<div style="display: flex; gap: 20px; flex-wrap: wrap; align-items: center; padding: 8px 4px">
  <dv-switch
    checked
    style="--dockv-switch-track-width: 42px; --dockv-switch-track-height: 24px; --dockv-switch-thumb-inset: 2px; --dockv-switch-color: #34C759">
    iOS 风格
  </dv-switch>
  <dv-switch
    checked
    style="--dockv-switch-track-width: 34px; --dockv-switch-track-height: 14px; --dockv-switch-thumb-inset: -3px">
    MUI 风格
  </dv-switch>
</div>

```html
<!-- iOS：厚轨道 + 内嵌滑块 -->
<dv-switch
  checked
  style="
    --dockv-switch-track-width: 42px;
    --dockv-switch-track-height: 24px;
    --dockv-switch-thumb-inset: 2px;
    --dockv-switch-color: #34C759;
  ">
  iOS 风格
</dv-switch>

<!-- MUI：薄轨道 + 溢出滑块 -->
<dv-switch
  checked
  style="
    --dockv-switch-track-width: 34px;
    --dockv-switch-track-height: 14px;
    --dockv-switch-thumb-inset: -3px;
  ">
  MUI 风格
</dv-switch>
```

::: tip 原理
滑块直径 = 轨道高度 − 2 × inset；滑块行程 = 轨道宽度 − 轨道高度。inset 为负数时，轨道与宿主都必须保持 `overflow: visible`，否则滑块会被裁成一条细片。
:::

## 按下反馈

按住开关但尚未切换时，滑块会朝轨道中心方向横向拉伸；松开或切换后恢复。拉伸通过增加滑块宽度实现，圆形滑块会变成胶囊形而不是被压扁成椭圆。

> [!NOTE]
> 系统开启减弱动画 `prefers-reduced-motion: reduce` 时不拉伸。

<div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap">
  <dv-switch checked>按住查看默认拉伸</dv-switch>
  <dv-switch checked style="--dockv-switch-thumb-stretch: 1.6">自定义拉伸比例</dv-switch>
</div>

```html
<dv-switch checked>按住查看默认拉伸</dv-switch>
<dv-switch checked style="--dockv-switch-thumb-stretch: 1.6">自定义拉伸比例 1.6</dv-switch>
```

## 表单

`<dv-switch>` 是表单关联自定义元素，支持 `name` / `value` 提交、表单重置和 `<fieldset disabled>` 联动。

开启时提交 `name=value`（`value` 默认 `"on"`）；关闭时不提交该字段，与原生 checkbox 一致。

<SwitchFormDemo />

```html
<form>
  <dv-switch name="notify" value="1" checked>启用通知</dv-switch>
  <dv-switch name="autoRenew" value="yes">自动续费</dv-switch>
  <dv-button native-type="reset">重置</dv-button>
</form>
```

```ts
const form = document.querySelector("form")!;
const data = new FormData(form);
// 开启的 notify 会提交 notify=1；未开启的 autoRenew 不会出现在 FormData 中
```

## 事件（dv-change）

用户尝试切换状态时，组件在提交前同步派发可取消的 `dv-change`。

<SwitchChangeDemo />

```ts
const sw = document.querySelector("dv-switch")!;
sw.addEventListener("dv-change", (e) => {
  // detail.checked 是切换后的新值
  if (!confirm(`确定要${e.detail.checked ? "开启" : "关闭"}吗？`)) {
    e.preventDefault(); // 阻止状态翻转与表单值更新
  }
});
```

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `dv-change` | 用户尝试切换时触发，在状态提交前同步派发；`e.preventDefault()` 可取消 | `CustomEvent<{ checked, value, originalEvent }>` |

- `detail.checked` 是切换后的新值。
- 程序化修改 `checked`、表单重置、状态恢复不会派发 `dv-change`。
- `disabled` 或 `loading` 时不触发事件。

## 无障碍

- 内部使用原生 `<input type="checkbox" role="switch">`，读屏会播报开关状态。
- 默认插槽文字通过内部 `<label>` 关联 input；无可见标签时使用 `aria-label`。
- `Tab` 聚焦，`Space` 切换；`Enter` 不切换，避免在表单中误提交。
- 焦点环只在键盘聚焦时出现；禁用态不进入 Tab 顺序；加载态保留焦点并设置 `aria-busy="true"`。

## API

### 属性

| HTML 属性 | JS 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `checked` | `checked` | `boolean` | `false` | 当前是否开启 |
| `disabled` | `disabled` | `boolean` | `false` | 禁用交互 |
| `loading` | `loading` | `boolean` | `false` | 加载中：禁止切换并显示加载指示 |
| `size` | `size` | `"sm" \| "md" \| "lg"` | `"md"` | 尺寸预设 |
| `shape` | `shape` | `"capsule" \| "round" \| "sharp"` | `"capsule"` | 形状预设；非法值回退 `capsule` |
| `color` | `color` | `string` | `""` | 开启态强调色 |
| `name` | `name` | `string` | `""` | 表单字段名 |
| `value` | `value` | `string` | `"on"` | 开启时提交的表单值 |
| `label-position` | `labelPosition` | `"start" \| "end"` | `"end"` | 标签相对开关的位置；默认在开关后 |
| `aria-label` | `ariaLabel` | `string` | `""` | 宿主无障碍名称，转发给内部 input |

### 插槽

| 插槽 | 说明 |
| --- | --- |
| `default` | 开关旁的说明文字；为空时使用 `aria-label` |

### 事件

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `dv-change` | 用户尝试切换状态时触发，可取消 | `CustomEvent<{ checked, value, originalEvent }>` |

### CSS 变量

尺寸与布局：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--dockv-switch-sm-height` / `-width` | `20px` / `36px` | `sm` 轨道尺寸 |
| `--dockv-switch-md-height` / `-width` | `24px` / `44px` | `md` 轨道尺寸 |
| `--dockv-switch-lg-height` / `-width` | `28px` / `52px` | `lg` 轨道尺寸 |
| `--dockv-switch-track-height` / `-width` | 当前尺寸档 | 覆盖当前轨道尺寸；优先于 `size` 档位 |
| `--dockv-switch-thumb-inset` | `2px` | 滑块与滑槽内间距；正数内嵌，负数溢出 |
| `--dockv-switch-thumb-size` | `calc(track-height - inset * 2)` | 滑块直径 |
| `--dockv-switch-thumb-travel` | `calc(track-width - track-height)` | 滑块行程 |
| `--dockv-switch-thumb-stretch` | `1.15` | 按下未切换时滑块宽度拉伸比例（保持胶囊 / 圆角轮廓，不是 `scaleX`）；减弱动效下为 `1` |
| `--dockv-switch-track-radius` | 由形状属性决定 | 轨道圆角 |
| `--dockv-switch-thumb-radius` | 由形状属性决定 | 滑块圆角 |
| `--dockv-switch-gap` | `8px` | 轨道与标签间距 |
| `--dockv-switch-label-font-size` | 随 `size` 变化 | 标签字号 |
| `--dockv-switch-label-color` | `var(--dockv-color-text-0)` | 标签文字颜色 |
| `--dockv-switch-focus-offset` | `calc(2px - min(0px, inset))` | 焦点环偏移；负 inset 时自动外扩 |

颜色与状态：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--dockv-switch-color` | `var(--dockv-color-primary)` | 开启态种子色 |
| `--dockv-switch-track-off-bg` | `hsl(var(--dockv-grey-1))` | 关闭态轨道填充；不透明中性灰，随主题翻转 |
| `--dockv-switch-track-off-bg-hover` | `hsl(var(--dockv-grey-2))` | 关闭态 hover |
| `--dockv-switch-track-off-ring` | `hsl(var(--dockv-grey-2))` | 关闭态 1px 内描边；避免浅填充与背景融在一起 |
| `--dockv-switch-track-on-bg` | 种子色 | 开启态轨道 |
| `--dockv-switch-track-on-bg-hover` | 种子色混深 | 开启态 hover |
| `--dockv-switch-track-on-bg-active` | 种子色更深 | 开启态按下 |
| `--dockv-switch-thumb-bg` | `var(--dockv-color-white)` | 滑块颜色 |
| `--dockv-switch-thumb-shadow` | 轻阴影 | 滑块阴影 |
| `--dockv-switch-spinner-color` | 跟随滑槽颜色 | 加载指示颜色；关闭跟随关闭轨道，开启跟随开启轨道 |
| `--dockv-switch-focus-color` | 种子色 | 焦点环颜色 |
| `--dockv-switch-disabled-track-bg` | `hsl(var(--dockv-grey-1))` | 禁用 + 关闭轨道 |
| `--dockv-switch-disabled-on-bg` | 种子色 35% + `bg-1` 混合 | 禁用 + 开启轨道 |
| `--dockv-switch-disabled-thumb-bg` | 白色 70% + `bg-1` 混合 | 禁用滑块 |
| `--dockv-switch-transition-duration` | `250ms` | 过渡时长（轨道颜色、滑块位移与按下拉伸共用） |
| `--dockv-switch-transition-easing` | `cubic-bezier(0.4, 0, 0.2, 1)` | 过渡曲线 |

### CSS Parts

| part | 说明 |
| --- | --- |
| `switch` | 内部根 `<label>` |
| `track` | 轨道 |
| `thumb` | 滑块 |
| `label` | 标签文字容器 |
