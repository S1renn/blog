// GitHub supplies the author identity and controls label assignments.
// Do not use a display name, issue text or comment to decide authorship.
export const OWNER = 194075336;
export const REPO = 'S1renn/blog';
export const WEB = 'https://github.com/' + REPO;
export const API = 'https://api.github.com/repos/' + REPO;
export const GUESTBOOK = 1;
export const PUBLIC_LIST = WEB + '/issues?q=is%3Aissue+is%3Aopen+author%3AS1renn+label%3Apost';
export const NEW_POST = WEB + '/issues/new?labels=post&title=%5B%E9%9A%8F%E7%AC%94%5D%20';

export function isPost(issue) {
  return issue?.repository_url === API && !issue.pull_request &&
    issue.user?.id === OWNER && issue.author_association === 'OWNER' &&
    Number.isSafeInteger(issue.number) && issue.number > GUESTBOOK &&
    issue.labels?.some(label => label.name === 'post') &&
    (issue.state === 'open' || issue.state === 'closed');
}

export function splitTitle(title) {
  const match = /^\[([^\]\n]{1,30})\]\s*(.+)$/.exec(title.trim());
  return match ? {tag: match[1].trim() || '随笔', title: match[2].trim()} :
    {tag: '随笔', title: title.trim()};
}

export function date(iso) {
  return new Date(iso).toLocaleDateString('sv-SE', {timeZone:'Asia/Shanghai'}).replaceAll('-', '.');
}

// Only send credentials to GitHub, never follow redirects with the editor open.
export async function request(path, {token, method = 'GET', data} = {}) {
  const url = new URL(path, API + '/');
  if (url.origin !== 'https://api.github.com' ||
      !(url.href === 'https://api.github.com/user' || url.href.startsWith(API + '/'))) {
    throw new Error('无效的 GitHub 地址。');
  }
  const headers = {Accept: 'application/vnd.github+json'};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (data) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(url, {
      method, headers, body: data ? JSON.stringify(data) : undefined,
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      cache: 'no-store', signal: AbortSignal.timeout(method === 'GET' ? 14000 : 30000)
    });
  } catch {
    throw new Error(method === 'GET' ? '暂时连不上 GitHub。' : '没有收到 GitHub 的确认，请先在仓库核对结果，避免重复提交。');
  }
  if (!response.ok) {
    const msg = {
      401: '令牌无效或已过期，请重新登录。',
      403: 'GitHub 拒绝了请求，请确认 blog 仓库的 Issues 权限为读写。',
      404: '内容不存在，或当前账号没有访问权限。',
      422: 'GitHub 无法保存这些内容，请检查标题和正文长度。'
    };
    if (response.status === 429 || response.headers.get('X-RateLimit-Remaining') === '0') {
      throw new Error('GitHub 请求次数已达上限，请稍后刷新。');
    }
    throw new Error(msg[response.status] || 'GitHub 暂时不可用，请稍后重试。');
  }
  return {value: await response.json(), more: (response.headers.get('link') || '').includes('rel="next"')};
}

export async function loadPosts(token) {
  const state = token ? 'all' : 'open';
  const result = new Map();
  for (let page = 1; ; page++) {
    const {value, more} = await request('issues?state=' + state +
      '&labels=post&creator=S1renn&per_page=100&page=' + page, {token});
    for (const item of value) {
      if (isPost(item) && (item.state === 'open' || token)) result.set(item.number, item);
    }
    if (!more) break;
  }
  return [...result.values()].sort((a, b) => b.number - a.number);
}
