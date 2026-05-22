<template>
  <view>
    <view class="card">
      <text class="tab-title">🛡️ 合规审核</text>
      <text class="tab-desc">本地词库即时扫描 + AI深度语义审核</text>
      <view class="field">
        <textarea v-model="content" class="input-field textarea" placeholder="粘贴你的笔记，AI 检测敏感词和违规风险..." />
      </view>

      <!-- Local scan result -->
      <view v-if="content.trim() && !localResult.summary.isSafe" class="local-warn">
        <text>⚡ 本地词库检测：{{ localResult.summary.total }} 处可疑（{{ localResult.summary.highCount }} 高风险 / {{ localResult.summary.mediumCount }} 中风险）</text>
        <view class="local-words">
          <text v-for="(m, i) in localResult.matches.slice(0, 8)" :key="i" class="local-word">{{ m.word }}</text>
          <text v-if="localResult.matches.length > 8" class="more-hint">+{{ localResult.matches.length - 8 }}更多</text>
        </view>
      </view>
      <view v-else-if="content.trim()" class="local-safe">
        <text>✅ 本地词库检测通过，未发现敏感词</text>
      </view>

      <button :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !content.trim()" @tap="handleRun">
        {{ shared.loading.value === 'sensitive' ? 'AI 深度检测中...' : '🛡️ AI 深度审核' }}
      </button>
      <text class="hint">本地词库即时扫描 + AI深度语义审核，双重保障</text>
    </view>
    <ResultCard :result="result" :loading="shared.loading.value === 'sensitive'" empty-text="AI 深度审核：敏感词、违规广告、平台禁忌" />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { api } from '../../../api/endpoints';
import { scanSensitive, getScanSummary } from '../../../utils/sensitiveWords';
import ResultCard from '../shared/ResultCard.vue';
const props = defineProps({ shared: Object });
const content = ref('');
const result = ref('');

const localResult = computed(() => {
  const matches = scanSensitive(content.value);
  return { matches, summary: getScanSummary(matches) };
});

async function handleRun() {
  if (!content.value.trim()) return;
  props.shared.setLoading('sensitive');
  try {
    const d = await api.checkSensitive({ content: content.value });
    result.value = d.content;
  } catch (err) { props.shared.setError(err.message); }
  finally { props.shared.setLoading(''); }
}
defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 24rpx; }
.field { margin-bottom: 24rpx; }
.textarea { height: 240rpx; resize: none; }
.hint { font-size: 18rpx; color: #9ca3af; display: block; margin-top: 8rpx; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; margin-top: 24rpx; }
.btn-disabled { opacity: 0.5; }

.local-warn { background: #fffbeb; border: 1px solid #fde68a; border-radius: 16rpx; padding: 16rpx 24rpx; font-size: 22rpx; color: #92400e; margin-bottom: 16rpx; }
.local-words { display: flex; flex-wrap: wrap; gap: 8rpx; margin-top: 12rpx; }
.local-word { font-size: 18rpx; background: #fff; color: #ef4444; padding: 4rpx 12rpx; border-radius: 8rpx; border: 1px solid #fecaca; }
.more-hint { font-size: 18rpx; color: #9ca3af; }
.local-safe { font-size: 22rpx; color: #16a34a; margin-bottom: 16rpx; }
</style>
