// 工作頁「快速認識我」：30 秒簡報／能力航線圖兩個分頁（2026-12-08，內容在 工具/site_value.py）
// 沒有 JS 時分頁按鈕藏著、兩段內容都攤開；有 JS 才收成分頁。網址 #capability 直接打開能力航線圖。
(function () {
  var box = document.querySelector('.vm');
  if (!box) return;
  var tabs = box.querySelectorAll('.arc-view button'), panels = box.querySelectorAll('[data-panel]');
  function show(v) {
    tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    panels.forEach(function (p) { p.hidden = p.dataset.panel !== v; });
  }
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      show(b.dataset.view);
      history.replaceState(null, '', location.pathname + location.search + (b.dataset.view === 'map' ? '#capability' : '#h-value'));
    });
  });
  box.querySelector('.arc-view').hidden = false;
  show(location.hash === '#capability' ? 'map' : 'pitch');
})();
