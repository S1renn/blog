import {identifyRepository, OWNER, WEB, GUESTBOOK, PUBLIC_LIST, splitTitle, loadPosts, request, date} from './data.js';
import {$, el, icon} from './ui.js';
import {markdown} from './render.js';

let posts, loading, thread, lastRefresh = 0, page = 0, seq = 0;
const search = $('#search'), category = $('#category');
const list = $('#posts'), messages = $('#messages');

function drawList() {
  if (!posts) return;
  const query = search.value.trim().toLowerCase();
  const seen = posts.filter(i => (!category.value || category.value === splitTitle(i.title).tag)
    && (i.title + ' ' + i.body).toLowerCase().includes(query));
  $('#count').textContent = String(seen.length).padStart(2,'0');
  list.replaceChildren();
  if (!seen.length) {
    const notice = el('div','status',posts.length ? 'No posts match your filters.' : 'No posts yet.');
    if (posts.length) {
      const clear = el('button','text-btn','Clear filters');
      clear.onclick = () => { search.value = category.value = ''; drawList(); };
      notice.append(clear);
    }
    list.append(notice);
    return;
  }
  for (const item of seen) {
    const {tag, title} = splitTitle(item.title);
    const type = /verilog|fpga|circuit|chip|hardware|digital logic/i.test(tag) ? 'chip' :
                 /^(c|c\+\+|rust|go|embedded)$/i.test(tag) ? 'code' :
                 /python|linux|shell/i.test(tag) ? 'terminal' : 'file';
    const row = el('a','post-row');
    row.href = '#post/' + item.number;
    const glyph = el('span','tile ' + type);
    glyph.append(icon(type));
    const copy = el('div','row-copy');
    const summary = (item.body || '').replace(/<[^>]*>/g, '').replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/[`*#_~]/g, '').trim().split('\n')[0].slice(0,120);
    const heading = el('h3', '', title);
    heading.append(el('span','tag', tag));
    copy.append(heading, el('p','excerpt',summary));
    const time = el('time','date',date(item.created_at));
    time.dateTime = item.created_at;
    row.append(glyph, copy, time, icon('right'));
    list.append(row);
  }
}

function fillCategories() {
  const old = category.value;
  category.length = 1;
  for (const tag of new Set(posts.map(i => splitTitle(i.title).tag))) {
    category.add(new Option(tag, tag));
  }
  category.value = old;
  if (category.selectedIndex < 0) category.selectedIndex = 0;
}

function loadError(target, err, link) {
  const notice = el('div', 'status', err.message + ' ');
  const retry = el('button','text-btn','Retry');
  retry.onclick = () => route();
  const go = el('a','text-btn','View on GitHub');
  go.append(icon('up'));
  if (link) go.href = link;
  notice.append(retry);
  if (link) notice.append(go);
  target.replaceChildren(notice);
}

function showArticle(issue) {
  const story = $('#story');
  const {tag, title} = splitTitle(issue.title);
  document.title = title + ' · Logbook';
  const meta = el('div','meta');
  meta.append(el('span','tag',tag), el('time','date',date(issue.created_at)));
  const content = el('article','prose');
  markdown(content, issue.body);
  story.replaceChildren(meta, el('h1','article-title',title), content);
}

function message(comment) {
  const row = el('article','message');
  const name = comment.user?.id === OWNER ? 'Author' : (comment.user?.login || 'Deleted user');
  const author = el('div','by');
  author.append(el('strong','',name));
  const permalink = el('a','date',date(comment.created_at));
  permalink.href = WEB + '/issues/' + thread + '#issuecomment-' + comment.id;
  permalink.target = '_blank';
  permalink.rel = 'noopener noreferrer';
  author.append(permalink);
  // Visitor input never reaches the Markdown/HTML renderer.
  row.append(author, el('p','reply',comment.body || 'View this reply on GitHub'));
  return row;
}

async function comments(next = 1) {
  const mySeq = ++seq;
  lastRefresh = Date.now();
  $('#refresh').disabled = $('#more').disabled = true;
  if (next === 1) {
    $('#more').hidden = true;
    messages.replaceChildren(el('div','status',thread === GUESTBOOK ? 'Loading messages…' : 'Loading comments…'));
  }
  try {
    const {value, more} = await request('issues/' + thread + '/comments?per_page=40&page=' + next);
    if (seq !== mySeq) return;
    page = next;
    if (page === 1) messages.replaceChildren();
    messages.querySelector('.load-error')?.remove();
    if (!value.length && next === 1) {
      const empty = el('div','status empty');
      empty.append(icon('chat'), el('strong','',thread === GUESTBOOK ? 'No messages yet' : 'No comments yet'),
        el('span','',thread === GUESTBOOK ? 'What are you working on? Leave a note.' : 'Have a question or another approach? Join the discussion.'));
      messages.append(empty);
    }
    messages.append(...value.map(message));
    $('#more').hidden = !more;
  } catch (err) {
    if (seq !== mySeq) return;
    if (next === 1) messages.replaceChildren();
    messages.querySelector('.load-error')?.remove();
    messages.append(el('div','status load-error',err.message + ' You can still read and reply on GitHub.'));
  } finally {
    if (seq === mySeq) $('#refresh').disabled = $('#more').disabled = false;
  }
}

function discuss(number) {
  thread = number;
  $('#comment-link').hidden = $('.comment-nav').hidden = false;
  const general = number === GUESTBOOK;
  $('#discussion').hidden = false;
  $('#discussion').classList.toggle('guestbook',general);
  $('#discussion-title').textContent = general ? 'Guestbook' : 'Comments';
  $('#invitation').textContent = general ? 'Sign in on GitHub to leave a public message here.' : 'Sign in on GitHub to leave a public comment on this post.';
  const go = $('#comment-link');
  go.href = WEB + '/issues/' + number + '#issuecomment-new';
  go.replaceChildren(icon('chat'), general ? 'Leave a message' : 'Comment on GitHub', icon('up'));
  comments();
}

async function route() {
  const hash = location.hash;
  const book = hash === '#guestbook';
  const post = /^#post\/(\d+)$/.exec(hash);
  const number = post && Number(post[1]);
  ++seq;
  thread = null;
  $('#home').hidden = !!post || book;
  $('#reading').hidden = !post;
  $('#discussion').hidden = true;
  $('#journal-nav').setAttribute('aria-current',book ? 'false':'page');
  $('#book-nav').setAttribute('aria-current',book ? 'page':'false');
  document.title = (book ? 'Guestbook' : 'Engineering notes') + ' · Logbook';
  if (hash !== '#log') window.scrollTo(0,0);
  if (book) {
    $('#discussion').hidden = false;
    $('#discussion').classList.add('guestbook');
    $('#discussion-title').textContent = 'Guestbook';
    $('#invitation').textContent = '';
    $('#comment-link').hidden = $('.comment-nav').hidden = true;
    messages.replaceChildren(el('div', 'status', 'Loading messages…'));
    try {
      await identifyRepository();
      if (hash === location.hash) discuss(GUESTBOOK);
    } catch (err) {
      if (hash === location.hash) loadError(messages, err);
    }
    return;
  }
  const target = post ? $('#story') : list;
  if (!posts) {
    target.replaceChildren(el('div','status','Loading posts…'));
    try {
      loading ??= loadPosts().finally(() => {loading = null;});
      posts = await loading;
      fillCategories();
    } catch (err) {
      if (hash === location.hash) loadError(target, err, PUBLIC_LIST);
      return;
    }
    if (hash !== location.hash) return;
  }
  if (post) {
    const issue = posts.find(i => i.number === number);
    if (!issue) {
      target.replaceChildren(el('p','status','This post is no longer available.'));
      return;
    }
    showArticle(issue);
    discuss(number);
  } else {
    drawList();
    if (hash === '#log') $('#log').scrollIntoView();
  }
}

search.oninput = category.onchange = drawList;
$('#refresh').onclick = () => comments();
$('#more').onclick = () => comments(page + 1);
window.addEventListener('hashchange', route);
window.addEventListener('pageshow', e => { if (e.persisted) { posts = null; route(); } });
document.addEventListener('visibilitychange', () => {
  if (thread && !document.hidden && page <= 1 && Date.now() - lastRefresh > 10000) comments();
});
route();
