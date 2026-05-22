<template>
  <Layout>
    <view class="page">
      <view class="page-header">
        <text class="page-title">📅 内容日历</text>
        <text class="page-desc">规划内容发布节奏，到时间会提醒你</text>
      </view>

      <!-- Due notifications -->
      <view v-for="item in dueItems" :key="item.id" class="due-card">
        <view class="due-top">
          <text class="due-title">🔔 {{ item.title }}</text>
          <text class="due-close" @tap="handleDismiss(item.id)">✕</text>
        </view>
        <text class="due-time">计划 {{ item.scheduled_date }} {{ item.scheduled_time }}</text>
        <view class="due-actions">
          <text class="due-copy" @tap="copyText(item.content)">一键复制内容</text>
        </view>
      </view>

      <view class="cal-layout">
        <!-- Calendar grid -->
        <view class="cal-grid-wrap">
          <view class="cal-nav">
            <text class="cal-nav-btn" @tap="prevMonth">◀</text>
            <text class="cal-nav-title">{{ year }}年 {{ month }}月</text>
            <text class="cal-nav-btn" @tap="nextMonth">▶</text>
          </view>
          <view class="cal-weekdays">
            <text v-for="d in weekDays" :key="d" class="cal-wd">{{ d }}</text>
          </view>
          <view class="cal-days">
            <view
              v-for="(cell, i) in cells"
              :key="i"
              :class="['cal-day', cell ? 'has-day' : '', cell && isToday(cell) ? 'day-today' : '', cell && isSelected(cell) ? 'day-selected' : '']"
              @tap="cell && selectDate(cell)"
            >
              <text v-if="cell" class="day-num">{{ cell }}</text>
              <view v-if="cell && getDotCount(cell)" class="day-dots">
                <text
                  v-for="(dot, di) in getDots(cell)"
                  :key="di"
                  :class="['dot', dot === 'published' ? 'dot-green' : 'dot-red']"
                />
              </view>
            </view>
          </view>
        </view>

        <!-- Selected date detail -->
        <view class="cal-detail">
          <text v-if="!selectedDate" class="detail-hint">点击日期添加内容</text>
          <template v-else>
            <text class="detail-date">{{ selectedDate }}</text>
            <!-- Existing schedules -->
            <view v-for="s in dateSchedules" :key="s.id" :class="['sched-item', s.status === 'published' ? 'sched-pub' : '']">
              <text class="sched-title">{{ s.title }}</text>
              <text class="sched-time">{{ s.scheduled_time }} · {{ s.status === 'published' ? '已发布' : '待发布' }}</text>
            </view>

            <!-- Edit form -->
            <view class="edit-form">
              <view class="field">
                <text class="field-label">标题</text>
                <input v-model="form.title" class="input-field" placeholder="笔记标题" />
              </view>
              <view class="field">
                <text class="field-label">内容</text>
                <textarea v-model="form.content" class="input-field textarea" placeholder="笔记内容..." />
              </view>
              <view class="field-row">
                <view class="field half">
                  <text class="field-label">日期</text>
                  <input v-model="form.scheduledDate" class="input-field" placeholder="YYYY-MM-DD" />
                </view>
                <view class="field half">
                  <text class="field-label">时间</text>
                  <input v-model="form.scheduledTime" class="input-field" placeholder="09:00" />
                </view>
              </view>
              <view class="form-actions">
                <button class="btn-submit" :disabled="loading" @tap="handleSave">
                  {{ loading ? '保存中...' : (editId ? '更新' : '添加') }}
                </button>
                <button v-if="editId" class="btn-pub" @tap="handlePublish">标记发布</button>
                <button v-if="editId" class="btn-del" @tap="handleDelete">删除</button>
              </view>
            </view>
          </template>
        </view>
      </view>

      <!-- Upcoming -->
      <view class="card">
        <text class="card-title">📋 即将发布</text>
        <view v-if="upcoming.length" class="upcoming-list">
          <view v-for="u in upcoming" :key="u.id" class="upcoming-item">
            <view>
              <text class="up-title">{{ u.title }}</text>
              <text class="up-date">{{ u.scheduled_date }} {{ u.scheduled_time }}</text>
            </view>
          </view>
        </view>
        <text v-else class="empty-text">暂无待发布内容</text>
      </view>
    </view>
  </Layout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { api } from '../../api/endpoints';
