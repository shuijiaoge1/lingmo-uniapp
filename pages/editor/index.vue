<template>
  <Layout>
    <view class="editor-page">
      <!-- Credit banner -->
      <view v-if="editorUserPlan === 'free'" class="credit-banner">
        <text>剩余 {{ authStore.credits }} 次{{ authStore.isGuest ? '试用' : '免费使用' }}</text>
        <text
          v-if="authStore.isGuest"
          class="credit-link"
          @tap="uni.navigateTo({ url: '/pages/register/index' })"
        >免费注册</text>
        <text
          v-else
          class="credit-link"
          @tap="uni.switchTab({ url: '/pages/pricing/index' })"
        >升级无限次</text>
      </view>

      <!-- Quick start -->
      <view v-if="!qsDismissed" class="quick-start">
        <view class="qs-header">
          <view>
            <text class="qs-title">👋 快速开始</text>
            <text class="qs-desc">
              {{ editorUserPersonaName ? '当前人设：' + editorUserPersonaName : '设置人设可获得更精准的创作风格' }}
            </text>
          </view>
          <text class="qs-close" @tap="dismissQuickStart">✕</text>
        </view>
        <view class="qs-chips">
          <text v-if="!editorUserPersonaName" class="qs-chip" @tap="uni.switchTab({ url: '/pages/persona/index' })">
            🎭 设置创作人设
          </text>
          <text class="qs-chip" @tap="activeTab = 'package'">🚀 一键创作</text>
          <text class="qs-chip" @tap="inspireOpen = !inspireOpen">💡 看看灵感</text>
          <text
            v-for="(item, i) in recentTopics"
            :key="i"
            class="qs-chip"
            @tap="loadRecentTopic(item)"
          >
            🕐 {{ (item.input || item.title || '').slice(0, 20) }}
          </text>
        </view>
      </view>

      <!-- Tab bar -->
      <scroll-view scroll-x class="tab-bar" :show-scrollbar="false">
        <view
          v-for="t in primaryTabs"
          :key="t.id"
          :class="['tab-btn', activeTab === t.id ? 'tab-active' : '']"
          @tap="activeTab = t.id"
        >
          {{ t.label }}
        </view>
        <view class="tab-sep" />
        <view
          :class="['tab-btn tab-special', inspireOpen ? 'tab-special-active' : '']"
          @tap="inspireOpen = !inspireOpen"
        >
          💡 灵感
        </view>
        <view
          :class="['tab-btn tab-special', showMore ? 'tab-special-active' : '']"
          @tap="showMore = !showMore"
        >
          更多工具 {{ showMore ? '▴' : '▾' }}
        </view>
        <text class="tab-hint">Ctrl+Enter 发送</text>
      </scroll-view>

      <!-- More tools grid -->
      <view v-if="showMore" class="more-grid">
        <view v-for="g in moreGroups" :key="g.label" class="more-group">
          <text class="more-label">{{ g.label }}</text>
          <view class="more-items">
            <text
              v-for="t in g.items"
              :key="t.id"
              :class="['more-chip', activeTab === t.id ? 'more-active' : '']"
              @tap="activeTab = t.id; showMore = false"
            >
              {{ t.label }}
            </text>
          </view>
        </view>
      </view>

      <!-- Error banner -->
      <view v-if="error" class="error-bar">
        <text>{{ error }}</text>
        <text v-if="retryRef" class="retry-btn" @tap="doRetry">重试</text>
      </view>

      <!-- Inspiration feed -->
      <view v-if="inspireOpen" class="inspire-panel">
        <text class="inspire-title">💡 灵感素材</text>
        <view class="inspire-grid">
          <view
            v-for="item in inspireItems"
            :key="item.keyword"
            class="inspire-chip"
            @tap="useInspiration(item)"
          >
            {{ item.keyword }}
          </view>
        </view>
      </view>

      <!-- Tab content - CSS hidden to preserve form state -->
      <view :style="{ display: activeTab === 'package' ? 'block' : 'none' }">
        <PackageTab ref="packageRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'note' ? 'block' : 'none' }">
        <NoteTab ref="noteRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'rewrite' ? 'block' : 'none' }">
        <RewriteTab ref="rewriteRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'deconstruct' ? 'block' : 'none' }">
        <DeconstructTab ref="deconstructRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'title' ? 'block' : 'none' }">
        <TitleTab ref="titleRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'hashtag' ? 'block' : 'none' }">
        <HashtagTab ref="hashtagRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'expand' ? 'block' : 'none' }">
        <ExpandTab ref="expandRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'clone' ? 'block' : 'none' }">
        <CloneTab ref="cloneRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'analyze' ? 'block' : 'none' }">
        <AnalyzeTab ref="analyzeRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'competitor' ? 'block' : 'none' }">
        <CompetitorTab ref="competitorRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'sensitive' ? 'block' : 'none' }">
        <SensitiveTab ref="sensitiveRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'cover' ? 'block' : 'none' }">
        <CoverTab ref="coverRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'multi' ? 'block' : 'none' }">
        <MultiTab ref="multiRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'img2note' ? 'block' : 'none' }">
        <ImageToNoteTab ref="img2noteRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'batchunify' ? 'block' : 'none' }">
        <BatchUnifyTab ref="batchunifyRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'videoscript' ? 'block' : 'none' }">
        <VideoScriptTab ref="videoscriptRef" :shared="sharedProps" />
      </view>
      <view :style="{ display: activeTab === 'commentreply' ? 'block' : 'none' }">
        <CommentReplyTab ref="commentreplyRef" :shared="sharedProps" />
      </view>
    </view>
  </Layout>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useAuthStore } from '../../stores/auth';
