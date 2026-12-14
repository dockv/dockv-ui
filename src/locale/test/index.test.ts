import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as LocaleIndex from "../index.ts";
import type { MessageKey, Messages } from "../index.ts";
import en_US from "../lang/en-US.json";
import ja_JP from "../lang/ja-JP.json";
import zh_CN from "../lang/zh-CN.json";

// 编译期结构校验：任一内置包缺 key 都会在这里类型报错。
const builtinPacks = {
  "zh-CN": zh_CN,
  "en-US": en_US,
  "ja-JP": ja_JP,
} satisfies Record<string, Messages>;

type LocaleModule = Omit<typeof LocaleIndex, "MESSAGE_SCHEMA"> & {
  MESSAGE_SCHEMA: unknown;
};

let locale: LocaleModule;

beforeEach(async () => {
  // 每个用例都要拿到全新建表；静态 import 无法匹配 resetModules 的重置语义。
  vi.resetModules();
  locale = await import("../index.ts");
});

describe("locale registry", () => {
  it("内置 zh-CN 已注册并作为默认语言", () => {
    expect(locale.DEFAULT_LOCALE).toBe("zh-CN");
    expect(locale.getDefaultLocale()).toBe("zh-CN");
    expect(locale.isLocaleRegistered("zh-CN")).toBe(true);
    expect(locale.getEffectiveLocale("zh-CN")).toBe("zh-CN");
    expect(locale.t("zh-CN", "tag.remove")).toBe("移除标签");
    expect(locale.t("zh-CN", "notification.close")).toBe("关闭通知");
  });

  it("注册语言包并按请求语言取值", () => {
    locale.registerLocale("en-US", en_US);
    expect(locale.t("en-US", "tag.remove")).toBe("Remove tag");
  });

  it("按 BCP47 lookup 回退到基础语言", () => {
    locale.registerLocale("en-US", en_US);

    expect(locale.t("en", "tag.remove")).toBe("Remove tag");
    expect(locale.t("en-GB", "tag.remove")).toBe("Remove tag");
    expect(locale.t("EN_us", "tag.remove")).toBe("Remove tag");
    expect(locale.getEffectiveLocale("en-GB")).toBe("en-US");
  });

  it("未注册语言回退默认语言", () => {
    locale.registerLocale("en-US", en_US);
    expect(locale.setDefaultLocale("en-US")).toBe(true);

    expect(locale.t("fr-FR", "tag.remove")).toBe("Remove tag");
    expect(locale.getEffectiveLocale("fr-FR")).toBe("en-US");
  });

  it("setDefaultLocale 可以切回内置 zh-CN", () => {
    locale.registerLocale("en-US", en_US);
    expect(locale.setDefaultLocale("en-US")).toBe(true);
    expect(locale.getDefaultLocale()).toBe("en-US");

    expect(locale.setDefaultLocale("zh-CN")).toBe(true);
    expect(locale.getDefaultLocale()).toBe("zh-CN");
  });

  it("setDefaultLocale 要求语言包已注册", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(locale.setDefaultLocale("en-US")).toBe(false);
    expect(locale.getDefaultLocale()).toBe("zh-CN");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("重复注册同一标签会覆盖旧包", () => {
    locale.registerLocale("en-US", en_US);
    locale.registerLocale("en-US", { ...en_US, "tag.remove": "Dismiss" });

    expect(locale.t("en-US", "tag.remove")).toBe("Dismiss");
  });

  it("ensureLocale 去重并解包 default", async () => {
    let calls = 0;
    locale.registerLocaleLoader({
      "ja-JP": async () => {
        calls += 1;
        return { default: ja_JP };
      },
    });

    await Promise.all([locale.ensureLocale("ja-JP"), locale.ensureLocale("ja-JP")]);

    expect(calls).toBe(1);
    expect(locale.t("ja-JP", "tag.remove")).toBe("タグを削除");
  });

  it("ensureLocale 按基础语言匹配 loader", async () => {
    locale.registerLocaleLoader({ ja: async () => ja_JP });

    await locale.ensureLocale("ja-JP");

    expect(locale.getEffectiveLocale("ja-JP")).toBe("ja");
    expect(locale.t("ja-JP", "tag.remove")).toBe("タグを削除");
  });

  it("同语言区域变体有专属 loader 时触发加载", async () => {
    let calls = 0;
    locale.registerLocaleLoader({
      "zh-TW": async () => {
        calls += 1;
        return { ...zh_CN, "tag.remove": "移除標籤" };
      },
    });

    await locale.ensureLocale("zh-TW");

    expect(calls).toBe(1);
    expect(locale.isLocaleRegistered("zh-TW")).toBe(true);
    expect(locale.t("zh-TW", "tag.remove")).toBe("移除標籤");
  });

  it("ensureLocale 失败后允许重试", async () => {
    let calls = 0;
    locale.registerLocaleLoader({
      "ja-JP": async () => {
        calls += 1;
        if (calls === 1) throw new Error("boom");
        return ja_JP;
      },
    });

    await expect(locale.ensureLocale("ja-JP")).rejects.toThrow("boom");
    await locale.ensureLocale("ja-JP");

    expect(calls).toBe(2);
    expect(locale.t("ja-JP", "tag.remove")).toBe("タグを削除");
  });

  it("validateLocale 报告占位符不匹配", () => {
    const schema = locale.MESSAGE_SCHEMA as Record<string, { placeholders: readonly string[] }>;
    schema["test.count"] = { placeholders: ["count"] };

    const issues = locale.validateLocale("xx-XX", {
      "tag.remove": "x",
      "test.count": "Count: {total}",
    });

    expect(issues.some((issue) => issue.includes("占位符"))).toBe(true);
  });

  it("占位符按集合比较，忽略顺序与重复引用", () => {
    const schema = locale.MESSAGE_SCHEMA as Record<string, { placeholders: readonly string[] }>;
    schema["test.count"] = { placeholders: ["count", "total"] };

    const issues = locale.validateLocale("xx-XX", {
      "tag.remove": "x",
      "notification.close": "x",
      "test.count": "{total} {count} {total}",
    });

    expect(issues).toEqual([]);
  });

  it("非默认语言包允许缺 key，使用时回退默认包并告警一次", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    locale.registerLocale("en-US", {});

    expect(locale.isLocaleRegistered("en-US")).toBe(true);
    expect(locale.t("en-US", "tag.remove")).toBe("移除标签");
    expect(locale.t("en-US", "tag.remove")).toBe("移除标签");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(locale.validateLocale("xx-XX", {})).toEqual(
      expect.arrayContaining([expect.stringContaining("缺少 key")]),
    );

    warn.mockRestore();
  });

  it("默认语言包缺 key 时拒绝注册且不覆盖", () => {
    expect(() => locale.registerLocale("zh-CN", {})).toThrow(/缺少 key/);
    expect(locale.t("zh-CN", "tag.remove")).toBe("移除标签");
  });

  it("不完整语言包不能设为默认语言", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    locale.registerLocale("en-US", {});

    expect(locale.setDefaultLocale("en-US")).toBe(false);
    expect(locale.getDefaultLocale()).toBe("zh-CN");
    expect(warn).toHaveBeenCalled();

    warn.mockRestore();
  });

  it("getEffectiveLocale 支持祖先语言链回退", () => {
    locale.registerLocale("en-US", en_US);

    expect(locale.getEffectiveLocale("ja-JP", ["en-US", "zh-CN"])).toBe("en-US");
    expect(locale.getEffectiveLocale("ja-JP")).toBe("zh-CN");
    expect(locale.getEffectiveLocale("auto", ["en-US"])).toBe("zh-CN");
  });

  it("loader 返回不完整语言包时允许注册，缺 key 回退默认包", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    locale.registerLocaleLoader({ "ja-JP": async () => ({}) });

    await locale.ensureLocale("ja-JP");

    expect(locale.isLocaleRegistered("ja-JP")).toBe(true);
    expect(locale.t("ja-JP", "tag.remove")).toBe("移除标签");
    expect(warn).toHaveBeenCalledTimes(1);

    warn.mockRestore();
  });

  it("多余 key 时 registerLocale 直接抛错", () => {
    const messages = { ...en_US, extra: "y" } as unknown as Partial<Messages>;
    expect(() => locale.registerLocale("xx-XX", messages)).toThrow(/多余 key/);
  });

  it("非字符串值时 registerLocale 直接抛错", () => {
    const messages = { ...en_US, "tag.remove": 1 } as unknown as Partial<Messages>;
    expect(() => locale.registerLocale("xx-XX", messages)).toThrow(/不是字符串/);
  });

  it("缺少 key 时 t 回退 key 且只告警一次", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    locale.registerLocale("en-US", en_US);

    expect(locale.t("en-US", "missing.key" as MessageKey)).toBe("missing.key");
    expect(locale.t("en-US", "missing.key" as MessageKey)).toBe("missing.key");
    expect(warn).toHaveBeenCalledTimes(1);

    warn.mockRestore();
  });

  it("按语言标签判断书写方向", () => {
    expect(locale.getLocaleDirection("ar-EG")).toBe("rtl");
    expect(locale.getLocaleDirection("he")).toBe("rtl");
    expect(locale.getLocaleDirection("zh-CN")).toBe("ltr");
    expect(locale.getLocaleDirection("")).toBe("ltr");
  });

  it("所有内置语言包 key 与占位符完整", () => {
    const dir = resolve(import.meta.dirname, "../lang");
    const files = readdirSync(dir)
      .filter((file) => file.endsWith(".json"))
      .sort();

    // 新增 JSON 必须同步加进 builtinPacks，才能获得上面的编译期校验。
    expect(files).toEqual(Object.keys(builtinPacks).map((tag) => `${tag}.json`).sort());

    for (const [tag, messages] of Object.entries(builtinPacks)) {
      expect(locale.validateLocale(tag, messages), tag).toEqual([]);
    }
  });
});
