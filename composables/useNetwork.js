/**
 * Network status monitoring composable.
 * Provides reactive online/offline state and network type for all platforms.
 */
import { ref, onMounted, onUnmounted } from 'vue';

export function useNetwork() {
  const isOnline = ref(true);
  const networkType = ref('unknown');
  let unsubscribe = null;

  function updateNetwork(res) {
    isOnline.value = res.isConnected;
    networkType.value = res.networkType || 'unknown';
  }

  onMounted(() => {
    // Get initial state
    uni.getNetworkType({
      success: (res) => {
        isOnline.value = res.networkType !== 'none';
        networkType.value = res.networkType;
      },
    });

    // Listen for changes
    unsubscribe = uni.onNetworkStatusChange((res) => {
      isOnline.value = res.isConnected;
      networkType.value = res.networkType || networkType.value;
    });
  });

  onUnmounted(() => {
    if (unsubscribe) {
      unsubscribe();
    }
  });

  return { isOnline, networkType };
}
