<template>
  <view>
    <view class="card">
      <text class="tab-title">📷 图片转笔记</text>
      <text class="tab-desc">上传图片，AI 识别内容并生成小红书笔记</text>

      <!-- Image upload area -->
      <view class="upload-area" @tap="handlePickImage">
        <view v-if="!imageBase64" class="upload-placeholder">
          <text class="upload-icon">🖼️</text>
          <text class="upload-hint">点击选择图片（最大 10MB）</text>
        </view>
        <image v-else :src="imageBase64" mode="widthFix" class="preview-img" />
      </view>
      <text v-if="imageBase64" class="change-hint" @tap="handlePickImage">点击更换图片</text>

      <!-- Style selector -->
      <view class="field" style="margin-top: 24rpx;">
        <text class="field-label">选择风格</text>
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
        :class="['submit-btn', (shared.loading.value || !imageBase64) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !imageBase64"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'img2note' ? 'AI 识别中...' : '📷 生成笔记' }}
      </button>
    </view>
    <ResultCard :result="result" :loading="shared.loading.value === 'img2note'" empty-text="上传图片，AI 识别画面内容并生成笔记" />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import ResultCard from '../shared/ResultCard.vue';
const props = defineProps({ shared: Object });
const imageBase64 = ref('');
const style = ref('好物推荐');
const result = ref('');
const styles = ['好物推荐', '干货教程', '穿搭分享', '美食探店', '旅行攻略', '家居好物'];

async function handlePickImage() {
  try {
    const res = await uni.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'] });
    const path = res.tempFilePaths[0];
    // #ifdef APP-PLUS
    const fs = plus.io.resolveLocalFileSystemURL(path);
    const base64 = await new Promise((resolve, reject) => {
      fs.file((file) => {
        const reader = new plus.io.FileReader();
        reader.onloadend = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });
    imageBase64.value = base64;
    // #endif
    // #ifdef H5
    const resp = await fetch(path);
    const blob = await resp.blob();
    const reader = new FileReader();
    imageBase64.value = await new Promise((resolve) => {
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
    // #endif
    // #ifdef MP-WEIXIN||MP-ALIPAY
    const fs = uni.getFileSystemManager();
    const b64 = fs.readFileSync(path, 'base64');
    imageBase64.value = 'data:image/jpeg;base64,' + b64;
    // #endif
  } catch (err) {
    if (err.errMsg && !err.errMsg.includes('cancel')) {
      props.shared.setError('选择图片失败');
    }
  }
}

async function handleRun() {
  if (!imageBase64.value) return;
  const abortController = new AbortController();
  const run = () => {
    props.shared.setError(''); props.shared.setLoading('img2note');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    api.stream.imageToNote({ image: imageBase64.value, style: style.value }, {
      onToken: (t) => { text += t; result.value = text; },
      signal: abortController.signal,
    }).then(() => { props.shared.retryRef.value = null; api.getMe().then(d => props.shared.setUser(d.user)).catch(() => {}); })
    .catch((err) => {
      if (err.name === 'AbortError') props.shared.setError('连接中断，内容已保留，点击重试继续');
      else if (err.code === 'NO_CREDITS') { props.shared.retryRef.value = null; if (err.isGuest) props.shared.setError('试用次数已用完'); else uni.switchTab({ url: '/pages/pricing/index' }); }
      else props.shared.setError(err.message || '请求失败');
    }).finally(() => props.shared.setLoading(''));
  };
  run();
}
defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 24rpx; }
.upload-area { border: 2rpx dashed #d1d5db; border-radius: 24rpx; padding: 48rpx; text-align: center; margin-bottom: 8rpx; }
.upload-placeholder { display: flex; flex-direction: column; align-items: center; gap: 12rpx; }
.upload-icon { font-size: 64rpx; }
.upload-hint { font-size: 24rpx; color: #9ca3af; }
.preview-img { width: 100%; border-radius: 16rpx; }
.change-hint { font-size: 22rpx; color: #FF2442; text-align: center; display: block; margin-bottom: 8rpx; }
.field { margin-bottom: 24rpx; }
.field-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 12rpx; }
.chip-row { display: flex; flex-wrap: wrap; gap: 12rpx; }
.chip { font-size: 24rpx; padding: 12rpx 24rpx; border-radius: 9999rpx; background: #f3f4f6; color: #6b7280; }
.chip-active { background: #FF2442; color: #fff; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
</style>
