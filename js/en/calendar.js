// 全部傳訊的「月曆」（2026-11-27，Robert 的點子）：點月份看那個月的日曆，點有圓點的日子列出那天的傳訊。
// 月曆的格子由 build_site.py（site_page_archive.py）產生；這裡只負責點選、列出、最新那天閃三次藍圈。
// 列出的傳訊直接從下面的清單複製，標題、連結、艙房標籤都和清單一模一樣，不另外記資料。
// 2026-11-29：上面的艙房篩選月曆也吃（js/archive.js 寫在 <body data-room>）。每個月幾則、哪幾天有、最新是哪天都照選到的艙房重算；
// 其他艙房的小圓點、細條由 CSS 藏起來。
(function () {
  var cal = document.querySelector('.arc-cal');
  if (!cal) return;
  var tiles = cal.querySelectorAll('.cal-mo[data-ym]');
  var months = cal.querySelectorAll('.cal-month');
  var head = cal.querySelector('.cal-pick-h'), out = cal.querySelector('.cal-picked ul');
  var items = document.querySelectorAll('.archive .arc-item');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var now = new Date(), today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  cal.querySelectorAll('.cal-day[data-date]').forEach(function (c) { if (c.dataset.date > today) c.classList.add('later'); });
  var has = cal.querySelectorAll('.cal-day.has');
  var newest = '';

  function room() { return document.body.getAttribute('data-room') || 'all'; }
  function ok(li) { var r = room(); return r === 'all' || li.getAttribute('data-room') === r; }
  function dateOf(li) { var d = li.querySelector('.log'); return d ? d.textContent : ''; }

  // 照目前的艙房重算：月份格子的則數、月份標題、哪幾天可以點、最新那天
  function recount() {
    var perM = {}, perD = {};
    items.forEach(function (li) {
      if (!ok(li)) return;
      var d = dateOf(li); if (!d) return;
      perM[d.slice(0, 7)] = (perM[d.slice(0, 7)] || 0) + 1; perD[d] = (perD[d] || 0) + 1;
    });
    tiles.forEach(function (t) {
      var n = perM[t.dataset.ym] || 0, p = t.dataset.ym.split('-');
      t.querySelector('.cal-n').textContent = n;
      t.classList.toggle('zero', !n); t.disabled = !n;
      t.setAttribute('aria-label', p[0] + '-' + +p[1] + ', ' + n + ' sent');
    });
    months.forEach(function (m) {
      var p = m.dataset.ym.split('-');
      m.querySelector('h3').textContent = p[0] + '-' + +p[1] + ' · ' + (perM[m.dataset.ym] || 0) + ' sent';
    });
    newest = '';
    has.forEach(function (b) {
      var n = perD[b.dataset.date] || 0, p = b.dataset.date.split('-');
      b.disabled = !n; b.classList.toggle('off', !n);
      b.setAttribute('aria-label', +p[1] + '/' + +p[2] + ', ' + n + ' sent');
      if (n && b.dataset.date > newest) newest = b.dataset.date;
    });
  }

  function showMonth(ym) {
    tiles.forEach(function (t) { t.setAttribute('aria-pressed', String(t.dataset.ym === ym)); });
    months.forEach(function (m) { m.hidden = m.dataset.ym !== ym; });
  }
  function showDay(date) {
    has.forEach(function (b) { b.classList.toggle('sel', b.dataset.date === date); });
    out.innerHTML = '';
    if (!date) { head.textContent = ''; return; }
    var p = date.split('-'), n = 0;
    items.forEach(function (li) {
      if (dateOf(li) !== date || !ok(li)) return;
      var c = li.cloneNode(true); c.hidden = false; out.appendChild(c); n++;
    });
    head.textContent = +p[1] + '/' + +p[2] + '' + (date === newest ? ' (latest)' : '') + ' · ' + n + ' sent';
  }
  function lastDayOf(ym) {
    var d = '';
    has.forEach(function (b) { if (!b.disabled && b.dataset.date.slice(0, 7) === ym && b.dataset.date > d) d = b.dataset.date; });
    return d;
  }
  // 點月份：打開那個月，順便列出那個月最後一個有傳訊的日子，右邊才不會空著
  tiles.forEach(function (t) {
    t.addEventListener('click', function () { showMonth(t.dataset.ym); showDay(lastDayOf(t.dataset.ym)); flash(); });
  });
  has.forEach(function (b) { b.addEventListener('click', function () { showDay(b.dataset.date); }); });

  // 最新那天閃三次藍圈（和星海圖同一個藍、同樣的節奏）。重新加 class 才會從頭播
  function flash() {
    has.forEach(function (b) {
      b.classList.remove('cal-new');
      if (b.dataset.date !== newest) return;
      void b.offsetWidth; b.classList.add('cal-new');
    });
  }
  function start() { recount(); if (newest) { showMonth(newest.slice(0, 7)); showDay(newest); } else showDay(''); }
  start();
  // 換艙房：重算，跳到那個艙房最新的那天；月曆正在畫面上就再閃一次
  document.addEventListener('arc:room', function () { start(); if (!cal.hidden) flash(); });
  // 等月曆真的出現在畫面上才閃：預設是清單，切到月曆時動畫才不會早就播完（和星海圖同一招）
  if ('IntersectionObserver' in window) {
    var seen = false;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !seen) flash(); seen = e.isIntersecting; });
    }).observe(cal);
  } else flash();
})();