import { useAppStore } from '../../stores/app';
import { useToastStore } from '../../stores/toast';
import { api } from '../../api/endpoints';
import Layout from '../../components/layout/Layout.vue';
import PackageTab from '../../components/editor/tabs/PackageTab.vue';
import NoteTab from '../../components/editor/tabs/NoteTab.vue';
import RewriteTab from '../../components/editor/tabs/RewriteTab.vue';
import DeconstructTab from '../../components/editor/tabs/DeconstructTab.vue';
import TitleTab from '../../components/editor/tabs/TitleTab.vue';
import HashtagTab from '../../components/editor/tabs/HashtagTab.vue';
import ExpandTab from '../../components/editor/tabs/ExpandTab.vue';
import CloneTab from '../../components/editor/tabs/CloneTab.vue';
import AnalyzeTab from '../../components/editor/tabs/AnalyzeTab.vue';
import CompetitorTab from '../../components/editor/tabs/CompetitorTab.vue';
import SensitiveTab from '../../components/editor/tabs/SensitiveTab.vue';
import CoverTab from '../../components/editor/tabs/CoverTab.vue';
import MultiTab from '../../components/editor/tabs/MultiTab.vue';
import ImageToNoteTab from '../../components/editor/tabs/ImageToNoteTab.vue';
import BatchUnifyTab from '../../components/editor/tabs/BatchUnifyTab.vue';
import VideoScriptTab from '../../components/editor/tabs/VideoScriptTab.vue';
import CommentReplyTab from '../../components/editor/tabs/CommentReplyTab.vue';

const authStore = useAuthStore();
const appStore = useAppStore();
const toast = useToastStore();

const editorUserPlan = computed(() => {
  const u = authStore.user;
  return u ? u.plan : 'free';
});

const editorUserPersonaName = computed(() => {
  const u = authStore.user;
  return u ? u.personaName : '';
});

const activeTab = ref('package');
const packageRef = ref(null);
const noteRef = ref(null);
const rewriteRef = ref(null);
const deconstructRef = ref(null);
const titleRef = ref(null);
const hashtagRef = ref(null);
const expandRef = ref(null);
const cloneRef = ref(null);
const analyzeRef = ref(null);
const competitorRef = ref(null);
const sensitiveRef = ref(null);
const coverRef = ref(null);
const multiRef = ref(null);
const img2noteRef = ref(null);
const batchunifyRef = ref(null);
const videoscriptRef = ref(null);
const commentreplyRef = ref(null);
const showMore = ref(false);
const inspireOpen = ref(false);
const qsDismissed = ref(false);
const error = ref('');
const retryRef = ref(null);
const recentTopics = ref([]);
const initialValues = ref({});
const saving = ref(false);

const primaryTabs = [
  { id: 'package', label: '🚀 一键创作' },
  { id: 'note', label: '📝 写笔记' },
  { id: 'rewrite', label: '🔄 改写' },
  { id: 'deconstruct', label: '🔬 拆解' },
];

