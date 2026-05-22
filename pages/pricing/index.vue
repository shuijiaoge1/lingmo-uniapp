<template>
  <Layout>
    <view class="page">
      <view class="page-header">
        <text class="page-title">升级会员</text>
        <text class="page-desc">解锁无限次创作，提升效率</text>
      </view>

      <view v-if="authStore.isGuest" class="guest-guard">
        <text class="guest-icon">锁</text>
        <text class="guest-title">请先注册账号</text>
        <text class="guest-desc">注册后即可订阅会员，解锁全部功能</text>
        <button class="btn-submit" @tap="goRegister">免费注册</button>
      </view>

      <template v-else>
        <view v-if="msg" class="msg-banner" :class="msgType === 'error' ? 'msg-error' : 'msg-success'">
          <text>{{ msg }}</text>
        </view>

        <view class="plan-grid">
          <view v-for="plan in plans" :key="plan.id" class="plan-card" :class="plan.highlighted ? 'plan-highlight' : ''">
            <text v-if="plan.badge" class="plan-badge">{{ plan.badge }}</text>
            <text class="plan-name">{{ plan.name }}</text>
            <text class="plan-price">{{ plan.price }}</text>
            <view class="plan-features">
              <view v-for="(f, fi) in plan.features" :key="fi" class="plan-feat">
                <text class="feat-check">OK</text>
                <text class="feat-text">{{ f }}</text>
              </view>
            </view>
            <button
              v-if="plan.id === 'enterprise'"
              class="plan-btn btn-outline"
              @tap="copyEmail"
            >联系客服</button>
            <button
              v-else-if="plan.id === 'free'"
              class="plan-btn btn-outline"
              disabled
            >{{ userPlan === 'free' ? '当前方案' : '免费使用' }}</button>
            <button
              v-else
              class="plan-btn btn-primary"
              :disabled="userPlan === plan.id"
              @tap="openPay(plan)"
            >{{ getPlanButtonLabel(plan) }}</button>
          </view>
        </view>

        <view class="card">
          <text class="card-title">常见问题</text>
          <view v-for="(faq, i) in faqs" :key="i" class="faq-item">
            <text class="faq-q">{{ faq.q }}</text>
            <text class="faq-a">{{ faq.a }}</text>
          </view>
        </view>

        <text class="footer-text">支持支付宝扫码支付 · 24小时内审核开通 · 有效期30天</text>
      </template>

      <view v-if="payModal" class="modal-overlay" @tap="closePayModal">
        <view class="modal-content" @tap.stop>
          <text class="modal-title">订阅 {{ payModalPlanName }}</text>
          <text class="modal-amount">{{ payModalAmount }}</text>

          <template v-if="payStep === 1">
            <image v-if="qrUrl" :src="qrUrl" mode="widthFix" class="qr-img" />
            <view v-else class="qr-placeholder">
              <LoadingSpinner text="加载收款码..." />
            </view>
            <text class="qr-hint">请使用支付宝扫描上方二维码完成转账</text>
            <button class="btn-submit" @tap="payStep = 2">已付款，提交交易号</button>
          </template>

          <template v-else>
            <text class="step-hint">请输入支付宝交易号（订单号）</text>
            <input v-model="tradeNo" class="input-field" placeholder="如：20260514220014..." />
            <text v-if="modalError" class="modal-error">{{ modalError }}</text>
            <button
              class="btn-submit"
              :class="(modalLoading || tradeNo.length < 8) ? 'btn-disabled' : ''"
              :disabled="modalLoading || tradeNo.length < 8"
              @tap="handleSubmitPay"
            >{{ modalLoading ? '提交中...' : '提交审核' }}</button>
            <text class="step-back" @tap="payStep = 1">返回上一步</text>
          </template>

          <text class="modal-close" @tap="closePayModal">x</text>
        </view>
      </view>

      <view v-if="payDone" class="modal-overlay" @tap="closePayDone">
        <view class="modal-content" @tap.stop>
          <text class="done-icon">OK</text>
          <text class="done-title">提交成功</text>
          <text class="done-desc">我们将在 24 小时内审核开通，请耐心等待</text>
          <button class="btn-submit" @tap="closePayDone">好的</button>
        </view>
      </view>
    </view>
  </Layout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../api/endpoints';
