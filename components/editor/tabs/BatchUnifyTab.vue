<template>
  <view>
    <view class="card">
      <text class="tab-title">🖼️ 统一风格</text>
      <text class="tab-desc">上传 2-9 张产品图，AI 统一处理成同一种视觉风格</text>

      <!-- Image grid -->
      <view v-if="images.length" class="img-grid">
        <view v-for="(img, i) in images" :key="i" class="img-item">
          <image :src="img" mode="aspectFill" class="thumb-img" />
          <text class="img-remove" @tap="removeImg(i)">✕</text>
        </view>
      </view>

      <!-- Upload button -->
      <view v-if="images.length < 9" class="upload-area" @tap="handlePickImages">
        <text class="upload-icon">+</text>
        <text class="upload-hint">{{ images.length ? `已选 ${images.length} 张，点击添加` : '点击选择 2-9 张图片' }}</text>
      </view>

      <!-- Style selector -->
      <view class="field" style="margin-top: 24rpx;">
        <text class="field-label">统一风格</text>
        <view class="chip-row">
          <text
            v-for="s in styles"
            :key="s"
            :class="['chip', style === s ? 'chip-active' : '']"
            @tap="style = s"
          >{{ s }}</text>
        </view>
      </view>

      <button
        :class="['submit-btn', (shared.loading.value || images.length < 2) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || images.length < 2"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'batchunify' ? 'AI 处理中...' : '🖼️ 统一风格' }}
      </button>
    </view>

    <!-- Results grid -->
    <view v-if="shared.loading.value === 'batchunify'" class="card">
      <LoadingSpinner text="AI 正在统一处理图片..." />
    </view>
    <view v-else-if="results.length" class="card">
      <text class="result-title">处理结果</text>
      <view class="result-grid">
        <view v-for="(img, i) in results" :key="i" class="result-item">
          <image v-if="img.imageUrl" :src="img.imageUrl" mode="widthFix" class="result-img" />
          <text v-if="img.prompt" class="result-prompt">{{ img.prompt }}</text>
        </view>
      </view>
    </view>
    <view v-else class="card empty-state">
      <text class="empty-text">上传 2-9 张图片，AI 统一处理为同一种视觉风格</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import LoadingSpinner from '../shared/LoadingSpinner.vue';
const props = defineProps({ shared: Object });
const images = ref([]);
const style = ref('ins风');
const results = ref([]);
const styles = ['ins风', '高级感', '清新自然', '温暖治愈', '极简白'];

async function handlePickImages() {
  try {
    const remaining = 9 - images.value.length;
    const res = await uni.chooseImage({ count: remaining, sizeType: ['compressed'], sourceType: ['album'] });
    const base64List = await Promise.all(res.tempFilePaths.map(async (path) => {
      // #ifdef APP-PLUS
      const fs = plus.io.resolveLocalFileSystemURL(path);
      return new Promise((resolve, reject) => {
        fs.file((file) => {
          const reader = new plus.io.FileReader();
          reader.onloadend = (e) => resolve(e.target.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });
      // #endif
      // #ifdef H5
      const resp = await fetch(path);
      const blob = await resp.blob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      // #endif
      // #ifdef MP-WEIXIN||MP-ALIPAY
      const fs = uni.getFileSystemManager();
      return 'data:image/jpeg;base64,' + fs.readFileSync(path, 'base64');
      // #endif
    }));
    images.value = [...images.value, ...base64List];
  } catch (err) {
    if (err.errMsg && !err.errMsg.includes('cancel')) {
      props.shared.setError('选择图片失败');
    }
  }
}

function removeImg(i) {
  images.value.splice(i, 1);
}

async function handleRun() {
  if (images.value.length < 2) return;
  props.shared.setLoading('batchunify');
  try {
    const d = await api.batchUnify({ images: images.value, style: style.value });
    results.value = d.results || d.images || [];
    api.getMe().then(d => props.shared.setUser(d.user)).catch(() => {});
  } catch (err) {
    props.shared.setError(err.message);
  } finally {
    props.shared.setLoading('');
  }
}
defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 24rpx; }
.img-grid { display: flex; flex-wrap: wrap; gap: 12rpx; margin-bottom: 16rpx; }
.img-item { width: 140rpx; height: 140rpx; position: relative; }
.thumb-img { width: 100%; height: 100%; border-radius: 12rpx; }
.img-remove { position: absolute; top: -8rpx; right: -8rpx; background: #ef4444; color: #fff; width: 36rpx; height: 36rpx; border-radius: 50%; text-align: center; line-height: 36rpx; font-size: 20rpx; }
.upload-area { border: 2rpx dashed #d1d5db; border-radius: 16rpx; padding: 32rpx; text-align: center; }
.upload-icon { font-size: 48rpx; color: #d1d5db; display: block; }
.upload-hint { font-size: 24rpx; color: #9ca3af; display: block; margin-top: 8rpx; }
.field { margin-bottom: 24rpx; }
.field-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 12rpx; }
.chip-row { display: flex; flex-wrap: wrap; gap: 12rpx; }
.chip { font-size: 24rpx; padding: 12rpx 24rpx; border-radius: 9999rpx; background: #f3f4f6; color: #6b7280; }
.chip-active { background: #FF2442; color: #fff; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
.result-title { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 16rpx; }
.result-grid { display: flex; flex-direction: column; gap: 24rpx; }
.result-item { }
.result-img { width: 100%; border-radius: 24rpx; }
.result-prompt { font-size: 22rpx; color: #6b7280; margin-top: 8rpx; display: block; }
.empty-state { padding: 128rpx 0; text-align: center; }
.empty-text { font-size: 24rpx; color: #9ca3af; }
</style>
