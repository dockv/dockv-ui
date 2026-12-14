import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocaleController } from "../controller.ts";
import type * as LocaleIndex from "../index.ts";
import en_US from "../lang/en-US.json";
import ja_JP from "../lang/ja-JP.json";
import zh_CN from "../lang/zh-CN.json";

type LocaleModule = typeof LocaleIndex;

/** 项目 lib 尚未声明 ES2024 的 Promise.withResolvers，运行时已支持 */
const promiseWithResolvers = Promise as PromiseConstructor & {
  withResolvers<T>(): {
    promise: Promise<T>;
    resolve: (value: T | PromiseLike<T>) => void;
    reject: (reason?: unknown) => void;
  };
};

type ControllerCtor = typeof LocaleController;
type Controller = LocaleController;
type HostArg = ConstructorParameters<ControllerCtor>[0];

/** 最小 DOM 替身：只实现控制器用到的属性与方法 */
class FakeElement {
  readonly nodeType = 1;
  assignedSlot: HTMLSlotElement | null = null;
  parentNode: Node | null = null;
  updates = 0;
  lang: string | null;

  constructor(lang: string | null = null) {
    this.lang = lang;
  }

  getAttribute(name: string): string | null {
    return name === "lang" ? this.lang : null;
  }

  addController(): void {}

  requestUpdate(): void {
    this.updates += 1;
  }
}

class FakeShadowRoot {
  readonly nodeType = 11;
  readonly host: FakeElement;
  parentNode: Node | null = null;

  constructor(host: FakeElement) {
    this.host = host;
  }
}

function link(child: FakeElement, parent: FakeElement | FakeShadowRoot): void {
  child.parentNode = parent as unknown as Node;
}

function create(host: FakeElement): Controller {
  return new LocaleControllerCtor(host as unknown as HostArg);
}

let locale: LocaleModule;
let LocaleControllerCtor: ControllerCtor;

beforeEach(async () => {
  // 注册表是模块级状态；每个用例必须重置模块才能互不影响。
  vi.resetModules();
  locale = await import("../index.ts");
  ({ LocaleController: LocaleControllerCtor } = await import("../controller.ts"));
});

