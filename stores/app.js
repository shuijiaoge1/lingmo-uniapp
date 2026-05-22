import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useAppStore = defineStore('app', () => {
  const darkMode = ref(false);
  const sidebarCollapsed = ref(false);
  const onboardingDone = ref(false);
  const qsDismissed = ref(false);

  function initTheme() {
    if (uni.getStorageSync('darkMode') === '1') {
      darkMode.value = true;
    }
    if (uni.getStorageSync('sidebarCollapsed') === '1') {
      sidebarCollapsed.value = true;
    }
    if (uni.getStorageSync('onboarding_done') === '1') {
      onboardingDone.value = true;
    }
    if (uni.getStorageSync('qsDismissed') === '1') {
      qsDismissed.value = true;
    }
  }

  function toggleDarkMode() {
    darkMode.value = !darkMode.value;
    uni.setStorageSync('darkMode', darkMode.value ? '1' : '0');
  }

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value;
    uni.setStorageSync('sidebarCollapsed', sidebarCollapsed.value ? '1' : '0');
  }

  function setOnboardingDone() {
    onboardingDone.value = true;
    uni.setStorageSync('onboarding_done', '1');
  }

  function setQsDismissed() {
    qsDismissed.value = true;
    uni.setStorageSync('qsDismissed', '1');
  }

  return {
    darkMode,
    sidebarCollapsed,
    onboardingDone,
    qsDismissed,
    initTheme,
    toggleDarkMode,
    toggleSidebar,
    setOnboardingDone,
    setQsDismissed,
  };
});
