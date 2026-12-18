import {identifyRepository, OWNER, WEB, NEW_POST, PUBLIC_LIST, splitTitle, isPost, request, loadPosts} from '../assets/data.js';
import {el, $, icon} from '../assets/ui.js';
import {markdown} from '../assets/render.js';

identifyRepository().then(() => {
  $('#native-new').href = NEW_POST;
  $('#native-all').href = PUBLIC_LIST;
  $('#manage-book').href = WEB + '/issues/1';
  $('#asset-draft').href = WEB + '/issues/new';
  $('#enter').disabled = $('#key').disabled = false;
}).catch(err => {
  $('#login-result').textContent = err.message + ' Reload to retry.';
});
const title = $('#title'), tag = $('#tag'), body = $('#body');
const form = $('#compose'), result = $('#result'), login = $('#login');
let session = null, entries = [], editing = null, dirty = false, busy = false;

function preview() {
  $('#headline').textContent = title.value.trim() || 'Untitled';
  $('#length').textContent = body.value.length + (body.value.length === 1 ? ' character' : ' characters');
  markdown($('#preview'), body.value || 'Your preview will appear here.');
}
function edit(post) {
  editing = post;
  const parts = post ? splitTitle(post.title) : null;
  title.value = parts?.title || '';
  tag.value = parts?.tag || '';
  body.value = post?.body || '';
  $('#mode').textContent = post ? 'Edit post' : 'Write a post';
  $('#save').textContent = post ? 'Save changes' : 'Publish post';
  dirty = false;
  result.replaceChildren();
  preview();
}
function switchTo(post) {
  if (busy || (dirty && !confirm('Discard your unsaved changes?'))) return;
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
  if (!busy && (!dirty || confirm('Sign out and discard your unsaved changes?'))) exit();
};
$('#new').onclick = () => switchTo(null);

login.onsubmit = async event => {
  event.preventDefault();
  if (window.self !== window.top) return;
  const token = $('#key').value.trim();
  login.reset();
  $('#enter').disabled = true;
  $('#login-result').textContent = 'Verifying your GitHub account…';
  try {
    if (!/^github_pat_[A-Za-z0-9_]+$/.test(token)) throw new Error('Use a fine-grained GitHub token.');
    const {value: author} = await request('/user', {token});
    if (author.id !== OWNER) throw new Error('This GitHub account cannot publish posts. You can still leave a message in the guestbook.');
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
    name.append(el('span','tag', live ? 'Published':'Unpublished'), splitTitle(post.title).title);
    const buttons = el('div','actions');
    const github = el('a','', 'GitHub ');
    github.append(icon('up'));
    github.href = WEB + '/issues/' + post.number;
    github.rel = 'noopener noreferrer';
    github.target = '_blank';
    const change = el('button','text-btn','Edit');
    change.onclick = () => switchTo(post);
    const toggle = el('button','text-btn', live ? 'Unpublish' : 'Republish');
    toggle.onclick = () => {
      const name = splitTitle(post.title).title;
      const prompt = live ? 'Unpublish “' + name + '”? The post and comments will stay public on GitHub.' :
        'Republish “' + name + '” on the blog?';
      if (busy || dirty && editing?.number === post.number) {
        if (!busy) alert('Please save your edits to this post first.');
        return;
      }
      if (confirm(prompt)) {
        save(post, {state: live ? 'closed' : 'open'}, false);
      }
    };
    buttons.append(github,change,toggle);
    row.append(name,buttons);
    items.append(row);
  }
  if (!entries.length) items.append(el('p','status','No posts yet.'));
}

async function save(original, data, fromEditor) {
  if (!session || busy) return;
  busy = $('#fields').disabled = $('#new').disabled = $('#logout').disabled = true;
  result.className = '';
  result.textContent = 'Saving…';
  const token = session;
  try {
    const path = original ? 'issues/' + original.number : 'issues';
    if (original) {
      const {value: latest} = await request(path, {token});
      if (!isPost(latest) || latest.title !== original.title || latest.body !== original.body ||
          latest.state !== original.state) {
        throw new Error('This post changed in another window. Copy your unsaved text, then refresh to check the latest version.');
      }
    }
    const {value: saved} = await request(path, {method:original ? 'PATCH' : 'POST', data, token});
    if (token !== session) return;
    if (!isPost(saved)) throw new Error('GitHub saved the issue, but the blog could not publish it. Check the author and the post label.');
    entries = [saved, ...entries.filter(p => p.number !== saved.number)].sort((a,b)=>b.number-a.number);
    if (fromEditor || saved.number === editing?.number) edit(saved);
    drawManager();
    result.textContent = saved.state === 'open' ? 'Published. ' : 'Unpublished. The post and comments are still public on GitHub.';
    if (saved.state === 'open') {
      const link = el('a','', 'View post ');
      link.append(icon('up'));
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
    result.textContent = 'Enter a title and post body. Leave square brackets out of the category.';
    return;
  }
  const data = {title:'[' + (tag.value.trim() || 'Notes') + '] ' + title.value.trim(), body:body.value};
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
$('#bold').onclick = () => insert('**','**','Bold text');
$('#code').onclick = () => insert('\n```\n','\n```\n','code');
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
    $('#image-error').textContent = 'Use an HTTPS image URL or the image markup from GitHub.';
    return;
  }
  $('#picture').close();
  insert('\n![','](<' + src + '>)\n','Alt text');
};
