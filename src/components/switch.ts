import { LitElement, html, unsafeCSS } from "lit";
import type { PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { ref } from "lit/directives/ref.js";
import styles from "../styles/components/switch.scss?inline";

/** 开关尺寸预设 */
export const SWITCH_SIZES = ["sm", "md", "lg"] as const;
export type SwitchSize = (typeof SWITCH_SIZES)[number];

/** 开关形状预设 */
export const SWITCH_SHAPES = ["capsule", "round", "sharp"] as const;
export type SwitchShape = (typeof SWITCH_SHAPES)[number];

/** 标签相对开关的位置（start 在阅读方向前，end 在后） */
export type SwitchLabelPosition = "start" | "end";

/** dv-change 的 detail 载荷 */
export interface SwitchChangeEventDetail {
  /** 切换后的新值 */
  checked: boolean;
  /** 当前 value 字符串 */
  value: string;
  /** 触发本次操作的原生事件 */
  originalEvent: Event;
}

/**
 * 校验字符串是否为合法的 CSS 颜色
 *
 * 借助 `CSS.supports` 判定，覆盖 HEX / RGB / HSL / HWB / LCH / OKLCH / 具名色 / var() 等。
 * 非浏览器环境（SSR / Node）或 API 不可用时跳过校验，一律放行。
 *
 * @param value - 待校验的颜色字符串
 * @returns 是否被浏览器识别为合法颜色
 */
function isValidCssColor(value: string): boolean {
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") return true;
  return CSS.supports("color", value);
}

/**
 * Switch 开关组件
 *
 * 二元状态切换控件：内部使用原生 `<input type="checkbox" role="switch">`
 * 负责键盘与读屏语义，宿主通过 `ElementInternals` 参与表单。
 * 外观通过 `thumb-inset` 控制滑块与滑槽的内间距：
 * 正数 = 滑块内嵌（iOS 风格），负数 = 滑块溢出轨道（MUI 风格）。
 */
@customElement("dv-switch")
export class Switch extends LitElement {
  /** 表单关联自定义元素 */
  static formAssociated = true;

  /** 允许宿主 focus() 时把焦点交给内部原生 input */
  static shadowRootOptions = { mode: "open" as const, delegatesFocus: true };

  /** 当前开关状态；会反射到宿主属性 */
  private _checked = false;

  /**
   * 当前开关状态
   * @example <dv-switch checked>启用通知</dv-switch>
   */
  @property({ type: Boolean, reflect: true })
  get checked(): boolean {
    return this._checked;
  }
  set checked(value: boolean) {
    const next = Boolean(value);
    if (next === this._checked) return;
    this._checked = next;
    // 立即同步表单值，保证 el.checked 赋值后同一同步代码段里 FormData 可读到新值
    this._syncFormValue();
    // 内部原生 input 也立即同步，避免等待异步渲染
    if (this._inputEl) this._inputEl.checked = next;
  }

  /** 是否禁用 */
  private _disabled = false;

  /**
   * 是否禁用交互
   * 使用原生 disabled 语义，不进入 Tab 顺序
   */
  @property({ type: Boolean, reflect: true })
  get disabled(): boolean {
    return this._disabled;
  }
  set disabled(value: boolean) {
    const next = Boolean(value);
    if (next === this._disabled) return;
    this._disabled = next;
    this._syncFormValue();
  }

  /** 加载中状态：禁止切换、显示加载指示、保留焦点 */
  @property({ type: Boolean, reflect: true })
  loading = false;

  /** 尺寸预设 */
  @property({ type: String, reflect: true })
  size: SwitchSize = "md";

  /** 形状：胶囊（默认）/ 圆角矩形 / 直角矩形 */
  @property({ type: String })
  shape: SwitchShape = "capsule";

  /**
   * 开启态强调色，支持任意合法 CSS 颜色
   * 为空或非法时回退全局 `--dockv-color-primary`
   */
  @property({ type: String })
  color = "";

  /** 表单字段名；手动同步到属性，保证属性与 FACE 提交一致 */
  private _name = "";

  /**
   * 表单字段名
   * @example <dv-switch name="notify">启用通知</dv-switch>
   */
  @property({ type: String })
  get name(): string {
    return this._name;
  }
  set name(value: string) {
    const next = value ?? "";
    if (next === this._name) return;
    this._name = next;
    // 同步反射，保证 el.name 赋值后同一同步代码段里 FormData 能读到字段名
    if (next) this.setAttribute("name", next);
    else this.removeAttribute("name");
  }

  /** 开启时提交的表单值 */
  private _value = "on";

  /**
   * 开启时提交的表单值
   * @example <dv-switch name="notify" value="1">启用通知</dv-switch>
   */
  @property({ type: String })
  get value(): string {
    return this._value;
  }
  set value(value: string) {
    const next = value == null ? "on" : String(value);
    if (next === this._value) return;
    this._value = next;
    this._syncFormValue();
  }

  /** 标签相对开关的位置（start 在前，end 在后），默认在开关后 */
  @property({ type: String, attribute: "label-position" })
  labelPosition: SwitchLabelPosition = "end";

  /** 宿主上的无障碍名称，转发给内部原生 input */
  @property({ type: String, attribute: "aria-label" })
  ariaLabel = "";

  /** 内部状态：默认插槽是否有有效内容 */
  @state()
  private _hasLabel = false;

  /** 内部状态：祖先 fieldset disabled 的结果（不写回宿主 disabled 属性） */
  @state()
  private _formDisabled = false;

  /** 首次连接时记录的初始 checked，供表单 reset 恢复 */
  private _defaultChecked = false;

  /** 是否已记录初始 checked 快照 */
  private _defaultCaptured = false;

  /** 上一次已提示过的非法颜色值，避免重复刷屏 */
  private _warnedColor = "";

  /** 是否已把 color 属性写入宿主内联样式，避免误删外部自定义变量 */
  private _hasHostColor = false;

  /** 表单关联接口 */
  private _internals: ElementInternals;

  /** 内部 label 根节点引用 */
  private _labelEl?: HTMLElement;

  /** 内部原生 input 引用 */
  private _inputEl?: HTMLInputElement;

  /** 组件样式（通过 Vite ?inline 编译为纯 CSS 字符串） */
  static styles = unsafeCSS(styles);

  constructor() {
    super();
    this._internals = this.attachInternals();
  }

  /** 有效禁用态 = 自身 disabled 或祖先 fieldset disabled */
  private get _effectiveDisabled(): boolean {
    return this.disabled || this._formDisabled;
  }


  /**
   * 同步表单提交值与状态快照
   *
   * 开启时提交 value，关闭或禁用时提交 null（与原生 checkbox 一致）。
   * 在属性 setter 中同步调用，不等待异步渲染。
   */
  private _syncFormValue(): void {
    if (!this._internals) return;
    const state = this.checked ? "true" : "false";
    if (this._effectiveDisabled) {
      this._internals.setFormValue(null, state);
    } else {
      this._internals.setFormValue(this.checked ? this.value : null, state);
    }
  }

  /**
   * 同步自定义颜色到宿主 CSS 变量
   *
   * 颜色派生 token 定义在 :host 上，必须在宿主层重新计算，
   * 因此不能只把变量写在内部 label 上。
   */
  private _syncHostColor(): void {
    if (!this.color) {
      if (this._hasHostColor) {
        this.style.removeProperty("--dockv-switch-color");
        this._hasHostColor = false;
      }
      return;
    }

    if (!isValidCssColor(this.color)) {
      if (this._warnedColor !== this.color) {
        this._warnedColor = this.color;
        console.error(
          `[dv-switch] 无效的颜色值 \`${this.color}\`：` +
            `请传入合法的 CSS 颜色（HEX / RGB / HSL / var(--x)）。当前将回退为默认 primary。`,
        );
      }
      if (this._hasHostColor) {
        this.style.removeProperty("--dockv-switch-color");
        this._hasHostColor = false;
      }
      return;
    }

    this.style.setProperty("--dockv-switch-color", this.color);
    this._hasHostColor = true;
  }

  /**
   * 内部原生 input 的 click 统一入口
   *
   * 先派发可取消的 dv-change，被取消时再阻止原生翻转。
   * 鼠标点击轨道 / 标签文字、键盘 Space、外部 label 转发最终都汇聚到这里。
   *
   * @param e - 原生 click 事件
   */
  private _handleInputClick = (e: MouseEvent): void => {
    // 禁用 / 加载中：阻止原生预翻转，保持状态不变
    if (this._effectiveDisabled || this.loading) {
      e.preventDefault();
      return;
    }

    const next = !this.checked;
    const ev = new CustomEvent<SwitchChangeEventDetail>("dv-change", {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: {
        checked: next,
        value: this.value,
        originalEvent: e,
      },
    });
    this.dispatchEvent(ev);

    // 被取消：阻止原生 checkbox 提交翻转，浏览器会回滚预翻转
    if (ev.defaultPrevented) {
      e.preventDefault();
      return;
    }

    // 未取消：保留原生翻转结果，同时同步宿主状态与表单值
    this.checked = next;
  };

  /**
   * 宿主 click 处理：转发外部 `<label for>` 或 `el.click()` 到内部 input
   *
   * 内部轨道 / 插槽点击已经由原生 label → input 链路处理，
   * 通过 composedPath 判断来源，避免一次操作翻两次。
   *
   * @param e - 宿主收到的 click 事件
   */
  private _handleHostClick = (e: MouseEvent): void => {
    const path = e.composedPath();
    if (this._labelEl && path.includes(this._labelEl)) return;
    if (this._effectiveDisabled || this.loading) return;
    this._inputEl?.click();
  };

  /**
   * slot 内容变化时检测是否有有效标签内容
   *
   * 无内容时隐藏标签区域并收起间距，避免轨道右侧多出一段空隙。
   *
   * @param e - slotchange 事件
   */
  private _handleSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasLabel = slot.assignedNodes().some((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) return true;
      if (node.nodeType === Node.TEXT_NODE) return Boolean((node.textContent ?? "").trim());
      return false;
    });
  }

  /**
   * 首次连接时记录初始 checked 快照并挂载宿主 click 监听
   */
  override connectedCallback(): void {
    super.connectedCallback();
    if (!this._defaultCaptured) {
      this._defaultChecked = this.checked;
      this._defaultCaptured = true;
    }
    this.addEventListener("click", this._handleHostClick);
    this._syncFormValue();
  }

  /**
   * 断开连接时移除宿主 click 监听，避免泄漏
   */
  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("click", this._handleHostClick);
  }

  /**
   * 与表单建立关联或换绑表单时同步表单值
   */
  formAssociatedCallback(_form: HTMLFormElement | null): void {
    this._syncFormValue();
  }

  /**
   * 表单重置：恢复到首次连接时的初始状态，不派发 dv-change
   */
  formResetCallback(): void {
    this.checked = this._defaultChecked;
  }

  /**
   * 祖先 fieldset disabled 联动：只记录内部状态，不修改宿主 disabled 属性
   *
   * @param disabled - fieldset 是否禁用
   */
  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    this.requestUpdate();
    this._syncFormValue();
  }

  /**
   * 浏览器前进后退 / 自动填充恢复状态
   *
   * @param state - 之前 setFormValue 保存的 state 快照
   */
  formStateRestoreCallback(state: string | File | null): void {
    if (typeof state === "string") {
      this.checked = state === "true";
    }
  }

  /**
   * 属性更新后同步表单值（兜底处理直接改 attribute 等路径）
   *
   * @param changedProps - 本次更新发生变化的属性集合
   */
  protected override willUpdate(changedProps: PropertyValues): void {
    super.willUpdate(changedProps);
    if (changedProps.has("color")) {
      this._syncHostColor();
    }
  }

  protected override updated(changedProps: PropertyValues): void {
    if (
      changedProps.has("checked") ||
      changedProps.has("value") ||
      changedProps.has("disabled") ||
      changedProps.has("name")
    ) {
      this._syncFormValue();
    }
  }

  /**
   * 渲染方法
   * @returns Lit 模板结果
   */
  protected override render() {
    const effectiveDisabled = this._effectiveDisabled;

    const size = SWITCH_SIZES.includes(this.size as SwitchSize) ? this.size : "md";
    const shape = SWITCH_SHAPES.includes(this.shape as SwitchShape) ? this.shape : "capsule";
    const labelPosition = this.labelPosition === "start" ? "start" : "end";

    const classes = [
      "dockv-switch",
      `dockv-switch-${size}`,
      /* 默认 capsule 由 :host 变量提供；不挂类可避免覆盖外部轨道/滑块圆角变量 */
      shape !== "capsule" ? `dockv-switch-${shape}` : "",
      `dockv-switch-label-${labelPosition}`,
      this._hasLabel ? "dockv-switch-has-label" : "",
      this.loading && !effectiveDisabled ? "dockv-switch-loading" : "",
      effectiveDisabled ? "dockv-switch-disabled" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return html`
      <label
        part="switch"
        class=${classes}
        ${ref((el) => {
          this._labelEl = el as HTMLElement | undefined;
        })}>
        <input
          class="dockv-switch-input"
          type="checkbox"
          role="switch"
          .checked=${this.checked}
          ?disabled=${effectiveDisabled}
          aria-label=${this.ariaLabel || undefined}
          aria-busy=${this.loading ? "true" : undefined}
          ${ref((el) => {
            this._inputEl = el as HTMLInputElement | undefined;
          })}
          @click=${this._handleInputClick} />
        <span part="track" class="dockv-switch-track" aria-hidden="true">
          <span part="thumb" class="dockv-switch-thumb">
            ${this.loading && !effectiveDisabled
              ? html`<span class="dockv-switch-spinner" aria-hidden="true"></span>`
              : ""}
          </span>
        </span>
        <span part="label" class="dockv-switch-label">
          <slot @slotchange=${this._handleSlotChange}></slot>
        </span>
      </label>
    `;
  }
}

/**
 * 扩展 HTMLElementTagNameMap，让 TypeScript 认识 <dv-switch> 标签
 */
declare global {
  interface HTMLElementTagNameMap {
    "dv-switch": Switch;
  }
}
