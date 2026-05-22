<script setup>
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app';
import { useAuthStore } from './stores/auth';
import { useAppStore } from './stores/app';

const authStore = useAuthStore();
const appStore = useAppStore();

onLaunch(() => {
  console.log('[灵墨AI] App onLaunch');
  appStore.initTheme();
  authStore.initAuth();
});

onShow(() => {
  uni.getNetworkType({
    success: (res) => {
      if (res.networkType === 'none') {
        uni.showToast({ title: '当前无网络连接', icon: 'none' });
      }
    },
  });
});
</script>

<style lang="scss">
@import './uni.scss';
</style>
