import { html } from "lit";
import type { Meta, StoryObj } from "@storybook/web-components-vite";

import { Switch } from "../components/switch.ts";
if (!customElements.get("dv-switch")) {
  customElements.define("dv-switch", Switch);
}

/**
 * 把表单当前的 FormData 同步到指定输出节点
 * @param form - 当前表单
 */
function syncFormOutput(form: HTMLFormElement): void {
  const output = form.querySelector<HTMLElement>("[data-form-output]");
  if (!output) return;

  const entries = Array.from(new FormData(form).entries());
  output.textContent =
    entries.length > 0
      ? entries.map(([key, value]) => `${key}=${String(value)}`).join("\n")
      : "(空)";
}

const meta: Meta = {
  title: "Components/Switch",
  tags: ["autodocs"],
  component: "dv-switch",
  argTypes: {
    checked: {
      control: "boolean",
      description: "当前是否开启",
      table: { defaultValue: { summary: "false" } },
    },
    disabled: {
      control: "boolean",
      description: "禁用交互（原生 disabled，不进入 Tab 顺序）",
      table: { defaultValue: { summary: "false" } },
    },
    loading: {
      control: "boolean",
      description: "加载中：禁止切换、显示加载指示、保留焦点",
      table: { defaultValue: { summary: "false" } },
    },
    size: {
      control: { type: "select" },
      options: ["sm", "md", "lg"],
      description: "尺寸预设",
      table: { defaultValue: { summary: "md" } },
    },
    capsule: {
      control: "boolean",
      description: "胶囊形状（默认形态）",
      table: { defaultValue: { summary: "false" } },
    },
    round: {
      control: "boolean",
      description: "圆角矩形形状",
      table: { defaultValue: { summary: "false" } },
    },
    sharp: {
      control: "boolean",
      description: "直角矩形形状",
      table: { defaultValue: { summary: "false" } },
    },
    color: {
      control: "color",
      description: "开启态强调色（任意合法 CSS 颜色）",
      table: { defaultValue: { summary: "''" } },
    },
    name: {
      control: "text",
      description: "表单字段名",
      table: { defaultValue: { summary: "''" } },
    },
    value: {
      control: "text",
      description: "开启时提交的表单值",
      table: { defaultValue: { summary: "'on'" } },
    },
    labelPosition: {
      control: { type: "inline-radio" },
      options: ["start", "end"],
      description: "标签相对开关的位置；默认 end",
      table: { defaultValue: { summary: "end" } },
    },
    ariaLabel: {
      control: "text",
      description: "宿主无障碍名称，转发给内部 input",
      table: { defaultValue: { summary: "''" } },
    },
  },
};

export default meta;
type Story = StoryObj;

/** 基础用法（可用 Controls 调试全部属性） */
export const Default: Story = {
  args: {
    checked: false,
    disabled: false,
    loading: false,
    size: "md",
    capsule: false,
    round: false,
    sharp: false,
    color: "",
    name: "",
    value: "on",
    labelPosition: "end",
    ariaLabel: "",
  },
  render: (args) => html`
    <dv-switch
      ?checked=${args.checked}
      ?disabled=${args.disabled}
      ?loading=${args.loading}
      size=${args.size}
      ?capsule=${args.capsule}
      ?round=${args.round}
      ?sharp=${args.sharp}
      color=${args.color}
      name=${args.name || undefined}
      value=${args.value}
      label-position=${args.labelPosition}
      aria-label=${args.ariaLabel || undefined}>
      启用通知
    </dv-switch>
  `,
};

/** 基础开关：关闭 / 开启 */
export const Basic: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
      <dv-switch>默认关闭</dv-switch>
      <dv-switch checked>默认开启</dv-switch>
    </div>
  `,
};

/** 标签位置与无标签场景 */
export const Labels: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
      <dv-switch checked>标签在后（默认）</dv-switch>
      <dv-switch checked label-position="start">标签在前（设置行）</dv-switch>
      <dv-switch checked label-position="end">标签在后（显式 end）</dv-switch>
      <dv-switch checked aria-label="无可见标签的开关"></dv-switch>
    </div>
  `,
};

/** 文案跟随开关状态：固定标签 + 外部状态文案 */
export const StatusText: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; align-items: center">
      <dv-switch
        @dv-change=${(e: Event) => {
          const detail = (e as CustomEvent<{ checked: boolean }>).detail;
          const status = (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(
            "[data-status]",
          );
          if (status) status.textContent = detail.checked ? "已开启" : "已关闭";
        }}>
        启用通知
      </dv-switch>
      <span data-status aria-live="polite">已关闭</span>
    </div>
  `,
};

/** 三种尺寸 */
export const Sizes: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
      <dv-switch size="sm" checked>小</dv-switch>
      <dv-switch size="md" checked>中</dv-switch>
      <dv-switch size="lg" checked>大</dv-switch>
    </div>
  `,
};

