<template>
  <view class="register-page">
    <view class="register-container">
      <!-- Header -->
      <view class="text-center mb-8">
        <text class="text-3xl font-bold text-xhs">灵墨AI</text>
        <text class="block text-gray mt-2">注册送3次免费使用，数据永久保存</text>
      </view>

      <view class="card">
        <text class="text-xl font-semibold mb-6 text-center block">免费注册</text>

        <view v-if="errorMsg" class="error-banner">
          {{ errorMsg }}
        </view>

        <form @submit.prevent="handleRegister">
          <view class="form-group">
            <text class="form-label">邮箱</text>
            <input
              v-model="email"
              type="text"
              class="input-field"
              placeholder="your@email.com"
            />
          </view>

          <view class="form-group">
            <text class="form-label">昵称（选填）</text>
            <input
              v-model="name"
              type="text"
              class="input-field"
              placeholder="怎么称呼你？"
            />
          </view>

          <view class="form-group">
            <text class="form-label">密码</text>
            <view class="password-wrap">
              <input
                v-model="password"
                :type="showPwd ? 'text' : 'password'"
                class="input-field"
                placeholder="至少6位"
              />
              <text class="pwd-toggle" @tap="showPwd = !showPwd">
                {{ showPwd ? '隐藏' : '显示' }}
              </text>
            </view>
          </view>

          <view class="form-group">
            <text class="form-label">确认密码</text>
            <input
              v-model="confirmPwd"
              :type="showPwd ? 'text' : 'password'"
              :class="['input-field', confirmPwd && password !== confirmPwd ? 'input-error' : '']"
              placeholder="再次输入密码"
            />
            <text v-if="confirmPwd && password !== confirmPwd" class="error-hint">
              两次密码不一致
            </text>
          </view>

          <!-- Security Question Section -->
          <view class="security-section">
            <text class="text-xs text-muted mb-2 block">以下信息用于找回密码，请认真填写</text>

            <text class="form-label">密保问题</text>
            <picker
              :value="securityQuestionIndex"
              :range="questions"
              @change="onQuestionChange"
            >
              <view class="picker-field">
                {{ questions[securityQuestionIndex] }}
              </view>
            </picker>

            <text class="form-label mt-4">密保答案</text>
            <input
              v-model="securityAnswer"
              type="text"
              class="input-field"
              placeholder="输入你的答案"
            />
          </view>

          <button
            class="btn-primary w-full"
            :disabled="submitting"
            @tap="handleRegister"
          >
            {{ submitting ? '注册中...' : '免费注册 · 送3次使用' }}
          </button>
        </form>

        <text class="block text-center text-sm text-gray mt-4">
          已有账号？
          <text class="text-xhs font-medium" @tap="goLogin">去登录</text>
        </text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../api/endpoints';
import { SECURITY_QUESTIONS } from '../../utils/constants';

const authStore = useAuthStore();
const questions = SECURITY_QUESTIONS;

const email = ref('');
const password = ref('');
const confirmPwd = ref('');
const name = ref('');
const securityQuestionIndex = ref(0);
const securityAnswer = ref('');
const errorMsg = ref('');
const submitting = ref(false);
const showPwd = ref(false);

function onQuestionChange(e) {
  securityQuestionIndex.value = e.detail.value;
}

async function handleRegister() {
  if (!email.value || !password.value || !securityAnswer.value) {
    errorMsg.value = '请填写所有必填字段';
    return;
  }
  if (password.value !== confirmPwd.value) {
    errorMsg.value = '两次密码不一致';
    return;
  }
  errorMsg.value = '';
  submitting.value = true;
  try {
    const data = await api.register({
      email: email.value,
      password: password.value,
      name: name.value,
      securityQuestion: questions[securityQuestionIndex.value],
      securityAnswer: securityAnswer.value,
    });
    authStore.login(data.token, data.user);
    uni.switchTab({ url: '/pages/index/index' });
  } catch (err) {
    if (err.code === 'IP_REGISTERED') {
      errorMsg.value = '该设备已注册过账号，请直接登录或使用其他设备注册';
    } else {
      errorMsg.value = err.message || '注册失败';
    }
  } finally {
    submitting.value = false;
  }
}

function goLogin() {
  uni.navigateTo({ url: '/pages/login/index' });
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  padding: 32rpx;
}

.register-container {
  width: 100%;
  max-width: 600rpx;
}

.form-group {
  margin-bottom: 32rpx;
}

.form-label {
  display: block;
  font-size: 24rpx;
  font-weight: 500;
  color: #374151;
  margin-bottom: 8rpx;
}

.password-wrap {
  position: relative;
}

.pwd-toggle {
  position: absolute;
  right: 24rpx;
  top: 50%;
  transform: translateY(-50%);
  font-size: 22rpx;
  color: #9ca3af;
}

.security-section {
  border-top: 1px solid #e5e7eb;
  padding-top: 24rpx;
  margin-bottom: 32rpx;
}

.picker-field {
  padding: 24rpx 32rpx;
  border: 1px solid #d1d5db;
  border-radius: 16rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  background-color: #ffffff;
  margin-bottom: 16rpx;
}

.input-error {
  border-color: #fca5a5 !important;
}

.error-hint {
  font-size: 20rpx;
  color: #ef4444;
  margin-top: 4rpx;
}

.error-banner {
  background-color: #fef2f2;
  color: #dc2626;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
  font-size: 24rpx;
}

.text-center { text-align: center; }
.block { display: block; }

.mb-2 { margin-bottom: 16rpx; }
.mb-6 { margin-bottom: 48rpx; }
.mb-8 { margin-bottom: 64rpx; }
.mt-2 { margin-top: 16rpx; }
.mt-4 { margin-top: 32rpx; }
</style>
