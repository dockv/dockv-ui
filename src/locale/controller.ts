import type { ReactiveController, ReactiveControllerHost } from "lit";
import type { MessageArgs, MessageKey } from "./dictionary.ts";
import {
  ensureLocale,
  getDefaultLocale,
  getLocaleDirection,
  getLocaleRevision,
  isValidLocaleTag,
  resolveLocale,
  subscribe,
  t,
} from "./index.ts";

type LocaleHost = ReactiveControllerHost & HTMLElement;

/** 是否为 ShadowRoot（跨 realm 时不能用 instanceof） */
function isShadowRoot(node: Node): node is ShadowRoot {
  return node.nodeType === 11 && "host" in node;
}

/** 扁平树上的父节点：slot 分配优先，其次跨 ShadowRoot 到 host */
function flatParent(node: Node): Node | null {
  if (node.nodeType === 1) {
    const slot = (node as Element).assignedSlot;
    if (slot) return slot;
  }
  if (isShadowRoot(node)) return node.host;
  return node.parentNode;
}

/**
 * 收集组件自身到 body/html 的语言链（由近到远）
 *
 * 空值、auto 与非法标签表示继承终止，不再继续向外查找。
 */
function collectLangChain(start: Element): string[] {
  const chain: string[] = [];
  let node: Node | null = start;
  while (node) {
    if (node.nodeType === 1) {
      const value = (node as Element).getAttribute("lang");
      if (value !== null) {
        const trimmed = value.trim();
        if (!isValidLocaleTag(trimmed)) break;
        chain.push(trimmed);
      }
    }
    node = flatParent(node);
  }
  return chain;
}

const OBSERVER_OPTIONS: MutationObserverInit = {
  attributes: true,
  attributeFilter: ["lang"],
  subtree: true,
};

const controllers = new Set<LocaleController>();
const observedRoots = new WeakMap<LocaleController, Set<Node>>();
const rootRefs = new Map<Node, number>();
let observer: MutationObserver | null = null;

function ensureObserver(): void {
  if (
    observer ||
    typeof document === "undefined" ||
    typeof MutationObserver === "undefined"
  ) {
    return;
  }
  observer = new MutationObserver(() => {
    for (const controller of controllers) controller.refresh();
  });
}

function observeRoot(root: Node): void {
  if (!observer) return;
  observer.observe(root, OBSERVER_OPTIONS);
  rootRefs.set(root, (rootRefs.get(root) ?? 0) + 1);
}

/** MutationObserver 不支持单个 target 取消观察，释放后按剩余 root 重建 */
function reobserve(): void {
  if (!observer) return;
  observer.disconnect();
  for (const root of rootRefs.keys()) observer.observe(root, OBSERVER_OPTIONS);
}

/**
 * 连接控制器：观察宿主祖先链上的每个 root，并立即解析一次语言
 *
 * 共享 observer 只观察 root（Document / ShadowRoot），不逐组件观察祖先节点；
 * root 按控制器引用计数，归零后重建 observer 移除，避免动态 ShadowRoot 泄漏。
 */
function connect(controller: LocaleController): void {
  controllers.add(controller);
  ensureObserver();

  if (observer) {
    const roots = new Set<Node>();
    const seen = new Set<Node>();
    for (let node: Node | null = controller.host; node && !seen.has(node); ) {
      seen.add(node);
      roots.add(node.getRootNode());
      node = flatParent(node);
    }
    roots.add(document);
    observedRoots.set(controller, roots);
    for (const root of roots) observeRoot(root);
  }

  controller.refresh();
}

function disconnect(controller: LocaleController): void {
  controllers.delete(controller);

  let released = false;
  const roots = observedRoots.get(controller);
  if (roots) {
    observedRoots.delete(controller);
    for (const root of roots) {
      const remaining = (rootRefs.get(root) ?? 1) - 1;
      if (remaining > 0) {
        rootRefs.set(root, remaining);
      } else {
        rootRefs.delete(root);
        released = true;
      }
    }
  }

  if (controllers.size === 0) {
    observer?.disconnect();
    observer = null;
    rootRefs.clear();
    return;
  }
  if (released) reobserve();
}

/**
 * 语言包解析控制器
 *
 * - 读取组件自身或最近祖先的 `lang`（跨 Shadow DOM）
 * - 共享 MutationObserver 监听 `lang` 变更，实际生效语言变化时才重渲染
 * - 语言包注册 / 默认语言切换时同步刷新；同 tag 的包被替换也会重渲染
 */
export class LocaleController implements ReactiveController {
  readonly host: LocaleHost;

  private _requested: string;
  private _locale: string;
  private _dir: "ltr" | "rtl";
  private _revision: number;
  private _unsubscribe: (() => void) | null = null;

  constructor(host: LocaleHost) {
    this.host = host;
    this._requested = getDefaultLocale();
    this._locale = this._requested;
    this._dir = getLocaleDirection(this._requested);
    this._revision = getLocaleRevision(this._locale);
    host.addController(this);
  }

  /** 实际生效的语言标签，用于内部文本的 lang 标注 */
  get locale(): string {
    return this._locale;
  }

  /** 最近祖先声明的语言标签（未回退） */
  get requestedLocale(): string {
    return this._requested;
  }

  /** 请求语言的书写方向；语言包缺失时仍按用户声明的 lang 判断 */
  get dir(): "ltr" | "rtl" {
    return this._dir;
  }

  /** 按当前生效语言包取文案；缺失时回退默认包，默认包也没有则返回 key */
  t<K extends MessageKey>(key: K, ...args: MessageArgs<K>): string {
    return t(this._locale, key, ...args);
  }

  hostConnected(): void {
    this._unsubscribe = subscribe(() => this.refresh());
    connect(this);
  }

  hostDisconnected(): void {
    this._unsubscribe?.();
    this._unsubscribe = null;
    disconnect(this);
  }

  /** 重新解析语言；只有实际生效的语言包变化时才触发渲染 */
  refresh(): void {
    const chain = collectLangChain(this.host);
    const requested = chain[0] ?? getDefaultLocale();
    const resolution = resolveLocale(requested, chain.slice(1));

    this._requested = resolution.requested;

    if (resolution.pending) {
      void ensureLocale(resolution.requested).catch((error: unknown) => {
        console.warn(`[dockv-ui] 语言包 ${resolution.requested} 加载失败：`, error);
      });
    }

    const revision = getLocaleRevision(resolution.effective);
    const dir = getLocaleDirection(resolution.requested);
    if (
      resolution.effective !== this._locale ||
      revision !== this._revision ||
      dir !== this._dir
    ) {
      this._locale = resolution.effective;
      this._revision = revision;
      this._dir = dir;
      this.host.requestUpdate();
    }
  }
}
