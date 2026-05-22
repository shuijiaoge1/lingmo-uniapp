import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { api } from '../api/endpoints';

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null);
  const loading = ref(true);
  const guestLimit = ref(false);
  const errorMsg = ref('');

  const token = computed(() => uni.getStorageSync('token') || '');
  const isGuest = computed(() => {
    const u = user.value;
    return u ? u.role === 'guest' : true;
  });
  const isLoggedIn = computed(() => {
    const u = user.value;
    return u && u.role !== 'guest';
  });
  const credits = computed(() => {
    const u = user.value;
    return u ? (u.credits || 0) : 0;
  });

  async function doGuest() {
    try {
      const data = await api.guest();
      uni.setStorageSync('token', data.token);
      user.value = data.user;
    } catch (err) {
      if (err.code === 'GUEST_LIMIT') {
        guestLimit.value = true;
      } else {
        errorMsg.value = err.message || err.error || '网络异常，请刷新重试';
      }
    }
  }

  async function initAuth() {
    const storedToken = uni.getStorageSync('token');
    if (storedToken) {
      try {
        const data = await api.getMe();
        user.value = data.user;
      } catch (e) {
        uni.removeStorageSync('token');
        await doGuest();
      } finally {
        loading.value = false;
      }
    } else {
      await doGuest();
      loading.value = false;
    }
  }

  function loginUser(newToken, userData) {
    uni.setStorageSync('token', newToken);
    user.value = userData;
    guestLimit.value = false;
    errorMsg.value = '';
  }

  async function logoutUser() {
    uni.removeStorageSync('token');
    uni.removeStorageSync('onboarding_done');
    await doGuest();
  }

  function setUser(userData) {
    user.value = userData;
  }

  return {
    user,
    token,
    isGuest,
    isLoggedIn,
    credits,
    loading,
    guestLimit,
    errorMsg,
    initAuth,
    login: loginUser,
    logout: logoutUser,
    setUser,
  };
});
