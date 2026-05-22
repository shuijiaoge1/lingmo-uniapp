<script setup>
import { ref } from 'vue';
import { useToastStore } from '../../../stores/toast';
import { api } from '../../../api/endpoints';

const props = defineProps({
  title: { type: String, default: '' },
  content: { type: String, default: '' },
  type: { type: String, default: 'note' },
});

const starred = ref(false);
const toast = useToastStore();

async function handleStar() {
  try {
    await api.addFavorite({
      title: (props.title || '').slice(0, 100),
      content: props.content,
      type: props.type || 'note',
    });
    starred.value = true;
    toast.success('已收藏 ⭐');
  } catch (err) {
    toast.error(err.message || '收藏失败');
  }
}
</script>

<template>
  <text v-if="starred" class="starred">⭐ 已收藏</text>
  <text v-else class="star-btn" @tap="handleStar">☆ 收藏</text>
</template>

<style scoped>
.starred {
  font-size: 22rpx;
  color: #f59e0b;
  white-space: nowrap;
}

.star-btn {
  font-size: 22rpx;
  color: #9ca3af;
  white-space: nowrap;
}
</style>
