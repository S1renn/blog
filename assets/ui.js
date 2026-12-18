const paths = {
  up: 'M6 18 18 6M6 6h12v12',
  right: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  lock: 'M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3m-4 5v2',
  down: 'M6 9l6 6 6-6',
  search: 'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
  chip: 'M5 5h14v14H5ZM9 9h6v6H9Zm0-7v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  code: 'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  terminal: 'M4 5l7 7-7 7m9-1h7',
  file: 'M6 2h8l5 5v15H5V2h1Zm8 0v6h5M9 12h6m-6 4h4',
  chat: 'M21 11a9 8.5 0 0 1-12 8L3 21l1.4-5.3A9 8.5 0 1 1 21 11ZM8 11h.1m3.9 0h.1m3.9 0h.1',
  refresh: 'M4 11a8 8 0 0 1 14-5l2 3m0-5v5h-5m5 4a8 8 0 0 1-14 5l-2-3m0 5v-5h5',
  plus: 'M4 12h16M12 4v16',
  pen: 'm15 5 4 4M4 16 17 3a1.4 1.4 0 0 1 2 0l2 2a1.4 1.4 0 0 1 0 2L8 20l-5 1Z',
  image: 'M3 4h18v16H3Zm0 13 5-5 3 3 4-5 6 7M10 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z'
};

export const $ = selector => document.querySelector(selector);
export function el(tag, css, text) {
  const item = document.createElement(tag);
  if (css) item.className = css;
  if (text != null) item.textContent = text;
  return item;
}
export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}
for (const placeholder of document.querySelectorAll('[data-icon]')) {
  placeholder.replaceWith(icon(placeholder.dataset.icon));
}
