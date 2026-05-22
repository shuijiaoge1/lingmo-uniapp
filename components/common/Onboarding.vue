<template>
  <view v-if="visible" class="modal-overlay" @tap="$emit('close')">
    <view class="modal-content" @tap.stop>
      <text class="step-indicator">{{ current }} / {{ steps.length }}</text>
      <text class="modal-title">{{ stepData.title }}</text>
      <text class="modal-desc">{{ stepData.desc }}</text>

      <view class="step-icon">{{ stepData.icon }}</view>

      <view class="step-actions">
        <text v-if="current > 1" class="btn-skip" @tap="prev">上一步</text>
        <view style="flex:1" />
        <text v-if="current < steps.length" class="btn-next" @tap="next">下一步</text>
        <text v-else class="btn-next" @tap="finish">开始使用</text>
      </view>

      <view class="dots">
        <view v-for="s in steps" :key="s.step" :class="['dot', s.step <= current ? 'dot-active' : '']" />
      </view>

      <text class="skip-all" @tap="$emit('close')">跳过引导</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';

defineProps({ visible: Boolean });
const emit = defineEmits(['close', 'done']);

const current = ref(1);
const stepData = computed(() => {
  const idx = current.value - 1;
  return steps[idx] || { title: '', desc: '', icon: '' };
});
const steps = [
  { step: 1, icon: '🚀', title: '欢迎使用灵墨AI', desc: '小红书内容创作助手，一键生成爆款笔记' },
  { step: 2, icon: '✍️', title: 'AI 创作', desc: '输入话题，AI 自动生成标题、正文和标签，支持 16 种创作工具' },
  { step: 3, icon: '🎭', title: '创作人设', desc: '设置你的品牌人设，AI 会按照你的风格生成个性化内容' },
  { step: 4, icon: '📅', title: '内容日历', desc: '规划发布节奏，到期自动提醒，打造持续输出的内容体系' },
];

function next() { if (current.value < steps.length) current.value++; }
function prev() { if (current.value > 1) current.value--; }
function finish() {
  emit('done');
  emit('close');
}
</script>

<style scoped>
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 48rpx; }
.modal-content { background: #fff; border-radius: 32rpx; padding: 48rpx 32rpx; width: 100%; max-width: 560rpx; position: relative; text-align: center; }
.step-indicator { font-size: 22rpx; color: #9ca3af; }
.modal-title { font-size: 32rpx; font-weight: 700; display: block; margin-top: 12rpx; }
.modal-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; }
.step-icon { font-size: 96rpx; margin: 32rpx 0; }
.step-actions { display: flex; align-items: center; margin-top: 24rpx; }
.btn-skip { font-size: 24rpx; color: #9ca3af; }
.btn-next { font-size: 24rpx; color: #FF2442; font-weight: 600; }
.dots { display: flex; justify-content: center; gap: 12rpx; margin-top: 32rpx; }
.dot { width: 12rpx; height: 12rpx; border-radius: 50%; background: #e5e7eb; }
.dot-active { background: #FF2442; }
.skip-all { font-size: 20rpx; color: #d1d5db; display: block; margin-top: 24rpx; }
</style>
