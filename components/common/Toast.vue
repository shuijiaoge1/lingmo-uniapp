<template>
  <view class="toast-container">
    <view
      v-for="toast in toasts"
      :key="toast.id"
      :class="['toast', `toast-${toast.type}`, toast.show ? 'toast-show' : 'toast-hide']"
      @tap="remove(toast.id)"
    >
      <text class="toast-icon">{{ iconMap[toast.type] }}</text>
      <text class="toast-text">{{ toast.message }}</text>
    </view>
  </view>
</template>

<script setup>
import { useToastStore } from '../../stores/toast';
import { storeToRefs } from 'pinia';

const toastStore = useToastStore();
const { toasts } = storeToRefs(toastStore);
const { remove } = toastStore;

const iconMap = {
  success: '✔',
  error: '✖',
  warning: '⚠',
  info: 'ℹ',
};
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: 80rpx;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 40rpx;
  border-radius: 16rpx;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  pointer-events: auto;
  transition: all 0.3s;
  max-width: 600rpx;
}

.toast-show {
  opacity: 1;
  transform: translateY(0);
}

.toast-hide {
  opacity: 0;
  transform: translateY(-20rpx);
}

.toast-success {
  background-color: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #166534;
}

.toast-error {
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.toast-warning {
  background-color: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
}

.toast-info {
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}

.toast-icon {
  font-size: 28rpx;
}

.toast-text {
  font-size: 26rpx;
  line-height: 1.5;
}
</style>
