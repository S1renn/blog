import {OWNER, WEB, GUESTBOOK, PUBLIC_LIST, splitTitle, loadPosts, request, date} from './data.js';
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
    const notice = el('div','status',posts.length ? '没有找到相符的日志。' : '还没有公开的日志。');
    if (posts.length) {
      const clear = el('button','text-btn','清除筛选');
      clear.onclick = () => { search.value = category.value = ''; drawList(); };
      notice.append(clear);
    }
    list.append(notice);
    return;
  }
  for (const item of seen) {
    const {tag, title} = splitTitle(item.title);
    const type = /verilog|fpga|电路|芯片|硬件/i.test(tag) ? 'chip' :
                 /^(c|c\+\+|rust|go|嵌入式)$/i.test(tag) ? 'code' :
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
  const retry = el('button','text-btn','重试');
  retry.onclick = () => route();
  const go = el('a','text-btn','在 GitHub 查看 ↗');
  go.href = link;
  notice.append(retry, go);
  target.replaceChildren(notice);
}

function showArticle(issue) {
  const story = $('#story');
  const {tag, title} = splitTitle(issue.title);
  document.title = title + ' · S1renn';
  const meta = el('div','meta');
  meta.append(el('span','tag',tag), el('time','date',date(issue.created_at)));
  const content = el('article','prose');
  markdown(content, issue.body);
  story.replaceChildren(meta, el('h1','article-title',title), content);
}

function message(comment) {
  const row = el('article','message');
  const name = comment.user?.login || '已注销用户';
  const author = el('div','by');
  author.append(el('strong','',name));
  if (comment.user?.id === OWNER) author.append(el('span','tag','作者'));
  const permalink = el('a','date',date(comment.created_at));
  permalink.href = WEB + '/issues/' + thread + '#issuecomment-' + comment.id;
  permalink.target = '_blank';
  permalink.rel = 'noopener noreferrer';
  author.append(permalink);
  // Visitor input never reaches the Markdown/HTML renderer.
  row.append(author, el('p','reply',comment.body || '在 GitHub 查看这条回复'));
  return row;
}

async function comments(next = 1) {
  const mySeq = ++seq;
  lastRefresh = Date.now();
  $('#refresh').disabled = $('#more').disabled = true;
  if (next === 1) {
    $('#more').hidden = true;
    messages.replaceChildren(el('div','status','正在读取留言…'));
  }
  try {
    const {value, more} = await request('issues/' + thread + '/comments?per_page=40&page=' + next);
    if (seq !== mySeq) return;
    page = next;
    if (page === 1) messages.replaceChildren();
    messages.querySelector('.load-error')?.remove();
    if (!value.length && next === 1) {
      const empty = el('div','status empty');
      empty.append(icon('chat'), el('strong','',thread === GUESTBOOK ? '还没有留言' : '还没有评论'),
        el('span','',thread === GUESTBOOK ? '最近在折腾什么项目？来聊两句吧。' : '有疑问或不同的做法？欢迎一起讨论。'));
      messages.append(empty);
    }
    messages.append(...value.map(message));
    $('#more').hidden = !more;
  } catch (err) {
    if (seq !== mySeq) return;
    if (next === 1) messages.replaceChildren();
    messages.querySelector('.load-error')?.remove();
    messages.append(el('div','status load-error',err.message + ' 仍可通过上方按钮查看或回复。'));
  } finally {
    if (seq === mySeq) $('#refresh').disabled = $('#more').disabled = false;
  }
}

function discuss(number) {
  thread = number;
  const general = number === GUESTBOOK;
  $('#discussion').hidden = false;
  $('#discussion').classList.toggle('guestbook',general);
  $('#discussion-title').textContent = general ? '留言板' : '文章评论';
  $('#invitation').textContent = general ? '用 GitHub 账号留言，回复会公开显示在这里。' : '登录 GitHub 后，可在这篇日志下公开回复。';
  const go = $('#comment-link');
  go.href = WEB + '/issues/' + number + '#issuecomment-new';
  go.replaceChildren(icon('chat'), general ? '去 GitHub 留言' : '去 GitHub 评论', icon('up'));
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
  document.title = (book ? '留言板' : '技术日志') + ' · S1renn';
  if (hash !== '#log') window.scrollTo(0,0);
  if (book) return discuss(GUESTBOOK);
  const target = post ? $('#story') : list;
  if (!posts) {
    target.replaceChildren(el('div','status','正在读取日志…'));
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
      target.replaceChildren(el('p','status','找不到这篇日志，可能已下架。'));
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
