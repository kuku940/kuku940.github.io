// Capture one cut-off across Astro's config and page generation.
export const buildTime = Number(globalThis.process?.env?.BLOG_BUILD_TIME ?? Date.now());

export function releaseTime(post) {
  const value = post.publishAt ?? post.date;
  const stamp = typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)
    ? Date.parse(value + 'T00:00:00+08:00')
    : typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value) : NaN;
  if (!Number.isFinite(stamp)) throw new Error(post.href + ': 日期必须是 YYYY-MM-DD 或带时区的 ISO 时间');
  for (const key of ['draft', 'pinned']) {
    if (post[key] !== undefined && typeof post[key] !== 'boolean') {
      throw new Error(post.href + ': ' + key + ' 必须为 true 或 false');
    }
  }
  return post.draft ? Infinity : stamp;
}

// Keep shared URLs working while the architecture series is off the public lists.
export const listArchitecture = false;
const architecturePaths = new Set([
  'redis-avalanche', 'jvm-gc', 'thread-pool', 'saga', 'retry-storm',
  'attention', 'rag', 'react-agent', 'agent-team', 'context-budget',
].map(slug => '/2026/12/16/' + slug + '/'));

export function isUnlisted(href) {
  const path = href.split(/[?#]/, 1)[0].replace(/\/?$/, '/');
  if (path === '/play/') return true; // Legacy index only. Individual games still live under /play/.
  return !listArchitecture && (path.startsWith('/labs/') || architecturePaths.has(path));
}
