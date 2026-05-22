<script setup>
import { ref } from 'vue';
import { useToastStore } from '../../../stores/toast';
import { copyText } from '../../../utils/clipboard';
import { api } from '../../../api/endpoints';

const props = defineProps({
  title: { type: String, default: '' },
  content: { type: String, default: '' },
  type: { type: String, default: 'note' },
});

const emit = defineEmits(['saved']);

const show = ref(false);
const name = ref((props.title || '').slice(0, 30));
const saving = ref(false);
const toast = useToastStore();

async function handleSave() {
  if (!name.value.trim()) return;
  saving.value = true;
  try {
    await api.createTemplate({ name: name.value.trim(), content: props.content, category: '自定义' });
    show.value = false;
    toast.success('已保存为自定义模板');
    emit('saved');
  } catch (err) {
    toast.error(err.message || '保存失败');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <text v-if="!show" class="btn-save" @tap="show = true">📋 存模板</text>
  <view v-else class="save-row">
    <input
      v-model="name"
      class="save-input"
      placeholder="模板名称"
      @confirm="handleSave"
    />
    <text class="save-confirm" @tap="handleSave">{{ saving ? '...' : '✓' }}</text>
    <text class="save-cancel" @tap="show = false">✕</text>
  </view>
</template>

<style scoped>
.btn-save {
  font-size: 22rpx;
  color: #9ca3af;
  white-space: nowrap;
}

.save-row {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.save-input {
  font-size: 22rpx;
  border: 1px solid #e5e7eb;
  border-radius: 8rpx;
  padding: 4rpx 8rpx;
  width: 160rpx;
}

.save-confirm {
  font-size: 22rpx;
  background-color: #FF2442;
  color: #fff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.save-cancel {
  font-size: 22rpx;
  color: #9ca3af;
}
</style>
