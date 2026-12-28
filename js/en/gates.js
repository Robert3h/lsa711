// 小遊戲試作「五道星門」（2026-12-04，隱藏頁 lsa/lab/gates/）：星羽號往下穿過五道星門（L1 事件 → L5 元認知），
// 每道門三條光軌＝三個選項，開進哪一條就選哪一個；每一層帶走一篇文章。
// 問題、光軌文字、每個選項配哪幾篇：工具/site_page_gates.py（頁面裡的 #gates-data）；文章標題和網址讀全部傳訊的 finder-data.js。
// 操作和 38 光年航程一樣：滑鼠（游標左右）、鍵盤（← → 或 A D、1 2 3 直接選、空白鍵暫停）、手機（手指左右滑）。沒有音效。
// 系統設定「減少動態效果」的讀者：星門不會動，畫面下方改成三個按鈕直接選。
// 讀者選了什麼只留在這個分頁，不送出、不存。
(function () {
  var root = document.querySelector('.stargates');
  if (!root) return;
  var GATES = JSON.parse(document.getElementById('gates-data').textContent);
  var $ = function (q) { return root.querySelector(q); };
  var form = $('.voy-start'), stage = $('.voy-stage'), cv = $('canvas'), ctx = cv.getContext('2d');
  var hud = $('.voy-hud'), toast = $('.voy-stage .voy-toast'), result = $('.voy-result'), pauseBtn = $('.voy-pause'), pick = $('.gates-pick');
  var SHIP = new Image(); SHIP.src = root.getAttribute('data-ship');
  var C = { star: '#a2a6aa', data: '#6fd3e3', accent: '#d97757', ink: '#ececea', muted: '#8f969e', gold: '#f2c46b' };
  // 越往下越深：每過一道門，背景往深藍紫偏一點、星星慢一點（「越往下越安靜」）
  var DEEP = [[11, 13, 16], [11, 14, 24], [13, 13, 30], [16, 12, 34], [19, 11, 38], [22, 10, 42]];
  var TRAVEL = 7.5, PASS = 1.4, GH = 66;   // 星門從畫面頂端走到船的位置 7.5 秒（讀題＋移動的時間）；過門後 1.4 秒再出下一道
  var REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var W = 360, H = 520, dpr = 1, s = null, raf = 0;
  var CREW = { julian: ['Captain · Julian', root.getAttribute('data-julian')], ginni: ['Cabin Manager · Ginni', root.getAttribute('data-ginni')] };

  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function comm(who, html) {
    var c = CREW[who];
    return '<span class="voy-comm voy-comm-' + who + '"><img src="' + c[1] + '" width="40" height="40" alt="">' +
      '<span><span class="voy-who">' + c[0] + '</span>' + html + '</span></span>';
  }
  function say(who, html) {
    toast.innerHTML = comm(who, html);
    toast.classList.remove('is-on'); void toast.offsetWidth; toast.classList.add('is-on');
  }

  // 畫面大小：照 38 光年航程的做法，暫停列、畫布、廣播三樣同時留在手機畫面裡
  function viewH() {
    var p = document.createElement('div');
    p.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    document.body.appendChild(p);
    var h = p.offsetHeight;
    document.body.removeChild(p);
    return Math.min(h || Infinity, window.innerHeight);
  }
  function flying(on) { document.documentElement.classList.toggle('voy-flying', on); }
  var lastW = 0;
  function resize() {
    var r = stage.getBoundingClientRect();
    W = Math.round(r.width); lastW = window.innerWidth;
    var used = $('.voy-bar').offsetHeight + 8 + toast.offsetHeight + 10 + 12 + (pick.hidden ? 0 : pick.offsetHeight + 10);
    H = Math.round(Math.min(W * 1.4, Math.max(300, viewH() - used)));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (s) { s.x = Math.min(Math.max(s.x, 20), W - 20); s.tx = s.x; draw(); }
  }
  function shipY() { return H - 70; }
  function laneOf(x) { return Math.max(0, Math.min(2, Math.floor(x / (W / 3)))); }
  function laneX(k) { return (k + 0.5) * W / 3; }

  function start() {
    var stars = [];
    for (var i = 0; i < 80; i++) stars.push({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7 });
    s = { t: 0, last: 0, paused: false, done: false, x: W / 2, tx: W / 2, key: 0, stars: stars,
          layer: 0, phase: 'gate', gy: -GH, wait: 0, flash: 0, flashLane: -1, picks: [] };
    ask();
  }
  function ask() {
    var g = GATES[s.layer];
    s.phase = 'gate'; s.gy = REDUCE ? H * 0.42 : -GH;
    say(g.who, '<span class="log">' + g.id + '</span>' + esc(g.ask));
    if (REDUCE) {
      pick.innerHTML = g.opts.map(function (o, k) {
        return '<button type="button" class="btn" data-k="' + k + '">' + esc(o.a) + '<small>' + esc(o.b) + '</small></button>';
      }).join('');
      pick.hidden = false;
    }
    setHud();
  }
  function setHud() {
    var g = GATES[s.layer];
    hud.textContent = g ? g.id + ' ' + g.name + ' · no. ' + (s.layer + 1) + 'of 5 gates' : 'You’ve reached the fifth layer';
  }
  function choose(k) {
    var g = GATES[s.layer];
    s.picks.push(k);
    s.flash = 1; s.flashLane = k; s.phase = 'pass'; s.wait = 0;
    hud.textContent = g.id + ' ✓ ' + g.opts[k].a;
    if (REDUCE) { pick.hidden = true; s.layer++; if (s.layer < GATES.length) ask(); else finish(); draw(); }
  }

  function step(dt) {
    s.t += dt;
    if (s.key) s.tx += s.key * 300 * dt;
    s.tx = Math.min(Math.max(s.tx, 20), W - 20);
    s.x += (s.tx - s.x) * Math.min(1, dt * 10);
    var depth = s.layer + (s.phase === 'pass' ? Math.min(1, s.wait / PASS) : 0);
    var sp = 70 * (1 - depth * 0.12);
    s.stars.forEach(function (st) { st.y += sp * st.z * dt / H; if (st.y > 1) { st.y -= 1; st.x = Math.random(); } });
    if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 1.5);
    if (s.phase === 'gate') {
      s.gy += (shipY() + GH) / TRAVEL * dt;
      if (s.gy >= shipY()) choose(laneOf(s.x));
    } else if (s.phase === 'pass') {
      s.gy += (shipY() + GH) / TRAVEL * dt * 1.6;   // 穿過去的那道門繼續往下滑出畫面
      s.wait += dt;
      if (s.wait >= PASS) { s.layer++; if (s.layer < GATES.length) ask(); else finish(); }
    }
  }

  function bg(depth) {
    var i = Math.min(DEEP.length - 2, Math.floor(depth)), f = Math.min(1, depth - i), a = DEEP[i], b = DEEP[i + 1];
    return 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(a[j] + (b[j] - a[j]) * f); }).join(',') + ')';
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  var HUE = ['111,211,227', '217,119,87', '170,140,255', '242,196,107', '226,232,240'];   // L1 青、L2 橘、L3 紫、L4 金、L5 銀白
  function drawGate(g, font) {
    var y = s.gy - GH / 2, lw = W / 3, pass = s.phase === 'pass', on = pass ? s.flashLane : laneOf(s.x);
    var col = HUE[s.layer] || HUE[0], pr = Math.max(0, Math.min(1, (s.gy + GH) / (shipY() + GH)));
    ctx.save(); ctx.textAlign = 'center';
    ctx.font = '600 11px ' + font; ctx.fillStyle = 'rgba(' + col + ',.9)';
    ctx.fillText('GATE ' + (s.layer + 1) + ' · ' + g.id + ' ' + g.name, W / 2, y - 24);
    // 光軌：門下拉出兩條淡淡的分隔線，看得出要對準哪一條
    if (!pass) {
      ctx.strokeStyle = 'rgba(' + col + ',.12)'; ctx.lineWidth = 1;
      for (var k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(k * lw, y + GH + 10); ctx.lineTo(k * lw, H); ctx.stroke(); }
    }
    g.opts.forEach(function (o, k) {
      var cx = k * lw + lw / 2, x = k * lw + 9, w = lw - 18, cy = y + GH / 2, lit = k === on, dim = pass && !lit ? 0.3 : 1;
      // 門洞：能量面＋一圈圈往外擴的漣漪（裁在門洞裡）
      ctx.save(); rr(x, y, w, GH, 10); ctx.clip();
      var gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, w * 0.75), a = (lit ? (pass ? 0.5 + s.flash * 0.4 : 0.4) : 0.14) * dim;
      gr.addColorStop(0, 'rgba(' + col + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + col + ',0.02)');
      ctx.fillStyle = gr; ctx.fillRect(x, y, w, GH);
      ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 1;
      for (var r = 0; r < 4; r++) {
        var ph = (s.t * (lit ? 0.9 : 0.35) + r / 4) % 1;
        ctx.globalAlpha = (lit ? 0.55 : 0.25) * (1 - ph) * dim;
        ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.6 * ph + 2, GH * 0.55 * ph + 1, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      // 門洞的邊：亮的那一個發光；穿過時變金色
      ctx.save(); ctx.globalAlpha = dim; rr(x, y, w, GH, 10);
      if (lit) { ctx.shadowColor = pass ? C.gold : 'rgb(' + col + ')'; ctx.shadowBlur = 12 + 4 * Math.sin(s.t * 6); }
      ctx.strokeStyle = lit && pass ? C.gold : 'rgba(' + col + ',' + (lit ? 1 : 0.5) + ')'; ctx.lineWidth = lit ? 2 : 1.2; ctx.stroke();
      ctx.shadowBlur = 0;
      // 字：底下墊一塊半透明深色，漣漪再亮也讀得到
      ctx.fillStyle = 'rgba(8,10,14,.45)'; rr(cx - w * 0.42, cy - 15, w * 0.84, 34, 6); ctx.fill();
      ctx.fillStyle = C.ink; ctx.font = '600 ' + (W < 340 ? 13 : 14) + 'px ' + font; ctx.fillText(o.a, cx, cy - 1);
      ctx.fillStyle = 'rgba(236,236,234,.72)'; ctx.font = '11px ' + font; ctx.fillText(o.b, cx, cy + 14);
      ctx.restore();
    });
    // 門樑與立柱
    ctx.fillStyle = '#2b323b'; ctx.fillRect(0, y - 11, W, 5); ctx.fillRect(0, y + GH + 6, W, 5);
    ctx.fillStyle = 'rgba(' + col + ',.35)'; ctx.fillRect(0, y - 6, W, 1); ctx.fillRect(0, y + GH + 6, W, 1);
    for (var p = 0; p <= 3; p++) {
      var px = Math.min(W - 5, Math.max(5, p * lw));
      ctx.fillStyle = '#3a434e'; ctx.fillRect(px - 4, y - 15, 8, GH + 30);
      ctx.fillStyle = '#4b5562'; ctx.fillRect(px - 4, y - 15, 2, GH + 30);
      ctx.fillStyle = 'rgba(' + col + ',' + (0.55 + 0.45 * Math.sin(s.t * 4 + p)) + ')';
      ctx.fillRect(px - 2, y - 13, 4, 4); ctx.fillRect(px - 2, y + GH + 10, 4, 4);
    }
    // 門頂九顆燈號：星門越近亮越多，穿過時全亮
    for (var i = 0; i < 9; i++) {
      var vx = W * (i + 0.5) / 9, lt = pass || i < Math.round(pr * 9);
      ctx.fillStyle = lt ? 'rgb(' + col + ')' : 'rgba(255,255,255,.14)';
      if (lt) { ctx.shadowColor = 'rgb(' + col + ')'; ctx.shadowBlur = 6; }
      ctx.beginPath(); ctx.moveTo(vx - 5, y - 11); ctx.lineTo(vx + 5, y - 11); ctx.lineTo(vx, y - 4); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
    }
    // 穿過：金色衝擊波
    if (pass && s.flash > 0) {
      var R = (1 - s.flash) * W * 0.75 + 10;
      ctx.strokeStyle = 'rgba(242,196,107,' + s.flash + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(laneX(s.flashLane), y + GH / 2, R, R * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    var depth = s.layer + (s.phase === 'pass' ? Math.min(1, s.wait / PASS) : 0);
    ctx.fillStyle = bg(Math.min(depth, 5)); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.star;
    s.stars.forEach(function (st) { ctx.globalAlpha = 0.3 + st.z * 0.5; ctx.fillRect(st.x * W, st.y * H, st.z > 0.7 ? 1.6 : 1, st.z > 0.7 ? 1.6 : 1); });
    ctx.globalAlpha = 1;
    var font = getComputedStyle(document.body).fontFamily;

    // 左上角的深度計：五個點，走過的實心
    for (var i = 0; i < 5; i++) {
      ctx.strokeStyle = C.data; ctx.fillStyle = C.data; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(16, 18 + i * 16, 4, 0, Math.PI * 2);
      if (i < s.picks.length) ctx.fill(); else ctx.stroke();
    }

    // 星門（2026-12-04 Robert：「星際之門可以做得帥氣一點」）：上下兩條門樑、四根立柱，三個門洞裡是往外擴的能量漣漪。
    //   門頂九顆燈號隨星門靠近一顆一顆亮起；船所在的門洞亮、漣漪轉得快；穿過時爆出一圈金色衝擊波。每一層一種顏色。
    var g = GATES[s.layer];
    if (g && s.gy > -GH - 40 && s.gy < H + GH + 40) drawGate(g, font);

    // 星羽號：素材是機頭朝右的側視圖，轉 90 度讓機頭朝上（同 38 光年航程）
    var sy = shipY();
    ctx.save(); ctx.translate(s.x, sy); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#bfe0ff'; ctx.globalAlpha = 0.75;
    var f = 8 + Math.random() * 5;
    ctx.fillRect(-32 - f, -5, f, 2.4); ctx.fillRect(-32 - f * 0.8, 1.5, f * 0.8, 2.4);
    ctx.globalAlpha = 1;
    if (SHIP.complete && SHIP.naturalWidth) ctx.drawImage(SHIP, -32, -8.5, 64, 17);
    ctx.restore();
  }

  function loop(ts) {
    raf = 0;
    if (!s || s.done || s.paused) return;
    var dt = s.last ? Math.min((ts - s.last) / 1000, 0.05) : 0;
    s.last = ts;
    step(dt);
    if (!s.done) { draw(); raf = requestAnimationFrame(loop); }
  }
  function setPause(p) {
    if (!s || s.done || REDUCE) return;
    s.paused = p; s.last = 0;
    pauseBtn.textContent = p ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(p));
    if (p) hud.textContent += ' · paused'; else { setHud(); if (!raf) raf = requestAnimationFrame(loop); }
  }

  // ===== 抵達：每一層帶走一篇 =====
  // 文章網址在 finder-data.js 裡是相對於「全部傳訊」頁（../slug/），這裡要再往上一層（和 38 光年航程同一層）
  function href(d) { return /^\.\.\//.test(d.u) ? '../../' + d.u.slice(3) : d.u; }
  function isExt(d) { return !/^\.\.\//.test(d.u); }
  function route() {
    var F = window.LSA_FINDER, byCode = {}, used = {}, out = [];
    F.docs.forEach(function (d, i) { byCode[d.c] = i; });
    s.picks.forEach(function (k, n) {
      var o = GATES[n].opts[k], id = -1;
      o.docs.some(function (c) { var i = byCode[c]; if (i != null && !used[i]) { id = i; return true; } return false; });
      if (id < 0 && window.LSAFind) window.LSAFind.search(o.a + ' ' + o.b).ids.some(function (i) { if (!used[i]) { id = i; return true; } return false; });
      if (id >= 0) used[id] = 1;
      out.push({ g: GATES[n], o: o, id: id });
    });
    return out;
  }
  function finish() {
    s.done = true; flying(false);
    var r = route(), F = window.LSA_FINDER;
    var items = r.map(function (x) {
      var d = x.id >= 0 ? F.docs[x.id] : null;
      return '<li><span class="log">' + esc(x.g.id + ' ' + x.g.name) + '</span><b>' + esc(x.o.a + ' (' + x.o.b + ')') + '</b>' +
        (d ? '<a href="' + esc(href(d)) + '"' + (isExt(d) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(d.t) + '</a>' +
          '<span class="gates-src log">' + esc(d.d) + ' · ' + esc(d.r) + (isExt(d) ? ' · Vocus' : ' · Read here') + '</span>' +
          (d.m ? '<span class="voy-mood">Good for: ' + esc(d.m) + '</span>' : '') : '') + '</li>';
    }).join('');
    result.innerHTML = '<p class="log">ARRIVED · L5</p><h2 tabindex="-1">Your five-layer route</h2>' +
      // 抵達時座艙長子琦本人出來說結尾那句（圖：制服形象照）
      '<div class="gates-end"><img src="' + esc(root.getAttribute('data-end')) + '" width="600" height="800" alt="AI-generated character still: cabin manager Ginni in a white uniform, standing by a window full of stars.">' +
      '<p><span class="voy-who">Cabin Manager Ginni</span>We’re here, the fifth layer. Look back: you’ve just walked down, one layer after another~ I’ve matched a piece to each layer. Take them with you.</p></div>' +
      '<ol class="gates-route">' + items + '</ol>' +
      '<div class="actions"><button type="button" class="btn primary gates-copy">Copy this list</button><button type="button" class="btn gates-again">Go through again</button></div>' +
      '<p class="voy-note gates-copy-msg" role="status"></p>' +
      // 五層除錯練習的入口：機長雙宇（制服形象照）陪著
      '<a class="gates-next" href="../five-layers/en.html"><img src="' + esc(root.getAttribute('data-next')) + '" width="600" height="800" alt="" loading="lazy">' +
      '<span><span class="voy-who">Captain Julian</span>Want to write it down and take it slowly, layer by layer? <b>Five-layer debugging →</b></span></a>' +
      '<p class="voy-note">The pieces are matched to the light rails you chose, not to what you have in mind. To search with a sentence, use “Find 3” on the <a href="../../archive/en.html">all-transmissions</a> page.</p>';
    stage.hidden = true; result.hidden = false;
    result.querySelector('.gates-again').addEventListener('click', again);
    result.querySelector('.gates-copy').addEventListener('click', function () { copy(r); });
    result.scrollIntoView({ block: 'start' }); result.querySelector('h2').focus({ preventScroll: true });
  }
  function copy(r) {
    var F = window.LSA_FINDER, lines = ['Five Star Gates | My five-layer route', ''];
    r.forEach(function (x) {
      lines.push(x.g.id + ' ' + x.g.name + ': ' + x.o.a + ' (' + x.o.b + ')');
      if (x.id >= 0) { var d = F.docs[x.id]; lines.push('  ' + d.t); lines.push('  ' + new URL(href(d), location.href).href); }
      lines.push('');
    });
    var msg = result.querySelector('.gates-copy-msg'), text = lines.join('\n').trim();
    var done = function () { msg.textContent = 'Copied. Paste it into your notes or send it to yourself.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { msg.textContent = 'This browser doesn’t let pages copy text. Please press and hold, or select the list above.'; });
    else msg.textContent = 'This browser doesn’t let pages copy text. Please press and hold, or select the list above.';
  }
  function again() {
    result.hidden = true; go();
  }
  function go() {
    form.hidden = true; stage.hidden = false; flying(true);
    resize(); start(); resize();
    stage.scrollIntoView({ block: 'start' });
    cv.focus({ preventScroll: true });
    pauseBtn.hidden = REDUCE;
    draw();
    if (!REDUCE && !raf) raf = requestAnimationFrame(loop);
  }

  // ===== 操作 =====
  form.querySelector('.btn').addEventListener('click', go);
  pauseBtn.addEventListener('click', function () { setPause(!s.paused); });
  pick.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-k]');
    if (b && s && !s.done && s.phase === 'gate') choose(+b.getAttribute('data-k'));
  });
  var drag = null;
  cv.addEventListener('pointerdown', function (ev) {
    if (!s || s.done) return;
    if (ev.pointerType === 'mouse') { s.tx = ev.clientX - cv.getBoundingClientRect().left; return; }
    drag = { id: ev.pointerId, px: ev.clientX, sx: s.tx };
    cv.setPointerCapture && cv.setPointerCapture(ev.pointerId);
  });
  cv.addEventListener('pointermove', function (ev) {
    if (!s || s.done) return;
    if (ev.pointerType === 'mouse') { s.tx = ev.clientX - cv.getBoundingClientRect().left; return; }
    if (drag && drag.id === ev.pointerId) { s.tx = drag.sx + (ev.clientX - drag.px) * 1.3; ev.preventDefault(); }
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function (ev) { if (drag && drag.id === ev.pointerId) drag = null; }); });
  document.addEventListener('keydown', function (ev) {
    if (!s || s.done || stage.hidden) return;
    var k = ev.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { s.key = -1; ev.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { s.key = 1; ev.preventDefault(); }
    else if (k === ' ' && !REDUCE) { setPause(!s.paused); ev.preventDefault(); }
    else if (k === '1' || k === '2' || k === '3') {
      var n = +k - 1;
      if (REDUCE) { if (s.phase === 'gate') choose(n); } else s.tx = laneX(n);
    }
  });
  document.addEventListener('keyup', function (ev) {
    if (!s) return;
    if ((ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') && s.key < 0) s.key = 0;
    if ((ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') && s.key > 0) s.key = 0;
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && s && !s.done && !s.paused) setPause(true); });
  // 手機網址列伸縮也會觸發 resize：寬度沒變就不重排，免得畫面一直跳
  window.addEventListener('resize', function () { if (s && !s.done && !stage.hidden && window.innerWidth !== lastW) resize(); });

  window.__g = { go: go, s: function () { return s; }, step: step, draw: draw };   // 給無頭 Chrome 自動測試用
})();