import Layout from '../../components/layout/Layout.vue';
import LoadingSpinner from '../../components/editor/shared/LoadingSpinner.vue';

const authStore = useAuthStore();

const plans = [
  { id: 'free', name: '免费版', price: '免费', highlighted: false, badge: '', features: ['每日 1 次生成', '7 天历史记录', '基础风格选择'] },
  { id: 'pro', name: 'Pro', price: '29/月', highlighted: true, badge: '最受欢迎', features: ['无限次生成', '全部 AI 功能', '永久历史记录', '多平台适配', '封面图生成', '竞品分析'] },
  { id: 'enterprise', name: '企业版', price: '99/月', highlighted: false, badge: '', features: ['全部 Pro 功能', '专属客服', '开具发票', '团队协作'] },
];

const faqs = [
  { q: '支付后多久开通？', a: '提交交易号后，我们会在 24 小时内人工审核开通，通常 2-4 小时内完成。' },
  { q: '支持哪些支付方式？', a: '目前仅支持支付宝扫码转账。' },
  { q: '会员有效期多久？', a: '每次订阅有效期为 30 天，到期后自动变为免费版，不会自动扣费。' },
  { q: '可以退款吗？', a: '开通后不支持退款，建议先使用免费版体验，满意后再升级。' },
  { q: '交易号在哪里找？', a: '打开支付宝 App → 我的 → 账单 → 找到对应转账记录 → 复制交易号/订单号。' },
  { q: 'Pro 和企业版有什么区别？', a: '企业版在 Pro 基础上增加了专属客服、发票开具和团队协作功能。' },
];

const msg = ref('');
const msgType = ref('success');
const payLoading = ref('');
const payModal = ref(null);
const payStep = ref(1);
const tradeNo = ref('');
const qrUrl = ref('');
const modalLoading = ref(false);
const modalError = ref('');
const payDone = ref(false);

const userPlan = computed(() => {
  const u = authStore.user;
  return u ? u.plan : 'free';
});

const payModalPlanName = computed(() => {
  const m = payModal.value;
  return m && m.plan ? m.plan.name : '';
});

const payModalAmount = computed(() => {
  const m = payModal.value;
  if (!m || !m.plan) return '';
  return m.plan.price === '99/月' ? '99.00' : '29.00';
});

function getPlanButtonLabel(plan) {
  if (userPlan.value === plan.id) return '当前方案';
  if (payLoading.value === plan.id) return '处理中...';
  return '订阅';
}

onMounted(async () => {
  try { const d = await api.getAlipayQrUrl(); qrUrl.value = d.url || ''; } catch (err) {}
});

function openPay(plan) {
  payModal.value = { plan: plan };
  payStep.value = 1;
  tradeNo.value = '';
  modalError.value = '';
}

function closePayModal() { payModal.value = null; }
function closePayDone() { payDone.value = false; }

function goRegister() {
  uni.navigateTo({ url: '/pages/register/index' });
}

async function handleSubmitPay() {
  if (tradeNo.value.length < 8) { modalError.value = '请输入有效的交易号'; return; }
  modalLoading.value = true;
  modalError.value = '';
  try {
    await api.subscribeManual({ plan: payModal.value.plan.id, tradeNo: tradeNo.value });
    payModal.value = null;
    payDone.value = true;
  } catch (err) { modalError.value = err.message || '提交失败'; }
  finally { modalLoading.value = false; }
}

async function copyEmail() {
  await uni.setClipboardData({ data: 'support@lingmo.ai' });
  msg.value = '已复制客服邮箱';
  msgType.value = 'success';
  setTimeout(function () { msg.value = ''; }, 3000);
}
</script>

<style scoped>
.page { padding: 24rpx 32rpx; }
.page-header { margin-bottom: 32rpx; }
.page-title { font-size: 36rpx; font-weight: 700; display: block; }
.page-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; }

