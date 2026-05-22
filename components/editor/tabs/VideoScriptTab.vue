<template>
  <view>
    <view class="card">
      <text class="tab-title">🎬 视频脚本</text>
      <text class="tab-desc">输入主题，AI 生成短视频拍摄脚本（含分镜表）</text>

      <view class="field">
        <textarea v-model="topic" class="input-field textarea" placeholder="输入视频主题，如：iPhone隐藏功能大盘点..." />
      </view>

      <!-- Style selector -->
      <view class="field">
        <text class="field-label">视频类型</text>
        <view class="chip-row">
          <text
            v-for="s in styles"
            :key="s"
            :class="['chip', style === s ? 'chip-active' : '']"
            @tap="style = s"
          >{{ s }}</text>
        </view>
      </view>

      <!-- Duration selector -->
      <view class="field">
        <text class="field-label">目标时长</text>
        <view class="chip-row">
          <text
            v-for="d in durations"
            :key="d"
            :class="['chip', duration === d ? 'chip-active' : '']"
            @tap="duration = d"
          >{{ d }}</text>
        </view>
      </view>

      <button
        :class="['submit-btn', (shared.loading.value || !topic.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !topic.trim()"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'videoscript' ? '生成中...' : '🎬 生成脚本' }}
      </button>
    </view>
    <ResultCard :result="result" :loading="shared.loading.value === 'videoscript'" empty-text="输入视频主题，AI 生成含分镜表的完整拍摄脚本" />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import ResultCard from '../shared/ResultCard.vue';
const props = defineProps({ shared: Object });
const topic = ref('');
const style = ref('好物推荐');
const duration = ref('30秒');
const result = ref('');
const styles = ['好物推荐', '干货教程', '生活vlog', '探店打卡', '剧情反转', '测评对比'];
const durations = ['15秒', '30秒', '60秒', '90秒', '3分钟'];

function handleRun() {
  if (!topic.value.trim()) return;
  const abortController = new AbortController();
  const run = () => {
    props.shared.setError(''); props.shared.setLoading('videoscript');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    api.stream.videoScript({ topic: topic.value.trim(), style: style.value, duration: duration.value }, {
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
.field { margin-bottom: 24rpx; }
.field-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 12rpx; }
.textarea { height: 160rpx; resize: none; }
.chip-row { display: flex; flex-wrap: wrap; gap: 12rpx; }
.chip { font-size: 24rpx; padding: 12rpx 24rpx; border-radius: 9999rpx; background: #f3f4f6; color: #6b7280; }
.chip-active { background: #FF2442; color: #fff; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
</style>
