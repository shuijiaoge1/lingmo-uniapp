<template>
  <view class="card">
    <text class="tab-title">💡 标题优化</text>
    <text class="tab-desc">输入原标题，AI 生成多个优化版本</text>
    <view class="field">
      <textarea v-model="content" class="input-field textarea" placeholder="输入原标题，AI 生成多个优化版本..." />
    </view>
    <button :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
      :disabled="shared.loading.value || !content.trim()" @tap="handleRun">
      {{ shared.loading.value === 'title' ? '优化中...' : '✍️ 优化标题' }}
    </button>
    <view v-if="results.length" class="results-list">
      <view v-for="(t, i) in results" :key="i" class="result-item">
        <text class="result-num">{{ i + 1 }}.</text>
        <text class="result-title">{{ t }}</text>
        <text class="copy-btn" @tap="copyText(t)">复制</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import { copyText } from '../../../utils/clipboard';
const props = defineProps({ shared: Object });
const content = ref('');
const results = ref([]);
async function handleRun() {
  if (!content.value.trim()) return;
  props.shared.setLoading('title');
  try {
    const d = await api.optimizeTitle({ title: content.value.trim() });
    results.value = d.titles || [];
  } catch (err) { props.shared.setError(err.message); }
  finally { props.shared.setLoading(''); }
}
defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 24rpx; }
.field { margin-bottom: 24rpx; }
.textarea { height: 160rpx; resize: none; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
.results-list { margin-top: 24rpx; }
.result-item { display: flex; align-items: flex-start; gap: 12rpx; padding: 16rpx 0; border-bottom: 1px solid #f3f4f6; }
.result-num { font-size: 26rpx; font-weight: 600; color: #FF2442; flex-shrink: 0; }
.result-title { flex: 1; font-size: 26rpx; line-height: 1.6; }
.copy-btn { font-size: 22rpx; color: #FF2442; flex-shrink: 0; }
</style>
