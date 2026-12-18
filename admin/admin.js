import {OWNER, WEB, NEW_POST, PUBLIC_LIST, splitTitle, isPost, request, loadPosts} from '../assets/data.js';
import {el, $} from '../assets/ui.js';
import {markdown} from '../assets/render.js';

$('#native-new').href = NEW_POST;
$('#native-all').href = PUBLIC_LIST;
const title = $('#title'), tag = $('#tag'), body = $('#body');
const form = $('#compose'), result = $('#result'), login = $('#login');
let session = null, entries = [], editing = null, dirty = false, busy = false;

function preview() {
  $('#headline').textContent = title.value.trim() || '无标题';
  $('#length').textContent = body.value.length + ' 字符';
  markdown($('#preview'), body.value || '正文预览会显示在这里。');
}
function edit(post) {
  editing = post;
  const parts = post ? splitTitle(post.title) : null;
  title.value = parts?.title || '';
  tag.value = parts?.tag || '';
  body.value = post?.body || '';
  $('#mode').textContent = post ? '编辑日志' : '写日志';
  $('#save').textContent = post ? '保存修改' : '发布文章';
  dirty = false;
  result.replaceChildren();
  preview();
}
function switchTo(post) {
  if (busy || (dirty && !confirm('放弃当前尚未保存的更改？'))) return;
  edit(post);
  window.scrollTo(0,0);
  title.focus();
}
function exit() {
  session = null;
  entries = [];
  $('#fields').disabled = false;
  $('#studio').hidden = true;
  $('#signin').hidden = false;
  $('#picture').close();
  $('#address').value = '';
  $('#logout').hidden = true;
  login.reset();
  $('#login-result').textContent = '';
  $('#manage').replaceChildren();
  $('#tags').replaceChildren();
  edit(null);
}
window.addEventListener('pagehide', exit);
window.addEventListener('beforeunload', e => {
  if (dirty || busy) { e.preventDefault(); e.returnValue = true; }
});
$('#logout').onclick = () => {
  if (!busy && (!dirty || confirm('退出将丢弃未保存的文字，继续吗？'))) exit();
};
$('#new').onclick = () => switchTo(null);

login.onsubmit = async event => {
  event.preventDefault();
  if (window.self !== window.top) return;
  const token = $('#key').value.trim();
  login.reset();
  $('#enter').disabled = true;
  $('#login-result').textContent = '正在验证 GitHub 账号…';
  try {
    if (!/^github_pat_[A-Za-z0-9_]+$/.test(token)) throw new Error('请使用 GitHub 细粒度令牌。');
    const {value: author} = await request('/user', {token});
    if (author.id !== OWNER) throw new Error('这个 GitHub 账号没有发布权限。欢迎到留言板交流。');
    entries = await loadPosts(token);
    session = token;
    $('#signin').hidden = true;
    $('#studio').hidden = $('#logout').hidden = false;
    $('#login-result').textContent = '';
    edit(null);
    drawManager();
    window.scrollTo(0,0);
    title.focus();
  } catch (err) {
    $('#login-result').textContent = err.message;
  } finally {
    $('#enter').disabled = false;
  }
};

function drawManager() {
  const items = $('#manage');
  items.replaceChildren();
  $('#tags').replaceChildren(...Array.from(new Set(entries.map(p => splitTitle(p.title).tag)), t => new Option(t,t)));
  for (const post of entries) {
    const row = el('div','item');
    const name = el('h3');
    const live = post.state === 'open';
    name.append(el('span','tag', live ? '已发布':'已下架'), splitTitle(post.title).title);
    const buttons = el('div','actions');
    const github = el('a','', 'GitHub ↗');
    github.href = WEB + '/issues/' + post.number;
    github.rel = 'noopener noreferrer';
    github.target = '_blank';
    const change = el('button','text-btn','编辑');
    change.onclick = () => switchTo(post);
    const toggle = el('button','text-btn', live ? '下架' : '恢复发布');
    toggle.onclick = () => {
      const prompt = live ? '从博客下架？GitHub 上的原文和评论仍然公开。' : '恢复到博客首页？';
      if (busy || dirty && editing?.number === post.number) {
        if (!busy) alert('请先保存正在编辑的这篇日志。');
        return;
      }
      if (confirm('《' + splitTitle(post.title).title + '》' + prompt)) {
        save(post, {state: live ? 'closed' : 'open'}, false);
      }
    };
    buttons.append(github,change,toggle);
    row.append(name,buttons);
    items.append(row);
  }
  if (!entries.length) items.append(el('p','status','还没有日志。'));
}

