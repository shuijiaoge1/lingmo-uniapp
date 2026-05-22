<template>
  <view>
    <view class="card">
      <text class="tab-title">🧬 克隆改写</text>
      <text class="tab-desc">保留结构，将内容100%改写为原创</text>
      <view class="field">
        <textarea v-model="content" class="input-field textarea" placeholder="粘贴一篇你喜欢的笔记，AI 保留结构、重写全部内容..." />
      </view>
      <text v-if="content.length < 50" class="hint">至少输入50字</text>
      <button :class="['submit-btn', (shared.loading.value || content.length < 50) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || content.length < 50" @tap="handleRun">
        {{ shared.loading.value === 'clone' ? '克隆中...' : '🧬 克隆改写' }}
      </button>
    </view>
    <ResultCard :result="result" :loading="shared.loading.value === 'clone'" empty-text="粘贴一篇参考笔记（50字以上），AI克隆结构+改写内容" />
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
  if (content.value.length < 50) return;
  const abortController = new AbortController();
  const run = () => {
    props.shared.setError(''); props.shared.setLoading('clone');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    api.stream.cloneRewrite({ content: content.value.trim() }, {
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
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 24rpx; }
.field { margin-bottom: 24rpx; }
.textarea { height: 200rpx; resize: none; }
.hint { font-size: 22rpx; color: #f59e0b; display: block; margin-bottom: 16rpx; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
</style>
