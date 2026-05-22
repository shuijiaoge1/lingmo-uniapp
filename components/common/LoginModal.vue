<template>
  <view v-if="visible" class="modal-overlay" @tap="$emit('close')">
    <view class="modal-content" @tap.stop>
      <text class="modal-close" @tap="$emit('close')">✕</text>
      <text class="modal-title">登录</text>
      <text class="modal-desc">登录你的灵墨AI 账号</text>

      <view v-if="error" class="err-msg">{{ error }}</view>

      <view class="field">
        <text class="field-label">邮箱</text>
        <input v-model="email" class="input-field" type="text" placeholder="输入邮箱..." />
      </view>
      <view class="field">
        <text class="field-label">密码</text>
        <input v-model="password" class="input-field" type="password" placeholder="输入密码..." />
      </view>

      <button
        :class="['btn-submit', (loading || !email.trim() || !password.trim()) ? 'btn-disabled' : '']"
        :disabled="loading || !email.trim() || !password.trim()"
        @tap="handleLogin"
      >{{ loading ? '登录中...' : '登录' }}</button>

      <view class="modal-footer">
        <text class="link" @tap="goRegister">没有账号？去注册</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { useToastStore } from '../../stores/toast';

defineProps({ visible: Boolean });
defineEmits(['close']);

const authStore = useAuthStore();
const toast = useToastStore();

const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

async function handleLogin() {
  if (!email.value.trim() || !password.value.trim()) return;
  loading.value = true;
  error.value = '';
  try {
    await authStore.login(email.value.trim(), password.value.trim());
    toast.success('登录成功');
    email.value = '';
    password.value = '';
  } catch (err) { error.value = err.message || '登录失败'; }
  finally { loading.value = false; }
}

function goRegister() {
  uni.navigateTo({ url: '/pages/register/index' });
}
</script>

<style scoped>
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 48rpx; }
.modal-content { background: #fff; border-radius: 32rpx; padding: 48rpx 32rpx; width: 100%; max-width: 560rpx; position: relative; }
.modal-close { position: absolute; top: 24rpx; right: 24rpx; font-size: 32rpx; color: #d1d5db; }
.modal-title { font-size: 32rpx; font-weight: 700; display: block; }
.modal-desc { font-size: 24rpx; color: #9ca3af; display: block; margin-top: 4rpx; margin-bottom: 32rpx; }
.err-msg { background: #fef2f2; color: #dc2626; font-size: 22rpx; padding: 16rpx 20rpx; border-radius: 12rpx; margin-bottom: 16rpx; }
.field { margin-bottom: 20rpx; }
.field-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 8rpx; }
.input-field { width: 100%; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12rpx; padding: 20rpx; font-size: 26rpx; box-sizing: border-box; }
.btn-submit { width: 100%; background: #FF2442; color: #fff; font-size: 26rpx; font-weight: 500; padding: 24rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
.modal-footer { text-align: center; margin-top: 20rpx; }
.link { font-size: 24rpx; color: #FF2442; }
</style>
