<template>
  <view>
    <view class="card">
      <text class="tab-title">🌐 多平台适配</text>
      <text class="tab-desc">一篇笔记适配多个平台风格</text>
      <view class="field">
        <textarea v-model="content" class="input-field textarea" placeholder="粘贴你的小红书笔记，AI 转换为多平台版本..." />
      </view>
      <button :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !content.trim()" @tap="handleRun">
        {{ shared.loading.value === 'multi' ? '适配中...' : '🌐 多平台适配' }}
      </button>
    </view>
    <view v-if="result" class="card">
      <rich-text :nodes="resultHtml" />
    </view>
    <view v-else class="card empty-state">
      <text class="empty-text">输入小红书笔记，一键生成抖音/微信/知乎/微博/朋友圈版</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
const props = defineProps({ shared: Object });
const content = ref('');
const result = ref('');
const resultHtml = ref('');

async function handleRun() {
  if (!content.value.trim()) return;
  props.shared.setLoading('multi');
  try {
    const d = await api.multiPlatform({ content: content.value.trim() });
    const r = d.content || d.result || '';
    result.value = r;
    resultHtml.value = r.replace(/\n/g, '<br/>');
  } catch (err) { props.shared.setError(err.message); }
  finally { props.shared.setLoading(''); }
}
defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 24rpx; }
.field { margin-bottom: 24rpx; }
.textarea { height: 240rpx; resize: none; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
.empty-state { padding: 128rpx 0; text-align: center; }
.empty-text { font-size: 24rpx; color: #9ca3af; }
</style>
