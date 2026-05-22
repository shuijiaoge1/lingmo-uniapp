<template>
  <Layout>
    <view class="page">
      <view class="page-header">
        <text class="page-title">⚙️ 管理面板</text>
      </view>

      <!-- Auth gate -->
      <view v-if="!authed" class="card">
        <text class="card-title">请输入管理密钥</text>
        <view class="field">
          <input v-model="key" class="input-field" type="password" placeholder="输入 admin key..." />
        </view>
        <button class="btn-submit" :disabled="!key.trim()" @tap="handleAuth">验证</button>
        <text v-if="authError" class="error-text">{{ authError }}</text>
      </view>

      <template v-else>
        <view class="toolbar">
          <button class="btn-refresh" :disabled="loading" @tap="fetchOrders">
            {{ loading ? '刷新中...' : '刷新订单' }}
          </button>
          <text class="order-count">{{ orders.length }} 条待处理</text>
        </view>

        <view v-if="orders.length" class="order-list">
          <view v-for="o in orders" :key="o.id" class="order-card">
            <view class="order-top">
              <text class="order-user">{{ o.nickname || o.email }}</text>
              <text :class="['order-plan', o.plan === 'enterprise' ? 'plan-ent' : '']">{{ o.plan === 'enterprise' ? '企业版' : 'Pro' }}</text>
            </view>
            <text class="order-email">{{ o.email }}</text>
            <view class="order-meta">
              <text class="order-trade">交易号: {{ o.trade_no }}</text>
              <text class="order-date">{{ o.created_at }}</text>
            </view>
            <view class="order-actions">
              <button class="btn-activate" @tap="handleActivate(o.id)">确认开通</button>
              <button class="btn-reject" @tap="handleReject(o.id)">拒绝</button>
            </view>
          </view>
        </view>
        <view v-else-if="!loading" class="empty-state">
          <text class="empty-icon">📭</text>
          <text class="empty-text">暂无待处理订单</text>
        </view>
      </template>
    </view>
  </Layout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../../api/endpoints';
import Layout from '../../components/layout/Layout.vue';

const key = ref('');
const authed = ref(false);
const authError = ref('');
const orders = ref([]);
const loading = ref(false);

onMounted(() => {
  const saved = uni.getStorageSync('admin_key');
  if (saved) { key.value = saved; handleAuth(); }
});

async function handleAuth() {
  if (!key.value.trim()) return;
  loading.value = true;
  authError.value = '';
  try {
    const d = await api.adminPendingOrders(key.value.trim());
    authed.value = true;
    orders.value = d.orders || [];
    uni.setStorageSync('admin_key', key.value.trim());
  } catch (err) { authError.value = err.message || '密钥错误'; }
  finally { loading.value = false; }
}

async function fetchOrders() {
  loading.value = true;
  try { const d = await api.adminPendingOrders(key.value.trim()); orders.value = d.orders || []; }
  catch (err) {} finally { loading.value = false; }
}

async function handleActivate(id) {
  loading.value = true;
  try { await api.adminActivateOrder(key.value.trim(), id); orders.value = orders.value.filter(o => o.id !== id); }
  catch (err) {} finally { loading.value = false; }
}

async function handleReject(id) {
  loading.value = true;
  try { await api.adminRejectOrder(key.value.trim(), id); orders.value = orders.value.filter(o => o.id !== id); }
  catch (err) {} finally { loading.value = false; }
}
</script>

<style scoped>
.page { padding: 24rpx 32rpx; }
.page-header { margin-bottom: 32rpx; }
.page-title { font-size: 36rpx; font-weight: 700; display: block; }

.card { background: #fff; border-radius: 24rpx; padding: 32rpx; border: 1px solid #f3f4f6; margin-bottom: 24rpx; }
.card-title { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 24rpx; }

.field { margin-bottom: 20rpx; }
.input-field { width: 100%; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12rpx; padding: 20rpx; font-size: 26rpx; box-sizing: border-box; }

.btn-submit { width: 100%; background: #FF2442; color: #fff; font-size: 26rpx; padding: 24rpx; border-radius: 16rpx; border: none; }
.error-text { font-size: 22rpx; color: #dc2626; display: block; margin-top: 12rpx; }

.toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; }
.btn-refresh { background: #f3f4f6; color: #374151; font-size: 24rpx; padding: 16rpx 32rpx; border-radius: 12rpx; border: none; }
.order-count { font-size: 24rpx; color: #6b7280; }

.order-list { display: flex; flex-direction: column; gap: 16rpx; }
.order-card { background: #fff; border: 1px solid #f3f4f6; border-radius: 24rpx; padding: 32rpx; }
.order-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8rpx; }
.order-user { font-size: 28rpx; font-weight: 600; }
.order-plan { font-size: 22rpx; background: #FF2442; color: #fff; padding: 6rpx 16rpx; border-radius: 8rpx; }
.plan-ent { background: #7c3aed; }
.order-email { font-size: 22rpx; color: #6b7280; display: block; margin-bottom: 8rpx; }
.order-meta { display: flex; flex-direction: column; gap: 4rpx; margin-bottom: 16rpx; }
.order-trade { font-size: 20rpx; color: #9ca3af; }
.order-date { font-size: 20rpx; color: #9ca3af; }
.order-actions { display: flex; gap: 12rpx; }
.btn-activate { flex: 1; background: #16a34a; color: #fff; font-size: 24rpx; padding: 20rpx; border-radius: 16rpx; border: none; }
.btn-reject { flex: 1; background: #f3f4f6; color: #6b7280; font-size: 24rpx; padding: 20rpx; border-radius: 16rpx; border: none; }

.empty-state { text-align: center; padding: 128rpx 0; }
.empty-icon { font-size: 64rpx; display: block; margin-bottom: 16rpx; }
.empty-text { font-size: 24rpx; color: #9ca3af; }
</style>
