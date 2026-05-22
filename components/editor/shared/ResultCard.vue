<script setup>
import { ref, computed } from 'vue';
import { useToastStore } from '../../../stores/toast';
import { copyText } from '../../../utils/clipboard';
import FavoriteButton from './FavoriteButton.vue';
import HumanizeButton from './HumanizeButton.vue';
import SaveTemplateButton from './SaveTemplateButton.vue';
import ScheduleButton from './ScheduleButton.vue';
import LoadingSpinner from './LoadingSpinner.vue';
import ScoreBar from './ScoreBar.vue';
import SensitiveCheck from './SensitiveCheck.vue';
import AigcReminder from './AigcReminder.vue';

const props = defineProps({
  result: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  emptyText: { type: String, default: '输入主题后点击生成，AI将为你创作内容' },
  scheduleTitle: { type: String, default: '' },
});

const emit = defineEmits(['humanize']);

const toast = useToastStore();
const history = ref([]);
const future = ref([]);
const override = ref(null);

const displayText = computed(() => override.value || props.result);
const canUndo = computed(() => history.value.length > 0);
const canRedo = computed(() => future.value.length > 0);
const isModified = computed(() => !!override.value);

function pushVersion(newText) {
  history.value = [...history.value, override.value || props.result];
  future.value = [];
  override.value = newText;
  emit('humanize', newText);
}

function undo() {
  if (!canUndo.value) return;
  const prev = history.value[history.value.length - 1];
  history.value = history.value.slice(0, -1);
  future.value = [...future.value, override.value];
  override.value = prev === props.result ? null : prev;
}

function redo() {
  if (!canRedo.value) return;
  const next = future.value[future.value.length - 1];
  future.value = future.value.slice(0, -1);
  history.value = [...history.value, override.value || props.result];
  override.value = next;
}

function reset() {
  history.value = [];
  future.value = [];
  override.value = null;
}

function handleCopy() {
  copyText(displayText.value);
}
</script>

<template>
  <view class="card result-card">
    <!-- Header with actions -->
    <view class="result-header">
      <view class="result-title-row">
        <text class="result-title">{{ isModified ? '生成结果（已修改）' : '生成结果' }}</text>
        <text v-if="canUndo" class="action-btn" @tap="undo">↩</text>
        <text v-if="canRedo" class="action-btn" @tap="redo">↪</text>
        <text v-if="isModified" class="action-btn" @tap="reset">✕</text>
      </view>
      <view class="result-actions">
        <FavoriteButton v-if="result" :title="scheduleTitle" :content="displayText" />
        <HumanizeButton v-if="result" :content="displayText" @done="pushVersion" />
        <SaveTemplateButton v-if="result" :title="scheduleTitle" :content="displayText" />
        <ScheduleButton v-if="result" :title="scheduleTitle" :content="displayText" />
        <text v-if="result" class="action-btn copy-btn" @tap="handleCopy">复制全文</text>
      </view>
    </view>

    <!-- Content -->
    <LoadingSpinner v-if="loading" />
    <view v-else-if="displayText">
      <text class="result-content">{{ displayText }}</text>
      <ScoreBar :text="displayText" />
      <SensitiveCheck :text="displayText" />
      <AigcReminder />
    </view>
    <text v-else class="empty-text">{{ emptyText }}</text>
  </view>
</template>

<style scoped>
.result-card {
  margin-top: 24rpx;
}

.result-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
  flex-wrap: wrap;
  gap: 12rpx;
}

.result-title-row {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.result-title {
  font-size: 26rpx;
  font-weight: 600;
}

.result-actions {
  display: flex;
  gap: 12rpx;
  align-items: center;
  flex-wrap: wrap;
}

.action-btn {
  font-size: 22rpx;
  color: #9ca3af;
}

.action-btn.copy-btn {
  color: #FF2442;
}

.result-content {
  white-space: pre-wrap;
  color: #374151;
  line-height: 1.8;
  font-size: 28rpx;
}

.empty-text {
  font-size: 24rpx;
  color: #9ca3af;
  text-align: center;
  padding: 128rpx 0;
  display: block;
}
</style>
