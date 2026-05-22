<template>
  <view>
    <view class="card">
      <text class="tab-title">🎨 封面生成</text>
      <view class="mode-switch">
        <text :class="['mode-btn', coverMode === 'prompt' ? 'mode-active' : '']" @tap="coverMode = 'prompt'">生成提示词</text>
        <text :class="['mode-btn', coverMode === 'image' ? 'mode-active' : '']" @tap="coverMode = 'image'">直接生成封面图</text>
      </view>
      <view class="field">
        <textarea v-model="content" class="input-field textarea" placeholder="粘贴笔记内容，AI 帮你生成封面..." />
      </view>
      <button v-if="coverMode === 'prompt'"
        :class="['submit-btn', (shared.loading.value || !content.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !content.trim()" @tap="handlePrompt">
        {{ shared.loading.value === 'cover_prompt' ? '生成中...' : '生成封面提示词' }}
      </button>
      <button v-else
        :class="['submit-btn', (coverLoading || !content.trim()) ? 'btn-disabled' : '']"
        :disabled="coverLoading || !content.trim()" @tap="handleImage">
        {{ coverLoading ? 'AI 绘图中...' : '生成封面图' }}
      </button>
    </view>

    <template v-if="coverMode === 'prompt'">
      <ResultCard :result="result" :loading="shared.loading.value === 'cover_prompt'" empty-text="AI 生成 Midjourney/DALL-E 封面图提示词" />
    </template>
    <template v-else>
      <view v-if="coverLoading" class="card"><LoadingSpinner text="AI 正在绘制封面图..." /></view>
      <view v-else-if="coverImage" class="card">
        <image v-if="coverImage.imageUrl" :src="coverImage.imageUrl" mode="widthFix" class="cover-img" />
        <text class="cover-prompt-hint">图片提示词：{{ coverImage.prompt }}</text>
      </view>
      <view v-else class="card empty-state">
        <text class="empty-text">输入内容，AI 直接生成小红书封面图</text>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import ResultCard from '../shared/ResultCard.vue';
import LoadingSpinner from '../shared/LoadingSpinner.vue';
const props = defineProps({ shared: Object });
const content = ref('');
const coverMode = ref('prompt');
const result = ref('');
const coverImage = ref(null);
const coverLoading = ref(false);

async function handlePrompt() {
  if (!content.value.trim()) return;
  props.shared.setLoading('cover_prompt');
  try { const d = await api.coverPrompt({ content: content.value.trim() }); result.value = d.content; }
  catch (err) { props.shared.setError(err.message); }
  finally { props.shared.setLoading(''); }
}

async function handleImage() {
  coverLoading.value = true;
  try {
    const d = await api.generateCover({ content: content.value.trim() });
    coverImage.value = d;
    api.getMe().then(d => props.shared.setUser(d.user)).catch(()=>{});
  } catch (err) { props.shared.setError(err.message); }
  finally { coverLoading.value = false; }
}

defineExpose({ submit: coverMode.value === 'prompt' ? handlePrompt : handleImage });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; margin-bottom: 24rpx; }
.mode-switch { display: flex; gap: 12rpx; margin-bottom: 24rpx; }
.mode-btn { font-size: 24rpx; padding: 16rpx 32rpx; border-radius: 9999rpx; background: #f3f4f6; color: #6b7280; }
.mode-active { background: #FF2442; color: #fff; }
.field { margin-bottom: 24rpx; }
.textarea { height: 240rpx; resize: none; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
.cover-img { width: 100%; border-radius: 24rpx; }
.cover-prompt-hint { font-size: 22rpx; color: #6b7280; margin-top: 16rpx; display: block; }
.empty-state { padding: 128rpx 0; text-align: center; }
.empty-text { font-size: 24rpx; color: #9ca3af; }
</style>
