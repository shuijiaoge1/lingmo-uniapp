<template>
  <view class="card">
    <text class="tab-title">🏷️ 生成标签</text>
    <view class="field">
      <textarea v-model="content" class="input-field textarea" placeholder="输入笔记内容，AI 生成合适的标签..." />
    </view>
    <button :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
      :disabled="shared.loading.value || !content.trim()" @tap="handleRun">
      {{ shared.loading.value === 'hashtag' ? '生成中...' : '🏷️ 生成标签' }}
    </button>
    <view v-if="results.length" class="results-wrap">
      <text v-for="(t, i) in results" :key="i" class="tag-chip" @tap="copyText('# ' + t)">#{{ t }}</text>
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
  props.shared.setLoading('hashtag');
  try {
    const d = await api.generateHashtags({ topic: content.value.trim() });
    results.value = d.hashtags || [];
  } catch (err) { props.shared.setError(err.message); }
  finally { props.shared.setLoading(''); }
}
defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; margin-bottom: 24rpx; }
.field { margin-bottom: 24rpx; }
.textarea { height: 160rpx; resize: none; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
.results-wrap { margin-top: 24rpx; display: flex; flex-wrap: wrap; gap: 12rpx; }
.tag-chip { font-size: 24rpx; padding: 12rpx 24rpx; background: rgba(255,36,66,0.05); color: #FF2442; border-radius: 12rpx; }
</style>