.guest-guard { text-align: center; padding: 80rpx 0; display: flex; flex-direction: column; align-items: center; gap: 16rpx; }
.guest-icon { font-size: 80rpx; }
.guest-title { font-size: 32rpx; font-weight: 600; }
.guest-desc { font-size: 24rpx; color: #6b7280; }

.msg-banner { padding: 16rpx 24rpx; border-radius: 12rpx; font-size: 24rpx; margin-bottom: 24rpx; }
.msg-error { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
.msg-success { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }

.plan-grid { display: flex; flex-direction: column; gap: 20rpx; margin-bottom: 32rpx; }
@media (min-width: 768px) { .plan-grid { flex-direction: row; } }

.plan-card { background: #fff; border: 2rpx solid #e5e7eb; border-radius: 24rpx; padding: 40rpx 32rpx; position: relative; display: flex; flex-direction: column; }
.plan-highlight { border-color: #FF2442; box-shadow: 0 8rpx 32rpx rgba(255,36,66,0.12); }
.plan-badge { position: absolute; top: -16rpx; left: 50%; transform: translateX(-50%); background: #FF2442; color: #fff; font-size: 20rpx; padding: 8rpx 24rpx; border-radius: 9999rpx; }
.plan-name { font-size: 28rpx; font-weight: 700; display: block; text-align: center; }
.plan-price { font-size: 48rpx; font-weight: 800; color: #FF2442; text-align: center; display: block; margin: 16rpx 0; }
.plan-features { margin-bottom: 24rpx; display: flex; flex-direction: column; gap: 12rpx; }
.plan-feat { display: flex; align-items: center; gap: 8rpx; }
.feat-check { font-size: 20rpx; }
.feat-text { font-size: 24rpx; color: #374151; }
.plan-btn { width: 100%; padding: 24rpx; border-radius: 16rpx; font-size: 26rpx; font-weight: 500; border: none; margin-top: auto; }
.btn-primary { background: #FF2442; color: #fff; }
.btn-outline { background: #f3f4f6; color: #6b7280; }

.card { background: #fff; border-radius: 24rpx; padding: 32rpx; border: 1px solid #f3f4f6; margin-bottom: 24rpx; }
.card-title { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 16rpx; }
.faq-item { padding: 20rpx 0; border-bottom: 1px solid #f3f4f6; }
.faq-q { font-size: 24rpx; font-weight: 500; display: block; }
.faq-a { font-size: 22rpx; color: #6b7280; display: block; margin-top: 8rpx; }

.footer-text { font-size: 20rpx; color: #d1d5db; text-align: center; display: block; margin-top: 8rpx; }

.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 48rpx; }
.modal-content { background: #fff; border-radius: 32rpx; padding: 48rpx 32rpx; width: 100%; max-width: 560rpx; position: relative; text-align: center; }
.modal-title { font-size: 32rpx; font-weight: 700; display: block; }
.modal-amount { font-size: 40rpx; font-weight: 800; color: #FF2442; display: block; margin: 16rpx 0; }
.qr-img { width: 320rpx; margin: 24rpx auto; border-radius: 12rpx; }
.qr-placeholder { padding: 60rpx 0; }
.qr-hint { font-size: 22rpx; color: #6b7280; display: block; margin-bottom: 24rpx; }
.step-hint { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 16rpx; }
.input-field { width: 100%; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12rpx; padding: 20rpx; font-size: 24rpx; box-sizing: border-box; text-align: center; }
.modal-error { font-size: 22rpx; color: #dc2626; display: block; margin-top: 8rpx; }
.step-back { font-size: 22rpx; color: #9ca3af; display: block; margin-top: 16rpx; }
.modal-close { position: absolute; top: 24rpx; right: 24rpx; font-size: 32rpx; color: #d1d5db; }

.btn-submit { width: 100%; background: #FF2442; color: #fff; font-size: 26rpx; font-weight: 500; padding: 24rpx; border-radius: 16rpx; border: none; margin-top: 24rpx; }
.btn-disabled { opacity: 0.5; }

.done-icon { font-size: 80rpx; display: block; }
.done-title { font-size: 32rpx; font-weight: 700; display: block; margin-top: 16rpx; }
.done-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 12rpx; }
</style>
