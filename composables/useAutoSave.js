import { ref, watch, onMounted, onUnmounted } from 'vue';

/**
 * Auto-save input fields to localStorage, restore on return.
 * @param {string} key unique key for this field (e.g. 'editor-note-topic')
 */
export function useAutoSave(key) {
  const storageKey = `autosave_${key}`;
  const savedValue = ref(null);
  const restored = ref(false);

  let timerRef = null;

  // Check for saved data on mount
  onMounted(() => {
    try {
      const saved = uni.getStorageSync(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.value && Date.now() - data.ts < 7 * 24 * 3600 * 1000) {
          savedValue.value = data.value;
        }
      }
    } catch {}
  });

  return {
    savedValue,
    restored,
    save(value) {
      clearTimeout(timerRef);
      timerRef = setTimeout(() => {
        if (value) {
          try {
            uni.setStorageSync(storageKey, JSON.stringify({ value, ts: Date.now() }));
          } catch {}
        }
      }, 800);
    },
    setRestored(val) {
      restored.value = val;
    },
    dismissRestore() {
      savedValue.value = null;
      restored.value = false;
    },
    clearSaved() {
      try { uni.removeStorageSync(storageKey); } catch {}
      savedValue.value = null;
    },
  };
}