const moreGroups = [
  { label: '内容创作', items: [
    { id: 'note', label: '📝 写笔记' },
    { id: 'expand', label: '📄 扩写' },
    { id: 'rewrite', label: '🔄 改写' },
    { id: 'videoscript', label: '🎬 视频脚本' },
    { id: 'commentreply', label: '💬 评论回复' },
  ]},
  { label: '优化润色', items: [
    { id: 'title', label: '💡 标题优化' },
    { id: 'hashtag', label: '🏷️ 标签' },
    { id: 'multi', label: '🌐 多平台' },
  ]},
  { label: '分析审核', items: [
    { id: 'analyze', label: '📊 分析' },
    { id: 'competitor', label: '🔍 竞品' },
    { id: 'sensitive', label: '🛡️ 审核' },
  ]},
  { label: '媒体工具', items: [
    { id: 'img2note', label: '📷 图转笔记' },
    { id: 'batchunify', label: '🖼️ 统一风格' },
  ]},
];

const inspireItems = [
  { keyword: '学生党平价护肤品推荐' },
  { keyword: '上班族一周穿搭不重样' },
  { keyword: '租房改造小预算大改变' },
  { keyword: '周末在家做一桌菜记录' },
  { keyword: '社恐人的面试准备技巧' },
  { keyword: '夏日防晒霜真实测评对比' },
  { keyword: '苹果手机隐藏功能分享' },
  { keyword: '考研过来人的避坑指南' },
];

const sharedProps = {
  user: computed(() => authStore.user),
  setUser: (u) => authStore.setUser(u),
  toast,
  loading: ref(''),
  error,
  setError: (e) => error.value = e,
  setLoading: (l) => sharedProps.loading.value = l,
  doApi: null, // set below
  doStreamApi: null, // set below
  retryRef,
  abort: () => {},
  saveDraft: async (title, content, type) => {
    saving.value = true;
    try {
      await api.createDraft({ title, content, type });
      toast.success('已保存到草稿箱');
    } catch (err) {
      toast.error(err.message || '保存失败');
    } finally {
      saving.value = false;
    }
  },
  saving,
  initialValues,
};

function dismissQuickStart() {
  qsDismissed.value = true;
  appStore.setQsDismissed();
}

function doRetry() {
  if (retryRef.value && retryRef.value.fn) {
    retryRef.value.fn();
  }
}

function loadRecentTopic(item) {
  activeTab.value = 'note';
  initialValues.value = { type: 'note', input: item.input || item.title || '', content: '' };
}

function useInspiration(item) {
  activeTab.value = 'note';
  initialValues.value = { type: 'note', input: item.keyword, content: '' };
  inspireOpen.value = false;
}

// Keyboard shortcut (H5 only)
function onKeydown(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    // Trigger active tab's submit
    const refs = {
      package: packageRef.value,
      note: noteRef.value,
      rewrite: rewriteRef.value,
      deconstruct: deconstructRef.value,
      title: titleRef.value,
      hashtag: hashtagRef.value,
      expand: expandRef.value,
      clone: cloneRef.value,
      analyze: analyzeRef.value,
      competitor: competitorRef.value,
      sensitive: sensitiveRef.value,
      cover: coverRef.value,
      multi: multiRef.value,
      img2note: img2noteRef.value,
      batchunify: batchunifyRef.value,
      videoscript: videoscriptRef.value,
      commentreply: commentreplyRef.value,
    };
    refs[activeTab.value]?.submit?.();
  }
}

onMounted(() => {
  qsDismissed.value = appStore.qsDismissed;
  api.getHistory({ limit: 4 }).then(d => {
    if (d.items?.length) recentTopics.value = d.items.slice(0, 4);
  }).catch(() => {});

  // #ifdef H5
  window.addEventListener('keydown', onKeydown);
  // #endif
});

onUnmounted(() => {
  // #ifdef H5
  window.removeEventListener('keydown', onKeydown);
  // #endif
});

// Handle query params from navigation
onLoad((options) => {
  if (options?.tab) activeTab.value = options.tab;
  if (options?.topic) {
    activeTab.value = 'note';
    initialValues.value = { type: 'note', input: decodeURIComponent(options.topic), content: '' };
  }
  if (options?.style) {
    initialValues.value = { ...initialValues.value, style: decodeURIComponent(options.style) };
  }
});
</script>

