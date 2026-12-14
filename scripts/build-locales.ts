/**
 * 语言包校验与复制脚本
 *
 * 打包前按 MESSAGE_SCHEMA 校验每个语言包：缺 key、多 key、占位符不一致都会
 * 直接失败，避免残缺包进入 dist。内置兜底包由 JS bundle 内联；其余 JSON 原样
 * 复制到 dist/locales/，供 consumers 通过 `dockv-ui/locales/<tag>.json` 静态
 * 引用或运行时 fetch。
 */

import { copyFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateLocale } from "../src/locale/dictionary.ts";

const rootDir = resolve(import.meta.dirname, "..");
const srcDir = resolve(rootDir, "src/locale/lang");
const distDir = resolve(rootDir, "dist/locales");

console.log("\n🌐 正在校验并复制语言包...");

try {
  const files = readdirSync(srcDir)
    .filter((file) => file.endsWith(".json"))
    .sort();

  if (files.length === 0) {
    throw new Error(`语言包目录为空：${srcDir}`);
  }

  const failures: string[] = [];
  for (const file of files) {
    const tag = file.slice(0, -".json".length);
    const messages: unknown = JSON.parse(readFileSync(resolve(srcDir, file), "utf8"));
    const issues = validateLocale(tag, messages);
    if (issues.length > 0) {
      failures.push(`${file}:\n  - ${issues.join("\n  - ")}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(`语言包结构校验失败：\n${failures.join("\n")}`);
  }

  mkdirSync(distDir, { recursive: true });
  for (const file of files) {
    copyFileSync(resolve(srcDir, file), resolve(distDir, file));
    console.log(`  ✓ ${file}`);
  }
  console.log(`\n✅ 完成！产物目录: ${distDir}\n`);
} catch (err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`  ✗ 语言包校验或复制失败: ${message}`);
  process.exit(1);
}
