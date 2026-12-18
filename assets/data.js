// GitHub supplies the author identity and controls label assignments.
// Do not use a display name, issue text or comment to decide authorship.
// This is a public repository ID. Resolve ownership from GitHub rather than
// keeping an author's personal identifiers in the site and its fixtures.
export const REPOSITORY_ID = 1500989775;
const metadata = 'https://api.github.com/repositories/' + REPOSITORY_ID;
export const GUESTBOOK = 1;
export let OWNER, WEB, API, PUBLIC_LIST, NEW_POST;
let ownerLogin, pending;

export async function identifyRepository() {
  if (API) return;
  pending ??= request(metadata).finally(() => { pending = null; });
  const {value: repo} = await pending;
  const {owner} = repo;
  if (repo.id !== REPOSITORY_ID || owner?.type !== 'User' ||
      !Number.isSafeInteger(owner.id) || !/^[a-z0-9-]+$/i.test(owner.login) ||
      repo.full_name !== owner.login + '/blog') {
    throw new Error('Could not verify the blog repository.');
  }
  ownerLogin = owner.login;
  OWNER = owner.id;
  WEB = 'https://github.com/' + repo.full_name;
  PUBLIC_LIST = WEB + '/issues?q=is%3Aissue+is%3Aopen+author%3A' + ownerLogin + '+label%3Apost';
  NEW_POST = WEB + '/issues/new?labels=post&title=%5BNotes%5D%20';
  API = 'https://api.github.com/repos/' + repo.full_name;
}

export function isPost(issue) {
  return Number.isSafeInteger(OWNER) && issue?.repository_url === API && !issue.pull_request &&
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
  return new Date(iso).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'});
}

// Only send credentials to GitHub, never follow redirects with the editor open.
export async function request(path, {token, method = 'GET', data} = {}) {
  const url = new URL(path, API ? API + '/' : 'https://api.github.com/');
  const readMetadata = url.href === metadata && !token && method === 'GET';
  const blogRequest = API && (url.href === 'https://api.github.com/user' || url.href.startsWith(API + '/'));
  if (!readMetadata && !blogRequest) {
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
      403: 'GitHub denied access. Check that your token has read and write access to Issues in the blog repository.',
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
  await identifyRepository();
  const state = token ? 'all' : 'open';
  const result = new Map();
  for (let page = 1; ; page++) {
    const {value, more} = await request('issues?state=' + state +
      '&labels=post&creator=' + ownerLogin + '&per_page=100&page=' + page, {token});
    for (const item of value) {
      if (isPost(item) && (item.state === 'open' || token)) result.set(item.number, item);
    }
    if (!more) break;
  }
  return [...result.values()].sort((a, b) => b.number - a.number);
}
