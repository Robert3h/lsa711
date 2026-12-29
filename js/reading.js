// 網站會記得讀者（2026-12-25）：讀完一篇，星海圖亮一顆、護照自動蓋章；下次回首頁，從上次停下的地方接著說。
// 只記「哪一天讀完哪幾篇」和「上次停在哪裡」，存在讀者自己的瀏覽器，不送出任何資料；星海圖上方可以一鍵清掉。
// 第一次來的人（沒有紀錄）照常閱讀；沒有 JS、無痕模式也一樣。航線、篇數、標題在 js/reading-data.js（建站時產生）。
(function () {
  var D = window.LSA_LOG;
  if (!D) return;
  var _ = window.LSA_SAY;                                      // 外語頁的字（js/site.js、js/lang-xx.js）；中文頁原樣顯示
  var READ = 'lsa-read', LAST = 'lsa-last', DONE = 'lsa-done', SEEN = 'lsa-stamped', TICKET = 'lsa-ticket', ENTRY = 'lsa-entry';   // SEEN：護照上已經蓋過的章；ENTRY：第一次打開護照的日期
  var TOTAL = D.total;
  var ROOT = (document.currentScript.getAttribute('src') || '').replace(/js\/reading\.js.*$/, '');      // 回到網站根目錄的路徑：英文首頁在 en/ 裡面，多一層（2026-12-29）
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
  // 全部讀完的那天 { d: 日期, seen: 結局看過了 }。記下來就不會變：之後 Robert 發了新文章，讀者的結局和章都還在
  function done() {
    var x = load(DONE, null), r;
    if (x && x.d) return x;
    if (count() < TOTAL) return null;
    r = reads(); x = { d: Object.keys(r).map(function (s) { return r[s]; }).sort().pop() }; save(DONE, x); return x;
  }

  // 護照的章：入境（一打開護照就有，2026-12-26 Robert：「只要進入護照頁，等於自動領取」；先讀文章的人，算讀完第一篇那天）、艙房（A、B 讀完 3 篇，C 宇琦對話任一集，D 創作實驗室飛完 38 光年，紀錄在 js/voyage.js）、每條推薦航線飛完、全部點亮。日期＝達成的那天
  function stamps() {
    var r = reads(), all = Object.keys(r), end = done(), had = [].concat(load(SEEN, [])), t = load(TICKET, null), flew = t && t.date ? 1 : 0, came = load(ENTRY, null);
    var roomB = D.b, roomA = all.filter(function (s) { return D.b.indexOf(s) < 0 && D.eggs.indexOf(s) < 0; });
    function one(k, name, list) { var ds = list.filter(function (s) { return r[s]; }).map(function (s) { return r[s]; }).sort(); return { k: k, n: name, have: Math.min(1, ds.length), need: 1, d: ds[0] }; }
    function whole(k, name, list, need) { var ds = list.filter(function (s) { return r[s]; }).map(function (s) { return r[s]; }).sort(); return { k: k, n: name, have: Math.min(need, ds.length), need: need, d: ds[Math.min(need, ds.length) - 1] }; }
    var entry = one('entry', _('入境'), all);
    if (typeof came === 'string') { entry.have = 1; if (!entry.d || came < entry.d) entry.d = came; }
    return [entry, whole('a', _('生活隨筆'), roomA, 3), whole('b', _('五層電子報'), roomB, 3), one('crew', _('宇琦對話'), D.eggs), { k: 'lab', n: _('創作實驗室'), have: flew, need: 1, d: flew ? t.first || t.date : '' }]
      .concat(D.routes.map(function (x) { return whole(x.k, _(x.n), x.s, x.s.length); }), [whole('all', _('星海全亮'), all, TOTAL)])
      .map(function (s) {
        s.on = s.have >= s.need || had.indexOf(s.k) >= 0;      // 蓋過的章不會收回（航線之後可能加新文章）
        if (s.k === 'all' && end) { s.on = true; s.d = end.d; }
        if (s.on && !s.d) s.d = '';                            // 航線之後加了文章，蓋過的章會算不出日期：留白，下載的圖才不會印出 undefined
        return s;
      });
  }

  // 給行李箱頁（js/suitcase.js）讀的，只能看不能改
  window.LSA_ME = function () { return { n: count(), total: TOTAL, stamps: stamps(), done: done() }; };

  // ---------- 文章頁：讀到簽名檔才算讀完 ----------
  // 直接拉到底不算：要在這一頁待滿 8 秒（分頁在背景時不計時）。2026-12-26 從 20 秒改短，而且一捲到簽名檔就馬上出現（Robert：子琦要等好幾秒才出來）
  var art = document.querySelector('.article'), sign = art && art.querySelector('.sign');
  // 有外語版的文章，讀哪一種語言都算讀過同一篇
  var here = (location.pathname.match(window.LSA_T ? /\/lsa\/([\w-]+)\/(?:en|ja|ko)\.html$/ : /\/lsa\/([\w-]+)\/(?:index\.html)?$/) || [])[1];
  if (sign && here) {
    var secs = 0, h1 = art.querySelector('h1'), title = h1 ? h1.textContent.trim() : '';
    var top = function (e) { return e.getBoundingClientRect().top + window.scrollY; };
    var EYE = 0.3;                                             // 眼睛大約看在畫面上方三分之一
    var place = function () { return (window.scrollY + innerHeight * EYE - top(art)) / (top(sign) - top(art)); };
    // 子琦帶路：剛讀完時外框一明一暗（呼吸燈），點過或下次再來就安靜
    var lit = function (fresh, got) {
      if (art.querySelector('.lit')) return;
      var p = el('aside', 'lit' + (fresh ? ' is-new' : '')), img = el('img'), box = el('div', 'lit-in'), n = count();
      p.setAttribute('aria-label', _('你的星海圖'));
      img.src = '../../assets/lab/avatar-ginni.jpg'; img.width = img.height = 56; img.alt = '';
      box.appendChild(el('p', 'log', _('座艙長 永瀨子琦')));
      var say = el('p', 'lit-say');
      say.appendChild(el('span', 'lit-star', '✦'));
      say.appendChild(document.createTextNode(fresh ? (n === 1 ? _('你點亮了第一顆星。星海圖上有一顆，現在是你的，我帶你去看。') : n >= TOTAL ? _('最後一顆也亮了。整張星海圖都是你的，我帶你去看。') : _('又亮了一顆，這是你的第 {n} 顆星。來看它在哪裡。', { n: n })) : _('這一篇你讀過了，它在星海圖上亮著。')));
      box.appendChild(say);
      var row = el('p', 'lit-go');
      row.appendChild(link(_('../archive/index.html') + '#starmap', 'btn' + (fresh ? ' primary' : ''), _('看我的星海圖 {n}／{all} →', { n: n, all: TOTAL })));
      if (got && got.length) row.appendChild(link('../../' + _('about/index.html') + '#stamps', 'btn', _('護照多了「 {k} 」章 →', { k: got.map(function (s) { return s.n; }).join(_('、')) })));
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
    var NEED = 8;
    // 可能同時開著好幾個分頁（星海圖點星星就是開新分頁）：這一頁有新的進度才寫紀錄，不然回到舊分頁會蓋掉別頁的書籤（2026-12-27 墨羽審查）
    var counted = !!reads()[here], told = false, at = -1, rest = null;       // told：這次來已經記過「讀完」；at：上次記書籤時的捲動位置；rest：紀錄在別頁被清掉時停在哪裡
    var check = function () {
      var read = reads(), done = !!read[here], y = window.scrollY, box;
      if (done && !counted) { counted = true; rest = null; lit(false); }        // 別頁按了復原，或在另一個分頁讀完同一篇
      if (!done && counted) {                                               // 紀錄在別頁清掉了：這一頁也回到還沒讀，要真的再讀一次才算
        box = art.querySelector('.lit'); if (box) box.remove();
        counted = told = false; secs = 0; at = rest = window.scrollY; return;
      }
      if (rest !== null) { if (Math.abs(y - rest) < 200) { secs = 0; return; } rest = null; }
      if (secs >= NEED && sign.getBoundingClientRect().top < innerHeight) {
        if (!done) {
          var had = stamps().filter(function (s) { return s.on; }).map(function (s) { return s.k; });
          read[here] = today(); if (!save(READ, read)) return;
          counted = true;
          lit(true, stamps().filter(function (s) { return s.on && had.indexOf(s.k) < 0; }));
        }
        if (!told) { told = true; save(LAST, { s: here, t: title, done: 1 }); }
      } else if (!done && secs >= NEED && Math.abs(y - at) > 4) {
        var p = place();
        at = y;
        if (p > 0.08 && p < 1) save(LAST, { s: here, t: title, p: Math.round(p * 1000) / 1000 });
      }
    };
    // offsetParent：內文還收著的文章，簽名檔是藏起來的，不計時也不能算讀完（2026-12-28）
    setInterval(function () { if (!document.hidden && sign.offsetParent !== null) { secs++; check(); } }, 1000);
    // 不等下一秒：簽名檔一進畫面就檢查
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) check(); }).observe(sign);
  }

  // ---------- 首頁：接著上次的地方說話 ----------
  var again = document.getElementById('again');
  if (again) {
    var greet = function () {
      var last = load(LAST, null), read = reads(), end = done();
      document.documentElement.classList.toggle('is-again', !!last);
      again.hidden = !last;
      if (!last) return;
      // 外語首頁連同一種語言的文章；還沒翻的（D.zh）連中文
      var url = function (s) { return ROOT + 'lsa/' + s + '/' + (window.LSA_T && D.zh.indexOf(s) < 0 ? document.documentElement.lang : 'index') + '.html'; }, map = ROOT + _('lsa/archive/index.html') + '#starmap';
      var say, go, n = count();
      if (!last.done) { say = _('歡迎回來。〈{t}〉你讀到一半，我幫你夾了書籤。', { t: _(last.t) }); go = link(url(last.s) + '?resume=1', 'btn', _('接著讀 →')); }
      else if (n && n >= TOTAL) { say = _('歡迎回來。{n} 顆星，你全部點亮了。這張星海圖，現在是你的。', { n: TOTAL }); go = link(map, 'btn', _('看你的星海圖 →')); }
      else if (end) { say = _('歡迎回來。你點亮整片星海之後，又有 {n} 顆新的星抵達。', { n: TOTAL - n }); go = link(map, 'btn', _('去看新的星 →')); }
      else {
        // 下一站：同一條推薦航線裡，上次那篇後面第一篇沒讀過的；這條飛完了就換下一條
        var from = D.routes.findIndex(function (r) { return r.s.indexOf(last.s) >= 0; }), next = null, i, r, list, k;
        for (i = 0; i < D.routes.length && !next; i++) {
          r = D.routes[(Math.max(from, 0) + i) % D.routes.length]; k = i || from < 0 ? 0 : r.s.indexOf(last.s) + 1;
          list = r.s.slice(k).concat(r.s.slice(0, k)).filter(function (s) { return !read[s]; });
          if (list.length) next = { s: list[0], same: !i && from >= 0 };
        }
        // 只說下一站，不重複上次那篇的標題：標題都很長，手機上會把下面的登機證擠出第一屏
        if (next) { say = next.same ? _('歡迎回來。上次那條航線，下一站是〈{t}〉。', { t: _(D.t[next.s]) }) : _('歡迎回來。下一站推薦你〈{t}〉。', { t: _(D.t[next.s]) }); go = link(url(next.s), 'btn', _('前往下一站 →')); }
        else { say = _('歡迎回來。推薦航線你都飛完了，剩下的星星，自己挑一顆吧。'); go = link(map, 'btn', _('到星海圖挑一顆 →')); }
      }
      again.querySelector('.again-say').textContent = say;
      var row = again.querySelector('.again-go'); row.textContent = ''; row.appendChild(go);
      if (n && n < TOTAL && go.getAttribute('href') !== map) row.appendChild(link(map, 'again-map', _('✦ 你的星海圖：{n}／{all}', { n: n, all: TOTAL })));
    };
    greet();
    window.addEventListener('pageshow', greet);                // 從文章按「上一頁」回來，瀏覽器可能直接拿舊畫面
  }

  // ---------- 星海圖：讀過的變成四芒星，其他退成暗星 ----------
  var map = document.querySelector('.sm-map'), mine = document.querySelector('.sm-mine');
  if (map && mine && window.STARS) {
    var stars = {}, undo = null, first = true, msg = mine.querySelector('.sm-mine-t'), btn = mine.querySelector('button'), fin = mine.querySelector('.sm-end'), keep = mine.querySelector('.sm-keep'), NS = 'http://www.w3.org/2000/svg';
    map.querySelectorAll('.star.on').forEach(function (g) {
      var m = (STARS[g.dataset.code].h || '').match(/([\w-]+)\/(?:index|en|ja|ko)\.html/);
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
      var end = done();
      fin.hidden = !end || !n; keep.hidden = !n; keep.textContent = end ? _('下載紀念版星海圖') : _('下載我的星海圖');
      if (n) { undo = null; msg.textContent = n >= all.length ? _('✦ {n} 顆星，你全部點亮了。', { n: n }) : end ? _('✦ 整片星海你在 {d} 點亮過，之後又來了 {n} 顆新的星。', { d: end.d, n: all.length - n }) : _('✦ 發亮的 {n} 顆是你讀過的，還有 {m} 顆等你點亮。', { n: n, m: all.length - n }); btn.textContent = _('清掉我的紀錄'); }
      mine.hidden = !n && !undo;
      var who = document.querySelector('.sm-card .sm-g');
      if (who && map.querySelector('.lit-last') && (first ? /^#starmap/.test(location.hash) || !map.closest('.sm-embed') : true)) who.textContent = _('一明一暗的那顆，是你最近讀完的〈{t}〉。想去哪一站，點一顆星就好。', { t: stars[last.s] ? STARS[stars[last.s].dataset.code].t : last.t });      // 標題用星海圖上的（各語言都有），讀的時候記下來的是中文
      first = false;
      ending();
    };
    // 結局（js/ending.js）：照讀者讀的順序飛一遍。第一次全亮、星海圖在畫面上時自動播一次，之後按按鈕再看
    var see = false;
    var spots = function (read, keys) {
      return keys.filter(function (s) { return stars[s]; }).map(function (s) {
        var g = stars[s], c = g.querySelector('.dot'), i = STARS[g.dataset.code];
        return { x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), r: i.r, t: i.t, h: i.h, d: read[s] };
      });
    };
    // 下載紀念圖（js/keepsake.js）：gold＝全部讀完那天，紀念版只畫到那天為止的星星，之後發的新文章不算進去
    var print = function (read, gold) {
      var on = Object.keys(read).filter(function (s) { return !gold || read[s] <= gold; });
      if (window.LSA_KEEP) LSA_KEEP.map({ stars: spots(read, on), dim: gold ? [] : spots(read, Object.keys(stars).filter(function (s) { return !read[s]; })), gals: GALS, total: TOTAL, gold: gold });
    };
    keep.addEventListener('click', function () { var end = done(); print(reads(), end && end.d); });
    var fly = function (read, date, then) {
      return !!window.LSA_END && LSA_END(spots(read, Object.keys(read)), GALS, date, then, function () { print(read, date); });
    };
    var ending = function (again) {
      var end = done();
      if (!end || !again && (end.seen || !see || document.hidden)) return;
      fly(reads(), end.d, function () { end.seen = 1; save(DONE, end); });
    };
    fin.addEventListener('click', function () { ending(true); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { see = es[es.length - 1].isIntersecting; if (see) setTimeout(ending, 900); }, { threshold: 0.15 }).observe(map);
    document.addEventListener('visibilitychange', function () { ending(); });
    // 預覽：網址加 ?ending=1，用假的紀錄（依發表順序、一天三篇）播一次，不寫入任何紀錄
    if (/[?&]ending=1/.test(location.search)) {
      var fake = {}, t0 = Date.now(), ks = Object.keys(stars).sort(function (a, b) { return STARS[stars[a].dataset.code].d < STARS[stars[b].dataset.code].d ? -1 : 1; });
      ks.forEach(function (s, i) { fake[s] = new Date(t0 - Math.floor((ks.length - 1 - i) / 3) * 864e5).toISOString().slice(0, 10); });
      fly(fake, today());
    }
    btn.addEventListener('click', function () {
      if (undo) { save(READ, undo[0]); if (undo[1]) save(LAST, undo[1]); if (undo[2]) save(SEEN, undo[2]); if (undo[3]) save(DONE, undo[3]); if (undo[4]) save(TICKET, undo[4]); if (undo[5]) save(ENTRY, undo[5]); undo = null; paint(); return; }
      var wipe = function () {
        undo = [reads(), load(LAST, null), load(SEEN, null), load(DONE, null), load(TICKET, null), load(ENTRY, null)];
        drop(READ); drop(LAST); drop(SEEN); drop(DONE); drop(TICKET); drop(ENTRY);
        paint(); msg.textContent = _('已經清掉，星海圖和護照回到第一次來的樣子。'); btn.textContent = _('復原'); btn.focus();
      };
      // 先由子琦再問一次（js/ask.js，2026-12-26 Robert：不可逆的動作要再確認）
      var on = stamps().filter(function (s) { return s.on; }).length, lost = [_('{n} 顆星', { n: Object.keys(reads()).length })];
      if (on) lost.push(_('{n} 枚章', { n: on })); if (load(TICKET, null)) lost.push(_('登機證'));
      LSA_ASK(btn, { say: _('真的要清掉嗎？星星會一顆一顆暗下來，護照上的章也會一起不見。離開這一頁之後，連我都救不回來喔。'), what: _('會清掉：{x}。', { x: lost.join(_('、')) }), keep: _('名字、照片和傳訊碎片會留著。'), yes: _('清掉，重新開始') }, wipe);
    });
    paint();
    // 星星在新分頁打開：讀完關掉回到這裡，那顆星當場亮起來
    window.addEventListener('storage', function (e) { if (e.key === READ || e.key === LAST) paint(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) paint(); });
  }

  // ---------- 護照「這一頁留給你」：翻到那一頁，新的章一枚一枚蓋下去 ----------
  var yours = document.querySelector('.pp-yours');
  if (yours) {
    var pass = yours.closest('.passport') || document;          // 小螢幕時 passport.js 會把這一頁拆成兩頁，所以從整本護照裡找
    var num = pass.querySelector('.ps-num'), hint = pass.querySelector('.ps-tip'), keep = pass.querySelector('.ps-keep');
    var print = function (list) {
      if (window.LSA_KEEP) LSA_KEEP.stamps(list.map(function (s) { s.svg = pass.querySelector('.ps[data-k="' + s.k + '"] svg').outerHTML; return s; }));
    };
    keep.addEventListener('click', function () { print(stamps()); });
    // 預覽紀念版：網址加 ?ending=1，用假的日期，不寫入任何紀錄
    var demo = /[?&]ending=1/.test(location.search), fresh = !demo && !stamps().some(function (s) { return s.on; });   // fresh：第一次來，子琦說原本那句（第一枚先幫你蓋好了）
    if (!demo && typeof load(ENTRY, null) !== 'string') save(ENTRY, today());
    if (demo) print(stamps().map(function (s) { s.on = true; s.d = today(); return s; }));
    // 每次進來都從第一枚開始依序再蓋一遍（2026-12-26 Robert：「重新進來也會依序蓋上，很有儀式感」）；翻到這一頁之前先留白，同一次來只蓋一遍
    var pressed = {}, open = [], grids = [].slice.call(pass.querySelectorAll('.ps-grid'));   // open：已經翻到的那幾段
    var fill = function () {
      var seen = [].concat(load(SEEN, [])), list = stamps(), got = 0, wait = 0;
      list.forEach(function (s) {
        var a = pass.querySelector('.ps[data-k="' + s.k + '"]');
        if (!a) return;
        var show = s.on && open.indexOf(a.closest('.ps-grid')) >= 0;
        if (s.on) got++;
        a.classList.toggle('is-on', show);
        a.querySelector('.ps-d').textContent = show ? s.d : s.on ? '' : s.need > 1 ? s.have + _('／') + s.need : a.dataset.how;
        a.setAttribute('aria-label', s.on ? s.d ? _('{k}：已蓋章，{d}', { k: s.n, d: s.d }) : _('{k}：已蓋章', { k: s.n }) : s.need > 1 ? _('{k}：讀了 {n}／{all} 篇', { k: s.n, n: s.have, all: s.need }) : _('{k}：{how}', { k: s.n, how: a.dataset.how }));
        if (show && !pressed[s.k]) { pressed[s.k] = 1; a.style.animationDelay = (0.35 + wait++ * 0.32).toFixed(2) + 's'; a.classList.add('ps-press'); if (seen.indexOf(s.k) < 0) seen.push(s.k); }
        else if (!show) a.classList.remove('ps-press');
      });
      num.textContent = got + _('／') + list.length; keep.hidden = !got;
      var hello = document.querySelector('.pp-wel-g');             // 開場：蓋過章的人，子琦說目前幾枚
      if (hello && got && !fresh) hello.textContent = got === list.length ? _('歡迎回來。{n}\u00a0枚章，你全部集滿了。蓋章頁可以下載紀念版，記得帶走。', { n: got }) : _('歡迎回來。這本護照上，已經有你的 {n}\u00a0枚章，還有 {m}\u00a0枚等你去蓋。', { n: got, m: list.length - got });
      hint.hidden = got > 1;
      if (open.length && !demo) save(SEEN, seen);
    };
    var lock = pass.querySelector('.ps-lock'), tell = pass.querySelector('.ps-say'), hush = 0;
    lock.addEventListener('click', function () { clearTimeout(hush); tell.hidden = !tell.hidden; if (!tell.hidden) hush = setTimeout(function () { tell.hidden = true; }, 7000); });
    // 蓋完就拿掉動畫：轉螢幕時護照會重新分頁，不拿掉的話全部會再播一次
    pass.addEventListener('animationend', function (e) { if (e.animationName === 'pp-stamp' && e.target.classList.contains('ps-press')) e.target.classList.remove('ps-press'); });
    fill();
    // 護照裡的頁面會被 passport.js 重新排版，看得到三成以上才算翻到（手機橫拿時最多只露出一半）
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && open.indexOf(e.target) < 0) open.push(e.target); }); fill(); }, { threshold: 0.3 });
      grids.forEach(function (x) { io.observe(x); });
    } else { open = grids; fill(); }
    window.addEventListener('pageshow', function (e) { if (e.persisted) { var was = open; pressed = {}; open = []; fill(); open = was; fill(); } });
  }
})();
