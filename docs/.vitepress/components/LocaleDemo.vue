<template>
  <div class="locale-demo">
    <div class="locale-demo__toolbar">
      <span class="locale-demo__label">当前语言：</span>
      <button
        v-for="item in locales"
        :key="item.tag"
        type="button"
        class="locale-demo__btn"
        :class="{ 'locale-demo__btn--active': active === item.tag }"
        @click="active = item.tag">
        {{ item.label }}
      </button>
      <button type="button" class="locale-demo__btn" @click="demoKey++">重置标签</button>
    </div>

    <div class="locale-demo__stage" :lang="active">
      <div :key="demoKey" class="locale-demo__content">
        <div class="locale-demo__tags">
          <dv-tag closable>标签</dv-tag>
          <dv-tag closable color="blue">Tag</dv-tag>
          <dv-tag closable color="green">タグ</dv-tag>
        </div>
        <dv-notification type="info" title="通知标题"></dv-notification>
      </div>
    </div>

    <p class="locale-demo__hint">
      悬停标签或通知卡片的关闭按钮查看提示；当前标签关闭按钮
      <code>aria-label</code> 为 <code>{{ closeLabel }}</code>，通知关闭按钮为
      <code>{{ notificationCloseLabel }}</code>。
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { t } from "../../../src/index";

const locales = [
  { tag: "zh-CN", label: "中文" },
  { tag: "en-US", label: "English" },
  { tag: "ja-JP", label: "日本語" },
] as const;

const active = ref<(typeof locales)[number]["tag"]>("zh-CN");
const demoKey = ref(0);
const closeLabel = computed(() => t(active.value, "tag.remove"));
const notificationCloseLabel = computed(() => t(active.value, "notification.close"));
</script>

<style scoped>
.locale-demo {
  margin: 16px 0;
  padding: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.locale-demo__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.locale-demo__label {
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.locale-demo__btn {
  padding: 4px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  cursor: pointer;
}

.locale-demo__btn--active {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.locale-demo__stage {
  padding: 12px;
  border-radius: 6px;
  background: var(--vp-c-bg);
}

.locale-demo__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.locale-demo__tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.locale-demo__hint {
  margin: 10px 0 0;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
</style>
