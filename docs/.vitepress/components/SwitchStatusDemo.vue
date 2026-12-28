<template>
  <div class="switch-status-demo">
    <div class="switch-status-demo__row">
      <dv-switch :checked="enabled" value="1" @dv-change="onChange">启用通知</dv-switch>
      <span class="switch-status-demo__status" aria-live="polite">
        {{ enabled ? "已开启" : "已关闭" }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

interface SwitchChangeDetail {
  checked: boolean;
}

const enabled = ref(false);

/** 同步开关状态，外部状态文案随之更新 */
function onChange(event: Event) {
  const detail = (event as CustomEvent<SwitchChangeDetail>).detail;
  enabled.value = detail.checked;
}
</script>

<style scoped>
.switch-status-demo {
  margin: 16px 0;
  padding: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.switch-status-demo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.switch-status-demo__status {
  font-size: 13px;
  color: var(--vp-c-text-2);
}
</style>
