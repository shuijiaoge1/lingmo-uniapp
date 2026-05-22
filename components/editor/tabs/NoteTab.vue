<template>
  <view>
    <view class="card">
      <text class="tab-title">📝 AI 写笔记</text>
      <text class="tab-desc">输入主题，AI 为你创作一篇完整的小红书笔记</text>

      <view class="field">
        <text class="label">创作主题 *</text>
        <input v-model="topic" class="input-field" placeholder="写下你想创作的主题..." @confirm="handleRun" />
      </view>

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

      <button
        :class="['submit-btn', (shared.loading.value || !topic.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !topic.trim()"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'note' ? 'AI 正在创作...' : '✍️ 生成笔记' }}
      </button>
    </view>

    <ResultCard
      :result="result"
      :loading="shared.loading.value === 'note'"
      :schedule-title="topic"
      empty-text="输入主题后点击生成，AI将为你创作内容"
      @humanize="onHumanize"
    />

    <!-- Inline optimization buttons -->
    <view v-if="result" class="inline-actions">
      <text class="inline-btn" @tap="optimizeTitle">💡 优化标题</text>
      <text class="inline-btn" @tap="generateTags">🏷️ 生成标签</text>
    </view>

    <view v-if="titleResult" class="card">
      <text class="sub-label">优化后的标题建议</text>
      <text class="sub-result">{{ titleResult }}</text>
    </view>

    <view v-if="tagsResult" class="card">
      <text class="sub-label">生成的标签</text>
      <text class="sub-result tags-result">{{ tagsResult }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../../../api/endpoints';
import { STYLES } from '../shared/utils';
import ResultCard from '../shared/ResultCard.vue';

const props = defineProps({
  shared: { type: Object, required: true },
});

const topic = ref('');
const style = ref('推荐');
const result = ref('');
const titleResult = ref('');
const tagsResult = ref('');
const abortRef = ref(null);

onMounted(() => {
  if (props.shared.initialValues?.input) {
    topic.value = props.shared.initialValues.input;
    if (props.shared.initialValues.style) {
      style.value = props.shared.initialValues.style;
    }
  }
});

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
    props.shared.setLoading('note');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    resetTimeout();

    api.stream.generateNote({
      topic: topic.value.trim(),
      style: style.value,
      personaId: props.shared.user.value?.personaId,
    }, {
      onToken: (token) => {
        text += token;
        result.value = text;
        resetTimeout();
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

async function optimizeTitle() {
  if (!result.value) return;
  try {
    const data = await api.optimizeTitle({ content: result.value });
    titleResult.value = data.title || data.result || '';
  } catch (err) {
    props.shared.toast.error(err.message || '优化失败');
  }
}

async function generateTags() {
  if (!result.value) return;
  try {
    const data = await api.generateHashtags({ topic: topic.value, content: result.value });
    tagsResult.value = data.hashtags || data.tags || '';
  } catch (err) {
    props.shared.toast.error(err.message || '生成失败');
  }
}

function onHumanize(newText) {
  result.value = newText;
}

defineExpose({ submit: handleRun });
</script>

<style scoped>
.tab-title { font-size: 32rpx; font-weight: 600; display: block; }
.tab-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; margin-bottom: 32rpx; }

.field { margin-bottom: 24rpx; }
.label { font-size: 24rpx; font-weight: 500; color: #374151; display: block; margin-bottom: 8rpx; }

.chips { display: flex; flex-wrap: wrap; gap: 12rpx; }
.chip {
  font-size: 22rpx;
  padding: 12rpx 20rpx;
  border-radius: 9999rpx;
  background: #f3f4f6;
  color: #6b7280;
}
.chip-active { background: #FF2442; color: #fff; }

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

/* Inline actions */
.inline-actions {
  display: flex;
  gap: 24rpx;
  margin-top: 24rpx;
}

.inline-btn {
  font-size: 24rpx;
  color: #FF2442;
  font-weight: 500;
  padding: 16rpx 32rpx;
  background: rgba(255,36,66,0.05);
  border-radius: 16rpx;
}

/* Sub results */
.sub-label { font-size: 24rpx; font-weight: 500; color: #374151; display: block; margin-bottom: 16rpx; }
.sub-result { font-size: 28rpx; color: #374151; line-height: 1.8; white-space: pre-wrap; }
.tags-result { color: #FF2442; }
</style>