import Layout from '../../components/layout/Layout.vue';

const currentDate = ref(new Date());
const schedules = ref([]);
const selectedDate = ref('');
const editId = ref(null);
const form = ref({ title: '', content: '', scheduledDate: '', scheduledTime: '09:00' });
const loading = ref(false);
const dueItems = ref([]);
const dismissed = ref(new Set());
let pollTimer = null;

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

const year = computed(() => currentDate.value.getFullYear());
const month = computed(() => currentDate.value.getMonth() + 1);
const monthStr = computed(() => `${year.value}-${String(month.value).padStart(2, '0')}`);

const dateSchedules = computed(() =>
  schedules.value.filter(s => s.scheduled_date === selectedDate.value)
);

const upcoming = computed(() =>
  schedules.value
    .filter(s => s.status !== 'published')
    .sort((a, b) => (a.scheduled_date || '').localeCompare(b.scheduled_date || ''))
    .slice(0, 5)
);

const cells = computed(() => {
  const y = year.value;
  const m = month.value - 1;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const firstDay = new Date(y, m, 1).getDay();
  const arr = [];
  for (let i = 0; i < firstDay; i++) arr.push(null);
  for (let d = 1; d <= daysInMonth; d++) arr.push(d);
  return arr;
});

function isToday(day) {
  const now = new Date();
  return now.getFullYear() === year.value && now.getMonth() + 1 === month.value && now.getDate() === day;
}

function isSelected(day) {
  return selectedDate.value === `${year.value}-${String(month.value).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dateKey(day) {
  return `${year.value}-${String(month.value).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getDotCount(day) {
  return getDots(day).length;
}

function getDots(day) {
  const dk = dateKey(day);
  return schedules.value.filter(s => s.scheduled_date === dk).map(s => s.status);
}

function selectDate(day) {
  const dk = dateKey(day);
  selectedDate.value = dk;
  editId.value = null;
  form.value = { title: '', content: '', scheduledDate: dk, scheduledTime: '09:00' };
}

function prevMonth() { currentDate.value = new Date(year.value, month.value - 2, 1); }
function nextMonth() { currentDate.value = new Date(year.value, month.value, 1); }

async function fetchSchedules() {
  try { const d = await api.getSchedules(monthStr.value); schedules.value = d.items || []; } catch (err) {}
}

async function fetchDue() {
  try {
    const d = await api.getDueSchedules();
    dueItems.value = (d.items || []).filter(i => !dismissed.value.has(i.id));
  } catch (err) {}
}

async function handleDismiss(id) {
  dismissed.value.add(id);
  dueItems.value = dueItems.value.filter(i => i.id !== id);
  try { await api.dismissSchedule(id); } catch (err) {}
}

async function handleSave() {
  if (!form.value.title.trim()) return;
  loading.value = true;
  try {
    if (editId.value) {
      await api.updateSchedule(editId.value, form.value);
    } else {
      await api.createSchedule(form.value);
    }
    await fetchSchedules();
    editId.value = null;
    form.value = { title: '', content: '', scheduledDate: selectedDate.value, scheduledTime: '09:00' };
  } catch (err) {} finally { loading.value = false; }
}

async function handlePublish() {
  if (!editId.value) return;
  loading.value = true;
  try { await api.publishSchedule(editId.value); await fetchSchedules(); } catch (err) {} finally { loading.value = false; }
}

async function handleDelete() {
  if (!editId.value) return;
  loading.value = true;
  try { await api.deleteSchedule(editId.value); await fetchSchedules(); editId.value = null; } catch (err) {} finally { loading.value = false; }
}

async function copyText(txt) {
  await uni.setClipboardData({ data: txt });
}

onMounted(() => {
  fetchSchedules();
  fetchDue();
  pollTimer = setInterval(fetchDue, 30000);
});

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
});
</script>

<style scoped>
.page { padding: 24rpx 32rpx; }
.page-header { margin-bottom: 32rpx; }
.page-title { font-size: 36rpx; font-weight: 700; display: block; }
.page-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; }

