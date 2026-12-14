import {
  MESSAGE_SCHEMA,
  missingMessageKeys,
  validateLocale,
  validateLocaleShape,
  type MessageArgs,
  type MessageKey,
  type Messages,
  type MessageValues,
} from "./dictionary.ts";
import zh_CN from "./lang/zh-CN.json";

/** 内置兜底语言（唯一打包进 UI 库的语言包） */
export const DEFAULT_LOCALE = "zh-CN";

export type { MessageArgs, MessageKey, Messages, MessageValues };
export { MESSAGE_SCHEMA, validateLocale };

/** 语言包加载器：返回文案对象（允许缺 key），或动态 import() 的模块命名空间 */
export type LocaleLoader = () => Promise<
  Partial<Messages> | { default: Partial<Messages> }
>;

interface Pack {
  /** 规范化后的 BCP47 标签，用于内部 lang 标注与展示 */
  tag: string;
  /** 允许缺 key；缺失时按 key 回退默认包 */
  messages: Partial<Messages>;
  /** 该语言包的注册版本；覆盖同标签包时更新 */
  revision: number;
}

/** 结构校验失败；注册语言包时直接抛出，不会带着残缺包运行 */
export class LocaleValidationError extends Error {
  readonly tag: string;
  readonly issues: string[];

  constructor(tag: string, issues: string[]) {
    super(`[dockv-ui] 语言包 ${tag} 结构校验失败：\n- ${issues.join("\n- ")}`);
    this.name = "LocaleValidationError";
    this.tag = tag;
    this.issues = issues;
  }
}

const packs = new Map<string, Pack>();
const loaders = new Map<string, { tag: string; loader: LocaleLoader }>();
const inflight = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
const warnedMissing = new Set<string>();

let defaultTag = DEFAULT_LOCALE;
let revision = 0;

/** 语言标签归一化：去空白、下划线转连字符 */
function normalizeTag(tag: string): string {
  return tag.trim().replace(/_/g, "-");
}

/** 语言包索引 key：大小写不敏感 */
function keyOf(tag: string): string {
  return normalizeTag(tag).toLowerCase();
}

/** 是否为可解析的语言标签；`auto`、空值与非法标签均视为未命中 */
export function isValidLocaleTag(tag: string): boolean {
  const normalized = normalizeTag(tag);
  if (!normalized || normalized.toLowerCase() === "auto") return false;
  if (typeof Intl.Locale === "function") {
    try {
      new Intl.Locale(normalized);
      return true;
    } catch {
      return false;
    }
  }
  return /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(normalized);
}

/** 规范化为 BCP47 展示形式；Intl.Locale 不可用或标签非法时保留原值 */
function canonicalTag(tag: string): string {
  const normalized = normalizeTag(tag);
  if (typeof Intl.Locale !== "function") return normalized;
  try {
    return new Intl.Locale(normalized).toString();
  } catch {
    return normalized;
  }
}

/**
 * 按 BCP47 lookup 查找：精确匹配 → 逐级去掉最后一个子标签 → 同语言前缀
 *
 * 例如 `en-GB` → `en`，`zh-Hans-CN` → `zh-Hans` → `zh`。
 * 标准 lookup 不会把 `en` 映射到 `en-US`；这里补一层同语言前缀匹配，
 * 让常见的 `lang="en"` / `lang="zh"` 也能命中区域包。
 * 同语言存在多个区域包时优先默认语言，否则按注册顺序取第一个。
 */
function lookup<T>(
  map: Map<string, T>,
  tag: string,
  preferKey?: string,
  allowPrefix = true,
): T | undefined {
  let candidate = keyOf(tag);
  while (candidate) {
    const value = map.get(candidate);
    if (value !== undefined) return value;
    const dash = candidate.lastIndexOf("-");
    if (dash < 0) break;
    candidate = candidate.slice(0, dash);
  }

  if (!allowPrefix) return undefined;

  const language = keyOf(tag).split("-")[0];
  if (!language) return undefined;

  const prefix = `${language}-`;
  if (preferKey !== undefined && preferKey.startsWith(prefix)) {
    const preferred = map.get(preferKey);
    if (preferred !== undefined) return preferred;
  }
  for (const [key, value] of map) {
    if (key.startsWith(prefix)) return value;
  }
  return undefined;
}

/** 精确或逐级截断匹配，不做同语言前缀匹配 */
function findExactPack(tag: string): Pack | undefined {
  return lookup(packs, tag, keyOf(defaultTag), false);
}

function findPack(tag: string): Pack | undefined {
  return lookup(packs, tag, keyOf(defaultTag));
}

/** 默认语言包；内置包始终存在，作为最后的兜底 */
function defaultPack(): Pack {
  return packs.get(keyOf(defaultTag)) ?? packs.get(keyOf(DEFAULT_LOCALE))!;
}

function resolvePack(tag: string): Pack {
  return findPack(tag) ?? defaultPack();
}

function findLoader(tag: string): { tag: string; loader: LocaleLoader } | undefined {
  return lookup(loaders, tag);
}

