/**
 * SSE (Server-Sent Events) streaming adapter for UniApp.
 *
 * Uses uni-app conditional compilation to handle 3 platforms:
 * - H5: fetch + ReadableStream (full SSE support, same as current web app)
 * - APP-PLUS: uni.request with enableChunked (chunked transfer)
 * - MP (WeChat/Alipay): fallback to non-streaming REST endpoints
 */

// #ifdef H5
function h5StreamRequest(path, body, { onToken, signal, timeout = 120000 } = {}) {
  const BASE_URL = 'https://8.136.181.162:3000/api';

  return new Promise((resolve, reject) => {
    const controller = !signal ? new AbortController() : null;
    const effectiveSignal = signal || controller?.signal;
    const timer = !signal
      ? setTimeout(() => { reject(new Error('请求超时，请重试')); controller.abort(); }, timeout)
      : null;

    const token = uni.getStorageSync('token');

    fetch(BASE_URL + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: effectiveSignal,
    }).then(async (res) => {
      if (timer) clearTimeout(timer);
      if (!res.ok) {
        let errData;
        try { errData = await res.json(); } catch { errData = {}; }
        if (res.status === 401) uni.removeStorageSync('token');
        reject({ ...errData, status: res.status, code: errData?.code });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) { resolve(fullText); break; }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);
          if (data === '[DONE]') { resolve(fullText); return; }

          try {
            const parsed = JSON.parse(data);
            if (parsed.error) { reject(new Error(parsed.error)); return; }
            fullText += parsed;
            if (onToken) onToken(parsed);
          } catch { /* skip malformed chunks */ }
        }
      }
    }).catch(err => { if (timer) clearTimeout(timer); reject(err); });
  });
}
// #endif

// #ifdef APP-PLUS
function arrayBufferToString(chunkData) {
  if (typeof chunkData === 'string') return chunkData;
  if (chunkData instanceof ArrayBuffer) {
    // Build a Uint8Array view and decode in chunks to avoid stack overflow on large data
    const uint8 = new Uint8Array(chunkData);
    const decoder = new TextDecoder();
    return decoder.decode(uint8);
  }
  if (chunkData && typeof chunkData === 'object' && chunkData.data !== undefined) {
    return arrayBufferToString(chunkData.data);
  }
  return String(chunkData || '');
}

function appStreamRequest(path, body, { onToken, signal, timeout = 120000 } = {}) {
  const BASE_URL = 'https://8.136.181.162:3000/api';
  const token = uni.getStorageSync('token');
  let aborted = false;
  let requestTask = null;
  let timeoutTimer = null;
  let resolved = false;

  if (signal) {
    signal.addEventListener('abort', () => {
      aborted = true;
      if (requestTask) requestTask.abort();
    });
  }

  return new Promise((resolve, reject) => {
    const cleanup = () => { if (timeoutTimer) { clearTimeout(timeoutTimer); timeoutTimer = null; } };

    timeoutTimer = setTimeout(() => {
      aborted = true;
      if (requestTask) requestTask.abort();
      reject(new Error('请求超时，请重试'));
    }, timeout);

    let buffer = '';
    let fullText = '';

    function processChunk(chunkData) {
      if (aborted || resolved) return;
      buffer += arrayBufferToString(chunkData);

      // Parse SSE lines
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') { resolved = true; cleanup(); resolve(fullText); return; }
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) { resolved = true; cleanup(); reject(new Error(parsed.error)); return; }
          fullText += parsed;
          if (onToken) onToken(parsed);
        } catch { /* skip malformed SSE chunks */ }
      }
    }

    function doRequest() {
      requestTask = uni.request({
        url: BASE_URL + path,
        method: 'POST',
        enableChunked: true,
        responseType: 'text',
        header: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        data: body,
        timeout,
        success(res) {
          if (resolved) return;
          // Non-chunked fallback: server returned complete response (no streaming)
          if (res.statusCode === 200 && !resolved) {
            const data = res.data;
            if (typeof data === 'string' && !data.startsWith('data: ')) {
              resolved = true; cleanup(); resolve(data);
            } else if (typeof data === 'object' && (data.content || data.result)) {
              const r = data.content || data.result || '';
              resolved = true; cleanup();
              if (onToken) onToken(r);
              resolve(r);
            }
          } else if (res.statusCode === 401) {
            uni.removeStorageSync('token');
            resolved = true; cleanup(); reject({ code: 'UNAUTHORIZED', message: '登录已过期' });
          } else if (res.statusCode >= 400 && !resolved) {
            resolved = true; cleanup(); reject({ code: 'SERVER_ERROR', message: res.data?.message || res.data?.error || '服务器错误' });
          }
        },
        fail(err) {
          if (resolved) return;
          cleanup();
          if (!aborted) {
            reject({ message: '网络不可用，请检查网络连接', original: err });
          }
        },
        complete() {
          // If no chunks were received and we haven't resolved yet, try plus.net fallback
          if (!resolved && !fullText && !aborted) {
            tryFallback();
          }
        },
      });

      if (requestTask && requestTask.onChunkReceived) {
        requestTask.onChunkReceived((chunk) => {
          if (aborted || resolved) return;
          processChunk(chunk.data);
        });
      }
    }

    // plus.net fallback for when enableChunked is unreliable
    function tryFallback() {
      if (typeof plus === 'undefined' || !plus.net || !plus.net.XMLHttpRequest) return;
      if (resolved) return;

      const xhr = new plus.net.XMLHttpRequest();
      xhr.open('POST', BASE_URL + path);
      xhr.setRequestHeader('Content-Type', 'application/json');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.timeout = timeout;

      let fallbackBuffer = '';
      let fallbackText = '';
      xhr.onreadystatechange = function () {
        if (aborted || resolved) { xhr.abort(); return; }
        if (xhr.readyState === 3 && xhr.responseText) {
          // PROCESSING: partial data received
          const newData = xhr.responseText.substring(fallbackBuffer.length);
          fallbackBuffer = xhr.responseText;
          processChunk(newData);
        } else if (xhr.readyState === 4) {
          cleanup();
          if (resolved) return;
          if (xhr.status >= 200 && xhr.status < 300) {
            // If we haven't received streaming data, use the full response
            if (!fallbackText && xhr.responseText) {
              const r = xhr.responseText;
              resolved = true;
              // Try to extract content from json response
              try {
                const obj = JSON.parse(r);
                const content = obj.content || obj.result || r;
                if (onToken) onToken(content);
                resolve(content);
              } catch {
                if (onToken) onToken(r);
                resolve(r);
              }
            } else {
              resolved = true; resolve(fallbackText);
            }
          } else if (xhr.status === 401) {
            uni.removeStorageSync('token');
            resolved = true; reject({ code: 'UNAUTHORIZED', message: '登录已过期' });
          } else {
            resolved = true; reject({ code: 'SERVER_ERROR', message: '服务器错误' });
          }
        }
      };

      xhr.onerror = function () {
        if (resolved) return;
        resolved = true; cleanup();
        reject({ message: '网络不可用，请检查网络连接' });
      };

      xhr.send(JSON.stringify(body));
    }

    doRequest();
  });
}
// #endif

