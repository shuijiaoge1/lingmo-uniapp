<template>
  <view v-if="visible" class="modal-overlay" @tap="$emit('close')">
    <view class="modal-content" @tap.stop>
      <text class="modal-close" @tap="$emit('close')">✕</text>
      <text class="modal-title">选择模板</text>
      <text class="modal-desc">预设模板帮你快速开始创作</text>

      <scroll-view scroll-y class="template-list">
        <view
          v-for="t in templates"
          :key="t.id"
          class="template-item"
          @tap="selectTemplate(t)"
        >
          <text class="t-name">{{ t.name }}</text>
          <text class="t-desc">{{ t.description }}</text>
          <text class="t-cat">{{ t.category }}</text>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../../api/endpoints';

defineProps({ visible: Boolean });
const emit = defineEmits(['close', 'select']);

const templates = ref([]);

onMounted(async () => {
  try {
    const d = await api.getTemplates();
    templates.value = d.items || [];
  } catch (err) {}
});

function selectTemplate(t) {
  emit('select', t);
  emit('close');
}
</script>

<style scoped>
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 48rpx; }
.modal-content { background: #fff; border-radius: 32rpx; padding: 48rpx 32rpx; width: 100%; max-width: 560rpx; position: relative; max-height: 80vh; display: flex; flex-direction: column; }
.modal-close { position: absolute; top: 24rpx; right: 24rpx; font-size: 32rpx; color: #d1d5db; z-index: 1; }
.modal-title { font-size: 32rpx; font-weight: 700; display: block; }
.modal-desc { font-size: 24rpx; color: #9ca3af; display: block; margin-top: 4rpx; margin-bottom: 24rpx; }
.template-list { flex: 1; max-height: 600rpx; }
.template-item { padding: 24rpx; border: 1px solid #f3f4f6; border-radius: 16rpx; margin-bottom: 12rpx; }
.template-item:active { border-color: #FF2442; background: rgba(255,36,66,0.03); }
.t-name { font-size: 26rpx; font-weight: 600; display: block; }
.t-desc { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.t-cat { font-size: 18rpx; color: #FF2442; background: rgba(255,36,66,0.08); padding: 4rpx 12rpx; border-radius: 8rpx; margin-top: 8rpx; display: inline-block; }
</style>
