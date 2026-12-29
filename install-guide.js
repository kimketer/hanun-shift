/* 근무첵 설치 안내 (install-guide.js) — 2026-12-28, 12-29 고침(네이버 등 앱 안 화면에서 크롬·사파리로 열기)
   하는 일
   1) 폰과 브라우저를 알아보고, 그 폰에 맞는 설치 순서를 그림과 함께 보여 준다(한국어·中文·English).
   2) 설치가 됐는지(홈 화면 앱으로 열렸는지) 바로 알 수 있는 표시를 보여 준다.
   3) 카카오톡·위챗·네이버 같은 앱 안의 화면에서는 설치가 안 되므로 바깥 브라우저로 넘겨 준다.
   4) 오래된 브라우저에서 앱이 흰 화면으로 멈추면 까닭과 할 일을 보여 준다.
   앱 본체와 따로 도는 파일이다. 일정 데이터(IndexedDB)는 읽지도 쓰지도 않는다.
   앱 쪽 연결점: [data-install-guide] (설치 화면), [data-install-hint] (첫 화면 안내), 주소 뒤 ?install=1 (안내 바로 열기).
   오래된 브라우저에서도 돌아야 하므로 옛 문법(ES5)으로만 쓴다. */
(function () {
  'use strict';
  var W = window, D = document, N = navigator;

  /* ---------- 0. 옛 브라우저에 없는 기능 채우기 (앱 본체가 쓰는 것만) ---------- */
  try {
    if (!Object.fromEntries) Object.fromEntries = function (it) { var o = {}; Array.from(it).forEach(function (p) { o[p[0]] = p[1]; }); return o; };
    if (!Array.prototype.flat) Object.defineProperty(Array.prototype, 'flat', { configurable: true, writable: true, value: function (d) { d = d === undefined ? 1 : Math.floor(d); return d < 1 ? Array.prototype.slice.call(this) : Array.prototype.reduce.call(this, function (a, v) { return a.concat(Array.isArray(v) ? v.flat(d - 1) : [v]); }, []); } });
    if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, 'flatMap', { configurable: true, writable: true, value: function (f, t) { return Array.prototype.map.call(this, f, t).flat(1); } });
    if (!W.queueMicrotask) W.queueMicrotask = function (f) { Promise.resolve().then(f); };
  } catch (e) { /* 채우지 못해도 안내는 계속 */ }

  /* ---------- 1. 지금 어떤 폰·브라우저인지 ---------- */
  function detect(ua) {
    ua = ua || '';
    var e = { os: 'other', browser: 'other', inapp: null, brand: null, ios26: false, hmNext: false };
    var iOS = /iPhone|iPad|iPod/i.test(ua) || (N.platform === 'MacIntel' && N.maxTouchPoints > 1);
    if (iOS) e.os = 'ios'; else if (/Android|HarmonyOS|OpenHarmony/i.test(ua)) e.os = 'android';
    if (/MicroMessenger/i.test(ua)) e.inapp = 'wechat';
    else if (/KAKAOTALK/i.test(ua)) e.inapp = 'kakao';
    else if (/\bLine\//i.test(ua)) e.inapp = 'line';
    else if (/NAVER\(inapp|NAVER\(higgs/i.test(ua)) e.inapp = 'naver';
    else if (/DaumApps|Instagram|FBAN|FBAV|FB_IAB|Barcelona|band\/|everytimeApp|QQ\/|DingTalk|Weibo|TikTok|musical_ly|trill|BytedanceWebview|Zalo|Snapchat|Twitter|KAKAOSTORY|\(inapp/i.test(ua)) e.inapp = 'other';
    else if (iOS && /GSA\//i.test(ua)) e.inapp = 'other';
    else if (iOS && /AppleWebKit/i.test(ua) && !/Safari\//i.test(ua)) e.inapp = 'other';
    else if (e.os === 'android' && /; wv\)/i.test(ua)) e.inapp = 'other';
    if (/OpenHarmony|ArkWeb/i.test(ua)) e.hmNext = true;
    if (/XiaoMi|MiuiBrowser|Redmi|POCO|\bMi \d/i.test(ua) || /\bM?2[0-9]{3}[0-9A-Z]{0,5}[A-Z][0-9A-Z]{0,4}\b/.test(ua)) e.brand = 'xiaomi';
    else if (/HUAWEI|HONOR|HarmonyOS|OpenHarmony|HMSCore|HuaweiBrowser/i.test(ua)) e.brand = 'huawei';
    if (iOS) {
      if (/CriOS/i.test(ua)) e.browser = 'chrome';
      else if (/FxiOS|EdgiOS|OPiOS|Whale|DuckDuckGo/i.test(ua)) e.browser = 'other';
      else if (/Safari\//i.test(ua)) e.browser = 'safari';
      var v = /Version\/(\d+)/.exec(ua);
      e.ios26 = !!(v && +v[1] >= 26);
    } else if (e.os === 'android') {
      if (/SamsungBrowser/i.test(ua)) e.browser = 'samsung';
      else if (/MiuiBrowser|XiaoMi\//i.test(ua)) e.browser = 'mi';
      else if (/HuaweiBrowser|HMSCore/i.test(ua) || e.hmNext) e.browser = 'huawei';
      else if (/UCBrowser|UCWEB|MQQBrowser|QQBrowser|baiduboxapp|BIDUBrowser|360(SE|EE|Browser)|QihooBrowser|Quark|OPPOBrowser|HeyTapBrowser|VivoBrowser/i.test(ua)) e.browser = 'cn';
      else if (/Firefox|EdgA|OPR\/|Whale|NAVER/i.test(ua)) e.browser = 'other';
      else if (/Chrome\//i.test(ua)) e.browser = 'chrome';
    }
    e.samsung = e.os === 'android' && /SAMSUNG|\bSM-[A-Z]\d|SamsungBrowser/i.test(ua);
    return e;
  }
  var ENV = detect(N.userAgent);
  /* 크롬은 기종 이름을 숨기므로(Android 10; K) 따로 물어본다 */
  try {
    if (!ENV.brand && N.userAgentData && N.userAgentData.getHighEntropyValues) {
      N.userAgentData.getHighEntropyValues(['model']).then(function (d) {
        var m = (d && d.model) || '';
        if (/Redmi|POCO|Xiaomi|^Mi |^M2\d{3}|^2\d{3}[0-9A-Z]{4,}/i.test(m)) ENV.brand = 'xiaomi';
        else if (/HUAWEI|HONOR|^(ELS|LIO|ANA|NOH|TAS|JAD|ALN|BRA|HBN)-/i.test(m)) ENV.brand = 'huawei';
        if (ENV.brand) refresh();
      }).catch(function () {});
    }
  } catch (e) {}

  function mm(q) { try { return !!(W.matchMedia && W.matchMedia(q).matches); } catch (e) { return false; } }
  function standalone() { return mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || mm('(display-mode: minimal-ui)') || N.standalone === true; }
  function ls(k, v) { try { if (v === undefined) return W.localStorage.getItem(k); if (v === null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, v); } catch (e) {} return null; }
  var HTTP = /^https?:/i.test(W.location.href);
  var BASE = W.location.origin + W.location.pathname.replace(/[^/]*$/, '');
  var installedHere = ls('ig-installed') === '1';
  var promptEvt = null;

  W.addEventListener('beforeinstallprompt', function (ev) { ev.preventDefault(); promptEvt = ev; refresh(); });
  W.addEventListener('appinstalled', function () { installedHere = true; ls('ig-installed', '1'); promptEvt = null; justInstalled = true; refresh(); });
  var justInstalled = false;
  try {
    if (N.getInstalledRelatedApps) N.getInstalledRelatedApps().then(function (a) {
      var has = !!(a && a.length);
      if (has !== installedHere) { installedHere = has; ls('ig-installed', has ? '1' : null); refresh(); }
    }).catch(function () {});
  } catch (e) {}

  /* ---------- 2. 글 (한국어·中文·English) ---------- */
  var T = {
    ko: {
      app: '근무첵',
      st_ok: '설치 완료', st_ok_d: '지금 홈 화면 앱으로 열려 있어요. 이 표시가 보이면 설치가 잘 된 거예요.',
      st_has: '이 폰에 설치돼 있어요', st_has_d: '지금은 인터넷 창으로 보고 있어요. 홈 화면의 근무첵 아이콘으로 여세요. 아이콘이 없으면 아래 순서로 다시 설치하세요.',
      st_no: '아직 설치 전이에요', st_no_d: '지금은 인터넷 창으로 보고 있어요. 이미 추가했다면 홈 화면의 근무첵 아이콘으로 여세요. 그 아이콘으로 열었을 때 여기에 “설치 완료”가 보여요.',
      st_file: '지금은 파일로 열었어요. 홈 화면 설치는 인터넷 주소로 열었을 때 할 수 있어요.',
      hint_t: '홈 화면에 설치하면 앱처럼 써요', hint_b: '설치 방법 보기',
      title: '홈 화면에 설치', close: '닫기', later: '나중에 할게요',
      pick: '어떤 폰이에요?', tab_iphone: '아이폰', tab_galaxy: '갤럭시·크롬', tab_xiaomi: '샤오미', tab_huawei: '화웨이', tab_other: '그 밖의 폰',
      now: '지금 설치하기', now_d: '이 버튼을 누르고 “설치”를 누르면 끝나요.',
      done_t: '설치했어요', done_d: '홈 화면(또는 앱 목록)에서 근무첵 아이콘을 찾아 여세요.',
      copy: '주소 복사', copied: '복사했어요. 브라우저 주소 칸에 붙여 넣으세요.', copyfail: '복사하지 못했어요. 아래 주소를 길게 눌러 복사하세요.',
      open_safari: '사파리로 열기', open_browser: '다른 브라우저로 열기', open_chrome: '크롬으로 열기', open_samsung: '삼성 인터넷으로 열기', open_default: '기본 브라우저로 열기',
      open_fail: '안 열리면 아래 순서대로 하거나, 주소를 복사해 브라우저에 붙여 넣으세요.',
      in_t: '여기서는 설치가 안 돼요', in_kakao: '카카오톡 안의 화면이에요. 사파리나 크롬 같은 브라우저로 열어야 설치할 수 있어요.',
      in_wechat: '위챗 안의 화면이에요. 오른쪽 위 “···” → “브라우저에서 열기(在浏览器打开)”를 누르세요.',
      in_other: '다른 앱 안의 화면이에요. 사파리나 크롬 같은 브라우저로 열어야 설치할 수 있어요.',
      in_naver: '네이버 앱 안의 화면이에요. 크롬이나 사파리 같은 브라우저로 열어야 설치할 수 있어요.',
      in_and_naver: '버튼이 안 되면: 네이버 화면 아래(또는 위)의 메뉴(≡, ⋮) → “다른 브라우저로 열기”나 “기본 브라우저로 열기”',
      in_ios_naver: '버튼이 안 되면: 네이버 화면 아래의 메뉴(≡, ···)나 공유 버튼 → “Safari로 열기”',
      in_and_paste: '그래도 안 되면 “주소 복사”를 누르고, 크롬 앱을 열어 주소 칸에 붙여 넣으세요.',
      in_ios_paste: '그래도 안 되면 “주소 복사”를 누르고, 사파리 앱을 열어 주소 칸에 붙여 넣으세요.',
      g_other: '이 브라우저에서 “홈 화면에 추가”가 안 보이면 크롬으로 열어 주세요.',
      in_ios_steps: '오른쪽 아래(또는 위)의 공유·메뉴 버튼 → “Safari로 열기”',
      in_and_steps: '오른쪽 위(또는 아래) “⋮ / ≡” → “다른 브라우저로 열기”',
      i1_new: '사파리 주소 칸 옆의 “···”를 누르고 “공유”를 누르세요.',
      i1_old: '화면 아래 가운데의 공유 버튼(네모에서 화살표가 위로 나온 모양)을 누르세요. 안 보이면 주소 칸 옆 “···”를 먼저 누르세요.',
      i2: '목록을 위로 밀어 올려 “홈 화면에 추가”를 누르세요.',
      i3: '오른쪽 위 “추가”를 누르세요. “웹 앱으로 열기”가 보이면 켠 채로 두세요.',
      i4: '홈 화면에 생긴 근무첵 아이콘으로 여세요.',
      i_chrome: '아이폰 크롬에서는 주소 칸 오른쪽의 공유 버튼 → “홈 화면에 추가”예요. 메뉴에 없으면 사파리로 열어 주세요.',
      i_data: '근무표는 설치한 뒤 홈 화면 아이콘으로 열어서 넣으세요. 사파리에서 넣은 근무표는 앱에서 안 보일 수 있어요. 이미 넣었다면 설정 > 백업으로 옮길 수 있어요.',
      g1: '크롬 오른쪽 위 “⋮”를 누르세요.', g2: '“홈 화면에 추가”(또는 “앱 설치”)를 누르고 “설치”를 누르세요.', g3: '홈 화면이나 앱 목록에 생긴 근무첵 아이콘으로 여세요.',
      g_sam: '삼성 인터넷은 아래 “≡” → “현재 페이지 추가” → “홈 화면”이에요.',
      x_lead: '샤오미는 크롬으로 열어서 설치하는 것이 가장 잘 돼요.',
      x_mi: '크롬이 없으면 Mi 브라우저 메뉴(≡) → “홈 화면에 추가”(添加到桌面)를 누르세요. 이때는 앱 설치가 아니라 바로가기가 생겨요.',
      perm_t: '눌렀는데 아이콘이 안 생기면',
      x_perm: '설정 → 앱 → 앱 관리 → 크롬(쓰는 브라우저) → 기타 권한 → “홈 화면 바로가기”를 허용으로 바꾼 뒤 다시 해 보세요.',
      h_lead: '화웨이는 구글 크롬이 없는 폰이 많아요. 그러면 “앱 설치” 대신 홈 화면 바로가기로 써요.',
      h1: '화웨이 브라우저에서 이 주소를 열고 메뉴(⋮ 또는 점 네 개)를 누르세요.',
      h2: '“홈 화면에 추가”(添加到桌面)를 누르세요.',
      h_perm: '설정 → 앱 → 앱 → 브라우저 → 권한 → “홈 화면 바로가기 만들기”(创建桌面快捷方式)를 허용으로 바꾼 뒤 다시 해 보세요.',
      h_next: '새 화웨이(HarmonyOS 5 이상)는 홈 화면에 추가가 없을 수 있어요. 그럴 때는 브라우저의 책갈피(书签)나 브라우저 첫 화면 바로가기에 넣어 쓰세요.',
      h_chrome: '크롬이 있는 폰이면 크롬으로 여는 것이 더 잘 돼요.',
      o_lead: '브라우저 메뉴(⋮ 또는 ≡)에서 “홈 화면에 추가”, “바탕화면에 추가”(添加到桌面), “앱 설치” 가운데 보이는 것을 누르세요.',
      o_cn: 'UC·QQ 같은 브라우저는 메뉴 → “도구 상자”나 “더 보기” 안에 있어요. 메뉴에 없으면 크롬이나 삼성 인터넷으로 이 주소를 열어 주세요.',
      same: '바로가기로 써도 근무표는 그 브라우저 안에 저장돼요. 늘 같은 브라우저, 같은 아이콘으로 여세요. 바로가기는 열었을 때 주소 칸이 보이고 “설치 전”으로 나올 수 있어요. 홈 화면에 아이콘이 생겼으면 된 거예요.',
      book: '설치가 끝내 안 되면 이 주소를 책갈피(즐겨찾기)에 넣어 두고 써도 돼요.',
      chk_t: '설치가 됐는지 확인하는 법', chk_1: '홈 화면에 근무첵 아이콘이 생겼어요.', chk_2: '그 아이콘으로 열면 위쪽에 주소 칸이 없어요.', chk_3: '설정 > 홈 화면에 설치에 “설치 완료”가 보여요.',
      toast_t: '설치 완료', toast_d: '앞으로는 이 아이콘으로 여세요.', toast_ios: '사파리에서 넣어 둔 근무표가 안 보이면, 사파리에서 설정 > 백업으로 파일을 만든 뒤 여기서 불러오세요.',
      fail_t: '이 브라우저에서는 근무첵이 열리지 않아요', fail_d: '브라우저가 오래됐거나 일부 기능이 꺼져 있어요.',
      fail_ios: '아이폰은 설정 > 일반 > 소프트웨어 업데이트를 한 뒤 사파리로 열어 주세요.', fail_and: '크롬이나 삼성 인터넷으로 이 주소를 열거나, 브라우저를 최신판으로 업데이트해 주세요.',
      p_share: '공유', p_a2hs: '홈 화면에 추가', p_add: '추가', p_webapp: '웹 앱으로 열기', p_copy: '복사', p_bm: '책갈피 추가', p_install: '앱 설치', p_other: '다른 브라우저로 열기',
      p_desk: '홈 화면에 추가', p_perm: '홈 화면 바로가기', p_before: '설치 전', p_after: '설치됨', p_addr: '주소 칸', p_cur: '현재 페이지 추가', p_home: '홈 화면', p_newtab: '새 탭', p_allow: '허용'
    },
    zh: {
      app: '근무첵',
      st_ok: '已安装', st_ok_d: '现在是从主屏幕图标打开的。看到这个标记就说明安装成功了。',
      st_has: '这部手机已经安装', st_has_d: '现在是在浏览器里看。请从主屏幕上的“근무첵”图标打开。找不到图标的话，请按下面的步骤重新安装。',
      st_no: '还没有安装', st_no_d: '现在是在浏览器里看。如果已经添加过，请从主屏幕上的“근무첵”图标打开，那时这里会显示“已安装”。',
      st_file: '现在是用文件打开的。要用网址打开才能添加到主屏幕。',
      hint_t: '添加到主屏幕，就能像 App 一样使用', hint_b: '查看安装方法',
      title: '添加到主屏幕', close: '关闭', later: '以后再说',
      pick: '您用的是哪种手机？', tab_iphone: 'iPhone', tab_galaxy: '三星·Chrome', tab_xiaomi: '小米', tab_huawei: '华为', tab_other: '其他手机',
      now: '立即安装', now_d: '点这个按钮，再点“安装”就完成了。',
      done_t: '安装好了', done_d: '请在主屏幕（或应用列表）找到“근무첵”图标并打开。',
      copy: '复制网址', copied: '已复制。请粘贴到浏览器的地址栏。', copyfail: '复制失败。请长按下面的网址复制。',
      open_safari: '用 Safari 打开', open_browser: '用其他浏览器打开', open_chrome: '用 Chrome 打开', open_samsung: '用三星浏览器打开', open_default: '用默认浏览器打开',
      open_fail: '如果打不开，请按下面的步骤操作，或复制网址后粘贴到浏览器。',
      in_t: '在这里无法安装', in_kakao: '现在是 KakaoTalk 里的页面。要用 Safari、Chrome 等浏览器打开才能安装。',
      in_wechat: '现在是微信里的页面。请点右上角“···” → “在浏览器打开”。',
      in_other: '现在是其他 App 里的页面。要用 Safari、Chrome 等浏览器打开才能安装。',
      in_naver: '现在是 NAVER App 里的页面。要用 Chrome、Safari 等浏览器打开才能安装。',
      in_and_naver: '按钮没反应时：点 NAVER 页面下方（或上方）的菜单（≡、⋮）→ “用其他浏览器打开”或“用默认浏览器打开”',
      in_ios_naver: '按钮没反应时：点 NAVER 页面下方的菜单（≡、···）或分享按钮 → “在 Safari 中打开”',
      in_and_paste: '还是不行的话，点“复制网址”，再打开 Chrome，把网址粘贴到地址栏。',
      in_ios_paste: '还是不行的话，点“复制网址”，再打开 Safari，把网址粘贴到地址栏。',
      g_other: '如果这个浏览器里没有“添加到主屏幕”，请用 Chrome 打开。',
      in_ios_steps: '点右下角（或上方）的分享/菜单按钮 → “在 Safari 中打开”',
      in_and_steps: '点右上角（或下方）“⋮ / ≡” → “用其他浏览器打开”',
      i1_new: '点 Safari 地址栏旁边的“···”，再点“共享”。',
      i1_old: '点屏幕下方中间的分享按钮（方框里有向上箭头）。如果看不到，请先点地址栏旁边的“···”。',
      i2: '把列表往上滑，点“添加到主屏幕”。',
      i3: '点右上角“添加”。如果看到“作为网页 App 打开”，请保持打开。',
      i4: '从主屏幕上新出现的“근무첵”图标打开。',
      i_chrome: 'iPhone 的 Chrome：点地址栏右边的分享按钮 → “添加到主屏幕”。如果没有这一项，请用 Safari 打开。',
      i_data: '请在安装后，从主屏幕图标打开再填写排班。在 Safari 里填写的排班，在 App 里可能看不到。已经填写的话，可以用 设置 > 备份 转移。',
      g1: '点 Chrome 右上角的“⋮”。', g2: '点“添加到主屏幕”（或“安装应用”），再点“安装”。', g3: '从主屏幕或应用列表里的“근무첵”图标打开。',
      g_sam: '三星浏览器：下方“≡” → “添加当前网页” → “主屏幕”。',
      x_lead: '小米手机用 Chrome 打开来安装最稳妥。',
      x_mi: '没有 Chrome 的话，在小米浏览器菜单（≡）里点“添加到桌面”。这样生成的是快捷方式，不是 App。',
      perm_t: '点了以后没有出现图标',
      x_perm: '设置 → 应用设置 → 应用管理 → Chrome（或所用浏览器）→ 其他权限 → 允许“桌面快捷方式”，然后再试一次。',
      h_lead: '很多华为手机没有 Google Chrome。这时不是“安装应用”，而是用桌面快捷方式。',
      h1: '用华为浏览器打开这个网址，点菜单（⋮ 或四个点）。',
      h2: '点“添加到桌面”。',
      h_perm: '设置 → 应用和服务 → 应用管理 → 浏览器 → 权限 → 允许“创建桌面快捷方式”，然后再试一次。',
      h_next: '新款华为（HarmonyOS 5 及以上）可能没有“添加到桌面”。这时请加入浏览器的书签，或添加到浏览器首页的快捷方式。',
      h_chrome: '手机里有 Chrome 的话，用 Chrome 打开更稳妥。',
      o_lead: '在浏览器菜单（⋮ 或 ≡）里，点“添加到主屏幕”“添加到桌面”“安装应用”中能看到的一项。',
      o_cn: 'UC、QQ 等浏览器在 菜单 → “工具箱”或“更多”里。菜单里没有的话，请用 Chrome 或三星浏览器打开这个网址。',
      same: '用快捷方式时，排班保存在那个浏览器里。请一直用同一个浏览器、同一个图标打开。用快捷方式打开时可能还会看到地址栏，并显示“还没有安装”。只要桌面上有了图标就可以了。',
      book: '实在装不上的话，把这个网址加入书签（收藏）也可以使用。',
      chk_t: '怎样确认安装成功', chk_1: '主屏幕上出现了“근무첵”图标。', chk_2: '从那个图标打开时，上方没有地址栏。', chk_3: '设置 > 添加到主屏幕 里显示“已安装”。',
      toast_t: '已安装', toast_d: '以后请从这个图标打开。', toast_ios: '如果看不到在 Safari 里填写的排班，请在 Safari 里用 设置 > 备份 生成文件，再到这里导入。',
      fail_t: '这个浏览器打不开 근무첵', fail_d: '浏览器版本太旧，或部分功能被关闭。',
      fail_ios: 'iPhone 请在 设置 > 通用 > 软件更新 更新后，用 Safari 打开。', fail_and: '请用 Chrome 或三星浏览器打开这个网址，或把浏览器更新到最新版。',
      p_share: '共享', p_a2hs: '添加到主屏幕', p_add: '添加', p_webapp: '作为网页 App 打开', p_copy: '拷贝', p_bm: '添加书签', p_install: '安装应用', p_other: '在浏览器打开',
      p_desk: '添加到桌面', p_perm: '桌面快捷方式', p_before: '未安装', p_after: '已安装', p_addr: '地址栏', p_cur: '添加当前网页', p_home: '主屏幕', p_newtab: '新标签页', p_allow: '允许'
    },
    en: {
      app: '근무첵',
      st_ok: 'Installed', st_ok_d: 'You opened this from the Home Screen icon. If you see this mark, the install worked.',
      st_has: 'Installed on this phone', st_has_d: 'You are looking at it in the browser now. Open it from the 근무첵 icon on your Home Screen. If there is no icon, install again with the steps below.',
      st_no: 'Not installed yet', st_no_d: 'You are looking at it in the browser now. If you already added it, open the 근무첵 icon on your Home Screen. Opened that way, this box says “Installed”.',
      st_file: 'This was opened as a file. To install, open it from its web address.',
      hint_t: 'Add it to your Home Screen to use it like an app', hint_b: 'Show how to install',
      title: 'Install on Home Screen', close: 'Close', later: 'Maybe later',
      pick: 'Which phone do you have?', tab_iphone: 'iPhone', tab_galaxy: 'Galaxy · Chrome', tab_xiaomi: 'Xiaomi', tab_huawei: 'Huawei', tab_other: 'Other phones',
      now: 'Install now', now_d: 'Tap this button, then tap “Install”.',
      done_t: 'Installed', done_d: 'Find the 근무첵 icon on your Home Screen (or app list) and open it.',
      copy: 'Copy address', copied: 'Copied. Paste it into your browser’s address bar.', copyfail: 'Could not copy. Press and hold the address below to copy it.',
      open_safari: 'Open in Safari', open_browser: 'Open in another browser', open_chrome: 'Open in Chrome', open_samsung: 'Open in Samsung Internet', open_default: 'Open in default browser',
      open_fail: 'If nothing opens, follow the steps below, or copy the address and paste it into your browser.',
      in_t: 'You can’t install from here', in_kakao: 'This is a page inside KakaoTalk. Open it in a browser such as Safari or Chrome to install.',
      in_wechat: 'This is a page inside WeChat. Tap “···” at the top right → “Open in Browser” (在浏览器打开).',
      in_other: 'This is a page inside another app. Open it in a browser such as Safari or Chrome to install.',
      in_naver: 'This is a page inside the NAVER app. Open it in a browser such as Chrome or Safari to install.',
      in_and_naver: 'If the button does nothing: tap the menu (≡, ⋮) at the bottom (or top) of the NAVER screen → “Open in other browser” or “Open in default browser”',
      in_ios_naver: 'If the button does nothing: tap the menu (≡, ···) or the share button at the bottom of the NAVER screen → “Open in Safari”',
      in_and_paste: 'If that still fails, tap “Copy address”, open the Chrome app and paste it into the address bar.',
      in_ios_paste: 'If that still fails, tap “Copy address”, open the Safari app and paste it into the address bar.',
      g_other: 'If this browser has no “Add to Home screen”, open the page in Chrome.',
      in_ios_steps: 'Tap the share or menu button at the bottom right (or top) → “Open in Safari”',
      in_and_steps: 'Tap “⋮ / ≡” at the top right (or bottom) → “Open in other browser”',
      i1_new: 'Tap “···” next to Safari’s address bar, then tap “Share”.',
      i1_old: 'Tap the Share button at the bottom centre (a square with an arrow pointing up). If you can’t see it, tap “···” next to the address bar first.',
      i2: 'Scroll the list up and tap “Add to Home Screen”.',
      i3: 'Tap “Add” at the top right. If you see “Open as Web App”, leave it on.',
      i4: 'Open the new 근무첵 icon on your Home Screen.',
      i_chrome: 'In Chrome on iPhone: tap the Share button at the right of the address bar → “Add to Home Screen”. If it is not there, open this page in Safari.',
      i_data: 'Enter your shifts after installing, opened from the Home Screen icon. Shifts entered in Safari may not show in the app. If you already entered them, move them with Settings > Backup.',
      g1: 'Tap “⋮” at the top right of Chrome.', g2: 'Tap “Add to Home screen” (or “Install app”), then tap “Install”.', g3: 'Open the 근무첵 icon on your Home Screen or app list.',
      g_sam: 'Samsung Internet: “≡” at the bottom → “Add page to” → “Home screen”.',
      x_lead: 'On Xiaomi phones, installing from Chrome works best.',
      x_mi: 'Without Chrome, open the Mi Browser menu (≡) → “Add to Home screen” (添加到桌面). This makes a shortcut, not an app.',
      perm_t: 'If no icon appears after you tap',
      x_perm: 'Settings → Apps → Manage apps → Chrome (or your browser) → Other permissions → allow “Home screen shortcuts”, then try again.',
      h_lead: 'Many Huawei phones have no Google Chrome. Then you use a Home Screen shortcut instead of “Install app”.',
      h1: 'Open this address in Huawei Browser and tap the menu (⋮ or four dots).',
      h2: 'Tap “Add to home screen” (添加到桌面).',
      h_perm: 'Settings → Apps → Apps → Browser → Permissions → allow “Create home screen shortcuts” (创建桌面快捷方式), then try again.',
      h_next: 'Newer Huawei phones (HarmonyOS 5 and later) may not have “Add to home screen”. Then save it in the browser’s bookmarks (书签) or on the browser’s start page.',
      h_chrome: 'If the phone has Chrome, opening it in Chrome works better.',
      o_lead: 'In the browser menu (⋮ or ≡), tap whichever you see: “Add to Home screen”, “Add to desktop” (添加到桌面) or “Install app”.',
      o_cn: 'In UC, QQ and similar browsers it is under Menu → “Toolbox” or “More”. If it is not there, open this address in Chrome or Samsung Internet.',
      same: 'With a shortcut, your shifts are kept inside that browser. Always open it with the same browser and the same icon. A shortcut may still show the address bar and say “Not installed yet”. If the icon is on your Home Screen, you are done.',
      book: 'If it still won’t install, you can bookmark this address and use it that way.',
      chk_t: 'How to tell it is installed', chk_1: 'There is a 근무첵 icon on your Home Screen.', chk_2: 'Opened from that icon, there is no address bar at the top.', chk_3: 'Settings > Install on Home Screen says “Installed”.',
      toast_t: 'Installed', toast_d: 'From now on, open it with this icon.', toast_ios: 'If shifts you entered in Safari are missing, make a file in Safari with Settings > Backup and load it here.',
      fail_t: '근무첵 can’t open in this browser', fail_d: 'The browser is too old, or some features are turned off.',
      fail_ios: 'On iPhone, update in Settings > General > Software Update, then open it in Safari.', fail_and: 'Open this address in Chrome or Samsung Internet, or update your browser.',
      p_share: 'Share', p_a2hs: 'Add to Home Screen', p_add: 'Add', p_webapp: 'Open as Web App', p_copy: 'Copy', p_bm: 'Add Bookmark', p_install: 'Install app', p_other: 'Open in browser',
      p_desk: 'Add to home screen', p_perm: 'Home screen shortcuts', p_before: 'Not installed', p_after: 'Installed', p_addr: 'address bar', p_cur: 'Add page to', p_home: 'Home screen', p_newtab: 'New tab', p_allow: 'Allow'
    }
  };
  function lang() { var l = (D.documentElement.lang || N.language || 'ko').toLowerCase(); return l.indexOf('zh') === 0 ? 'zh' : l.indexOf('en') === 0 ? 'en' : 'ko'; }
  function t(k) { var L = T[lang()]; return (L && L[k]) || T.ko[k] || k; }

  /* ---------- 3. 그림 (직접 그린 단순한 그림, 글자는 언어에 맞춤) ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function R(x, y, w, h, r, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" class="' + c + '"/>'; }
  function X(x, y, s, c, a, z) { return '<text x="' + x + '" y="' + y + '" class="' + c + '" text-anchor="' + (a || 'start') + '" font-size="' + (z || 13) + '">' + esc(s) + '</text>'; }
  function C(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="' + c + '"/>'; }
  function Pth(d, c) { return '<path d="' + d + '" class="' + c + '"/>'; }
  function dots3(x, y, c) { return C(x - 6, y, 2, c) + C(x, y, 2, c) + C(x + 6, y, 2, c); }
  function vdots(x, y, c) { return C(x, y - 6, 2, c) + C(x, y, 2, c) + C(x, y + 6, 2, c); }
  function shareIco(x, y, c) { return Pth('M' + (x - 7) + ' ' + (y - 1) + 'v9h14v-9M' + x + ' ' + (y + 3) + 'v-13M' + (x - 4) + ' ' + (y - 6) + 'l4-4l4 4', c); }
  function plusBox(x, y, c) { return R(x - 7, y - 7, 14, 14, 3, c) + Pth('M' + (x - 4) + ' ' + y + 'h8M' + x + ' ' + (y - 4) + 'v8', c); }
  function tap(x, y) { return C(x, y, 17, 'ig-ring'); }
  function num(x, y, n) { return C(x, y, 10, 'ig-h') + X(x, y + 4.5, n, 'ig-th', 'middle', 13); }
  function svg(h, body, label) { return '<svg class="ig-pic" viewBox="0 0 240 ' + h + '" role="img" aria-label="' + esc(label) + '" focusable="false">' + R(1, 1, 238, h - 2, 14, 'ig-frame') + body + '</svg>'; }
  function appIco(x, y, s) { return '<image href="./icon-192.png" x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" clip-path="inset(0 round ' + Math.round(s * 0.22) + 'px)"/>'; }
  function row(y, label, hi, ico) { return R(14, y, 212, 30, 8, hi ? 'ig-h' : 'ig-f') + X(26, y + 20, label, hi ? 'ig-th' : 'ig-t', 'start', 13) + (ico ? ico(210, y + 15, hi ? 'ig-lh' : 'ig-l') : ''); }
  var PIC = {
    iosNew: function () { /* iOS 26: 주소 칸 옆 ··· → 공유 */
      return svg(150, row(14, t('p_share'), true, shareIco) + num(182, 29, '2') + row(50, t('p_bm'), false) +
        R(14, 104, 168, 32, 16, 'ig-f') + X(98, 125, 'shift…', 'ig-m', 'middle', 13) + C(206, 120, 16, 'ig-f') + dots3(206, 120, 'ig-dot') + tap(206, 120) + num(184, 100, '1'), t('i1_new'));
    },
    iosOld: function () { /* iOS 18 이하: 아래 가운데 공유 버튼 */
      return svg(110, R(14, 14, 212, 30, 15, 'ig-f') + X(120, 34, 'shift…', 'ig-m', 'middle', 13) +
        Pth('M34 80l-8 8l8 8M70 80l8 8l-8 8', 'ig-l') + shareIco(120, 90, 'ig-l') + tap(120, 87) + R(160, 78, 16, 18, 3, 'ig-l') + R(198, 78, 16, 18, 3, 'ig-l'), t('i1_old'));
    },
    iosSheet: function () { return svg(128, row(12, t('p_copy'), false) + row(48, t('p_bm'), false) + row(84, t('p_a2hs'), true, plusBox) + Pth('M226 60v-28M221 38l5-6l5 6', 'ig-l'), t('i2')); },
    iosAdd: function () {
      return svg(128, X(120, 28, t('p_a2hs'), 'ig-t', 'middle', 13) + R(176, 10, 52, 28, 14, 'ig-h') + X(202, 29, t('p_add'), 'ig-th', 'middle', 13) + tap(202, 24) +
        R(14, 48, 212, 34, 8, 'ig-f') + appIco(20, 53, 24) + X(54, 70, t('app'), 'ig-t', 'start', 13) +
        R(14, 88, 212, 30, 8, 'ig-f') + X(26, 108, t('p_webapp'), 'ig-t', 'start', 12) + R(188, 94, 32, 18, 9, 'ig-on') + C(211, 103, 7, 'ig-knob'), t('i3'));
    },
    home: function () {
      var b = '', i, x, y;
      for (i = 0; i < 8; i++) { x = 22 + (i % 4) * 52; y = 12 + Math.floor(i / 4) * 60; b += i === 5 ? appIco(x, y, 40) + C(x + 20, y + 20, 28, 'ig-ring') + X(x + 20, y + 64, t('app'), 'ig-t', 'middle', 12) : R(x, y, 40, 40, 10, 'ig-f'); }
      return svg(152, b, t('i4'));
    },
    andMenu: function () {
      return svg(150, R(14, 12, 176, 30, 15, 'ig-f') + X(102, 32, 'shift…', 'ig-m', 'middle', 13) + vdots(214, 27, 'ig-dot') + tap(214, 27) + num(192, 14, '1') +
        R(60, 50, 168, 90, 10, 'ig-menu') + X(74, 72, t('p_newtab'), 'ig-m', 'start', 13) + R(66, 82, 156, 26, 6, 'ig-h') + X(74, 100, t('p_a2hs'), 'ig-th', 'start', 13) + num(226, 82, '2') + X(74, 128, t('p_install'), 'ig-t', 'start', 13), t('g1'));
    },
    cnMenu: function () {
      return svg(118, R(14, 12, 176, 30, 15, 'ig-f') + X(102, 32, 'shift…', 'ig-m', 'middle', 13) + vdots(214, 27, 'ig-dot') + tap(214, 27) + num(192, 14, '1') +
        R(60, 50, 168, 58, 10, 'ig-menu') + X(74, 72, t('p_newtab'), 'ig-m', 'start', 13) + R(66, 78, 156, 26, 6, 'ig-h') + X(74, 96, t('p_desk'), 'ig-th', 'start', 13) + num(226, 78, '2'), t('h2'));
    },
    samsung: function () {
      return svg(150, R(44, 12, 152, 86, 10, 'ig-menu') + X(56, 34, t('p_cur'), 'ig-t', 'start', 13) + R(50, 46, 140, 26, 6, 'ig-h') + X(58, 64, t('p_home'), 'ig-th', 'start', 13) + num(196, 46, '2') +
        R(14, 108, 212, 32, 8, 'ig-f') + Pth('M196 118h16M196 124h16M196 130h16', 'ig-l') + tap(204, 124) + num(180, 106, '1'), t('g_sam'));
    },
    perm: function () { return svg(64, R(14, 14, 212, 36, 8, 'ig-f') + X(26, 37, t('p_perm'), 'ig-t', 'start', 13) + R(178, 22, 40, 20, 10, 'ig-on') + C(207, 32, 8, 'ig-knob') + C(198, 32, 24, 'ig-ring'), t('p_perm') + ' ' + t('p_allow')); },
    compare: function () {
      return svg(150, R(18, 14, 92, 108, 10, 'ig-f') + R(24, 20, 80, 16, 8, 'ig-abar') + X(64, 32, t('p_addr'), 'ig-th', 'middle', 9) + appIco(48, 56, 32) + X(64, 140, t('p_before'), 'ig-m', 'middle', 13) +
        R(130, 14, 92, 108, 10, 'ig-f') + appIco(160, 46, 32) + X(176, 140, t('p_after') + ' ✓', 'ig-ok', 'middle', 13) + R(129, 13, 94, 110, 11, 'ig-okline'), t('chk_2'));
    },
    inapp: function () {
      return svg(110, R(14, 12, 212, 30, 8, 'ig-f') + (ENV.inapp === 'wechat' ? dots3(206, 27, 'ig-dot') : vdots(210, 27, 'ig-dot')) + tap(208, 27) +
        R(60, 52, 168, 46, 10, 'ig-menu') + R(66, 60, 156, 28, 6, 'ig-h') + X(74, 79, t('p_other'), 'ig-th', 'start', 13), t('in_t'));
    }
  };

  /* ---------- 4. 화면 만들기 ---------- */
  function el(tag, cls, text) { var n = D.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; }
  function pic(name) { var d = el('div', 'ig-picwrap'); d.innerHTML = PIC[name](); return d; }
  function btn(label, cls, fn) { var b = el('button', 'btn ' + (cls || ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function step(n, text, picName) { var s = el('div', 'ig-step'); var h = el('div', 'ig-step-h'); h.appendChild(el('span', 'ig-n', String(n))); h.appendChild(el('p', 'ig-step-t', text)); s.appendChild(h); if (picName) s.appendChild(pic(picName)); return s; }
  function note(text, cls) { return el('p', 'ig-note ' + (cls || ''), text); }
  function shareUrl() { return BASE + '?install=1'; }
  function copyAddr(out) {
    var u = shareUrl();
    function ok() { out.textContent = t('copied'); out.hidden = false; }
    function fail() { out.textContent = t('copyfail') + ' ' + u; out.hidden = false; }
    function old() { try { var a = el('textarea'); a.value = u; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; D.body.appendChild(a); a.select(); a.setSelectionRange(0, u.length); var r = D.execCommand('copy'); D.body.removeChild(a); if (r) ok(); else fail(); } catch (e) { fail(); } }
    try { if (N.clipboard && N.clipboard.writeText) N.clipboard.writeText(u).then(ok, old); else old(); } catch (e) { old(); }
  }
  function outUrl(kind) {
    var u = shareUrl();
    if (kind === 'kakao') return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u);
    if (kind === 'line') return u + '&openExternalBrowser=1';
    if (kind === 'chrome') return 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;package=com.android.chrome;end';
    if (kind === 'samsung') return 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;package=com.sec.android.app.sbrowser;end';
    if (kind === 'ioschrome') return 'googlechromes://' + u.replace(/^https?:\/\//, '');
    if (ENV.os === 'ios') return 'x-safari-' + u;
    return 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end';
  }
  function goOut(kind, out) { try { W.location.href = outUrl(kind); } catch (e) {} W.setTimeout(function () { if (out) { out.textContent = t('open_fail'); out.hidden = false; } }, 1500); }
  function actions(list) { /* [[label, cls, fn], ...] + 결과 글 */
    var box = el('div', 'ig-actions'), out = el('p', 'ig-out'); out.hidden = true; out.setAttribute('role', 'status');
    list.forEach(function (a) { box.appendChild(btn(a[0], a[1], function () { a[2](out); })); });
    box.appendChild(out); return box;
  }

  function statusCard() {
    var c = el('div', 'ig-status'), k, d;
    if (!HTTP) { c.className += ' ig-st-no'; c.appendChild(el('p', 'ig-status-d', t('st_file'))); return c; }
    if (standalone()) { k = 'st_ok'; c.className += ' ig-st-ok'; }
    else if (installedHere) { k = 'st_has'; c.className += ' ig-st-has'; }
    else { k = 'st_no'; c.className += ' ig-st-no'; }
    c.setAttribute('data-ig-status', k.slice(3));
    c.appendChild(el('strong', 'ig-status-t', (k === 'st_ok' ? '✓ ' : '') + t(k)));
    d = el('p', 'ig-status-d', t(k + '_d')); c.appendChild(d);
    return c;
  }

  function defaultTab() {
    if (ENV.os === 'ios') return 'iphone';
    if (ENV.brand === 'xiaomi' || ENV.browser === 'mi') return 'xiaomi';
    if (ENV.brand === 'huawei' || ENV.browser === 'huawei') return 'huawei';
    if (ENV.browser === 'cn') return 'other';
    if (ENV.os === 'android') return 'galaxy';
    return 'iphone';
  }
  var curTab = null;

  function inappBlock() {
    var b = el('div', 'ig-inapp'), acts = [], k = ENV.inapp, and = ENV.os === 'android';
    b.appendChild(el('strong', 'ig-inapp-t', t('in_t')));
    b.appendChild(el('p', '', t(k === 'kakao' ? 'in_kakao' : k === 'wechat' ? 'in_wechat' : k === 'naver' ? 'in_naver' : 'in_other')));
    if (k !== 'wechat') {
      if (and) {
        /* 기본 브라우저가 네이버 앱 같은 것이면 "기본 브라우저로 열기"는 제자리로 돌아오므로 크롬을 콕 집어 연다 */
        acts.push([t('open_chrome'), 'primary', function (o) { goOut('chrome', o); }]);
        if (ENV.samsung) acts.push([t('open_samsung'), '', function (o) { goOut('samsung', o); }]);
        if (k === 'kakao' || k === 'line') acts.push([t('open_default'), '', function (o) { goOut(k, o); }]);
      } else {
        acts.push([t('open_safari'), 'primary', function (o) { goOut(k === 'kakao' ? 'kakao' : k === 'line' ? 'line' : 'out', o); }]);
        if (k !== 'kakao' && k !== 'line') acts.push([t('open_chrome'), '', function (o) { goOut('ioschrome', o); }]);
      }
    }
    acts.push([t('copy'), '', copyAddr]);
    b.appendChild(actions(acts));
    if (k !== 'wechat') b.appendChild(el('p', 'ig-small', t(and ? (k === 'naver' ? 'in_and_naver' : 'in_and_steps') : (k === 'naver' ? 'in_ios_naver' : 'in_ios_steps'))));
    if (k !== 'wechat') b.appendChild(el('p', 'ig-small', t(and ? 'in_and_paste' : 'in_ios_paste')));
    b.appendChild(pic('inapp'));
    return b;
  }

  function tabBody(tab) {
    var f = D.createDocumentFragment(), here = (tab === defaultTab());
    function add(n) { f.appendChild(n); }
    if (here && ENV.inapp) add(inappBlock());
    if (here && justInstalled) { var dn = el('div', 'ig-status ig-st-ok'); dn.appendChild(el('strong', 'ig-status-t', '✓ ' + t('done_t'))); dn.appendChild(el('p', 'ig-status-d', t('done_d'))); add(dn); }
    if (here && promptEvt && !ENV.inapp) { add(btn(t('now'), 'primary ig-now', function () { try { promptEvt.prompt(); } catch (e) {} promptEvt = null; })); add(note(t('now_d'))); }
    if (tab === 'iphone') {
      if (here && ENV.browser === 'chrome') add(note(t('i_chrome'), 'ig-lead'));
      if (here && ENV.ios26) add(step(1, t('i1_new'), 'iosNew'));
      else if (here && ENV.browser === 'safari') { add(step(1, t('i1_old'), 'iosOld')); }
      else { add(step(1, t('i1_old'), 'iosOld')); add(pic('iosNew')); }
      add(step(2, t('i2'), 'iosSheet')); add(step(3, t('i3'), 'iosAdd')); add(step(4, t('i4'), 'home'));
      add(note(t('i_data'), 'ig-warn'));
    } else if (tab === 'galaxy') {
      if (here && ENV.os === 'android' && !ENV.inapp && ENV.browser !== 'chrome' && ENV.browser !== 'samsung' && !promptEvt) { add(note(t('g_other'), 'ig-lead')); add(actions([[t('open_chrome'), 'primary', function (o) { goOut('chrome', o); }], [t('copy'), '', copyAddr]])); }
      add(step(1, t('g1'), 'andMenu')); add(step(2, t('g2'))); add(step(3, t('g3'), 'home'));
      add(note(t('g_sam'))); add(pic('samsung'));
    } else if (tab === 'xiaomi') {
      add(note(t('x_lead'), 'ig-lead'));
      if (here && ENV.os === 'android' && ENV.browser !== 'chrome') add(actions([[t('open_chrome'), 'primary', function (o) { goOut('chrome', o); }], [t('copy'), '', copyAddr]]));
      add(step(1, t('g1'), 'andMenu')); add(step(2, t('g2'))); add(step(3, t('g3'), 'home'));
      add(el('h3', 'ig-h3', t('perm_t'))); add(note(t('x_perm'))); add(pic('perm'));
      add(note(t('x_mi'))); add(note(t('same'), 'ig-warn'));
    } else if (tab === 'huawei') {
      add(note(t('h_lead'), 'ig-lead'));
      add(step(1, t('h1'), 'cnMenu')); add(step(2, t('h2'))); add(step(3, t('g3'), 'home'));
      add(el('h3', 'ig-h3', t('perm_t'))); add(note(t('h_perm'))); add(pic('perm'));
      add(note(t('h_next'))); add(note(t('h_chrome')));
      if (here && ENV.os === 'android' && ENV.browser !== 'chrome') add(actions([[t('open_chrome'), '', function (o) { goOut('chrome', o); }], [t('copy'), '', copyAddr]]));
      add(note(t('same'), 'ig-warn'));
    } else {
      add(note(t('o_lead'), 'ig-lead')); add(pic('cnMenu')); add(note(t('o_cn')));
      add(el('h3', 'ig-h3', t('perm_t'))); add(note(t('x_perm'))); add(pic('perm'));
      add(note(t('same'), 'ig-warn'));
    }
    return f;
  }

  function renderGuide(host) {
    host.textContent = '';
    host.className = 'ig-guide';
    host.setAttribute('lang', lang());
    host.appendChild(statusCard());
    if (!HTTP) return;
    if (standalone()) { host.appendChild(checkBlock()); return; }
    if (!curTab) curTab = defaultTab();
    host.appendChild(el('h2', 'ig-h2', t('pick')));
    var tabs = el('div', 'ig-tabs'); tabs.setAttribute('role', 'tablist');
    ['iphone', 'galaxy', 'xiaomi', 'huawei', 'other'].forEach(function (k) {
      var b = btn(t('tab_' + k), 'ig-tab', function () { curTab = k; refresh(); });
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === curTab ? 'true' : 'false'); b.setAttribute('data-ig-tab', k);
      tabs.appendChild(b);
    });
    host.appendChild(tabs);
    var body = el('div', 'ig-body'); body.setAttribute('data-ig-body', curTab); body.appendChild(tabBody(curTab)); host.appendChild(body);
    host.appendChild(checkBlock());
    host.appendChild(note(t('book')));
  }
  function checkBlock() {
    var b = el('div', 'ig-check'), ul = el('ol', 'ig-checklist');
    b.appendChild(el('h2', 'ig-h2', t('chk_t')));
    ['chk_1', 'chk_2', 'chk_3'].forEach(function (k) { ul.appendChild(el('li', '', t(k))); });
    b.appendChild(ul); b.appendChild(pic('compare')); return b;
  }

  function renderHint(host) {
    host.textContent = ''; host.className = 'ig-hint';
    if (!HTTP || standalone()) { host.hidden = true; return; }
    host.hidden = false;
    host.appendChild(el('p', 'ig-hint-t', t(installedHere ? 'st_has' : 'hint_t')));
    host.appendChild(btn(t('hint_b'), 'primary', openOverlay));
  }

  /* 전체 화면 안내 */
  var overlay = null, lastFocus = null;
  function openOverlay() {
    if (overlay) return;
    lastFocus = D.activeElement;
    overlay = el('div', 'ig-overlay'); overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', t('title'));
    var head = el('div', 'ig-ohead'); head.appendChild(el('h1', 'ig-otitle', t('title'))); head.appendChild(btn(t('close'), 'ig-close', closeOverlay));
    overlay.setAttribute('lang', lang());
    var main = el('div', 'ig-omain'); var g = el('div'); g.setAttribute('data-ig-overlay-guide', ''); main.appendChild(g);
    main.appendChild(btn(standalone() ? t('close') : t('later'), 'ig-later', closeOverlay));
    overlay.appendChild(head); overlay.appendChild(main); D.body.appendChild(overlay);
    D.documentElement.setAttribute('data-ig-open', '');
    renderGuide(g);
    try { head.querySelector('button').focus(); } catch (e) {}
  }
  function closeOverlay() { if (!overlay) return; D.body.removeChild(overlay); overlay = null; D.documentElement.removeAttribute('data-ig-open'); try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {} }
  D.addEventListener('keydown', function (ev) { if (overlay && (ev.key === 'Escape' || ev.key === 'Esc')) closeOverlay(); });

  /* 앱 안 브라우저(카카오톡 등)에서 맨 위에 보이는 띠 */
  var bar = null, barClosed = false;
  function renderBar() {
    if (!ENV.inapp || barClosed || !HTTP || !D.body) return;
    if (!bar) { bar = el('div', 'ig-bar'); bar.setAttribute('role', 'alert'); D.body.insertBefore(bar, D.body.firstChild); }
    bar.textContent = ''; bar.setAttribute('data-ig-inapp', ENV.inapp); bar.setAttribute('lang', lang());
    bar.appendChild(inappBlock());
    bar.appendChild(btn(t('close'), 'ig-barclose', function () { barClosed = true; D.body.removeChild(bar); bar = null; }));
  }

  /* 홈 화면 앱으로 처음 열렸을 때 한 번 보여 주는 “설치 완료” */
  function welcome() {
    if (!HTTP || !standalone() || ls('ig-welcomed') === '1' || !D.body) return;
    ls('ig-welcomed', '1'); ls('ig-installed', '1');
    var w = el('div', 'ig-toast'); w.setAttribute('role', 'status'); w.setAttribute('lang', lang());
    w.appendChild(el('strong', '', '✓ ' + t('toast_t'))); w.appendChild(el('p', '', t('toast_d')));
    if (ENV.os === 'ios') w.appendChild(el('p', 'ig-small', t('toast_ios')));
    w.appendChild(btn(t('close'), '', function () { if (w.parentNode) w.parentNode.removeChild(w); }));
    D.body.appendChild(w);
  }

  function fill(root) {
    var a, i;
    a = root.querySelectorAll('[data-install-guide]'); for (i = 0; i < a.length; i++) if (!a[i].firstChild) renderGuide(a[i]);
    a = root.querySelectorAll('[data-install-hint]'); for (i = 0; i < a.length; i++) if (!a[i].firstChild && !a[i].hidden) renderHint(a[i]);
  }
  function refresh() {
    var a, i;
    a = D.querySelectorAll('[data-install-guide],[data-ig-overlay-guide]'); for (i = 0; i < a.length; i++) renderGuide(a[i]);
    a = D.querySelectorAll('[data-install-hint]'); for (i = 0; i < a.length; i++) renderHint(a[i]);
    renderBar();
    if (overlay) {
      overlay.setAttribute('lang', lang()); overlay.setAttribute('aria-label', t('title'));
      a = overlay.querySelector('.ig-otitle'); if (a) a.textContent = t('title');
      a = overlay.querySelector('.ig-close'); if (a) a.textContent = t('close');
      a = overlay.querySelector('.ig-later'); if (a) a.textContent = standalone() ? t('close') : t('later');
    }
  }

  /* ---------- 5. 앱이 열리지 않을 때(흰 화면) ---------- */
  var bootErr = false;
  W.addEventListener('error', function (ev) { if (ev && ev.filename && /assets\/index-/.test(ev.filename)) bootErr = true; }, true);
  function watchdog() {
    var root = D.getElementById('root');
    if (!root || root.firstChild || D.querySelector('.ig-fail')) return;
    var f = el('div', 'ig-fail'); f.setAttribute('role', 'alert'); f.setAttribute('lang', lang());
    f.appendChild(el('h1', '', t('fail_t'))); f.appendChild(el('p', '', t('fail_d')));
    f.appendChild(el('p', '', t(ENV.os === 'ios' ? 'fail_ios' : 'fail_and')));
    var acts = [];
    if (ENV.os === 'android' && ENV.browser !== 'chrome') acts.push([t('open_chrome'), 'ig-fbtn', function (o) { goOut('chrome', o); }]);
    acts.push([t('copy'), 'ig-fbtn', copyAddr]);
    f.appendChild(actions(acts));
    f.appendChild(el('p', 'ig-addr', BASE));
    root.style.display = 'none';
    D.body.insertBefore(f, D.body.firstChild);
  }

  /* ---------- 6. 모양 ---------- */
  var CSS = '' +
    '.ig-guide,.ig-hint,.ig-bar,.ig-toast,.ig-overlay,.ig-fail{line-height:1.5}' +
    '.ig-status{border:2px solid var(--border,#6b7280);border-radius:.8rem;padding:.75rem .9rem;margin:.5rem 0 1rem;background:var(--surface,#f3f4f6)}' +
    '.ig-status-t{display:block;font-size:1.25rem}.ig-status-d{margin:.25rem 0 0}' +
    '.ig-st-ok{border-color:#1b6b2f;background:#e7f5ea;color:#0e3d1a}.ig-st-has{border-color:var(--primary,#0b4fb3)}' +
    '.ig-h2{font-size:1.25rem;margin:1.25rem 0 .5rem}.ig-h3{font-size:1.125rem;margin:1.25rem 0 .25rem}' +
    '.ig-tabs{display:flex;flex-wrap:wrap;margin:-.25rem}.ig-tabs .btn{flex:1 1 30%;margin:.25rem;min-height:3.25rem;padding:.4rem .5rem}' +
    '.ig-tab[aria-selected=true]{background:var(--primary,#0b4fb3);color:var(--on-primary,#fff);border-color:var(--primary,#0b4fb3)}' +
    '.ig-body{margin-top:.75rem}' +
    '.ig-step{margin:1rem 0}.ig-step-h{display:flex;align-items:flex-start}' +
    '.ig-n{flex:none;width:2.25rem;height:2.25rem;border-radius:50%;background:var(--primary,#0b4fb3);color:var(--on-primary,#fff);font-weight:800;font-size:1.25rem;display:flex;align-items:center;justify-content:center;margin-right:.6rem}' +
    '.ig-step-t{margin:.2rem 0 0;font-size:1.125rem;font-weight:700}' +
    '.ig-note{margin:.6rem 0}.ig-lead{font-weight:700;font-size:1.0625rem}.ig-small{font-size:.9375rem;margin:.5rem 0}' +
    '.ig-warn{border:2px solid var(--sun,#b00020);border-radius:.6rem;padding:.6rem .75rem;font-weight:700}' +
    '.ig-picwrap{margin:.5rem 0}.ig-pic{display:block;width:100%;max-width:26rem;height:auto;margin:0 auto}' +
    '.ig-pic text{font-family:inherit;font-weight:700}' +
    '.ig-frame{fill:var(--bg,#fff);stroke:var(--border,#6b7280);stroke-width:2}.ig-f{fill:var(--surface,#f3f4f6);stroke:var(--border,#6b7280);stroke-width:1}' +
    '.ig-menu{fill:var(--bg,#fff);stroke:var(--text,#111);stroke-width:1.5}.ig-h{fill:var(--primary,#0b4fb3)}.ig-abar{fill:var(--muted,#3f4650)}' +
    '.ig-t{fill:var(--text,#111)}.ig-m{fill:var(--muted,#3f4650)}.ig-th{fill:var(--on-primary,#fff)}.ig-ok{fill:#1b6b2f}' +
    '.ig-l{fill:none;stroke:var(--text,#111);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.ig-lh{fill:none;stroke:var(--on-primary,#fff);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.ig-dot{fill:var(--text,#111)}.ig-ring{fill:none;stroke:var(--sun,#b00020);stroke-width:3}.ig-on{fill:#1b6b2f}.ig-knob{fill:#fff}.ig-okline{fill:none;stroke:#1b6b2f;stroke-width:3}' +
    '.ig-actions{margin:.5rem 0}.ig-actions .btn{width:100%;margin-top:.5rem;min-height:3.25rem}.ig-out{margin:.5rem 0;font-weight:700;overflow-wrap:anywhere}' +
    '.ig-now{font-size:1.25rem!important;min-height:4rem!important}' +
    '.ig-checklist{padding-left:1.4rem;margin:.25rem 0 .5rem}.ig-checklist li{margin:.3rem 0}' +
    '.ig-hint{border:2px solid var(--primary,#0b4fb3);border-radius:.8rem;padding:.75rem .9rem;margin:.75rem 0 1rem}.ig-hint-t{margin:0 0 .25rem;font-weight:700}' +
    '.ig-inapp{border:2px solid var(--sun,#b00020);border-radius:.8rem;padding:.75rem .9rem;margin:.5rem 0 1rem;background:var(--bg,#fff);color:var(--text,#111)}.ig-inapp-t{display:block;font-size:1.25rem}.ig-inapp p{margin:.25rem 0}' +
    'div.ig-bar{background:var(--text,#111);padding:10px 12px;font-size:1.0625rem}div.ig-bar .ig-inapp{margin:0}div.ig-bar .ig-picwrap{display:none}div.ig-bar .ig-barclose{width:100%;margin-top:.5rem;min-height:3rem}' +
    '.ig-overlay{position:fixed;top:0;right:0;bottom:0;left:0;z-index:1000;background:var(--bg,#fff);color:var(--text,#111);overflow-y:auto;-webkit-overflow-scrolling:touch}' +
    '.ig-ohead{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;background:var(--bg,#fff);border-bottom:2px solid var(--border,#6b7280);padding:.5rem 16px;padding-top:calc(.5rem + env(safe-area-inset-top,0px))}' +
    '.ig-otitle{font-size:1.375rem;margin:0}.ig-close{flex:none;margin-left:.5rem}' +
    '.ig-omain{max-width:40rem;margin:0 auto;padding:.5rem 16px calc(2rem + env(safe-area-inset-bottom,0px))}.ig-later{width:100%;margin-top:1rem;min-height:3.25rem}' +
    'html[data-ig-open]{overflow:hidden}' +
    '.ig-toast{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:900;background:#e7f5ea;color:#0e3d1a;border:3px solid #1b6b2f;border-radius:1rem;padding:.9rem 1rem;box-shadow:0 6px 24px rgba(0,0,0,.25);max-width:38rem;margin:0 auto}' +
    '.ig-toast strong{font-size:1.375rem}.ig-toast p{margin:.25rem 0}.ig-toast .btn{width:100%;margin-top:.5rem;background:#fff;color:#111;border-color:#1b6b2f}' +
    '.ig-fail{padding:24px 18px;font:18px/1.6 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;color:#111;background:#fff;max-width:40rem;margin:0 auto}' +
    '.ig-fail h1{font-size:24px;margin:0 0 12px}.ig-fbtn{display:block;width:100%;min-height:56px;margin:10px 0;font:inherit;font-weight:700;border:2px solid #111;border-radius:12px;background:#fff;color:#111}.ig-addr{word-break:break-all;-webkit-user-select:all;user-select:all;border:1px dashed #666;padding:8px;border-radius:8px}';

  /* ---------- 7. 시작 ---------- */
  function start() {
    var st = el('style'); st.setAttribute('data-ig', ''); st.appendChild(D.createTextNode(CSS)); D.head.appendChild(st);
    var askOpen = /[?&]install=1(&|$)/.test(W.location.search);
    if (askOpen) { try { W.history.replaceState(W.history.state, '', W.location.pathname + W.location.search.replace(/([?&])install=1(&|$)/, function (m, a, b) { return b ? a : ''; }).replace(/[?&]$/, '') + W.location.hash); } catch (e) {} }
    fill(D); renderBar(); welcome();
    try {
      new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) { if (list[i].type === 'attributes') { if (list[i].target === D.documentElement) { refresh(); return; } } }
        fill(D);
      }).observe(D.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['lang'] });
    } catch (e) { W.setInterval(function () { fill(D); }, 1000); }
    try { var mq = W.matchMedia('(display-mode: standalone)'); var on = function () { refresh(); welcome(); }; if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on); } catch (e) {}
    if (askOpen && !standalone()) openOverlay();
  }
  W.__ig = 1;
  W.GeunmuInstall = { open: openOverlay, close: closeOverlay, detect: detect, env: ENV, refresh: refresh, outUrl: outUrl };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
  W.addEventListener('load', function () { W.setTimeout(watchdog, bootErr ? 800 : 4000); });
})();
