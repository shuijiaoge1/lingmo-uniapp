<script setup>
defineProps({
  text: { type: String, default: 'AI 正在处理...' },
});
</script>

<template>
  <view class="spinner-wrap">
    <view class="spinner"></view>
    <text class="spinner-text">{{ text }}</text>
  </view>
</template>

<style scoped>
.spinner-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 128rpx 0;
}

.spinner {
  width: 48rpx;
  height: 48rpx;
  border: 4rpx solid #FF2442;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 24rpx;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.spinner-text {
  color: #9ca3af;
  font-size: 26rpx;
}
</style>
