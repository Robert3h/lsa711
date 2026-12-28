// 紀念圖（2026-12-26 Robert：護照集滿章、星海圖亮起來，可以下載 PNG 紀念）：隨時能下載，集滿換燙金紀念版。
// 由 js/reading.js、js/ending.js 呼叫 LSA_KEEP.map(…)、LSA_KEEP.stamps(…)，js/suitcase.js 呼叫 LSA_KEEP.suitcase(…)。圖在讀者自己的裝置上畫，不送出任何資料。
// 直式 4:5，1080×1350 畫兩倍大（2160×2700）。存檔方式和登機證（js/voyage.js）一樣：iPhone 走分享面板、其他直接下載。
(function () {
  var _ = window.LSA_SAY;                                                   // 外語頁的字（js/site.js、js/lang-xx.js）
  var W = 1080, H = 1350, Z = 2, SITE = 'robert3h.github.io/lsa711';
  var COL = { A: '#ececea', B: '#6fd3e3', C: '#eb9474' }, STAR = 'M0-44C3-12 12-3 44 0 12 3 3 12 0 44-3 12-12 3-44 0-12-3-3-12 0-44z';
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function font(size, bold, log) {
    var s = getComputedStyle(document.documentElement), f = s.getPropertyValue(log ? '--font-log' : '--font-body').trim() || 'sans-serif';
    return (bold ? '700 ' : '400 ') + size + 'px ' + f;
  }
  function sheet(bg) {
    var c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = W * Z; c.height = H * Z; g.scale(Z, Z); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; return [c, g];
  }
  function foil(g) {                                                  // 燙金：明暗交錯的斜向漸層
    var f = g.createLinearGradient(0, 0, W, H);
    [[0, '#b98a3c'], [.18, '#f7e6b2'], [.34, '#c99a48'], [.52, '#fbf0c8'], [.7, '#bd8d3e'], [.86, '#f3dc9c'], [1, '#b98a3c']].forEach(function (s) { f.addColorStop(s[0], s[1]); });
    return f;
  }
  function put(g, s, x, y, size, color, o) {
    o = o || {}; g.font = font(size, o.bold, o.log); g.fillStyle = color; g.textAlign = o.align || 'left'; g.fillText(s, x, y); return g.measureText(s).width;
  }
  function star(g, x, y, z, color) { g.save(); g.translate(x, y); g.scale(z, z); g.fillStyle = color; g.fill(new Path2D(STAR)); g.restore(); }
  function frame(g, color, gold) {
    g.strokeStyle = color; g.lineWidth = gold ? 5 : 2; g.strokeRect(30, 30, W - 60, H - 60);
    if (!gold) return;
    g.lineWidth = 1.5; g.strokeRect(44, 44, W - 88, H - 88);
    [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]].forEach(function (p) { g.save(); g.fillStyle = g.canvas.bg; g.beginPath(); g.arc(p[0], p[1], 24, 0, 7); g.fill(); g.restore(); star(g, p[0], p[1], .5, color); });
  }
  // 標題折成最多兩行：先找標點，再找詞和詞的中間，人名和詞不拆開；表情符號和旗子拿掉（各家手機畫出來不一樣）
  function lines(g, title, width) {
    var t = '〈' + title.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim() + '〉';
    var fits = function (x) { return g.measureText(x).width <= width; }, END = /[，。、：；？！｜／」』）\s]/, BAD = /[，。、：；？！｜／」』〉）]/;
    if (fits(t)) return [t];
    var full = 0, cut = 0, i, ends = [], at = 0; while (fits(t.slice(0, full + 1))) full++;
    if (window.Intl && Intl.Segmenter) Array.from(new Intl.Segmenter('zh-Hant', { granularity: 'word' }).segment(t)).forEach(function (w) { at += w.segment.length; ends.push(at); });
    var ok = function (i) { return !BAD.test(t.slice(i).trim()[0]) && !/[「『（〈［]\s*$/.test(t.slice(0, i)); };   // 收尾的標點不放行首，開頭的引號不留行尾
    var word = function (i) { return ends.length ? ends.indexOf(i) >= 0 : !/\w\w/.test(t.slice(i - 1, i + 1)); };
    var find = function (test) { for (i = full; i > 1 && !cut; i--) if (ok(i) && test(i)) cut = i; };
    find(function (i) { return END.test(t[i - 1]) && fits(t.slice(i).trim()); });          // 標點後面換行，而且第二行放得下
    find(function (i) { return word(i) && fits(t.slice(i).trim()); });                      // 詞和詞中間換行，第二行放得下
    find(function (i) { return END.test(t[i - 1]) && i > full * .6; });                     // 兩行放不下的長標題
    find(word); cut = cut || full;
    var one = t.slice(0, cut).trim(), two = t.slice(cut).trim();
    if (!fits(two)) { two = two.slice(0, -1); while (!fits(two + '……〉')) two = two.slice(0, -1); two = two.replace(/[，。、：；\s]+$/, '') + '……〉'; }
    return [one, two];
  }
  function foot(g, ink, line, right) {
    g.strokeStyle = line; g.lineWidth = 1.5; g.beginPath(); g.moveTo(80, 1258); g.lineTo(W - 80, 1258); g.stroke();
    put(g, SITE, 80, 1294, 22, ink, { log: 1 }); put(g, right, W - 80, 1294, 22, ink, { log: 1, align: 'right' });
  }

  // ---------- 星海圖 ----------
  // o = { stars: [{ x, y, r, t, d }] 照讀的順序, dim: 還沒讀的, gals, total, gold: 完成日或 null }
  function drawMap(o) {
    var a = sheet('#0f1113'), c = a[0], g = a[1], gold = !!o.gold, F = gold ? foil(g) : COL.B, n = o.stars.length, i;
    c.bg = '#0f1113';
    var X = function (s) { return 60 + s.x * .6; }, Y = function (s) { return 246 + (s.y - 60) * .75; };   // 直的多拉長一些，星系剛好是圓的
    var seed = 711, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#a2a6aa';
    for (i = 0; i < 300; i++) { g.globalAlpha = .1 + rnd() * .3; g.beginPath(); g.arc(rnd() * W, rnd() * H, .6 + rnd() * .9, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    frame(g, gold ? F : '#3b4046', gold);
    put(g, 'LSA-711 STAR CHART', 80, 108, 24, gold ? F : COL.B, { log: 1 });
    put(g, gold ? o.gold : today(), W - 80, 108, 24, gold ? F : '#a2a6aa', { log: 1, align: 'right' });
    put(g, gold ? _('星海全亮') : _('我的星海圖'), 78, 182, 62, gold ? F : '#ececea', { bold: 1 });
    if (gold) put(g, _('紀念版'), W - 80, 178, 32, F, { bold: 1, align: 'right' });

    Object.keys(o.gals).forEach(function (k) {
      var q = o.gals[k], x = X({ x: q.cx }), y = Y({ y: q.cy });
      g.setLineDash([3, 7]); g.strokeStyle = gold ? '#8d7440' : '#3b4046'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 108, 0, 7); g.stroke(); g.setLineDash([]);
    });
    if (gold) {                                                     // 讀者自己的航線：照讀的順序連起來
      g.strokeStyle = '#d9b56a'; g.lineWidth = 1.2; g.globalAlpha = .34;
      for (i = 1; i < n; i++) {
        var p = o.stars[i - 1], q = o.stars[i], x0 = X(p), y0 = Y(p), x1 = X(q), y1 = Y(q);
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (y1 - y0) * .16, (y0 + y1) / 2 - (x1 - x0) * .16, x1, y1); g.stroke();
      }
      g.globalAlpha = 1;
    }
    o.dim.forEach(function (s) { g.globalAlpha = .45; g.fillStyle = '#a2a6aa'; g.beginPath(); g.arc(X(s), Y(s), { A: 2.4, B: 3.4, C: 4 }[s.r], 0, 7); g.fill(); });
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    o.stars.forEach(function (s) {
      var r = { A: 24, B: 32, C: 38 }[s.r], x = X(s), y = Y(s), h = g.createRadialGradient(x, y, 0, x, y, r);
      h.addColorStop(0, COL[s.r] + (s.r === 'A' ? '88' : 'bb')); h.addColorStop(.35, COL[s.r] + '38'); h.addColorStop(1, COL[s.r] + '00');
      g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2);
    });
    g.globalCompositeOperation = 'source-over';
    o.stars.forEach(function (s) { star(g, X(s), Y(s), { A: .23, B: .32, C: .38 }[s.r], COL[s.r]); });   // 星星另外畫在光暈上面，顏色才不會疊到發白
    Object.keys(o.gals).forEach(function (k) {                      // 名字最後畫，加深色描邊，才不會被星星蓋住
      var q = o.gals[k], up = k === 'self', y = Y({ y: q.cy }) + (up ? -120 : 138);
      g.font = font(23, 1); g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#0f1113'; g.strokeText(q.zh, X({ x: q.cx }), y); g.fillStyle = gold ? '#ecd9a6' : '#c9ccce'; g.fillText(q.zh, X({ x: q.cx }), y);
    });
    if (gold) [[o.stars[0], '1'], [o.stars[n - 1], String(n)]].forEach(function (m) {
      var x = X(m[0]), y = Y(m[0]), spot = [[0, -30], [0, 44], [34, 7], [-34, 7]].map(function (v) {   // 號碼放在旁邊最空的那一側
        return [Math.min.apply(null, o.stars.map(function (s) { return s === m[0] ? 1e3 : Math.hypot(X(s) - x - v[0], Y(s) - y - v[1] + 7); })), v];
      }).sort(function (a, b) { return b[0] - a[0]; })[0][1];
      g.strokeStyle = '#fbf0c8'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 21, 0, 7); g.stroke();
      g.font = font(20, 1, 1); g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#0f1113'; g.strokeText(m[1], x + spot[0], y + spot[1]); g.fillStyle = '#fbf0c8'; g.fillText(m[1], x + spot[0], y + spot[1]);
    });

    var row = function (label, s, y, w, x) {
      put(g, label + ' · ' + s.d, x, y, 22, gold ? '#d9b56a' : COL.B, { log: 1 });
      g.font = font(28, 1); lines(g, s.t, w).forEach(function (l, j) { put(g, l, x - (j ? 0 : 12), y + 40 + j * 38, 28, '#ececea', { bold: 1 }); });
    };
    var w = put(g, String(n), 78, 1160, 118, gold ? F : '#ececea', { bold: 1 });
    put(g, _('／') + (gold ? n : o.total), 78 + w, 1160, 44, gold ? F : '#a2a6aa', { bold: 1 });
    put(g, _('顆星，為我亮著'), 82, 1212, 26, '#a2a6aa');
    if (gold) { row(_('第一顆'), o.stars[0], 1024, 580, 420); row(_('最後一顆'), o.stars[n - 1], 1146, 580, 420); }
    else row(_('最近點亮'), o.stars[n - 1], 1086, 580, 420);
    foot(g, gold ? '#d9b56a' : '#a2a6aa', gold ? '#8d7440' : '#3b4046', 'LSA-711');
    return Promise.resolve(c);
  }

  // ---------- 護照蓋章頁 ----------
  // list = [{ k, n, have, need, on, d, svg }]；me = { name, photo }：讀者填了名字或照片，就排成有資料頁的「我的星際護照」（2026-12-26 Robert：「讀者總不會想要下載我的照片吧」）
  function drawStamps(list, me) {
    var got = list.filter(function (s) { return s.on; }).length, gold = got === list.length, bg = gold ? '#15212e' : '#f4efe4';
    var a = sheet(bg), c = a[0], g = a[1], F = gold ? foil(g) : '#1b1c1e', mute = gold ? '#c3ad7a' : '#6d6250';
    var own = !!(me && (me.name || me.photo)), tone = { a: '#55606b', lab: '#5a48c8', entry: '#c0392b', people: '#c0392b', crew: '#b3502d', mind: '#5a48c8', all: '#8a6420' }, tilt = [-6, 4, -4, 5, -5, -6, 7, -5, 4, -3, 0], SQ = { a: 1, b: 1, crew: 1, lab: 1 };   // 艙房方章，其他圓章
    c.bg = bg; g.strokeStyle = gold ? 'rgba(217,181,106,.09)' : 'rgba(150,120,60,.13)'; g.lineWidth = 1;
    for (var i = 0; i < 34; i++) { g.beginPath(); for (var x = 0; x <= W; x += 12) g.lineTo(x, i * 42 + Math.sin(x / 90 + i * .6) * 14); g.stroke(); }   // 護照紙的波紋
    frame(g, gold ? F : '#b59a63', gold);
    put(g, 'LSA-711 PASSPORT', 80, 108, 24, gold ? F : mute, { log: 1 });
    put(g, today(), W - 80, 108, 24, gold ? F : mute, { log: 1, align: 'right' });
    put(g, own ? _('星際護照') : gold ? _('入境章，集滿了') : _('我的入境章'), 78, 186, 62, F, { bold: 1 });
    if (own) holder(g, me, list, gold, F, mute);
    if (gold) put(g, _('紀念版'), W - 80, 182, 32, F, { bold: 1, align: 'right' });
    var icons = list.map(function (s) {
      var col = gold ? '#f0d797' : s.on ? tone[s.k] || '#0e6e80' : '#7d7463';
      return new Promise(function (ok) {
        var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); };
        im.src = 'data:image/svg+xml,' + encodeURIComponent(s.svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" ').replace(/currentColor|var\(--accent\)/g, col));
      });
    });
    return Promise.all(icons).then(function (ims) {
      list.forEach(function (s, i) {
        var x = own ? 192 + i % 4 * 232 + (i > 7 ? 116 : 0) : 220 + i % 3 * 320, y = own ? 730 + Math.floor(i / 4) * 176 : 344 + Math.floor(i / 3) * 236, q0 = own ? .64 : .84,   // 11 枚章：自己的版本排 4、4、3，一般版 3 欄，最後一格放總數
          col = gold ? F : s.on ? tone[s.k] || '#0e6e80' : '#7d7463', R = 128;
        g.save(); g.translate(x, y); g.scale(q0, q0); if (s.on) g.rotate(tilt[i] * Math.PI / 180);
        g.strokeStyle = col; g.lineWidth = s.on ? 6 : 2.5; if (!s.on) g.setLineDash([8, 9]);
        var shape = function (r) { g.beginPath(); if (SQ[s.k]) { var q = r * .93; g.moveTo(-q + 30, -q); g.arcTo(q, -q, q, q, 30); g.arcTo(q, q, -q, q, 30); g.arcTo(-q, q, -q, -q, 30); g.arcTo(-q, -q, q, -q, 30); g.closePath(); } else g.arc(0, 0, r, 0, 7); };
        shape(R);
        if (s.on) { g.save(); g.globalAlpha = gold ? .1 : .08; g.fillStyle = gold ? '#f0d797' : col; g.fill(); g.restore(); }
        g.stroke(); g.setLineDash([]);
        if (s.on) { g.lineWidth = 1.8; shape(R - 11); g.stroke(); }
        if (ims[i]) g.drawImage(ims[i], -28, -84, 56, 56);
        var ls = [s.n], z = 36; g.font = font(z, 1);
        if (window.LSA_T && g.measureText(s.n).width > 206 && s.n.indexOf(' ') > 0) {                           // 外語的名字比較長：從最靠近中間的空格分成兩行，字才不會太小
          var mid = s.n.length / 2, at = s.n.indexOf(' '); for (var q = at; q > 0; q = s.n.indexOf(' ', q + 1)) if (Math.abs(q - mid) < Math.abs(at - mid)) at = q;
          ls = [s.n.slice(0, at), s.n.slice(at + 1)]; z = 31;
        }
        ls.forEach(function (l) { while (g.font = font(z, 1), g.measureText(l).width > 206) z--; });              // 章變小了，字盡量放大到剛好放得下
        ls.forEach(function (l, j) { put(g, l, 0, ls.length > 1 ? 2 + j * 30 : 16, z, gold ? '#fbf0c8' : col, { bold: 1, align: 'center' }); });
        put(g, s.on ? s.d : s.have + _('／') + s.need, 0, ls.length > 1 ? 64 : 58, 27, gold ? '#f0d797' : col, { log: 1, align: 'center' });
        g.restore();
      });
      if (own) {                                                      // 護照最下面的機讀碼：只放英文名字，中文名字寫成 TRAVELER
        var id = me.name.toUpperCase().replace(/[^A-Z]+/g, '<').replace(/^<|<$/g, '') || 'TRAVELER';
        put(g, ('P<LSA711<<' + id + '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<').slice(0, 44), 80, 1206, 34.6, mute, { log: 1 });
      } else { put(g, got + _('／') + list.length, 860, 1060, 72, F, { bold: 1, align: 'center' }); put(g, _('已蓋的章'), 860, 1104, 27, mute, { align: 'center' }); }
      foot(g, mute, gold ? '#8d7440' : '#b59a63', own ? 'LSA-711' : _('LSA-711 星際護照'));
      return c;
    });
  }

  // 資料頁：左邊照片，右邊欄位
  var PH = [300, 375];                                                // 相框 4:5
  function place(g, P, x, y, w, h) {                                  // 和登機證（js/voyage.js placePhoto）同一套：焦點 cx, cy＋放大 z，永遠蓋滿相框
    var im = P.im, k = Math.max(w / im.naturalWidth, h / im.naturalHeight) * P.z, dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    g.drawImage(im, Math.min(x, Math.max(x + w - dw, x + w / 2 - P.cx * dw)), Math.min(y, Math.max(y + h - dh, y + h / 2 - P.cy * dh)), dw, dh);
  }
  function holder(g, me, list, gold, F, mute) {
    var x = 80, y = 236, w = PH[0], h = PH[1], ink = gold ? '#fbf0c8' : '#1b1c1e', got = list.filter(function (s) { return s.on; });
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = gold ? '#0f1822' : '#e6dcc6'; g.fillRect(x, y, w, h);
    if (me.photo) place(g, me.photo, x, y, w, h); else { star(g, x + w / 2 - 8, y + h / 2 + 8, 1.7, gold ? '#d9b56a' : '#b59a63'); star(g, x + w / 2 + 62, y + h / 2 - 62, .5, gold ? '#fbf0c8' : '#8a6420'); }
    g.restore(); g.strokeStyle = gold ? F : '#b59a63'; g.lineWidth = gold ? 5 : 3; g.strokeRect(x, y, w, h);
    var X = 420, name = me.name || _('LSA-711 旅人'), size = 50;
    put(g, _('持照人 Name'), X, 264, 21, mute);
    while (size > 26) { g.font = font(size, 1); if (g.measureText(name).width <= 580) break; size -= 2; }
    put(g, name, X, 320, size, F, { bold: 1 });
    var first = got.map(function (s) { return s.d; }).filter(Boolean).sort()[0] || today();
    [[_('星球籍 Planetary citizenship'), 'LSA-711 ✦'], [_('出生地 Place of birth'), _('地球')], [_('第一次入境 First entry'), first], [_('已蓋的章 Stamps'), got.length + _('／') + list.length]].forEach(function (f, i) {
      var fx = X + (i % 2) * 320, fy = 392 + Math.floor(i / 2) * 108; put(g, f[0], fx, fy, 21, mute); put(g, f[1], fx, fy + 42, 32, ink, { bold: 1 });
    });
    put(g, got.length > 1 ? _('這本護照，是我一篇一篇讀出來的。') : _('旅程，從第一枚章開始。'), X, 602, 25, mute);
  }

  // 名字、照片和登機證共用同一份（js/voyage.js 的 voy-name、voy-photo）：在登機證弄過的，這裡直接帶進來。只存在讀者這台裝置
  function keep(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); return true; } catch (e) { return false; } }
  function mine() {
    var name = '', d = null; try { name = localStorage.getItem('voy-name') || ''; d = JSON.parse(localStorage.getItem('voy-photo') || 'null'); } catch (e) {}
    if (!d || !d.src) return Promise.resolve({ name: name, photo: null });
    return picture(d.src).then(function (im) { return { name: name, photo: { im: im, cx: d.cx, cy: d.cy, z: d.z } }; }, function () { return { name: name, photo: null }; });
  }
  function picture(src) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = src; }); }
  function talk(who, img, text, from) {
    var row = el('div', 'qa-crew qa-crew-' + img), i = el('img'), box = el('div'), b = el('p', 'qa-bubble', text), base = document.querySelector('.pp-welcome .qa-crew-' + img + ' img');
    i.src = base ? base.src : '../assets/lab/avatar-' + img + '.jpg'; i.width = i.height = 40; i.alt = ''; box.appendChild(el('span', 'qa-who', who));
    if (from) { var q = el('blockquote'); q.appendChild(b); box.appendChild(q); box.appendChild(el('span', 'qa-who', '— ' + from)); } else box.appendChild(b);
    row.appendChild(i); row.appendChild(box); return row;
  }
  // 子琦、雙宇提示＋名字＋照片。redraw：改了就重畫。雙宇那句是 Robert 2026-12-26 自己改寫的，不要換回原句
  function form(me, redraw, say) {
    var f = el('div', 'keepsake-me'), lab = el('label', '', _('印在護照上的名字')), name = el('input'), file = el('input', 'keepsake-file'), row = el('p', 'keepsake-row'), t = 0;
    var pick = el('button', 'btn'), redo = el('button', 'btn', _('重新裁切')), del = el('button', 'btn', _('拿掉照片')), ed = el('div', 'keepsake-crop'), cv = el('canvas'), g = cv.getContext('2d'), zl = el('label', '', _('放大')), zoom = el('input'), done = el('button', 'btn primary', _('裁好了'));
    f.appendChild(talk(_('座艙長 永瀨子琦 · Ginni'), 'ginni', _('要不要印上你的名字和照片？總不能拿著 Robert 的照片過海關吧。')));
    f.appendChild(talk(_('機長 陳雙宇 · Julian'), 'julian', _('「\u00a0你終究是會想要有自己的護照的，那為何不一開始就擁有（笑）？\u00a0」'), _('改寫自 LSA_000')));
    name.type = 'text'; name.maxLength = 20; name.autocomplete = 'off'; name.placeholder = _('可以留白'); name.value = me.name; lab.appendChild(name); f.appendChild(lab);
    file.type = 'file'; file.accept = 'image/*'; file.tabIndex = -1; file.setAttribute('aria-hidden', 'true');
    [pick, redo, del, done].forEach(function (b) { b.type = 'button'; }); [pick, redo, del].forEach(function (b) { row.appendChild(b); }); f.appendChild(file); f.appendChild(row);
    cv.width = PH[0] * 1.6; cv.height = PH[1] * 1.6; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', _('照片裁切範圍：拖曳照片移動位置，或用方向鍵'));
    zoom.type = 'range'; zoom.min = 1; zoom.max = 4; zoom.step = .01; zl.appendChild(zoom); [cv, zl, done].forEach(function (x) { ed.appendChild(x); }); f.appendChild(ed);
    f.appendChild(el('p', 'keepsake-msg', _('名字和照片只存在這台裝置，不會上傳；和登機證共用同一份。')));
    var buttons = function (cut) { ed.hidden = !cut; del.hidden = !me.photo; redo.hidden = !me.photo || cut; pick.textContent = me.photo ? _('換一張照片') : _('放上我的照片'); };
    var crop = function () {
      var P = me.photo, w = cv.width, h = cv.height, k = Math.max(w / P.im.naturalWidth, h / P.im.naturalHeight) * P.z, hx = w / (2 * P.im.naturalWidth * k), hy = h / (2 * P.im.naturalHeight * k);
      P.cx = Math.max(hx, Math.min(1 - hx, P.cx)); P.cy = Math.max(hy, Math.min(1 - hy, P.cy)); place(g, P, 0, 0, w, h);   // 拖到邊就停住
    };
    var cut = function () { zoom.value = me.photo.z; buttons(true); crop(); ed.scrollIntoView({ block: 'nearest' }); };
    var move = function (dx, dy) { var P = me.photo, k = Math.max(cv.width / P.im.naturalWidth, cv.height / P.im.naturalHeight) * P.z; P.cx -= dx / (P.im.naturalWidth * k); P.cy -= dy / (P.im.naturalHeight * k); crop(); };
    name.addEventListener('input', function () { me.name = name.value.trim(); keep('voy-name', me.name); clearTimeout(t); t = setTimeout(redraw, 450); });
    pick.addEventListener('click', function () { file.click(); }); redo.addEventListener('click', cut);
    file.addEventListener('change', function () {
      var raw = file.files && file.files[0], u; file.value = ''; if (!raw) return;
      u = URL.createObjectURL(raw);
      picture(u).then(function (im) {                                // 先縮到長邊 1600，瀏覽器才存得下
        var q = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * q); c.height = Math.round(im.naturalHeight * q);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return picture(c.toDataURL('image/jpeg', .85));
      }).then(function (im) { me.photo = { im: im, cx: .5, cy: .4, z: 1 }; cut(); }).catch(function () { say(_('這張照片讀不出來，換一張試試（JPG、PNG 都可以）。')); }).then(function () { URL.revokeObjectURL(u); });
    });
    del.addEventListener('click', function () { me.photo = null; keep('voy-photo', ''); buttons(false); redraw(); pick.focus(); });
    zoom.addEventListener('input', function () { me.photo.z = +zoom.value || 1; crop(); });
    var at = null;
    cv.addEventListener('pointerdown', function (e) { at = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (!at) return; var q = cv.width / cv.clientWidth; move((e.clientX - at[0]) * q, (e.clientY - at[1]) * q); at = [e.clientX, e.clientY]; });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { at = null; }); });
    cv.addEventListener('keydown', function (e) { var d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (d) { e.preventDefault(); move(d[0], d[1]); } });
    done.addEventListener('click', function () {
      var P = me.photo; buttons(false); redraw(); redo.focus();
      if (!keep('voy-photo', JSON.stringify({ src: P.im.src, cx: P.cx, cy: P.cy, z: P.z }))) say(_('照片太大，這台裝置存不下：這次可以用，下次要重新選一次。'));
    });
    buttons(false); return f;
  }

  // ---------- 行李箱 ----------
  // 箱子和貼紙是網頁上的 SVG。變成圖片之後讀不到 style.css，所以先把瀏覽器算好的顏色、字型抄到每個元素上；以後加新貼紙、新顏色，這裡都不用改
  var LOOK = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'stop-color', 'stop-opacity', 'font-family', 'font-size', 'font-weight'];
  function copy(node) {
    var c = node.cloneNode(true), to = c.querySelectorAll('*');
    [].forEach.call(node.querySelectorAll('*'), function (x, i) { var s = getComputedStyle(x); LOOK.forEach(function (k) { var v = s.getPropertyValue(k); if (v) to[i].setAttribute(k, v); }); });
    return c;
  }
  function photo(svg, w, h, defs) {
    var c = copy(svg); if (defs) c.insertBefore(copy(defs), c.firstChild);
    c.removeAttribute('class'); c.setAttribute('width', Math.round(w * Z)); c.setAttribute('height', Math.round(h * Z));
    return picture('data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(c)));
  }
  // o = { face: 現在看到的那一面, defs, color: 顏色名稱, id, n, all }
  function drawCase(o) {
    var a = sheet('#0f1113'), c = a[0], g = a[1], gold = o.n === o.all, F = gold ? foil(g) : COL.B, w = 792, h = w * 1.3, X = (W - w) / 2, Y = 208;
    c.bg = '#0f1113';
    var glow = g.createRadialGradient(W / 2, Y + h * .52, 80, W / 2, Y + h * .52, 660); glow.addColorStop(0, '#59626c'); glow.addColorStop(.62, '#2b3137'); glow.addColorStop(1, '#0f1113');   // 墨羽黑放在黑底上會看不見，背後打一盞燈
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    frame(g, gold ? F : '#3b4046', gold);
    put(g, 'LSA-711 LUGGAGE', 80, 108, 24, gold ? F : COL.B, { log: 1 }); put(g, today(), W - 80, 108, 24, gold ? F : '#a2a6aa', { log: 1, align: 'right' });
    put(g, _('我的行李箱'), 78, 182, 62, gold ? F : '#ececea', { bold: 1 }); if (gold) put(g, _('紀念版'), W - 80, 178, 32, F, { bold: 1, align: 'right' });
    var stk = [].filter.call(o.face.querySelectorAll('.stk.is-on'), function (li) { return li.querySelector('svg'); }).map(function (li) {
      var v = li.querySelector('svg'), b = v.viewBox.baseVal, sw = parseFloat(li.style.width) / 100 * w;
      return { v: v, w: sw, h: sw * b.height / b.width, x: X + parseFloat(li.style.left) / 100 * w, y: Y + parseFloat(li.style.top) / 100 * h, r: parseFloat(li.style.getPropertyValue('--r')) || 0 };
    });
    return Promise.all([photo(o.face.querySelector('.cs-body'), w, h, o.defs)].concat(stk.map(function (s) { return photo(s.v, s.w, s.h); }))).then(function (ims) {
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 70; g.shadowOffsetY = 44; g.drawImage(ims[0], X, Y, w, h); g.restore();
      stk.forEach(function (s, i) {
        g.save(); g.translate(s.x + s.w / 2, s.y + s.h / 2); g.rotate(s.r * Math.PI / 180); g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = 9; g.shadowOffsetY = 5; g.drawImage(ims[i + 1], -s.w / 2, -s.h / 2, s.w, s.h); g.restore();
      });
      foot(g, gold ? '#d9b56a' : '#a2a6aa', gold ? '#8d7440' : '#3b4046', _('{color} · {n}／{all} 張貼紙', { color: o.color, n: o.n, all: o.all }));
      return c;
    });
  }

  // ---------- 預覽和下載 ----------
  function open(what, file, draw, me) {
    if (document.querySelector('.keepsake')) return;
    var box = el('dialog', 'keepsake'), img = el('img'), msg = el('p', 'keepsake-msg', _('正在畫…')), save = el('button', 'btn primary', _('下載 PNG')), shut = el('button', 'btn', _('關閉')), row = el('p', 'keepsake-go'), url = '', blob = null;
    if (!box.showModal) return;
    save.type = shut.type = 'button'; save.disabled = true; img.alt = what; img.hidden = true; img.width = W; img.height = H; msg.setAttribute('role', 'status'); box.setAttribute('aria-label', what);
    row.appendChild(save); row.appendChild(shut); [img, row, msg].forEach(function (x) { box.appendChild(x); });
    var say = function (t) { msg.textContent = t; };
    document.body.appendChild(box); box.showModal();
    var stop = function () { if (box.open) box.close(); box.remove(); if (url) URL.revokeObjectURL(url); };
    shut.addEventListener('click', stop);
    box.addEventListener('cancel', function (e) { e.preventDefault(); stop(); });
    box.addEventListener('keydown', function (e) { e.stopPropagation(); });   // 護照和結局自己也聽鍵盤，不要一起動
    box.addEventListener('click', function (e) { if (e.target === box) stop(); });
    var fail = function () { msg.textContent = _('這次沒有畫成功，關掉再試一次看看。'); };
    var turn = 0;
    var paint = function (first) {                                   // 名字打到一半又改：只認最後一次畫的
      var no = ++turn; save.disabled = true;
      draw(me).then(function (c) {
        c.toBlob(function (b) {
          if (no !== turn || !box.isConnected) return;
          if (!b) return fail();
          var old = url; blob = b; img.src = url = URL.createObjectURL(b); if (old) URL.revokeObjectURL(old); img.hidden = false; save.disabled = false;
          if (first) { save.focus({ preventScroll: true }); say(_('圖片在你自己的裝置上產生，不會送出。')); }
        }, 'image/png');
      }).catch(fail);
    };
    if (me) { box.classList.add('has-me'); box.insertBefore(form(me, function () { paint(false); }, say), row); }
    paint(true);
    save.addEventListener('click', function () {
      var ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
      var hint = /FBAN|FBAV|Instagram|Line\/|LinkedInApp/i.test(ua) ? _('如果沒反應，請長按上面的圖片，或改用 Safari／Chrome 開啟。') : '', f = null;
      try { f = new File([blob], file, { type: 'image/png' }); } catch (e) {}
      if (ios && f && navigator.canShare && navigator.share && navigator.canShare({ files: [f] })) {
        msg.textContent = _('請在跳出的選單裡選「 儲存影像 」。');
        navigator.share({ files: [f] }).then(function () { msg.textContent = _('完成！選了「 儲存影像 」的話，圖片已經在相簿裡了。'); }, function (e) { msg.textContent = e && e.name === 'AbortError' ? '' : _('分享沒有成功，可以長按上面的圖片存圖。'); });
        return;
      }
      var a = el('a'), u = URL.createObjectURL(blob); a.href = u; a.download = file; box.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      msg.textContent = (ios ? _('已開始下載，完成後在「 檔案 」App 的「 下載項目 」。') : /Android/i.test(ua) ? _('已開始下載，完成後在相簿的「 下載 」（Download）資料夾。') : _('已開始下載。')) + (hint && /^(en|ko)/.test(document.documentElement.lang) ? ' ' : '') + hint;
    });
  }
  window.LSA_KEEP = {
    suitcase: function (o) { var gold = o.n === o.all; open(gold ? _('行李箱紀念版') : _('我的行李箱'), 'LSA711_suitcase_' + o.id + '_' + o.n + 'of' + o.all + (gold ? '_GOLD' : '') + '_' + today() + '.png', function () { return drawCase(o); }); },
    map: function (o) { var n = o.stars.length; if (n) open(o.gold ? _('星海全亮紀念版') : _('我的星海圖'), 'LSA711_starmap_' + n + 'of' + (o.gold ? n : o.total) + (o.gold ? '_GOLD' : '') + '_' + today() + '.png', function () { return drawMap(o); }); },
    stamps: function (list) { var n = list.filter(function (s) { return s.on; }).length; mine().then(function (me) { open(n === list.length ? _('入境章紀念版') : _('我的入境章'), 'LSA711_stamps_' + n + 'of' + list.length + (n === list.length ? '_GOLD' : '') + '_' + today() + '.png', function (me) { return drawStamps(list, me); }, me); }); }
  };
})();