function notify(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch (error) {
      console.error("[dockv-ui] locale listener 执行失败：", error);
    }
  }
}

/** 订阅注册表变化（注册语言包 / 切换默认语言），返回取消函数 */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 语言包注册版本号；传 tag 时返回该标签语言包的版本 */
export function getLocaleRevision(tag?: string): number {
  if (tag === undefined) return revision;
  return packs.get(keyOf(tag))?.revision ?? 0;
}

/** 当前默认语言 */
export function getDefaultLocale(): string {
  return defaultTag;
}

/** 该语言包是否已注册（内置 zh-CN 也算） */
export function isLocaleRegistered(tag: string): boolean {
  return packs.has(keyOf(tag));
}

/**
 * 解析实际生效的语言标签
 *
 * 请求语言 → 祖先语言链（fallbacks，按由近到远顺序）→ 默认语言。
 * 请求语言非法时不参与祖先链回退，直接回退默认语言。
 */
export function getEffectiveLocale(tag: string, fallbacks: readonly string[] = []): string {
  if (!isValidLocaleTag(tag)) return defaultPack().tag;

  const pack = findPack(tag);
  if (pack) return pack.tag;

  for (const fallback of fallbacks) {
    if (!isValidLocaleTag(fallback)) continue;
    const fallbackPack = findPack(fallback);
    if (fallbackPack) return fallbackPack.tag;
  }

  return defaultPack().tag;
}

export interface LocaleResolution {
  /** 规范化后的请求语言 */
  requested: string;
  /** 当前实际渲染使用的语言包标签 */
  effective: string;
  /** 请求语言未注册但配置了 loader，需要触发异步加载 */
  pending: boolean;
}

/**
 * 解析组件语言并判断是否需要触发 loader
 *
 * 请求语言暂不可用时，先按祖先语言链找最近可用语言包，最后回退默认语言。
 */
export function resolveLocale(
  tag: string,
  fallbacks: readonly string[] = [],
): LocaleResolution {
  if (!isValidLocaleTag(tag)) {
    const fallback = defaultPack();
    return { requested: getDefaultLocale(), effective: fallback.tag, pending: false };
  }

  const requested = normalizeTag(tag);
  const effective = getEffectiveLocale(requested, fallbacks);
  const pending =
    findExactPack(requested) === undefined && findLoader(requested) !== undefined;
  return { requested, effective, pending };
}

const RTL_LANGUAGES: Record<string, true> = {
  ar: true,
  arc: true,
  ckb: true,
  dv: true,
  fa: true,
  he: true,
  ks: true,
  ku: true,
  ps: true,
  sd: true,
  syr: true,
  ug: true,
  ur: true,
  yi: true,
};

/** 按语言标签判断书写方向；`Intl.Locale.textInfo` 不可用时走内置语言列表 */
export function getLocaleDirection(tag: string): "ltr" | "rtl" {
  const normalized = normalizeTag(tag);
  if (!normalized) return "ltr";

  if (typeof Intl.Locale === "function") {
    try {
      const locale: Intl.Locale & { textInfo?: { direction?: string } } = new Intl.Locale(
        normalized,
      );
      const direction = locale.textInfo?.direction;
      if (direction === "rtl" || direction === "ltr") return direction;
    } catch {
      // 非法标签走下面的语言列表兜底
    }
  }

  const language = normalized.split("-")[0]?.toLowerCase() ?? "";
  return RTL_LANGUAGES[language] === true ? "rtl" : "ltr";
}

/**
 * 注册语言包
 *
 * 结构错误（非对象、多余 key、非字符串、占位符不一致）始终抛出 LocaleValidationError。
 * 缺 key 只对当前默认语言包拒绝；其他语言包允许不完整，缺失 key 在使用时回退默认包并警告。
 * 同一标签重复注册会覆盖旧包，并通知已挂载组件重渲染。
 *
 * @param tag - BCP47 语言标签
 * @param messages - 扁平 key → 文案
 */
export function registerLocale(tag: string, messages: Partial<Messages>): void {
  const normalized = normalizeTag(tag);
  if (!normalized) {
    throw new LocaleValidationError("", ["tag 不能为空。"]);
  }

  const structureIssues = validateLocaleShape(normalized, messages);
  if (structureIssues.length > 0) {
    throw new LocaleValidationError(normalized, structureIssues);
  }

  const canonical = canonicalTag(normalized);
  if (keyOf(canonical) === keyOf(defaultTag)) {
    const missing = missingMessageKeys(messages);
    if (missing.length > 0) {
      throw new LocaleValidationError(normalized, [`缺少 key：${missing.join(", ")}`]);
    }
  }

  revision += 1;
  packs.set(keyOf(canonical), { tag: canonical, messages, revision });
  notify();
}

