export function copyText(text) {
  return new Promise((resolve, reject) => {
    uni.setClipboardData({
      data: text,
      success: () => {
        uni.showToast({ title: '已复制到剪贴板', icon: 'success', duration: 2000 });
        resolve();
      },
      fail: (err) => {
        uni.showToast({ title: '复制失败', icon: 'error' });
        reject(err);
      },
    });
  });
}
