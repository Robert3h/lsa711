// 網站會記得讀者（2026-12-25）：讀完一篇，星海圖亮一顆、護照自動蓋章；下次回首頁，從上次停下的地方接著說。
// 只記「哪一天讀完哪幾篇」和「上次停在哪裡」，存在讀者自己的瀏覽器，不送出任何資料；星海圖上方可以一鍵清掉。
// 第一次來的人（沒有紀錄）照常閱讀；沒有 JS、無痕模式也一樣。航線、篇數、標題在 js/reading-data.js（建站時產生）。
(function () {
  var D = window.LSA_LOG;
  if (!D) return;
  var READ = 'lsa-read', LAST = 'lsa-last', SEEN = 'lsa-stamped';   // SEEN：護照上已經看過的章，新的才播蓋章動畫
  var TOTAL = D.total;
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function drop(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  function link(href, cls, text) { var a = el('a', cls, text); a.href = href; return a; }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  // 讀過的：{ 網址代號: 讀完那天 }
  function reads() {
    var r = load(READ, {});
    if (Array.isArray(r)) { var o = {}; r.forEach(function (s) { o[s] = today(); }); return o; }
    return r && typeof r === 'object' ? r : {};
  }
  function count() { return Math.min(TOTAL, Object.keys(reads()).length); }

  // 護照的章：入境（讀完第一篇）、宇琦對話（讀完任一集）、每條推薦航線飛完、全部點亮。日期＝達成的那天
  function stamps() {
    var r = reads(), all = Object.keys(r);
    function one(k, name, list) { var ds = list.filter(function (s) { return r[s]; }).map(function (s) { return r[s]; }).sort(); return { k: k, n: name, have: Math.min(1, ds.length), need: 1, d: ds[0] }; }
    function whole(k, name, list, need) { var ds = list.filter(function (s) { return r[s]; }).map(function (s) { return r[s]; }).sort(); return { k: k, n: name, have: Math.min(need, ds.length), need: need, d: ds[ds.length - 1] }; }
    return [one('entry', '入境', all), one('crew', '宇琦對話', D.eggs)]
      .concat(D.routes.map(function (x) { return whole(x.k, x.n, x.s, x.s.length); }), [whole('all', '星海全亮', all, TOTAL)])
      .map(function (s) { s.on = s.have >= s.need; return s; });
  }

  // ---------- 文章頁：讀到簽名檔才算讀完 ----------
  // 直接拉到底不算：要在這一頁待滿 20 秒（分頁在背景時不計時）
  var art = document.querySelector('.article'), sign = art && art.querySelector('.sign');
  var here = (location.pathname.match(/\/lsa\/([\w-]+)\/(?:index\.html)?$/) || [])[1];
  if (sign && here) {
    var secs = 0, h1 = art.querySelector('h1'), title = h1 ? h1.textContent.trim() : '';
    var top = function (e) { return e.getBoundingClientRect().top + window.scrollY; };
    var EYE = 0.3;                                             // 眼睛大約看在畫面上方三分之一
    var place = function () { return (window.scrollY + innerHeight * EYE - top(art)) / (top(sign) - top(art)); };
    // 子琦帶路：剛讀完時外框一明一暗（呼吸燈），點過或下次再來就安靜
    var lit = function (fresh, got) {
      if (art.querySelector('.lit')) return;
      var p = el('aside', 'lit' + (fresh ? ' is-new' : '')), img = el('img'), box = el('div', 'lit-in'), n = count();
      p.setAttribute('aria-label', '你的星海圖');
      img.src = '../../assets/lab/avatar-ginni.jpg'; img.width = img.height = 56; img.alt = '';
      box.appendChild(el('p', 'log', '座艙長 永瀨子琦'));
      var say = el('p', 'lit-say');
      say.appendChild(el('span', 'lit-star', '✦'));
      say.appendChild(document.createTextNode(fresh ? (n === 1 ? '你點亮了第一顆星。星海圖上有一顆，現在是你的，我帶你去看。' : n >= TOTAL ? '最後一顆也亮了。整張星海圖都是你的，我帶你去看。' : '又亮了一顆，這是你的第 ' + n + ' 顆星。來看它在哪裡。') : '這一篇你讀過了，它在星海圖上亮著。'));
      box.appendChild(say);
      var row = el('p', 'lit-go');
      row.appendChild(link('../archive/index.html#starmap', 'btn' + (fresh ? ' primary' : ''), '看我的星海圖 ' + n + '／' + TOTAL + ' →'));
      if (got && got.length) row.appendChild(link('../../about/index.html#stamps', 'btn', '護照多了「 ' + got.map(function (s) { return s.n; }).join('、') + ' 」章 →'));
      box.appendChild(row); p.appendChild(img); p.appendChild(box);
      p.addEventListener('click', function (e) { if (e.target.closest('a')) p.classList.remove('is-new'); });
      sign.parentNode.insertBefore(p, sign.nextSibling);
    };
    if (reads()[here]) lit(false);

    // 從首頁「接著讀」過來：回到上次停的地方。參數讀完就拿掉，分享出去的網址保持乾淨
    if (/[?&]resume=1/.test(location.search)) {
      var last = load(LAST, {}), touched = false;
      history.replaceState(null, '', location.pathname);
      if (last.s === here && last.p) {
        var back = function () { if (!touched) window.scrollTo({ top: top(art) + last.p * (top(sign) - top(art)) - innerHeight * EYE, behavior: 'instant' }); };
        ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach(function (n) { window.addEventListener(n, function () { touched = true; }, { once: true, passive: true }); });
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        back(); window.addEventListener('load', back);         // 字體、圖片載入後位置會差一點，再對一次
      }
    }
    setInterval(function () {
      if (document.hidden) return;
      secs++;
      var read = reads(), done = !!read[here];
      if (secs >= 20 && sign.getBoundingClientRect().top < innerHeight) {
        if (!done) {
          var had = stamps().filter(function (s) { return s.on; }).map(function (s) { return s.k; });
          read[here] = today(); if (!save(READ, read)) return;
          lit(true, stamps().filter(function (s) { return s.on && had.indexOf(s.k) < 0; }));
        }
        save(LAST, { s: here, t: title, done: 1 });
      } else if (!done && secs >= 8) {
        var p = place();
        if (p > 0.08 && p < 1) save(LAST, { s: here, t: title, p: Math.round(p * 1000) / 1000 });
      }
    }, 1000);
  }

  // ---------- 首頁：接著上次的地方說話 ----------
  var again = document.getElementById('again');
  if (again) {
    var greet = function () {
      var last = load(LAST, null), read = reads();
      document.documentElement.classList.toggle('is-again', !!last);
      again.hidden = !last;
      if (!last) return;
      var url = function (s) { return 'lsa/' + s + '/index.html'; }, map = 'lsa/archive/index.html#starmap';
      var say, go, n = count();
      if (!last.done) { say = '歡迎回來。〈' + last.t + '〉你讀到一半，我幫你夾了書籤。'; go = link(url(last.s) + '?resume=1', 'btn', '接著讀 →'); }
      else if (n && n >= TOTAL) { say = '歡迎回來。' + TOTAL + ' 顆星，你全部點亮了。這張星海圖，現在是你的。'; go = link(map, 'btn', '看你的星海圖 →'); }
      else {
        // 下一站：同一條推薦航線裡，上次那篇後面第一篇沒讀過的；這條飛完了就換下一條
        var from = D.routes.findIndex(function (r) { return r.s.indexOf(last.s) >= 0; }), next = null, i, r, list, k;
        for (i = 0; i < D.routes.length && !next; i++) {
          r = D.routes[(Math.max(from, 0) + i) % D.routes.length]; k = i || from < 0 ? 0 : r.s.indexOf(last.s) + 1;
          list = r.s.slice(k).concat(r.s.slice(0, k)).filter(function (s) { return !read[s]; });
          if (list.length) next = { s: list[0], same: !i && from >= 0 };
        }
        // 只說下一站，不重複上次那篇的標題：標題都很長，手機上會把下面的登機證擠出第一屏
        say = '歡迎回來。';
        if (next) { say += (next.same ? '上次那條航線，下一站是' : '下一站推薦你') + '〈' + D.t[next.s] + '〉。'; go = link(url(next.s), 'btn', '前往下一站 →'); }
        else { say += '推薦航線你都飛完了，剩下的星星，自己挑一顆吧。'; go = link(map, 'btn', '到星海圖挑一顆 →'); }
      }
      again.querySelector('.again-say').textContent = say;
      var row = again.querySelector('.again-go'); row.textContent = ''; row.appendChild(go);
      if (n && n < TOTAL && go.getAttribute('href') !== map) row.appendChild(link(map, 'again-map', '✦ 你的星海圖：' + n + '／' + TOTAL));
    };
    greet();
    window.addEventListener('pageshow', greet);                // 從文章按「上一頁」回來，瀏覽器可能直接拿舊畫面
  }

  // ---------- 星海圖：讀過的變成四芒星，其他退成暗星 ----------
  var map = document.querySelector('.sm-map'), mine = document.querySelector('.sm-mine');
  if (map && mine && window.STARS) {
    var stars = {}, undo = null, first = true, msg = mine.querySelector('.sm-mine-t'), btn = mine.querySelector('button'), NS = 'http://www.w3.org/2000/svg';
    map.querySelectorAll('.star.on').forEach(function (g) {
      var m = (STARS[g.dataset.code].h || '').match(/([\w-]+)\/index\.html/);
      if (m) stars[m[1]] = g;
    });
    var svg = function (tag, at) { var x = document.createElementNS(NS, tag); Object.keys(at).forEach(function (k) { x.setAttribute(k, at[k]); }); return x; };
    var shine = function (g) {
      var dot = g.querySelector('.dot'), r = +dot.getAttribute('r'), c = r > 10 ? 'c' : r > 7 ? 'b' : 'a';
      var out = svg('g', { 'class': 'glow', transform: 'translate(' + dot.getAttribute('cx') + ' ' + dot.getAttribute('cy') + ')' }), inn = svg('g', { 'class': 'glow-in' });
      inn.appendChild(svg('circle', { r: r * 1.6 + 30, fill: 'url(#sm-glow-' + c + ')' }));
      // 和網站 LOGO 同一個四芒星
      inn.appendChild(svg('path', { 'class': 'glow-star', d: 'M0-44C3-12 12-3 44 0 12 3 3 12 0 44-3 12-12 3-44 0-12-3-3-12 0-44z', transform: 'scale(' + (r * 0.028 + 0.42).toFixed(2) + ')' }));
      out.appendChild(inn); g.appendChild(out);
    };
    var paint = function () {
      var read = reads(), all = Object.keys(stars), n = 0, last = load(LAST, {});
      all.forEach(function (s) {
        var g = stars[s], on = !!read[s];
        if (on) n++;
        if (on && !g.classList.contains('lit-on')) {
          shine(g); g.classList.add('lit-on');
          if (!first) { g.classList.remove('ping'); void g.getBoundingClientRect(); g.classList.add('ping'); }   // 剛讀完回來：跳一下
        } else if (!on && g.classList.contains('lit-on')) { g.querySelector('.glow').remove(); g.classList.remove('lit-on', 'ping'); }
        g.classList.toggle('lit-last', on && !!last.done && last.s === s);
      });
      map.classList.toggle('has-read', n > 0);
      if (n) { undo = null; msg.textContent = n >= all.length ? '✦ ' + n + ' 顆星，你全部點亮了。' : '✦ 發亮的 ' + n + ' 顆是你讀過的，還有 ' + (all.length - n) + ' 顆等你點亮。'; btn.textContent = '清掉我的紀錄'; }
      mine.hidden = !n && !undo;
      var who = document.querySelector('.sm-card .sm-g');
      if (who && map.querySelector('.lit-last') && (first ? /^#starmap/.test(location.hash) || !map.closest('.sm-embed') : true)) who.textContent = '一明一暗的那顆，是你最近讀完的〈' + last.t + '〉。想去哪一站，點一顆星就好。';
      first = false;
    };
    btn.addEventListener('click', function () {
      if (undo) { save(READ, undo[0]); if (undo[1]) save(LAST, undo[1]); if (undo[2]) save(SEEN, undo[2]); undo = null; paint(); return; }
      undo = [reads(), load(LAST, null), load(SEEN, null)];
      drop(READ); drop(LAST); drop(SEEN);
      paint(); msg.textContent = '已經清掉，星海圖和護照回到第一次來的樣子。'; btn.textContent = '復原';
    });
    paint();
    // 星星在新分頁打開：讀完關掉回到這裡，那顆星當場亮起來
    window.addEventListener('storage', function (e) { if (e.key === READ || e.key === LAST) paint(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) paint(); });
  }

  // ---------- 護照「這一頁留給你」：翻到那一頁，新的章一枚一枚蓋下去 ----------
  var yours = document.querySelector('.pp-yours');
  if (yours) {
    var num = yours.querySelector('.ps-num'), hint = yours.querySelector('.ps-tip');
    var fill = function (press) {
      var seen = [].concat(load(SEEN, [])), list = stamps(), got = 0, wait = 0;
      list.forEach(function (s) {
        var a = yours.querySelector('[data-k="' + s.k + '"]');
        if (!a) return;
        var old = seen.indexOf(s.k) >= 0, show = s.on && (old || press);
        if (s.on) got++;
        a.classList.toggle('is-on', show);
        a.querySelector('.ps-d').textContent = show ? s.d : s.on ? '' : s.need > 1 ? s.have + '／' + s.need : a.dataset.how;
        a.setAttribute('aria-label', s.n + (s.on ? '：已蓋章，' + s.d : s.need > 1 ? '：讀了 ' + s.have + '／' + s.need + ' 篇' : '：' + a.dataset.how));
        if (show && !old) { a.style.animationDelay = (0.35 + wait++ * 0.45) + 's'; a.classList.add('ps-press'); seen.push(s.k); }
        else if (!show) a.classList.remove('ps-press');
      });
      num.textContent = got + '／' + list.length;
      hint.hidden = got > 0;
      if (press) save(SEEN, seen);
    };
    fill(false);
    // 護照裡的頁面會被 passport.js 重新排版，看得到一半以上才算翻到
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) fill(true); }); }, { threshold: 0.5 }).observe(yours);
    else fill(true);
    window.addEventListener('pageshow', function (e) { if (e.persisted) fill(true); });
  }
})();
