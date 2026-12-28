import { defineComponent, h, onMounted, watch } from "vue";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { useData } from "vitepress";
import "./style.scss";

import { registerLocale } from "../../../src/index";
import en_US from "../../../src/locale/lang/en-US.json";
import ja_JP from "../../../src/locale/lang/ja-JP.json";

import Card from "../components/Card.vue";
import LocaleDemo from "../components/LocaleDemo.vue";
import ColorToken from "../components/ColorToken.vue";
import FontToken from "../components/FontToken.vue";
import IconSizeToken from "../components/IconSizeToken.vue";
import NotificationPositionDemo from "../components/NotificationPositionDemo.vue";
import SwitchFormDemo from "../components/SwitchFormDemo.vue";
import SwitchChangeDemo from "../components/SwitchChangeDemo.vue";
import SwitchStatusDemo from "../components/SwitchStatusDemo.vue";
import Palette from "../components/Palette.vue";
import RadiusToken from "../components/RadiusToken.vue";
import SpacingToken from "../components/SpacingToken.vue";
import ThemeToggle from "../components/ThemeToggle.vue";
import TagMatrix from "../components/TagMatrix.vue";
import TagSizeShapeMatrix from "../components/TagSizeShapeMatrix.vue";

// 文档站需要演示多语言切换，注册官方语言包；真实项目按需自行注册或配置 loader。
registerLocale("en-US", en_US);
registerLocale("ja-JP", ja_JP);

/**
 * 显式把自定义元素注册为 Vue 组件。
 * 首选方案是 vite.config 的 isCustomElement；这里作为兜底，
 * 确保任意上下文（含 Vue 模板直接调用）都不会产生 unresolved component 警告。
 */
const DockvButton = defineComponent({
  setup(_props, { slots }) {
    return () => h("dv-button", null, slots.default?.());
  },
});

const DockvSwitch = defineComponent({
  setup(_props, { slots }) {
    return () => h("dv-switch", null, slots.default?.());
  },
});

const DockvNotification = defineComponent({
  setup(_props, { slots }) {
    return () => h("dv-notification", null, slots.default?.());
  },
});

const DockvTag = defineComponent({
  setup(_props, { slots }) {
    return () => h("dv-tag", null, slots.default?.());
  },
});

/**
 * 把 VitePress 的亮/暗状态同步到 body 的 theme-mode 属性，
 * 驱动 DockV 的 token 变量（global.scss）跟随主题切换。
 */
const Layout = defineComponent({
  setup() {
    const { isDark } = useData();
    const syncThemeMode = (dark: boolean) => {
      document.body.setAttribute("theme-mode", dark ? "dark" : "light");
    };
    // 首次进入页面时按 VitePress 恢复的主题同步一次
    onMounted(() => syncThemeMode(isDark.value));
    // 之后跟随切换按钮实时同步
    watch(isDark, syncThemeMode);
    return () => h(DefaultTheme.Layout, null, {});
  },
});

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component("Card", Card);
    app.component("LocaleDemo", LocaleDemo);
    app.component("Palette", Palette);
    app.component("ColorToken", ColorToken);
    app.component("FontToken", FontToken);
    app.component("IconSizeToken", IconSizeToken);
    app.component("NotificationPositionDemo", NotificationPositionDemo);
    app.component("SwitchFormDemo", SwitchFormDemo);
    app.component("SwitchChangeDemo", SwitchChangeDemo);
    app.component("SwitchStatusDemo", SwitchStatusDemo);
    app.component("RadiusToken", RadiusToken);
    app.component("SpacingToken", SpacingToken);
    app.component("ThemeToggle", ThemeToggle);
    app.component("TagMatrix", TagMatrix);
    app.component("TagSizeShapeMatrix", TagSizeShapeMatrix);
    app.component("dv-button", DockvButton);
    app.component("dv-switch", DockvSwitch);
    app.component("dv-notification", DockvNotification);
    app.component("dv-tag", DockvTag);
  },
} satisfies Theme;