describe("LocaleController", () => {
  it("未设置 lang 时使用默认语言", () => {
    const host = new FakeElement();
    const controller = create(host);

    controller.hostConnected();

    expect(controller.requestedLocale).toBe("zh-CN");
    expect(controller.locale).toBe("zh-CN");
    expect(controller.t("tag.remove")).toBe("移除标签");
    expect(host.updates).toBe(0);
  });

  it("祖先 lang 生效并在连接时重渲染", () => {
    locale.registerLocale("en-US", en_US);
    const ancestor = new FakeElement("en-US");
    const host = new FakeElement();
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.requestedLocale).toBe("en-US");
    expect(controller.locale).toBe("en-US");
    expect(controller.t("tag.remove")).toBe("Remove tag");
    expect(host.updates).toBe(1);
  });

  it("自身 lang 优先于祖先", () => {
    locale.registerLocale("en-US", en_US);
    locale.registerLocale("ja-JP", ja_JP);
    const ancestor = new FakeElement("en-US");
    const host = new FakeElement("ja-JP");
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.locale).toBe("ja-JP");
    expect(controller.t("tag.remove")).toBe("タグを削除");
  });

  it("空 lang 终止继承并回到默认语言", () => {
    locale.registerLocale("en-US", en_US);
    const ancestor = new FakeElement("en-US");
    const host = new FakeElement("");
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.requestedLocale).toBe("zh-CN");
    expect(controller.locale).toBe("zh-CN");
  });

  it("未注册语言回退默认语言", () => {
    const ancestor = new FakeElement("fr-FR");
    const host = new FakeElement();
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.requestedLocale).toBe("fr-FR");
    expect(controller.locale).toBe("zh-CN");
    expect(host.updates).toBe(0);
  });

  it("基础语言标签匹配已注册语言包", () => {
    locale.registerLocale("en-US", en_US);
    const ancestor = new FakeElement("en");
    const host = new FakeElement();
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.requestedLocale).toBe("en");
    expect(controller.locale).toBe("en-US");
    expect(host.updates).toBe(1);
  });

  it("同一语言包内切换标签不重复渲染", () => {
    locale.registerLocale("en-US", en_US);
    const ancestor = new FakeElement("en");
    const host = new FakeElement();
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();
    expect(host.updates).toBe(1);

    ancestor.lang = "en-US";
    controller.refresh();

    expect(controller.requestedLocale).toBe("en-US");
    expect(controller.locale).toBe("en-US");
    expect(host.updates).toBe(1);
  });

  it("注册无关语言包不触发重渲染", () => {
    const host = new FakeElement();
    const controller = create(host);
    controller.hostConnected();
    expect(host.updates).toBe(0);

    locale.registerLocale("en-US", en_US);
    expect(host.updates).toBe(0);
  });

  it("同标签覆盖语言包后使用新文案", () => {
    locale.registerLocale("en-US", en_US);
    const ancestor = new FakeElement("en-US");
    const host = new FakeElement();
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();
    expect(host.updates).toBe(1);

    locale.registerLocale("en-US", { ...en_US, "tag.remove": "Dismiss" });
    expect(host.updates).toBe(2);
    expect(controller.t("tag.remove")).toBe("Dismiss");
  });

  it("断开后不再响应语言包注册", () => {
    const host = new FakeElement();
    const controller = create(host);
    controller.hostConnected();
    controller.hostDisconnected();

    locale.registerLocale("en-US", en_US);

    expect(host.updates).toBe(0);
  });

  it("祖先语言触发 loader 加载并重渲染", async () => {
    locale.registerLocaleLoader({ "ja-JP": async () => ja_JP });
    const ancestor = new FakeElement("ja");
    const host = new FakeElement();
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    await vi.waitFor(() => expect(controller.locale).toBe("ja-JP"));

    expect(locale.isLocaleRegistered("ja-JP")).toBe(true);
    expect(controller.t("tag.remove")).toBe("タグを削除");
    expect(host.updates).toBe(1);
  });

  it("跨 Shadow DOM 读取祖先 lang", () => {
    locale.registerLocale("en-US", en_US);
    const outer = new FakeElement("en-US");
    const shadow = new FakeShadowRoot(outer);
    const inner = new FakeElement();
    link(inner, shadow);

    const controller = create(inner);
    controller.hostConnected();

    expect(controller.locale).toBe("en-US");
  });

  it("dir 跟随请求语言而不是回退语言包", () => {
    const host = new FakeElement("ar-EG");
    const controller = create(host);
    controller.hostConnected();

    expect(controller.locale).toBe("zh-CN");
    expect(controller.dir).toBe("rtl");
  });

  it("目标语言加载中按祖先语言链回退到最近可用包", async () => {
    locale.registerLocale("en-US", en_US);
    const { promise: jaPromise, resolve: resolveJa } = promiseWithResolvers.withResolvers<
      typeof ja_JP
    >();
    locale.registerLocaleLoader({ "ja-JP": () => jaPromise });

    const root = new FakeElement("zh-CN");
    const parent = new FakeElement("en-US");
    const host = new FakeElement("ja-JP");
    link(parent, root);
    link(host, parent);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.requestedLocale).toBe("ja-JP");
    expect(controller.locale).toBe("en-US");
    expect(controller.t("tag.remove")).toBe("Remove tag");

    resolveJa(ja_JP);
    await vi.waitFor(() => expect(controller.locale).toBe("ja-JP"));
    expect(controller.t("tag.remove")).toBe("タグを削除");
  });

  it("祖先语言包也不可用时回退默认语言", async () => {
    const { promise: jaPromise, resolve: resolveJa } = promiseWithResolvers.withResolvers<
      typeof ja_JP
    >();
    locale.registerLocaleLoader({ "ja-JP": () => jaPromise });

    const root = new FakeElement("zh-CN");
    const parent = new FakeElement("en-US");
    const host = new FakeElement("ja-JP");
    link(parent, root);
    link(host, parent);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.locale).toBe("zh-CN");
    expect(controller.t("tag.remove")).toBe("移除标签");

    resolveJa(ja_JP);
    await vi.waitFor(() => expect(controller.locale).toBe("ja-JP"));
  });

  it("未注册语言回退到最近可用祖先语言包", () => {
    locale.registerLocale("en-US", en_US);
    const ancestor = new FakeElement("en-US");
    const host = new FakeElement("fr-FR");
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.requestedLocale).toBe("fr-FR");
    expect(controller.locale).toBe("en-US");
    expect(controller.t("tag.remove")).toBe("Remove tag");
  });

  it("混合语言子树各自独立解析", () => {
    locale.registerLocale("ja-JP", ja_JP);
    const parent = new FakeElement("zh-CN");
    const child = new FakeElement("ja-JP");
    link(child, parent);

    const parentController = create(parent);
    const childController = create(child);
    parentController.hostConnected();
    childController.hostConnected();

    expect(parentController.locale).toBe("zh-CN");
    expect(parentController.t("tag.remove")).toBe("移除标签");
    expect(childController.locale).toBe("ja-JP");
    expect(childController.t("tag.remove")).toBe("タグを削除");
  });

  it("auto 或非法 lang 直接回退默认语言，不继承祖先", () => {
    locale.registerLocale("en-US", en_US);
    const ancestor = new FakeElement("en-US");
    const host = new FakeElement("auto");
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();

    expect(controller.requestedLocale).toBe("zh-CN");
    expect(controller.locale).toBe("zh-CN");
    expect(controller.t("tag.remove")).toBe("移除标签");
  });

  it("仅书写方向变化时触发重渲染", () => {
    const ancestor = new FakeElement("fr-FR");
    const host = new FakeElement();
    link(host, ancestor);

    const controller = create(host);
    controller.hostConnected();
    expect(controller.locale).toBe("zh-CN");
    expect(controller.dir).toBe("ltr");
    expect(host.updates).toBe(0);

    ancestor.lang = "ar-EG";
    controller.refresh();

    expect(controller.locale).toBe("zh-CN");
    expect(controller.dir).toBe("rtl");
    expect(host.updates).toBe(1);
  });

  it("同语言区域变体 loader 触发加载并切换", async () => {
    const { promise: twPromise, resolve: resolveTW } =
      promiseWithResolvers.withResolvers<typeof zh_CN>();
    locale.registerLocaleLoader({ "zh-TW": () => twPromise });

    const host = new FakeElement("zh-TW");
    const controller = create(host);
    controller.hostConnected();
    expect(controller.locale).toBe("zh-CN");

    resolveTW({ ...zh_CN, "tag.remove": "移除標籤" });
    await vi.waitFor(() => expect(controller.locale).toBe("zh-TW"));
    expect(controller.t("tag.remove")).toBe("移除標籤");
  });
});
