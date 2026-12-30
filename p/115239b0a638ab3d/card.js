(function () {
  var form = document.getElementById('l15-card'), back = document.getElementById('l15-back'), KEY = 'l15-preview-card', URL_ = 'https://lsa711-letter-015.cozydulse256.chatgpt.site/send';
  if (!form) return;
  var here = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!here && location.origin !== 'https://robert3h.github.io') return;      
  var MODE = here ? 'local' : form.dataset.mode === 'send' ? 'send' : 'test-only';      
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var T = JSON.parse(form.dataset.say), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fields = $('.l15-all', form), card = $('#l15-pc'), first = $('#l15-first'), stampBtn = $('.l15-stamp', form), tray = $('#l15-tray'), more = $('.l15-more', form), title = $('#l15-reply-t');
  var hook = $('.l15-hook', form), note = $('.l15-tiny', form), after = false;      
  var id = '', busy = false, order = [], official = $('a', title).href, box = { get: function (s) { try { return JSON.parse(s.getItem(KEY)); } catch (e) { return null; } }, set: function (s, v) { try { v ? s.setItem(KEY, JSON.stringify(v)) : s.removeItem(KEY); } catch (e) {} } };

  
  title.textContent = title.textContent; form.hidden = false;

  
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

  
  var last = {};
  form.addEventListener('click', function (e) {
    var r = e.target; if (r.type !== 'radio') return;
    if (last[r.name] === r) { r.checked = false; last[r.name] = null; keep(); } else last[r.name] = r;
  });

  
  function keep() {
    var f = {}; all('input, textarea, select', form).forEach(function (x) { if (x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value) (f[x.name] = f[x.name] || []).push(x.value); });
    box.set(sessionStorage, Object.keys(f).length ? { id: id, f: f, after: after } : null); marks(f);
  }
  function marks(f) {      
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
  form.addEventListener('submit', function (e) { e.preventDefault(); });      

  
  document.addEventListener('l15-use', function (e) {
    var d = e.detail, v, text; if (busy) return;
    if (after) again();
    v = first.value.trim(); text = v.indexOf(d.say) < 0 ? (v ? v + '\n' : '') + d.say : first.value;
    if (text.length > first.maxLength) { d.got = 'full'; d.left = Math.max(0, first.maxLength - v.length - 1); return; }      
    first.value = text; d.got = 'ok'; keep();
  });
  all('.l15-use').forEach(function (b) { b.hidden = false; });

  
  function clean(s) { s = String(s || '').trim(); return /[^\s\p{Cf}\p{Mn}\u2800\u3164¦]/u.test(s) ? s : ''; }
  function letter() {
    var f = new FormData(form), g = function (k) { return clean(f.get(k)); }, a = g('first'), b = g('keep'), r = []; for (var i = 0; i < 11; i++) r.push(f.get('r' + i) || '');
    return { id: id, art: f.get('art') || '', hook: f.get('hook') || '', ratings: r, keep: [a && '【觀影初感】' + a, b && '【留言】' + b].filter(Boolean).join(' ／ '),
      skip: g('skip'), next: g('next'), name: g('name'), email: g('email'), collab: f.getAll('collab'), why: g('why'), scenes: f.getAll('scenes') };
  }
  function post(d) {
    if (MODE === 'local') return wait(700).then(function () { return location.protocol === 'file:' ? {} : fetch('/api/card-afterword').then(function (r) { return r.ok ? r.json() : {}; }); }).catch(function () { return {}; });      
    var h = { 'Content-Type': 'application/json' }, c = new AbortController(), t = setTimeout(function () { c.abort(); }, 22000);
    if (MODE !== 'send') h['x-lsa-check'] = 'test-only';
    return fetch(URL_, { method: 'POST', headers: h, body: JSON.stringify(d), credentials: 'omit', mode: 'cors', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store', signal: c.signal })
      .then(function (r) { if (r.status === 422) throw 'bad'; if (!r.ok) throw 'lost'; return r.json(); })
      .then(function (x) {
        if (MODE === 'send' ? x.ok !== true || x.testOnly || x.sent === false : x.testOnly !== true || x.valid !== true || x.sent !== false) throw 'lost';      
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
      post(d).then(arrived, function (why) { unlock(); say(go, why === 'bad' ? T.bad : T.lost, why !== 'bad'); b.focus({ preventScroll: true }); });      
    });
    b.dataset.t = label;
  });
  function unlock() { busy = false; fields.disabled = false; all('.l15-go button', form).forEach(function (b) { b.textContent = b.dataset.t; }); }

  
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function arrived(d) {
    var now = new Date(); box.set(sessionStorage, null); box.set(localStorage, { sent: +now });
    $('.l15-mark .d', card).textContent = now.getFullYear() + '.' + two(now.getMonth() + 1) + '.' + two(now.getDate());
    tray.hidden = true; stampBtn.setAttribute('aria-expanded', 'false'); if (d.afterword || !after) extra(d.afterword);
    if (MODE !== 'send') { var t = $('.l15-try', back); t.hidden = false; t.textContent = MODE === 'local' ? '這是電腦上的試看，沒有寄出。' : '這是預覽：欄位都通過檢查，但沒有寄出，也沒有存進試算表。'; }
    var side = after ? back : card, top = side.getBoundingClientRect().top, line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 72) + (parseFloat(getComputedStyle(side).scrollMarginTop) || 0), pic = $('img', back);
    var away = top < line - 8 || top > innerHeight * .5;      
    if (away) side.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    wait(away ? 800 : 0).then(function () { card.classList.add('sent'); return Promise.all([wait(1300), Promise.race([pic.decode ? pic.decode().catch(function () {}) : 0, wait(2500)])]); })
      .then(function () { turn(side, back, function () { rest(); $('h3', back).focus({ preventScroll: true }); }); });
  }
  function view(sent) { after = sent; hook.hidden = card.hidden = sent; back.hidden = !sent; }
  
  function rest() {
    var from = id.slice(0, 24), asks = all('.l15-ask', form), left;
    asks.forEach(function (d) { if (d.classList.contains('done')) d.hidden = true; d.open = false; });
    left = asks.some(function (d) { return !d.hidden; }); more.hidden = note.hidden = !left;
    fill(); id = from + id.slice(24); view(true); unlock(); all('.l15-status', form).forEach(function (p) { p.textContent = ''; });
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function turn(a, b, change) {
    function swap() {      
      var root = document.documentElement, at = a.offsetTop; root.style.overflowAnchor = 'none'; change();
      scrollBy({ top: b.offsetTop - at, behavior: 'instant' }); requestAnimationFrame(function () { root.style.overflowAnchor = ''; });
    }
    if (calm || !a.animate) { swap(); return; }
    a.animate([{ transform: 'perspective(1600px) rotateY(0)' }, { transform: 'perspective(1600px) rotateY(90deg)' }], { duration: 320, easing: 'cubic-bezier(.5,0,.9,.6)' }).onfinish = function () {
      swap(); b.animate([{ transform: 'perspective(1600px) rotateY(-90deg)' }, { transform: 'perspective(1600px) rotateY(0)' }], { duration: 520, easing: 'cubic-bezier(.1,.6,.3,1)' });
    };
  }
  
  function extra(w) {
    var o = $('.l15-omt', back), ix = ['en', 'ja', 'ko'].indexOf(document.documentElement.lang.slice(0, 2)), L = w && w.locales || {};
    o.textContent = ''; o.hidden = !(w && w.code); if (o.hidden) return;
    function name(s) { return ix ? s : s.replace(/Shuangyu/g, 'Julian').replace(/Ziqi/g, 'Ginni'); }      
    function add(tag, text, cls) { if (!text) return; var x = document.createElement(tag); x.textContent = name(text); if (cls) x.className = cls; o.appendChild(x); }
    function line(k, i) { return ix >= 0 && L.text && L.text[i] && L.text[i][ix] || w[k]; }
    add('h4', 'One More Thing＋');
    
    (w.stills || []).slice().reverse().forEach(function (s) {
      var i = document.createElement('img'), t = (L.labels || []).filter(function (x) { return x[0] === s.alt; })[0];
      i.src = new URL(s.src, URL_).href; i.alt = ix >= 0 && t && t[ix + 1] || s.alt || ''; i.alt = name(i.alt); o.appendChild(i);
    });
    add('p', line('aside', 0));
    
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
  fill(draft); if (done && done.sent && (!draft || draft.after)) view(true);      
})();
