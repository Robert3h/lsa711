// 全部傳訊：依艙房篩選（單選）。網址加 #A／#B／#C 可以直接打開某一類，方便在貼文裡分享。
// 沒有 JS 時全部顯示，內容不會不見。
// 2026-11-29 Robert：篩選不只給清單用，月曆、星海圖也吃同一組。選好的艙房寫在 <body data-room>，
// 星海圖靠 CSS 讓其他艙房的星星變淡；月曆聽 arc:room 事件重算每個月幾則（js/calendar.js）。
(function () {
  var buttons = document.querySelectorAll('.arc-filter');
  var items = document.querySelectorAll('.arc-item');
  var months = document.querySelectorAll('.arc-month');
  var status = document.querySelector('.arc-status');
  var NAMES = { all: 'All', A: 'LSA Life notes', B: 'LSA Five-layer newsletter', C: 'Ginni & Julian mini theatre' };
  var room = 'all';

  // 網址：看法＋艙房一起記。清單 #A；月曆 #calendar 或 #calendar-A；星海圖 #starmap 或 #starmap-A
  function arcHash() {
    var b = document.querySelector('.arc-view [aria-pressed="true"]'), v = b ? b.getAttribute('data-view') : 'list';
    var w = v === 'map' ? 'starmap' : v === 'cal' ? 'calendar' : '', r = room === 'all' ? '' : room;
    var h = w && r ? w + '-' + r : (w || r);
    try { history.replaceState(null, '', h ? '#' + h : location.pathname); } catch (e) {}
  }
  window.arcHash = arcHash;

  function apply(r) {
    if (!NAMES[r]) r = 'all';
    room = r;
    var shown = 0;
    items.forEach(function (li) {
      var ok = r === 'all' || li.getAttribute('data-room') === r;
      li.hidden = !ok;
      if (ok) shown++;
    });
    // 某個月份底下都被篩掉時，連月份標題一起藏起來
    months.forEach(function (m) { m.hidden = !m.querySelector('.arc-item:not([hidden])'); });
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-room') === r)); });
    if (status) status.textContent = 'Showing: ' + NAMES[r] + ', ' + shown + ' sent';
    document.body.setAttribute('data-room', r);
    try { document.dispatchEvent(new CustomEvent('arc:room', { detail: r })); } catch (e) {}
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { apply(b.getAttribute('data-room')); arcHash(); });
  });
  var h = decodeURIComponent((location.hash || '').slice(1));
  var m = h.match(/^(?:starmap|calendar)-([abc])$/i) || h.match(/^([abc])$/i);
  apply(m ? m[1].toUpperCase() : 'all');
})();
