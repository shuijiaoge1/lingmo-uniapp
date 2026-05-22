<template>
  <view>
    <view class="card">
      <text class="tab-title">💬 评论回复</text>
      <text class="tab-desc">输入粉丝评论，AI 生成 3 种风格回复</text>

      <view class="field">
        <text class="field-label">你的笔记内容（可选）</text>
        <textarea v-model="postContent" class="input-field textarea-sm" placeholder="粘贴你的笔记内容，让回复更贴切..." />
      </view>

      <view class="field">
        <text class="field-label">粉丝评论</text>
        <textarea v-model="comment" class="input-field textarea" placeholder="粘贴粉丝评论，如：这个东西真的好用吗？..." />
      </view>

      <button
        :class="['submit-btn', (shared.loading.value || !comment.trim()) ? 'btn-disabled' : '']"
        :disabled="shared.loading.value || !comment.trim()"
        @tap="handleRun"
      >
        {{ shared.loading.value === 'commentreply' ? '生成中...' : '💬 生成回复' }}
      </button>
    </view>

    <!-- Loading -->
    <view v-if="shared.loading.value === 'commentreply'" class="card">
      <LoadingSpinner text="AI 正在生成三种风格回复..." />
    </view>

    <!-- Results: 3-column grid -->
    <view v-else-if="replies.length" class="replies-grid">
      <view v-for="(r, i) in replies" :key="i" class="reply-card">
        <text class="reply-style">{{ r.style }}</text>
        <text class="reply-text">{{ r.text }}</text>
        <text class="copy-btn" @tap="copyText(r.text)">复制</text>
      </view>
    </view>
    <view v-else class="card empty-state">
      <text class="empty-text">输入粉丝评论，AI 生成友好亲切 / 幽默调皮 / 专业走心 三种回复</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { api } from '../../../api/endpoints';
import LoadingSpinner from '../shared/LoadingSpinner.vue';
const props = defineProps({ shared: Object });
const postContent = ref('');
const comment = ref('');
const replies = ref([]);

function parseReplies(text) {
  const result = [];
  const styles = [
    { key: '友好亲切', emoji: '😊' },
    { key: '幽默调皮', emoji: '😜' },
    { key: '专业走心', emoji: '💪' },
  ];
  for (const s of styles) {
    const re = new RegExp(`${s.key}[：:]\\s*([\\s\\S]*?)(?=${styles.map(x => x.key).join('|')}|$)`, 'i');
    const m = text.match(re);
    if (m?.[1]?.trim()) {
      result.push({ style: `${s.emoji} ${s.key}`, text: m[1].trim() });
    }
  }
  // Fallback: if no matches, split by double newline
  if (!result.length && text.trim()) {
    const parts = text.split(/\n{2,}/).filter(p => p.trim());
    if (parts.length >= 2) {
      styles.slice(0, parts.length).forEach((s, i) => {
        result.push({ style: `${s.emoji} ${s.key}`, text: parts[i].replace(/^[^：:]*[：:]\s*/, '').trim() });
      });
    }
  }
  return result;
}

async function copyText(txt) {
  await uni.setClipboardData({ data: txt });
  props.shared.toast.success('已复制');
}

function handleRun() {
  if (!comment.value.trim()) return;
  const abortController = new AbortController();
  const run = () => {
    props.shared.setError(''); props.shared.setLoading('commentreply');
    let text = '';
    props.shared.retryRef.value = { fn: run, isStream: true };
    api.stream.commentReply({ postContent: postContent.value.trim(), comment: comment.value.trim() }, {
      onToken: (t) => { text += t; },
      signal: abortController.signal,
    }).then(() => {
      props.shared.retryRef.value = null;
      replies.value = parseReplies(text);
      api.getMe().then(d => props.shared.setUser(d.user)).catch(() => {});
    })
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
.textarea { height: 200rpx; resize: none; }
.textarea-sm { height: 120rpx; resize: none; }
.submit-btn { width: 100%; background: #FF2442; color: #fff; font-size: 28rpx; font-weight: 500; padding: 28rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }
.replies-grid { display: flex; flex-direction: column; gap: 16rpx; }
.reply-card { background: #fff; border: 1px solid #f3f4f6; border-radius: 24rpx; padding: 32rpx; }
.reply-style { font-size: 26rpx; font-weight: 600; display: block; margin-bottom: 12rpx; }
.reply-text { font-size: 26rpx; color: #374151; line-height: 1.6; display: block; margin-bottom: 16rpx; }
.copy-btn { font-size: 22rpx; color: #FF2442; font-weight: 500; }
.empty-state { padding: 128rpx 0; text-align: center; }
.empty-text { font-size: 24rpx; color: #9ca3af; }
</style>
