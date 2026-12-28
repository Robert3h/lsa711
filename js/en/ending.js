// 全部讀完的結局（2026-12-25）：照讀者自己讀的順序，把星星一顆一顆飛一遍，最後換讀者傳訊。
// 由 js/reading.js 呼叫 LSA_END(星星清單, 星系, 完成日, 播完要做的事)；清單已照讀的先後排好。沒有聲音，不送出任何資料。
// 子琦的台詞是主持；雙宇只說 Robert 文章裡的原句，附出處。
(function () {
  var COL = { A: '#ececea', B: '#6fd3e3', C: '#eb9474' }, calm = matchMedia('(prefers-reduced-motion: reduce)');
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  function sprite(c, dim) {                                          // 光暈先畫好一張，播放時重複貼，手機才不會卡
    var s = document.createElement('canvas'), g = s.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    s.width = s.height = 128; r.addColorStop(0, c + (dim ? '99' : 'cc')); r.addColorStop(.3, c + (dim ? '2a' : '48')); r.addColorStop(1, c + '00');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return s;
  }
  function crew(who, img) {
    var row = el('div', 'end-crew'), i = el('img'), box = el('div');
    i.src = '../../assets/lab/avatar-' + img + '.jpg'; i.width = i.height = 48; i.alt = '';
    box.appendChild(el('p', 'log', who)); row.appendChild(i); row.appendChild(box); return [row, box];
  }
  function days(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1; }

  window.LSA_END = function (list, gals, date, finish, keep) {
    var box = el('dialog', 'end');
    if (!box.showModal || !list.length || document.querySelector('.end')) return false;
    var n = list.length, one = list[0], fin = list[n - 1], cv = el('canvas', 'end-sky'), g = cv.getContext('2d');
    var cap = el('div', 'end-cap'), num = el('p', 'log'), line = el('p', 'end-line'), skip = el('button', 'end-skip', 'Skip →'), shut = el('button', 'end-shut', '✕ Close');
    skip.type = shut.type = 'button'; box.setAttribute('aria-label', 'Your route: everything read'); cv.setAttribute('aria-hidden', 'true');
    cap.appendChild(num); cap.appendChild(line);
    [cv, cap, skip, shut].forEach(function (x) { box.appendChild(x); });
    document.body.appendChild(box); document.documentElement.classList.add('has-end'); box.showModal(); skip.focus({ preventScroll: true });

    // 每一顆抵達的時間：頭三顆和最後三顆慢慢飛，中間加速，總長約 16 秒
    var at = [], t = 1.6, mid = Math.min(.5, 9 / Math.max(1, n - 6));
    list.forEach(function (s, i) { if (i) t += i < 4 ? [1.3, .9, .6][i - 1] : i > n - 4 ? [.6, .9, 1.4][i - n + 3] : mid; at.push(t); });
    var end = t, glow = { A: sprite(COL.A, true), B: sprite(COL.B), C: sprite(COL.C) };
    var star = new Path2D('M0-44C3-12 12-3 44 0 12 3 3 12 0 44-3 12-12 3-44 0-12-3-3-12 0-44z');
    var W, H, k, ox, oy, up, P;
    function fit() {                                            // 直拿的手機把整張星海圖轉直，星星才夠大
      var d = Math.min(2, devicePixelRatio || 1);
      W = innerWidth; H = innerHeight; up = H > W; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
      var uw = up ? 1000 : 1600, uh = up ? 1600 : 1000; k = Math.min(W / uw, (H - 150) / uh);
      ox = (W - uw * k) / 2; oy = Math.max(0, (H - 110 - uh * k) / 2); P = list.map(put);
    }
    function put(s) { return up ? [ox + s.y * k, oy + s.x * k] : [ox + s.x * k, oy + s.y * k]; }
    function arc(a, b, p) {                                     // 像航線圖一樣微微彎的弧線，p＝飛到哪裡
      var cx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * .16, cy = (a[1] + b[1]) / 2 - (b[0] - a[0]) * .16;
      var mx = a[0] + (cx - a[0]) * p, my = a[1] + (cy - a[1]) * p, nx = cx + (b[0] - cx) * p, ny = cy + (b[1] - cy) * p;
      var x = mx + (nx - mx) * p, y = my + (ny - my) * p;
      g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my, x, y); g.stroke(); return [x, y];
    }
    function draw(t) {
      var big = up ? Math.max(.42, k) : Math.max(.3, k), i, a, p, s, c, head;
      g.clearRect(0, 0, W, H); g.lineCap = 'round';
      var all = Math.max(0, Math.min(1, (t - end - .3) / 1.2));  // 全亮之後：航線退後，星系的名字出來
      for (i = 0; i < n; i++) {
        c = P[i]; g.globalAlpha = .28; g.fillStyle = '#a2a6aa'; g.beginPath(); g.arc(c[0], c[1], 1.4, 0, 7); g.fill();
        if (!i) continue;
        a = at[i] - at[i - 1]; p = (t - at[i - 1]) / a;
        if (p <= 0) continue;
        g.strokeStyle = COL.B; g.lineWidth = 1.1; g.globalAlpha = .13 + .6 * Math.exp(-Math.max(0, t - at[i]) / .9) * (1 - all);
        p = Math.min(1, p); head = arc(P[i - 1], c, p < 1 ? p * p * (3 - 2 * p) : 1);
        if (p < 1) { g.globalAlpha = 1; g.drawImage(glow.B, head[0] - 15, head[1] - 15, 30, 30); g.fillStyle = '#fff'; g.beginPath(); g.arc(head[0], head[1], 2.2, 0, 7); g.fill(); }
      }
      g.globalCompositeOperation = 'lighter';
      for (i = 0; i < n; i++) {
        a = t - at[i]; if (a < 0) continue;
        s = list[i]; c = P[i]; p = 1 + 1.7 * Math.exp(-a / .35) + .12 * Math.sin(t * 1.7 + i * 2.4);
        var r = ({ A: 46, B: 60, C: 72 })[s.r] * big * p, z = ({ A: .24, B: .36, C: .44 })[s.r] * big * (1 + .8 * Math.exp(-a / .35));
        // 最後一顆亮起時，一圈光從那顆往外推過整片星海
        var w = (t - end) * 620 * k - Math.hypot(c[0] - P[n - 1][0], c[1] - P[n - 1][1]), hit = t > end ? Math.exp(-Math.pow(w / 60, 2)) : 0;
        r *= 1 + hit * .9; g.globalAlpha = Math.min(1, .8 + hit); g.drawImage(glow[s.r], c[0] - r, c[1] - r, r * 2, r * 2);
        g.save(); g.globalAlpha = 1; g.translate(c[0], c[1]); g.scale(z, z); g.fillStyle = COL[s.r]; g.fill(star); g.restore();
      }
      g.globalCompositeOperation = 'source-over';
      if (all && !over) {
        g.globalAlpha = all; g.fillStyle = '#ececea'; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#0f1113'; g.lineWidth = 5;
        g.font = '700 ' + Math.max(13, 24 * k) + 'px ' + getComputedStyle(document.body).fontFamily;
        Object.keys(gals).forEach(function (q) { var o = gals[q], c = put({ x: o.cx, y: o.cy }), y = c[1] + 172 * k; g.strokeText(o.zh, c[0], y); g.fillText(o.zh, c[0], y); });
      }
    }

    var now = 0, prev = 0, shown = -2, raf = 0, over = false;
    function caption(t) {
      var i = -1; while (i + 1 < n && at[i + 1] <= t) i++;
      if (t > end + 1.5) i = n;
      if (i === shown) return; shown = i;
      if (i < 0) { num.textContent = 'Cabin Manager · Ginni'; line.textContent = 'Dear passenger, please look out of the window. This is the route you have flown.'; return; }
      if (i === n) { num.textContent = n + '/' + n; line.textContent = Object.keys(gals).length + ' galaxies, all of them lit.'; return; }
      num.textContent = (i + 1) + '/' + n + ' · ' + list[i].d;
      if (!i) line.textContent = 'Your first star, “' + one.t + '”';
      else if (i === n - 1) line.textContent = 'The last one, “' + fin.t + '”';
      else if (i < 3 || i > n - 4) line.textContent = ' “' + list[i].t + '”';
      else line.textContent = '';                                // 中間飛得快，標題來不及讀，只跳數字
    }
    function tick(ms) {
      now += Math.min(.1, prev ? (ms - prev) / 1000 : 0); prev = ms;   // 切到別的分頁時停住，回來接著播
      caption(now); draw(now);
      if (!over && now > end + 4.6) letter(false);
      raf = requestAnimationFrame(tick);
    }

    function letter(quick) {
      if (over) return; over = true;
      if (now < end + 2) now = end + 2;
      box.classList.add('is-over'); if (quick) box.classList.add('is-quick');
      cap.remove(); skip.remove();
      var L = el('div', 'end-letter'), d = days(one.d, fin.d), c, q, row;
      L.appendChild(el('p', 'log', '[ ' + n + '/' + n + ' received // ' + date + ' ]'));
      L.appendChild(el('h2', '', 'The whole sea of stars is lit'));
      c = crew('Cabin Manager · Ginni', 'ginni');
      c[1].appendChild(el('p', '', d > 1 ? 'From the first star to the last, you flew for ' + d + ' days. Honestly, I never thought anyone would really fly all of it.' : 'In a single day you flew through all ' + n + ' stars. Did you fasten your seatbelt properly?'));
      L.appendChild(c[0]);
      c = crew('Captain · Julian', 'julian');
      [['What I care about is whether, after reading, something inside you lights up.', 'LSA_005'], ['Thank you for walking this far with me, in words or by reading.', 'Life notes, 2026-07-08']].forEach(function (x) {
        q = el('blockquote', '', '“' + x[0].replace('/', '⁠/⁠') + '”'); q.appendChild(el('cite', 'log', '— from ' + x[1])); c[1].appendChild(q);
      });
      L.appendChild(c[0]);
      c = crew('Cabin Manager · Ginni', 'ginni'); c[0].classList.add('end-turn');
      c[1].appendChild(el('p', '', n + ' transmissions, and you received them all. The next one is yours.'));
      row = el('p', 'end-go');
      [['Send us a message →', '../../en/contact/index.html', 'btn primary'], ['Back to your first star →', one.h, 'btn']].forEach(function (x) { var a = el('a', x[2], x[0]); a.href = x[1]; row.appendChild(a); });
      q = el('button', 'end-re', 'Fly again'); q.type = 'button'; q.addEventListener('click', function () { stop(); window.LSA_END(list, gals, date, null, keep); }); row.appendChild(q);
      if (keep) { q = el('button', 'btn', 'Download the commemorative star map'); q.type = 'button'; q.addEventListener('click', keep); row.insertBefore(q, row.lastChild); }
      c[1].appendChild(row); L.appendChild(c[0]); box.appendChild(L); box.scrollTop = 0; shut.focus({ preventScroll: true });
      if (finish) { finish(); finish = null; }
    }
    function stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); document.documentElement.classList.remove('has-end'); if (box.open) box.close(); box.remove(); }
    function size() { fit(); draw(now); }
    skip.addEventListener('click', function () { letter(true); });
    shut.addEventListener('click', function () { if (finish) finish(); stop(); });
    box.addEventListener('cancel', function (e) { e.preventDefault(); if (finish) finish(); stop(); });
    addEventListener('resize', size); fit();
    if (calm.matches) { now = end + 3; letter(true); draw(now); }   // 系統設定「減少動態」：不播動畫，直接看結局
    else raf = requestAnimationFrame(tick);
    return true;
  };
})();
