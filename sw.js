// 앱 파일을 기기에 저장해 두었다가 인터넷이 없어도 열리게 한다. 일정 데이터는 여기서 다루지 않는다(기기 저장소에만 있음).
// BUILD 와 PRECACHE 는 빌드할 때 채워진다(scripts/sw-precache.ts): 빌드마다 캐시 이름이 달라지고,
// 첫 방문 때 화면 파일과 JS·CSS 를 한 묶음으로 저장한다.
const BUILD = 'f5ef7a99c152-duet1-ig2';
const PRECACHE = ["./", "./install-guide.js", "./assets/duet-design.css", "./ads.txt", "./apple-touch-icon.png", "./assets/autumn-dark-CoDhuVg_.avif", "./assets/autumn-light-Cj3oVQow.avif", "./assets/clear-day-dark-C6agkKx8.avif", "./assets/clear-day-light-jvse2ZId.avif", "./assets/clear-night-dark-B0Um34DG.avif", "./assets/clear-night-light-Ci9J8FFk.avif", "./assets/cold-day-dark-DS4KHARc.avif", "./assets/cold-day-light-ByzkSAqJ.avif", "./assets/cold-night-dark-B-jY0BVO.avif", "./assets/cold-night-light-CmxSrAYK.avif", "./assets/fog-day-dark-CS-E_pit.avif", "./assets/fog-day-light-tHdE_CWg.avif", "./assets/fog-night-dark-W2__i76K.avif", "./assets/fog-night-light-BdmVcb55.avif", "./assets/hot-day-dark-DVlf0_u4.avif", "./assets/hot-day-light-O3uUOjRw.avif", "./assets/hot-night-dark-Dm51oolY.avif", "./assets/hot-night-light-C6JEI6k8.avif", "./assets/index-CQ1EYc5d-ig1.js", "./assets/index-DjbhP1Bw.css", "./assets/overcast-day-dark-CUtPDGpN.avif", "./assets/overcast-day-light-CBUONMkT.avif", "./assets/overcast-night-dark-iIu834ze.avif", "./assets/overcast-night-light-utYvEzwT.avif", "./assets/partly-day-dark-DNKM6aH4.avif", "./assets/partly-day-light-CzwqU08T.avif", "./assets/partly-night-dark-D_nrZ934.avif", "./assets/partly-night-light-DWNlLg1H.avif", "./assets/Pretendard-Bold.subset-NvQkMce4.woff2", "./assets/Pretendard-Regular.subset-BZqc2FCe.woff2", "./assets/rain-day-dark-TMBUL8Ar.avif", "./assets/rain-day-light-glMfN5Jh.avif", "./assets/rain-night-dark-D_oVXIzg.avif", "./assets/rain-night-light-CXVgozw2.avif", "./assets/snow-day-dark-s0Enq7UT.avif", "./assets/snow-day-light-DkwzF1u5.avif", "./assets/snow-night-dark-CfNJdDJd.avif", "./assets/snow-night-light-1isFQ9M2.avif", "./assets/spring-dark-BHEUMoN-.avif", "./assets/spring-light-Bg4Qv37C.avif", "./assets/SUIT-Bold-b5xADI3O.woff2", "./assets/SUIT-Regular-CFOUFGy7.woff2", "./assets/summer-dark-CSbsbb13.avif", "./assets/summer-light-CDJuTCpy.avif", "./assets/thunder-day-dark-C_2EFjYF.avif", "./assets/thunder-day-light-BKT6D0OT.avif", "./assets/thunder-night-dark-o8zFTDw7.avif", "./assets/thunder-night-light-IC-DiV2G.avif", "./assets/winter-dark-Bbeed2qq.avif", "./assets/winter-light-DpuGX3-l.avif", "./favicon-32.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./icon.svg", "./licenses/Pretendard-OFL.txt", "./licenses/SUIT-OFL.txt", "./manifest.webmanifest", "./privacy.html", "./theme-early.js"];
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
