import { defineStore } from 'pinia';
import { ref } from 'vue';

let nextId = 0;

export const useToastStore = defineStore('toast', () => {
  const toasts = ref([]);

  function add(message, type, duration) {
    type = type || 'info';
    duration = duration || 3000;
    const id = ++nextId;
    toasts.value.push({ id, message, type, show: true });
    if (duration > 0) {
      setTimeout(function () { remove(id); }, duration);
    }
    return id;
  }

  function remove(id) {
    var arr = toasts.value;
    var idx = -1;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === id) { idx = i; break; }
    }
    if (idx > -1) {
      arr[idx].show = false;
      setTimeout(function () {
        var arr2 = toasts.value;
        var idx2 = -1;
        for (var j = 0; j < arr2.length; j++) {
          if (arr2[j].id === id) { idx2 = j; break; }
        }
        if (idx2 > -1) {
          toasts.value.splice(idx2, 1);
        }
      }, 300);
    }
  }

  function success(msg) { add(msg, 'success'); }
  function error(msg) { add(msg, 'error', 5000); }
  function warning(msg) { add(msg, 'warning', 4000); }
  function info(msg) { add(msg, 'info'); }

  return { toasts, success, error, warning, info, remove };
});
