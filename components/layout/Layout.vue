<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { useAppStore } from '../../stores/app';
import { api } from '../../api/endpoints';

const authStore = useAuthStore();
const appStore = useAppStore();

const dueCount = ref(0);
const mobileMenuOpen = ref(false);
let checkInterval = null;

const userPlan = computed(() => {
  const u = authStore.user;
  return u ? u.plan : 'free';
});

const userName = computed(() => {
  const u = authStore.user;
  return u ? u.name : '';
});

const userInitial = computed(() => {
  const n = userName.value;
  return n ? n[0] : 'U';
});

const userPlanLabel = computed(() => {
  if (userPlan.value === 'pro') return '专业版会员';
  if (userPlan.value === 'enterprise') return '企业版会员';
  return '免费版';
});

const planTagLabel = computed(() => {
  if (userPlan.value === 'pro') return '专业版';
  if (userPlan.value === 'enterprise') return '企业版';
  return '免费版';
});

const themeIcon = computed(() => {
  return appStore.darkMode ? '☀️' : '🌙';
});

function handleUserAction() {
  if (authStore.isGuest) {
    goLogin();
  } else {
    handleLogout();
  }
}

function getBadgeValue(item) {
  return item.badge ? item.badge.value : 0;
}

const navItems = [
  { to: '/pages/index/index', label: '工作台', icon: '🏠' },
  { to: '/pages/editor/index', label: 'AI 创作', icon: '✏️' },
  { to: '/pages/calendar/index', label: '内容日历', icon: '📅', badge: computed(() => dueCount.value) },
  { to: '/pages/persona/index', label: '人设管理', icon: '👤' },
  { to: '/pages/pricing/index', label: '会员中心', icon: '⭐' },
];

function isActive(path) {
  const pages = getCurrentPages();
  if (pages.length === 0) return false;
  const currentPath = '/' + pages[pages.length - 1].route;
  return currentPath === path || (path !== '/pages/index/index' && currentPath.startsWith(path));
}

function checkDue() {
  api.getDueSchedules().then(d => {
    dueCount.value = d.count || 0;
  }).catch(() => {});
}

onMounted(() => {
  checkDue();
  checkInterval = setInterval(checkDue, 30000);
});

onUnmounted(() => {
  if (checkInterval) clearInterval(checkInterval);
});

function handleLogout() {
  // #ifdef H5
  if (confirm('确定退出登录吗？')) {
    authStore.logout();
  }
  // #endif
  // #ifndef H5
  uni.showModal({
    title: '退出登录',
    content: '确定退出登录吗？',
    success(res) {
      if (res.confirm) authStore.logout();
    },
  });
  // #endif
}

function goLogin() {
  uni.navigateTo({ url: '/pages/login/index' });
}

function goRegister() {
  uni.navigateTo({ url: '/pages/register/index' });
}

function goPricing() {
  uni.switchTab({ url: '/pages/pricing/index' });
}
</script>

