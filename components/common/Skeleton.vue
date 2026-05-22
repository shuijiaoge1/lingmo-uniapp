<template>
  <view class="skeleton-wrap">
    <view v-if="type === 'card'" class="sk-card">
      <view class="sk-line w-60" />
      <view class="sk-line w-80" />
      <view class="sk-line w-40" />
    </view>
    <view v-else-if="type === 'list'" class="sk-list">
      <view v-for="i in count" :key="i" class="sk-item">
        <view class="sk-avatar" />
        <view class="sk-body">
          <view class="sk-line w-50" />
          <view class="sk-line w-90" />
        </view>
      </view>
    </view>
    <view v-else-if="type === 'result'" class="sk-result">
      <view class="sk-line w-70 sk-h-lg" />
      <view class="sk-line w-100" />
      <view class="sk-line w-100" />
      <view class="sk-line w-80" />
      <view class="sk-line w-60" />
    </view>
    <view v-else class="sk-card">
      <view class="sk-line w-60" />
      <view class="sk-line w-80" />
    </view>
  </view>
</template>

<script setup>
defineProps({
  type: { type: String, default: 'card' },
  count: { type: Number, default: 3 },
});
</script>

<style scoped>
.skeleton-wrap { padding: 16rpx 0; }
.sk-card { background: #fff; border-radius: 24rpx; padding: 32rpx; border: 1px solid #f3f4f6; }
.sk-list { display: flex; flex-direction: column; gap: 24rpx; }
.sk-item { display: flex; align-items: center; gap: 16rpx; }
.sk-avatar { width: 64rpx; height: 64rpx; border-radius: 50%; background: #e5e7eb; animation: sk-pulse 1.5s infinite; }
.sk-body { flex: 1; }
.sk-result { background: #fff; border-radius: 24rpx; padding: 32rpx; border: 1px solid #f3f4f6; display: flex; flex-direction: column; gap: 16rpx; }
.sk-line { height: 20rpx; border-radius: 6rpx; background: #e5e7eb; animation: sk-pulse 1.5s infinite; }
.sk-h-lg { height: 28rpx; }
.w-40 { width: 40%; }
.w-50 { width: 50%; }
.w-60 { width: 60%; }
.w-70 { width: 70%; }
.w-80 { width: 80%; }
.w-90 { width: 90%; }
.w-100 { width: 100%; }

@keyframes sk-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
