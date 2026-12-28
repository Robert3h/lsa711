// 小遊戲 05「38 光年航程」（2026-11-07 試作）：星羽號從 The Loop 搭乘站出發，飛往 LSA-711 軌道站。
// 遊戲本身就是另一種逛「全部傳訊」的方式：沿途接到的訊號＝真的傳訊，抵達時列出這趟收到的文章。
// 設定取自星羽號設定集：不在行星表面起降，從軌道搭乘站出港 → 離開重力井後切換曲速 → 38 光年約 7 天。
// 操作：滑鼠（游標左右）、鍵盤（← → 或 A D，空白鍵暫停）、手機（手指左右滑）。沒有音效。
// 系統設定「減少動態效果」的讀者：不跑動畫，直接列出這趟航線會經過的訊號，想玩再按。
(function () {
  var root = document.querySelector('.voyage');
  if (!root) return;
  // LINE 內建瀏覽器擋下載，登機證存不了：網址加 openExternalBrowser=1 重開，LINE 會改用 Safari／Chrome 開。
  // 到了外部瀏覽器就把參數拿掉，讀者再分享出去的網址保持乾淨。
  try {
    var ext = /[?&]openExternalBrowser=1/.test(location.search);
    if (/Line\//i.test(navigator.userAgent || '') && !ext) {
      var go = new URL(location.href); go.searchParams.set('openExternalBrowser', '1');
      location.replace(go.href); return;
    }
    if (ext) {
      var clean = new URL(location.href); clean.searchParams.delete('openExternalBrowser');
      history.replaceState(history.state, '', clean.pathname + clean.search + clean.hash);
    }
  } catch (e) { /* 舊瀏覽器沒有 URL：照原本的提示走，不影響遊戲 */ }
  var $ = function (s) { return root.querySelector(s); };
  var form = $('.voy-start'), input = $('#voy-q'), stage = $('.voy-stage'), cv = $('canvas');
  // 起飛前的說明也用 .voy-toast，所以只抓遊戲畫面下方那一個
  var hud = $('.voy-hud'), toast = $('.voy-stage .voy-toast'), result = $('.voy-result'), pauseBtn = $('.voy-pause');
  var ctx = cv.getContext('2d');
  var SHIP = new Image(); SHIP.src = root.getAttribute('data-ship');
  var FLIGHT = 60, SIGNALS = 8;            // 一趟 60 秒、沿途 8 則訊號
  // 畫布固定用深色太空：淺色主題下也一樣，白色機身才看得到（只在畫布裡，頁面其他地方照主題）
  var C = { bg: '#0b0d10', star: '#a2a6aa', data: '#6fd3e3', accent: '#d97757', ink: '#ececea', noise: '#5a5f66' };
  var W = 360, H = 520, dpr = 1, s = null, raf = 0;

  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // 這趟航線上的 8 則訊號：讀者有寫一句話，就先放比對最接近的（最多 3 則），其餘隨機；本站全文的優先
  function pickDocs(q) {
    var F = window.LSA_FINDER, picked = [];
    if (q && window.LSAFind) picked = window.LSAFind.search(q).ids.slice();
    var onsite = [], other = [];
    F.docs.forEach(function (d, i) { if (picked.indexOf(i) < 0) (/^\.\.\//.test(d.u) ? onsite : other).push(i); });
    var rest = shuffle(onsite).concat(shuffle(other));
    var ids = picked.concat(rest).slice(0, SIGNALS);
    var first = picked.length;               // 比對到的那幾則排在前段，比較容易被接到
    return ids.slice(0, first).concat(shuffle(ids.slice(first)));
  }
  // 文章網址在 finder-data.js 裡是相對於「全部傳訊」頁（../slug/），這裡要再往上一層
  function href(d) { return /^\.\.\//.test(d.u) ? '../../' + d.u.slice(3) : d.u; }
  function isExt(d) { return !/^\.\.\//.test(d.u); }

  // 手機瀏覽器的網址列會隨捲動伸縮，innerHeight 跟著變；量「網址列出現時」的最小可見高度（100svh），
  // 整個遊戲畫面照它來排，網址列收起來也不會多切掉一截。舊瀏覽器不認得 svh 時退回 innerHeight。
  function viewH() {
    var p = document.createElement('div');
    p.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    document.body.appendChild(p);
    var h = p.offsetHeight;
    document.body.removeChild(p);
    return Math.min(h || Infinity, window.innerHeight);
  }
  // 飛行中導覽列不釘在頂端、跟著頁面捲走（2026-11-17 Robert：手機上被上下遮到）：
  // 手機上導覽列折成兩排、約 116px，占掉畫面五分之一；飛完（抵達或再飛一次）就恢復釘住。
  function flying(on) { document.documentElement.classList.toggle('voy-flying', on); }
  // 飛行中導覽列已經捲走，不用扣；萬一還釘著（例如 CSS 沒載到），照實際高度扣（手機上兩排，高度不固定）
  function headerH() {
    if (document.documentElement.classList.contains('voy-flying')) return 0;
    var h = document.querySelector('.site-header');
    return h ? h.offsetHeight : 0;
  }
  var lastW = 0;
  function resize() {
    var r = stage.getBoundingClientRect();
    W = Math.round(r.width); lastW = window.innerWidth;
    // 畫布高度＝看得到的高度 − 導覽列 − 暫停列 − 下方廣播（照最長那則留好高度）− 一點喘息空間，
    // 讓暫停鈕、船、廣播三樣同時在畫面裡。手機橫拿太矮時至少 260，寧可廣播要往下捲，也不讓船太擠。
    toast.style.minHeight = toastNeed() + 'px';
    var bar = $('.voy-bar');
    var used = headerH() + bar.offsetHeight + 8 + toast.offsetHeight + 10 + 12;
    H = Math.round(Math.min(W * 1.4, Math.max(260, viewH() - used)));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 改尺寸會清空畫布：暫停中（例如手機轉向）也要立刻補畫一格，不然畫面會變全黑
    if (s) { s.x = Math.min(Math.max(s.x, 20), W - 20); s.tx = s.x; if (s.stars) draw(); }
  }

  function newFlight(q) {
    var docs = pickDocs(q), stars = [];
    for (var i = 0; i < 90; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() * 0.7 });
    s = { t: 0, last: 0, paused: false, done: false, x: W / 2, tx: W / 2, key: 0, hit: 0, slow: 1,
          stars: stars, noise: [], sig: [], got: [], nextNoise: 6, docs: docs, warpShown: false,
          // 戰艦模式才用到：能量、雷射、碎片、爆開的光點、魔王、擊落數
          battle: battleMode, en: EN_MAX, shots: [], foes: [], fx: [], nextFoe: 7, fire: 0, fireKey: 0, cool: 0, kills: 0, boss: null, bossDone: '',
          // 計分卡：各種碎片擊落數、雷射發射／命中、軌道炮發射／命中／清場數
          killBy: {}, fired: 0, hits: 0, rail: null, railN: 0, railHit: 0, railClear: 0, shake: 0 };
    // 訊號都排在曲速那一段（第 7 秒到第 44 秒）平均出現，位置隨機但不貼邊
    docs.forEach(function (id, k) {
      s.sig.push({ id: id, at: 7 + k * (37 / (SIGNALS - 1)), x: 40 + Math.random() * (W - 80), y: -30, on: false, taken: false });
    });
  }

  // 艦內廣播：機長雙宇報航行狀態，座艙長子琦對乘客說話（Robert 2026-11-07 確認台詞與分工）
  var CREW = { julian: ['Captain · Julian', root.getAttribute('data-julian')], ginni: ['Cabin Manager · Ginni', root.getAttribute('data-ginni')] };
  // 機長出發前廣播（Robert 2026-11-07）：先說這班船要去哪，2.5 秒後再報出港
  var HELLO = 'Good day, passengers. This is Captain Julian. Today’s Starwing departs from The Loop in Earth orbit for LSA-711, a voyage of 38 light-years.';
  function comm(who, html) {
    var c = CREW[who];
    return '<span class="voy-comm voy-comm-' + who + '"><img src="' + c[1] + '" width="40" height="40" alt="">' +
      '<span><span class="voy-who">' + c[0] + '</span>' + html + '</span></span>';
  }
  // 接到訊號時子琦說的話；resize() 也用它量「最長那則」有多高，兩邊共用才不會對不上
  function sigLine(d, n) {
    return 'Signal received<span class="log"> · SIGNAL ' + n + '</span>: ' + esc(d.t) + (d.m ? '<br><span class="voy-mood">Good for: ' + esc(d.m) + '</span>' : '');
  }
  // 廣播區要留多高：在畫面外排一個看不見的分身，放進目前最長的那則訊號，量它在這支手機寬度下的高度。
  // 用分身而不是直接塞進廣播區，報讀軟體才不會把它念出來（廣播區是 aria-live）。
  function toastNeed() {
    var docs = (window.LSA_FINDER && window.LSA_FINDER.docs) || [], best = null, len = -1;
    docs.forEach(function (d) { var l = (d.t || '').length + (d.m || '').length; if (l > len) { len = l; best = d; } });
    var p = toast.cloneNode(false);
    p.removeAttribute('role'); p.removeAttribute('aria-live'); p.setAttribute('aria-hidden', 'true');
    p.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;min-height:0;width:' + toast.offsetWidth + 'px';
    p.innerHTML = comm('julian', HELLO);
    stage.appendChild(p);
    var h = p.offsetHeight;
    if (best) { p.innerHTML = comm('ginni', sigLine(best, SIGNALS)); h = Math.max(h, p.offsetHeight); }
    stage.removeChild(p);
    return h;
  }
  function say(who, html) {
    toast.innerHTML = who ? comm(who, html) : html;
    if (s) s.saidAt = s.t;
    toast.classList.remove('is-on'); void toast.offsetWidth; toast.classList.add('is-on');
  }

  // 航程分三段（依《LSA-711 星球世界觀設定集》v1.1 草稿）：
  //   0–5 秒：常規模式從 The Loop 出港（三環噴藍白等離子體）；離開地球重力井後才能曲速
  //   5–48 秒：曲速（曲速泡，尾端不噴火），這段走完 38 光年
  //   48–60 秒：約 3 AU 曲速邊界解除曲速，看到白羽、金羽兩顆太陽，三環點火減速到 LSA-711 軌道站
  var WARP_ON = 5, WARP_OFF = 48;
  function warp() { return s.t >= WARP_ON && s.t < WARP_OFF; }
  function speed() { return (warp() ? 1 : s.t < WARP_ON ? 0.25 : 0.35) * s.slow; }

  // ===== 戰艦模式（2026-12-03，讀者許願「戰鬥模式＋大魔頭」；Robert 定反派＝內耗星雲）=====
  // 第一次飛完才解鎖。主題是「減少內耗」：碎片碰到不扣血、只吸能量；雷射也耗能量，見什麼打什麼反而先耗光。
  // 魔王打不散也不算失敗：30 秒後雙宇決定繞過去（LSA 不是在比誰比較厲害）。台詞 Claude 草擬，Robert 可改。
  var BATTLE_KEY = 'voy-battle', battleMode = false;
  function battleOpen() { try { return localStorage.getItem(BATTLE_KEY) === '1'; } catch (e) { return false; } }
  // 魔王血量：12/03 先抓 50，加了軌道炮後 Robert 試玩覺得太快打散，調到 70；12/03 晚上軌道炮加寬到 66 後再調到 90
  var BOSS_AT = 45, BOSS_HP = 90, BOSS_MAX = 30, EN_MAX = 100, SHOT_COST = 3, SHOT_GAP = 0.12, EN_REGEN = 10, DRAIN = 15;
  // 開場教學（2026-12-03 Robert：子琦和雙宇輪流講、手機電腦說的不一樣）。觸控螢幕且沒有滑鼠游標＝手機、平板
  var TOUCH = !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  var BATTLE_HELLO = 'This is Captain Julian. Starwing is switching to <b>battleship mode</b>. Ahead lies the debris belt of the Inner-Drain Nebula.';
  var BATTLE_HOW_TOUCH = 'Here’s how it works: hold and drag with your finger, and the ship follows while it charges. <b>Lift your finger, and it fires if a target is straight ahead</b>.';
  var BATTLE_HOW_MOUSE = 'Here’s how it works: move the mouse left and right to steer, and <b>hold the left button</b> (or the ↑ key) to fire the laser.';
  var BATTLE_RING_TOUCH = 'See the ring around the ship? That’s energy. When it fills up and turns gold, <b>swipe up</b> to fire a <b>railgun</b> shot.';
  var BATTLE_RING_MOUSE = 'See the ring around the ship? That’s energy. When it fills up and turns gold, press the <b>right mouse button</b> (or R) to fire a <b>railgun</b> shot.';
  // 軌道炮（Robert 2026-12-03）：能量滿 100 才能打，一發用光；整條直線上的碎片全清，打中魔王扣 RAIL_DMG。
  // 蓄力 RAIL_CHARGE 秒（船頭亮起光點），光柱留 RAIL_SHOW 秒。一直按著雷射的人永遠集不滿：忍住不亂打才有這一發。
  // 12/03 晚上 Robert：殺傷寬度 28 → 44 → 66（再寬一半），光柱畫出來的寬度＝殺傷寬度（原本外圈光暈畫成 2 倍寬，看起來掃到卻沒打掉）
  // 2026-12-03 晚上 Robert：軌道炮最多存兩發（能量上限 200＝兩圈，每發用 100），不小心按掉一發還有一發；
  //   打中魔王的眼睛傷害加重（軌道炮中心對準眼睛 ×2、雷射打中眼睛扣 3）。
  // 2026-12-04 Robert：能量存到三圈（300）＝「滿載」：這時發射，光柱跟畫面一樣寬，一次清空場上所有碎片（訊號不受影響），
  //   打中魔王扣三發的量（RAIL_DMG × 3，不分眼睛）；一次用掉三圈。
  var EN_CAP = 300, EYE_W = 26, EYE_H = 14;
  var RAIL_DMG = 20, RAIL_W = 66, RAIL_CHARGE = 0.4, RAIL_SHOW = 0.35, RAIL_GOLD = '#f2c46b';
  // 內耗碎片（Robert 2026-12-03 定稿這張表；名字來自 Robert 的文章，形狀和動作各不相同）
  //   比較：轉動的鏡片｜焦慮：抖動的鋸齒｜討好：會黏過來的泡泡，兩下
  //   假脆弱（〈假脆弱〉）：有裂痕的心，慢慢飄，打中裂成兩個小的
  //   背景程式（〈清除背景消耗程式〉）：讀取圈，停在半空一直吸能量，要主動清掉
  //   再等等看（同篇「再等等看、也許還用得到」）：沙漏，很慢但要三下
  //   效率陷阱（〈當追求效率變成另一種消耗〉）：閃電，Z 字形俯衝
  //   言行不一（「言行不一致的雜訊」）：半黑半白的圓，每隔一下翻面換方向
  //   事後內耗（五層提問「事後內耗與後悔」）：↺ 箭頭，掉到一半會繞一圈回頭
  //   orb＝魔王吐的吸能光球（不列入計分卡）
  var FOES = {
    cmp: { zh: 'Comparing', color: '#c5ccd6', r: 13, hp: 1, vy: 150 },
    anx: { zh: 'Anxiety', color: '#d0705c', r: 13, hp: 1, vy: 190 },
    plz: { zh: 'Pleasing', color: '#e3a6b8', r: 14, hp: 2, vy: 110 },
    fake: { zh: 'Fake frailty', color: '#b9a3d6', r: 14, hp: 1, vy: 85 },
    bg: { zh: 'Background app', color: '#8fb3c9', r: 13, hp: 1, vy: 150 },
    wait: { zh: 'Wait and see', color: '#d8c08a', r: 13, hp: 3, vy: 70 },
    eff: { zh: 'Efficiency trap', color: '#e6d36a', r: 12, hp: 1, vy: 250 },
    two: { zh: 'Say one, do another', color: '#e8e8e8', r: 13, hp: 1, vy: 125 },
    loop: { zh: 'Overthinking after', color: '#d39a73', r: 13, hp: 1, vy: 165 },
    orb: { zh: '', color: '#c96a5a', r: 7, hp: 1, vy: 170 }
  };
  var FOE_ORDER = ['cmp', 'anx', 'plz', 'fake', 'bg', 'wait', 'eff', 'two', 'loop'];
  // 碎片種類隨航程解鎖：一開始只有三種，免得一出發就太亂
  function foePool(t) { return t < 15 ? FOE_ORDER.slice(0, 3) : t < 25 ? FOE_ORDER.slice(0, 5) : t < 33 ? FOE_ORDER.slice(0, 7) : FOE_ORDER; }
  function rOf(f) { return FOES[f.k].r * (f.small ? 0.6 : 1); }
  function newFoe(k, x, y) { return { k: k, x: x, y: y, hp: FOES[k].hp, ph: Math.random() * 6, age: 0 }; }
  function kill(f, color) {
    f.dead = true; s.kills++;
    if (f.k !== 'orb') s.killBy[f.k] = (s.killBy[f.k] || 0) + 1;
    burst(f.x, f.y, color || FOES[f.k].color, 10);
    // 假脆弱：打中會裂成兩個小的（小的不會再裂）
    if (f.k === 'fake' && !f.small) [-1, 1].forEach(function (d) {
      var c = newFoe('fake', f.x + d * 8, f.y); c.small = true; c.vx = d * 70; s.foes.push(c);
    });
  }
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 160;
      s.fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.6, c: color });
    }
  }
  // 魔王從畫面上方滑進來，之後左右慢慢飄
  function bossPos() { var b = s.boss; return { x: W / 2 + Math.sin(b.t * 0.7) * W * 0.22, y: Math.min(120, -80 + b.t * 80) }; }
  function bossK() { return 0.55 + 0.45 * Math.max(0, s.boss.hp) / BOSS_HP; }   // 魔王越打越小，眼睛也跟著小
  function eyeHit() { if (!s.eyeTold && quiet()) { s.eyeTold = true; say('ginni', 'You hit the eye! It takes extra damage there~'); } }
  function quiet() { return s.t - s.saidAt > 2.5; }   // 剛接到訊號時不要馬上蓋掉那則訊號的標題

  // 船正前方（同一條直線上、在船上面）有沒有碎片或魔王（雷射的寬度）
  function aimed(shipY) {
    var wide = 6, b = s.boss;
    if (b && b.on && Math.abs(bossPos().x - s.x) < 54 + wide) return true;
    return s.foes.some(function (f) { return !f.dead && f.y < shipY - 20 && f.y > -10 && Math.abs(f.x - s.x) < rOf(f) + wide; });
  }

  // 雷射不動用已經存好的軌道炮：只用整發以外多出來的能量（兩發都存滿時雷射不耗能，反正再多也存不下）。
  //   不然打雷射時，金色的那一發會被慢慢吃掉，等於還是白白浪費。（12/04 先做手機，同一天電腦也改成右鍵打軌道炮，一起適用）
  function laserOk() {
    if (s.en >= EN_CAP) return true;
    return s.en - SHOT_COST >= Math.floor(s.en / EN_MAX) * EN_MAX;
  }

  function battleStep(dt, shipY) {
    // 手機：碰過畫面之後，沒有手指按著＝停下來、開火（見下面「戰艦模式的操作」）。
    //   只在船正前方有目標時才射（2026-12-03 Robert 手機試玩：放開就一直射，子彈用太兇）：
    //   前面空的就不浪費能量；軌道炮也一樣，不會因為放開手指想停一下就白白打掉。電腦按住滑鼠照舊是想射就射。
    var want = s.fire || s.fireKey || (s.touchMode && !touchN() && aimed(shipY)), R = s.rail;
    // 軌道炮：電腦是能量全滿時按發射；手機只有「手指往上一滑」才打（2026-12-04 Robert：
    //   光柱加寬後放開手指幾乎都算對準，軌道炮常被白白打掉 → 改成自己決定什麼時候打）
    //   電腦也一樣（同一天 Robert：「電腦版依然放開就直接發射軌道炮好浪費」）→ 改成滑鼠右鍵或 R 鍵；左鍵、↑ 只打雷射
    var railGo = s.flick;
    s.flick = false;
    s.cool -= dt;
    // 蓄力和光柱期間不打雷射
    if (railGo && !R && s.en >= EN_MAX) {
      var max = s.en >= EN_CAP;
      R = s.rail = { t: 0, x: s.x, full: max }; s.en -= max ? EN_CAP : EN_MAX; s.railN++;
      if (max) s.fullN = (s.fullN || 0) + 1;
    }
    if (R) {
      R.t += dt;
      if (R.t < RAIL_CHARGE) R.x = s.x;   // 蓄力時跟著船，發射那一刻定住
      else if (!R.fired) {
        R.fired = true; s.shake = R.full ? 0.6 : 0.25;
        var cleared = 0, hitBoss = false, bb = s.boss;
        s.foes.forEach(function (f) {
          if (f.dead || f.y > shipY || (!R.full && Math.abs(f.x - R.x) > RAIL_W / 2 + rOf(f))) return;
          kill(f, RAIL_GOLD); if (f.k !== 'orb') cleared++;
        });
        if (bb && bb.on && R.full) {
          var bq = bossPos(); hitBoss = true; bb.hp -= RAIL_DMG * 3; bb.flash = 0.5; burst(bq.x, bq.y, RAIL_GOLD, 70);
        } else if (bb && bb.on && Math.abs(bossPos().x - R.x) < 54 + RAIL_W / 2) {
          var bp = bossPos(), eye = Math.abs(bp.x - R.x) < EYE_W * bossK();
          hitBoss = true; bb.hp -= eye ? RAIL_DMG * 2 : RAIL_DMG; bb.flash = 0.3; burst(bp.x, bp.y, RAIL_GOLD, eye ? 48 : 24);
          if (eye) eyeHit();
        }
        s.railClear += cleared;
        if (cleared || hitBoss) s.railHit++;
      } else if (R.t > RAIL_CHARGE + RAIL_SHOW) R = s.rail = null;
    } else if (want && s.en >= SHOT_COST && s.cool <= 0 && laserOk()) {
      s.cool = SHOT_GAP; if (s.en < EN_CAP) s.en -= SHOT_COST; s.fired++; s.shots.push({ x: s.x, y: shipY - 34 });
    }
    s.en = Math.min(EN_CAP, s.en + EN_REGEN * dt);
    if (s.shake > 0) s.shake -= dt;
    cv.style.transform = s.shake > 0 ? 'translate(' + (Math.random() * 6 - 3).toFixed(1) + 'px,' + (Math.random() * 6 - 3).toFixed(1) + 'px)' : '';
    var full = s.en >= EN_MAX && !R;
    // 能量環的說明在開場教學（step 裡 s.ringShown）；這裡只在之後第一次再集滿時提醒一句
    // 還沒打過軌道炮的人：雙宇講完能量環之後，金色亮著 6 秒沒用，或金色時還在打雷射，子琦直接說按哪裡
    //   （2026-12-04 Robert 電腦試玩：「我剛開始還在找軌道炮的開關在哪裡」）
    if (full && s.ringShown && !s.railN) s.goldT = (s.goldT || 0) + dt;
    if (full && s.ringShown && !s.railN && !s.railHint && (s.goldT > 6 || want) && quiet()) {
      s.railHint = true;
      say('ginni', s.touchMode || TOUCH ? 'Can’t find the big one? When it glows gold, just <b>swipe up</b>~' : 'Can’t find the big one? When it glows gold, just <b>press the right mouse button</b>~');
    }
    if (s.en >= EN_CAP && !R && !s.maxTold && quiet()) {
      s.maxTold = true;
      say('ginni', 'All three rings are full! ' + (s.touchMode || TOUCH ? '<b>Swipe up</b>' : '<b>Right-click</b>') + ' for a <b>fully loaded railgun</b> that clears the whole screen~');
    }
    if (full && s.ringShown && s.railN && !s.railTold && quiet()) { s.railTold = true; say('julian', s.touchMode ? 'Energy is full again. Wait for the debris to line up, then swipe up: one shot clears them all.' : 'Energy is full again. Wait for the debris to line up, then right-click: one shot clears them all.'); }
    if (want && s.en < SHOT_COST && !s.lowShown && quiet()) { s.lowShown = true; say('ginni', TOUCH ? 'Energy is nearly gone! Keep your finger down and dodge, charge a little, then let go~' : 'Energy is nearly gone! Dodge first, and shoot once it comes back a little~'); }
    if (s.en > 60) s.lowShown = false;
    s.shots.forEach(function (b) { b.y -= 640 * dt; });

    if (!s.boss && s.t > s.nextFoe && s.t < BOSS_AT - 2) {
      var pool = foePool(s.t), k = pool[Math.floor(Math.random() * pool.length)];
      // 背景程式同一時間最多兩個，不然整個天空都被讀取圈佔住
      if (k === 'bg' && s.foes.filter(function (f) { return f.k === 'bg'; }).length >= 2) k = 'cmp';
      s.foes.push(newFoe(k, 24 + Math.random() * (W - 48), -30));
      s.nextFoe = s.t + 0.8 + Math.random() * 0.8;
      if (!s.foeShown && s.t > 9 && quiet()) { s.foeShown = true; say('ginni', 'Those fragments drift out of the Inner-Drain Nebula: comparing, anxiety, pleasing. They won’t hurt you, they only drain your energy~'); }
      if (!s.foe2Shown && s.t > 16 && quiet()) { s.foe2Shown = true; say('ginni', 'More fragments: <b>Fake frailty</b> splits when you hit it, and <b>Background app</b> just sits there stealing energy. Remember to clear it!'); }
      if (!s.foe3Shown && s.t > 34 && quiet()) { s.foe3Shown = true; say('julian', 'The nebula is getting closer. Saying one thing and doing another, overthinking after the fact: they’re all out now. Hold the course.'); }
    }
    s.foes.forEach(function (f) {
      var F = FOES[f.k], r = rOf(f); f.ph += dt; f.age += dt;
      var vy = F.vy + 60 * speed();
      if (f.k === 'bg') {
        // 背景程式：降到上半部就停住 7 秒，期間持續偷吸能量（畫一條細線連到船），之後才繼續往下掉
        if (!f.park && f.y > H * (0.22 + (f.ph % 1) * 0.2)) f.park = f.age;
        if (f.park && f.age - f.park < 7) { vy = 0; s.en = Math.max(0, s.en - 4 * dt); f.leech = 1; } else f.leech = 0;
      }
      if (f.k === 'loop' && !f.loop && f.y > H * 0.42) f.loop = { a: 0, cx: f.x, cy: f.y - 45 };
      if (f.loop && f.loop.a < Math.PI * 2) {
        // 事後內耗：繞一圈回頭（逆時針 ↺），繞完才繼續往下
        f.loop.a = Math.min(Math.PI * 2, f.loop.a + dt * Math.PI * 2 / 1.4);
        f.x = f.loop.cx + Math.sin(-f.loop.a) * 45; f.y = f.loop.cy + Math.cos(f.loop.a) * 45;
        vy = 0;
      }
      f.y += vy * dt;
      if (f.k === 'anx') f.x += Math.sin(f.ph * 9) * 70 * dt;
      if (f.k === 'plz') f.x += Math.max(-45, Math.min(45, s.x - f.x)) * dt;   // 討好：一直黏過來
      if (f.k === 'eff') f.x += (Math.sin(f.ph * 4) > 0 ? 1 : -1) * 150 * dt;   // 效率陷阱：Z 字形
      if (f.k === 'two') {   // 言行不一：每 0.8 秒翻面、換方向
        var side = Math.floor(f.age / 0.8) % 2 ? 1 : -1; f.flip = side; f.x += side * 90 * dt;
      }
      if (f.vx) f.x += f.vx * dt;
      if (f.k !== 'orb' && (f.x < r || f.x > W - r)) { f.x = Math.min(Math.max(f.x, r), W - r); if (f.vx) f.vx = -f.vx; }
      if (!f.dead && Math.abs(f.y - shipY) < r + 12 && Math.abs(f.x - s.x) < r + 10) {
        f.dead = true; s.en = Math.max(0, s.en - DRAIN); s.hit = 0.6; s.slow = 0.7; burst(f.x, f.y, F.color, 6);
        if (!s.drainShown && quiet()) { s.drainShown = true; say('ginni', F.zh ? '“' + F.zh + '” touched the ship, and a little energy drained away…' : 'An orb from the nebula drained some energy…'); }
      }
    });
    var b = s.boss;
    s.shots.forEach(function (sh) {
      s.foes.forEach(function (f) {
        var r = rOf(f);
        if (sh.dead || f.dead || Math.abs(sh.x - f.x) > r + 3 || Math.abs(sh.y - f.y) > r + 8) return;
        sh.dead = true; s.hits++; f.flash = 0.08;
        if (--f.hp <= 0) kill(f);
      });
      if (!sh.dead && b && b.on) {
        var p = bossPos(), dx = sh.x - p.x, dy = sh.y - p.y;
        if (dx * dx + dy * dy < 54 * 54) {
          var kk = bossK(), eye = Math.abs(dx) < EYE_W * kk && Math.abs(dy) < EYE_H * kk;
          sh.dead = true; s.hits++; b.hp -= eye ? 3 : 1; b.flash = 0.08; burst(sh.x, sh.y, '#f2c46b', eye ? 6 : 2);
          if (eye) eyeHit();
        }
      }
    });
    s.shots = s.shots.filter(function (sh) { return !sh.dead && sh.y > -20; });
    s.foes = s.foes.filter(function (f) { return !f.dead && f.y < H + 40 && f.x > -40 && f.x < W + 40; });
    s.fx.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    s.fx = s.fx.filter(function (p) { return p.life > 0; });

    // 魔王：最後一則訊號過去之後出現；出現期間航程時間停住，等這一戰結束
    if (!b && s.t >= BOSS_AT) {
      b = s.boss = { on: true, t: 0, hp: BOSS_HP, next: 2.5, flash: 0, fade: 0 };
      say('julian', '<b>Inner-Drain Nebula</b> detected ahead. It doesn’t attack; it only drains your energy.');
    }
    if (b && b.on) {
      b.t += dt; b.flash -= dt;
      if (b.t > 4 && !b.said2) { b.said2 = true; say('ginni', 'It isn’t trying to defeat you. It wants you tired enough to give up. Aim for the eye in the middle!'); }
      var p = bossPos();
      // 星雲的吸力：船會被慢慢拉到它正下方（光球最好瞄的位置）
      var pull = (p.x - s.x) * 0.35 * dt; s.x += pull; s.tx += pull;
      if (b.t > b.next) {
        b.next = b.t + 1.1 + Math.random() * 0.6;
        var fall = (shipY - p.y) / (FOES.orb.vy + 60 * speed());
        s.foes.push({ k: 'orb', x: p.x, y: p.y + 30, hp: 1, ph: 0, age: 0, vx: (s.x - p.x) / Math.max(fall, 0.5) });
      }
      if (b.hp <= BOSS_HP / 2 && !b.saidHalf && quiet()) { b.saidHalf = true; say('ginni', 'It’s shrinking! Keep going~'); }
      if (b.hp <= 0) {
        b.on = false; s.bossDone = 'win'; s.foes = [];
        // 打散後化成星光（金羽的金、白羽的白），替星羽號照出往 LSA-711 的路
        burst(p.x, p.y, '#f2c46b', 60); burst(p.x, p.y, '#eef3ff', 30);
        say('julian', 'The Inner-Drain Nebula has cleared. The way ahead is bright.');
      } else if (b.t >= BOSS_MAX && !b.saidHint && quiet()) {
        // Robert 2026-12-03：魔王要打完才結束，不再時間到自動繞過；拖太久只給提示
        b.saidHint = true;
        say('julian', s.touchMode ? 'Hold your fire. Wait for the energy ring to turn gold, line it up, and swipe up.' : 'Hold your fire. Wait for the energy ring to turn gold, line it up, and right-click.');
      }
    }
    if (b && !b.on && b.fade > 0) b.fade -= dt;
  }

  function battleDraw(font) {
    var b = s.boss;
    if (b && (b.on || b.fade > 0)) {
      var p = bossPos(), k = 0.55 + 0.45 * Math.max(0, b.hp) / BOSS_HP;   // 越打越小
      ctx.save(); ctx.globalAlpha = b.on ? 1 : Math.max(0, b.fade / 1.5); ctx.translate(p.x, p.y);
      // 漩渦：幾道往中心捲的暗色弧線，慢慢轉
      for (var i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.strokeStyle = i % 2 ? '#3b3f4a' : '#5a5f6a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, (40 + i * 10) * k, b.t * 1.4, b.t * 1.4 + 2.2); ctx.stroke();
      }
      ctx.fillStyle = '#050608'; ctx.beginPath(); ctx.arc(0, 0, 40 * k, 0, Math.PI * 2); ctx.fill();
      // 半閉的眼：被打到時閃白
      ctx.fillStyle = b.flash > 0 ? '#ffffff' : '#c96a5a';
      ctx.beginPath(); ctx.moveTo(-26 * k, 0); ctx.quadraticCurveTo(0, -12 * k, 26 * k, 0); ctx.quadraticCurveTo(0, 12 * k, -26 * k, 0); ctx.fill();
      ctx.fillStyle = '#050608'; ctx.beginPath(); ctx.arc(Math.sin(b.t * 2) * 7 * k, 0, 5 * k, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (b.on) {
        var bw = W - 40;
        ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(20, 12, bw, 4);
        ctx.fillStyle = '#c96a5a'; ctx.fillRect(20, 12, bw * Math.max(0, b.hp) / BOSS_HP, 4);
        ctx.font = font; ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.fillText('Inner-Drain Nebula', 20, 32);
      }
    }
    ctx.font = font; ctx.textAlign = 'center';
    var shipY = H - 70;
    s.foes.forEach(function (f) {
      // 背景程式偷吸能量時：一條虛線連到船
      if (f.leech) {
        ctx.save(); ctx.strokeStyle = FOES.bg.color; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
        ctx.lineDashOffset = -s.t * 30; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(s.x, shipY); ctx.stroke(); ctx.restore();
      }
    });
    s.foes.forEach(function (f) {
      var F = FOES[f.k], r = rOf(f);
      ctx.save(); ctx.translate(f.x, f.y); ctx.strokeStyle = ctx.fillStyle = f.flash > 0 ? '#ffffff' : F.color; ctx.lineWidth = 2;
      if (f.flash > 0) f.flash -= 1 / 60;
      if (f.k === 'fake') {         // 假脆弱：心形＋一道裂痕
        ctx.beginPath(); ctx.moveTo(0, r * 0.9);
        ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.6, -r * 1.1, 0, -r * 0.35);
        ctx.bezierCurveTo(r * 0.6, -r * 1.1, r * 1.3, -r * 0.1, 0, r * 0.9);
        ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -r * 0.35); ctx.lineTo(-r * 0.2, 0); ctx.lineTo(r * 0.15, r * 0.25); ctx.lineTo(0, r * 0.6); ctx.stroke();
      } else if (f.k === 'bg') {    // 背景程式：一直轉的讀取圈
        ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, f.ph * 6, f.ph * 6 + 1.8); ctx.stroke();
      } else if (f.k === 'wait') {  // 再等等看：沙漏，被打一下少一截沙
        ctx.beginPath(); ctx.moveTo(-r * 0.7, -r); ctx.lineTo(r * 0.7, -r); ctx.lineTo(-r * 0.7, r); ctx.lineTo(r * 0.7, r); ctx.closePath(); ctx.stroke();
        ctx.globalAlpha = 0.6; var sand = f.hp / F.hp;
        ctx.beginPath(); ctx.moveTo(-r * 0.7 * sand, r - r * sand); ctx.lineTo(r * 0.7 * sand, r - r * sand); ctx.lineTo(r * 0.7, r); ctx.lineTo(-r * 0.7, r); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (f.k === 'eff') {   // 效率陷阱：閃電
        ctx.beginPath(); ctx.moveTo(r * 0.3, -r); ctx.lineTo(-r * 0.5, r * 0.1); ctx.lineTo(r * 0.1, r * 0.1); ctx.lineTo(-r * 0.3, r); ctx.lineTo(r * 0.5, -r * 0.1); ctx.lineTo(-r * 0.1, -r * 0.1); ctx.closePath();
        ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
      } else if (f.k === 'two') {   // 言行不一：半黑半白，翻面時左右對調
        ctx.scale(f.flip || 1, 1);
        ctx.fillStyle = '#2a2d33'; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5); ctx.fill();
        ctx.fillStyle = f.flash > 0 ? '#ffffff' : F.color; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      } else if (f.k === 'loop') {  // 事後內耗：↺ 繞回原點的箭頭
        ctx.beginPath(); ctx.arc(0, 0, r * 0.8, -Math.PI * 0.35, Math.PI * 1.45); ctx.stroke();
        var ax = Math.cos(-Math.PI * 0.35) * r * 0.8, ay = Math.sin(-Math.PI * 0.35) * r * 0.8;
        ctx.beginPath(); ctx.moveTo(ax - 6, ay - 3); ctx.lineTo(ax, ay); ctx.lineTo(ax - 1, ay + 7); ctx.stroke();
      } else if (f.k === 'cmp') {          // 鏡片：轉動的菱形
        ctx.rotate(f.ph * 2); ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, 0); ctx.closePath();
        ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
      } else if (f.k === 'anx') {   // 焦慮：每一格都在抖的鋸齒
        ctx.beginPath();
        for (var j = 0; j < 7; j++) { var x = -r + j * r / 3, y = (j % 2 ? -1 : 1) * (5 + Math.random() * 5); if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      } else if (f.k === 'plz') {   // 討好：泡泡＋反光；被打一下會變淡
        ctx.globalAlpha = f.hp < F.hp ? 0.15 : 0.3; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.stroke(); ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, Math.PI, Math.PI * 1.6); ctx.stroke();
      } else {                      // 光球
        ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      if (F.zh && !f.small) { ctx.globalAlpha = 0.8; ctx.fillStyle = F.color; ctx.fillText(F.zh, f.x, f.y + r + 15); ctx.globalAlpha = 1; }
    });
    ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5; ctx.beginPath();
    s.shots.forEach(function (sh) { ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x, sh.y + 14); });
    ctx.stroke();
    s.fx.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); });
    ctx.globalAlpha = 1;
    // 軌道炮：蓄力時船頭的白金光點越來越大（加一條淡淡的瞄準線）；發射後一道貫穿畫面的光柱，外橘內白，慢慢收窄淡掉
    var R = s.rail;
    if (R) {
      var nose = shipY - 34;
      if (R.full) {
        // 滿載：蓄力時整個畫面慢慢染金；發射後一道和畫面一樣寬的光牆，外金內白，從上往下淡掉
        if (R.t < RAIL_CHARGE) {
          var cf = R.t / RAIL_CHARGE;
          ctx.globalAlpha = 0.18 * cf; ctx.fillStyle = RAIL_GOLD; ctx.fillRect(0, 0, W, nose);
          ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(R.x, nose, 4 + cf * 10, 0, Math.PI * 2); ctx.fill();
        } else {
          var af = Math.max(0, 1 - (R.t - RAIL_CHARGE) / RAIL_SHOW);
          ctx.globalAlpha = af * 0.55; ctx.fillStyle = RAIL_GOLD; ctx.fillRect(0, 0, W, nose);
          ctx.globalAlpha = af * 0.8; ctx.fillStyle = C.accent; ctx.fillRect(W * 0.08 * (1 - af), 0, W * (1 - 0.16 * (1 - af)), nose);
          ctx.globalAlpha = af * 0.9; ctx.fillStyle = '#ffffff'; ctx.fillRect(W / 2 - W * 0.2 * af, 0, W * 0.4 * af, nose);
        }
        ctx.globalAlpha = 1;
      } else if (R.t < RAIL_CHARGE) {
        var c = R.t / RAIL_CHARGE;
        ctx.globalAlpha = 0.15 + c * 0.2; ctx.strokeStyle = RAIL_GOLD; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(R.x, nose); ctx.lineTo(R.x, 0); ctx.stroke();
        ctx.globalAlpha = 0.35; ctx.fillStyle = RAIL_GOLD; ctx.beginPath(); ctx.arc(R.x, nose, 6 + c * 16, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(R.x, nose, 3 + c * 6, 0, Math.PI * 2); ctx.fill();
      } else {
        var a = Math.max(0, 1 - (R.t - RAIL_CHARGE) / RAIL_SHOW);
        // 外圈＝殺傷範圍（整段光柱期間都維持這個寬度），內圈亮帶從同寬慢慢收窄
        ctx.globalAlpha = a * 0.45; ctx.fillStyle = C.accent; ctx.fillRect(R.x - RAIL_W / 2, 0, RAIL_W, nose);
        ctx.globalAlpha = a * 0.9; ctx.fillRect(R.x - RAIL_W / 2 * (0.4 + 0.6 * a), 0, RAIL_W * (0.4 + 0.6 * a), nose);
        ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.fillRect(R.x - 5 * a, 0, 10 * a, nose);
        // 光柱邊緣往外散的火花
        ctx.fillStyle = RAIL_GOLD;
        for (var q = 0; q < 14; q++) ctx.fillRect(R.x + (Math.random() < 0.5 ? -1 : 1) * (RAIL_W / 2 + Math.random() * 18 * (1 - a + 0.3)), Math.random() * nose, 2, 2);
        ctx.globalAlpha = 1;
      }
    }
    // 能量畫在船身外圈（draw() 的 shipRing），不在畫布角落；2026-12-03 先試過放在左下右下發射鈕的外圈，鈕後來拿掉了
  }

  function step(dt) {
    if (!(s.boss && s.boss.on)) s.t += dt;   // 魔王戰期間航程時間停住
    var sp = speed();
    if (s.hit > 0) { s.hit -= dt; if (s.hit <= 0) s.slow = 1; }
    if (s.key) s.tx = s.x + s.key * 320 * dt;
    s.tx = Math.min(Math.max(s.tx, 20), W - 20);
    // 戰艦模式手指拖曳時跟得緊一點（2026-12-03 Robert 手機試玩：比較不好操縱）；其他時候維持原本的滑順
    s.x += (s.tx - s.x) * Math.min(1, dt * (s.battle && drag ? 20 : 10));
    var shipY = H - 70;

    s.stars.forEach(function (st) {
      st.y += st.z * 420 * sp * dt + 6 * dt;
      if (st.y > H) { st.y -= H; st.x = Math.random() * W; }
    });

    if (s.battle) {
      // 戰艦模式的開場教學（2026-12-03 Robert：子琦和雙宇輪流講，手機和電腦說的不一樣）：
      //   0 秒 雙宇開場 → 2.5 秒 子琦教操作 → 7 秒 雙宇講能量環和軌道炮（前一句至少留 2.5 秒讀）
      if (s.t >= 2.5 && !s.departShown) { s.departShown = true; say('ginni', TOUCH ? BATTLE_HOW_TOUCH : BATTLE_HOW_MOUSE); }
      if (s.t >= 7 && !s.ringShown && quiet()) { s.ringShown = true; say('julian', TOUCH ? BATTLE_RING_TOUCH : BATTLE_RING_MOUSE); }
      // 曲速的廣播在戰艦模式省略（頁首已經寫著「曲速」），把時間留給教學
    } else {
      if (s.t >= 2.5 && !s.departShown) { s.departShown = true; say('julian', 'We have cleared The Loop. Departing in normal mode.'); }
      if (warp() && !s.warpShown) { s.warpShown = true; say('julian', 'Leaving Earth’s gravity well. Warp bubble deployed. Destination LSA-711, 38 light-years.'); }
    }
    if (s.t >= (WARP_ON + WARP_OFF) / 2 && !s.halfShown) { s.halfShown = true; if (s.t - s.saidAt > 2) say('julian', 'Past the halfway point. 19 light-years to go.'); }
    if (s.t >= WARP_OFF && !s.exitShown) { s.exitShown = true; say('julian', 'Warp boundary reached. Disengaging warp. Three rings ignited, beginning to slow down.'); }
    // 快抵達前，座艙長子琦介紹 LSA-711（Robert 2026-11-07 給的設定：類地行星、和地球差不多大、帶著土星那樣的環、兩顆恆星）
    if (s.t >= WARP_OFF + 3 && !s.sunShown) { s.sunShown = true; say('ginni', 'Look! The one shining white is Whitewing, and the golden one is Goldwing. LSA-711 has two suns, you know.'); }
    if (s.t >= WARP_OFF + 7 && !s.planetShown) { s.planetShown = true; say('ginni', 'That’s LSA-711 ahead: a rocky planet about the size of Earth, with a ring around it like Saturn’s~'); }

    // 雜訊：撞到不會結束航程，只會減速 1 秒（LSA 不是在比誰比較厲害）
    if (!s.battle && s.t > s.nextNoise && s.t < WARP_OFF - 2) {   // 戰艦模式改由內耗碎片取代雜訊
      var w = 26 + Math.random() * 40;
      s.noise.push({ x: Math.random() * (W - w), y: -40, w: w, h: 14 + Math.random() * 18 });
      s.nextNoise = s.t + 0.7 + Math.random() * 0.9;
    }
    s.noise.forEach(function (n) {
      n.y += 260 * sp * dt + 40 * dt;
      if (!n.done && n.y + n.h > shipY - 26 && n.y < shipY + 26 && s.x + 7 > n.x && s.x - 7 < n.x + n.w) {
        n.done = true; s.hit = 1; s.slow = 0.45;
        // 剛接到訊號時不要馬上蓋掉那則訊號的標題
        if (s.t - s.saidAt > 2.5) say('ginni', 'Oops, blocked by some noise. Give it a moment~');
      }
    });
    s.noise = s.noise.filter(function (n) { return n.y < H + 40; });
    if (s.battle) battleStep(dt, shipY);

    s.sig.forEach(function (g) {
      if (!g.on && s.t >= g.at) g.on = true;
      if (!g.on || g.taken) return;
      g.y += 200 * Math.max(sp, 0.6) * dt;
      var dx = g.x - s.x, dy = g.y - shipY;
      if (dx * dx + dy * dy < 30 * 30) {
        g.taken = true; s.got.push(g.id);
        var d = window.LSA_FINDER.docs[g.id];
        say('ginni', sigLine(d, s.got.length));
      }
    });

    var ly = Math.min(38, Math.max(0, 38 * (s.t - WARP_ON) / (WARP_OFF - WARP_ON)));
    hud.textContent = (s.boss && s.boss.on ? 'In battle ' : warp() ? 'Warp ' : s.t < WARP_ON ? 'Normal · departing ' : 'Normal · slowing ') + ly.toFixed(1) + '/38 light-years · signals ' + s.got.length + '/' + SIGNALS;
    if (s.t >= FLIGHT) finish();
  }

  function draw() {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    var sp = speed();
    ctx.strokeStyle = C.star; ctx.fillStyle = C.star;
    s.stars.forEach(function (st) {
      ctx.globalAlpha = 0.35 + st.z * 0.5;
      var len = warp() ? st.z * 26 * sp + 1 : 1.5;
      ctx.fillRect(st.x, st.y - len, st.z > 0.7 ? 1.6 : 1, len);
    });
    ctx.globalAlpha = 1;

    var font = '12px ' + getComputedStyle(document.body).fontFamily;
    // 出發：地球軌道上的 The Loop（設定集：直徑約 1 km 的第二代重力場站，外環不轉、中央有中心塔）
    if (s.t < 7) {
      var a = Math.max(0, 1 - s.t / 7), oy = H - 30 + s.t * 26;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#16324a';                                     // 地球：畫面底部露出一段弧線
      ctx.beginPath(); ctx.arc(W / 2, oy + W * 0.95, W * 1.05, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4f86b8'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = C.star; ctx.lineWidth = 3;                   // The Loop 外環（斜看成橢圓）
      ctx.beginPath(); ctx.ellipse(W / 2, oy - 40, W * 0.44, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1; ctx.beginPath();                            // 輻條＋中心塔
      for (var i = 0; i < 6; i++) { var g = i * Math.PI / 3; ctx.moveTo(W / 2, oy - 40); ctx.lineTo(W / 2 + Math.cos(g) * W * 0.44, oy - 40 + Math.sin(g) * 30); }
      ctx.stroke();
      ctx.fillStyle = C.star; ctx.beginPath(); ctx.ellipse(W / 2, oy - 40, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(W / 2 - 2, oy - 62, 4, 22);
      ctx.font = font; ctx.textAlign = 'left';
      // 字放在左側，不要和停在中間的船身疊在一起
      ctx.fillText('The Loop', W * 0.06, oy - 78);
      ctx.fillStyle = '#7fa8cc'; ctx.fillText('Earth orbit', W * 0.06, oy - 62);
      ctx.globalAlpha = 1;
    }
    // 解除曲速後：雙星系的兩顆太陽，白羽（冷白、較亮）與金羽（暖金）
    if (s.t >= WARP_OFF) {
      ctx.globalAlpha = Math.min(1, (s.t - WARP_OFF) / 2);
      // 放在左側中段：之後 LSA-711 從上方變大時，才不會把兩顆太陽擋住
      // Robert 2026-11-07：兩顆太陽放大一點；外圈淡淡的光暈，看得出是會發光的恆星，不是行星
      var sx = W * 0.14, sy = H * 0.62, k = ctx.globalAlpha;   // 放在星球最大時的下緣之下，不會被擋住
      [[sx, sy, 12, '#eef3ff'], [sx + 40, sy + 6, 9, '#f2c46b']].forEach(function (st) {
        ctx.globalAlpha = k * 0.18; ctx.fillStyle = st[3];
        ctx.beginPath(); ctx.arc(st[0], st[1], st[2] * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(st[0], st[1], st[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.font = font; ctx.textAlign = 'center'; ctx.fillStyle = C.star;
      ctx.fillText('Whitewing', sx, sy + 34); ctx.fillText('Goldwing', sx + 40, sy + 34);
      ctx.globalAlpha = 1;
    }
    // 抵達：LSA-711 和它的軌道站
    if (s.t > FLIGHT - 8) {
      var k = (s.t - (FLIGHT - 8)) / 8, r = 20 + k * W * 0.32, py = -r + k * (H * 0.32 + r);
      // 星環分前後兩半畫（Robert 2026-11-16：原本整圈畫在星球上面，後半圈透過星球看得到，像透明的）：
      // 先畫後半圈（上半弧），再畫星球蓋住它，最後畫前半圈（下半弧）
      ctx.strokeStyle = C.data; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(W / 2, py, r * 1.5, r * 0.32, -0.2, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#1c2a30'; ctx.beginPath(); ctx.arc(W / 2, py, r, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W / 2, py, r * 1.5, r * 0.32, -0.2, 0, Math.PI); ctx.stroke();
      ctx.font = font;
      ctx.fillStyle = C.data; ctx.textAlign = 'center'; ctx.fillText('LSA-711', W / 2, py + r + 22);
    }

    ctx.fillStyle = C.noise;
    s.noise.forEach(function (n) {
      ctx.globalAlpha = n.done ? 0.25 : 0.85;
      for (var i = 0; i < 4; i++) ctx.fillRect(n.x + Math.random() * n.w * 0.6, n.y + i * n.h / 4, n.w * (0.3 + Math.random() * 0.5), n.h / 5);
    });
    ctx.globalAlpha = 1;

    s.sig.forEach(function (g) {
      if (!g.on || g.taken || g.y > H + 30) return;
      var p = 1 + Math.sin(s.t * 5 + g.at) * 0.15;
      ctx.strokeStyle = C.data; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(g.x, g.y, 14 * p, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = C.data; ctx.beginPath(); ctx.arc(g.x, g.y, 4, 0, Math.PI * 2); ctx.fill();
    });
    if (s.battle) battleDraw(font);

    // 星羽號：素材是機頭朝右的側視圖，轉 90 度讓機頭朝上
    var shipY = H - 70, blink = s.hit > 0 && Math.floor(s.t * 12) % 2;
    ctx.save(); ctx.translate(s.x, shipY); ctx.rotate(-Math.PI / 2);
    if (warp()) {
      // 曲速：船身外一圈曲速泡，尾端不噴火（設定集：三環通電產生曲速泡）
      ctx.strokeStyle = '#cfe3ff'; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.ellipse(-2, 0, 42, 16, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      // 常規模式：三環往後噴出藍白色等離子體（側視只看得到兩環）
      ctx.fillStyle = '#bfe0ff'; ctx.globalAlpha = 0.75;
      var f = 10 + Math.random() * 6;
      ctx.fillRect(-32 - f, -5, f, 2.4); ctx.fillRect(-32 - f * 0.8, 1.5, f * 0.8, 2.4);
    }
    ctx.globalAlpha = blink ? 0.4 : 1;
    if (s.battle) {   // 戰艦模式：機身兩側多出兩管雷射砲（網站橘）
      ctx.fillStyle = C.accent; ctx.fillRect(2, -13, 18, 3); ctx.fillRect(2, 10, 18, 3);
    }
    if (SHIP.complete && SHIP.naturalWidth) ctx.drawImage(SHIP, -32, -8.5, 64, 17);
    ctx.restore(); ctx.globalAlpha = 1;
    if (s.battle) shipRing(shipY);
  }

  // 能量環（2026-12-03 Robert）：船身外一圈，從正上方順時針，一圈＝滿。
  //   平常青色；不夠射一發變紅；集滿變金色、發亮、下面寫「軌道炮就緒」。手機電腦都一樣。
  function shipRing(y) {
    var full = s.en >= EN_MAX && !s.rail, low = s.en < SHOT_COST, r = 40;
    var c = full ? RAIL_GOLD : low ? '#d0705c' : C.data;
    ctx.save(); ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(s.x, y, r, 0, Math.PI * 2); ctx.stroke();
    if (full) {
      ctx.fillStyle = RAIL_GOLD; ctx.globalAlpha = 0.08; ctx.beginPath(); ctx.arc(s.x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.shadowColor = RAIL_GOLD; ctx.shadowBlur = 10 + 6 * Math.sin(s.t * 8); ctx.lineWidth = 4;
    }
    ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(s.x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, Math.max(0, s.en) / EN_MAX)); ctx.stroke();
    // 第二圈、第三圈（第二發、滿載）：一圈一圈往外畫，集滿一樣是金色；三圈全滿時最外圈加粗、呼吸得更快
    var glow = ctx.shadowBlur, rings = 1;
    for (var i = 1; i < EN_CAP / EN_MAX; i++) {
      if (s.en <= i * EN_MAX) break;
      rings = i + 1;
      var done = s.en >= (i + 1) * EN_MAX, top = s.en >= EN_CAP;
      ctx.lineWidth = top && i === 2 ? 4 + 1.5 * Math.sin(s.t * 14) : 3;
      ctx.shadowBlur = done ? (top ? 16 + 10 * Math.sin(s.t * 14) : glow) : 0;
      ctx.beginPath(); ctx.arc(s.x, y, r + 7 * i, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, (s.en - i * EN_MAX) / EN_MAX)); ctx.stroke();
    }
    ctx.restore();
    if (full) {
      var nr = Math.floor(s.en / EN_MAX), word = nr >= 3 ? 'Fully loaded!' : nr === 2 ? 'Railgun ready ×2' : 'Railgun ready';
      ctx.font = (nr >= 3 ? 'bold 13px ' : '12px ') + getComputedStyle(document.body).fontFamily; ctx.textAlign = 'center'; ctx.fillStyle = RAIL_GOLD;
      ctx.fillText(word + (s.touchMode || TOUCH ? ' · swipe up' : ' · right-click'), s.x, y + r + 16 + 7 * (rings - 1));
    }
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
    if (!s || s.done) return;
    s.paused = p; s.last = 0;
    pauseBtn.textContent = p ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(p));
    if (p) { hud.textContent += ' · paused'; } else if (!raf) raf = requestAnimationFrame(loop);
  }

  function list(ids) {
    return '<ol>' + ids.map(function (i) {
      var d = window.LSA_FINDER.docs[i];
      return '<li><a href="' + esc(href(d)) + '"' + (isExt(d) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(d.t) + '</a>' +
        '<span class="log">' + esc(d.d) + ' · ' + esc(d.r) + (isExt(d) ? ' · Vocus' : ' · Read here') + '</span>' +
        (d.m ? '<span class="voy-mood">Good for: ' + esc(d.m) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  // ===== 紀念登機證（2026-11-17，Robert：讓讀者透過遊戲做出客製化登機證，可下載）=====
  // 只在讀者的瀏覽器裡用 Canvas 畫成 PNG：網站沒有資料庫，名字不送出、只記在這台裝置（localStorage）。
  // 艙等照這趟接到幾則訊號決定（Robert 2026-11-17 定）：8 則白羽艙、6～7 金羽艙、3～5 銀羽豪華艙、0～2 銀羽艙。
  //   規則不寫在遊戲頁上，抵達後由子琦廣播宣布（讀者好奇就會再飛一次）。
  // 票面配色只看艙等、不分網站深淺色（Robert：「那樣卡片變數太多」）：白羽艙象牙白、金羽艙黑底金線、銀羽兩艙深色系。
  // 版面參考 GrokBot 2026-11-17 的「三艙等票卡」：照片為主、細幾何線條、下方存根放 GATE＋條碼＋星芒。
  var CLS = {
    W:    { zh: 'Whitewing First',     en: 'FIRST CLASS',     bg: '#f6f2e9', line: '#c2a66a', ink: '#1e1c19', muted: '#7e776a', hi: '#a8843f', frames: 2, mark: 'light' },
    G:    { zh: 'Goldwing Business',     en: 'BUSINESS',        bg: '#0e0d0b', line: '#c9a45c', ink: '#f2ebdb', muted: '#a69a80', hi: '#d9b56a', frames: 1, mark: 'dark' },
    'S+': { zh: 'Silverwing Deluxe', en: 'PREMIUM ECONOMY', bg: '#111a29', line: '#c5ccd6', ink: '#e9edf3', muted: '#93a0b3', hi: '#e9edf3', frames: 2, mark: 'dark' },
    S:    { zh: 'Silverwing',     en: 'ECONOMY',         bg: '#131821', line: '#7f8896', ink: '#e2e5ea', muted: '#8b939f', hi: '#cfd5dd', frames: 1, mark: 'dark' }
  };
  function tierOf(n) { return n >= 8 ? 'W' : n >= 6 ? 'G' : n >= 3 ? 'S+' : 'S'; }
  // 子琦宣布艙等（台詞 Claude 草擬，Robert 可改）
  function tierLine(t, n) {
    if (t === 'W') return 'All 8 signals received! Congratulations, you’ve been upgraded to <b>Whitewing First</b>. Please board through the private lane~';
    if (t === 'G') return 'You received ' + n + ' signals, so this trip you’re in <b>Goldwing Business</b>. The Goldwing Lounge is ready for you~';
    if (t === 'S+') return 'You received ' + n + ' signals, so you’re in <b>Silverwing Deluxe</b>. You can stretch your legs a little more~';
    return (n ? 'You received ' + n + ' signals. ' : 'Every signal slipped past this time. That’s all right. ') + 'You’re in <b>Silverwing</b>. Maybe an upgrade on the next flight~';
  }
  function pad(k) { return (k < 10 ? '0' : '') + k; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  // 座位編碼照 product.md §5：白羽艙 W-01A（套房＋床位）、金羽艙 G-D3-12、銀羽豪華艙 S+-D4-08、銀羽艙 S-D4-36
  function seatOf(t) {
    if (t === 'W') return 'W-' + pad(rnd(1, 8)) + (Math.random() < 0.5 ? 'A' : 'K');
    if (t === 'G') return 'G-D' + rnd(2, 3) + '-' + pad(rnd(1, 24));
    if (t === 'S+') return 'S+-D4-' + pad(rnd(1, 20));
    return 'S-D' + rnd(4, 5) + '-' + pad(rnd(1, 60));
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function img(src) { var i = new Image(); i.src = src; return i; }
  var PHOTO = img(root.getAttribute('data-photo')), MARK = img(root.getAttribute('data-mark')), MARKL = img(root.getAttribute('data-mark-light'));
  // 卡面（2026-11-30 Robert：「卡面需要有變化才好玩」）：每個艙等一個卡池，抵達時抽一張；約 1/8 機率抽到稀有款（R）。
  // 卡池由建站程式寫在 data-cards（每張已經裁成直式、橫式相框剛好的大小）；沒有卡池時照舊用 data-photo 那張。
  var CARDS = {};
  try { CARDS = JSON.parse(root.getAttribute('data-cards') || '{}'); } catch (e) {}
  function pickCard(t) {
    var rare = !!(CARDS.R && CARDS.R.length) && Math.random() < 1 / 8;
    var pool = rare ? CARDS.R : CARDS[t];
    if (!pool || !pool.length) return { rare: false, tall: PHOTO, wide: PHOTO };
    var p = pool[Math.floor(Math.random() * pool.length)];
    return { rare: rare, tall: img(p[0]), wide: img(p[1]) };
  }
  var NAME_KEY = 'voy-name';
  function savedName() { try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; } }
  // 換成自己的照片（2026-12-03 讀者許願）：照片占滿卡面相框。存的是縮小過的原圖＋焦點（cx, cy 是照片上的比例位置）＋放大倍數，
  // 直式、橫式相框比例不同，各自用同一個焦點套上去，裁一次兩種都能用。只存在讀者這台裝置的 localStorage，不上傳。
  var PH_KEY = 'voy-photo';
  function savedPhoto() {
    try {
      var d = JSON.parse(localStorage.getItem(PH_KEY) || 'null');
      return d && d.src ? { im: img(d.src), cx: d.cx, cy: d.cy, z: d.z } : null;
    } catch (e) { return null; }
  }

  // ---- 畫圖小工具 ----
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  // 四芒星（星芒標誌同一個形狀）：四個尖角用往中心凹的曲線連起來
  function sparkle(g, cx, cy, r) {
    g.beginPath(); g.moveTo(cx, cy - r);
    g.quadraticCurveTo(cx, cy, cx + r, cy); g.quadraticCurveTo(cx, cy, cx, cy + r);
    g.quadraticCurveTo(cx, cy, cx - r, cy); g.quadraticCurveTo(cx, cy, cx, cy - r); g.fill();
  }
  var BODY = getComputedStyle(document.body).fontFamily;
  var MONO = getComputedStyle(document.documentElement).getPropertyValue('--font-log') || 'monospace';
  function txt(g, str, x, y, size, color, o) {
    o = o || {};
    g.font = (o.weight || 400) + ' ' + size + 'px ' + (o.mono ? MONO : BODY);
    g.fillStyle = color; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = (o.sp || 0) + 'px';
    // 太長就縮小字級塞進寬度（例如很長的名字），不會跑出票面
    if (o.max) { var s0 = size; while (s0 > 12 && g.measureText(str).width > o.max) { s0 -= 2; g.font = (o.weight || 400) + ' ' + s0 + 'px ' + (o.mono ? MONO : BODY); } }
    g.fillText(str, x, y);
    var w = g.measureText(str).width;
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    return w;
  }
  function cover(g, im, x, y, w, h, r) {
    g.save(); rr(g, x, y, w, h, r); g.clip();
    if (im.complete && im.naturalWidth) {
      var k = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
      g.drawImage(im, x + (w - iw) / 2, y, iw, ih);   // 上緣對齊：寧可切小腿也不切頭（Robert 2026-11-16）
    } else { g.fillStyle = '#2a2f36'; g.fillRect(x, y, w, h); }
    g.restore();
  }
  // 條碼：純裝飾、不帶資料（跟 Grok 版一樣）；用名字＋日期當種子，同一張票每次畫出來一樣
  function barcode(g, x, y, w, h, seed, color) {
    var v = 0; for (var i = 0; i < seed.length; i++) v = (v * 31 + seed.charCodeAt(i)) >>> 0;
    g.fillStyle = color; var cx = x;
    while (cx < x + w - 6) { v = (v * 1103515245 + 12345) >>> 0; var bw = 2 + (v >>> 16) % 5; g.fillRect(cx, y, bw, h); cx += bw + 2 + (v >>> 8) % 5; }
  }
  // 訊號點：8 顆點，亮的是這趟真的接到的則數（有資料支撐，不是裝飾）
  function dots(g, cx, y, n, c) {
    for (var i = 0; i < SIGNALS; i++) {
      var x = cx + (i - (SIGNALS - 1) / 2) * 30;
      g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2);
      if (i < n) { g.fillStyle = c.hi; g.fill(); } else { g.strokeStyle = c.muted; g.lineWidth = 1.5; g.stroke(); }
    }
  }
  function field(g, x, y, label, value, sub, c, o) {
    txt(g, label, x, y, o.ls, c.muted, { mono: true, sp: 2 });
    var w = txt(g, value, x, y + o.gap, o.vs, c.ink, { weight: 600, mono: o.mono, max: o.max });
    if (o.chip) {   // 艙等旁邊的機位代號小框（W／G／S+／S）
      g.font = '600 ' + Math.round(o.vs * 0.55) + 'px ' + MONO;
      var cw = g.measureText(o.chip).width + 18, ch = o.vs * 0.8, cx = x + w + 14, cy = y + o.gap - o.vs * 0.72;
      g.strokeStyle = c.hi; g.lineWidth = 1.5; rr(g, cx, cy, cw, ch, 6); g.stroke();
      txt(g, o.chip, cx + cw / 2, cy + ch * 0.72, Math.round(o.vs * 0.55), c.hi, { weight: 600, mono: true, align: 'center' });
    }
    if (sub) txt(g, sub, x, y + o.gap + o.ss + 14, o.ss, c.muted, { mono: true, sp: 1 });
  }
  function routeRow(g, x1, x2, yl, yc, from, to, c, size) {
    txt(g, 'FROM', x1, yl, size * 0.4, c.muted, { mono: true, sp: 3 });
    txt(g, 'TO', x2, yl, size * 0.4, c.muted, { mono: true, sp: 3, align: 'right' });
    var wf = txt(g, from, x1, yc, size, c.ink, { weight: 600, mono: true });
    g.font = '600 ' + size + 'px ' + MONO; var wt = g.measureText(to).width;
    txt(g, to, x2, yc, size, c.hi, { weight: 600, mono: true, align: 'right' });
    var a = x1 + wf + 28, b = x2 - wt - 28, my = yc - size * 0.32;
    g.strokeStyle = c.line; g.lineWidth = 1.5; g.setLineDash([6, 8]);
    g.beginPath(); g.moveTo(a, my); g.lineTo(b, my); g.stroke(); g.setLineDash([]);
    g.fillStyle = c.hi; sparkle(g, (a + b) / 2, my, size * 0.26);
  }
  // 撕票孔：虛線＋兩端挖空的半圓（PNG 在缺口和圓角是透明的，貼到任何背景都像一張真的票）
  function perforation(g, W, H, pos, vertical, c) {
    g.strokeStyle = c.line; g.lineWidth = 1.5; g.setLineDash([10, 10]); g.beginPath();
    if (vertical) { g.moveTo(pos, 40); g.lineTo(pos, H - 40); } else { g.moveTo(40, pos); g.lineTo(W - 40, pos); }
    g.stroke(); g.setLineDash([]);
    var pts = vertical ? [[pos, 0], [pos, H]] : [[0, pos], [W, pos]];
    g.save(); g.globalCompositeOperation = 'destination-out';
    pts.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 28, 0, Math.PI * 2); g.fill(); });
    g.restore();
    g.strokeStyle = c.line; g.lineWidth = 2;
    pts.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 28, 0, Math.PI * 2); g.stroke(); });
  }
  function frame(g, W, H, c) {
    g.strokeStyle = c.line; g.lineWidth = 2; rr(g, 18, 18, W - 36, H - 36, 30); g.stroke();
    if (c.frames > 1) { g.globalAlpha = 0.5; g.lineWidth = 1; rr(g, 28, 28, W - 56, H - 56, 24); g.stroke(); g.globalAlpha = 1; }
  }
  function brand(g, x, y, size, c) {
    var m = c.mark === 'light' ? MARKL : MARK;
    if (m.complete && m.naturalWidth) g.drawImage(m, x, y - size * 0.82, size * 1.3, size * 1.3);
    else { g.fillStyle = c.ink; sparkle(g, x + size * 0.6, y - size * 0.3, size * 0.55); }
    txt(g, 'STARWING', x + size * 1.6, y, size, c.ink, { weight: 600, sp: size * 0.18 });
  }

  // 稀有款的標記：相框右上角一個小牌子（艙等的強調色＋四芒星），不蓋到臉
  function rareTag(g, right, top, s, c) {
    // 膠囊寬度照文字實際量出來的寬度算（2026-11-30 Robert：寫死的寬度讓 RARE 右邊被切到，字距沒算進去）
    g.font = '600 ' + s + 'px ' + MONO;
    if ('letterSpacing' in g) g.letterSpacing = (s * 0.18) + 'px';
    var tw = g.measureText('RARE').width;
    if ('letterSpacing' in g) g.letterSpacing = '0px'; else tw += s * 0.18 * 4;
    var h = s * 1.9, w = h * 1.12 + tw + h * 0.45, x = right - w, y = top;
    g.save(); g.globalAlpha = 0.82; g.fillStyle = c.bg; rr(g, x, y, w, h, h / 2); g.fill(); g.restore();
    g.strokeStyle = c.hi; g.lineWidth = 1.5; rr(g, x, y, w, h, h / 2); g.stroke();
    g.fillStyle = c.hi; sparkle(g, x + h * 0.62, y + h / 2, s * 0.48);
    txt(g, 'RARE', x + h * 1.12, y + h * 0.69, s, c.hi, { mono: true, weight: 600, sp: s * 0.18 });
  }

  // 讀者自己的照片放進相框：焦點對準相框中心，照片一定蓋滿相框（拉到邊就停住，不露出空白）
  function placePhoto(g, P, x, y, w, h) {
    var im = P.im, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    var k = Math.max(w / iw, h / ih) * P.z, dw = iw * k, dh = ih * k;
    var dx = Math.min(x, Math.max(x + w - dw, x + w / 2 - P.cx * dw));
    var dy = Math.min(y, Math.max(y + h - dh, y + h / 2 - P.cy * dh));
    g.drawImage(im, dx, dy, dw, dh);
  }
  function photoReady(P) { return P && P.im && (P.im.tagName !== 'IMG' || (P.im.complete && P.im.naturalWidth)); }
  function photoBox(g, T, PH, x, y, w, h, r) {
    if (!photoReady(T.photo)) { cover(g, PH, x, y, w, h, r); return; }
    g.save(); rr(g, x, y, w, h, r); g.clip(); placePhoto(g, T.photo, x, y, w, h); g.restore();
  }
  // 兩種相框的大小（drawTicket 和裁切框共用，比例才會一致）
  var FRAME = { tall: [952, 880], wide: [580, 688] };

  // T＝這張票的內容：{ t: 艙等, n: 訊號數, to: 目的地, seat, date, name, card: 抽到的卡面, photo: 讀者自己的照片 }
  function drawTicket(cv2, T, wide) {
    var PH = T.card ? (wide ? T.card.wide : T.card.tall) : PHOTO;
    var c = CLS[T.t], W = wide ? 1920 : 1080, H = wide ? 768 : 1920, g = cv2.getContext('2d');
    cv2.width = W; cv2.height = H;
    g.clearRect(0, 0, W, H);
    g.save(); rr(g, 0, 0, W, H, 44); g.clip(); g.fillStyle = c.bg; g.fillRect(0, 0, W, H); g.restore();
    frame(g, W, H, c);
    var name = T.name || 'Starwing passenger', from = T.n ? 'LSA-711' : 'THE LOOP', gateLine = 'GATE 02 · Creations · 38+ light-years ahead';
    var seed = name + T.date + T.seat;
    if (!wide) {
      var P = 64, R = W - P;
      brand(g, P, 112, 34, c);
      txt(g, 'BOARDING PASS', R, 104, 30, c.ink, { mono: true, sp: 3, align: 'right', weight: 600 });
      txt(g, 'BOARDING PASS · FLIGHT SW711', R, 142, 22, c.muted, { align: 'right', sp: 1 });
      photoBox(g, T, PH, P, 176, FRAME.tall[0], FRAME.tall[1], 18);
      g.strokeStyle = c.line; g.lineWidth = 1.5; rr(g, P, 176, FRAME.tall[0], FRAME.tall[1], 18); g.stroke();
      if (T.card && T.card.rare && !T.photo) rareTag(g, R - 24, 200, 26, c);
      routeRow(g, P, R, 1126, 1190, from, T.to, c, 56);
      txt(g, gateLine, P, 1244, 24, c.muted, { sp: 1 });
      g.globalAlpha = 0.5; g.fillStyle = c.line; g.fillRect(P, 1272, W - 2 * P, 1); g.globalAlpha = 1;
      field(g, P, 1322, 'PASSENGER', name, '', c, { ls: 20, gap: 54, vs: 44, ss: 18, max: 560 });
      field(g, P + 620, 1322, 'DATE', T.date, '', c, { ls: 20, gap: 54, vs: 40, ss: 18, mono: true });
      field(g, P, 1452, 'CLASS', c.zh, c.en, c, { ls: 20, gap: 52, vs: 40, ss: 18, chip: T.t, max: 260 });
      field(g, P + 420, 1452, 'SEAT', T.seat, '', c, { ls: 20, gap: 52, vs: 40, ss: 18, mono: true });
      field(g, P + 720, 1452, 'SIGNALS', T.n + ' / ' + SIGNALS, '', c, { ls: 20, gap: 52, vs: 40, ss: 18, mono: true });
      perforation(g, W, H, 1600, false, c);
      txt(g, 'GATE', P, 1690, 22, c.muted, { mono: true, sp: 3 });
      txt(g, '02', P - 4, 1804, 116, c.ink, { mono: true, weight: 300 });
      txt(g, 'Creations', P, 1848, 24, c.muted);
      barcode(g, 330, 1668, 420, 96, seed, c.hi);
      dots(g, 540, 1810, T.n, c);
      txt(g, 'robert3h.github.io/lsa711', 540, 1862, 20, c.muted, { mono: true, align: 'center', sp: 1 });
      g.fillStyle = c.hi; sparkle(g, R - 56, 1736, 58);
      g.globalAlpha = 0.7; sparkle(g, R - 8, 1798, 20); g.globalAlpha = 1;   // 大星＋小星錯位：星芒標誌的意象
    } else {
      photoBox(g, T, PH, 40, 40, FRAME.wide[0], FRAME.wide[1], 22);
      g.strokeStyle = c.line; g.lineWidth = 1.5; rr(g, 40, 40, FRAME.wide[0], FRAME.wide[1], 22); g.stroke();
      if (T.card && T.card.rare && !T.photo) rareTag(g, 600, 60, 22, c);
      var L = 672, Rm = 1430;
      brand(g, L, 100, 30, c);
      txt(g, 'BOARDING PASS', Rm, 92, 26, c.ink, { mono: true, sp: 3, align: 'right', weight: 600 });
      txt(g, 'BOARDING PASS · FLIGHT SW711', Rm, 126, 20, c.muted, { align: 'right', sp: 1 });
      routeRow(g, L, Rm, 200, 262, from, T.to, c, 50);
      txt(g, gateLine, L, 314, 22, c.muted, { sp: 1 });
      g.globalAlpha = 0.5; g.fillStyle = c.line; g.fillRect(L, 340, Rm - L, 1); g.globalAlpha = 1;
      field(g, L, 392, 'PASSENGER', name, '', c, { ls: 18, gap: 50, vs: 40, ss: 16, max: 440 });
      field(g, L + 500, 392, 'DATE', T.date, '', c, { ls: 18, gap: 50, vs: 36, ss: 16, mono: true });
      field(g, L, 512, 'CLASS', c.zh, c.en, c, { ls: 18, gap: 48, vs: 36, ss: 16, chip: T.t, max: 230 });
      field(g, L + 340, 512, 'SEAT', T.seat, '', c, { ls: 18, gap: 48, vs: 36, ss: 16, mono: true });
      field(g, L + 590, 512, 'SIGNALS', T.n + ' / ' + SIGNALS, '', c, { ls: 18, gap: 48, vs: 36, ss: 16, mono: true });
      txt(g, 'THE LOOP → LSA-711 · robert3h.github.io/lsa711', L, 700, 18, c.muted, { mono: true, sp: 1 });
      perforation(g, W, H, 1480, true, c);
      var cx = 1700;
      txt(g, 'GATE', cx, 128, 22, c.muted, { mono: true, sp: 3, align: 'center' });
      txt(g, '02', cx, 236, 104, c.ink, { mono: true, weight: 300, align: 'center' });
      txt(g, 'Creations', cx, 280, 22, c.muted, { align: 'center' });
      txt(g, T.seat, cx, 336, 26, c.ink, { mono: true, align: 'center', weight: 600 });
      barcode(g, 1570, 372, 260, 84, seed, c.hi);
      dots(g, cx, 500, T.n, c);
      g.fillStyle = c.hi; sparkle(g, cx - 10, 620, 52);
      g.globalAlpha = 0.7; sparkle(g, cx + 44, 674, 18); g.globalAlpha = 1;
    }
  }

  function ticketHtml(T) {
    var c = CLS[T.t];
    return '<section class="voy-ticket" aria-labelledby="voy-ticket-h">' +
      '<h3 id="voy-ticket-h">Your souvenir boarding pass</h3>' +
      '<div class="deck-pick voy-orient" role="group" aria-label="Boarding pass orientation">' +
        '<button type="button" class="ver-wide" data-o="wide" aria-pressed="false"><span class="ver-tag">Suggested</span>Desktop, landscape</button>' +
        '<button type="button" class="ver-tall" data-o="tall" aria-pressed="false"><span class="ver-tag">Suggested</span>Phone, portrait</button></div>' +
      '<div class="voy-ticket-view"><canvas role="img" aria-label="Souvenir boarding pass: ' + esc(c.zh) + (T.card && T.card.rare ? ' (rare card)' : '') + ', seat ' + esc(T.seat) + ', destination ' + esc(T.to) +
        ', received ' + T.n + ' / ' + SIGNALS + ' signals"></canvas></div>' +
      '<label for="voy-name">Name on the pass<span class="opt">(optional; kept on this device only, never sent)</span></label>' +
      '<input id="voy-name" type="text" maxlength="20" autocomplete="off" placeholder="e.g. Robert">' +
      '<div class="voy-av"><span class="voy-av-h">Photo on the pass<span class="opt">(use your own if you like; it stays on this device and is never uploaded)</span></span>' +
        '<input type="file" accept="image/*" class="voy-av-file" tabindex="-1" aria-hidden="true">' +
        '<div class="voy-av-btns"><button type="button" class="btn voy-av-pick">Use my photo</button>' +
        '<button type="button" class="btn voy-av-redo" hidden>Crop again</button>' +
        '<button type="button" class="btn voy-av-del" hidden>Back to the original card</button></div>' +
        '<div class="voy-av-edit" hidden>' +
          '<canvas width="480" height="444" tabindex="0" role="img" aria-label="Photo crop area: drag the photo to move it, or use the arrow keys"></canvas>' +
          '<label class="voy-av-zoom">Zoom<input type="range" min="1" max="4" step="0.01" value="1"></label>' +
          '<button type="button" class="btn primary voy-av-ok">Done cropping</button></div></div>' +
      '<div class="actions"><button type="button" class="btn primary voy-dl">Download the pass (PNG)</button></div>' +
      '<p class="voy-note voy-dl-msg" role="status"></p></section>';
  }

  function bindTicket(T) {
    var box = result.querySelector('.voy-ticket'), view = box.querySelector('.voy-ticket-view'), c2 = view.querySelector('canvas');
    var nameIn = box.querySelector('#voy-name'), msg = box.querySelector('.voy-dl-msg'), btns = box.querySelectorAll('.voy-orient button');
    var wide = !(window.matchMedia && matchMedia('(orientation: portrait)').matches);   // 手機直拿先看直式，電腦先看橫式
    nameIn.value = T.name = savedName();
    // 2026-12-02 iPhone 下載修正（讀者回報「無法下載」）：
    //   畫好就先轉成 PNG（ready），按鈕當下直接處理，Safari 才不會擋；canvas 上疊一張幾乎透明的 <img>，手機長按才有「儲存影像」。
    var ready = null, url0 = '', prepT = 0, shot = document.createElement('img');
    shot.alt = ''; shot.setAttribute('aria-hidden', 'true');
    shot.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:.01;-webkit-touch-callout:default';
    view.style.position = 'relative'; view.appendChild(shot);
    function fileName() { return 'STARWING_SW711_' + T.t.replace('+', 'plus') + (T.card.rare ? '_RARE' : '') + '_' + T.date + (wide ? '_wide' : '_tall') + '.png'; }
    function prepare() {
      clearTimeout(prepT);
      prepT = setTimeout(function () {
        try {
          c2.toBlob(function (blob) {
            if (!blob) return;
            ready = blob;
            if (url0) URL.revokeObjectURL(url0);
            shot.src = url0 = URL.createObjectURL(blob);
          }, 'image/png');
        } catch (e) { ready = null; }   // 本機 file:// 預覽會被安全限制擋下
      }, 250);
    }
    function paint() {
      drawTicket(c2, T, wide);
      view.classList.toggle('is-wide', wide);
      [].forEach.call(btns, function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-o') === 'wide') === wide)); });
      ready = null; prepare();
    }
    [].forEach.call(btns, function (b) { b.addEventListener('click', function () { wide = b.getAttribute('data-o') === 'wide'; paint(); }); });
    nameIn.addEventListener('input', function () {
      T.name = nameIn.value.trim();
      try { localStorage.setItem(NAME_KEY, T.name); } catch (e) {}
      paint();
    });
    // ---- 換成自己的照片：選照片 → 在框裡拖曳＋放大決定範圍（登機證即時跟著變）→ 裁好了 ----
    // 選照片用系統內建的檔案選擇，iPhone 和 Android 都會跳出相簿／相機，不用分開處理。
    // 裁切框的比例跟著目前的方向（直式相框偏方、橫式相框偏高），框裡看到的就是票上的樣子。
    var av = box.querySelector('.voy-av'), avFile = av.querySelector('.voy-av-file');
    var avPick = av.querySelector('.voy-av-pick'), avRedo = av.querySelector('.voy-av-redo'), avDel = av.querySelector('.voy-av-del');
    var avEd = av.querySelector('.voy-av-edit'), ec = avEd.querySelector('canvas'), eg = ec.getContext('2d'), zoom = avEd.querySelector('input');
    var rafA = 0, lastSave = '';
    function avButtons() {
      avDel.hidden = !T.photo; avRedo.hidden = !(T.photo && avEd.hidden);
      avPick.textContent = T.photo ? 'Choose another photo' : 'Use my photo';
    }
    function edSize() {   // 裁切框寬固定 480，高照目前相框的比例
      var f = FRAME[wide ? 'wide' : 'tall'], h = Math.round(480 * f[1] / f[0]);
      if (ec.width !== 480 || ec.height !== h) { ec.width = 480; ec.height = h; }
    }
    // 把焦點拉回「照片還能蓋滿相框」的範圍：拖到邊就停住，下次拖回來不用先拖過一段空轉
    function clampP() {
      var P = T.photo, iw = P.im.naturalWidth || P.im.width, ih = P.im.naturalHeight || P.im.height;
      var w = ec.width, h = ec.height, k = Math.max(w / iw, h / ih) * P.z, hx = w / (2 * iw * k), hy = h / (2 * ih * k);
      P.cx = Math.max(hx, Math.min(1 - hx, P.cx)); P.cy = Math.max(hy, Math.min(1 - hy, P.cy));
    }
    function avUpdate() {
      cancelAnimationFrame(rafA);
      rafA = requestAnimationFrame(function () {
        if (!photoReady(T.photo)) return;
        edSize(); clampP();
        eg.clearRect(0, 0, ec.width, ec.height); placePhoto(eg, T.photo, 0, 0, ec.width, ec.height);
        paint();
      });
    }
    function avSave() {
      var P = T.photo; if (!P) return;
      // 原圖已經在選照片時縮成 JPEG data URL；這裡只多存焦點和放大倍數
      var v = JSON.stringify({ src: P.im.src, cx: P.cx, cy: P.cy, z: P.z });
      if (v === lastSave) return;
      try { localStorage.setItem(PH_KEY, v); lastSave = v; }
      catch (e) { msg.textContent = 'The photo is too large to store on this device. You can use it now, but you’ll need to choose it again next time.'; }
    }
    function avOpen() { avEd.hidden = false; zoom.value = String(T.photo.z); avButtons(); avUpdate(); }
    avPick.addEventListener('click', function () { avFile.click(); });
    avFile.addEventListener('change', function () {
      var f = avFile.files && avFile.files[0];
      avFile.value = '';   // 清掉，同一張照片再選一次也會觸發
      if (!f) return;
      var u = URL.createObjectURL(f), raw = new Image();
      raw.onload = function () {
        // 手機原圖動輒上千萬像素：先縮到長邊 1600 再存，localStorage 才放得下（約幾百 KB），畫起來也快
        var s = Math.min(1, 1600 / Math.max(raw.naturalWidth, raw.naturalHeight)), sc = document.createElement('canvas');
        sc.width = Math.round(raw.naturalWidth * s); sc.height = Math.round(raw.naturalHeight * s);
        sc.getContext('2d').drawImage(raw, 0, 0, sc.width, sc.height);
        URL.revokeObjectURL(u);
        var im = img(sc.toDataURL('image/jpeg', 0.85));
        im.onload = function () { T.photo = { im: im, cx: 0.5, cy: 0.4, z: 1 }; avOpen(); };   // 焦點略偏上：人像的臉通常在上半
      };
      raw.onerror = function () { URL.revokeObjectURL(u); msg.textContent = 'This photo can’t be read. Please try another one (JPG or PNG).'; };
      raw.src = u;
    });
    avRedo.addEventListener('click', function () { if (T.photo) avOpen(); });
    zoom.addEventListener('input', function () { if (T.photo) { T.photo.z = parseFloat(zoom.value) || 1; avUpdate(); } });
    var drag = null;
    function nudge(dx, dy) {   // dx, dy：裁切框裡的像素；換算成照片上的比例位置（往右拖＝看照片更左邊）
      var P = T.photo, iw = P.im.naturalWidth, ih = P.im.naturalHeight;
      var k = Math.max(ec.width / iw, ec.height / ih) * P.z;
      P.cx -= dx / (iw * k); P.cy -= dy / (ih * k); avUpdate();
    }
    ec.addEventListener('pointerdown', function (ev) {
      drag = { x: ev.clientX, y: ev.clientY }; ec.setPointerCapture(ev.pointerId); ev.preventDefault();
    });
    ec.addEventListener('pointermove', function (ev) {
      if (!drag || !T.photo) return;
      var f = ec.width / ec.clientWidth;   // 畫面上的 1px 換算成裁切框裡的像素
      nudge((ev.clientX - drag.x) * f, (ev.clientY - drag.y) * f);
      drag = { x: ev.clientX, y: ev.clientY };
    });
    ec.addEventListener('pointerup', function () { drag = null; });
    ec.addEventListener('pointercancel', function () { drag = null; });
    ec.addEventListener('keydown', function (ev) {
      var d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[ev.key];
      if (d && T.photo) { ev.preventDefault(); nudge(d[0], d[1]); }
    });
    avEd.querySelector('.voy-av-ok').addEventListener('click', function () {
      avEd.hidden = true; avSave(); avButtons(); avPick.focus();
    });
    avDel.addEventListener('click', function () {
      T.photo = null; avEd.hidden = true; lastSave = '';
      try { localStorage.removeItem(PH_KEY); } catch (e) {}
      avButtons(); paint(); avPick.focus();
    });
    // 切換直式／橫式時，裁切框也換成那個方向的比例
    [].forEach.call(btns, function (b) { b.addEventListener('click', function () { if (!avEd.hidden) avUpdate(); }); });
    T.photo = savedPhoto();
    if (T.photo) { lastSave = ''; T.photo.im.addEventListener('load', paint, { once: true }); }
    avButtons();
    // 圖片還沒載完時先畫一次，載完再補畫
    [T.card.tall, T.card.wide, MARK, MARKL].forEach(function (im) { if (!im.complete) im.addEventListener('load', paint, { once: true }); });
    box.querySelector('.voy-dl').addEventListener('click', function () {
      var file = fileName(), ua = navigator.userAgent || '';
      var inApp = /FBAN|FBAV|Instagram|Line\/|LinkedInApp/i.test(ua);
      var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
      var hint = inApp ? ' (If nothing happens, tap “⋯” at the top right and open this page in Safari or Chrome, or press and hold the pass above.)' : '';
      if (location.protocol === 'file:') { msg.textContent = 'Downloads don’t work in a local preview (a browser safety limit). They will on the live site.'; return; }
      if (!ready) { msg.textContent = 'The pass is still being prepared. Please press again in a second, or press and hold the pass above to save it.'; prepare(); return; }
      var f = null;
      try { f = new File([ready], file, { type: 'image/png' }); } catch (e) {}
      // 只有 iPhone／iPad 用系統分享面板（選「儲存影像」直接進相簿）；Android 的分享面板沒有存相簿，直接下載就會出現在相簿的「下載」（2026-12-02 Robert 實測三星）
      if (ios && f && navigator.canShare && navigator.share && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f] }).then(function () {
          msg.textContent = 'Done! If you chose “Save Image”, the pass is already in your photos.';
        }, function (e) {
          if (!e || e.name !== 'AbortError') msg.textContent = 'Sharing didn’t work. You can press and hold the pass above to save it.' + hint;
        });
        msg.textContent = 'Please choose “Save Image” in the menu that appears.';
        return;
      }
      var a = document.createElement('a'); a.href = URL.createObjectURL(ready); a.download = file;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      var android = /Android/i.test(ua);
      msg.textContent = (ios ? 'Download started. You’ll find it in the Files app, under Downloads: ' + file + '. To put it in your photos, press and hold the pass above.'
        : android ? 'Download started: ' + file + '. You’ll find it in the Download folder of your gallery.'
        : 'Download started: ' + file) + hint;
    });
    paint();
  }

  // 戰艦模式的擊落計分卡（Robert 2026-12-03）：九種碎片的擊落數（沒打到的變淡）、雷射和軌道炮的發射／命中、魔王結果
  function scoreCard(tot) {
    var b = s.boss, acc = s.fired ? Math.round(s.hits / s.fired * 100) : 0;
    var boss = s.bossDone === 'win' ? 'Scattered' : s.bossDone === 'pass' ? 'Flown around ( ' + Math.round(Math.max(0, b.hp) / BOSS_HP * 100) + '%)' : 'Not met';
    return '<div class="voy-score"><p class="log">DEBRIEF · Scorecard</p><ul class="voy-score-foes">' +
      FOE_ORDER.map(function (k) {
        var n = s.killBy[k] || 0;
        return '<li' + (n ? '' : ' class="is-zero"') + '><i style="--c:' + FOES[k].color + '"></i>' + FOES[k].zh + '<b>×' + n + '</b></li>';
      }).join('') + '</ul><dl>' +
      '<dt>Laser</dt><dd>Fired ' + s.fired + ', hit ' + s.hits + ' (accuracy ' + acc + '%)</dd>' +
      '<dt>Railgun</dt><dd>Fired ' + s.railN + ', hit ' + s.railHit + ', fragments cleared in one go: ' + s.railClear + '</dd>' +
      '<dt>Inner-Drain Nebula</dt><dd>' + boss + '</dd></dl>' +
      '<p class="voy-score-sum">' + (tot ? 'On this voyage, you said no to <b>' + tot + '</b> needless drains.' : 'You didn’t take on a single fragment this time. That is a choice, too.') + '</p></div>';
  }

  // ===== 總分與排行榜（Robert 2026-12-04）=====
  // 成績寫進 Robert 記按讚的那份 Google 試算表（同一個 Apps Script，新分頁「戰艦排行」），只有 Robert 看得到全部紀錄。
  //   不記 IP、不用 Cookie：只送名字（讀者自己填，可空白）、總分、各種碎片擊落數、命中率等。排序看總分。
  //   TOP10 只在打完、抵達畫面才去問，所以只有飛完一趟的人看得到。Apps Script 會用同一套公式重算總分，不直接相信網頁送來的總分。
  //   公式改了，`工具/LSA傳訊_AppsScript.gs` 的 score_() 也要一起改。
  var RANK_URL = 'https://script.google.com/macros/s/AKfycbxPF7zOsSah8MmHhBUXHvIFPNYMO0_fBYdG4oM2G9egW3bruhN4yqBLVe8m13TqyZ1t/exec';
  function battleScore(tot) {
    // 秒數取到小數一位：和送給 Apps Script 的一樣，兩邊算出來的總分才不會差 1 分（12/04 實測 1092 vs 1093）
    var b = s.boss, win = s.bossDone === 'win', bt = win ? Math.round(b.t * 10) / 10 : 0, acc = s.fired ? s.hits / s.fired : 0;
    var parts = [
      ['Fragments shot down: ' + tot + ' × 10', tot * 10],
      ['Signals received: ' + s.got.length + ' × 50', s.got.length * 50],
      ['Inner-Drain Nebula scattered', win ? 300 : 0],
      ['Quick win (' + Math.round(bt) + ' s)', win ? Math.max(0, Math.round((60 - bt) * 5)) : 0],
      ['Laser accuracy ' + Math.round(acc * 100) + '%', Math.round(acc * 200 * Math.min(1, s.fired / 20))]
    ];
    return { parts: parts, total: parts.reduce(function (a, p) { return a + p[1]; }, 0), bt: bt, acc: acc };
  }
  function rankHtml(sc) {
    return '<div class="voy-rank"><p class="log">LEADERBOARD · Battleship ranking</p>' +
      '<dl>' + sc.parts.map(function (p) { return '<dt>' + p[0] + '</dt><dd>' + p[1] + '</dd>'; }).join('') +
      '</dl><p class="voy-rank-total">Total <b>' + sc.total + '</b></p>' +
      '<form class="voy-rank-form"><label>Leave your name (12 characters at most; blank means “free-seat passenger”)<input type="text" maxlength="12" autocomplete="nickname"></label>' +
      '<div class="actions"><button type="submit" class="btn primary">Join the leaderboard</button><button type="button" class="btn voy-rank-peek">Just view the leaderboard</button></div>' +
      '<p class="voy-rank-note">Only your name and this score are recorded. No IP address, no cookies.</p></form>' +
      '<div class="voy-rank-list" aria-live="polite"></div></div>';
  }
  // 排行榜的樣式直接由這支程式加上（不動 style.css：改它要重算全站每一頁的快取指紋）
  function rankCss() {
    if (document.getElementById('voy-rank-css')) return;
    var st = document.createElement('style'); st.id = 'voy-rank-css';
    st.textContent = '.voy-rank{border:1px solid var(--rule);border-radius:12px;padding:14px 16px;margin:14px 0 6px}' +
      '.voy-rank .log{margin:0 0 10px;color:var(--data)}' +
      '.voy-rank dl{display:grid;grid-template-columns:1fr auto;gap:4px 14px;margin:0}.voy-rank dt{color:var(--muted)}.voy-rank dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}' +
      '.voy-rank-total{margin:10px 0 12px;font-weight:600;text-align:right}.voy-rank-total b{font-size:1.4em;color:#f2c46b;margin-left:6px}' +
      '.voy-rank-form label{display:block}.voy-rank-form input{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px 12px;border:1px solid var(--rule);border-radius:8px;background:transparent;color:inherit;font:inherit}' +
      '.voy-rank-note{color:var(--muted);font-size:.9em;margin:8px 0 0}' +
      '.voy-rank-list ol{margin:8px 0 0;padding-left:2em}.voy-rank-list li{padding:3px 0}.voy-rank-list li span{display:inline-block;min-width:60%}' +
      '.voy-rank-list li b{float:right;font-variant-numeric:tabular-nums}.voy-rank-list li.is-me{color:#f2c46b;font-weight:600}';
    document.head.appendChild(st);
  }
  function bindRank(sc, tot) {
    rankCss();
    var box = result.querySelector('.voy-rank');
    if (!box || !window.fetch || !window.URLSearchParams) { if (box) box.hidden = true; return; }
    var form = box.querySelector('form'), list = box.querySelector('.voy-rank-list'), mine = null, S = s;   // 按「再飛一次」會清掉 s，先留一份
    function show(top) {
      if (!top || !top.length) { list.innerHTML = '<p class="voy-rank-note">No one is on the leaderboard yet, or it can’t be reached right now.</p>'; return; }
      list.innerHTML = '<ol>' + top.map(function (r) {
        var me = mine && r.id === mine;
        return '<li' + (me ? ' class="is-me"' : '') + '><span>' + esc(r.n || 'Free-seat passenger') + (me ? ' (you)' : '') + '</span><b>' + r.p + '</b></li>';
      }).join('') + '</ol>' + (mine && !top.some(function (r) { return r.id === mine; }) ? '<p class="voy-rank-note">This time: ' + sc.total + ' points. So close to the top ten~</p>' : '');
    }
    function load() {
      list.innerHTML = '<p class="voy-rank-note">Loading the leaderboard…</p>';
      fetch(RANK_URL + '?top=10').then(function (r) { return r.json(); })
        .then(function (j) { show(j && j.top); }).catch(function () { show(null); });
    }
    box.querySelector('.voy-rank-peek').addEventListener('click', function () { form.hidden = true; load(); });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = form.querySelector('input').value.replace(/\s+/g, ' ').trim().slice(0, 12);
      var d = { score: '1', name: name, kills: tot, sig: S.got.length, win: S.bossDone === 'win' ? 1 : 0, bt: sc.bt.toFixed(1),
                fired: S.fired, hits: S.hits, railN: S.railN, railHit: S.railHit, railClear: S.railClear, fullN: S.fullN || 0, total: sc.total };
      FOE_ORDER.forEach(function (k) { d['k_' + k] = S.killBy[k] || 0; });
      form.hidden = true; list.innerHTML = '<p class="voy-rank-note">Saving… (Google sometimes takes 5–10 seconds)</p>';
      // 12/04 Robert 手機實測：Google 忙線（鎖定逾時）時一直停在「登記中」。最多等 25 秒；沒成功就讓讀者再按一次
      var done = false, again = function (msg) {
        if (done) return; done = true;
        form.hidden = false; form.querySelector('button[type=submit]').textContent = 'Try again';
        list.innerHTML = '<p class="voy-rank-note">' + msg + '</p>';
      };
      var timer = setTimeout(function () { again('Google is a little busy, so it wasn’t saved. Please press again~'); }, 25000);
      fetch(RANK_URL, { method: 'POST', body: new URLSearchParams(d) }).then(function (r) { return r.json(); })
        .then(function (j) {
          if (done) return;
          if (!(j && j.ok && j.id)) throw new Error('not ok');
          done = true; clearTimeout(timer); mine = j.id; load();
        })
        .catch(function () { clearTimeout(timer); again('Google is a little busy, so it wasn’t saved. Please press again~'); });
    });
  }

  function finish() {
    s.done = true; draw();
    stage.hidden = true; flying(false);
    var n = s.got.length, t = tierOf(n);
    var first = n ? window.LSA_FINDER.docs[s.got[0]] : null;
    // 目的地 TO＝第一則接到的訊號的原稿編號（LSA_013、A46…）；一則都沒接到，就是這班船本來的終點 LSA-711
    var T = { t: t, n: n, to: first && first.c ? first.c : 'LSA-711', seat: seatOf(t), date: today(), name: '', card: pickCard(t) };
    // 護照的「 創作實驗室 」章（js/reading.js，用 first 第一次飛完的日期）和行李箱的登機證貼紙（js/suitcase.js）：留接到最多訊號的那一張，一樣多就留最新的
    var firstFly = false;
    try { var old = JSON.parse(localStorage.getItem('lsa-ticket') || 'null'); firstFly = !old; if (!old || !(old.n > n)) localStorage.setItem('lsa-ticket', JSON.stringify({ t: t, zh: { W: /*zh*/'白羽艙', G: /*zh*/'金羽艙', 'S+': /*zh*/'銀羽豪華艙', S: /*zh*/'銀羽艙' }[t], n: n, seat: T.seat, date: T.date, first: old && (old.first || old.date) || T.date })); } catch (e) {}
    // 第一次飛完就解鎖戰艦模式（記在這台裝置）；解鎖那一次由雙宇宣布，之後抵達畫面和起飛畫面都有入口
    var unlockNow = !battleOpen();
    try { localStorage.setItem(BATTLE_KEY, '1'); } catch (e) {}
    var battleBtn = '<button type="button" class="btn voy-battle-again">Fly in battleship mode</button>';
    var battleTalk = '';
    cv.style.transform = '';
    if (s.battle) {
      var tot = FOE_ORDER.reduce(function (a, k) { return a + (s.killBy[k] || 0); }, 0);
      battleTalk = '<p class="voy-toast">' + comm('ginni', s.bossDone === 'win'
        ? 'You scattered the Inner-Drain Nebula! Fragments shot down: ' + tot + '. Save that energy for what is worth it~'
        : 'It’s fine if you didn’t scatter it. You chose to fly around, and that is a skill, too~ (fragments shot down: ' + tot + ')') + '</p>' + scoreCard(tot);
      var sc = battleScore(tot);
      battleTalk += rankHtml(sc);
    } else if (unlockNow) {
      battleTalk = '<p class="voy-toast">' + comm('julian', 'First voyage complete. Hidden mode detected: Starwing can switch to <b>battleship mode</b>.') + '</p>' +
        '<div class="actions">' + battleBtn + '</div>';
    }
    result.innerHTML = '<p class="log">ARRIVED · LSA-711 orbital station</p><h2>You’ve reached LSA-711</h2>' +
      '<p class="voy-toast">' + comm('julian', 'Arrived at the LSA-711 orbital station.') + '</p>' +
      '<p class="voy-toast">' + comm('ginni', tierLine(t, n)) + '</p>' + battleTalk +
      // 抽到稀有款：子琦多說一句（台詞 Claude 草擬，照「子琦的個性」寫得調皮一點，Robert 可改）
      (T.card.rare ? '<p class="voy-toast">' + comm('ginni', 'Oh, wait a second… this is a <b>rare card</b>! I don’t hand these out every time, you know. Keep it safe~') + '</p>' : '') +
      ticketHtml(T) +
      '<p>38 light-years, a voyage of about 7 days in the story. ' + (n ? 'This time you received ' + n + ' / ' + SIGNALS + ' transmissions:' : 'Every signal slipped past this time.') + '</p>' +
      (n ? list(s.got) : '') +
      // 子琦的設定集 hook（Robert 2026-11-07）：世界觀設定集還沒放上網站，先連到設定集頁的「星羽號綜合設定集」相簿
      '<p class="voy-toast">' + comm('ginni', 'Curious what planet LSA-711 and the inside of Starwing look like? See the latest art books in the Cybertron Space albums.' +
        '<br><a href="../../cybertron/en.html#album-01">See the art book album →</a>') + '</p>' +
      '<div class="actions"><button type="button" class="btn primary voy-again">Fly again</button>' +
      (unlockNow && !s.battle ? '' : battleBtn) +
      // 飛完會多一枚章和一張貼紙（2026-12-26）：第一次帶去看章，之後帶去行李箱
      (firstFly ? '<a class="btn" href="../../../en/about/index.html#stamps">A new stamp in your passport →</a>' : '<a class="btn" href="../../suitcase/en.html">My suitcase →</a>') +
      '<a class="btn" href="../../archive/en.html">See all transmissions</a></div>';
    result.hidden = false;
    bindTicket(T);
    if (s.battle) bindRank(sc, tot);
    result.querySelector('.voy-again').addEventListener('click', reset);
    [].forEach.call(result.querySelectorAll('.voy-battle-again'), function (b) { b.addEventListener('click', goBattle); });
    battleEntry();
    result.querySelector('h2').focus();
  }

  function reset() {
    result.hidden = true; stage.hidden = true; flying(false); form.hidden = false; s = null; input.focus();
  }

  function launch(q, animate) {
    form.hidden = true; result.hidden = true;
    if (!animate) {
      // 減少動態：直接列出這趟航線會經過的訊號
      var ids = pickDocs(q);
      result.innerHTML = '<p class="log">ROUTE · The Loop → LSA-711</p><h2>This route’s ' + ids.length + ' signals</h2>' +
        '<p>Your device is set to reduce motion, so the signals are simply listed here. If you’d like to see the flight, use the button below.</p>' + list(ids) +
        '<div class="actions"><button type="button" class="btn voy-fly">Fly it with the animation anyway</button></div>';
      result.hidden = false;
      result.querySelector('.voy-fly').addEventListener('click', function () { launch(q, true); });
      return;
    }
    stage.hidden = false; flying(true);
    touchReset();
    resize(); newFlight(q);
    // 捲到整個遊戲畫面都看得到的位置（扣掉上方固定的導覽列，用實際量到的高度）
    var top = stage.getBoundingClientRect().top + window.pageYOffset - headerH() - 4;
    window.scrollTo(0, Math.max(0, top));
    toast.innerHTML = ''; pauseBtn.textContent = 'Pause'; pauseBtn.setAttribute('aria-pressed', 'false');
    s.saidAt = -9;
    say('julian', s.battle ? BATTLE_HELLO : HELLO);
    if (!raf) raf = requestAnimationFrame(loop);
    cv.focus();
  }

  // 不用 <form> 送出：沒有英文版的頁面按 English 會走 Google 翻譯（translate.goog），它會擋下所有表單（2026-11-07）。
  // 改成一般按鈕＋在輸入框按 Enter（注音選字中的 Enter 不算）
  function start() {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    battleMode = false;
    launch(input.value.trim(), !reduce);
  }
  form.querySelector('.actions button').addEventListener('click', start);
  // 戰艦模式一定要有動畫（讀者自己選的），所以不看「減少動態效果」
  function goBattle() { battleMode = true; launch(input.value.trim(), true); }
  // 解鎖後，起飛畫面的「起飛」旁邊多一顆「戰艦模式」
  function battleEntry() {
    if (!battleOpen() || form.querySelector('.voy-battle-go')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn voy-battle-go'; b.textContent = 'Battleship mode';
    b.addEventListener('click', goBattle);
    form.querySelector('.actions').appendChild(b);
  }
  battleEntry();
  // 戰艦模式的操作（2026-12-03 Robert 定「停下來，才出手」；同一天先試過左下右下兩顆發射鈕，拇指要分心找鈕，換掉）：
  //   手機：手指按著＝拖曳移動、蓄能（不射）；放開手指＝船停住、正前方有目標就打雷射；
  //     能量滿時手指快速往上一滑＝軌道炮（2026-12-04 改，之前是放開就先打軌道炮，常被浪費）。
  //     單手單指就能玩，左右撇子一樣，畫面上沒有按鈕。拖曳是「相對」的：船照手指移動的距離走，不會跳到手指底下被擋住。
  //     還沒碰過畫面之前不會自己開火（剛起飛、只是在看的人不會被浪費掉能量）。
  //   電腦：按住左鍵或 ↑、W 打雷射，滑鼠移動控制左右；右鍵或 R 鍵＝軌道炮（12/04 改，之前能量滿時按下就先打軌道炮）。
  //   能量畫在船身外一圈（shipRing），手機電腦都一樣，眼睛不用離開船。
  var touchDown = {}, drag = null;
  function touchN() { return Object.keys(touchDown).length; }
  function cvX(ev) { var r = cv.getBoundingClientRect(); return (ev.clientX - r.left) * (W / r.width); }
  function touchReset() { touchDown = {}; drag = null; if (s) { s.fire = 0; s.flick = false; } }
  cv.addEventListener('pointerdown', function (ev) {
    if (!s) return;
    if (ev.pointerType === 'mouse') {
      if (s.battle) { if (ev.button === 2) s.flick = true; else if (ev.button === 0) s.fire = 1; ev.preventDefault(); }   // 右鍵＝軌道炮
      return;
    }
    touchDown[ev.pointerId] = 1;
    if (s.battle) { s.touchMode = true; drag = newDrag(ev); }
  });
  function newDrag(ev) { return { id: ev.pointerId, fx: cvX(ev), sx: s.tx, ry: ev.clientY, rt: performance.now() }; }
  // 往上一滑：0.25 秒內往上移動超過 36px 就算（手指按很久之後再滑也認得）；往下或停太久就重新起算
  function flickCheck(ev) {
    var now = performance.now();
    if (ev.clientY > drag.ry || now - drag.rt > 250) { drag.ry = ev.clientY; drag.rt = now; drag.flicked = false; return; }
    if (!drag.flicked && drag.ry - ev.clientY > 36) { drag.flicked = true; s.flick = true; }
  }
  function touchUp(ev) {
    if (ev.pointerType === 'mouse') { if (s && ev.button === 0) s.fire = 0; return; }
    delete touchDown[ev.pointerId];
    if (drag && drag.id === ev.pointerId) drag = null;
  }
  window.addEventListener('pointerup', touchUp);
  window.addEventListener('pointercancel', touchUp);
  cv.addEventListener('contextmenu', function (ev) { if (s && s.battle) ev.preventDefault(); });   // 手機長按不要跳出選單
  input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); start(); } });

  // 操作：滑鼠移動或手指拖曳 → 船跟著左右；鍵盤 ← → A D；空白鍵暫停
  function pointer(ev) {
    if (!s) return;
    if (s.battle && ev.pointerType !== 'mouse') {
      // 戰艦模式的手指：相對拖曳（移動距離放大 1.3 倍，拇指不用滑太遠）；按著的手指換人時，從新手指接手
      if (!touchDown[ev.pointerId]) return;
      if (!drag || drag.id !== ev.pointerId) drag = newDrag(ev);
      s.tx = drag.sx + (cvX(ev) - drag.fx) * 1.3;
      flickCheck(ev);
      return;
    }
    s.tx = cvX(ev);
  }
  cv.addEventListener('pointermove', pointer);
  cv.addEventListener('pointerdown', pointer);
  document.addEventListener('keydown', function (ev) {
    if (!s || s.done || stage.hidden) return;
    var k = ev.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { s.key = -1; ev.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { s.key = 1; ev.preventDefault(); }
    else if (s.battle && (k === 'ArrowUp' || k === 'w' || k === 'W')) { s.fireKey = 1; ev.preventDefault(); }
    else if (s.battle && (k === 'r' || k === 'R') && !ev.repeat) { s.flick = true; ev.preventDefault(); }
    else if (k === ' ' && document.activeElement !== pauseBtn) { setPause(!s.paused); ev.preventDefault(); }
  });
  document.addEventListener('keyup', function (ev) {
    if (s && /^(ArrowLeft|ArrowRight|a|A|d|D)$/.test(ev.key)) s.key = 0;
    if (s && /^(ArrowUp|w|W)$/.test(ev.key)) s.fireKey = 0;
  });
  pauseBtn.addEventListener('click', function () { if (s) setPause(!s.paused); });
  // 切到別的分頁或 App 時自動暫停，回來不會發現已經飛完了
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPause(true); });
  // 只有寬度變了（手機轉向、電腦拉視窗）才重排；手機網址列伸縮只改高度，重排會讓畫面上下跳
  window.addEventListener('resize', function () { if (s && !stage.hidden && window.innerWidth !== lastW) resize(); });
})();

// ---------- 起飛前的「我是誰？」（2026-11-18）：點任一張看不清楚的登機證＝按「起飛」 ----------
(function () {
  var go = document.querySelector('.voy-start .actions .btn');
  if (!go) return;
  Array.prototype.forEach.call(document.querySelectorAll('.voy-mystery [data-go]'), function (b) {
    b.addEventListener('click', function () { go.click(); });
  });
})();