.due-card { background: linear-gradient(90deg, #fffbeb, #fff7ed); border: 1px solid #fde68a; border-radius: 16rpx; padding: 24rpx; margin-bottom: 16rpx; }
.due-top { display: flex; justify-content: space-between; align-items: center; }
.due-title { font-size: 26rpx; font-weight: 600; }
.due-close { font-size: 24rpx; color: #d1d5db; }
.due-time { font-size: 22rpx; color: #6b7280; display: block; margin-top: 8rpx; }
.due-actions { margin-top: 12rpx; }
.due-copy { font-size: 22rpx; color: #FF2442; font-weight: 500; }

.cal-layout { display: flex; flex-direction: column; gap: 24rpx; margin-bottom: 24rpx; }
@media (min-width: 768px) { .cal-layout { flex-direction: row; } .cal-grid-wrap { flex: 3; } .cal-detail { flex: 2; } }

.cal-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16rpx; padding: 0 8rpx; }
.cal-nav-btn { font-size: 28rpx; color: #6b7280; padding: 8rpx; }
.cal-nav-title { font-size: 28rpx; font-weight: 600; }

.cal-weekdays { display: grid; grid-template-columns: repeat(7, 1fr); margin-bottom: 8rpx; }
.cal-wd { text-align: center; font-size: 22rpx; color: #9ca3af; padding: 12rpx 0; }

.cal-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4rpx; }
.cal-day { aspect-ratio: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 12rpx; font-size: 24rpx; }
.cal-day.has-day { background: #f9fafb; }
.day-today { background: rgba(255,36,66,0.08) !important; }
.day-selected { background: #FF2442 !important; }
.day-selected .day-num { color: #fff; }
.day-num { color: #374151; }

.day-dots { display: flex; gap: 4rpx; margin-top: 4rpx; }
.dot { width: 8rpx; height: 8rpx; border-radius: 50%; }
.dot-green { background: #16a34a; }
.dot-red { background: #ef4444; }

.cal-detail { background: #fff; border: 1px solid #f3f4f6; border-radius: 24rpx; padding: 32rpx; }
.detail-hint { font-size: 24rpx; color: #9ca3af; }
.detail-date { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 16rpx; }

.sched-item { padding: 16rpx 0; border-bottom: 1px solid #f3f4f6; }
.sched-pub { opacity: 0.6; }
.sched-title { font-size: 26rpx; font-weight: 500; display: block; }
.sched-time { font-size: 22rpx; color: #6b7280; }

.edit-form { margin-top: 32rpx; padding-top: 24rpx; border-top: 1px solid #e5e7eb; }
.field { margin-bottom: 16rpx; }
.field-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 8rpx; }
.field-row { display: flex; gap: 12rpx; }
.half { flex: 1; }
.input-field { width: 100%; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12rpx; padding: 16rpx 20rpx; font-size: 24rpx; box-sizing: border-box; }
.textarea { height: 160rpx; resize: none; }
.form-actions { display: flex; gap: 12rpx; margin-top: 16rpx; }
.btn-submit { flex: 1; background: #FF2442; color: #fff; font-size: 24rpx; padding: 20rpx; border-radius: 16rpx; border: none; }
.btn-pub { background: #16a34a; color: #fff; font-size: 24rpx; padding: 20rpx 24rpx; border-radius: 16rpx; border: none; }
.btn-del { background: #fef2f2; color: #dc2626; font-size: 24rpx; padding: 20rpx 24rpx; border-radius: 16rpx; border: none; }

.card { background: #fff; border-radius: 24rpx; padding: 32rpx; border: 1px solid #f3f4f6; }
.card-title { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 16rpx; }
.upcoming-list { display: flex; flex-direction: column; gap: 12rpx; }
.upcoming-item { display: flex; justify-content: space-between; align-items: center; padding: 16rpx; background: #f9fafb; border-radius: 12rpx; }
.up-title { font-size: 24rpx; font-weight: 500; display: block; }
.up-date { font-size: 20rpx; color: #9ca3af; }
.empty-text { font-size: 24rpx; color: #9ca3af; }
</style>
