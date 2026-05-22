/**
 * Mini Program share composable.
 * Provides onShareAppMessage / onShareTimeline via UniApp lifecycle hooks.
 *
 * Usage in any page setup:
 *   useShare({ title: '灵墨AI', path: '/pages/index/index' });
 */
export function useShare(options = {}) {
  const defaultTitle = '灵墨AI - AI小红书创作工具';
  const defaultPath = '/pages/index/index';
  const defaultImageUrl = '';

  // Use uni.$on for global share settings (mini program only)
  // #ifdef MP-WEIXIN || MP-ALIPAY
  const shareConfig = {
    title: options.title || defaultTitle,
    path: options.path || defaultPath,
    imageUrl: options.imageUrl || defaultImageUrl,
  };

  // WeChat Mini Program supports returning share config reactively
  // via the page's onShareAppMessage/onShareTimeline options.
  // In setup script, this must be set via getCurrentInstance proxy.
  const instance = getCurrentInstance();
  if (instance) {
    const page = instance.proxy || instance;
    if (!page.$options) page.$options = {};

    page.$options.onShareAppMessage = function (res) {
      return {
        title: shareConfig.title,
        path: shareConfig.path,
        imageUrl: shareConfig.imageUrl,
      };
    };

    // #ifdef MP-WEIXIN
    page.$options.onShareTimeline = function () {
      return {
        title: shareConfig.title,
        query: shareConfig.path.split('?')[1] || '',
        imageUrl: shareConfig.imageUrl,
      };
    };
    // #endif
  }
  // #endif
}