// #ifdef MP-WEIXIN || MP-ALIPAY
function mpStreamFallback(path, body, { onToken } = {}) {
  const { request } = require('./request');

  // Map streaming paths to non-streaming REST equivalents
  const REST_MAP = {
    '/stream/generate-note': '/ai/generate-note',
    '/stream/expand-outline': '/ai/expand-outline',
    '/stream/rewrite': '/ai/rewrite',
    '/stream/clone-rewrite': '/ai/clone-rewrite',
    '/stream/image-to-note': '/ai/image-to-note',
    '/stream/analyze': '/ai/analyze',
    '/stream/deconstruct': '/ai/deconstruct',
    '/stream/competitor-analysis': '/ai/competitor-analysis',
    '/stream/package': '/ai/package',
    '/stream/humanize': null,
    '/stream/video-script': null,
    '/stream/multi-angle': null,
    '/stream/comment-reply': null,
  };

  const restPath = REST_MAP[path];

  if (!restPath) {
    // No REST equivalent: use generate-note as generic fallback
    return request('/ai/generate-note', {
      method: 'POST',
      body: JSON.stringify(body),
    }).then(data => {
      const result = data.content || data.result || '';
      if (onToken) onToken(result);
      return result;
    });
  }

  return request(restPath, {
    method: 'POST',
    body: JSON.stringify(body),
  }).then(data => {
    const result = data.content || data.result || data.titles?.join('\n') || '';
    if (onToken) {
      // Simulate chunk delivery for UI that expects it
      onToken(result);
    }
    return result;
  });
}
// #endif

// ===== Unified stream request (conditionally compiled) =====
export function streamRequest(path, body, options = {}) {
  // #ifdef H5
  return h5StreamRequest(path, body, options);
  // #endif

  // #ifdef APP-PLUS
  return appStreamRequest(path, body, options);
  // #endif

  // #ifdef MP-WEIXIN || MP-ALIPAY
  return mpStreamFallback(path, body, options);
  // #endif
}

// ===== Wire up api.stream with streamRequest =====
import { api } from './endpoints';

api.stream.generateNote = (body, callbacks) => streamRequest('/stream/generate-note', body, callbacks);
api.stream.expandOutline = (body, callbacks) => streamRequest('/stream/expand-outline', body, callbacks);
api.stream.rewrite = (body, callbacks) => streamRequest('/stream/rewrite', body, callbacks);
api.stream.cloneRewrite = (body, callbacks) => streamRequest('/stream/clone-rewrite', body, callbacks);
api.stream.imageToNote = (body, callbacks) => streamRequest('/stream/image-to-note', body, callbacks);
api.stream.analyze = (body, callbacks) => streamRequest('/stream/analyze', body, callbacks);
api.stream.deconstruct = (body, callbacks) => streamRequest('/stream/deconstruct', body, callbacks);
api.stream.competitorAnalysis = (body, callbacks) => streamRequest('/stream/competitor-analysis', body, callbacks);
api.stream.generatePackage = (body, callbacks) => streamRequest('/stream/package', body, callbacks);
api.stream.humanize = (body, callbacks) => streamRequest('/stream/humanize', body, callbacks);
api.stream.videoScript = (body, callbacks) => streamRequest('/stream/video-script', body, callbacks);
api.stream.multiAngle = (body, callbacks) => streamRequest('/stream/multi-angle', body, callbacks);
api.stream.commentReply = (body, callbacks) => streamRequest('/stream/comment-reply', body, callbacks);
