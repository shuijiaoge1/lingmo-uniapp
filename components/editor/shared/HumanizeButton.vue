<script setup>
import { ref } from 'vue';
import { useToastStore } from '../../../stores/toast';
import { api } from '../../../api/endpoints';

const props = defineProps({
  content: { type: String, default: '' },
});

const emit = defineEmits(['done']);

const loading = ref(false);
const toast = useToastStore();

async function handleHumanize() {
  loading.value = true;
  let text = '';
  try {
    await api.stream.humanize({ content: props.content }, {
      onToken: (t) => { text += t; },
    });
    emit('done', text);
    toast.success('已去AI味，更像真人写的了');
  } catch (err) {
    toast.error(err.message || '去AI味失败');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <text
    :class="loading ? 'humanize-loading' : 'humanize-btn'"
    @tap="!loading && handleHumanize()"
  >
    {{ loading ? '润色中...' : '✨ 去AI味' }}
  </text>
</template>

<style scoped>
.humanize-btn {
  font-size: 22rpx;
  color: #f59e0b;
  font-weight: 500;
  white-space: nowrap;
}

.humanize-loading {
  font-size: 22rpx;
  color: #d97706;
  white-space: nowrap;
}
</style>
