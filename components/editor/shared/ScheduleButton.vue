<script setup>
import { ref } from 'vue';
import { useToastStore } from '../../../stores/toast';
import { api } from '../../../api/endpoints';

const props = defineProps({
  title: { type: String, default: '' },
  content: { type: String, default: '' },
});

const show = ref(false);
const date = ref('');
const time = ref('09:00');
const saving = ref(false);
const toast = useToastStore();

async function handleSchedule() {
  if (!date.value) {
    toast.warning('请选择日期');
    return;
  }
  saving.value = true;
  try {
    await api.createSchedule({
      title: (props.title || '').substring(0, 50),
      content: props.content,
      scheduledDate: date.value,
      scheduledTime: time.value,
    });
    show.value = false;
    toast.success('已添加到内容日历，到时间会提醒你～');
  } catch (err) {
    toast.error(err.message || '添加失败');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <text v-if="!show" class="btn-schedule" @tap="show = true">📅 定时</text>
  <view v-else class="schedule-row">
    <input type="date" v-model="date" class="schedule-input" />
    <input type="time" v-model="time" class="schedule-input-short" />
    <text class="schedule-confirm" @tap="handleSchedule">{{ saving ? '...' : '✓' }}</text>
    <text class="schedule-cancel" @tap="show = false">✕</text>
  </view>
</template>

<style scoped>
.btn-schedule {
  font-size: 22rpx;
  color: #9ca3af;
  white-space: nowrap;
}

.schedule-row {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.schedule-input {
  font-size: 22rpx;
  border: 1px solid #e5e7eb;
  border-radius: 8rpx;
  padding: 4rpx 8rpx;
  width: 200rpx;
}

.schedule-input-short {
  font-size: 22rpx;
  border: 1px solid #e5e7eb;
  border-radius: 8rpx;
  padding: 4rpx 8rpx;
  width: 120rpx;
}

.schedule-confirm {
  font-size: 22rpx;
  background-color: #FF2442;
  color: #fff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  white-space: nowrap;
}

.schedule-cancel {
  font-size: 22rpx;
  color: #9ca3af;
}
</style>