/** 设置默认语言；语言包必须已经同步注册且 key 完整 */
export function setDefaultLocale(tag: string): boolean {
  const pack = packs.get(keyOf(tag));
  if (!pack) {
    console.warn(`[dockv-ui] setDefaultLocale("${tag}") 失败：该语言包尚未注册。`);
    return false;
  }
  const missing = missingMessageKeys(pack.messages);
  if (missing.length > 0) {
    console.warn(
      `[dockv-ui] setDefaultLocale("${tag}") 失败：语言包缺少 key：${missing.join(", ")}。`,
    );
    return false;
  }
  if (pack.tag === defaultTag) return true;
  defaultTag = pack.tag;
  notify();
  return true;
}

/** 批量注册语言包加载器 */
export function registerLocaleLoader(loadersToAdd: Record<string, LocaleLoader>): void {
  let changed = false;
  for (const [tag, loader] of Object.entries(loadersToAdd)) {
    const normalized = normalizeTag(tag);
    if (!normalized) {
      console.warn("[dockv-ui] registerLocaleLoader 忽略空 tag。");
      continue;
    }
    const canonical = canonicalTag(normalized);
    const key = keyOf(canonical);
    if (loaders.get(key)?.loader === loader) continue;
    loaders.set(key, { tag: canonical, loader });
    changed = true;
  }
  if (changed) notify();
}

/** 解包动态 import() 的模块命名空间 */
function unwrapMessages(
  result: Partial<Messages> | { default: Partial<Messages> },
): Partial<Messages> {
  if (result && typeof result === "object" && "default" in result && Object.hasOwn(result, "default")) {
    const candidate: unknown = result.default;
    // default 指向语言包对象；结构交给 registerLocale 校验
    if (candidate && typeof candidate === "object") return candidate as Partial<Messages>;
  }
  return result as Partial<Messages>;
}

/**
 * 按需加载语言包
 *
 * 同一标签的并发调用会复用同一个 Promise；加载失败后下一次调用会重试。
 * 标签按 BCP47 lookup 规则匹配 loader，`ensureLocale("ja")` 可以命中
 * 注册为 `ja-JP` 的 loader。
 */
export function ensureLocale(tag: string): Promise<void> {
  const normalized = normalizeTag(tag);
  if (!normalized) {
    return Promise.reject(new Error("[dockv-ui] ensureLocale: tag 不能为空。"));
  }
  if (findExactPack(normalized)) return Promise.resolve();

  const entry = findLoader(normalized);
  if (!entry) {
    if (findPack(normalized)) return Promise.resolve();
    return Promise.reject(new Error(`[dockv-ui] 未注册语言包 ${normalized} 的 loader。`));
  }

  const key = keyOf(entry.tag);
  const existing = inflight.get(key);
  if (existing) return existing;

  const task = (async () => {
    const result = await entry.loader();
    registerLocale(entry.tag, unwrapMessages(result));
  })().finally(() => {
    inflight.delete(key);
  });

  inflight.set(key, task);
  return task;
}

/** 替换 {content} 等动态插槽；未提供的占位符保持原样 */
function interpolate(template: string, values?: MessageValues): string {
  if (!values) return template;
  return template.replace(/\{([^{}]+)\}/g, (match: string, name: string) => {
    const value = values[name.trim()];
    return value === undefined ? match : String(value);
  });
}

/**
 * 按语言取文案
 *
 * 回退链：请求语言（含基础语言匹配）→ 默认语言 → key 本身。
 * 当前包缺少 key 时逐条回退默认包，并警告一次（同一 tag:key）。
 * 解析出模板后再替换 `{name}` 动态插槽。
 */
export function t<K extends MessageKey>(tag: string, key: K, ...args: MessageArgs<K>): string;
export function t(tag: string, key: MessageKey, values?: MessageValues): string {
  const pack = resolvePack(tag);
  const ownTemplate = Object.hasOwn(pack.messages, key)
    ? (pack.messages[key] as string | undefined)
    : undefined;

  if (ownTemplate !== undefined) return interpolate(ownTemplate, values);

  const warningKey = `${keyOf(pack.tag)}:${key}`;
  if (!warnedMissing.has(warningKey)) {
    warnedMissing.add(warningKey);
    console.warn(`[dockv-ui] 语言包 "${pack.tag}" 缺少 key "${key}"。`);
  }

  const fallback = defaultPack();
  const fallbackTemplate = Object.hasOwn(fallback.messages, key)
    ? (fallback.messages[key] as string | undefined)
    : undefined;
  if (fallbackTemplate !== undefined) return interpolate(fallbackTemplate, values);

  return key;
}

// 内置包直接登记为正式语言包：isLocaleRegistered / setDefaultLocale 对 zh-CN 行为一致。
packs.set(keyOf(DEFAULT_LOCALE), {
  tag: canonicalTag(DEFAULT_LOCALE),
  messages: zh_CN,
  revision: 0,
});

// 内置兜底包自检：结构不完整直接阻断模块加载，避免带着坏包运行。
const builtinIssues = validateLocale(DEFAULT_LOCALE, zh_CN);
if (builtinIssues.length > 0) {
  throw new LocaleValidationError(DEFAULT_LOCALE, builtinIssues);
}
