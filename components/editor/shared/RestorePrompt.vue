<script setup>
defineProps({
  onRestore: { type: Function, default: null },
  onDismiss: { type: Function, default: null },
});
</script>

<template>
  <view class="restore-banner">
    <text class="restore-text">📝 检测到未保存的草稿</text>
    <view class="restore-actions">
      <text class="restore-btn" @tap="onRestore">恢复</text>
      <text class="restore-ignore" @tap="onDismiss">忽略</text>
    </view>
  </view>
</template>

<style scoped>
.restore-banner {
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 16rpx;
  padding: 16rpx 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.restore-text {
  font-size: 26rpx;
  color: #2563eb;
}

.restore-actions {
  display: flex;
  gap: 16rpx;
}

.restore-btn {
  font-size: 22rpx;
  background-color: #3b82f6;
  color: #fff;
  padding: 8rpx 24rpx;
  border-radius: 8rpx;
  font-weight: 500;
}

.restore-ignore {
  font-size: 22rpx;
  color: #60a5fa;
}
</style>
