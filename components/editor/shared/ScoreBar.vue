<script setup>
import { computed } from 'vue';

const props = defineProps({
  text: { type: String, default: '' },
});

const hasEmoji = computed(() => (props.text.match(/[\p{Emoji}]/gu) || []).length);
const hasQuestion = computed(() => /[？?]/.test(props.text));
const hasCTA = computed(() => /(关注|点赞|收藏|评论|转发|试试|快去|赶紧|记得)/.test(props.text));
const hasStructure = computed(() => (props.text.match(/[#\-\*•\d+\.、]/g) || []).length);
const length = computed(() => props.text.length);

const titleScore = computed(() => Math.min(100, 40 + (hasEmoji.value > 0 ? 20 : 0) + (length.value > 20 ? 20 : length.value > 10 ? 10 : 0) + (hasQuestion.value ? 20 : 0)));
const structureScore = computed(() => Math.min(100, 30 + (hasStructure.value > 3 ? 40 : hasStructure.value > 1 ? 25 : 0) + (length.value > 200 ? 30 : length.value > 100 ? 15 : 0)));
const engagementScore = computed(() => Math.min(100, 20 + (hasQuestion.value ? 25 : 0) + (hasCTA.value ? 35 : 0) + (hasEmoji.value > 1 ? 20 : 0)));

const items = computed(() => [
  { label: '标题吸引力', score: titleScore.value, color: 'bar-pink' },
  { label: '结构完整度', score: structureScore.value, color: 'bar-blue' },
  { label: '互动引导', score: engagementScore.value, color: 'bar-amber' },
]);
</script>

<template>
  <view v-if="text" class="score-wrap">
    <text class="score-title">📊 内容评分</text>
    <view class="score-grid">
      <view v-for="item in items" :key="item.label" class="score-item">
        <view class="score-row">
          <text class="score-label">{{ item.label }}</text>
          <text class="score-value">{{ item.score }}</text>
        </view>
        <view class="score-bar-bg">
          <view :class="['score-bar-fill', item.color]" :style="{ width: item.score + '%' }" />
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.score-wrap {
  margin-top: 24rpx;
  padding-top: 24rpx;
  border-top: 1px solid #f3f4f6;
}

.score-title {
  font-size: 22rpx;
  color: #9ca3af;
  margin-bottom: 16rpx;
  display: block;
}

.score-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 24rpx;
}

.score-item {
  flex: 1;
}

.score-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4rpx;
}

.score-label {
  font-size: 18rpx;
  color: #6b7280;
}

.score-value {
  font-size: 18rpx;
  font-weight: 500;
  color: #374151;
}

.score-bar-bg {
  height: 12rpx;
  background-color: #f3f4f6;
  border-radius: 9999rpx;
  overflow: hidden;
}

.score-bar-fill {
  height: 100%;
  border-radius: 9999rpx;
  transition: width 0.3s;
}

.bar-pink { background-color: #ec4899; }
.bar-blue { background-color: #3b82f6; }
.bar-amber { background-color: #f59e0b; }
</style>
