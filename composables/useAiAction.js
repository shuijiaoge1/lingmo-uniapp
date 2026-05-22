import { ref } from 'vue';
import { useAuthStore } from '../stores/auth';
import { api } from '../api/endpoints';

export function useAiAction() {
  const authStore = useAuthStore();

  const error = ref('');
  const loading = ref('');
  const retryRef = ref(null);
  const abortRef = ref(null);
  const streamTextRef = ref('');

  function abort() {
    if (abortRef.value) {
      abortRef.value.abort();
      abortRef.value = null;
    }
  }

  async function doApi(action, onSuccess, opName) {
    error.value = '';
    loading.value = opName;
    retryRef.value = { fn: () => doApi(action, onSuccess, opName), isStream: false };
    try {
      const data = await action();
      retryRef.value = null;
      onSuccess(data);
      api.getMe().then(d => authStore.setUser(d.user)).catch(() => {});
    } catch (err) {
      if (err.code === 'NO_CREDITS') {
        retryRef.value = null;
        if (err.isGuest) {
          error.value = '试用次数已用完，免费注册后继续使用';
        } else {
          uni.switchTab({ url: '/pages/pricing/index' });
        }
      } else {
        error.value = err.message || err.error || '请求失败';
      }
    } finally {
      loading.value = '';
    }
  }

  async function doStreamApi(streamCall, setter, opName, initialValue = '') {
    error.value = '';
    loading.value = opName;
    setter(initialValue);
    streamTextRef.value = initialValue;

    const abortController = new AbortController();
    abortRef.value = abortController;

    retryRef.value = {
      fn: () => doStreamApi(streamCall, setter, opName, streamTextRef.value),
      isStream: true,
    };

    let timeoutId;
    let timedOut = false;

    const resetTimeout = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        timedOut = true;
        abortController.abort();
        error.value = '生成超时（60秒无新内容），内容已保留，点击重试继续';
      }, 60000);
    };
    resetTimeout();

    try {
      await streamCall({
        onToken: (token) => {
          streamTextRef.value += token;
          setter(streamTextRef.value);
          resetTimeout();
        },
        signal: abortController.signal,
      });
      retryRef.value = null;
      abortRef.value = null;
      api.getMe().then(d => authStore.setUser(d.user)).catch(() => {});
    } catch (err) {
      if (err.name === 'AbortError') {
        if (!timedOut) error.value = '连接中断，内容已保留，点击重试继续';
      } else if (err.code === 'NO_CREDITS') {
        retryRef.value = null;
        abortRef.value = null;
        if (err.isGuest) {
          error.value = '试用次数已用完，免费注册后继续使用';
        } else {
          uni.switchTab({ url: '/pages/pricing/index' });
        }
      } else if (err.message?.includes('NetworkError') || err.message?.includes('Failed to fetch')) {
        error.value = '网络连接中断，内容已保留，点击重试继续';
      } else {
        error.value = err.message || err.error || '请求失败';
      }
    } finally {
      clearTimeout(timeoutId);
      abortRef.value = null;
      loading.value = '';
    }
  }

  function retry() {
    if (retryRef.value) retryRef.value.fn();
  }

  return { error, loading, doApi, doStreamApi, retry, retryRef, abort };
}