async function save(original, data, fromEditor) {
  if (!session || busy) return;
  busy = $('#fields').disabled = $('#new').disabled = $('#logout').disabled = true;
  result.className = '';
  result.textContent = '正在保存…';
  const token = session;
  try {
    const path = original ? 'issues/' + original.number : 'issues';
    if (original) {
      const {value: latest} = await request(path, {token});
      if (!isPost(latest) || latest.title !== original.title || latest.body !== original.body ||
          latest.state !== original.state) {
        throw new Error('这篇文章已被其他窗口修改。请先复制未保存的正文，再刷新页面核对。');
      }
    }
    const {value: saved} = await request(path, {method:original ? 'PATCH' : 'POST', data, token});
    if (token !== session) return;
    if (!isPost(saved)) throw new Error('GitHub 已接收内容，但未通过博客发布检查。请检查作者与 post 标签。');
    entries = [saved, ...entries.filter(p => p.number !== saved.number)].sort((a,b)=>b.number-a.number);
    if (fromEditor || saved.number === editing?.number) edit(saved);
    drawManager();
    result.textContent = saved.state === 'open' ? '已发布。' : '已下架，原文和评论仍保留在 GitHub。';
    if (saved.state === 'open') {
      const link = el('a','', '查看文章 ↗');
      link.href = '../#post/' + saved.number;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      result.append(link);
    }
  } catch (err) {
    result.className = 'error';
    result.textContent = err.message;
  } finally {
    busy = $('#fields').disabled = $('#new').disabled = $('#logout').disabled = false;
    if (!fromEditor) result.scrollIntoView({block:'nearest'});
  }
}

form.oninput = () => { dirty = true; preview(); };
form.onsubmit = event => {
  event.preventDefault();
  if (!title.value.trim() || !body.value.trim() || /[\[\]]/.test(tag.value)) {
    result.className = 'error';
    result.textContent = '请填写标题和正文，分类里不要加方括号。';
    return;
  }
  const data = {title:'[' + (tag.value.trim() || '随笔') + '] ' + title.value.trim(), body:body.value};
  if (!editing) data.labels = ['post'];
  save(editing, data, true);
};

function insert(prefix, suffix, fallback) {
  const start = body.selectionStart, end = body.selectionEnd;
  const value = body.value.slice(start,end) || fallback;
  body.setRangeText(prefix + value + suffix, start, end, 'end');
  body.focus();
  body.setSelectionRange(start + prefix.length, start + prefix.length + value.length);
  body.dispatchEvent(new Event('input',{bubbles:true}));
}
$('#bold').onclick = () => insert('**','**','加粗文字');
$('#code').onclick = () => insert('\n```\n','\n```\n','代码');
$('#image').onclick = () => {
  $('#address').value = '';
  $('#image-error').textContent = '';
  $('#picture').showModal();
};
$('#cancel').onclick = () => $('#picture').close();
$('#insert').onclick = () => {
  const raw = $('#address').value.trim();
  const src = raw.match(/^!\[.*?\]\((https:\/\/[^\s]+)\)$/i)?.[1] ||
    raw.match(/^<img\b[^>]*\bsrc=["'](https:\/\/[^"'\s]+)["']/i)?.[1] || raw;
  if (!/^https:\/\/[^\s"<>]+$/i.test(src)) {
    $('#image-error').textContent = '请使用 HTTPS 图片地址或 GitHub 图片代码。';
    return;
  }
  $('#picture').close();
  insert('\n![','](<' + src + '>)\n','图片说明');
};
