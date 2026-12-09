// 앱 파일을 기기에 저장해 두었다가 인터넷이 없어도 열리게 한다. 일정 데이터는 여기서 다루지 않는다(기기 저장소에만 있음).
// BUILD 와 PRECACHE 는 빌드할 때 채워진다(scripts/sw-precache.ts): 빌드마다 캐시 이름이 달라지고,
// 첫 방문 때 화면 파일과 JS·CSS 를 한 묶음으로 저장한다.
const BUILD = '47cb24f827a1';
const PRECACHE = ["./", "./.git/COMMIT_EDITMSG", "./.git/config", "./.git/description", "./.git/HEAD", "./.git/hooks/applypatch-msg.sample", "./.git/hooks/commit-msg.sample", "./.git/hooks/fsmonitor-watchman.sample", "./.git/hooks/post-update.sample", "./.git/hooks/pre-applypatch.sample", "./.git/hooks/pre-commit.sample", "./.git/hooks/pre-merge-commit.sample", "./.git/hooks/pre-push.sample", "./.git/hooks/pre-rebase.sample", "./.git/hooks/pre-receive.sample", "./.git/hooks/prepare-commit-msg.sample", "./.git/hooks/push-to-checkout.sample", "./.git/hooks/sendemail-validate.sample", "./.git/hooks/update.sample", "./.git/index", "./.git/info/exclude", "./.git/logs/HEAD", "./.git/logs/refs/heads/gh-pages", "./.git/logs/refs/remotes/origin/gh-pages", "./.git/objects/01/eb6c5a69acc5adea8bc8975173b5c64fb4dc28", "./.git/objects/04/d2f5776a9400803eab3973bf322f8e179ad003", "./.git/objects/04/e4558d6596f80825dcaf4b3431a84f77c3c257", "./.git/objects/14/acbd56c70cb0b4d88e49522e764b5d5cbf8e22", "./.git/objects/16/0421b6039671e5c85e1646bee4167844a5d69c", "./.git/objects/1a/2aaf3055dd1bae55572e6a4b039fe1e146c8fc", "./.git/objects/1b/1c4757c27006b2e60d7d38cc2ff0ddb56e4af1", "./.git/objects/1f/158e772beedaf3255e314fde2847cc9c30b03a", "./.git/objects/27/f1c26e70090e2d5cfddfa69b3527da94fc49e2", "./.git/objects/34/67f4ebc119b55f6fbefb252b1d357c6f98ac38", "./.git/objects/37/8745b7f1b397cc5b9247e96e7c2aa455eace5c", "./.git/objects/39/608e8eae510504bac86e8c7939e66b48337a06", "./.git/objects/3c/c2c784947b6b64fb60bdf70361a9c026cdcdb3", "./.git/objects/42/1d7ad4e34f91471c589c4234a58d7eb6c0dedb", "./.git/objects/45/33f49e248b0e4f7ede414818c4dffda5936fb4", "./.git/objects/47/0b9c7130e86241ffe88289fd2cae914c928f7c", "./.git/objects/4c/042887e646baf1385009d81f300f8b9c715e2d", "./.git/objects/5a/71bfbe7388e302d7161066e0a7b184f733b340", "./.git/objects/5c/be049302337a5232e7a772c63113f7c28e6ac3", "./.git/objects/5e/f5c3fbf930cf70b42ca3b1eaaf7392078bfa73", "./.git/objects/6c/37acd787354f17fdf4c49ac46234944f9ed68c", "./.git/objects/6f/c8ec42f67d99de884a2e57a9f8fea1f01e23f5", "./.git/objects/7a/2473f744abc287d99a7e38b5df1ac9719ee3dc", "./.git/objects/7b/4f136d090464fad54df2bea9070175237ba972", "./.git/objects/7e/e44cf05fe09f5dc9293f40b96f3f9f66478d65", "./.git/objects/85/7be994efd541d943ab7504e6abef6a347e9a0e", "./.git/objects/88/4175e4d8415b4f5a7e929f17715e123e298ae1", "./.git/objects/88/d15fb5c32f5f391e69c5a250de5eb7df53a97f", "./.git/objects/8a/5271a7d5c8ef0389000a9890c9371f9b6b6f20", "./.git/objects/8c/ee1e80ae3382605898394ea921a125adfe553c", "./.git/objects/9b/6ca5eaffebf0385a5c80dcd73add4a2afbba50", "./.git/objects/ac/e05cb2eafcac09c6d5ca51fad9a7eab867f6c2", "./.git/objects/d2/8a35d8a44f4c963e29a0dab8a04a67687bfb9a", "./.git/objects/da/6a0da162d3da0dc2a5d351fdfd9aed7544e4bf", "./.git/objects/e6/9de29bb2d1d6434b8b29ae775ad8c2e48c5391", "./.git/objects/ea/21b9736d4636d772a7ba90cac30e348cb53de0", "./.git/objects/f2/63b53c3fe0eaa8ab8d548873b1eb93b209e4e6", "./.git/objects/f5/1b1d4245d319a94f6f0d18bc2388912acbf79e", "./.git/objects/f8/0bdb727651de9c769ca4f4a1bc641abde71d4d", "./.git/objects/f9/750280ee7b96fa4a6b7abafa576c145041c64a", "./.git/refs/heads/gh-pages", "./.git/refs/remotes/origin/gh-pages", "./apple-touch-icon.png", "./assets/index-CpBay5Zq.js", "./assets/index-rp_lX_Jt.css", "./assets/Pretendard-Bold.subset-NvQkMce4.woff2", "./assets/Pretendard-Regular.subset-BZqc2FCe.woff2", "./assets/SUIT-Bold-b5xADI3O.woff2", "./assets/SUIT-Regular-CFOUFGy7.woff2", "./favicon-32.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./icon.svg", "./licenses/Pretendard-OFL.txt", "./licenses/SUIT-OFL.txt", "./manifest.webmanifest"];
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
      .then(() => self.clients.claim()),
  );
});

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
