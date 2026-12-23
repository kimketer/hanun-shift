// 앱이 뜨기 전에 마지막 테마의 바탕색을 먼저 입혀 흰 화면이 번쩍이지 않게 한다(보안 정책상 index.html 안에 쓸 수 없어 파일로 둔다).
try {
  var t = JSON.parse(localStorage.getItem('hanun-theme'));
  var hex = /^#[0-9a-fA-F]{6}$/;
  if (t && hex.test(t.bg) && hex.test(t.text)) {
    var el = document.documentElement;
    el.style.setProperty('--bg', t.bg);
    el.style.setProperty('--text', t.text);
    el.style.colorScheme = t.dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').setAttribute('content', t.bg);
  }
} catch (e) {}
