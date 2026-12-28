<template>
  <div class="switch-change-demo">
    <div class="switch-change-demo__controls">
      <dv-switch :checked="checked" value="1" @dv-change="onChange">启用通知</dv-switch>

      <label class="switch-change-demo__block">
        <input v-model="block" type="checkbox" />
        拦截切换（调用 preventDefault）
      </label>
    </div>

    <div class="switch-change-demo__output">
      <div class="switch-change-demo__output-title">事件日志</div>
      <pre>{{ log }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

interface SwitchChangeDetail {
  checked: boolean;
  value: string;
  originalEvent: Event;
}

const checked = ref(true);
const block = ref(false);
const log = ref("点击开关触发 dv-change");

/** 监听可取消的 dv-change，按是否 preventDefault 展示结果 */
function onChange(event: Event) {
  const detail = (event as CustomEvent<SwitchChangeDetail>).detail;

  if (block.value) {
    event.preventDefault();
    log.value = `dv-change: checked=${detail.checked}，value=${detail.value} → preventDefault()，已取消`;
    return;
  }

  checked.value = detail.checked;
  log.value = `dv-change: checked=${detail.checked}，value=${detail.value} → 已提交`;
}
</script>

<style scoped>
.switch-change-demo {
  margin: 16px 0;
  padding: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.switch-change-demo__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.switch-change-demo__block {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--vp-c-text-2);
  cursor: pointer;
}

.switch-change-demo__output {
  margin-top: 16px;
}

.switch-change-demo__output-title {
  margin-bottom: 6px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.switch-change-demo__output pre {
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
