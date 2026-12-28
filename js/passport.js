// 關於頁「 LSA-711 星際護照 」翻頁（2026-12-10，版面在 工具/site_passport.py）
// 最後一頁的「下一頁」變成 ↺ 回到封面，點封底也會回到封面（2026-12-10 Robert：「翻頁到最後一頁，希望可以回到第一頁」）。
// 本體是橫向 scroll-snap，沒有 JS 也能滑；有 JS 時改成翻頁書（2026-12-26 Robert：翻法要和說明書、圖卡一樣）：
//   按左右兩邊、拖著翻、方向鍵、← →，手感和 js/flip.js 同一套。翻的時候把前後兩頁各複製一份疊在上面轉，翻完就拿掉；
//   真正的頁面一直留在原地，印章、簽名、連結、工作章背面才不會壞。
(function () {
  var box = document.querySelector('.passport');
  if (!box) return;
  var track = box.querySelector('.pp-track'), nav = box.querySelector('.pp-nav');
  var prev = nav.querySelector('.pp-prev'), next = nav.querySelector('.pp-next'), count = nav.querySelector('.pp-count');
  var phone = window.matchMedia('(max-width: 759px)'), header = document.querySelector('.site-header');
  var lg = document.documentElement.lang.slice(0, 2), nextLabel = next.getAttribute('aria-label'), atEnd = false;
  var CONT = { en: ' · CONT.', ja: '（続き）', ko: ' · 계속' }[lg] || ' · 續', COVER = { en: 'Back to the cover', ja: '表紙に戻る', ko: '표지로 돌아가기' }[lg] || '回到封面';   // 四種語言（2026-12-28）
  function units() { return track.querySelectorAll(phone.matches ? '.pp-page' : '.pp-spread'); }
  function index() { return Math.round(track.scrollLeft / track.clientWidth); }
  // 蓋章動畫（2026-12-10 Robert：只放紀念版）：第一次翻到的那一頁（電腦是那一組攤開頁），章一枚一枚蓋下去；系統設定減少動態時不播
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function stamp(i) {
    if (box.dataset.ed !== 'special' || calm.matches) return;
    var u = units()[i]; if (!u) return;
    var list = [].filter.call(u.querySelectorAll('.pp-stamp'), function (s) { return !s.classList.contains('pp-stamped'); });
    list.forEach(function (s, k) { s.style.animationDelay = (0.25 + k * 0.22) + 's'; s.classList.add('pp-stamped'); });
    // 簽名像手寫一樣，從左到右慢慢寫出來（12/10 Robert：「紀念版的 Robert 簽名，應該也要像書寫一樣慢慢出現」），也是只寫一次
    // 封面的雙星：小金星繞著白星轉一圈半，再停回原位（12/10 Robert：「封面的雙星會稍微像是環繞一下，最後停下來，可可愛愛」）
    var orbit = u.querySelector('.pp-cover:not(.pp-back) .pp-orbit:not(.pp-orbited)');
    if (orbit) orbit.classList.add('pp-orbited');
    // 星羽號噴著藍色光圈飛進來停住（12/10），也是只飛一次
    var ship = u.querySelector('.pp-across:not(.pp-flown)');
    if (ship) ship.classList.add('pp-flown');
    var sig = u.querySelector('.pp-hand:not(.pp-signed)');
    if (sig) sig.classList.add('pp-signed');
    // 備註像湯姆．瑞斗的日記：墨水一段一段滲出來（12/10 Robert），標題先在，內文依序浮現，只寫一次
    var rm = u.querySelector('.pp-remarks:not(.pp-inked)');
    if (rm) {
      rm.classList.add('pp-inked');
      [].forEach.call(rm.querySelectorAll('p:not(.log)'), function (p, k) { p.style.animationDelay = (0.8 + k * 1.15) + 's'; });
    }
  }
  // 點一下重播（2026-12-11 Robert：「動態版的簽名、印章、星羽號飛進來，再按一下（滑鼠或螢幕）都會再重新一次動畫」）
  //   只在紀念版；工作章點了是翻到背面，不重播；備註裡的連結照常點。
  function again(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  box.addEventListener('click', function (e) {
    if (box.dataset.ed !== 'special' || calm.matches) return;
    var t = e.target, s = t.closest('.pp-stamp');
    if (s && !s.closest('.pp-flip')) { s.style.animationDelay = '0s'; again(s, 'pp-stamped'); return; }
    var h = t.closest('.pp-hand'); if (h) { again(h, 'pp-signed'); return; }
    var r = t.closest('.pp-remarks');
    if (r && !t.closest('a')) { [].forEach.call(r.querySelectorAll('p:not(.log)'), function (p, k) { p.style.animationDelay = (0.2 + k * 1.15) + 's'; }); again(r, 'pp-inked'); return; }
    var a = t.closest('.pp-across'); if (a) again(a, 'pp-flown');
  });
  function update() {
    var n = units().length, i = Math.min(index(), n - 1);
    stamp(i);
    count.textContent = (i + 1) + ' / ' + n;
    prev.disabled = i <= 0;
    atEnd = i >= n - 1;
    next.textContent = atEnd ? '↺' : '→';
    next.setAttribute('aria-label', atEnd ? COVER : nextLabel);
    var cur = units()[i];
    // 子琦提示：翻到封底前的最後一頁內容（自動分頁後可能是「續」頁）就出現
    if (atEnd || (cur && (cur.classList.contains('pp-final') || cur.querySelector('.pp-final')))) hint();
    else if (i >= 1) deskHint();
  }
  // 翻頁時，護照如果沒有整本在畫面裡，順手把它捲到頁首下面，讀者不用自己對位置
  function align() {
    if (box.classList.contains('pp-full')) return;
    var r = track.getBoundingClientRect(), top = header ? header.offsetHeight : 0;
    if (r.top < top - 1 || r.bottom > window.innerHeight - nav.offsetHeight + 1) window.scrollBy({ top: r.top - top - 8, behavior: 'smooth' });
  }
  // ===== 翻頁書 =====
  var turn = null, busy = false, peeking = 0;
  function jump(i) { track.style.scrollBehavior = 'auto'; track.scrollLeft = i * track.clientWidth; track.style.scrollBehavior = ''; }
  // 一頁的複本。電腦：side 0＝攤開的左頁、1＝右頁，封面只有右頁、最後落單的封底只有左頁；手機：整頁
  function face(u, side, isCover) {
    var f = document.createElement('div'); f.className = 'pp-tf';
    if (!u) return f;
    var solo = u.classList.contains('pp-solo'), one = u.classList.contains('pp-page'), c;
    if (one) { c = u.parentNode.cloneNode(false); c.appendChild(u.cloneNode(true)); }
    else { if (solo && side !== (isCover ? 1 : 0)) return f; c = u.cloneNode(true); c.style.left = solo ? '-50%' : side ? '-100%' : '0'; }
    [].forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
    [].forEach.call(c.querySelectorAll('img'), function (x) { x.loading = 'eager'; });
    f.appendChild(c); f.appendChild(document.createElement('i'));
    return f;
  }
  function shift(us, i) { return phone.matches || !us[i].classList.contains('pp-solo') ? 0 : i ? 25 : -25; }   // 只有封面或封底時放在正中間
  function begin(to) {
    var us = units(), at = Math.min(index(), us.length - 1), dir = to > at ? 1 : -1, lo = Math.min(at, to), hi = Math.max(at, to), one = phone.matches;
    var o = document.createElement('div'), bk = document.createElement('div'), leaf = document.createElement('div');
    o.className = 'pp-turn' + (one ? ' pp-one' : ''); bk.className = 'pp-tb'; leaf.className = 'pp-leaf'; o.setAttribute('aria-hidden', 'true'); o.inert = true;
    var L = one ? null : face(us[lo], 0, !lo), R = face(us[hi], 1, false), F = face(us[lo], 1, !lo), B = one ? null : face(us[hi], 0, false);
    if (L) { L.className += ' pp-tl'; bk.appendChild(L); }
    R.className += ' pp-tr'; bk.appendChild(R); leaf.appendChild(F); if (B) { B.className += ' pp-tback'; leaf.appendChild(B); } bk.appendChild(leaf); o.appendChild(bk);
    o.style.cssText = 'left:' + track.offsetLeft + 'px;top:' + track.offsetTop + 'px;width:' + track.clientWidth + 'px;height:' + (track.clientHeight - (parseFloat(getComputedStyle(track).paddingBottom) || 0)) + 'px';
    bk.style.transform = 'translateX(' + shift(us, at) + '%)';
    // 封面平常就微微掀開（滑鼠移上去更開），從那個角度接著翻，不要先彈回去
    var ajar = 0, cv = !one && !lo && us[0].querySelector('.pp-cover');
    if (cv && dir > 0 && window.DOMMatrix) { var m = new DOMMatrix(getComputedStyle(cv).transform); ajar = Math.max(0, Math.min(40, Math.atan2(m.m13, m.m11) * 180 / Math.PI)); } else if (cv) ajar = 12;
    turn = { to: to, dir: dir, t: 0, box: o, bk: bk, leaf: leaf, end: shift(us, to), full: one ? 92 : 180, ajar: ajar };
    angle(0);
    var old = us[at].classList.contains('pp-page') ? [us[at]] : [].slice.call(us[at].querySelectorAll('.pp-page')), tops = old.map(function (p) { return p.scrollTop; });
    track.insertAdjacentElement('afterend', o);
    if (tops.some(Boolean)) [].forEach.call(o.querySelectorAll('.pp-page.pp-scroll'), function (p) { old.forEach(function (q, k) { if (tops[k] && p.className === q.className) p.scrollTop = tops[k]; }); });
    track.classList.add('pp-under'); void o.offsetWidth;
  }
  function angle(t) {      // t：0 還沒翻、1 翻完。攤開兩頁轉 180 度；一次一頁轉到側面就看不見了
    turn.t = t;
    var k = turn.dir > 0 ? t : 1 - t;
    turn.leaf.style.transform = 'rotateY(' + (-(turn.ajar + k * (turn.full - turn.ajar))) + 'deg)';
    turn.box.style.setProperty('--sh', (turn.full > 100 ? Math.sin(Math.PI * k) * 0.5 : k * 0.5).toFixed(3));
  }
  function tween(from, to, ms, done) {
    var t0 = performance.now(), my = turn;
    requestAnimationFrame(function step(now) {
      if (turn !== my) return;                                 // 中途被取代（換版本、轉螢幕）
      var x = Math.min(1, Math.max(0, (now - t0) / ms)), e = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
      angle(from + (to - from) * e);
      if (x < 1) requestAnimationFrame(step); else done();
    });
  }
  // 收掉複本。翻到底：真正的頁面換到那一頁；放回去：留在原頁
  function finish(end) {
    var my = turn; if (!my) return;
    turn = null; busy = false;
    if (end) { if (my.then) my.then(); jump(my.to); }
    track.classList.remove('pp-under'); my.box.remove();
    if (end) update();
  }
  function settle(end) {
    busy = true;
    if (end) turn.bk.style.transform = 'translateX(' + turn.end + '%)';
    tween(turn.t, end, Math.max(140, (turn.full > 100 ? 760 : 480) * Math.abs(end - turn.t)), function () { finish(end); });
  }
  function halt() { clearTimeout(peeking); peeking = 0; if (turn) finish(busy && turn.t > 0 ? 1 : 0); }   // 要重新排版了：翻到一半的直接收掉
  function calmDown() { clearTimeout(peeking); if (peeking && turn && !busy) finish(0); peeking = 0; }
  function turnTo(to, then) {
    calmDown();
    var n = units().length; to = Math.max(0, Math.min(n - 1, to));
    if (busy || turn || to === index()) return;
    align();
    if (calm.matches) { if (then) then(); jump(to); update(); return; }
    begin(to); turn.then = then; settle(1);
  }
  function go(d) { turnTo(index() + d); }
  prev.addEventListener('click', function () { go(-1); });
  function replay() {
    box.querySelectorAll('.pp-stamped, .pp-signed, .pp-inked, .pp-flown, .pp-orbited').forEach(function (el) {
      el.classList.remove('pp-stamped', 'pp-signed', 'pp-inked', 'pp-flown', 'pp-orbited');
    });
  }
  function rewind() { halt(); if (index()) turnTo(0, replay); else replay(); }
  next.addEventListener('click', function () { if (atEnd) rewind(); else go(1); });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  // 按左右兩邊翻頁：右半邊往後、左半邊往前（手機左邊三成往前）。連結、按鈕、印章、工作章背面照常點；正在選字也不翻
  var d = null, dragged = false;
  function zoomed() { return window.visualViewport && window.visualViewport.scale > 1.05; }
  function live(el) {
    return el.closest('a, button, input, select, label, details, .ps, .ps-say') || (box.dataset.ed === 'special' && !calm.matches && el.closest('.pp-stamp, .pp-hand, .pp-remarks, .pp-across'));
  }
  track.addEventListener('click', function (e) { if (dragged) { dragged = false; e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener('click', function (e) {
    if (live(e.target) || zoomed() || String(window.getSelection())) return;
    var r = track.getBoundingClientRect(), i = index();
    if (i && (e.clientX - r.left) / r.width < (phone.matches ? 0.3 : 0.5)) go(-1); else if (atEnd) rewind(); else go(1);
  });
  // 拖著翻：紙跟著手指走，放開時超過一點點就翻過去，不然放回來。滑鼠只有從左右外緣（和封面、封底）開始才算，中間留給選字
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { box.classList.toggle('pp-zoomed', zoomed()); });
  track.addEventListener('pointerdown', function (e) {
    dragged = false; calmDown(); d = null;
    if (e.button || !e.isPrimary || busy || turn || zoomed()) return;
    if (e.pointerType === 'mouse') { var r = track.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; if (live(e.target) || (x > 0.12 && x < 0.88 && !e.target.closest('.pp-cover'))) return; }
    d = { x: e.clientX, y: e.clientY, id: e.pointerId, time: e.timeStamp, mouse: e.pointerType === 'mouse' };
  });
  track.addEventListener('mousedown', function (e) { if (d && d.mouse) { e.preventDefault(); track.focus({ preventScroll: true }); } });
  track.addEventListener('dragstart', function (e) { if (d) e.preventDefault(); });
  track.addEventListener('pointermove', function (e) {
    if (!d || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x;
    if (!turn) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      var to = index() + (dx < 0 ? 1 : -1); dragged = true;
      if (to < 0 || to > units().length - 1) { d = null; return; }
      if (calm.matches) { d = null; jump(to); update(); return; }
      begin(to); try { track.setPointerCapture(d.id); } catch (x) {}
    }
    angle(Math.max(0, Math.min(1, -dx * turn.dir / (track.clientWidth * (phone.matches ? 0.9 : 0.8)))));
  });
  function drop(e) {
    if (!d || e.pointerId !== d.id) return;
    var s = d; d = null;
    if (turn && !busy) settle(e.type === 'pointerup' && (turn.t > 0.25 || (turn.t > 0.06 && e.timeStamp - s.time < 260)) ? 1 : 0);
  }
  track.addEventListener('pointerup', drop); track.addEventListener('pointercancel', drop);
  var t;
  track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(update, 80); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { layout(); update(); }, 150); });
  // 一般版／紀念版（2026-12-10）：只記到關掉網頁為止（sessionStorage），每次新來都從一般版開始；網站不收任何資料
  var ed = box.querySelector('.pp-ed'), KEY = 'lsa711-passport-ed'   // 12/10 改名：預設改一般版後，舊的存檔不沿用;
  function setEd(v, fromCover) {
    box.dataset.ed = v;
    layout();   // 紀念版多了合照帶，頁數可能不一樣
    if (v === 'special' && !fromCover) setTimeout(function () { stamp(Math.min(index(), units().length - 1)); }, 30);
    ed.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ed === v)); });
  }
  if (ed) {
    try { var saved = sessionStorage.getItem(KEY); if (saved === 'std' || saved === 'special') setEd(saved); } catch (e) {}
    ed.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        // 切到紀念版就回到封面，動畫從第一頁開始播（12/10 晚 Robert：「改成紀念版的時候，沒有自動回到第一頁」）
        var toSpecial = b.dataset.ed === 'special' && box.dataset.ed !== 'special';
        setEd(b.dataset.ed, toSpecial); try { sessionStorage.setItem(KEY, b.dataset.ed); } catch (e) {}
        if (toSpecial) { rewind(); setTimeout(update, 60); }   // 本來就在封面時不會觸發捲動，自己補一次
      });
    });
    ed.hidden = false;
  }
  // 讀到最後一頁、還在一般版：子琦跳出來提示可以看看紀念版（每次開啟網頁只提示一次）
  var ginni = box.querySelector('.pp-ginni');
  function hint() {
    if (desk) desk.hidden = true;   // 兩個提示不同時出現：到了最後一頁，換成紀念版那則
    if (!ginni || box.dataset.ed !== 'std') return;
    try { if (sessionStorage.getItem('lsa711-pp-hint')) return; } catch (e) {}   // 12/10 改：只有按 ✕ 才記住，重新整理也會再出來
    ginni.hidden = false;
  }
  // 手機版面：翻開第一頁後，子琦提一句「用電腦螢幕看更像真的護照」（2026-12-12 Robert）。每次打開頁面最多出現一次；按 ✕ 就整個分頁期間都不再出現
  var desk = box.querySelector('.pp-desk'), deskShown = false;
  function deskHint() {
    if (!desk || deskShown || !phone.matches || location.hash === '#stamps') return;   // 專程來看章的（#stamps）不跳提醒，會蓋住章
    try { if (sessionStorage.getItem('lsa711-pp-desk')) return; } catch (e) {}
    deskShown = true; desk.hidden = false;
  }
  if (desk) desk.querySelector('.pp-x').addEventListener('click', function () { desk.hidden = true; try { sessionStorage.setItem('lsa711-pp-desk', '1'); } catch (e) {} });
  if (ginni) {
    ginni.querySelector('.pp-try').addEventListener('click', function () {
      setEd('special', true); try { sessionStorage.setItem(KEY, 'special'); } catch (e) {} ginni.hidden = true; rewind();
    });
    ginni.querySelector('.pp-x').addEventListener('click', function () { ginni.hidden = true; try { sessionStorage.setItem('lsa711-pp-hint', '1'); } catch (e) {} });
  }
  // 全螢幕（2026-12-10 Robert：「希望可以有全螢幕的功能，比較有沉靜感」）：
  //   支援的瀏覽器用真的全螢幕；iPhone 的 Safari 不支援，就用 .pp-full 把護照鋪滿整個畫面，看起來一樣。
  var fullBtn = box.querySelector('.pp-full-btn'), fullLabel = fullBtn && fullBtn.getAttribute('aria-label');
  function setFull(on) {
    halt();
    var i = index();
    box.classList.toggle('pp-full', on);
    document.documentElement.classList.toggle('pp-lock', on);
    fullBtn.setAttribute('aria-label', on ? fullBtn.dataset.exit : fullLabel);
    track.style.scrollBehavior = 'auto'; track.scrollLeft = i * track.clientWidth; track.style.scrollBehavior = '';
    layout(true);   // 全螢幕沒有頁首、高度不同，重新分頁
    update();
  }
  if (fullBtn) {
    fullBtn.addEventListener('click', function () {
      var on = !box.classList.contains('pp-full');
      if (on && box.requestFullscreen) box.requestFullscreen().catch(function () {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(function () {});
      setFull(on);
    });
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && box.classList.contains('pp-full')) setFull(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('pp-full')) setFull(false); });
  }
  // 全螢幕時頁首被蓋住，在翻頁列放一顆深淺色切換（太陽／月亮），按了等於按頁首的「切換淺色」
  var themeBtn = box.querySelector('.pp-theme-btn'), siteToggle = document.querySelector('.theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    if (siteToggle) siteToggle.click();
    else { var r = document.documentElement, n = r.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; r.setAttribute('data-theme', n); try { localStorage.setItem('theme', n); } catch (e) {} }
  });
  // ===== 自動分頁（2026-12-10 晚 Robert：「只要選了特別版，就會拉得很長……手機下面絕對會被切掉」「怎麼一勞永逸？」）=====
  // 原本七頁並排、每頁都被撐成最長那頁的高度。改成：每頁固定剛好一個螢幕高（扣掉頁首和下方按鈕列），
  // 一頁放不下，就把最後幾段搬到下一頁「續」，電腦再重新兩頁兩頁配對。以後改字、加段落、換手機都不用手動拆頁。
  // 沒有 JS 時不做這件事，維持原本的長頁，照樣讀得到全部內容。
  var probe = document.createElement('div');   // 量「網址列出現時」的螢幕高（svh），手機捲動時網址列伸縮不會一直重排
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  var pagesAll = [].slice.call(track.querySelectorAll('.pp-page'));
  var ship = track.querySelector('.pp-across'), shipAnchor = ship && ship.parentNode.querySelector('.pp-page');
  var peek = track.querySelector('.pp-peek'), lastKey = '', ready = true;
  var DECOR = '.pp-ph, .pp-motif, .pp-mrz, svg';   // 頁首、浮水印、機讀碼、裝飾：留在原頁，不搬
  function blocks(pg) { return [].filter.call(pg.children, function (c) { return !c.matches(DECOR); }); }
  function fits(pg) { return pg.scrollHeight <= pg.clientHeight + 4; }   // 差幾 px 只是吃到底部留白，不算放不下
  function pageH() {
    var full = box.classList.contains('pp-full'), vh = probe.offsetHeight || window.innerHeight;
    var top = full ? box.querySelector('.pp-top').offsetHeight + (parseFloat(getComputedStyle(box).paddingTop) || 0) : (header ? header.offsetHeight : 0);
    var pad = parseFloat(getComputedStyle(track).paddingBottom) || 0;
    return Math.max(360, Math.min(900, Math.floor(vh - top - nav.offsetHeight - pad - 16)));
  }
  function makeCont(pg) {
    var from = pg.ppFrom || pg, c = document.createElement('div');
    c.className = 'pp-page pp-paper pp-cont' + (from.classList.contains('pp-last') ? ' pp-last' : '') + (from.classList.contains('pp-yours') ? ' pp-yours' : '');   // 蓋章頁拆成兩頁時，章的樣式要跟著走
    c.ppFrom = from;
    var ph = from.querySelector('.pp-ph');
    if (ph) { ph = ph.cloneNode(true); ph.lastElementChild.textContent += CONT; c.appendChild(ph); }
    return c;
  }
  function layout(force) {
    if (!ready || nav.hidden) return;
    var h = pageH(), key = h + 'x' + track.clientWidth + box.dataset.ed;
    if (!force && key === lastKey) return;
    lastKey = key;
    halt();
    // 記住現在看到哪一頁（原頁），重排後翻回同一頁
    var cur = units()[Math.min(index(), units().length - 1)];
    cur = cur && (cur.classList.contains('pp-page') ? cur : cur.querySelector('.pp-page'));
    var keep = cur && (cur.ppFrom || cur);
    // 1) 收回：續頁的段落搬回原頁（機讀碼之前），續頁拿掉
    [].forEach.call(track.querySelectorAll('.pp-cont'), function (c) {
      var o = c.ppFrom, tail = o.querySelector(':scope > .pp-mrz');
      blocks(c).forEach(function (b) {
        if (b.classList.contains('pp-fields-cont')) {   // 資料頁被拆出去的欄位，放回原本的欄位清單最後
          var dl = o.querySelector('.pp-id > .pp-fields');
          while (b.firstChild) dl.appendChild(b.firstChild);
          return;
        }
        o.insertBefore(b, tail);
      });
      c.remove();
    });
    [].forEach.call(track.querySelectorAll('.pp-scroll, .pp-final'), function (p) { p.classList.remove('pp-scroll', 'pp-final'); });
    box.style.setProperty('--pp-h', h + 'px');
    box.classList.add('pp-fit');
    // 2) 拆：從前往後，放不下就把最後一段搬到下一頁；小標不留在頁底，跟著下面那段走
    var list = pagesAll.slice();
    for (var i = 0; i < list.length; i++) {
      var pg = list[i];
      if (pg.classList.contains('pp-cover') || fits(pg)) continue;
      if (blocks(pg).length < 2) { pg.classList.add('pp-scroll'); continue; }   // 單獨一段就比一頁長：頁內上下捲，當保險
      var cont = makeCont(pg), head = cont.firstChild;
      pg.parentNode.insertBefore(cont, pg.nextSibling);
      list.splice(i + 1, 0, cont);
      while (!fits(pg) && blocks(pg).length > 1) {
        var b = blocks(pg);
        cont.insertBefore(b[b.length - 1], head ? head.nextSibling : cont.firstChild);
        b = blocks(pg);
        if (b.length > 1 && /^H\d$/.test(b[b.length - 1].tagName)) cont.insertBefore(b[b.length - 1], head ? head.nextSibling : cont.firstChild);
      }
      // 資料頁的「照片＋欄位」是一整塊、本身就比一頁高：把欄位從最後一個往下一頁搬（照片留在原頁）
      var only = blocks(pg)[0], dl = null;
      if (!fits(pg) && only) dl = only.classList.contains('pp-fields-cont') ? only : only.classList.contains('pp-id') ? only.querySelector(':scope > .pp-fields') : null;
      if (dl && dl.children.length > 1) {
        var to = document.createElement('dl');
        to.className = 'pp-fields pp-fields-cont';
        cont.insertBefore(to, head ? head.nextSibling : cont.firstChild);
        while (!fits(pg) && dl.children.length > 1) to.insertBefore(dl.lastElementChild, to.firstChild);
      }
      if (!fits(pg)) pg.classList.add('pp-scroll');
    }
    // 3) 重新配對：封面單獨，其餘兩頁一組（電腦攤開用；手機的 .pp-spread 是 display: contents，不影響）
    var flat = [].slice.call(track.querySelectorAll('.pp-page')), groups = [[flat[0]]];
    for (var k = 1; k < flat.length; k += 2) groups.push(flat.slice(k, k + 2));
    if (flat.length > 2) flat[flat.length - 2].classList.add('pp-final');
    var old = [].slice.call(track.querySelectorAll('.pp-spread')), frag = document.createDocumentFragment();
    groups.forEach(function (g) {
      var s = document.createElement('div');
      s.className = 'pp-spread' + (g.length === 1 ? ' pp-solo' : '');
      g.forEach(function (p) { s.appendChild(p); });
      frag.appendChild(s);
    });
    if (peek) frag.firstChild.insertBefore(peek, frag.firstChild.firstChild);
    // 星羽號：電腦跟著原本那一頁所在的攤開頁，橫跨兩頁；手機一次一頁，放進那一頁本身的底部（2026-12-12 Robert：「手機閱讀特別版，不會看到星羽號飛船」）。
    // 它有 .pp-motif，自動分頁時當成裝飾、不會被搬到「續」頁
    if (ship) { if (phone.matches) shipAnchor.appendChild(ship); else shipAnchor.parentNode.insertBefore(ship, shipAnchor.parentNode.firstChild); }
    old.forEach(function (s) { s.remove(); });
    track.appendChild(frag);
    // 4) 翻回剛剛那一頁
    var us = units(), at = 0;
    for (var u = 0; u < us.length; u++) if (us[u] === keep || us[u].contains(keep)) { at = u; break; }
    track.style.scrollBehavior = 'auto'; track.scrollLeft = at * track.clientWidth; track.style.scrollBehavior = '';
    update();
  }
  // 工作章翻到背面會變長，重新分頁
  track.addEventListener('toggle', function () { layout(true); }, true);
  nav.hidden = false;
  box.classList.add('pp-book');
  layout(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(true); });
  update();
  // 手機第一次看到護照，封面自己掀起一角再放回去（和 js/flip.js 一樣）；電腦的封面平常就微微掀開，不用
  if (phone.matches && !calm.matches && location.hash !== '#stamps' && 'IntersectionObserver' in window) {
    var see = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      see.disconnect();
      peeking = setTimeout(function () {
        if (index() || busy || turn) { peeking = 0; return; }
        begin(1);
        tween(0, 0.13, 520, function () { tween(0.13, 0, 520, function () { peeking = 0; finish(0); }); });
      }, 900);
    }, { threshold: 0.6 });
    see.observe(track);
  }
  // 從文章結尾「護照多了一枚章」過來（#stamps）：直接翻到蓋章那一頁（2026-12-25）
  var yours = track.querySelector('.ps-grid');   // 小螢幕會拆成兩頁，停在有章的那頁
  if (yours) {
    var touched = false;
    ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach(function (n) { window.addEventListener(n, function () { touched = true; }, { once: true, passive: true }); });
    var land = function () {
      if (touched) return;
      halt();
      var us = units(), at = 0;
      for (var u = 0; u < us.length; u++) if (us[u] === yours || us[u].contains(yours)) at = u;
      track.style.scrollBehavior = 'auto'; track.scrollLeft = at * track.clientWidth; track.style.scrollBehavior = '';
      window.scrollBy({ top: track.getBoundingClientRect().top - (header ? header.offsetHeight : 0) - 8, behavior: 'instant' });
      update();
    };
    if (location.hash === '#stamps') { land(); window.addEventListener('load', function () { land(); setTimeout(land, 300); }); }
    // 開場的「翻到我的蓋章頁」（2026-12-26）：同一頁裡直接翻過去
    var toStamps = document.querySelector('.pp-wel-go a');
    if (toStamps) toStamps.addEventListener('click', function (e) { e.preventDefault(); history.replaceState(null, '', '#stamps'); touched = false; land(); track.focus({ preventScroll: true }); });
  }
})();
