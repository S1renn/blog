// GitHub supplies the author identity and controls label assignments.
// Do not use a display name, issue text or comment to decide authorship.
export const OWNER = 194075336;
export const REPO = 'S1renn/blog';
export const WEB = 'https://github.com/' + REPO;
export const API = 'https://api.github.com/repos/' + REPO;
export const GUESTBOOK = 1;
export const PUBLIC_LIST = WEB + '/issues?q=is%3Aissue+is%3Aopen+author%3AS1renn+label%3Apost';
export const NEW_POST = WEB + '/issues/new?labels=post&title=%5BNotes%5D%20';

export function isPost(issue) {
  return issue?.repository_url === API && !issue.pull_request &&
    issue.user?.id === OWNER && issue.author_association === 'OWNER' &&
    Number.isSafeInteger(issue.number) && issue.number > GUESTBOOK &&
    issue.labels?.some(label => label.name === 'post') &&
    (issue.state === 'open' || issue.state === 'closed');
}

export function splitTitle(title) {
  const match = /^\[([^\]\n]{1,30})\]\s*(.+)$/.exec(title.trim());
  return match ? {tag: match[1].trim() || 'Notes', title: match[2].trim()} :
    {tag: 'Notes', title: title.trim()};
}

export function date(iso) {
  return new Date(iso).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric', timeZone:'Asia/Shanghai'});
}

// Only send credentials to GitHub, never follow redirects with the editor open.
export async function request(path, {token, method = 'GET', data} = {}) {
  const url = new URL(path, API + '/');
  if (url.origin !== 'https://api.github.com' ||
      !(url.href === 'https://api.github.com/user' || url.href.startsWith(API + '/'))) {
    throw new Error('Invalid GitHub URL.');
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
    throw new Error(method === 'GET' ? 'Could not reach GitHub.' : 'GitHub did not confirm the change. Check the repository before trying again to avoid duplicates.');
  }
  if (!response.ok) {
    const msg = {
      401: 'Your token is invalid or expired. Please sign in again.',
      403: 'GitHub denied access. Check that your token has read and write access to Issues in S1renn/blog.',
      404: 'This item is missing or you do not have permission to view it.',
      422: 'GitHub could not save the post. Check the length of the title and body.'
    };
    if (response.status === 429 || response.headers.get('X-RateLimit-Remaining') === '0') {
      throw new Error('GitHub’s request limit has been reached. Please refresh later.');
    }
    throw new Error(msg[response.status] || 'GitHub is temporarily unavailable. Please try again later.');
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
