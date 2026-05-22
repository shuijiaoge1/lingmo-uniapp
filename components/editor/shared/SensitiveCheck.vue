<template>
  <view v-if="hasMatches" class="sensitive-wrap">
    <view class="sensitive-header" @tap="toggle">
      <text :class="isRisky ? 'text-red' : 'text-amber'">合规检测</text>
      <text :class="isRisky ? 'badge badge-red' : 'badge badge-amber'">
        {{ matchCount }} {{ isRisky ? '处风险' : '处注意' }}
      </text>
      <text class="arrow">{{ show ? '展开' : '收起' }}</text>
    </view>

    <view v-if="show" class="sensitive-detail">
      <view class="category-tags">
        <text
          v-for="cat in categoryKeys"
          :key="cat"
          class="cat-tag"
          :class="getCatClass(cat)"
        >
          {{ getCatLabel(cat) }} x{{ summary.byCategory[cat] }}
        </text>
      </view>
      <view class="matches-list">
        <view v-for="(m, i) in matches" :key="i" class="match-item">
          <text :class="m.severity === 'high' ? 'text-red' : 'text-amber'">"{{ m.word }}"</text>
          <text class="arrow-text">-></text>
          <text class="reason-text">{{ m.reason }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue';
import { scanSensitive, getScanSummary, CATEGORIES } from '../../../utils/sensitiveWords';

const props = defineProps({
  text: { type: String, default: '' },
});

const show = ref(false);

const result = computed(() => {
  if (!props.text) return { matches: [], summary: { isSafe: true, isRisky: false, total: 0, byCategory: {} } };
  const m = scanSensitive(props.text);
  return { matches: m, summary: getScanSummary(m) };
});

const matches = computed(() => result.value.matches);
const summary = computed(() => result.value.summary);
const hasMatches = computed(() => props.text && !summary.value.isSafe);
const isRisky = computed(() => summary.value.isRisky);
const matchCount = computed(() => summary.value.total);
const categoryKeys = computed(() => Object.keys(summary.value.byCategory || {}));

function getCatClass(cat) {
  const c = CATEGORIES[cat];
  return c && c.severity === 'high' ? 'cat-high' : 'cat-amber';
}

function getCatLabel(cat) {
  const c = CATEGORIES[cat];
  return c ? c.label : cat;
}

function toggle() {
  show.value = !show.value;
}
</script>

<style scoped>
.sensitive-wrap {
  margin-top: 24rpx;
  padding-top: 24rpx;
  border-top: 1px solid #f3f4f6;
}

.sensitive-header {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 22rpx;
  font-weight: 500;
}

.text-red { color: #ef4444; }
.text-amber { color: #f59e0b; }

.badge {
  font-size: 18rpx;
  padding: 2rpx 8rpx;
  border-radius: 6rpx;
}

.badge-red { background-color: #fef2f2; color: #dc2626; }
.badge-amber { background-color: #fffbeb; color: #d97706; }

.arrow {
  font-size: 20rpx;
  color: #d1d5db;
}

.sensitive-detail {
  margin-top: 16rpx;
}

.category-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.cat-tag {
  font-size: 18rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.cat-high { background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
.cat-amber { background-color: #fffbeb; color: #d97706; border: 1px solid #fde68a; }

.matches-list {
  max-height: 400rpx;
  overflow-y: auto;
}

.match-item {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  font-size: 22rpx;
  background-color: #f9fafb;
  border-radius: 8rpx;
  padding: 12rpx 16rpx;
  margin-bottom: 8rpx;
}

.arrow-text { color: #9ca3af; flex-shrink: 0; }
.reason-text { color: #6b7280; }
</style>
