<template>
  <view v-if="visible" class="modal-overlay" @tap="$emit('close')">
    <view class="modal-content" @tap.stop>
      <text class="modal-close" @tap="$emit('close')">✕</text>
      <text class="modal-title">注册</text>
      <text class="modal-desc">创建你的灵墨AI 账号</text>

      <view v-if="error" class="err-msg">{{ error }}</view>

      <view class="field">
        <text class="field-label">昵称</text>
        <input v-model="name" class="input-field" placeholder="你的昵称..." />
      </view>
      <view class="field">
        <text class="field-label">邮箱</text>
        <input v-model="email" class="input-field" type="text" placeholder="输入邮箱..." />
      </view>
      <view class="field">
        <text class="field-label">密码</text>
        <input v-model="password" class="input-field" type="password" placeholder="至少 6 位..." />
      </view>
      <view class="field">
        <text class="field-label">确认密码</text>
        <input v-model="confirm" class="input-field" type="password" placeholder="再次输入密码..." />
      </view>

      <button
        :class="['btn-submit', (loading || !email.trim() || !password.trim() || !name.trim()) ? 'btn-disabled' : '']"
        :disabled="loading || !email.trim() || !password.trim() || !name.trim()"
        @tap="handleRegister"
      >{{ loading ? '注册中...' : '注册' }}</button>

      <view class="modal-footer">
        <text class="link" @tap="goLogin">已有账号？去登录</text>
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

const name = ref('');
const email = ref('');
const password = ref('');
const confirm = ref('');
const loading = ref(false);
const error = ref('');

async function handleRegister() {
  if (!name.value.trim() || !email.value.trim() || !password.value.trim()) return;
  if (password.value !== confirm.value) { error.value = '两次密码不一致'; return; }
  loading.value = true;
  error.value = '';
  try {
    await authStore.register(name.value.trim(), email.value.trim(), password.value.trim());
    toast.success('注册成功');
    name.value = ''; email.value = ''; password.value = ''; confirm.value = '';
  } catch (err) { error.value = err.message || '注册失败'; }
  finally { loading.value = false; }
}

function goLogin() {
  uni.navigateTo({ url: '/pages/login/index' });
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
