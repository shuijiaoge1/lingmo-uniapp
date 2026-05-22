<template>
  <Layout>
    <view class="dashboard">
      <!-- Load error banner -->
      <view v-if="loadError" class="error-banner">
        <text>⚠️ {{ loadError }}</text>
        <text class="retry-link" @tap="reloadData">刷新</text>
      </view>

      <!-- Email verification banner -->
      <view v-if="user && !user.isGuest && !user.emailVerified" class="verify-banner">
        <text>📧 邮箱未验证，请检查收件箱（或垃圾邮件）</text>
        <text class="verify-link" @tap="resendVerify">重新发送</text>
      </view>

      <!-- Hero creation area -->
      <view class="hero">
        <text class="hero-title">AI 小红书创作助手</text>
        <text class="hero-desc">输入想法，一键生成标题·正文·标签·封面</text>

        <view class="hero-input-row">
          <input
            v-model="qTopic"
            class="hero-input"
            placeholder="写下你想创作的主题，例如：冬季保湿面霜推荐..."
            @confirm="handleCreate"
          />
          <text :class="['hero-btn', !qTopic.trim() ? 'hero-btn-disabled' : '']" @tap="handleCreate">
            🚀 开始创作
          </text>
        </view>

        <view class="hero-styles">
          <text
            v-for="s in STYLES"
            :key="s.id"
            :class="['style-chip', qStyle === s.id ? 'style-active' : '']"
            @tap="qStyle = s.id"
          >
            {{ s.icon }} {{ s.label }}
          </text>
        </view>

        <text class="hero-credits">
          {{ creditsText }}
        </text>
      </view>

      <!-- Stats row -->
      <view class="stats-row">
        <view
          v-for="stat in statsItems"
          :key="stat.key"
          :class="['stat-card', activePanel === stat.key ? 'stat-active' : '']"
          @tap="togglePanel(stat.key)"
        >
          <text class="stat-icon">{{ stat.icon }}</text>
          <text class="stat-value">{{ stat.value }}</text>
          <view class="stat-bottom">
            <text class="stat-label">{{ stat.label }}</text>
            <text class="stat-arrow">{{ activePanel === stat.key ? '▴' : '▾' }}</text>
          </view>
        </view>
      </view>

      <!-- Analytics dashboard -->
      <view v-if="analytics && analytics.monthCount > 0" class="card">
        <text class="section-title">📊 创作分析</text>
        <view class="analytics-grid">
          <view class="analytic-item analytic-red">
            <text class="analytic-value">{{ analytics.monthCount }}</text>
            <text class="analytic-label">本月创作</text>
          </view>
          <view class="analytic-item analytic-blue">
            <text class="analytic-value">{{ analytics.weekCount }}</text>
            <text class="analytic-label">本周创作</text>
          </view>
          <view class="analytic-item analytic-amber">
            <text class="analytic-value">{{ analytics.activeDays }}</text>
            <text class="analytic-label">活跃天数</text>
          </view>
          <view class="analytic-item analytic-green">
            <text class="analytic-value">{{ analytics.totalWords > 1000 ? (analytics.totalWords / 1000).toFixed(1) + 'k' : analytics.totalWords }}</text>
            <text class="analytic-label">总字数</text>
          </view>
        </view>

        <view class="charts-row">
          <!-- Weekly bar chart -->
          <view class="chart-block">
            <text class="chart-title">本周每日创作趋势</text>
            <view class="bar-chart">
              <view v-for="(count, i) in analytics.weekDays" :key="i" class="bar-col">
                <text class="bar-count">{{ count || 0 }}</text>
                <view class="bar-bg">
                  <view class="bar-fill" :style="{ height: barHeight(count) }" />
                </view>
                <text class="bar-label">{{ weekLabels[i] }}</text>
              </view>
            </view>
          </view>

          <!-- Type distribution -->
          <view class="chart-block">
            <text class="chart-title">创作类型分布</text>
            <view v-for="[type, count] in analytics.typeCount" :key="type" class="type-row">
              <text class="type-label">{{ type }}</text>
              <view class="type-bar-bg">
                <view class="type-bar-fill" :style="{ width: typePercent(count) + '%' }" />
              </view>
              <text class="type-pct">{{ typePercent(count) }}%</text>
            </view>
          </view>
        </view>
      </view>

      <!-- Empty state -->
      <view v-else-if="analytics" class="card empty-analytics">
        <text class="empty-icon">🚀</text>
        <text class="empty-title">开始你的第一条创作吧</text>
        <text class="empty-desc">创作后这里将显示创作分析和数据统计</text>
      </view>

      <!-- History panel -->
      <view v-if="activePanel === 'history' && fullHistory" class="card">
        <view class="panel-header">
          <text class="section-title">✍️ 创作历史 ({{ fullHistory.length }})</text>
          <text class="panel-close" @tap="activePanel = null">收起</text>
        </view>
        <view class="panel-filters">
          <input v-model="historySearch" class="filter-input" placeholder="搜索标题或内容..." />
          <picker :value="historyTypeIdx" :range="historyTypes" @change="onHistoryTypeChange">
            <text class="filter-picker">{{ historyTypes[historyTypeIdx] }}</text>
          </picker>
          <text class="search-btn" @tap="searchHistory">搜索</text>
        </view>
        <view v-if="fullHistory.length === 0" class="panel-empty">
          {{ historySearch ? '没有匹配结果' : '还没有创作记录' }}
        </view>
        <view v-else class="history-grid">
          <view
            v-for="item in fullHistory"
            :key="item.id"
            class="history-item"
            @tap="goEditor({ reuse: item.id, type: item.type })"
          >
            <view class="history-item-top">
              <text class="history-type">{{ typeLabels[item.type] || item.type }}</text>
              <text class="history-date">{{ (item.created_at || '').substring(0, 10) }}</text>
            </view>
            <text class="history-preview">{{ (item.input || '').substring(0, 60) || '创作记录' }}</text>
          </view>
        </view>
      </view>

      <!-- Drafts panel -->
      <view v-if="activePanel === 'drafts' && fullDrafts" class="card">
        <view class="panel-header">
          <text class="section-title">📄 全部草稿 ({{ fullDrafts.length }})</text>
          <text class="panel-close" @tap="activePanel = null; selectedDrafts.clear()">收起</text>
        </view>
        <view v-if="fullDrafts.length === 0" class="panel-empty">暂无草稿</view>
        <view v-else class="drafts-grid">
          <view
            v-for="draft in filteredDrafts"
            :key="draft.id"
            :class="['draft-item', selectedDrafts.has(draft.id) ? 'draft-selected' : '']"
            @tap="goEditor({ draft: draft.id, type: draft.type })"
          >
            <checkbox
              :checked="selectedDrafts.has(draft.id)"
              @tap.stop=""
              @change="toggleDraftSelect(draft.id)"
              class="draft-checkbox"
            />
            <view class="draft-info">
              <text class="draft-type-badge">{{ typeLabels[draft.type] || draft.type }}</text>
              <text class="draft-title">{{ draft.title || '未命名' }}</text>
              <text class="draft-preview">{{ (draft.content || '').substring(0, 60) }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- Favorites panel -->
      <view v-if="activePanel === 'favorites' && favorites" class="card">
        <view class="panel-header">
          <text class="section-title">⭐ 我的收藏 ({{ favorites.length }})</text>
          <text class="panel-close" @tap="activePanel = null">收起</text>
        </view>
        <view v-if="favorites.length === 0" class="panel-empty">还没有收藏内容，在生成结果中点击 ☆ 收藏</view>
        <view v-else class="favorites-grid">
          <view v-for="fav in favorites" :key="fav.id" class="favorite-item">
            <view class="favorite-top">
              <text class="draft-type-badge">{{ typeLabels[fav.type] || fav.type }}</text>
              <text class="favorite-delete" @tap="deleteFavorite(fav.id)">删除</text>
            </view>
            <text class="favorite-title">{{ fav.title || '未命名' }}</text>
            <text class="favorite-preview">{{ (fav.content || '').substring(0, 80) }}</text>
          </view>
        </view>
      </view>

      <!-- Bottom grid: Hot topics + Quick tools -->
      <view class="bottom-grid">
        <!-- Hot topics -->
        <view class="card">
          <view class="card-header">
            <text class="section-title">🔥 {{ hotSource === 'curated' ? '热门话题' : '实时热榜' }}</text>
            <text class="refresh-btn" @tap="refreshTopics">
              {{ hotRefreshing ? '刷新中...' : '刷新' }}
            </text>
          </view>
          <view v-if="hotTopics.length === 0" class="panel-empty">暂无热门话题</view>
          <view v-else class="topics-wrap">
            <text
              v-for="(topic, i) in hotTopics.slice(0, 12)"
              :key="topic.id || i"
              class="topic-chip"
              @tap="goEditor({ topic: topic.keyword })"
            >
              {{ topic.keyword }}
            </text>
          </view>
        </view>

        <!-- Quick tools -->
        <view class="card">
          <text class="section-title">⚡ 快捷工具</text>
          <view class="tools-grid">
            <view
              v-for="tool in quickTools"
              :key="tool.label"
              class="tool-item"
              @tap="goEditor(tool.params)"
            >
              <text class="tool-icon">{{ tool.icon }}</text>
              <text class="tool-label">{{ tool.label }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- Drafts & Upcoming -->
      <view class="bottom-grid">
        <view class="card">
          <view class="card-header">
            <text class="section-title">📄 最近草稿</text>
            <text v-if="drafts.length > 0" class="view-all" @tap="uni.switchTab({ url: '/pages/editor/index' })">查看全部</text>
          </view>
          <view v-if="drafts.length === 0" class="card-empty">
            <text class="empty-icon-lg">📝</text>
            <text>还没有草稿，开始创作你的第一篇笔记吧</text>
          </view>
          <view v-else>
            <view v-for="draft in drafts.slice(0, 5)" :key="draft.id" class="draft-row" @tap="goEditor({ draft: draft.id, type: draft.type })">
              <text class="draft-type-badge">{{ typeLabels[draft.type] || draft.type }}</text>
              <text class="draft-title">{{ draft.title || '未命名' }}</text>
              <text class="edit-arrow">编辑 →</text>
            </view>
          </view>
        </view>

        <view class="card">
          <view class="card-header">
            <text class="section-title">📅 即将发布</text>
            <text v-if="upcoming.length > 0" class="view-all" @tap="uni.switchTab({ url: '/pages/calendar/index' })">查看日历</text>
          </view>
          <view v-if="upcoming.length === 0" class="card-empty">
            <text class="empty-icon-lg">🗓️</text>
            <text>还没有排期，去日历页面规划发布时间</text>
          </view>
          <view v-else>
            <view v-for="s in upcoming.slice(0, 5)" :key="s.id" class="upcoming-row">
              <text class="upcoming-date">{{ s.scheduled_date }}</text>
              <text class="upcoming-title">{{ s.title }}</text>
              <text class="upcoming-time">{{ s.scheduled_time || '09:00' }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </Layout>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../api/endpoints';
import Layout from '../../components/layout/Layout.vue';
import { STYLES } from '../../components/editor/shared/utils';

const authStore = useAuthStore();
const user = computed(() => authStore.user);

const creditsText = computed(() => {
  const u = authStore.user;
  if (!u) return '今日剩余 0 次';
  if (u.plan !== 'free') return '会员无限创作';
  return '今日剩余 ' + (u.credits || 0) + ' 次';
});

const hotTopics = ref([]);
const hotSource = ref('curated');
const hotRefreshing = ref(false);
const history = ref([]);
const fullHistory = ref(null);
const drafts = ref([]);
const fullDrafts = ref(null);
const upcoming = ref([]);
const favorites = ref(null);
const stats = reactive({ total: 0, draftCount: 0, upcomingCount: 0 });
const activePanel = ref(null);
const historySearch = ref('');
const historyTypeIdx = ref(0);
const selectedDrafts = ref(new Set());
const draftSearch = ref('');
const analytics = ref(null);
const loadError = ref('');
const loading = ref(true);

const qTopic = ref('');
const qStyle = ref('推荐');

const historyTypes = ['全部类型', '写笔记', '标题优化', '标签', '扩写', '改写', '分析', '封面', '视频脚本'];
const historyTypeKeys = ['', 'note', 'title', 'hashtags', 'expand', 'rewrite', 'analysis', 'cover_prompt', 'video_script'];
const weekLabels = ['一', '二', '三', '四', '五', '六', '日'];

const typeLabels = {
  note: '📝 写笔记', expand: '📄 扩写', rewrite: '🔄 改写',
  analysis: '📊 分析', cover_prompt: '🎨 封面', cover_image: '🎨 封面图',
  sensitive: '🛡️ 审核', title: '💡 标题', hashtags: '🏷️ 标签', multi: '🌐 多平台',
  competitor: '🔍 竞品', clone_rewrite: '🧬 克隆', package: '🚀 一键创作', deconstruct: '🔬 拆解',
};

const filteredDrafts = computed(() => {
  if (!fullDrafts.value) return [];
  return fullDrafts.value.filter(d => {
    if (!draftSearch.value) return true;
    return (d.title || '').includes(draftSearch.value) || (d.content || '').includes(draftSearch.value);
  });
});

const quickTools = [
  { icon: '🌟', label: '好物推荐', params: { style: '推荐' } },
  { icon: '🎭', label: '品牌人设', params: {} },
  { icon: '🧬', label: '克隆改写', params: { tab: 'clone' } },
  { icon: '🔬', label: '爆款拆解', params: { tab: 'deconstruct' } },
  { icon: '📷', label: '图转笔记', params: { tab: 'img2note' } },
  { icon: '📅', label: '发布日历', params: {} },
];

const statsItems = computed(() => [
  { key: 'history', icon: '✍️', value: stats.total || 0, label: '累计创作' },
  { key: 'drafts', icon: '📄', value: stats.draftCount, label: '草稿箱' },
  { key: 'upcoming', icon: '📅', value: stats.upcomingCount, label: '待发布' },
  { key: 'favorites', icon: '⭐', value: '收藏', label: '精华内容' },
]);

function barHeight(count) {
  const maxVal = Math.max(...(analytics.value?.weekDays || []), 1);
  return Math.max(4, (count / maxVal) * 100) + '%';
}

function typePercent(count) {
  if (!analytics.value?.monthCount) return 0;
  return Math.round((count / analytics.value.monthCount) * 100);
}

function handleCreate() {
  if (!qTopic.value.trim()) return;
  uni.navigateTo({
    url: `/pages/editor/index?topic=${encodeURIComponent(qTopic.value.trim())}&style=${qStyle.value}`,
  });
}

function goEditor(params = {}) {
  const parts = [];
  for (const [k, v] of Object.entries(params)) {
    if (v) parts.push(`${k}=${encodeURIComponent(v)}`);
  }
  const qs = parts.length > 0 ? '?' + parts.join('&') : '';
  uni.navigateTo({ url: '/pages/editor/index' + qs });
}

async function togglePanel(key) {
  if (activePanel.value === key) {
    activePanel.value = null;
    return;
  }
  activePanel.value = key;

  if (key === 'history') {
    const d = await api.getHistory({ limit: 50 });
    fullHistory.value = d.items;
  } else if (key === 'drafts') {
    const d = await api.getDrafts();
    fullDrafts.value = d.items;
  } else if (key === 'favorites') {
    const d = await api.getFavorites();
    favorites.value = d.items;
  }
}

function toggleDraftSelect(id) {
  const next = new Set(selectedDrafts.value);
  next.has(id) ? next.delete(id) : next.add(id);
  selectedDrafts.value = next;
}

function onHistoryTypeChange(e) {
  historyTypeIdx.value = e.detail.value;
  searchHistory();
}

async function searchHistory() {
  const type = historyTypeKeys[historyTypeIdx.value];
  const d = await api.getHistory({ search: historySearch.value, type, limit: 50 });
  fullHistory.value = d.items;
}

async function deleteFavorite(id) {
  await api.deleteFavorite(id);
  favorites.value = favorites.value.filter(f => f.id !== id);
}

async function refreshTopics() {
  hotRefreshing.value = true;
  try {
    const d = await api.refreshHotTopics();
    if (d.topics?.length) {
      hotTopics.value = d.topics;
      hotSource.value = d.source || 'curated';
    }
  } catch {}
  hotRefreshing.value = false;
}

async function resendVerify() {
  try {
    await api.resendVerification();
    uni.showToast({ title: '验证邮件已重新发送', icon: 'success' });
  } catch (e) {
    uni.showToast({ title: e.message || '发送失败', icon: 'error' });
  }
}

async function reloadData() {
  loadError.value = '';
  loading.value = true;
  await loadAllData();
}

async function loadAllData() {
  try {
    const [
      hotRes, histRes, histAllRes, draftRes, upRes,
    ] = await Promise.allSettled([
      api.getHotTopics(),
      api.getHistory({ limit: 6 }),
      api.getHistory({ limit: 200 }),
      api.getDrafts(),
      api.getUpcoming(),
    ]);

    if (hotRes.status === 'fulfilled') {
      const d = hotRes.value;
      hotTopics.value = d.topics;
      hotSource.value = d.source || 'curated';
    }
    if (histRes.status === 'fulfilled') {
      history.value = histRes.value.items;
      stats.total = histRes.value.total;
    }
    if (histAllRes.status === 'fulfilled') {
      computeAnalytics(histAllRes.value.items);
    }
    if (draftRes.status === 'fulfilled') {
      drafts.value = draftRes.value.items;
      stats.draftCount = draftRes.value.items.length;
    }
    if (upRes.status === 'fulfilled') {
      upcoming.value = upRes.value.items;
      stats.upcomingCount = upRes.value.items.length;
    }
  } catch {}
  loading.value = false;
}

function computeAnalytics(items) {
  if (!items?.length) return;
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay() + 1);
  weekStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const weekDays = Array(7).fill(0);
  const typeCount = {};
  let monthCount = 0, weekCount = 0, totalWords = 0;
  const activeDaysSet = new Set();

  for (const item of items) {
    const d = new Date(item.created_at);
    const dayStr = d.toISOString().slice(0, 10);
    const label = typeLabels[item.type] || item.type || '其他';
    typeCount[label] = (typeCount[label] || 0) + 1;
    totalWords += (item.content || '').length;
    if (d >= monthStart) {
      monthCount++;
      activeDaysSet.add(dayStr);
      if (d >= weekStart) {
        weekCount++;
        const dayIdx = (d.getDay() + 6) % 7;
        weekDays[dayIdx]++;
      }
    }
  }

  analytics.value = {
    monthCount, weekCount, weekDays,
    activeDays: activeDaysSet.size,
    totalWords,
    typeCount: Object.entries(typeCount).sort((a, b) => b[1] - a[1]).slice(0, 6),
  };
}

onMounted(loadAllData);
</script>

<style scoped>
.dashboard { padding: 24rpx 32rpx; }

/* Hero */
.hero {
  background: linear-gradient(135deg, #FF2442, #f87171);
  border-radius: 32rpx;
  padding: 48rpx 32rpx;
  margin-bottom: 40rpx;
  color: #fff;
  text-align: center;
}

.hero-title {
  font-size: 48rpx;
  font-weight: 700;
  display: block;
  margin-bottom: 8rpx;
}

.hero-desc {
  font-size: 24rpx;
  opacity: 0.9;
  display: block;
  margin-bottom: 32rpx;
}

.hero-input-row {
  display: flex;
  gap: 12rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 12rpx;
}

.hero-input {
  flex: 1;
  padding: 20rpx 24rpx;
  font-size: 26rpx;
  color: #1a1a1a;
  border-radius: 16rpx;
  outline: none;
}

.hero-btn {
  background-color: #FF2442;
  color: #fff;
  padding: 20rpx 32rpx;
  border-radius: 16rpx;
  font-size: 24rpx;
  font-weight: 700;
  white-space: nowrap;
}

.hero-btn-disabled { opacity: 0.5; }

.hero-styles {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12rpx;
  margin-top: 24rpx;
}

.style-chip {
  padding: 12rpx 24rpx;
  border-radius: 9999rpx;
  font-size: 22rpx;
  font-weight: 500;
  background: rgba(255,255,255,0.2);
  color: #fff;
}

.style-active {
  background: #fff;
  color: #FF2442;
}

.hero-credits {
  font-size: 22rpx;
  opacity: 0.8;
  margin-top: 16rpx;
  display: block;
}

/* Stats */
.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16rpx;
  margin-bottom: 40rpx;
}

.stat-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  text-align: center;
  border: 1px solid #e5e7eb;
}

.stat-active { border-color: #FF2442; }

.stat-icon { font-size: 36rpx; display: block; }

.stat-value {
  font-size: 40rpx;
  font-weight: 700;
  display: block;
  margin: 8rpx 0;
}

.stat-bottom {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
}

.stat-label { font-size: 20rpx; color: #9ca3af; }
.stat-arrow { font-size: 18rpx; color: #d1d5db; }

/* Analytics */
.analytics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16rpx;
  margin-bottom: 32rpx;
}

.analytic-item {
  border-radius: 24rpx;
  padding: 24rpx;
  text-align: center;
}

.analytic-red { background: linear-gradient(135deg, rgba(255,36,66,0.05), rgba(255,36,66,0.1)); }
.analytic-blue { background: linear-gradient(135deg, #eff6ff, #dbeafe); }
.analytic-amber { background: linear-gradient(135deg, #fffbeb, #fef3c7); }
.analytic-green { background: linear-gradient(135deg, #f0fdf4, #dcfce7); }

.analytic-value {
  font-size: 44rpx;
  font-weight: 700;
  display: block;
}

.analytic-red .analytic-value { color: #FF2442; }
.analytic-blue .analytic-value { color: #2563eb; }
.analytic-amber .analytic-value { color: #d97706; }
.analytic-green .analytic-value { color: #16a34a; }

.analytic-label { font-size: 20rpx; color: #9ca3af; }

/* Charts */
.charts-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40rpx;
}

.chart-title { font-size: 22rpx; font-weight: 500; color: #6b7280; margin-bottom: 16rpx; display: block; }

.bar-chart {
  display: flex;
  align-items: flex-end;
  gap: 12rpx;
  height: 200rpx;
}

.bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
  height: 100%;
}

.bar-count { font-size: 18rpx; color: #6b7280; }
.bar-label { font-size: 18rpx; color: #9ca3af; }

.bar-bg {
  flex: 1;
  width: 100%;
  background: rgba(255,36,66,0.1);
  border-radius: 8rpx 8rpx 0 0;
  display: flex;
  align-items: flex-end;
}

.bar-fill {
  width: 100%;
  background: #FF2442;
  border-radius: 8rpx 8rpx 0 0;
}

.type-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 12rpx;
}

.type-label { font-size: 18rpx; color: #6b7280; width: 120rpx; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.type-bar-bg {
  flex: 1;
  height: 32rpx;
  background: #f3f4f6;
  border-radius: 9999rpx;
  overflow: hidden;
}

.type-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, rgba(255,36,66,0.6), #FF2442);
  border-radius: 9999rpx;
}

.type-pct { font-size: 18rpx; color: #9ca3af; width: 64rpx; text-align: right; flex-shrink: 0; }

/* Cards & Panels */
.card {
  background: #fff;
  border-radius: 24rpx;
  border: 1px solid #f3f4f6;
  padding: 32rpx;
  margin-bottom: 32rpx;
}

.section-title { font-size: 26rpx; font-weight: 600; }

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.panel-close { font-size: 22rpx; color: #9ca3af; }

.panel-filters {
  display: flex;
  gap: 12rpx;
  margin-bottom: 24rpx;
}

.filter-input {
  flex: 1;
  border: 1px solid #e5e7eb;
  border-radius: 12rpx;
  padding: 16rpx 24rpx;
  font-size: 22rpx;
}

.filter-picker {
  border: 1px solid #e5e7eb;
  border-radius: 12rpx;
  padding: 16rpx;
  font-size: 22rpx;
  color: #6b7280;
  white-space: nowrap;
}

.search-btn {
  background: #f3f4f6;
  padding: 16rpx 24rpx;
  border-radius: 12rpx;
  font-size: 22rpx;
}

.panel-empty {
  text-align: center;
  font-size: 24rpx;
  color: #9ca3af;
  padding: 80rpx 0;
}

/* History grid */
.history-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.history-item {
  background: #f9fafb;
  padding: 24rpx;
  border-radius: 16rpx;
  border: 1px solid #f3f4f6;
}

.history-item-top {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 8rpx;
}

.history-type {
  font-size: 20rpx;
  background: #fff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  border: 1px solid #e5e7eb;
}

.history-date { font-size: 20rpx; color: #9ca3af; }
.history-preview { font-size: 24rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; }

/* Drafts grid */
.drafts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.draft-item {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  padding: 24rpx;
  border-radius: 16rpx;
  background: #f9fafb;
  border: 1px solid #f3f4f6;
}

.draft-selected {
  background: rgba(255,36,66,0.05);
  border-color: rgba(255,36,66,0.2);
}

.draft-checkbox { flex-shrink: 0; margin-top: 4rpx; }

.draft-info { flex: 1; min-width: 0; }

.draft-type-badge {
  font-size: 20rpx;
  background: #fff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  border: 1px solid #e5e7eb;
  display: inline-block;
  margin-bottom: 8rpx;
}

.draft-title {
  font-size: 26rpx;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

.draft-preview {
  font-size: 22rpx;
  color: #9ca3af;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
  margin-top: 4rpx;
}

/* Favorites */
.favorites-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.favorite-item {
  background: #f9fafb;
  padding: 24rpx;
  border-radius: 16rpx;
  border: 1px solid #f3f4f6;
}

.favorite-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8rpx;
}

.favorite-delete { font-size: 20rpx; color: #d1d5db; }
.favorite-title { font-size: 26rpx; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; }
.favorite-preview { font-size: 22rpx; color: #9ca3af; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; margin-top: 4rpx; }

/* Bottom grid */
.bottom-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24rpx;
  margin-bottom: 32rpx;
}

/* Topics */
.topics-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.topic-chip {
  padding: 16rpx 24rpx;
  background: #f9fafb;
  border: 1px solid #f3f4f6;
  border-radius: 9999rpx;
  font-size: 22rpx;
  color: #374151;
}

.topic-chip:active { background: rgba(255,36,66,0.05); color: #FF2442; }

/* Tools */
.tools-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
}

.tool-item {
  padding: 24rpx;
  border-radius: 24rpx;
  background: #f9fafb;
  text-align: center;
  border: 1px solid #f3f4f6;
}

.tool-item:active {
  background: rgba(255,36,66,0.05);
  border-color: rgba(255,36,66,0.2);
}

.tool-icon { font-size: 40rpx; display: block; }
.tool-label { font-size: 22rpx; color: #374151; margin-top: 8rpx; display: block; }

/* Draft rows */
.draft-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 0;
  border-bottom: 1px solid #f9fafb;
}

.edit-arrow { font-size: 20rpx; color: #9ca3af; margin-left: auto; }

/* Upcoming */
.upcoming-row {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 20rpx 0;
  border-bottom: 1px solid #f9fafb;
}

.upcoming-date { font-size: 22rpx; color: #FF2442; font-weight: 500; width: 180rpx; flex-shrink: 0; }
.upcoming-title { font-size: 24rpx; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.upcoming-time { font-size: 20rpx; color: #9ca3af; }

/* Card empty */
.card-empty {
  text-align: center;
  padding: 80rpx 0;
  font-size: 24rpx;
  color: #9ca3af;
}

.empty-icon-lg {
  font-size: 56rpx;
  display: block;
  margin-bottom: 16rpx;
}

.empty-analytics {
  text-align: center;
  padding: 80rpx 0;
}

.empty-icon { font-size: 72rpx; display: block; }
.empty-title { font-size: 28rpx; font-weight: 500; color: #374151; display: block; margin: 16rpx 0 8rpx; }
.empty-desc { font-size: 22rpx; color: #9ca3af; display: block; }

/* Banners */
.error-banner {
  background: #fef2f2;
  color: #dc2626;
  padding: 24rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
  font-size: 24rpx;
}

.retry-link { color: #f87171; font-size: 22rpx; font-weight: 500; }

.verify-banner {
  background: #fffbeb;
  color: #92400e;
  padding: 24rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
  font-size: 24rpx;
}

.verify-link { color: #d97706; font-size: 22rpx; font-weight: 500; text-decoration: underline; }

.view-all { font-size: 22rpx; color: #FF2442; }
.refresh-btn { font-size: 22rpx; color: #9ca3af; }
</style>
