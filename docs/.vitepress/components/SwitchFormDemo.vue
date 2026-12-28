<template>
  <div class="switch-form-demo">
    <form
      ref="formEl"
      class="switch-form-demo__form"
      @submit.prevent="onSubmit"
      @reset="onReset"
      @dv-change="onChange">
      <div class="switch-form-demo__fields">
        <dv-switch name="notify" value="1" checked>启用通知</dv-switch>
        <dv-switch name="autoRenew" value="yes">自动续费</dv-switch>
      </div>

      <div class="switch-form-demo__actions">
        <dv-button type="primary" native-type="button" @dv-click="onSubmitClick">提交</dv-button>
        <dv-button native-type="button" @dv-click="onResetClick">重置</dv-button>
      </div>
    </form>

    <div class="switch-form-demo__output">
      <div class="switch-form-demo__output-title">当前 FormData</div>
      <pre>{{ output }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { Notification } from "../../../src/index";

const formEl = ref<HTMLFormElement | null>(null);
const output = ref("");

/** 读取表单当前提交数据并格式化为 key=value 行 */
function formatFormData(): string {
  if (!formEl.value) return "";
  const entries = [...new FormData(formEl.value).entries()];
  return entries.length
    ? entries.map(([key, value]) => `${key}=${String(value)}`).join("\n")
    : "(空)";
}

/** 读取表单当前提交数据并更新页面展示 */
function readFormData() {
  output.value = formatFormData();
}

/** 状态或重置默认动作完成后刷新展示 */
function scheduleRead() {
  setTimeout(readFormData, 0);
}

function onSubmitClick() {
  formEl.value?.requestSubmit();
}

function onResetClick() {
  formEl.value?.reset();
  scheduleRead();
}

function onSubmit() {
  const text = formatFormData();
  output.value = text;
  Notification.open({
    type: "success",
    title: "表单已提交",
    content: text,
    duration: 3000,
  });
}

function onReset() {
  scheduleRead();
}

function onChange() {
  scheduleRead();
}

onMounted(scheduleRead);
</script>

<style scoped>
.switch-form-demo {
  margin: 16px 0;
  padding: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.switch-form-demo__form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.switch-form-demo__fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.switch-form-demo__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.switch-form-demo__output {
  margin-top: 16px;
}

.switch-form-demo__output-title {
  margin-bottom: 6px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.switch-form-demo__output pre {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  font-size: 13px;
  line-height: 1.5;
  overflow: auto;
  white-space: pre-wrap;
}
</style>
