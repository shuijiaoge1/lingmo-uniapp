import { request } from './request';

export const api = {
  // ===== Auth =====
  guest: () => request('/auth/guest', { method: 'POST' }),
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getMe: () => request('/auth/me'),
  updateMe: (body) => request('/auth/me', { method: 'PATCH', body: JSON.stringify(body) }),
  resendVerification: () => request('/auth/resend-verification', { method: 'POST' }),
  forgotPasswordVerify: (email) => request('/auth/forgot-password/verify', { method: 'POST', body: JSON.stringify({ email }) }),
  forgotPasswordReset: (body) => request('/auth/forgot-password/reset', { method: 'POST', body: JSON.stringify(body) }),

  // ===== AI (non-streaming) =====
  generatePackage: (body) => request('/ai/package', { method: 'POST', body: JSON.stringify(body) }),
  generateNote: (body) => request('/ai/generate-note', { method: 'POST', body: JSON.stringify(body) }),
  optimizeTitle: (body) => request('/ai/optimize-title', { method: 'POST', body: JSON.stringify(body) }),
  generateHashtags: (body) => request('/ai/generate-hashtags', { method: 'POST', body: JSON.stringify(body) }),
  expandOutline: (body) => request('/ai/expand-outline', { method: 'POST', body: JSON.stringify(body) }),
  rewrite: (body) => request('/ai/rewrite', { method: 'POST', body: JSON.stringify(body) }),
  analyze: (body) => request('/ai/analyze', { method: 'POST', body: JSON.stringify(body) }),
  coverPrompt: (body) => request('/ai/cover-prompt', { method: 'POST', body: JSON.stringify(body) }),
  generateCover: (body) => request('/ai/generate-cover', { method: 'POST', body: JSON.stringify(body) }),
  checkSensitive: (body) => request('/ai/check-sensitive', { method: 'POST', body: JSON.stringify(body) }),
  multiPlatform: (body) => request('/ai/multi-platform', { method: 'POST', body: JSON.stringify(body) }),
  getHistory: (params = {}) => {
    const filtered = {};
    if (params.type) filtered.type = params.type;
    if (params.search) filtered.search = params.search;
    if (params.limit) filtered.limit = params.limit;
    if (params.offset) filtered.offset = params.offset;
    const parts = [];
    for (const k of Object.keys(filtered)) {
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(filtered[k]));
    }
    const qs = parts.join('&');
    return request('/ai/history' + (qs ? '?' + qs : ''));
  },
  getHistoryItem: (id) => request('/ai/history/' + id),
  deleteHistory: (id) => request('/ai/history/' + id, { method: 'DELETE' }),
  competitorAnalysis: (body) => request('/ai/competitor-analysis', { method: 'POST', body: JSON.stringify(body) }),
  deconstructContent: (body) => request('/ai/deconstruct', { method: 'POST', body: JSON.stringify(body) }),
  cloneRewrite: (body) => request('/ai/clone-rewrite', { method: 'POST', body: JSON.stringify(body) }),
  imageToNote: (body) => request('/ai/image-to-note', { method: 'POST', body: JSON.stringify(body) }),
  batchUnify: (body) => request('/ai/batch-unify', { method: 'POST', body: JSON.stringify(body) }),

  // ===== AI Streaming (delegates to sse.js) =====
  stream: {
    generateNote: null,
    expandOutline: null,
    rewrite: null,
    cloneRewrite: null,
    imageToNote: null,
    analyze: null,
    deconstruct: null,
    competitorAnalysis: null,
    generatePackage: null,
    humanize: null,
    videoScript: null,
    multiAngle: null,
    commentReply: null,
  },

  // ===== Drafts =====
  getDrafts: () => request('/ai/drafts'),
  getDraft: (id) => request('/ai/drafts/' + id),
  createDraft: (body) => request('/ai/drafts', { method: 'POST', body: JSON.stringify(body) }),
  updateDraft: (id, body) => request('/ai/drafts/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  deleteDraft: (id) => request('/ai/drafts/' + id, { method: 'DELETE' }),
  deleteDrafts: (ids) => request('/ai/drafts/batch', { method: 'DELETE', body: JSON.stringify({ ids }) }),

  // ===== Payment =====
  getPlans: () => request('/pay/plans'),
  getMySubscription: () => request('/pay/my-subscription'),
  subscribe: (body) => request('/pay/subscribe', { method: 'POST', body: JSON.stringify(body) }),
  checkPayment: (tradeNo) => request('/pay/check-payment/' + tradeNo),
  getAlipayQrUrl: () => request('/pay/alipay-qr'),
  subscribeManual: (body) => request('/pay/subscribe-manual', { method: 'POST', body: JSON.stringify(body) }),
  xhSubscribe: (body) => request('/pay/xh-subscribe', { method: 'POST', body: JSON.stringify(body) }),
  xhCheckPayment: (tradeNo) => request('/pay/xh-check/' + tradeNo),

  // ===== Personas =====
  getPersonas: () => request('/personas'),
  createPersona: (body) => request('/personas', { method: 'POST', body: JSON.stringify(body) }),
  updatePersona: (id, body) => request('/personas/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  deletePersona: (id) => request('/personas/' + id, { method: 'DELETE' }),
  activatePersona: (id) => request('/personas/' + id + '/activate', { method: 'POST' }),
  learnStyle: (id, body) => request('/personas/' + id + '/learn-style', { method: 'POST', body: JSON.stringify(body) }),

  // ===== Schedule =====
  getSchedules: (month) => request('/schedule' + (month ? '?month=' + month : '')),
  getUpcoming: () => request('/schedule/upcoming'),
  getDueSchedules: () => request('/schedule/due'),
  createSchedule: (body) => request('/schedule', { method: 'POST', body: JSON.stringify(body) }),
  updateSchedule: (id, body) => request('/schedule/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  deleteSchedule: (id) => request('/schedule/' + id, { method: 'DELETE' }),
  publishSchedule: (id) => request('/schedule/' + id + '/publish', { method: 'POST' }),
  dismissSchedule: (id) => request('/schedule/' + id + '/dismiss', { method: 'POST' }),

  // ===== Hot Topics =====
  getHotTopics: () => request('/hot-topics'),
  refreshHotTopics: () => request('/hot-topics/refresh', { method: 'POST' }),

  // ===== User Templates =====
  getTemplates: () => request('/templates'),
  createTemplate: (body) => request('/templates', { method: 'POST', body: JSON.stringify(body) }),
  updateTemplate: (id, body) => request('/templates/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  deleteTemplate: (id) => request('/templates/' + id, { method: 'DELETE' }),

  // ===== Favorites =====
  getFavorites: () => request('/favorites'),
  addFavorite: (body) => request('/favorites', { method: 'POST', body: JSON.stringify(body) }),
  deleteFavorite: (id) => request('/favorites/' + id, { method: 'DELETE' }),

  // ===== Admin =====
  adminPendingOrders: (key) => request('/pay/admin/pending-orders?admin_key=' + encodeURIComponent(key)),
  adminActivateOrder: (key, orderId) => request('/pay/admin/activate-order', { method: 'POST', body: JSON.stringify({ orderId }), headers: { 'x-admin-key': key } }),
  adminRejectOrder: (key, orderId) => request('/pay/admin/reject-order', { method: 'POST', body: JSON.stringify({ orderId }), headers: { 'x-admin-key': key } }),
};