/** 三种轮廓形态 */
export const Shapes: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
      <dv-switch capsule checked>胶囊</dv-switch>
      <dv-switch round checked>圆角矩形</dv-switch>
      <dv-switch sharp checked>直角矩形</dv-switch>
    </div>
  `,
};

/** 自定义颜色 */
export const Colors: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
      <dv-switch checked color="#34C759">系统绿</dv-switch>
      <dv-switch checked color="rgb(255, 165, 0)">自定义橙</dv-switch>
      <dv-switch checked color="hsl(350, 78%, 55%)">自定义红</dv-switch>
      <dv-switch checked color="var(--dockv-color-vocaloid-miku)">初音未来绿</dv-switch>
    </div>
  `,
};

/** 禁用与加载状态 */
export const States: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
      <dv-switch disabled>禁用关闭</dv-switch>
      <dv-switch checked disabled>禁用开启</dv-switch>
      <dv-switch loading>加载中</dv-switch>
      <dv-switch checked loading>加载中（开）</dv-switch>
      <dv-switch disabled loading>禁用优先</dv-switch>
    </div>
  `,
};

/** iOS / MUI 风格配方：通过 thumb-inset 正负值控制比例 */
export const Recipes: Story = {
  render: () => html`
    <div style="display: flex; gap: 24px; flex-wrap: wrap; align-items: center; padding: 8px 4px">
      <dv-switch
        checked
        style="--dockv-switch-track-width: 51px; --dockv-switch-track-height: 31px; --dockv-switch-thumb-inset: 2px; --dockv-switch-color: #34C759">
        iOS 风格
      </dv-switch>
      <dv-switch
        checked
        style="--dockv-switch-track-width: 34px; --dockv-switch-track-height: 14px; --dockv-switch-thumb-inset: -3px">
        MUI 风格
      </dv-switch>
    </div>
  `,
};

/** 按下反馈：按住查看滑块拉伸，减弱动效下不拉伸 */
export const PressFeedback: Story = {
  render: () => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
      <dv-switch checked>按住查看默认拉伸</dv-switch>
      <dv-switch checked style="--dockv-switch-thumb-stretch: 1.6">自定义拉伸比例</dv-switch>
    </div>
  `,
};

/** 表单关联：提交、重置与 fieldset 禁用 */
export const Form: Story = {
  render: () => html`
    <div style="display: flex; flex-direction: column; gap: 12px; max-width: 420px">
      <form
        style="display: flex; flex-direction: column; gap: 12px"
        @submit=${(e: Event) => {
          e.preventDefault();
          syncFormOutput(e.currentTarget as HTMLFormElement);
        }}
        @reset=${(e: Event) => {
          const form = e.currentTarget as HTMLFormElement;
          setTimeout(() => syncFormOutput(form), 0);
        }}
        @dv-change=${(e: Event) => {
          const form = e.currentTarget as HTMLFormElement;
          setTimeout(() => syncFormOutput(form), 0);
        }}>
        <fieldset
          style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center; border: 1px solid #ddd; border-radius: 8px; padding: 12px">
          <dv-switch name="notify" value="1" checked>启用通知</dv-switch>
          <dv-switch name="autoRenew" value="yes">自动续费</dv-switch>
        </fieldset>
        <label style="display: inline-flex; gap: 8px; align-items: center; font-size: 13px">
          <input
            type="checkbox"
            @change=${(e: Event) => {
              const input = e.currentTarget as HTMLInputElement;
              const form = input.closest("form") as HTMLFormElement;
              const fieldset = form.querySelector("fieldset") as HTMLFieldSetElement;
              fieldset.disabled = input.checked;
              syncFormOutput(form);
            }} />
          禁用 fieldset
        </label>
        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <button type="submit">提交</button>
          <button type="reset">重置</button>
        </div>
        <div style="font-size: 13px; color: #888">当前 FormData</div>
        <pre
          data-form-output
          style="margin: 0; padding: 8px 10px; border: 1px solid #ddd; border-radius: 6px; font-size: 13px; white-space: pre-wrap">notify=1</pre>
      </form>
    </div>
  `,
};

/** dv-change 事件：可取消 */
export const Events: Story = {
  render: () => {
    let prevent = false;

    return html`
      <div style="display: flex; flex-direction: column; gap: 12px; max-width: 420px">
        <dv-switch
          value="1"
          @dv-change=${(e: Event) => {
            const detail = (e as CustomEvent<{ checked: boolean; value: string }>).detail;
            const log = (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(
              "[data-event-log]",
            );
            if (!log) return;

            if (prevent) {
              e.preventDefault();
              log.textContent = `dv-change: checked=${detail.checked}，value=${detail.value} → preventDefault()，已取消`;
            } else {
              log.textContent = `dv-change: checked=${detail.checked}，value=${detail.value} → 已提交`;
            }
          }}>
          监听 dv-change
        </dv-switch>
        <label style="display: inline-flex; gap: 8px; align-items: center; font-size: 13px">
          <input
            type="checkbox"
            @change=${(e: Event) => {
              prevent = (e.currentTarget as HTMLInputElement).checked;
            }} />
          拦截切换（调用 preventDefault）
        </label>
        <pre
          data-event-log
          style="margin: 0; padding: 8px 10px; border: 1px solid #ddd; border-radius: 6px; font-size: 13px; white-space: pre-wrap">点击开关触发 dv-change</pre>
      </div>
    `;
  },
};