<template>
  <view class="layout" :class="{ 'dark-mode': appStore.darkMode }">
    <!-- Mobile top bar (H5 only: md:hidden equivalent) -->
    <!-- #ifdef H5 -->
    <view class="mobile-topbar">
      <text class="menu-btn" @tap="mobileMenuOpen = true">☰</text>
      <view class="brand" @tap="uni.switchTab({ url: '/pages/index/index' })">
        <text class="brand-icon">🔺</text>
        <text class="brand-text">灵墨AI</text>
      </view>
      <view class="flex-1" />
      <text class="theme-btn" @tap="appStore.toggleDarkMode()">
        {{ themeIcon }}
      </text>
      <template v-if="authStore.isGuest">
        <text class="login-link" @tap="goLogin">登录</text>
      </template>
      <template v-else>
        <text class="plan-tag">{{ planTagLabel }}</text>
        <text class="logout-link" @tap="handleLogout">退出</text>
      </template>
    </view>

    <!-- Mobile slide-out menu overlay -->
    <view v-if="mobileMenuOpen" class="mobile-overlay" @tap="mobileMenuOpen = false">
      <view class="mobile-overlay-bg" />
      <view class="mobile-menu" @tap.stop="">
        <view class="mobile-menu-header">
          <text class="mobile-menu-title">导航菜单</text>
          <text class="mobile-menu-close" @tap="mobileMenuOpen = false">✕</text>
        </view>
        <view class="mobile-menu-nav">
          <view
            v-for="item in navItems"
            :key="item.to"
            :class="['nav-item', isActive(item.to) ? 'nav-active' : '']"
            @tap="mobileMenuOpen = false; uni.switchTab({ url: item.to })"
          >
            <text class="nav-icon">{{ item.icon }}</text>
            <text class="nav-label">{{ item.label }}</text>
            <text v-if="getBadgeValue(item) > 0" class="nav-badge">{{ item.badge.value }}</text>
          </view>
        </view>
        <view class="mobile-menu-footer">
          <template v-if="authStore.isGuest">
            <text class="footer-btn outline" @tap="mobileMenuOpen = false; goLogin()">登录</text>
            <text class="footer-btn primary" @tap="mobileMenuOpen = false; goRegister()">免费注册</text>
          </template>
          <template v-else>
            <view class="user-info">
              <text class="avatar">{{ userInitial }}</text>
              <view>
                <text class="user-name">{{ userName }}</text>
                <text class="user-plan">{{ userPlanLabel }}</text>
              </view>
            </view>
          </template>
        </view>
      </view>
    </view>

    <!-- Desktop sidebar -->
    <view class="desktop-sidebar" :class="{ collapsed: appStore.sidebarCollapsed }">
      <view class="sidebar-header">
        <view class="brand-row" @tap="uni.switchTab({ url: '/pages/index/index' })">
          <text class="brand-icon">🔺</text>
          <text v-if="!appStore.sidebarCollapsed" class="brand-text">灵墨AI</text>
        </view>
        <template v-if="!appStore.sidebarCollapsed">
          <text class="theme-btn" @tap="appStore.toggleDarkMode()">{{ themeIcon }}</text>
          <text class="collapse-btn" @tap="appStore.toggleSidebar()">◀</text>
        </template>
      </view>
      <text v-if="appStore.sidebarCollapsed" class="expand-btn" @tap="appStore.toggleSidebar()">▶</text>

      <view class="sidebar-nav">
        <view
          v-for="item in navItems"
          :key="item.to"
          :class="['nav-item', isActive(item.to) ? 'nav-active' : '']"
          @tap="uni.switchTab({ url: item.to })"
        >
          <text class="nav-icon">{{ item.icon }}</text>
          <text v-if="!appStore.sidebarCollapsed" class="nav-label flex-1">{{ item.label }}</text>
          <text v-if="!appStore.sidebarCollapsed && getBadgeValue(item) > 0" class="nav-badge">{{ item.badge.value }}</text>
          <text v-if="appStore.sidebarCollapsed && getBadgeValue(item) > 0" class="mini-badge"></text>
        </view>
      </view>

      <!-- User section -->
      <view class="sidebar-footer">
        <template v-if="!appStore.sidebarCollapsed">
          <template v-if="authStore.isGuest">
            <view class="guest-row">
              <text class="guest-avatar">👤</text>
              <view class="flex-1">
                <text class="guest-name">游客用户</text>
                <text class="guest-hint">数据不会保存</text>
              </view>
            </view>
            <view class="guest-btns">
              <text class="footer-btn outline" @tap="goLogin">登录</text>
              <text class="footer-btn primary" @tap="goRegister">免费注册</text>
            </view>
          </template>
          <template v-else>
            <view class="user-row">
              <text class="avatar">{{ userInitial }}</text>
              <view class="flex-1">
                <text class="user-name">{{ userName }}</text>
                <text class="user-plan">{{ userPlanLabel }}</text>
              </view>
            </view>
            <view class="user-btns">
              <text v-if="userPlan === 'free'" class="upgrade-btn" @tap="goPricing">升级会员</text>
              <text class="logout-btn" @tap="handleLogout">退出</text>
            </view>
          </template>
        </template>
        <template v-else>
          <text class="logout-icon" @tap="handleUserAction()">🚪</text>
        </template>
      </view>
    </view>
    <!-- #endif -->

    <!-- Main content area -->
    <view class="main-content" :class="{ 'desktop-main': true }">
      <slot />
      <Toast />
    </view>

    <!-- Mobile bottom tab bar (non-H5 platforms show UniApp's native tabBar, H5 shows custom) -->
    <!-- #ifdef H5 -->
    <view class="mobile-tabbar">
      <view
        v-for="item in navItems"
        :key="item.to"
        :class="['tab-item', isActive(item.to) ? 'tab-active' : '']"
        @tap="uni.switchTab({ url: item.to })"
      >
        <text class="tab-icon">{{ item.icon }}</text>
        <text class="tab-label">{{ item.label }}</text>
        <text v-if="getBadgeValue(item) > 0" class="tab-badge">{{ item.badge.value }}</text>
      </view>
    </view>
    <!-- #endif -->
  </view>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #f5f5f5;
}

