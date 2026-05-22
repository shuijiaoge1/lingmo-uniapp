<template>
  <view>
    <view class="card">
      <text class="tab-title">🔄 AI 改写</text>
      <text class="tab-desc">将你的内容用新的风格重新表达，保持原意但焕然一新</text>

      <view class="field">
        <text class="label">原始内容 *</text>
        <textarea v-model="content" class="input-field textarea" placeholder="粘贴需要改写的内容..." />
      </view>

      <view class="field">
        <text class="label">改写风格</text>
        <view class="chips">
          <text
            v-for="s in REWRITE_STYLES"
            :key="s.id"
            :class="['chip', rewriteStyle === s.id ? 'chip-active' : '']"
            @tap="rewriteStyle = s.id"
          >
            {{ s.label }}
          </text>
        </view>
      </view>

      <button
        :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !content.trim()"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'rewrite' ? 'AI 正在改写...' : '🔄 开始改写' }}
      </button>
    </view>

    <ResultCard
      :result="result"
      :loading="shared.loading.value === 'rewrite'"
      :schedule-title="extractTitle(content)"
      empty-text="粘贴内容并选择风格，AI 将以新风格重写"
      @humanize="onHumanize"
    />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import { REWRITE_STYLES, extractTitle } from '../shared/utils';
import ResultCard from '../shared/ResultCard.vue';

const props = defineProps({
  shared: { type: Object, required: true },
});

const content = ref('');
const rewriteStyle = ref('全新视角');
const result = ref('');

function handleRun() {
  if (!content.value.trim()) {
    props.shared.toast.warning('请输入需要改写的内容');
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
    props.shared.setLoading('rewrite');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    resetTimeout();

    api.stream.rewrite({
      content: content.value.trim(),
      style: rewriteStyle.value,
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

function onHumanize(newText) {
  result.value = newText;
}

defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 32rpx; }

.field { margin-bottom: 24rpx; }
.label { font-size: 24rpx; font-weight: 500; color: #374151; display: block; margin-bottom: 8rpx; }

.textarea { height: 240rpx; resize: none; }

.chips { display: flex; flex-wrap: wrap; gap: 12rpx; }
.chip {
  font-size: 22rpx;
  padding: 12rpx 20rpx;
  border-radius: 9999rpx;
  background: #f3f4f6;
  color: #6b7280;
}
.chip-active { background: #FF2442; color: #fff; }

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
