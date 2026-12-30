// LSA_015 信末的星際明信片（2026-12-29）：寫一句，或貼一張劇照當郵票，就能寄給 Robert；寄到了，明信片才翻面。
// 規則照收件交接 v27：只有讀者自己按下「 寄給 Robert 」才會送出；網址、錯誤訊息、統計都不帶讀者寫的字。
// 草稿放 sessionStorage（換語言、重新整理都還在，關掉分頁就沒了）；localStorage 只記寄過的時間。回來的加映內容不存。
// 寄到的答案也留在這個分頁（sessionStorage，關掉分頁就沒了）：同一次造訪又寄，會帶上之前全部的答案，試算表同代號只留最後一筆，一個人就只算一封
// （2026-12-30，Robert：「 先寄出，後來又想多分享，會變成兩筆 」；試算表那邊由墨羽改好）。
(function () {
  var form = document.getElementById('l15-card'), back = document.getElementById('l15-back'), KEY = 'lsa-015-card', URL_ = 'https://lsa711-letter-015.cozydulse256.chatgpt.site/send';
  if (!form) return;
  var here = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!here && location.origin !== 'https://robert3h.github.io') return;      /* 翻譯網站、網頁快照裡寄不出去：留著連到「 傳訊給我 」頁的按鈕 */
  var MODE = here ? 'local' : form.dataset.mode === 'send' ? 'send' : 'test-only';      /* 電腦上試看完全不連線；隱密預覽只請對方檢查欄位，不會存進試算表 */
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var T = JSON.parse(form.dataset.say), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fields = $('.l15-all', form), card = $('#l15-pc'), first = $('#l15-first'), stampBtn = $('.l15-stamp', form), tray = $('#l15-tray'), more = $('.l15-more', form), title = $('#l15-reply-t');
  var hook = $('.l15-hook', form), note = $('.l15-tiny', form), after = false;      /* after：已經寄過，明信片停在背面，下面的題目可以接著答 */
  var id = '', busy = false, order = [], official = $('a', title).href, SENT = 'lsa-015-sent', past = null, box = { get: function (s, k) { try { return JSON.parse(s.getItem(k || KEY)); } catch (e) { return null; } }, set: function (s, v, k) { try { v ? s.setItem(k || KEY, JSON.stringify(v)) : s.removeItem(k || KEY); } catch (e) {} } };

  /* 「 傳訊給我 」的按鈕變成明信片的標題 */
  title.textContent = title.textContent; form.hidden = false;

  /* 郵票 */
  var picks = all('input[name="scenes"]', form);
  function stamps(fresh) {
    stampBtn.textContent = ''; stampBtn.classList.toggle('on', order.length > 0);
    if (!order.length) { var s = document.createElement('span'); s.className = 'l15-slot'; s.textContent = T.stamp; stampBtn.appendChild(s); }
    order.forEach(function (x) {
      var s = document.createElement('span'), i = document.createElement('img'), from = $('img', x.parentNode);
      s.className = 'l15-st' + (x === fresh ? ' l15-new' : ''); i.src = from.src; i.alt = from.alt; s.appendChild(i); stampBtn.appendChild(s);
    });
    stampBtn.setAttribute('aria-label', T.stamp + (order.length ? ' ' + order.length + ' / 3' : ''));
    picks.forEach(function (x) { x.disabled = order.length > 2 && !x.checked; });
  }
  stampBtn.addEventListener('click', function () {
    tray.hidden = !tray.hidden; stampBtn.setAttribute('aria-expanded', String(!tray.hidden));
    var b = $('[data-big]', tray); if (b && !calm) new Image().src = b.dataset.big;      /* 打開郵票夾才先下載大圖，選到時不用等 */
  });
  picks.forEach(function (x) { x.addEventListener('change', function () { if (close) close(true); order = order.filter(function (y) { return y !== x; }); if (x.checked) order.push(x); stamps(x.checked && x); if (x.checked) connect(x); }); });

  /* 指尖相碰那張（影片第 9 鏡）：衣服上的顆粒順著手臂亮過來，在指尖碰到，光才往下落（2026-12-30，Robert 希望顆粒像會動一樣）。
     讀者選了才演：先放大看清楚，再縮成郵票。郵票夾裡不動，免得大家都選會動的那張。點一下或捲動就提早收 */
  var TIP = { x: .503, y: .43, end: .86 }, dots = null;
  function grains(im) {      /* 顆粒直接從照片裡找：比旁邊亮的小點。直接打開檔案時瀏覽器不給讀像素，就只有光 */
    if (dots) return dots; dots = [];
    try {
      var w = 960, h = 540, c = document.createElement('canvas'), g, d, x, y, i, L = new Float32Array(w * h); c.width = w; c.height = h; g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); d = g.getImageData(0, 0, w, h).data;
      for (i = 0; i < L.length; i++) L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
      for (y = 3; y < h - 3; y++) for (x = 3; x < w - 3; x++) {
        i = y * w + x; var v = L[i]; if (v < 40 || v <= L[i - 1] || v < L[i + 1] || v <= L[i - w] || v < L[i + w]) continue;
        if (v - (L[i - 3] + L[i + 3] + L[i - 3 * w] + L[i + 3 * w]) / 4 < 9) continue;
        dots.push({ x: x / w, y: y / h, c: [0, 1, 2].map(function (k) { return Math.min(255, Math.round(d[i * 4 + k] * 1.5 + 46)); }).join(','), p: Math.random() * 6.28, s: 1.6 + Math.random() * 2.6, o: Math.random() });
      }
      dots.sort(function (a, b) { return a.o - b.o; });
    } catch (e) {}
    return dots;
  }
  function glow(cv, im, W, H, many, secs) {
    var k = Math.min(window.devicePixelRatio || 1, 2), c = cv.getContext('2d'), G = grains(im).slice(0, many), t0 = performance.now(), tx = TIP.x * W, ty = TIP.y * H, end = TIP.end * H, u = W / 560;
    var motes = Array.from({ length: Math.round(many / 14) }, function (_, i) { var l = i % 2; return { x: l ? .1 + Math.random() * .16 : .74 + Math.random() * .16, y: .38 + Math.random() * .34, d: Math.random() * .8, w: Math.random() * 6.28 }; });
    cv.width = W * k; cv.height = H * k; c.scale(k, k); c.globalCompositeOperation = 'lighter';
    function ball(x, y, r, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(226,246,255,' + a + ')'); g.addColorStop(.3, 'rgba(110,196,255,' + a * .5 + ')'); g.addColorStop(1, 'rgba(70,150,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    (function draw(now) {
      var t = (now - t0) / 1000, m = t % 3.6, out = Math.min(1, t * 4, Math.max(0, (secs - t) * 1.6)); if (!cv.isConnected) return; if (t > secs) { cv.remove(); return; }
      c.clearRect(0, 0, W, H);
      var front = .56 * (1 - m / 1.3);
      G.forEach(function (g) {
        var dx = TIP.x - g.x, dy = TIP.y - g.y, r = Math.sqrt(dx * dx + dy * dy * .32), near = m < 1.5 ? Math.exp(-Math.pow((r - front) / .055, 2)) : 0, a = Math.pow(Math.max(0, Math.sin(g.p + t * g.s)), 6) * .85 + near, z = (1.1 + near * 1.3) * Math.max(.75, u);
        if (a < .04) return; c.globalAlpha = Math.min(1, a) * out; c.fillStyle = 'rgb(' + g.c + ')'; c.fillRect((g.x + dx * near * .035) * W - z / 2, (g.y + dy * near * .035) * H - z / 2, z, z);
      });
      motes.forEach(function (q) {      /* 有幾顆真的離開衣服，飄到指尖 */
        var s = (m - q.d * .6) / 1.1; if (s <= 0 || s >= 1) return; var e = s * s * (3 - 2 * s), x = (q.x + (TIP.x - q.x) * e) * W, y = (q.y + (TIP.y - q.y) * e + Math.sin(q.w + s * 5) * .018 * (1 - e)) * H;
        c.globalAlpha = Math.sin(s * 3.14) * out; ball(x, y, 5 * Math.max(.6, u), .9);
      });
      c.globalAlpha = out; var hit = m - 1.2; if (hit > 0) {      /* 碰到了：指尖亮一下，光沿著那條線往下 */
        ball(tx, ty, W * (.03 + .07 * Math.exp(-hit * 2.6)), .35 + .65 * Math.exp(-hit * 2));
        for (var j = 0; j < 3; j++) { var f = (hit - j * .42) / 1.15; if (f <= 0 || f >= 1) continue; f = f * f * .55 + f * .45; for (var n = 0; n < 9; n++) { var yy = ty + (end - ty) * f - n * H * .011; if (yy > ty) ball(tx, yy, (n ? 4.4 - n * .3 : 8) * Math.max(.55, u), (1 - n / 9) * (1 - f * .75)); } }
      }
      requestAnimationFrame(draw);
    })(t0);
  }
  var close = null;
  function connect(x) {
    var from = $('img', x.parentNode), to = stampBtn.lastChild; if (!from.dataset.big || calm || !to.animate) return; if (close) close(true);
    var a = from.getBoundingClientRect(), pc = card.getBoundingClientRect(), top = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 72) + (parseFloat(getComputedStyle(card).scrollMarginTop) || 0);
    var W = Math.min(pc.width - 34, 640, (innerHeight - top - 40) * 16 / 9), H = W * 9 / 16, X = pc.left + (pc.width - W) / 2, Y = top + Math.max(16, (innerHeight - top - H) / 2 - 20);
    var box_ = document.createElement('div'), im = new Image(), cv = document.createElement('canvas'), timer = 0;
    box_.className = 'l15-show'; box_.setAttribute('aria-hidden', 'true'); box_.style.cssText = 'left:' + X + 'px;top:' + Y + 'px;width:' + W + 'px;height:' + H + 'px'; im.alt = ''; im.src = from.src; box_.appendChild(im); document.body.appendChild(box_); to.style.visibility = 'hidden';
    function at(r) { return 'translate(' + (r.left - X) + 'px,' + (r.top - Y) + 'px) scale(' + r.width / W + ',' + r.height / H + ')'; }
    box_.animate([{ transform: at(a) }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    var big = new Image(); big.src = from.dataset.big;
    Promise.race([big.decode().catch(function () {}), wait(1500)]).then(function () { if (!box_.isConnected) return; if (big.naturalWidth) im.src = big.src; else big = im; box_.appendChild(cv); glow(cv, big, W, H, W < 420 ? 520 : 900, 9); timer = setTimeout(close, 4300); });
    function early(e) { if (e.type !== 'keydown' || e.key !== 'Shift') close(); }
    var L = ['pointerdown', 'wheel', 'touchmove', 'keydown'], done = false;
    close = function (now) {
      if (done) return; done = true; close = null; clearTimeout(timer); box_.style.pointerEvents = 'none'; L.forEach(function (n) { removeEventListener(n, early, true); });
      function land() { box_.remove(); to.style.visibility = ''; if (!to.isConnected || now === true) return; var c2 = document.createElement('canvas'), i2 = $('img', to); to.appendChild(c2); glow(c2, big.naturalWidth ? big : i2, 116, 65, 240, 7.2); }
      if (now === true || !to.isConnected) { land(); return; }
      var spot = $('.l15-to', card), r = to.getBoundingClientRect(), hid = r.top < top - 8 || r.bottom > innerHeight;
      if (hid) spot.scrollIntoView({ block: 'start', behavior: 'smooth' });      /* 手機：貼郵票的地方在畫面外，先帶過去再縮 */
      wait(hid ? 620 : 0).then(function () {
        if (!to.isConnected) { land(); return; }
        box_.animate([{ transform: 'none' }, { transform: at($('img', to).getBoundingClientRect()) }], { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = land;
      });
    };
    setTimeout(function () { if (!done) L.forEach(function (n) { addEventListener(n, early, { capture: true, passive: true }); }); }, 350);      /* 選郵票的那一下不算 */
  }

  /* 單選題：再點一次同一個答案就取消 */
  var last = {};
  form.addEventListener('click', function (e) {
    var r = e.target; if (r.type !== 'radio') return;
    if (last[r.name] === r) { r.checked = false; last[r.name] = null; keep(); } else last[r.name] = r;
  });

  /* 草稿 */
  function now() { var f = {}; all('input, textarea, select', form).forEach(function (x) { if (x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value) (f[x.name] = f[x.name] || []).push(x.value); }); return f; }
  function keep() {
    var f = now(); box.set(sessionStorage, Object.keys(f).length ? { id: id, f: f, after: after } : null); marks(f);
  }
  function marks(f) {      /* 展開的題目：答過的打勾 */
    all('.l15-ask', form).forEach(function (d) { d.classList.toggle('done', all('input, textarea, select', d).some(function (x) { return f[x.name]; })); });
  }
  function fill(d) {
    var f = d && d.f || {}; id = d && d.id || uuid(); last = {};
    all('input, textarea, select', form).forEach(function (x) {
      var v = f[x.name] || [];
      if (x.type === 'checkbox' || x.type === 'radio') { x.checked = v.indexOf(x.value) > -1; if (x.checked && x.type === 'radio') last[x.name] = x; } else x.value = v[0] || '';
    });
    order = picks.filter(function (x) { return x.checked; }); stamps(); marks(f);
    more.open = Object.keys(f).some(function (k) { return !/^(first|name|scenes)$/.test(k); });
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    return [].map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
  }
  form.addEventListener('input', keep); form.addEventListener('change', keep);
  form.addEventListener('submit', function (e) { e.preventDefault(); });      /* 在署名、信箱那格按 Enter 不會寄出 */

  /* 湖邊那句話寫到明信片上；已經寫了別的就接在後面，不蓋掉。放不下就兩邊都不動，回報給湖邊屋請讀者先刪幾個字（2026-12-30 墨羽抓到：以前會切掉後半句，還說寫好了）。正在寄的時候不理它 */
  document.addEventListener('l15-use', function (e) {
    var d = e.detail, v, text; if (busy) return;
    if (after) again();
    v = first.value.trim(); text = v.indexOf(d.say) < 0 ? (v ? v + '\n' : '') + d.say : first.value;
    if (text.length > first.maxLength) { d.got = 'full'; d.left = Math.max(0, first.maxLength - v.length - 1); return; }      /* 減 1：中間要換一行 */
    first.value = text; d.got = 'ok'; keep();
  });
  all('.l15-use').forEach(function (b) { b.hidden = false; });

  /* 寄出 */
  function clean(s) { s = String(s || '').trim(); return /[^\s\p{Cf}\p{Mn}\u2800\u3164¦]/u.test(s) ? s : ''; }
  function letter(f) {
    var o = function (k) { return (f[k] || [])[0] || ''; }, g = function (k) { return clean(o(k)); }, a = g('first'), b = g('keep'), r = []; for (var i = 0; i < 11; i++) r.push(o('r' + i));
    return { id: id, art: o('art'), hook: o('hook'), ratings: r, keep: [a && '【觀影初感】' + a, b && '【留言】' + b].filter(Boolean).join(' ／ '),
      skip: g('skip'), next: g('next'), name: g('name'), email: g('email'), collab: f.collab || [], why: g('why'), scenes: f.scenes || [] };
  }
  /* 之前寄過的加上這次的：寫的字接在後面，複選合起來，單選和分數以這次為準 */
  function join(a, b) {
    var f = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
      var x = a[k] || [], y = b[k] || [];
      f[k] = /^(first|keep|skip|next|why)$/.test(k) ? [x.concat(y).map(clean).filter(function (s, i, L) { return s && L.indexOf(s) === i; }).join('\n')] : /^(scenes|collab)$/.test(k) ? x.concat(y.filter(function (s) { return x.indexOf(s) < 0; })) : y.length ? y : x;
    });
    return f;
  }
  function fits(d) { return d.keep.length <= 710 && d.skip.length <= 750 && d.next.length <= 750 && d.why.length <= 750 && d.scenes.length < 4 && JSON.stringify(d).length < 8000; }      /* 收件端的上限；劇照的代號也算在 keep 那一欄，先留 40 個字 */
  function post(d) {
    if (MODE === 'local') return wait(700).then(function () { return location.protocol === 'file:' ? {} : fetch('/api/card-afterword').then(function (r) { return r.ok ? r.json() : {}; }); }).catch(function () { return {}; });      /* 只問這台電腦的預覽伺服器：翻面後的加映長什麼樣子 */
    var h = { 'Content-Type': 'application/json' }, c = new AbortController(), t = setTimeout(function () { c.abort(); }, 22000);
    if (MODE !== 'send') h['x-lsa-check'] = 'test-only';
    return fetch(URL_, { method: 'POST', headers: h, body: JSON.stringify(d), credentials: 'omit', mode: 'cors', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store', signal: c.signal })
      .then(function (r) { if (r.status === 422) throw 'bad'; if (!r.ok) throw 'lost'; return r.json(); })
      .then(function (x) {
        if (MODE === 'send' ? x.ok !== true || x.testOnly || x.sent === false : x.testOnly !== true || x.valid !== true || x.sent !== false) throw 'lost';      /* 對方明確說收到，才算寄到 */
        return MODE === 'send' ? x : {};
      }).finally(function () { clearTimeout(t); });
  }
  function say(go, text, link) {
    all('.l15-status', form).forEach(function (p) { p.textContent = ''; p.classList.remove('bad'); });
    var p = $('.l15-status', go); p.textContent = text; p.classList.toggle('bad', link !== undefined);
    if (link) { var a = document.createElement('a'); a.href = official; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = T.other; p.appendChild(document.createTextNode(' ')); p.appendChild(a); }
  }
  all('.l15-go', form).forEach(function (go) {
    var b = $('button', go), label = b.textContent;
    b.addEventListener('click', function () {
      if (busy) return;
      var f = now(), d = letter(f), mail = form.elements.email;
      if (![d.art, d.hook, d.keep, d.skip, d.next, d.why].concat(d.ratings, d.collab, d.scenes).some(Boolean)) { say(go, after ? T.pick : T.empty, false); if (!more.contains(go)) first.focus({ preventScroll: true }); return; }
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { more.open = true; say(go, T.mail, false); mail.focus(); return; }
      if (past) {      /* 放得下就合成一封；放不下就用全新的代號另外算一封，讀者寫的字一個都不丟 */
        var head = past.id.slice(0, 24), sum = join(past.f, f), one = fits(letter(sum));
        if (one) { id = head + id.slice(24); f = sum; } else if (id.slice(0, 24) === head) id = uuid();
        d = letter(f);
      }
      busy = true; fields.disabled = true; b.textContent = T.wait; say(go, ''); $('img', back).loading = 'eager';
      post(d).then(function (x) { past = { id: id, f: f }; box.set(sessionStorage, past, SENT); arrived(x); }, function (why) { unlock(); say(go, why === 'bad' ? T.bad : T.lost, why !== 'bad'); b.focus({ preventScroll: true }); });      /* 寄到之後到翻面之間仍然鎖著，不會連按寄出兩份 */
    });
    b.dataset.t = label;
  });
  function unlock() { busy = false; fields.disabled = false; all('.l15-go button', form).forEach(function (b) { b.textContent = b.dataset.t; }); }

  /* 寄到了：先蓋郵戳，再翻面 */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function arrived(d) {
    var now = new Date(); box.set(sessionStorage, null); box.set(localStorage, { sent: +now });
    $('.l15-mark .d', card).textContent = now.getFullYear() + '.' + two(now.getMonth() + 1) + '.' + two(now.getDate());
    tray.hidden = true; stampBtn.setAttribute('aria-expanded', 'false'); if (d.afterword || !after) extra(d.afterword);
    if (MODE !== 'send') { var t = $('.l15-try', back); t.hidden = false; t.textContent = MODE === 'local' ? '這是電腦上的試看，沒有寄出。' : '這是預覽：欄位都通過檢查，但沒有寄出，也沒有存進試算表。'; }
    var side = after ? back : card, top = side.getBoundingClientRect().top, line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 72) + (parseFloat(getComputedStyle(side).scrollMarginTop) || 0), pic = $('img', back);
    var away = top < line - 8 || top > innerHeight * .5;      /* 郵票那一角被頁首和位置條蓋住、或是從最下面那顆寄的，先回到明信片 */
    if (away) side.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    wait(away ? 800 : 0).then(function () { card.classList.add('sent'); return Promise.all([wait(1300), Promise.race([pic.decode ? pic.decode().catch(function () {}) : 0, wait(2500)])]); })
      .then(function () { turn(side, back, function () { rest(); $('h3', back).focus({ preventScroll: true }); }); });
  }
  function view(sent) { after = sent; hook.hidden = card.hidden = sent; back.hidden = !sent; if (sent) sky(); }
  /* 背面那張照片會動（2026-12-30，Robert：「 如果這張 LSA_711 跟 SW711 合照還會有動態效果就太完美了 」）。
     信寄到了，星羽號才從畫面左邊飛進來；之後雲慢慢流、颱風轉、星星閃、星環有光掃過。
     全部從原本那張照片算出來，不多下載圖。看不到時停下來；沒有 WebGL、系統設定減少動態的人，看到的就是原本的照片。
     座標都是 1600×900 照片裡的位置：星球圓心 (997, 487)、半徑 442；航跡是一條往右微微上升的線；颱風眼 (1222, 452) */
  var SKY = [
    'precision highp float; uniform sampler2D T, M; uniform float t, off; varying vec2 v;',
    'const vec2 Z = vec2(1600., 900.), C = vec2(997., 487.), E = vec2(1222., 452.); const vec3 K = vec3(.004, .012, .024);',
    'vec3 tex(vec2 q) { return texture2D(T, q / Z).rgb; }',
    'float band(vec2 q) { return (1. - smoothstep(13., 24., abs(q.y - 417. + .0796 * q.x))) * smoothstep(443.5, 445.5, distance(q, C)) * step(0., q.x) * step(q.x, 580.); }',
    'vec3 base(vec2 q) { return mix(tex(q), K, band(q)); }',      /* 先把星羽號和航跡從天空拿掉，再放回會動的那一份 */
    'float beat(vec2 q) { return 9. * sin(q.x * .021) + 9. * sin(q.y * .027 + q.x * .008); }',      /* 每個位置閃的節奏不同，但相鄰的地方連續，不會看到方塊 */
    'void main() { vec2 p = v * Z, d = p - C; float r = length(d) / 442., ring = texture2D(M, v).r; vec3 c = base(p);',
    '  if (r < 1.) {',
    '    vec2 e = p - E; float s = exp(-dot(e, e) / 11000.), k = (1. - smoothstep(.8, .97, r)) * (1. - ring);',
    '    vec2 f = mix(vec2(.96, -.27) * sqrt(1. - r * r) * 15., vec2(e.y, -e.x) * .3, s);',      /* 雲沿著緯度流，靠近颱風眼就繞著它轉 */
    '    float a = fract(t / 9.), b = fract(t / 9. + .5); c = mix(c, mix(base(p - f * (a - .5)), base(p - f * (b - .5)), abs(a * 2. - 1.)), k);',      /* 兩份錯開半拍輪流淡入淡出，看起來一直往前流 */
    '    float city = smoothstep(.1, .3, c.r - c.b) * (1. - ring) * (1. - smoothstep(-60., 60., d.x)); c *= 1. + city * .5 * sin(t * 1.6 + beat(p));',
    '  } else {',
    '    float l = dot(c, vec3(.3, .5, .2)), sun = min(distance(p, vec2(1374., 64.)), distance(p, vec2(1472., 91.)) + 40.);',
    '    vec2 o = vec2(dot(d, vec2(.972, -.235)) / 1060., dot(d, vec2(.235, .972)) / 235.); float sky = smoothstep(1.03, 1.08, r) * smoothstep(1., 1.1, length(o)); c *= 1. + sky * smoothstep(.12, .45, l) * smoothstep(100., 190., sun) * .75 * sin(t * 1.9 + beat(p));',
    '    c += vec3(.8, .88, 1.) * (.07 + .07 * sin(t * .8)) * exp(-sun / 55.);',
    '  }',
    '  float w = smoothstep(.05, .22, c.r - c.b) * max(ring, step(1., r)); c *= 1. + w * .34 * pow(.5 + .5 * sin(p.x * .0052 - t * .7), 6.);',
    '  vec2 q = p - vec2(off, -.0796 * off + 1.6 * sin(t * .9)); float tail = 1. - smoothstep(488., 512., q.x);',
    '  vec3 h = tex(q); float hull = mix(1., smoothstep(-.03, .03, h.r - h.b), smoothstep(556., 560., q.x));',      /* 船頭緊貼著星球：只取偏暖的船身，不把星球邊緣的藍光一起帶走 */
    '  if (r > 1.) c += hull * max(h - K, 0.) * band(q) * mix(1., .95 + .28 * sin(q.x * .05 + t * 7.) * smoothstep(0., 500., q.x) + min(-off / 500., .7), tail);',
    '  gl_FragColor = vec4(c, 1.); }'].join('\n'), flying = null;
  function sky() {
    var pic = $('img', back), cv, gl, u = {}, t0 = 0, last = 0, seen = true, raf = 0;
    if (flying) { flying(); return; }
    if (calm || !window.IntersectionObserver) return;
    (pic.decode ? pic.decode() : Promise.resolve()).then(function () {
      if (flying) return;
      cv = document.createElement('canvas'); cv.className = 'l15-sky'; cv.setAttribute('aria-hidden', 'true');
      gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
      var W = Math.min(1600, Math.round((pic.clientWidth || 800) * Math.min(2, devicePixelRatio || 1))); cv.width = W; cv.height = Math.round(W * 9 / 16);
      var P = gl.createProgram();
      [[gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, -a.y) * .5 + .5; gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, SKY]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(P, s); });
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return; gl.useProgram(P);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
      [pic, rings(pic)].forEach(function (im, i) {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
      });
      ['T', 'M', 't', 'off'].forEach(function (n) { u[n] = gl.getUniformLocation(P, n); }); gl.uniform1i(u.T, 0); gl.uniform1i(u.M, 1); gl.viewport(0, 0, cv.width, cv.height);
      cv.addEventListener('webglcontextlost', function () { cancelAnimationFrame(raf); raf = 0; seen = false; cv.remove(); });
      flying = function () { t0 = 0; if (seen && !raf) raf = requestAnimationFrame(draw); };
      new IntersectionObserver(function (L) { seen = L[L.length - 1].isIntersecting && cv.isConnected; if (seen && !raf) raf = requestAnimationFrame(draw); }).observe(cv);
      pic.after(cv); flying();
    }).catch(function () {});      /* 直接打開檔案時瀏覽器不給讀照片：留著原本的照片 */
    function draw(now) {
      raf = 0; if (!seen || back.hidden) return; raf = requestAnimationFrame(draw);
      if (!t0) t0 = now; var s = (now - t0) / 1000; if (s > 6 && now - last < 32) return; last = now;      /* 飛進來那幾秒用全速，之後一秒 30 格就夠，省電 */
      var x = Math.min(1, Math.max(0, (s - .5) / 4.2)); gl.uniform1f(u.t, s); gl.uniform1f(u.off, -640 * Math.pow(1 - x, 3) + 3 * x * (Math.sin(s * .45) - 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  /* 星環蓋在星球前面的那一段不能跟著雲流動：挑出偏暖色的地方，稍微擴大、柔化，當成遮罩 */
  function rings(pic) {
    var w = 400, h = 225, c = document.createElement('canvas'), x, o, d, m = new Float32Array(w * h), i, n; c.width = w; c.height = h; x = c.getContext('2d'); x.drawImage(pic, 0, 0, w, h); o = x.getImageData(0, 0, w, h); d = o.data;
    for (i = 0; i < w * h; i++) { var px = (i % w) * 4, py = Math.floor(i / w) * 4, up = 610 - .275 * (px - 600); m[i] = py > up && py < up + 200 && d[i * 4] - d[i * 4 + 2] > 8 ? 1 : 0; }
    for (n = 0; n < 6; n++) { var k = m.slice(); for (i = w + 1; i < w * h - w - 1; i++) { var s = (k[i] * 2 + k[i - 1] + k[i + 1] + k[i - w] + k[i + w]) / 6; m[i] = n < 3 ? Math.min(1, s * 2.4) : s; } }
    for (i = 0; i < w * h; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = m[i] * 255;
    x.putImageData(o, 0, 0); return c;
  }
  /* 只有明信片翻面：寄出去的答案收走，還沒答的題目留在下面，可以接著寄。
     收件端每寄一次多一列；代號前半段沿用，試算表才認得出是同一個人，後半段換新，不會被當成重複的同一封 */
  function fold() {
    var asks = all('.l15-ask', form), left;
    asks.forEach(function (d) { if (all('input, textarea, select', d).some(function (x) { return past.f[x.name]; })) d.hidden = true; d.open = false; });
    left = asks.some(function (d) { return !d.hidden; }); more.hidden = note.hidden = !left;
  }
  function rest() {
    fold(); fill(); id = past.id.slice(0, 24) + id.slice(24); view(true); unlock(); all('.l15-status', form).forEach(function (p) { p.textContent = ''; });
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function turn(a, b, change) {
    function swap() {      /* 上面那兩行字會跟著出現或收起來：補回差的高度，翻面前後停在同一個地方 */
      var root = document.documentElement, at = a.offsetTop; root.style.overflowAnchor = 'none'; change();
      scrollBy({ top: b.offsetTop - at, behavior: 'instant' }); requestAnimationFrame(function () { root.style.overflowAnchor = ''; });
    }
    if (calm || !a.animate) { swap(); return; }
    a.animate([{ transform: 'perspective(1600px) rotateY(0)' }, { transform: 'perspective(1600px) rotateY(90deg)' }], { duration: 320, easing: 'cubic-bezier(.5,0,.9,.6)' }).onfinish = function () {
      swap(); b.animate([{ transform: 'perspective(1600px) rotateY(-90deg)' }, { transform: 'perspective(1600px) rotateY(0)' }], { duration: 520, easing: 'cubic-bezier(.1,.6,.3,1)' });
    };
  }
  /* One More Thing＋：只有收件端這次回應裡帶來時才出現。一律當純文字放，不存、不記錄 */
  function extra(w) {
    var o = $('.l15-omt', back), ix = ['en', 'ja', 'ko'].indexOf(document.documentElement.lang.slice(0, 2)), L = w && w.locales || {};
    o.textContent = ''; o.hidden = !(w && w.code); if (o.hidden) return;
    function name(s) { return ix ? s : s.replace(/Shuangyu/g, 'Julian').replace(/Ziqi/g, 'Ginni'); }      /* 收件端的英文用拼音，網站的英文版一直是 Julian、Ginni */
    function add(tag, text, cls) { if (!text) return; var x = document.createElement(tag); x.textContent = name(text); if (cls) x.className = cls; o.appendChild(x); }
    function line(k, i) { return ix >= 0 && L.text && L.text[i] && L.text[i][ix] || w[k]; }
    add('h4', 'One More Thing＋');
    /* 兩張幕後合照放最前面：翻過來先看到照片，再讀字。收件端給的順序是先戴眼鏡、後沒戴；這裡倒過來，第一張是雙宇沒戴眼鏡（Robert 2026-12-30） */
    (w.stills || []).slice().reverse().forEach(function (s) {
      var i = document.createElement('img'), t = (L.labels || []).filter(function (x) { return x[0] === s.alt; })[0];
      i.src = new URL(s.src, URL_).href; i.alt = ix >= 0 && t && t[ix + 1] || s.alt || ''; i.alt = name(i.alt); o.appendChild(i);
    });
    add('p', line('aside', 0));
    /* 密語只出現這一次：雙宇摘下眼鏡、親自指給讀者看，做成一眼就看到的票。他的照片用收件端給的那張，網站裡不放 */
    var jl = document.createElement('div'), pass = document.createElement('div'), face = $('img', o); jl.className = 'l15-jl'; pass.className = 'l15-pass';
    if (face) { var pic = document.createElement('span'), im = document.createElement('img'); pic.className = 'l15-jl-pic'; im.src = face.src; im.alt = ''; pic.appendChild(im); jl.appendChild(pic); }
    [['p', T.who, 'log'], ['p', T.jl, 'l15-jl-say']].forEach(function (x) { var e = document.createElement(x[0]); e.textContent = x[1]; e.className = x[2]; jl.appendChild(e); });
    [['p', line('invite', 1)], ['small', T.tag], ['strong', ix >= 0 && L.codeTranslations && L.codeTranslations[ix] || w.code]].forEach(function (x) { if (!x[1]) return; var e = document.createElement(x[0]); e.textContent = x[1]; pass.appendChild(e); });
    jl.appendChild(pass); o.appendChild(jl); add('p', line('coffee', 2)); add('p', line('punch', 3));
  }
  function again() { view(false); more.hidden = note.hidden = false; all('.l15-ask', form).forEach(function (d) { d.hidden = false; }); card.classList.remove('sent'); $('.l15-omt', back).textContent = ''; unlock(); fill(box.get(sessionStorage)); keep(); all('.l15-status', form).forEach(function (p) { p.textContent = ''; }); }
  $('.l15-again', back).addEventListener('click', function () { turn(back, card, function () { again(); first.focus({ preventScroll: true }); }); });

  if (window.IntersectionObserver) new IntersectionObserver(function (e) { document.body.classList.toggle('l15-writing', e[e.length - 1].isIntersecting); }).observe($('#reply'));
  var draft = box.get(sessionStorage), done = box.get(localStorage);
  past = box.get(sessionStorage, SENT); if (!past || !past.id || !past.f) past = null;
  if (past) fold();
  fill(draft); if (done && done.sent && (!draft || draft.after)) view(true); else if (past) { more.hidden = note.hidden = false; all('.l15-ask', form).forEach(function (d) { d.hidden = false; }); }      /* 寄過的人回來：明信片停在背面，還沒答的題目在下面 */
})();
