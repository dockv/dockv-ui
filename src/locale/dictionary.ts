/**
 * 语言包结构定义与校验
 *
 * MESSAGE_SCHEMA 是唯一的结构基准：key、占位符名称都在这里声明。
 * 各语言包必须严格覆盖它；`scripts/build-locales.ts` 会在打包前用
 * `validateLocale` 校验 `src/locale/lang/*.json`，不依赖运行时才发现缺漏。
 */
export const MESSAGE_SCHEMA = {
  "tag.remove": { placeholders: [] },
  "notification.close": { placeholders: [] },
} as const;

export type MessageKey = keyof typeof MESSAGE_SCHEMA;

/** 语言包：必须覆盖全部 MessageKey，缺失会在注册时抛错 */
export type Messages = Record<MessageKey, string>;

/** 动态插槽值：文案中的 {content} 等占位符 */
export type MessageValues = Record<string, string | number>;

/** 某条文案声明的占位符名称 */
export type PlaceholderName<K extends MessageKey> =
  (typeof MESSAGE_SCHEMA)[K]["placeholders"][number];

/**
 * `t()` 的参数表
 *
 * 无占位符的 key 不接受第三个参数；有占位符的 key 必须传入对应字段。
 */
export type MessageArgs<K extends MessageKey> = PlaceholderName<K> extends never
  ? []
  : [values: { [P in PlaceholderName<K>]: string | number }];

/** 提取 {name} 占位符集合（去重并排序） */
function placeholdersOf(value: string): string[] {
  return [...new Set([...value.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1].trim()))].sort();
}

/** 语言包是外部输入：在边界统一确认它是普通对象 */
function toMessagesRecord(messages: unknown): Record<string, unknown> | null {
  if (!messages || typeof messages !== "object" || Array.isArray(messages)) return null;
  return messages as Record<string, unknown>;
}

/** 返回语言包缺失的 key；非对象视为缺少全部 key */
export function missingMessageKeys(messages: unknown): MessageKey[] {
  const schemaKeys = Object.keys(MESSAGE_SCHEMA) as MessageKey[];
  const record = toMessagesRecord(messages);
  if (!record) return schemaKeys;
  return schemaKeys.filter((key) => !Object.hasOwn(record, key));
}

/**
 * 校验语言包结构，不要求覆盖全部 key
 *
 * 检查非对象、多余 key、非字符串值、占位符不一致；缺 key 由调用方按来源决定是否允许。
 */
export function validateLocaleShape(tag: string, messages: unknown): string[] {
  const record = toMessagesRecord(messages);
  if (!record) {
    return [`语言包 ${tag} 不是对象。`];
  }

  const schemaKeys = Object.keys(MESSAGE_SCHEMA) as MessageKey[];
  const issues: string[] = [];
  const extra = Object.keys(record).filter((key) => !Object.hasOwn(MESSAGE_SCHEMA, key));

  if (extra.length > 0) issues.push(`多余 key：${extra.join(", ")}`);

  for (const key of schemaKeys) {
    if (!Object.hasOwn(record, key)) continue;
    const value = record[key];
    if (typeof value !== "string") {
      issues.push(`key "${key}" 的值不是字符串。`);
      continue;
    }
    const expected = [...new Set(MESSAGE_SCHEMA[key].placeholders)].sort();
    const actual = placeholdersOf(value);
    if (expected.join(",") !== actual.join(",")) {
      issues.push(
        `占位符不匹配："${key}" 期望 [${expected.join(", ")}]，实际 [${actual.join(", ")}]。`,
      );
    }
  }

  return issues;
}

/**
 * 按 MESSAGE_SCHEMA 完整校验语言包结构
 *
 * @returns 问题列表；空数组表示通过
 */
export function validateLocale(tag: string, messages: unknown): string[] {
  if (!toMessagesRecord(messages)) {
    return [`语言包 ${tag} 不是对象。`];
  }

  const missing = missingMessageKeys(messages);
  const issues: string[] = [];
  if (missing.length > 0) issues.push(`缺少 key：${missing.join(", ")}`);
  issues.push(...validateLocaleShape(tag, messages));
  return issues;
}
