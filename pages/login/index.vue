<template>
  <view class="login-page">
    <view class="login-container">
      <!-- Header -->
      <view class="text-center mb-8">
        <text class="text-3xl font-bold text-xhs">灵墨AI</text>
        <text class="block text-gray mt-2">AI驱动的内容创作工具</text>
      </view>

      <view class="card">
        <!-- Login Form -->
        <template v-if="!forgotMode">
          <text class="text-xl font-semibold mb-6 text-center block">登录</text>

          <view v-if="errorMsg" class="error-banner">
            {{ errorMsg }}
          </view>

          <form @submit.prevent="handleLogin">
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

            <button
              class="btn-primary w-full"
              :disabled="submitting"
              @tap="handleLogin"
            >
              {{ submitting ? '登录中...' : '登录' }}
            </button>
          </form>

          <view class="form-footer">
            <text class="text-sm text-gray">
              还没有账号？
              <text class="text-xhs font-medium" @tap="goRegister">立即注册</text>
            </text>
            <text class="text-sm text-muted" @tap="startForgot">忘记密码？</text>
          </view>
        </template>

        <!-- Forgot Password -->
        <template v-else>
          <text class="text-xl font-semibold mb-6 text-center block">找回密码</text>

          <view
            v-if="forgotMsg"
            :class="['message-banner', forgotMsg.includes('成功') ? 'msg-success' : 'msg-error']"
          >
            {{ forgotMsg }}
          </view>

          <!-- Step 1: Enter email -->
          <template v-if="forgotStep === 1">
            <view class="form-group">
              <text class="form-label">请输入注册邮箱</text>
              <input
                v-model="email"
                type="text"
                class="input-field"
                placeholder="your@email.com"
              />
            </view>
            <button
              class="btn-primary w-full"
              :disabled="submitting"
              @tap="handleForgotVerify"
            >
              {{ submitting ? '验证中...' : '下一步' }}
            </button>
            <text class="block text-center text-sm text-muted mt-4" @tap="cancelForgot">
              返回登录
            </text>
          </template>

          <!-- Step 2: Answer question + new password -->
          <template v-else>
            <view class="question-box">
              <text class="text-sm text-gray">
                密保问题：<text class="font-medium">{{ forgotQuestion }}</text>
              </text>
            </view>
            <view class="form-group">
              <text class="form-label">密保答案</text>
              <input
                v-model="forgotAnswer"
                type="text"
                class="input-field"
                placeholder="输入你的答案"
              />
            </view>
            <view class="form-group">
              <text class="form-label">新密码</text>
              <input
                v-model="forgotNewPw"
                type="password"
                class="input-field"
                placeholder="至少6位"
              />
            </view>
            <button
              class="btn-primary w-full"
              :disabled="submitting"
              @tap="handleForgotReset"
            >
              {{ submitting ? '重置中...' : '重置密码' }}
            </button>
            <text class="block text-center text-sm text-muted mt-4" @tap="cancelForgot">
              返回登录
            </text>
          </template>
        </template>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../api/endpoints';

const authStore = useAuthStore();

const email = ref('');
const password = ref('');
const errorMsg = ref('');
const submitting = ref(false);
const showPwd = ref(false);

// Forgot password state
const forgotMode = ref(false);
const forgotStep = ref(1);
const forgotQuestion = ref('');
const forgotAnswer = ref('');
const forgotNewPw = ref('');
const forgotMsg = ref('');

async function handleLogin() {
  if (!email.value || !password.value) {
    errorMsg.value = '请输入邮箱和密码';
    return;
  }
  errorMsg.value = '';
  submitting.value = true;
  try {
    const data = await api.login({ email: email.value, password: password.value });
    authStore.login(data.token, data.user);
    uni.switchTab({ url: '/pages/index/index' });
  } catch (err) {
    errorMsg.value = err.message || '登录失败';
  } finally {
    submitting.value = false;
  }
}

function goRegister() {
  uni.navigateTo({ url: '/pages/register/index' });
}

function startForgot() {
  forgotMode.value = true;
  forgotStep.value = 1;
  forgotMsg.value = '';
}

function cancelForgot() {
  forgotMode.value = false;
  forgotStep.value = 1;
  forgotMsg.value = '';
}

async function handleForgotVerify() {
  if (!email.value) {
    forgotMsg.value = '请输入邮箱';
    return;
  }
  forgotMsg.value = '';
  submitting.value = true;
  try {
    const d = await api.forgotPasswordVerify(email.value);
    forgotQuestion.value = d.question;
    forgotStep.value = 2;
  } catch (err) {
    forgotMsg.value = err.message || '验证失败';
  } finally {
    submitting.value = false;
  }
}

async function handleForgotReset() {
  if (!forgotAnswer.value || !forgotNewPw.value) {
    forgotMsg.value = '请填写完整';
    return;
  }
  forgotMsg.value = '';
  submitting.value = true;
  try {
    await api.forgotPasswordReset({
      email: email.value,
      answer: forgotAnswer.value,
      newPassword: forgotNewPw.value,
    });
    forgotMsg.value = '密码重置成功！请返回登录';
    setTimeout(() => {
      forgotMode.value = false;
      forgotStep.value = 1;
      forgotMsg.value = '';
      forgotAnswer.value = '';
      forgotNewPw.value = '';
    }, 2000);
  } catch (err) {
    forgotMsg.value = err.message || '重置失败';
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  padding: 32rpx;
}

.login-container {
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

.form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 32rpx;
}

.error-banner {
  background-color: #fef2f2;
  color: #dc2626;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
  font-size: 24rpx;
}

.message-banner {
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
  font-size: 24rpx;
}

.msg-error {
  background-color: #fef2f2;
  color: #dc2626;
}

.msg-success {
  background-color: #f0fdf4;
  color: #16a34a;
}

.question-box {
  background-color: #f9fafb;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
}

.text-center { text-align: center; }
.block { display: block; }

.mt-2 { margin-top: 16rpx; }
.mt-4 { margin-top: 32rpx; }
.mb-6 { margin-bottom: 48rpx; }
.mb-8 { margin-bottom: 64rpx; }
</style>
