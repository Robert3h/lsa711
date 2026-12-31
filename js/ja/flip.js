// 翻頁書（2026-12-25 Robert：「所有 4:5 或 16:9 可以翻頁的頁面，都做成像電子書翻頁的效果」，引擎取自他的 market_weather）。
// 用在兩個地方：文章和維修日誌裡的 .slides.is-book，以及設定集相簿（gallery.js 呼叫 window.flipOpen）。
// 直的圖卡：電腦攤開兩頁、手機一次一頁；橫的投影片：一次一頁。
// 翻法：按左右兩邊、用手拖著翻、方向鍵、← →、目錄選單；最後一頁再按就回封面。
// 沒有 JS 時，頁面上是原本可以左右滑的一排圖，內容一樣看得到。
(function () {
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;
  var W = EN ? { prev: 'Previous page', next: 'Next page', first: 'Back to the cover', full: '⛶ Full screen', exit: '✕ Exit', close: '✕ Close', jump: 'Go to page', to: 'Go to: ', site: 'Open this page on the site (new tab)', book: ', flip book. Use the left and right arrow keys.' }
             : { prev: '前のページ', next: '次のページ', first: '最初のページに戻る', full: '⛶ 全画面', exit: '✕ 終了', close: '✕ 閉じる', jump: 'どのページへ移動するか', to: 'ページを開く：', site: 'サイトのこのページを開く（新しいタブ）', book: '、ページをめくれる本。左右の矢印キーでめくれます' };
  var CALM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  // 手機橫拿全螢幕：按鈕在左右兩側（style.css 同一個條件），投影片可以用滿整個高度
  var SIDE = window.matchMedia ? window.matchMedia('(orientation: landscape) and (max-height: 500px)') : { matches: false };
  var peeked = false;
  // 書裡可以點的地方（手冊）寫的是網站路徑，從這支程式自己的網址推回網站根目錄
  // 日文、韓文用的是翻譯過的那一份，放在 js/ja/、js/ko/，比 js/ 多一層：從網址裡的 js/ 往前切，不數有幾層（2026-12-31：少退一層，書裡的按鈕都變成 404）
  var ROOT = document.currentScript ? document.currentScript.src.replace(/js\/(?:[a-z]{2}\/)?flip\.js.*$/, '') : '/';

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  // 按鈕的圖示和字分開放：兩側地方窄，只露出圖示，字留給報讀軟體
  function face2(b, s) { var i = s.indexOf(' '); b.innerHTML = s.slice(0, i) + '<span class="fs-t">' + s.slice(i) + '</span>'; }

  // box：.slides 外框；items：[{src, alt}]；a：寬÷高；o：{jump: 每頁短名, hot: 書裡可以點的地方, pop: 從相簿打開的浮層, close: 關閉時做的事}
  function book(box, items, a, o) {
    var N = items.length, wide = a >= 1.15;
    var stage = el('div', 'fb-stage', '<div class="fb-book"><div class="fb-pg fb-l"><img alt=""><i></i></div><div class="fb-pg fb-r"><img alt=""><i></i></div>' +
      '<div class="fb-leaf" aria-hidden="true" hidden><div class="fb-face fb-f"><img alt=""><i></i></div><div class="fb-face fb-b"><img alt=""><i></i></div></div></div>');
    stage.tabIndex = 0; stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', (box.getAttribute('aria-label') || '') + W.book);
    var bar = box.querySelector('.slides-bar');
    box.insertBefore(stage, bar);
    var q = function (s) { return stage.querySelector(s); };
    var bk = q('.fb-book'), L = q('.fb-l'), R = q('.fb-r'), leaf = q('.fb-leaf'), F = q('.fb-f'), B = q('.fb-b');
    var prev = bar.querySelector('[data-dir="-1"]'), next = bar.querySelector('[data-dir="1"]'), count = bar.querySelector('.slides-count');

    // c＝翻過了幾張紙。攤開兩頁：左邊是第 2c 頁、右邊是第 2c+1 頁；一次一頁：就是第 c+1 頁（c 從 0 算）
    var live = !('IntersectionObserver' in window), seen = live || !!o.pop, two = false, c = 0, busy = false, turn = null, peek = 0;
    function last() { return two ? Math.floor(N / 2) : N - 1; }
    function left(k) { return two ? 2 * k - 1 : -1; }
    function right(k) { return two ? 2 * k : k; }
    function pageOf(k) { return Math.min(N - 1, two ? Math.max(0, 2 * k - 1) : k); }
    function at(p) { return two ? Math.ceil(p / 2) : p; }
    function shift(k) { return two ? (k === 0 ? -25 : right(k) >= N ? 25 : 0) : 0; }   // 只有封面或封底時，把那一頁放到正中間

    function put(face, i, speak) {
      var im = face.querySelector('img'), p = items[i];
      if (!p) { if (face.classList.contains('fb-pg')) face.hidden = true; im.removeAttribute('src'); im.alt = ''; return; }
      face.hidden = false;
      if (live && im.getAttribute('src') !== p.src) im.src = p.src;
      im.alt = speak ? p.alt : '';
      if (o.hot) spots(face, speak ? i : -1);
    }
    // 手冊裡可以點的地方（目錄的照片、橘色按鈕）：{"頁碼": [[左, 上, 寬, 高（%）, 頁碼或網站路徑]]}，疊在圖上面；翻頁中先拿掉
    function spots(face, i) {
      if (face._at === i) return;
      face._at = i;
      face.querySelectorAll('.fb-hot').forEach(function (x) { x.remove(); });
      (o.hot[i + 1] || []).forEach(function (s) {
        var inside = typeof s[4] === 'number', e = el(inside ? 'button' : 'a', 'fb-hot');
        if (inside) { e.type = 'button'; e.dataset.p = s[4] - 1; e.setAttribute('aria-label', W.to + (o.jump ? o.jump[s[4] - 1] : s[4])); }
        else { e.href = /^https?:/.test(s[4]) ? s[4] : ROOT + s[4]; e.target = '_blank'; e.rel = 'noopener'; e.draggable = false; e.setAttribute('aria-label', W.site); }
        e.style.cssText = 'left:' + s[0] + '%;top:' + s[1] + '%;width:' + s[2] + '%;height:' + s[3] + '%';
        face.appendChild(e);
      });
    }
    function warm(i) { if (items[i] && !items[i].pre) { items[i].pre = new Image(); items[i].pre.src = items[i].src; } }
    // 先載好前後幾頁，翻的時候才不會空白。還在封面、書也還沒進到畫面時不載（2026-12-25）：很多讀者只看文章、不翻圖卡
    function ahead() {
      if (!live || (c === 0 && !seen)) return;
      for (var k = c - 1; k <= (c ? c + 2 : 1); k++) { warm(left(k)); warm(right(k)); }
    }
    function render() {
      put(L, left(c), true); put(R, right(c), true);
      leaf.hidden = true; stage.style.setProperty('--sh', 0);
      bk.style.transform = 'translateX(' + shift(c) + '%)';
      bk.classList.toggle('has-more', c < last()); bk.classList.toggle('has-prev', two && c > 0);
      var shown = [left(c), right(c)].filter(function (i) { return i >= 0 && i < N; }).map(function (i) { return i + 1; });
      var txt = shown.join('–') + ' / ' + N;
      if (count.textContent !== txt) count.textContent = txt;
      prev.disabled = c === 0;
      // 最後一頁的 → 變成「回第一頁」（Robert 2026-11-09）；第一頁的 ← 停用，導讀有開頭有結尾
      var end = c === last();
      next.textContent = end ? '↺' : '→'; next.setAttribute('aria-label', end ? W.first : W.next); next.title = end ? W.first : '';
      if (sel) sel.value = pageOf(c);
      ahead();
    }

    // ---- 翻的動作 ----
    function begin(to) {
      live = true;
      var dir = to > c ? 1 : -1, lo = dir > 0 ? c : to, hi = dir > 0 ? to : c;
      turn = { to: to, dir: dir, t: 0 };
      put(L, left(lo)); put(R, right(hi)); put(F, right(lo)); put(B, two ? left(hi) : -1);
      leaf.hidden = false; angle(0);
    }
    function angle(t) {      // t：0 還沒翻、1 翻完。攤開兩頁轉 180 度；一次一頁轉到側面就看不見了
      turn.t = t;
      var k = turn.dir > 0 ? t : 1 - t;
      leaf.style.transform = 'rotateY(' + (-k * (two ? 180 : 92)) + 'deg)';
      stage.style.setProperty('--sh', (two ? Math.sin(Math.PI * k) * 0.5 : k * 0.5).toFixed(3));
    }
    function tween(from, to, ms, done) {
      var t0 = performance.now(), my = turn;
      requestAnimationFrame(function step(now) {
        if (turn !== my) return;                          // 中途被讀者的操作取代
        var x = Math.min(1, Math.max(0, (now - t0) / ms)), e = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
        angle(from + (to - from) * e);
        if (x < 1) requestAnimationFrame(step); else done();
      });
    }
    function settle(end) {   // 從現在的角度翻到底（1）或放回去（0）
      busy = true;
      if (end) bk.style.transform = 'translateX(' + shift(turn.to) + '%)';
      var done = function () {
        if (end) c = turn.to; turn = null; busy = false; render();
        if (end && o.jump) try { localStorage.setItem('lsa-manual', '1'); } catch (e) {}   // 翻過手冊（有目錄選單的書）：行李箱多一張貼紙（js/suitcase.js）
      };
      if (CALM.matches) { done(); return; }
      tween(turn.t, end, Math.max(140, (two ? 760 : 480) * Math.abs(end - turn.t)), done);
    }
    function calmDown() { if (peek) { clearTimeout(peek); peek = 0; if (turn && !busy) { turn = null; render(); } } }
    function headH() {
      var h = 0;
      document.querySelectorAll('.site-header, .toc-bar').forEach(function (x) { var p = getComputedStyle(x).position; if (p === 'sticky' || p === 'fixed') h = Math.max(h, x.getBoundingClientRect().bottom); });
      return Math.max(0, h);
    }
    function align() {       // 書沒有整本在畫面裡時，翻頁順手捲到頁首下面，讀者不用自己對位置
      if (isFull()) return;
      var top = headH(), b = stage.getBoundingClientRect(), end = bar.getBoundingClientRect().bottom;
      if ((b.top < top - 1 || end > innerHeight) && end - b.top <= innerHeight - top) window.scrollBy({ top: b.top - top - 8, behavior: CALM.matches ? 'auto' : 'smooth' });
    }
    function go(to) {
      calmDown();
      to = Math.max(0, Math.min(last(), to));
      if (busy || turn || to === c) return;
      align(); begin(to); settle(1);
    }
    function fwd() { go(c === last() ? 0 : c + 1); }
    function back() { go(c - 1); }

    // ---- 大小：寬和高都塞得下。電腦上比文章的文字欄寬，投影片的字才讀得清楚 ----
    function fit() {
      if (!box.clientWidth) return;                       // 藏起來的那一組（16:9／4:5 二選一、收起來的投影片區）
      if (busy || turn) { calmDown(); if (busy || turn) { again = true; return; } }
      var full = isFull(), vw = document.documentElement.clientWidth, p = pageOf(c), w = box.clientWidth;
      stage.style.width = stage.style.marginLeft = '';
      if (!full && vw >= 900) {
        var want = Math.min(wide ? 960 : 1040, vw - 64);
        if (want > w) { stage.style.width = want + 'px'; stage.style.marginLeft = ((vw - want) / 2 - box.getBoundingClientRect().left) + 'px'; w = want; }
      }
      var side = full && SIDE.matches, room = full ? stage.clientHeight - (side ? 0 : 16) : innerHeight - 110 - 60 - 40;
      var was = two; two = !wide && w >= 720;
      if (side) w = stage.clientWidth;                    // 扣掉左右兩欄按鈕
      var one = two ? w / 2 : w, h = Math.min(one / a, Math.max(full ? 160 : 380, room));
      if (!full && !two) h = Math.min(h, wide ? h : 600);   // 直的一次一頁時，維持原本手機大小
      bk.style.width = Math.floor(h * a) * (two ? 2 : 1) + 'px'; bk.style.height = Math.floor(h * a) / a + 'px';
      box.classList.toggle('fb-one', !two);
      if (was !== two) c = at(p);
      render();
    }
    var again = false;

    // ---- 目錄選單（手冊才有）----
    var sel = null;
    if (o.jump) {
      sel = el('select', 'fb-jump'); sel.setAttribute('aria-label', W.jump);
      o.jump.forEach(function (t, i) { sel.appendChild(new Option((i + 1) + '　' + t, i)); });
      bar.insertBefore(sel, next.nextSibling);
      sel.addEventListener('change', function () { go(at(+sel.value)); });
    }
    prev.addEventListener('click', back); next.addEventListener('click', fwd);

    // ---- 拖著翻：紙跟著手指走；放開時超過一點點就翻過去，不然放回來。兩指放大看的時候不翻 ----
    var d = null, dragged = false;
    function zoomed() { return window.visualViewport && window.visualViewport.scale > 1.05; }
    if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { stage.style.touchAction = zoomed() ? 'auto' : ''; });
    stage.addEventListener('pointerdown', function (e) {
      dragged = false; calmDown();
      d = e.button || !e.isPrimary || busy || turn || zoomed() ? null : { x: e.clientX, y: e.clientY, id: e.pointerId, time: e.timeStamp };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x;
      if (!turn) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
        var to = c + (dx < 0 ? 1 : -1); dragged = true;
        if (to < 0 || to > last()) { d = null; return; }
        begin(to); try { stage.setPointerCapture(d.id); } catch (x) {}
      }
      angle(Math.max(0, Math.min(1, -dx * turn.dir / (bk.clientWidth * (two ? 0.8 : 0.9)))));
    });
    function drop(e) {
      if (!d || e.pointerId !== d.id) return;
      var s = d; d = null;
      if (turn && !busy) settle(e.type === 'pointerup' && (turn.t > 0.25 || (turn.t > 0.06 && e.timeStamp - s.time < 260)) ? 1 : 0);
    }
    stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
    stage.addEventListener('click', function (e) {
      var spot = e.target.closest('.fb-hot');
      if (dragged) { dragged = false; e.preventDefault(); return; }
      if (spot) {
        if (!spot.dataset.p) { away = true; return; }     // 網站連結：讓瀏覽器自己開新分頁
        var p = +spot.dataset.p, k = at(p);
        if (k !== c) { go(k); stage.focus({ preventScroll: true }); return; }
        var pg = right(c) === p ? R : L;                  // 那一頁已經攤在眼前：亮一下，讀者才知道有按到
        pg.classList.remove('fb-ping'); void pg.offsetWidth; pg.classList.add('fb-ping');
        return;
      }
      if (zoomed()) return;
      var b = stage.getBoundingClientRect();
      if ((e.clientX - b.left) / b.width < (two ? 0.5 : 0.3) && c > 0) back(); else fwd();
    });
    box.addEventListener('keydown', function (e) {
      if (e.target === sel) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(c + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
      if (e.key === 'Escape' && isFull()) { if (o.pop) o.close(); else setFull(false); }
    });

    // ---- 全螢幕：先用 CSS 鋪滿（iPhone 的 Safari 只能這樣），支援的瀏覽器再真的全螢幕 ----
    function isFull() { return box.classList.contains('is-full'); }
    var full = el('button', 'slides-full'); full.type = 'button';
    function real() { return document.fullscreenElement === box; }
    function phone() { return Math.min(screen.width, screen.height) < 600; }
    // 手機從相簿打開橫的書（2026-12-25 Robert：「網站導覽 16:9 全螢幕不會自動轉向」）：浮層看起來滿版，其實還沒進真的全螢幕，
    // 手機就不准網頁轉方向。所以一打開就直接進全螢幕、轉橫；按關閉或手機的返回鍵，一次就回到原本的頁面。不支援的瀏覽器（iPhone）照舊
    var auto = o.pop && wide && phone() && document.fullscreenEnabled && box.requestFullscreen, away = false;
    function label() {
      face2(full, (o.pop ? real() : isFull()) ? (o.pop ? W.exit : W.close) : W.full);
      full.style.display = auto && real() ? 'none' : '';  // 這時旁邊的「關閉」會做同一件事，不放兩顆
    }
    var place = null;
    function setFull(on) {
      if (on && window.holdPlace) place = window.holdPlace(box);
      box.classList.toggle('is-full', on); document.documentElement.classList.toggle('slides-lock', on); label();
      if (on && box.requestFullscreen && !document.fullscreenElement) box.requestFullscreen().catch(function () {});
      else if (!on && real()) document.exitFullscreen().catch(function () {});
      fit(); if (on) stage.focus({ preventScroll: true }); else if (place) { place(); place = null; }
    }
    full.addEventListener('click', function () {
      if (!o.pop) { setFull(!isFull()); return; }
      if (real()) document.exitFullscreen().catch(function () {}); else box.requestFullscreen().catch(function () {});
    });
    if (!o.pop || (document.fullscreenEnabled && box.requestFullscreen)) bar.appendChild(full);
    if (o.pop) { var x = el('button', 'slides-full'); x.type = 'button'; face2(x, W.close); bar.appendChild(x); x.addEventListener('click', o.close); }
    label();
    // 手機直拿看橫的投影片，進全螢幕就自動轉成橫向（Robert 2026-11-13）；離開就還原。不支援的瀏覽器什麼都不做
    var turned = false;
    function unturn() { if (turned) { turned = false; try { screen.orientation.unlock(); } catch (e) {} } }
    function onFull() {
      var so = screen.orientation;
      if (real()) {
        away = false;
        if (wide && phone() && so && so.lock && so.type.indexOf('portrait') === 0) so.lock('landscape').then(function () { turned = true; }).catch(function () {});
      } else {
        unturn();
        if (auto && !away && !document.hidden) { o.close(); return; }   // 按書裡的按鈕開了新分頁、因此離開全螢幕的，書留著：回來還在同一頁
        away = false;
      }
      if (!real() && isFull() && !o.pop) setFull(false); else { label(); fit(); }
    }
    document.addEventListener('fullscreenchange', onFull);
    if (auto) box.requestFullscreen().catch(function () {});   // 瀏覽器規定要在讀者點下去的當下要求，不能晚一步

    // ---- 開始 ----
    box.classList.add('fb-on');
    var rt; function later() { clearTimeout(rt); rt = setTimeout(function () { if (busy || turn) later(); else fit(); }, 80); }
    var ro = window.ResizeObserver ? new ResizeObserver(later) : null;   // 從藏著變成看得到、轉向、視窗變寬，都會重新量
    if (ro) ro.observe(box);
    window.addEventListener('resize', later);
    render(); fit();
    if (!live) {
      var io = new IntersectionObserver(function (es) {
        if (!es.some(function (e) { return e.isIntersecting; })) return;
        io.disconnect(); live = true; if (!turn && !busy) render();
      }, { rootMargin: '900px 0px' });
      io.observe(stage);
      // 第一次看到這一頁的第一本書，封面自己掀起一角再放回去：不用寫說明，讀者就知道可以翻（取代原本「右邊露出下一張」）
      if (!o.pop) {
        var see = new IntersectionObserver(function (es) {
          if (!es.some(function (e) { return e.isIntersecting; })) return;
          see.disconnect(); seen = true; ahead();          // 書進到畫面了，先載好下一頁
          if (peeked || CALM.matches) return;
          peeked = true;
          peek = setTimeout(function () {
            if (c || busy || turn || !box.clientWidth) { peek = 0; return; }
            begin(1);
            tween(0, 0.13, 520, function () { tween(0.13, 0, 520, function () { turn = null; peek = 0; render(); }); });
          }, 700);
        }, { threshold: 0.6 });
        see.observe(stage);
      }
    }
    return { focus: function () { stage.focus({ preventScroll: true }); }, off: function () { window.removeEventListener('resize', later); document.removeEventListener('fullscreenchange', onFull); unturn(); if (ro) ro.disconnect(); } };
  }

  document.querySelectorAll('.slides.is-book').forEach(function (box) {
    var im = box.querySelectorAll('.slides-track img');
    var items = Array.prototype.map.call(im, function (i) { return { src: i.getAttribute('src'), alt: i.alt }; });
    book(box, items, im[0].getAttribute('width') / im[0].getAttribute('height'), { jump: JSON.parse(box.getAttribute('data-jump') || 'null'), hot: JSON.parse(box.getAttribute('data-hot') || 'null') });
  });

  // 設定集相簿：點封面，一整本在黑底上打開
  window.flipOpen = function (items, a, title, jump, opener, hot) {
    var box = el('div', 'slides is-book is-full fb-pop', '<div class="slides-bar"><button type="button" data-dir="-1" aria-label="' + W.prev + '">←</button><span class="log slides-count" aria-live="polite"></span><button type="button" data-dir="1">→</button></div>');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
    var others = Array.prototype.filter.call(document.body.children, function (x) { return !x.inert; });
    document.body.appendChild(box);
    others.forEach(function (x) { x.inert = true; });     // 焦點留在書裡，Tab 不會跑到背後的頁面
    document.documentElement.classList.add('slides-lock');
    var b = book(box, items, a, { jump: jump, hot: hot, pop: true, close: function () {
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      b.off(); box.remove(); others.forEach(function (x) { x.inert = false; });
      document.documentElement.classList.remove('slides-lock'); if (opener) opener.focus();
    } });
    b.focus();
  };
})();