/* ===== Mobile Top Bar (H5 only) ===== */
.mobile-topbar {
  display: flex;
  align-items: center;
  height: 88rpx;
  background-color: #fff;
  border-bottom: 1px solid #e5e7eb;
  padding: 0 24rpx;
  flex-shrink: 0;
}

.menu-btn { font-size: 32rpx; margin-right: 20rpx; }
.brand { display: flex; align-items: center; gap: 12rpx; }
.brand-icon { font-size: 32rpx; color: #FF2442; }
.brand-text { font-weight: 700; font-size: 28rpx; }

.theme-btn { font-size: 32rpx; padding: 8rpx; }
.login-link { font-size: 22rpx; color: #FF2442; font-weight: 500; padding: 8rpx 16rpx; }
.plan-tag { font-size: 20rpx; color: #9ca3af; }
.logout-link { font-size: 20rpx; color: #9ca3af; padding: 8rpx 12rpx; }

/* ===== Mobile Menu Overlay ===== */
.mobile-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
}

.mobile-overlay-bg {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.4);
}

.mobile-menu {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 480rpx;
  background-color: #fff;
  display: flex;
  flex-direction: column;
}

.mobile-menu-header {
  height: 88rpx;
  display: flex;
  align-items: center;
  padding: 0 32rpx;
  border-bottom: 1px solid #f3f4f6;
}

.mobile-menu-title { font-weight: 700; font-size: 28rpx; }
.mobile-menu-close { margin-left: auto; font-size: 32rpx; color: #9ca3af; }

.mobile-menu-nav {
  flex: 1;
  padding: 16rpx;
  overflow-y: auto;
}

.mobile-menu-footer {
  border-top: 1px solid #e5e7eb;
  padding: 24rpx;
}

/* ===== Desktop Sidebar (H5 only) ===== */
.desktop-sidebar {
  display: none;
}

@media (min-width: 768px) {
  .desktop-sidebar {
    display: flex;
    flex-direction: column;
    background-color: #fff;
    border-right: 1px solid #e5e7eb;
    flex-shrink: 0;
    transition: width 0.2s;
    width: 448rpx;
  }

  .desktop-sidebar.collapsed {
    width: 128rpx;
  }

  .layout {
    flex-direction: row;
  }
}

.sidebar-header {
  height: 112rpx;
  display: flex;
  align-items: center;
  padding: 0 32rpx;
  border-bottom: 1px solid #f3f4f6;
}

.brand-row { display: flex; align-items: center; gap: 20rpx; }

.collapse-btn {
  font-size: 22rpx;
  color: #d1d5db;
  margin-left: auto;
}

.expand-btn {
  height: 80rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  color: #d1d5db;
  border-bottom: 1px solid #f3f4f6;
}

.sidebar-nav {
  flex: 1;
  padding: 16rpx;
  overflow-y: auto;
}

/* ===== Nav Items (shared) ===== */
.nav-item {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 20rpx 24rpx;
  border-radius: 16rpx;
  font-size: 26rpx;
  transition: all 0.15s;
  color: #6b7280;
  margin-bottom: 8rpx;
}

.nav-item:active {
  background-color: #f3f4f6;
}

.nav-active {
  background-color: rgba(255, 36, 66, 0.1);
  color: #FF2442;
  font-weight: 500;
}

.nav-icon { font-size: 32rpx; flex-shrink: 0; }
.nav-label { flex: 1; }

.nav-badge {
  background-color: #ef4444;
  color: #fff;
  font-size: 18rpx;
  min-width: 36rpx;
  height: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  padding: 0 8rpx;
}

.mini-badge {
  position: absolute;
  top: 4rpx;
  right: 4rpx;
  width: 16rpx;
  height: 16rpx;
  background-color: #ef4444;
  border-radius: 50%;
}

/* ===== Sidebar Footer ===== */
.sidebar-footer {
  border-top: 1px solid #f3f4f6;
  padding: 24rpx;
}

.guest-row, .user-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 16rpx;
}

.guest-avatar, .avatar {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  font-weight: 700;
  flex-shrink: 0;
}

.avatar {
  background-color: rgba(255, 36, 66, 0.1);
  color: #FF2442;
}

.guest-avatar {
  background-color: #fef3c7;
  color: #d97706;
}

.guest-name, .user-name {
  font-size: 24rpx;
  font-weight: 500;
}

.guest-hint, .user-plan {
  font-size: 20rpx;
  color: #9ca3af;
}

.guest-btns, .user-btns {
  display: flex;
  gap: 12rpx;
}

.footer-btn {
  flex: 1;
  text-align: center;
  font-size: 22rpx;
  padding: 16rpx;
  border-radius: 16rpx;
  font-weight: 500;
}

.footer-btn.outline {
  border: 1px solid #d1d5db;
  color: #6b7280;
}

.footer-btn.primary {
  background-color: #FF2442;
  color: #fff;
}

.upgrade-btn {
  flex: 1;
  text-align: center;
  font-size: 22rpx;
  padding: 16rpx;
  border-radius: 16rpx;
  background-color: rgba(255, 36, 66, 0.1);
  color: #FF2442;
  font-weight: 500;
}

.logout-btn {
  flex: 1;
  text-align: center;
  font-size: 22rpx;
  padding: 16rpx;
  border-radius: 16rpx;
  color: #9ca3af;
}

.logout-icon { font-size: 36rpx; display: block; text-align: center; }

/* ===== Main Content ===== */
.main-content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
}

.desktop-main {
  padding-bottom: 160rpx;
}

@media (min-width: 768px) {
  .desktop-main {
    padding-bottom: 40rpx;
  }
}

/* ===== Mobile TabBar (H5 only) ===== */
.mobile-tabbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #fff;
  border-top: 1px solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: space-around;
  height: 112rpx;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
  box-sizing: content-box;
  z-index: 40;
}

@media (min-width: 768px) {
  .mobile-tabbar {
    display: none;
  }
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  flex: 1;
  position: relative;
  color: #9ca3af;
}

.tab-active {
  color: #FF2442;
}

.tab-icon { font-size: 36rpx; }
.tab-label { font-size: 18rpx; margin-top: 4rpx; font-weight: 500; }

.tab-badge {
  position: absolute;
  top: 8rpx;
  right: 20%;
  background-color: #ef4444;
  color: #fff;
  font-size: 16rpx;
  min-width: 32rpx;
  height: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  padding: 0 8rpx;
}

/* ===== Dark Mode ===== */
.dark-mode { background-color: #1f2937; }
</style>
