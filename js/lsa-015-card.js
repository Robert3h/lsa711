// LSA_015 信末的星際明信片（2026-12-29）：寫一句，或貼一張劇照當郵票，就能寄給 Robert；寄到了，明信片才翻面。
// 規則照收件交接 v27：只有讀者自己按下「 寄給 Robert 」才會送出；網址、錯誤訊息、統計都不帶讀者寫的字。
// 草稿放 sessionStorage（換語言、重新整理都還在，關掉分頁就沒了），寄到就清掉；localStorage 只記寄過的時間。回來的加映內容不存。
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
  var id = '', busy = false, order = [], official = $('a', title).href, box = { get: function (s) { try { return JSON.parse(s.getItem(KEY)); } catch (e) { return null; } }, set: function (s, v) { try { v ? s.setItem(KEY, JSON.stringify(v)) : s.removeItem(KEY); } catch (e) {} } };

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
  stampBtn.addEventListener('click', function () { tray.hidden = !tray.hidden; stampBtn.setAttribute('aria-expanded', String(!tray.hidden)); });
  picks.forEach(function (x) { x.addEventListener('change', function () { order = order.filter(function (y) { return y !== x; }); if (x.checked) order.push(x); stamps(x.checked && x); }); });

  /* 單選題：再點一次同一個答案就取消 */
  var last = {};
  form.addEventListener('click', function (e) {
    var r = e.target; if (r.type !== 'radio') return;
    if (last[r.name] === r) { r.checked = false; last[r.name] = null; keep(); } else last[r.name] = r;
  });

  /* 草稿 */
  function keep() {
    var f = {}; all('input, textarea, select', form).forEach(function (x) { if (x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value) (f[x.name] = f[x.name] || []).push(x.value); });
    box.set(sessionStorage, Object.keys(f).length ? { id: id, f: f, after: after } : null); marks(f);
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
  function letter() {
    var f = new FormData(form), g = function (k) { return clean(f.get(k)); }, a = g('first'), b = g('keep'), r = []; for (var i = 0; i < 11; i++) r.push(f.get('r' + i) || '');
    return { id: id, art: f.get('art') || '', hook: f.get('hook') || '', ratings: r, keep: [a && '【觀影初感】' + a, b && '【留言】' + b].filter(Boolean).join(' ／ '),
      skip: g('skip'), next: g('next'), name: g('name'), email: g('email'), collab: f.getAll('collab'), why: g('why'), scenes: f.getAll('scenes') };
  }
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
      var d = letter(), mail = form.elements.email;
      if (![d.art, d.hook, d.keep, d.skip, d.next, d.why].concat(d.ratings, d.collab, d.scenes).some(Boolean)) { say(go, after ? T.pick : T.empty, false); if (!more.contains(go)) first.focus({ preventScroll: true }); return; }
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { more.open = true; say(go, T.mail, false); mail.focus(); return; }
      busy = true; fields.disabled = true; b.textContent = T.wait; say(go, ''); $('img', back).loading = 'eager';
      post(d).then(arrived, function (why) { unlock(); say(go, why === 'bad' ? T.bad : T.lost, why !== 'bad'); b.focus({ preventScroll: true }); });      /* 寄到之後到翻面之間仍然鎖著，不會連按寄出兩份 */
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
  function view(sent) { after = sent; hook.hidden = card.hidden = sent; back.hidden = !sent; }
  /* 只有明信片翻面：寄出去的答案收走，還沒答的題目留在下面，可以接著寄。
     收件端每寄一次多一列；代號前半段沿用，試算表裡才看得出是同一個人接著寫的，後半段換新，不會被當成重複的同一封 */
  function rest() {
    var from = id.slice(0, 24), asks = all('.l15-ask', form), left;
    asks.forEach(function (d) { if (d.classList.contains('done')) d.hidden = true; d.open = false; });
    left = asks.some(function (d) { return !d.hidden; }); more.hidden = note.hidden = !left;
    fill(); id = from + id.slice(24); view(true); unlock(); all('.l15-status', form).forEach(function (p) { p.textContent = ''; });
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
  fill(draft); if (done && done.sent && (!draft || draft.after)) view(true);      /* 寄過的人回來：明信片停在背面，題目還在下面 */
})();
