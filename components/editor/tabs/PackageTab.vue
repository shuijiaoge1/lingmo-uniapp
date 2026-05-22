<template>
  <view>
    <!-- Input Card -->
    <view class="card">
      <text class="tab-title">🚀 一键创作完整笔记</text>
      <text class="tab-desc">输入主题，选风格，一键生成标题+正文+标签+封面</text>

      <!-- Topic -->
      <view class="field">
        <text class="label">创作主题 *</text>
        <input v-model="topic" class="input-field" placeholder="例如：学生党平价洗面奶推荐，适合油皮不超过50元..." />
      </view>

      <!-- Style selector -->
      <view class="field">
        <text class="label">选择风格</text>
        <view class="chips">
          <text
            v-for="s in STYLES"
            :key="s.id"
            :class="['chip', style === s.id ? 'chip-active' : '']"
            @tap="style = s.id"
          >
            {{ s.icon }} {{ s.label }}
          </text>
        </view>
      </view>

      <!-- Reference (optional) -->
      <view class="field">
        <text class="label toggle-label" @tap="showRef = !showRef">
          粘贴参考爆款（可选）{{ showRef ? '▴' : '▾' }}
        </text>
        <textarea v-if="showRef" v-model="reference" class="input-field ref-area" placeholder="粘贴一篇你喜欢的爆款笔记，AI 会参考其风格..." />
      </view>

      <button
        :class="['submit-btn', (shared.loading.value || !topic.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !topic.trim()"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'package' ? 'AI 正在创作...' : '🚀 一键生成完整笔记' }}
      </button>
    </view>

    <!-- Results -->
    <view v-if="shared.loading.value === 'package'" class="card">
      <LoadingSpinner text="AI 正在为你创作完整笔记包..." />
    </view>

    <template v-else-if="result">
      <view class="result-grid">
        <!-- Title card -->
        <view class="card result-card">
          <view class="result-header">
            <text class="result-label">标题</text>
            <text class="copy-btn" @tap="copyText(result.title)">复制</text>
          </view>
          <text class="result-title-text">{{ result.title }}</text>
        </view>

        <!-- Body card -->
        <view class="card result-card">
          <view class="result-header">
            <text class="result-label">正文</text>
            <view class="result-actions">
              <text class="action-link" @tap="shared.saveDraft(result.title, result.body, 'note')">💾 保存</text>
              <text class="copy-btn" @tap="copyText(result.body)">复制</text>
            </view>
          </view>
          <text class="result-body-text">{{ result.body }}</text>
        </view>

        <!-- Hashtags card -->
        <view class="card result-card">
          <view class="result-header">
            <text class="result-label">标签</text>
            <text class="copy-btn" @tap="copyText(result.hashtags)">复制</text>
          </view>
          <text class="result-tags-text">{{ result.hashtags }}</text>
        </view>
      </view>
    </template>

    <view v-else class="card empty-state">
      <text class="empty-icon">✨</text>
      <text>输入主题，一键生成标题 · 正文 · 标签 · 封面</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../../../api/endpoints';
import { copyText } from '../../../utils/clipboard';
import { STYLES } from '../shared/utils';
import LoadingSpinner from '../shared/LoadingSpinner.vue';

const props = defineProps({
  shared: { type: Object, required: true },
});

const topic = ref('');
const style = ref('推荐');
const reference = ref('');
const showRef = ref(false);
const result = ref(null);
const abortRef = ref(null);

function handleRun() {
  if (!topic.value.trim()) {
    props.shared.toast.warning('请输入创作主题');
    return;
  }

  if (abortRef.value) abortRef.value.abort();

  const abortController = new AbortController();
  abortRef.value = abortController;

  let timedOut = false;
  let timeoutId;

  const resetTimeout = () => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      timedOut = true;
      abortController.abort();
      props.shared.setError('生成超时（60秒无新内容），内容已保留，点击重试继续');
    }, 60000);
  };

  const run = () => {
    props.shared.setError('');
    props.shared.setLoading('package');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    resetTimeout();

    api.stream.generatePackage({
      topic: topic.value.trim(),
      style: style.value,
      image: null,
      reference: reference.value || null,
    }, {
      onToken: (token) => {
        text += token;
        resetTimeout();
        const titleMatch = text.match(/【标题】\s*([\s\S]*?)(?=【正文】|$)/);
        const bodyMatch = text.match(/【正文】\s*([\s\S]*?)(?=【标签】|$)/);
        const tagsMatch = text.match(/【标签】\s*([\s\S]*?)$/);
        result.value = {
          title: titleMatch ? titleMatch[1].trim() : '',
          body: bodyMatch ? bodyMatch[1].trim() : '',
          hashtags: tagsMatch ? tagsMatch[1].trim() : '',
        };
      },
      signal: abortController.signal,
    }).then(() => {
      props.shared.retryRef.value = null;
      abortRef.value = null;
      api.getMe().then(d => props.shared.setUser(d.user)).catch(() => {});
    }).catch((err) => {
      if (err.name === 'AbortError') {
        if (!timedOut) props.shared.setError('连接中断，内容已保留，点击重试继续');
      } else if (err.code === 'NO_CREDITS') {
        props.shared.retryRef.value = null;
        abortRef.value = null;
        if (err.isGuest) props.shared.setError('试用次数已用完，免费注册后继续使用');
        else uni.switchTab({ url: '/pages/pricing/index' });
      } else if (err.message?.includes('NetworkError') || err.message?.includes('Failed to fetch')) {
        props.shared.setError('网络连接中断，内容已保留，点击重试继续');
      } else {
        props.shared.setError(err.message || err.error || '请求失败');
      }
    }).finally(() => {
      clearTimeout(timeoutId);
      props.shared.setLoading('');
    });
  };
  run();
}

defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 32rpx; }

.field { margin-bottom: 24rpx; }
.label { font-size: 24rpx; font-weight: 500; color: #374151; display: block; margin-bottom: 8rpx; }

.toggle-label { color: #9ca3af; }

.chips { display: flex; flex-wrap: wrap; gap: 12rpx; }

.chip {
  font-size: 22rpx;
  padding: 12rpx 20rpx;
  border-radius: 9999rpx;
  background: #f3f4f6;
  color: #6b7280;
}

.chip-active { background: #FF2442; color: #fff; }

.ref-area { height: 200rpx; resize: none; }

.submit-btn {
  width: 100%;
  background: #FF2442;
  color: #fff;
  font-size: 28rpx;
  font-weight: 500;
  padding: 28rpx;
  border-radius: 16rpx;
  border: none;
}

.btn-disabled { opacity: 0.5; }

/* Result cards */
.result-grid { display: flex; flex-direction: column; gap: 24rpx; }

.result-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.result-label { font-size: 26rpx; font-weight: 600; }
.result-actions { display: flex; gap: 16rpx; }

.copy-btn { font-size: 22rpx; color: #FF2442; }
.action-link { font-size: 22rpx; color: #9ca3af; }

.result-title-text { font-size: 28rpx; font-weight: 500; color: #1a1a1a; }
.result-body-text { font-size: 28rpx; color: #374151; line-height: 1.8; white-space: pre-wrap; }
.result-tags-text { font-size: 28rpx; color: #FF2442; }

.empty-state { text-align: center; padding: 96rpx 0; color: #9ca3af; font-size: 24rpx; }
.empty-icon { font-size: 72rpx; display: block; margin-bottom: 24rpx; }
</style>
