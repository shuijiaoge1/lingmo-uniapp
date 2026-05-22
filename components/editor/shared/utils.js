export function extractTitle(text) {
  if (!text) return '';
  const patterns = [
    /【标题】\s*(.+)/,
    /标题[：:]\s*(.+)/,
    /^#+\s+(.+)/m,
    /^(.{10,40})$/m,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[1].trim().slice(0, 80);
  }
  return text.slice(0, 40);
}

export const STYLES = [
  { id: '推荐', icon: '🌟', label: '好物推荐' },
  { id: '教程', icon: '📖', label: '干货教程' },
  { id: '测评', icon: '📊', label: '真实测评' },
  { id: 'vlog', icon: '🎬', label: '生活分享' },
  { id: '探店', icon: '📍', label: '探店打卡' },
];

export const STYLE_PLACEHOLDERS = {
  '推荐': '例如：推荐一款平价好用的洗面奶，适合学生党...',
  '教程': '例如：手把手教你画日常通勤妆，5分钟搞定...',
  '测评': '例如：实测三款热门防晒霜，到底哪个不踩雷...',
  'vlog': '例如：周末在家做了一桌菜，记录治愈的一天...',
  '探店': '例如：南京西路新开的咖啡店，隐藏在小巷子里...',
};

export const REWRITE_STYLES = [
  { id: '全新视角', label: '全新视角' },
  { id: '更接地气', label: '更接地气' },
  { id: '更专业深度', label: '更专业深度' },
  { id: '更轻松有趣', label: '更轻松有趣' },
  { id: '干货浓缩', label: '干货浓缩' },
];
