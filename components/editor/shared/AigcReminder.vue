<script setup>
import { ref } from 'vue';

const dismissed = ref(false);
</script>

<template>
  <view v-if="!dismissed" class="aigc-banner">
    <text class="aigc-icon">⚠️</text>
    <text class="aigc-text">
      发布时请在小红书勾选 <text class="aigc-bold">"包含AI合成内容"</text>，这是2026年平台强制要求
    </text>
    <text class="aigc-close" @tap="dismissed = true">✕</text>
  </view>
</template>

<style scoped>
.aigc-banner {
  margin-top: 24rpx;
  padding-top: 24rpx;
  border-top: 1px solid #f3f4f6;
  display: flex;
  align-items: center;
  gap: 12rpx;
  font-size: 22rpx;
}

.aigc-icon { color: #d97706; }
.aigc-text { color: #6b7280; flex: 1; }
.aigc-bold { color: #d97706; font-weight: 600; }
.aigc-close { color: #d1d5db; flex-shrink: 0; }
</style>
