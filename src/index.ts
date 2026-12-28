// dv-icon 图标组件
export { Icon } from "./components/icon.ts";

// dv-button 按钮组件
export { Button } from "./components/button.ts";
export type {
  ButtonType,
  ButtonVariant,
  ButtonSize,
  ButtonShape,
  NativeType,
} from "./components/button.ts";

// dv-switch 开关组件
export { Switch } from "./components/switch.ts";
export type {
  SwitchSize,
  SwitchShape,
  SwitchLabelPosition,
  SwitchChangeEventDetail,
} from "./components/switch.ts";

// dv-divider 分割线组件
export { Divider } from "./components/divider.ts";
export type {
  DividerDirection,
  DividerContentPosition,
  DividerBorderStyle,
} from "./components/divider.ts";

// dv-tag 标签组件
export { Tag } from "./components/tag.ts";
export type {
  TagType,
  TagVariant,
  TagSize,
  TagShape,
  TagColor,
  TagEventDetail,
  TagCloseEventDetail,
} from "./components/tag.ts";

// dv-notification 通知组件
export { Notification, NotificationCard } from "./components/notification.ts";
export type {
  NotificationType,
  NotificationPosition,
  NotificationVariant,
  NotificationOptions,
  NotificationGlobalConfig,
  NotificationGlobalConfigInput,
  NotificationSnapshot,
  ProgressOption,
  ProgressColor,
  ProgressColorStop,
} from "./components/notification.ts";

// locale 语言包
export {
  DEFAULT_LOCALE,
  ensureLocale,
  getDefaultLocale,
  getEffectiveLocale,
  getLocaleDirection,
  isLocaleRegistered,
  LocaleValidationError,
  MESSAGE_SCHEMA,
  registerLocale,
  registerLocaleLoader,
  setDefaultLocale,
  t,
  validateLocale,
} from "./locale/index.ts";
export type {
  LocaleLoader,
  MessageArgs,
  MessageKey,
  Messages,
  MessageValues,
} from "./locale/index.ts";
export { LocaleController } from "./locale/controller.ts";
