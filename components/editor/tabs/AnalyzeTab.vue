<template>
  <view>
    <view class="card">
      <text class="tab-title">📊 内容分析</text>
      <view class="field">
        <textarea v-model="content" class="input-field textarea" placeholder="粘贴一篇笔记，AI 分析爆款潜力和改进点..." />
      </view>
      <button :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !content.trim()" @tap="handleRun">
        {{ shared.loading.value === 'analyze' ? '分析中...' : '📊 分析爆款潜力' }}
      </button>
    </view>
    <ResultCard :result="result" :loading="shared.loading.value === 'analyze'" empty-text="粘贴笔记内容，AI 给你评分 + 改进建议"
      :schedule-title="content" />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import ResultCard from '../shared/ResultCard.vue';
const props = defineProps({ shared: Object });
const content = ref('');
const result = ref('');
function handleRun() {
  if (!content.value.trim()) return;
  const abortController = new AbortController();
  const run = () => {
    props.shared.setError(''); props.shared.setLoading('analyze');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    api.stream.analyze({ content: content.value.trim() }, {
      onToken: (t) => { text += t; result.value = text; },
      signal: abortController.signal,
    }).then(() => { props.shared.retryRef.value = null; api.getMe().then(d => props.shared.setUser(d.user)).catch(()=>{}); })
    .catch((err) => {
      if (err.name === 'AbortError') props.shared.setError('连接中断，内容已保留，点击重试继续');
      else if (err.code === 'NO_CREDITS') { props.shared.retryRef.value = null; if (err.isGuest) props.shared.setError('试用次数已用完'); else uni.switchTab({ url: '/pages/pricing/index' }); }
      else props.shared.setError(err.message || '请求失败');
    }).finally(() => props.shared.setLoading(''));
  };
  run();
}
defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; margin-bottom: 24rpx; }
.field { margin-bottom: 24rpx; }
.textarea { height: 320rpx; resize: none; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
</style>
