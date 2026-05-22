<template>
  <view>
    <view class="card">
      <text class="tab-title">🔬 爆款拆解</text>
      <text class="tab-desc">分析一篇爆款笔记的标题、结构、情绪和成功因素</text>

      <view class="field">
        <text class="label">粘贴爆款笔记内容 *</text>
        <textarea v-model="content" class="input-field textarea" placeholder="粘贴一篇你看到的爆款笔记，AI 将分析它为什么能火..." />
      </view>

      <button
        :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !content.trim()"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'deconstruct' ? 'AI 正在分析...' : '🔬 开始拆解' }}
      </button>
    </view>

    <ResultCard
      :result="result"
      :loading="shared.loading.value === 'deconstruct'"
      empty-text="粘贴一篇爆款笔记，AI 将深度分析其成功秘诀"
    />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import ResultCard from '../shared/ResultCard.vue';

const props = defineProps({
  shared: { type: Object, required: true },
});

const content = ref('');
const result = ref('');

function handleRun() {
  if (!content.value.trim()) {
    props.shared.toast.warning('请粘贴需要拆解的爆款笔记内容');
    return;
  }

  const abortController = new AbortController();
  let timedOut = false;
  let timeoutId;
  const resetTimeout = () => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      timedOut = true;
      abortController.abort();
      props.shared.setError('生成超时（60秒无新内容），内容已保留，点击重试继续');
    }, 60000);
  };

  const run = () => {
    props.shared.setError('');
    props.shared.setLoading('deconstruct');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    resetTimeout();

    api.stream.deconstruct({
      content: content.value.trim(),
    }, {
      onToken: (token) => {
        text += token;
        result.value = text;
        resetTimeout();
      },
      signal: abortController.signal,
    }).then(() => {
      props.shared.retryRef.value = null;
      api.getMe().then(d => props.shared.setUser(d.user)).catch(() => {});
    }).catch((err) => {
      if (err.name === 'AbortError') {
        if (!timedOut) props.shared.setError('连接中断，内容已保留，点击重试继续');
      } else if (err.code === 'NO_CREDITS') {
        props.shared.retryRef.value = null;
        if (err.isGuest) props.shared.setError('试用次数已用完，免费注册后继续使用');
        else uni.switchTab({ url: '/pages/pricing/index' });
      } else if (err.message?.includes('NetworkError') || err.message?.includes('Failed to fetch')) {
        props.shared.setError('网络连接中断，内容已保留，点击重试继续');
      } else {
        props.shared.setError(err.message || err.error || '请求失败');
      }
    }).finally(() => {
      clearTimeout(timeoutId);
      props.shared.setLoading('');
    });
  };
  run();
}

defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 32rpx; }

.field { margin-bottom: 24rpx; }
.label { font-size: 24rpx; font-weight: 500; color: #374151; display: block; margin-bottom: 8rpx; }

.textarea { height: 320rpx; resize: none; }

.submit-btn {
  width: 100%;
  background: #FF2442;
  color: #fff;
  font-size: 28rpx;
  font-weight: 500;
  padding: 28rpx;
  border-radius: 16rpx;
  border: none;
}
.btn-disabled { opacity: 0.5; }
</style>
