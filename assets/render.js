import {marked} from './lib/marked.js';
import './lib/purify.min.js';

// Keep the public article and editor preview on exactly the same safe subset.
// Markdown can include GitHub's attached-image HTML, but no executable markup.
export function markdown(target, source) {
  const safe = window.DOMPurify.sanitize(marked.parse(source || '', {gfm: true}), {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: ['h1','h2','h3','h4','h5','h6','p','br','hr','pre','code','blockquote',
      'ol','ul','li','strong','em','del','a','img','table','thead','tbody','tr','th','td',
      's','sub','sup','kbd','details','summary','b','i'],
    ALLOWED_ATTR: ['src','alt','href','title','start','align'],
    ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false
  });
  for (const a of safe.querySelectorAll('a')) {
    if (!/^https?:\/\//i.test(a.getAttribute('href') || '')) a.removeAttribute('href');
    a.rel = 'noopener noreferrer nofollow';
    a.target = '_blank';
  }
  for (const img of safe.querySelectorAll('img')) {
    if (!/^https:\/\//i.test(img.getAttribute('src') || '')) {
      img.replaceWith(img.alt || '');
      continue;
    }
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
  }
  for (const table of safe.querySelectorAll('table')) {
    const wrap = document.createElement('div');
    wrap.className = 'scroll-table';
    table.replaceWith(wrap);
    wrap.append(table);
  }
  target.replaceChildren(safe);
}
