const BASE = 'https://8.136.181.162:3000/api';

let globalBaseUrl = BASE;

export function setBaseUrl(url) {
  globalBaseUrl = url;
}

export function request(path, options = {}) {
  const token = uni.getStorageSync('token');

  return new Promise((resolve, reject) => {
    const task = uni.request({
      url: globalBaseUrl + path,
      method: options.method || 'GET',
      data: options.body ? JSON.parse(options.body) : options.data,
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
      timeout: options.timeout || 60000,
      success(res) {
        if (res.statusCode === 401) {
          uni.removeStorageSync('token');
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          const err = { ...(res.data || {}), status: res.statusCode, code: res.data?.code };
          err.message = err.error || err.message || `请求失败 (${res.statusCode})`;
          reject(err);
        }
      },
      fail(err) {
        reject({ message: '网络不可用，请检查网络连接', original: err });
      },
    });

    // Return task for abort support
    if (options.returnTask) {
      resolve(task);
    }
  });
}
