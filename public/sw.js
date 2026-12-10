// VibeBoard 离线缓存
// - 页面本身：每次都向服务器确认最新版本（不走浏览器 HTTP 缓存），断网才用缓存 → 新版本立刻生效
// - /assets/ 里带哈希的文件：内容永不变，直接用缓存 → 启动更快
// - Google 字体：先用缓存，后台再更新
// - GitHub API：不经过这里，由页面自己处理
const CACHE = 'vibeboard-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

// 必须在把响应交给页面之前就复制一份，否则页面读完后就复制不了了
const put = (req, res) => {
  if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'api.github.com') return;

  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => put(req, res)).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;

  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => put(req, res))));
    return;
  }
  e.respondWith(
    fetch(req, { cache: 'no-store' }).then(res => put(req, res))
      .catch(() => caches.match(req).then(r => r || caches.match(new URL('./', self.registration.scope).href)))
  );
});
