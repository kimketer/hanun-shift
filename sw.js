// 앱 파일을 기기에 저장해 두었다가 인터넷이 없어도 열리게 한다. 일정 데이터는 여기서 다루지 않는다(기기 저장소에만 있음).
// BUILD 와 PRECACHE 는 빌드할 때 채워진다(scripts/sw-precache.ts): 빌드마다 캐시 이름이 달라지고,
// 첫 방문 때 화면 파일과 JS·CSS 를 한 묶음으로 저장한다.
const BUILD = '134adb552499';
const PRECACHE = ["./", "./ads.txt", "./apple-touch-icon.png", "./assets/index-D065CFO7.js", "./assets/index-DetPh8uz.css", "./assets/Pretendard-Bold.subset-NvQkMce4.woff2", "./assets/Pretendard-Regular.subset-BZqc2FCe.woff2", "./assets/SUIT-Bold-b5xADI3O.woff2", "./assets/SUIT-Regular-CFOUFGy7.woff2", "./favicon-32.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./icon.svg", "./licenses/Pretendard-OFL.txt", "./licenses/SUIT-OFL.txt", "./manifest.webmanifest", "./privacy.html", "./theme-early.js"];
const PREFIX = 'hanun-shift-';
const CACHE = PREFIX + BUILD;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(() => tellPages()),
  );
});

// 열려 있는 화면에게 "이 판의 주 스크립트 이름"을 알린다. 화면이 자기 것과 다르면 앱이 백그라운드로 갈 때 조용히 다시 불러온다(UpdateApply).
function tellPages() {
  const main = PRECACHE.find((u) => /assets\/index-[\w-]+\.js$/.test(u)) || '';
  return self.clients.matchAll({ type: 'window' }).then((all) => all.forEach((c) => c.postMessage({ type: 'build', main })));
}

// 화면(index.html)은 네트워크 우선: 새 버전이 바로 보인다. 3초 안에 못 받으면 저장해 둔 화면.
// 받은 화면을 캐시에 덮어쓰지는 않는다(저장해 둔 JS·CSS 와 짝이 어긋나면 흰 화면이 되기 때문).
async function page(request) {
  const cache = await caches.open(CACHE);
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 3000);
  try {
    const res = await fetch(request.url, { signal: stop.signal, cache: 'no-cache' });
    // 호스팅이 리다이렉트한 응답은 화면 요청에 그대로 돌려줄 수 없다 → 내용만 다시 담는다
    if (res.ok) return res.redirected ? new Response(res.body, { status: res.status, headers: res.headers }) : res;
    throw new Error('bad status');
  } catch {
    // './index.html' 이 아니라 './' 를 쓴다: index.html 을 / 로 돌려보내는 호스팅에서도 열리게
    return (await cache.match('./')) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(page(req));
    return;
  }
  event.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req)));
});
