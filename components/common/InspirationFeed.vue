<template>
  <view class="feed-panel">
    <view class="feed-header">
      <text class="feed-title">💡 灵感素材</text>
      <text class="feed-refresh" @tap="refresh">🔄 换一批</text>
    </view>
    <view v-if="loading" class="feed-loading">
      <text>加载中...</text>
    </view>
    <view v-else class="feed-grid">
      <view
        v-for="(item, i) in items"
        :key="i"
        class="feed-chip"
        @tap="$emit('select', item)"
      >
        <text class="feed-keyword">{{ item.keyword || item.title || item }}</text>
        <text v-if="item.source" class="feed-source">{{ item.source }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../../api/endpoints';

defineEmits(['select']);

const items = ref([]);
const loading = ref(false);

const fallbackItems = [
  { keyword: '学生党平价护肤品推荐' },
  { keyword: '上班族一周穿搭不重样' },
  { keyword: '租房改造小预算大改变' },
  { keyword: '周末在家做一桌菜记录' },
  { keyword: '社恐人的面试准备技巧' },
  { keyword: '夏日防晒霜真实测评对比' },
];

async function refresh() {
  loading.value = true;
  try {
    const d = await api.getHotTopics();
    if (d.items?.length) {
      items.value = d.items.map(t => ({ keyword: t.title || t.keyword, source: '热门话题' }));
    } else {
      items.value = [...fallbackItems].sort(() => Math.random() - 0.5);
    }
  } catch (err) {
    items.value = [...fallbackItems].sort(() => Math.random() - 0.5);
  } finally {
    loading.value = false;
  }
}

onMounted(refresh);
</script>

<style scoped>
.feed-panel { background: #fff; border: 1px solid #f3f4f6; border-radius: 24rpx; padding: 32rpx; margin-bottom: 24rpx; }
.feed-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.feed-title { font-size: 26rpx; font-weight: 600; }
.feed-refresh { font-size: 22rpx; color: #FF2442; }
.feed-loading { text-align: center; padding: 32rpx; font-size: 22rpx; color: #9ca3af; }
.feed-grid { display: flex; flex-wrap: wrap; gap: 12rpx; }
.feed-chip { font-size: 22rpx; padding: 16rpx 24rpx; background: #f9fafb; border: 1px solid #f3f4f6; border-radius: 9999rpx; }
.feed-keyword { color: #374151; }
.feed-source { font-size: 18rpx; color: #9ca3af; margin-left: 8rpx; }
</style>