<style scoped>
.editor-page { padding: 24rpx 32rpx; }

/* Credit banner */
.credit-banner {
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 16rpx;
  padding: 16rpx 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 24rpx;
  color: #92400e;
  margin-bottom: 24rpx;
}

.credit-link {
  font-size: 24rpx;
  color: #FF2442;
  font-weight: 500;
  white-space: nowrap;
}

/* Quick start */
.quick-start {
  background: linear-gradient(90deg, rgba(255,36,66,0.05), #fffbeb);
  border: 1px solid rgba(255,36,66,0.1);
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}

.qs-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.qs-title { font-size: 26rpx; font-weight: 600; display: block; }
.qs-desc { font-size: 22rpx; color: #9ca3af; display: block; margin-top: 4rpx; }
.qs-close { font-size: 28rpx; color: #d1d5db; }

.qs-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.qs-chip {
  font-size: 22rpx;
  background: #fff;
  border: 1px solid #e5e7eb;
  padding: 12rpx 20rpx;
  border-radius: 16rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 360rpx;
}

.qs-chip:active { border-color: #FF2442; color: #FF2442; }

/* Tab bar */
.tab-bar {
  display: flex;
  align-items: center;
  gap: 12rpx;
  white-space: nowrap;
  padding-bottom: 8rpx;
  margin-bottom: 24rpx;
}

.tab-btn {
  font-size: 24rpx;
  font-weight: 500;
  padding: 16rpx 24rpx;
  border-radius: 16rpx;
  border: 1px solid #e5e7eb;
  background: #fff;
  color: #6b7280;
  flex-shrink: 0;
}

.tab-active {
  background: #FF2442;
  color: #fff;
  border-color: #FF2442;
}

.tab-special {
  background: #fff;
  color: #9ca3af;
}

.tab-special-active {
  background: #f9fafb;
  color: #374151;
}

.tab-sep {
  width: 2rpx;
  height: 36rpx;
  background: #e5e7eb;
  flex-shrink: 0;
}

.tab-hint {
  font-size: 18rpx;
  color: #d1d5db;
  margin-left: auto;
  display: none;
}

@media (min-width: 768px) {
  .tab-hint { display: block; }
}

/* More tools */
.more-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24rpx;
  margin-bottom: 24rpx;
}

.more-group {
  background: #fff;
  border: 1px solid #f3f4f6;
  border-radius: 24rpx;
  padding: 24rpx;
}

.more-label {
  font-size: 18rpx;
  color: #d1d5db;
  font-weight: 500;
  margin-bottom: 16rpx;
  display: block;
}

.more-items {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.more-chip {
  font-size: 22rpx;
  padding: 12rpx 20rpx;
  border-radius: 12rpx;
  background: #f9fafb;
  color: #6b7280;
}

.more-active {
  background: #FF2442;
  color: #fff;
}

/* Error bar */
.error-bar {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  padding: 24rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
  font-size: 24rpx;
}

.retry-btn {
  background: #fee2e2;
  color: #dc2626;
  padding: 16rpx 24rpx;
  border-radius: 12rpx;
  font-size: 22rpx;
  font-weight: 500;
}

/* Inspiration */
.inspire-panel {
  background: #fff;
  border: 1px solid #f3f4f6;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
}

.inspire-title { font-size: 26rpx; font-weight: 600; display: block; margin-bottom: 16rpx; }

.inspire-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.inspire-chip {
  font-size: 22rpx;
  padding: 16rpx 24rpx;
  background: #f9fafb;
  border: 1px solid #f3f4f6;
  border-radius: 9999rpx;
  color: #374151;
}

.inspire-chip:active {
  background: rgba(255,36,66,0.05);
  color: #FF2442;
  border-color: rgba(255,36,66,0.2);
}

/* Tab placeholder */
.tab-placeholder {
  text-align: center;
  padding: 160rpx 0;
}

.placeholder-icon { font-size: 80rpx; display: block; margin-bottom: 24rpx; }
.placeholder-text { font-size: 28rpx; font-weight: 500; color: #374151; display: block; margin-bottom: 12rpx; }
.placeholder-desc { font-size: 24rpx; color: #9ca3af; display: block; }
</style>
