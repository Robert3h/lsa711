// 維修日誌「依主題看」＋清單／月曆（2026-12-07，Robert：「把維修與升級紀錄的篩選器，可以直接全局操控列表 view、年月曆 view」）
// 主題按鈕管兩種看法：清單只留那一類的卡（沒有卡的初衷整段收起來），月曆只算那一類（每月幾次、哪幾天有、最新是哪天）。
// 卡片和格子由 工具/logbook_page.py 產生；這裡只負責點選。月曆列出的卡片從清單複製，內容和清單一模一樣。
// 2026-12-08 加第三種看法「比例」（甜甜圈＋圖例）：點扇形或圖例＝選那個主題（再點一次回到全部），月曆的月份細條照主題上色。
// 網址：#calendar、#calendar-game、#list-game、#stats 會回到同一個畫面；點清單裡的 #mx-…、#read 這類錨點時，自動回到「全部＋清單」。
(function () {
  var box = document.querySelector('.lb-browse');
  if (!box) return;
  var pills = box.querySelectorAll('.arc-filter'), tabs = box.querySelectorAll('.arc-view button');
  var list = document.querySelector('.lb-listview'), cal = document.querySelector('.lb-cal'), st = document.querySelector('.lb-stats');
  var slices = st ? st.querySelectorAll('path[data-t]') : [], legend = st ? st.querySelectorAll('.lb-lg[data-t]') : [], tip = st && st.querySelector('.lb-tip');
  var sHead = st && st.querySelector('.lb-pick-h'), sOut = st && st.querySelector('.lb-stats-picked ul'), sHint = sHead && sHead.textContent;
  var items = list.querySelectorAll('.mx-list > li');
  var tiles = cal.querySelectorAll('.cal-mo[data-ym]'), months = cal.querySelectorAll('.cal-month');
  var days = cal.querySelectorAll('.cal-day.has'), head = cal.querySelector('.cal-pick-h'), out = cal.querySelector('.cal-picked ul');
  var topic = '', view = 'list', newest = '';
  var keys = [].map.call(pills, function (b) { return b.dataset.t; });
  var TOPICS = keys.filter(Boolean);

  function ok(li) { return !topic || li.dataset.t === topic; }
  function one(s) { return document.documentElement.lang === 'en' ? s.replace(/\b1 refits\b/, '1 refit') : s; }   // 英文頁（2026-12-29）：只有一次時不加 s

  function filterList() {
    list.querySelectorAll('.mx-list').forEach(function (ul) {
      var n = 0;
      ul.querySelectorAll(':scope > li').forEach(function (li) { li.hidden = !ok(li); if (!li.hidden) n++; });
      ul.closest('section').hidden = !n;
    });
  }

  // 照目前的主題重算月曆：月份格子的次數和細條、哪幾天可以點、最新那天
  function recount() {
    var perM = {}, perD = {}, perT = {}, top = 1;
    items.forEach(function (li) {
      if (!ok(li)) return;
      var d = li.dataset.date, ym = d.slice(0, 7), t = li.dataset.t;
      perM[ym] = (perM[ym] || 0) + 1; perD[d] = (perD[d] || 0) + 1;
      perT[ym] = perT[ym] || {}; perT[ym][t] = (perT[ym][t] || 0) + 1;
    });
    for (var k in perM) if (perM[k] > top) top = perM[k];
    tiles.forEach(function (t) {
      var n = perM[t.dataset.ym] || 0, p = t.dataset.ym.split('-');
      t.querySelector('.cal-n').textContent = n;
      var bar = t.querySelector('.cal-bar'), m = perT[t.dataset.ym] || {};
      bar.innerHTML = TOPICS.concat('care').filter(function (k) { return m[k]; }).map(function (k) {
        return '<i style="width:' + (m[k] / top * 100) + '%;--tc:var(--t-' + k + ')"></i>';
      }).join('');
      t.classList.toggle('zero', !n); t.disabled = !n;
      t.setAttribute('aria-label', one(p[0] + '-' + +p[1] + ': ' + n + ' refits'));
    });
    months.forEach(function (m) {
      var p = m.dataset.ym.split('-');
      m.querySelector('h3').textContent = one(p[0] + '-' + +p[1] + ' · ' + (perM[m.dataset.ym] || 0) + ' refits');
    });
    newest = '';
    days.forEach(function (b) {
      var n = perD[b.dataset.date] || 0, p = b.dataset.date.split('-');
      b.disabled = !n; b.classList.toggle('off', !n);
      b.setAttribute('aria-label', one(+p[1] + '/' + +p[2] + ': ' + n + ' refits'));
      if (n && b.dataset.date > newest) newest = b.dataset.date;
    });
  }
  function showMonth(ym) {
    tiles.forEach(function (t) { t.setAttribute('aria-pressed', String(t.dataset.ym === ym)); });
    months.forEach(function (m) { m.hidden = m.dataset.ym !== ym; });
  }
  function showDay(date) {
    days.forEach(function (b) { b.classList.toggle('sel', b.dataset.date === date); });
    out.innerHTML = '';
    if (!date) { head.textContent = ''; return; }
    var p = date.split('-'), n = 0;
    items.forEach(function (li) {
      if (li.dataset.date !== date || !ok(li)) return;
      var c = li.cloneNode(true);
      c.hidden = false;
      c.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });   // 同一頁不能有兩個一樣的 id
      out.appendChild(c); n++;
    });
    head.textContent = one(+p[1] + '/' + +p[2] + '' + (date === newest ? ' (latest)' : '') + ' · ' + n + ' refits');
  }
  function lastDayOf(ym) {
    var d = '';
    days.forEach(function (b) { if (!b.disabled && b.dataset.date.slice(0, 7) === ym && b.dataset.date > d) d = b.dataset.date; });
    return d;
  }
  // 最新那天閃三次藍圈（和傳訊月曆同一招，CSS 在 .cal-day.cal-new）
  function flash() {
    days.forEach(function (b) {
      b.classList.remove('cal-new');
      if (b.dataset.date !== newest) return;
      void b.offsetWidth; b.classList.add('cal-new');
    });
  }
  function startCal() { recount(); if (newest) { showMonth(newest.slice(0, 7)); showDay(newest); } else showDay(''); }

  function hash() {
    var h = (view === 'cal' ? 'calendar' : view === 'stats' ? 'stats' : topic ? 'list' : '') + (topic ? '-' + topic : '');
    history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
  }
  function setTopic(t, push) {
    topic = t;
    pills.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === t)); });
    legend.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === t)); });
    slices.forEach(function (s) { s.classList.toggle('dim', !!t && s.dataset.t !== t); });
    if (sOut) statsList();
    filterList(); startCal();
    if (view === 'cal') flash();
    if (push) hash();
  }
  function setView(v, push) {
    view = v;
    list.hidden = v !== 'list'; cal.hidden = v !== 'cal'; if (st) st.hidden = v !== 'stats';
    tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    if (v === 'cal') flash();
    if (push) hash();
  }

  pills.forEach(function (b) { b.addEventListener('click', function () { setTopic(b.dataset.t, true); }); });
  tabs.forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view, true); }); });
  tiles.forEach(function (t) {
    t.addEventListener('click', function () { showMonth(t.dataset.ym); showDay(lastDayOf(t.dataset.ym)); flash(); });
  });
  days.forEach(function (b) { b.addEventListener('click', function () { showDay(b.dataset.date); }); });
  // 比例畫面也列出卡片（2026-12-08 Robert：「圓餅圖似乎不會連動所有的卡片」）：選了主題就在圖下面列出那一類，新到舊；和月曆點日子列卡片同一招
  function statsList() {
    sOut.innerHTML = '';
    if (!topic) { sHead.textContent = sHint; return; }
    var picked = [].filter.call(items, function (li) { return li.dataset.t === topic; })
      .sort(function (a, b) { return a.dataset.date < b.dataset.date ? 1 : -1; });
    picked.forEach(function (li) {
      var c = li.cloneNode(true);
      c.hidden = false;
      c.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });
      sOut.appendChild(c);
    });
    var lg = st.querySelector('.lb-lg[data-t="' + topic + '"] .lb-lg-n');
    sHead.textContent = one((lg ? lg.textContent : '') + ' · ' + picked.length + ' refits (newest first)');
  }
  // 比例：點扇形或圖例選主題，再點一次回到全部；滑過扇形顯示名稱、次數、百分比
  function pick(t) { setTopic(topic === t ? '' : t, true); }
  legend.forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.t); }); });
  slices.forEach(function (s) {
    if (s.dataset.t !== 'care') s.addEventListener('click', function () { pick(s.dataset.t); });
    s.addEventListener('pointermove', function (e) {
      var r = st.getBoundingClientRect();
      tip.textContent = s.dataset.tip; tip.hidden = false;
      tip.style.left = (e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px';
    });
    s.addEventListener('pointerleave', function () { tip.hidden = true; });
  });

  // 從網址還原；錨點指到清單裡被藏起來的東西（例：首頁最新消息連到 #mx-1204-06）時，回到「全部＋清單」再讓瀏覽器跳過去
  function fromHash() {
    var h = decodeURIComponent(location.hash.slice(1)), m = /^(calendar|list|stats)(?:-(\w+))?$/.exec(h);
    if (m) {
      setTopic(keys.indexOf(m[2] || '') >= 0 ? (m[2] || '') : '', false);
      setView(m[1] === 'calendar' ? 'cal' : m[1] === 'stats' ? 'stats' : 'list', false);
      return;
    }
    var el = h && document.getElementById(h);
    if (el && list.contains(el) && (view !== 'list' || el.closest('[hidden]'))) {
      setTopic('', false); setView('list', false);
      el.scrollIntoView();
    }
  }
  box.hidden = false;
  setTopic('', false); setView('list', false);
  fromHash();
  addEventListener('hashchange', fromHash);
})();
