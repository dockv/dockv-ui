# 表单组件通用设计：非法状态与抖动反馈

> 状态：暂缓。等表单类型组件积累到一定数量后，再统一设计并实现。
>
> 适用范围：`<dv-switch>` 及后续 Input、Checkbox、Radio、Select 等表单类型组件。

## 1. 要解决的问题

表单提交时，如果某个字段不合法，需要让用户快速发现：

- 哪个控件有问题；
- 问题还在不在；
- 用户再次提交时，即使问题没变，也能再次得到提醒。

部分 UI 库采用「抖动 + 外部泛光」的方式。这个方向可以借鉴，但要拆清楚两件事：

1. **非法状态**是持续的，只要问题没解决就一直存在；
2. **抖动反馈**是一次性的，是“提醒动作”，不是状态本身。

## 2. 结论

采用「属性负责状态，方法负责动作」：

| 类型 | 接口 | 职责 |
| --- | --- | --- |
| 属性 | `invalid: boolean` | 持续非法状态：外部泛光、内部 `aria-invalid`、外部 CSS 可感知 |
| 方法 | `shake(): void` | 瞬时抖动；用于重复提交或需要主动重播提示 |

不要新增 `shake` 属性，也不建议用 `error` 作为布尔属性名。

## 3. API 约定

### 3.1 `invalid` 属性

| 项目 | 设计 |
| --- | --- |
| 属性名 | `invalid` |
| 类型 | `boolean` |
| 默认值 | `false` |
| 是否反射 | 是，反射到宿主属性，便于外部 CSS 与调试 |
| 无障碍 | 内部原生控件设置 `aria-invalid="true"` |
| 视觉 | 持续外部泛光 / 高亮 |
| 状态来源 | 由调用方或表单校验层控制，组件不判断业务合法性 |

使用 `invalid` 而不是 `error` 的原因：

- `invalid` 与 `aria-invalid`、原生表单校验语义一致；
- `error` 容易让人误以为是错误文案字符串；
- 错误文案属于表单布局层，不属于单个控件。

### 3.2 `shake()` 方法

| 项目 | 设计 |
| --- | --- |
| 方法名 | `shake()` |
| 参数 | 无 |
| 返回值 | `void` |
| 用途 | 重播一次抖动提示 |
| 约束 | 同一帧内重复调用应幂等，不叠加多次抖动 |

`shake()` 只负责动效，不负责改变 `invalid` 状态。是否需要非法状态仍由 `invalid` 决定。

## 4. 行为规则

### 4.1 状态变化

| 场景 | 行为 |
| --- | --- |
| `invalid` 从 `false` 变为 `true` | 显示泛光，并自动抖动一次 |
| 初始渲染就是 `invalid=true` | 只显示泛光，不自动抖动，避免页面加载时突然晃动 |
| `invalid` 保持 `true`，用户再次提交 | 调用 `shake()` 重播抖动 |
| `invalid` 从 `true` 变为 `false` | 立即移除泛光，不播放动画 |
| `disabled` 与 `invalid` 同时存在 | `disabled` 视觉优先，不显示错误泛光 |

### 4.2 什么时候清除非法状态

组件**不自动清除** `invalid`：

- 用户修改值后，由表单校验逻辑重新判断，再设置 `invalid=false`；
- 异步校验场景下，组件不应猜测结果；
- 组件只负责表现，不持有业务校验规则。

### 4.3 动效约束

- 抖动时长约 300–400ms，只播放一次，不循环；
- `prefers-reduced-motion: reduce` 下关闭抖动，只保留泛光和错误文案；
- 不通过快速闪烁传递错误，避免引起不适；
- 抖动不抢焦点、不改变布局尺寸；
- `forced-colors: active` 下使用系统颜色保证可辨识。

## 5. 视觉与无障碍

### 5.1 视觉

- 外部泛光使用持续的外部描边 / `box-shadow`，例如基于 `--dockv-color-danger` 派生的 2–3px 光晕；
- 泛光不能替代焦点环：键盘焦点环仍然独立显示；
- 颜色不是唯一信号，需要配合 `aria-invalid` 和外部错误文案；
- 建议统一使用 `--dockv-form-invalid-color` 作为非法状态种子变量，默认回退 `--dockv-color-danger`；各组件可映射到自己的变量。

### 5.2 无障碍

- 内部原生控件设置 `aria-invalid="true"`；
- 错误文案由表单层或 `FormItem` 渲染，并通过 `aria-describedby` / `aria-errormessage` 关联；
- 需要时由表单层把焦点移到第一个非法控件；
- 抖动属于增强反馈，不是唯一反馈。

## 6. 跨组件共享

所有表单类型组件应遵循同一套契约，避免每个组件各写一套：

```ts
interface DockvFormControlState {
  /** 是否处于非法状态 */
  invalid: boolean;
  /** 重播一次抖动提示 */
  shake(): void;
}
```

样式侧建议抽共享 SCSS mixin，例如 `form-invalid.scss`，统一：

- 泛光变量与默认色；
- 抖动 keyframes；
- `prefers-reduced-motion` 处理；
- `forced-colors` 处理。

组件只负责把 `invalid` 映射到自己的视觉节点，不重复实现动效逻辑。

## 7. 与原生表单校验的关系

组件表现层与校验层分开：

- 外部校验库 / 表单组件负责规则和错误文案，通过 `invalid` 属性驱动视觉；
- 后续如需原生约束校验，可增加 `required` 等能力，通过 `ElementInternals.setValidity()` 参与 `form.checkValidity()`；
- 原生校验事件可以触发组件设置 `invalid` 与 `shake()`，但不要和 `invalid` 混成同一个属性。

## 8. Vue / React 使用方式

### Vue

```vue
<dv-switch
  ref="agreeRef"
  v-model="agree"
  :invalid="!!errors.agree">
  同意协议
</dv-switch>
```

提交时：

```ts
agreeRef.value.invalid = true;
// 如果上一次已经是 invalid，需要重播抖动
agreeRef.value.shake();
```

### React

```tsx
const agreeRef = useRef<HTMLElement & { invalid: boolean; shake(): void }>(null);

<dv-switch
  ref={agreeRef}
  checked={agree}
  invalid={!!errors.agree}
  onDvChange={...}
>
  同意协议
</dv-switch>
```

提交时：

```ts
agreeRef.current!.invalid = true;
agreeRef.current!.shake();
```

注意：React 19 对自定义元素属性支持较好；React 18 对布尔属性处理不完整，必要时用 `ref` 设置属性，或使用 `invalid={invalid ? "" : undefined}`。

## 9. 待确认

| # | 决策 | 推荐 | 说明 |
| --- | --- | --- | --- |
| 1 | `invalid` 变为 `true` 时是否自动抖动 | 自动抖一次 | 只写属性也能获得完整首次反馈 |
| 2 | 是否提供 `shake()` | 提供 | 解决已经是非法状态时重复提交无法重播的问题 |
| 3 | 是否提供错误文案属性 | 暂不提供 | 错误文案交给表单层或未来的 `FormItem` |
| 4 | 是否支持原生 `required` 校验 | 后续单独设计 | 不与 `invalid` 混为一个属性 |
| 5 | 是否抽共享 SCSS mixin | 是 | 所有表单组件统一泛光与抖动实现 |

## 10. 后续落地顺序

1. 确认本文 API 与行为约定；
2. 在 `src/styles` 增加共享非法状态 mixin / token；
3. 为 `<dv-switch>` 增加 `invalid` 与 `shake()`；
4. 后续 Input、Checkbox 等表单组件复用同一契约。
