// LSA_015〈藏在星球裡的話〉（2026-12-28）：看完片才拆信；讀者留一句話，影片 1:20 那間湖邊屋亮起第二盞燈，讀到信末把那句話還給他。
// 只存在讀者自己的瀏覽器（localStorage 的 lsa-015）。讀者自己按了「 寫到明信片上 」，那句話才會寫進信末的明信片（lsa-015-card.js）。沒有 JS 時整封信直接看得到，湖邊屋不出現。
(function () {
  var root = document.documentElement, KEY = 'lsa-015', mem = {};
  try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }   /* 無痕模式存不進去：這次打開期間照樣能用 */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function count(n) { if (window.l15Count) l15Count(n); }      /* 匿名次數（lsa-015-count.js）；那支沒載到就什麼都不做 */
  /* 四種語言共用同一支程式、同一份紀錄：換語言時，信拆過沒有、留過的那句話都還在，那句話維持讀者自己寫的樣子 */
  var T = {
    zh: { seen: '看完了，拆信', a1: '第一個跑回你\u2060／\u2060妳腦海裡的是……', a2: '剛剛沒有留也沒關係，現在寫也可以。', lamp: '房子裡亮起了第二盞燈', q: ['「\u00a0', '\u00a0」'],
      back: '剛剛藏在這裡的那句，還給你\u2060／\u2060妳。', lit: '藏好了。右邊那盞燈是我的，左邊那盞，是你\u2060／\u2060妳剛剛點亮的。', used: '寫好了，在下面那張明信片上。', full: '明信片只剩 {left} 個字的空間，這句有 {need} 個字，所以我先沒有寫上去。兩邊的字都還在，改短一點，再按一次。' },
    en: { seen: 'I’ve watched it. Open the letter', a1: 'The first thing that came back to you…', a2: 'If you didn’t leave anything earlier, you still can.', lamp: 'A second light has come on in the house', q: ['“', '”'],
      back: 'The words you hid here earlier. They’re yours again.', lit: 'Safely hidden. The light on the right is mine. The one on the left, you just lit.', used: 'Done. It’s on the card below.', full: 'The card has room for {left} more characters, and this line has {need}, so I haven’t added it. Nothing was lost on either side. Shorten one of them, then press again.' },
    ja: { seen: '観終わったので、手紙を開ける', a1: '真っ先に頭に浮かんだのは……', a2: 'さっき書かなかった方も、今からで大丈夫です。', lamp: '家に二つ目の明かりが灯った', q: ['「', '」'],
      back: 'さっきここに隠した言葉を、あなたにお返しします。', lit: '隠しておきました。右の明かりは僕の。左の明かりは、今あなたが灯したものです。', used: '書き写しました。下のカードにあります。', full: 'カードの残りはあと{left}文字、この言葉は{need}文字なので、まだ書き写していません。どちらの文もそのまま残っています。少し短くしてから、もう一度押してください。' },
    ko: { seen: '다 봤어요, 편지 뜯기', a1: '가장 먼저 떠오른 건……', a2: '아까 남기지 않으셨어도 괜찮아요. 지금 쓰셔도 돼요.', lamp: '집에 두 번째 불이 켜졌다', q: ['“', '”'],
      back: '아까 여기에 숨겨 둔 말, 돌려드릴게요.', lit: '잘 숨겨 뒀어요. 오른쪽 불빛은 제 것, 왼쪽 불빛은 방금 당신이 켠 거예요.', used: '옮겨 썼어요. 아래 엽서에 있어요.', full: '엽서에는 {left}자가 남았는데 이 말은 {need}자라서 아직 옮기지 않았어요. 양쪽 글은 모두 그대로 있어요. 조금 줄인 다음 다시 눌러 주세요.' }
  }[(root.lang || 'zh').slice(0, 2)];
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var letter = $('#l15-letter'), openBtn = $('#l15-open'), film = $('#l15-film'), seen = $('#l15-seen'), tune = $('#l15-tune');

  /* 拆信 */
  function openLetter() {
    if (!root.classList.contains('l15-sealed')) return;
    count('letter_open');
    if (player && player.pauseVideo) player.pauseVideo();
    root.classList.remove('l15-sealed'); letter.classList.add('l15-arrive'); mem.open = 1; save();
    tune.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); tune.focus({ preventScroll: true });      /* 第一眼先看到子琦：要不要邊聽邊讀 */
    /* 請 site.js 的位置條重新量：先讓段落出現在清單裡，再量排不排得下 */
    dispatchEvent(new Event('scroll')); setTimeout(function () { dispatchEvent(new Event('resize')); }, 150);
  }
  openBtn.addEventListener('click', openLetter);
  /* 影片播完、從 YouTube 回來：子琦拜託讀者先回一句（2026-12-30，Robert 覺得回信藏太深）。只多一個入口，寫的還是信末同一張明信片；寄過的人不再問 */
  var wish = $('#l15-wish'), now = $('#l15-now');
  function ask() { try { if ((JSON.parse(localStorage.getItem('lsa-015-card')) || {}).sent) return; } catch (e) {} wish.hidden = now.hidden = false; }
  now.addEventListener('click', function () {
    root.classList.remove('l15-sealed'); mem.open = 1; save(); $('#l15-top').hidden = false;
    var go = function () { $('#reply').scrollIntoView({ behavior: 'instant', block: 'start' }); };
    go(); dispatchEvent(new Event('scroll')); setTimeout(function () { dispatchEvent(new Event('resize')); go(); if (matchMedia('(hover: hover)').matches) $('#l15-first').focus({ preventScroll: true }); }, 180);      /* 手機不自動叫出鍵盤，先讓人看到整張明信片 */
  });
  if (location.hash === '#reply') { root.classList.remove('l15-sealed'); addEventListener('load', function () { document.getElementById('reply').scrollIntoView(); }); }      /* 直接連到信末明信片的網址 */

  /* 影片配樂《 等你登船 》（2026-12-29，Robert：讓子琦出來介紹）。讀者按了才下載、才出聲；整頁共用一份，影片和音樂不會同時響。
     整首從 2.4 秒開始：曲子前面留白將近 4 秒，照播會以為沒按到。「 聽聽這三個音 」從 29.2 秒開始，就是手指停在退格鍵上的那三個音 */
  var bgm = $('#l15-bgm'), go = $('#l15-tune-go'), three = $('#l15-three'), at = $('#l15-tune-at'), mini = null, on = false, notes = false, ramp = 0, LOUD = .6;
  var ICON = ['<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5l11 6.5-11 6.5z" fill="currentColor"/></svg>', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h3.6v12H3zM9.4 2H13v12H9.4z" fill="currentColor"/></svg>'];
  function clock(s) { return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }
  function face() {
    var word = on ? go.dataset.pause : go.dataset.play;
    go.innerHTML = ICON[+on] + '<span></span>'; go.lastChild.textContent = word;
    var n = on && notes; three.innerHTML = ICON[+n] + '<span></span>'; three.lastChild.textContent = n ? go.dataset.pause : three.dataset.play;
    if (on && !mini) {      /* 開始播了，右下角才多一顆：讀到哪裡都停得下來 */
      mini = document.createElement('button'); mini.type = 'button'; mini.className = 'to-top l15-mini'; mini.addEventListener('click', toggle);
      $('.tx-dock').appendChild(mini);
    }
    if (mini) { mini.innerHTML = ICON[+on]; mini.title = word; mini.setAttribute('aria-label', word); mini.parentNode.classList.toggle('l15-on', on); dock(); }
  }
  /* 能按暫停的大按鈕就在畫面上時，右下角那顆先收起來：同一個畫面只留一顆（2026-12-30，Robert 問播放鈕會不會重複） */
  var near = [];
  function dock() { if (mini) mini.style.display = near.indexOf(go) > -1 || notes && near.indexOf(three) > -1 ? 'none' : ''; }
  if (window.IntersectionObserver) { var eye = new IntersectionObserver(function (L) { L.forEach(function (e) { near = near.filter(function (x) { return x !== e.target; }); if (e.isIntersecting) near.push(e.target); }); dock(); }); eye.observe(go); eye.observe(three); }
  function volume(to, ms, done) {      /* iPhone 不讓網頁調音量，會直接出聲、直接停 */
    clearInterval(ramp); var from = bgm.volume, n = 0, all = Math.max(1, Math.round(ms / 40));
    ramp = setInterval(function () { n++; bgm.volume = from + (to - from) * n / all; if (n >= all) { clearInterval(ramp); if (done) done(); } }, 40);
  }
  function sing(from) {
    if (player && player.pauseVideo) player.pauseVideo();
    if (from != null) { if (bgm.readyState) bgm.currentTime = from; else bgm.addEventListener('loadedmetadata', function () { bgm.currentTime = from; }, { once: true }); }
    if (bgm.error) bgm.load();
    clearInterval(ramp); bgm.volume = 0; on = true; face();
    var p = bgm.play(); volume(LOUD, notes ? 240 : 900);
    if (p && p.catch) p.catch(function (e) { if (e.name !== 'AbortError') fail(); });
  }
  function hush() { if (!on) return; on = notes = false; face(); volume(0, 240, function () { bgm.pause(); }); }
  function fail() { on = notes = false; face(); at.textContent = go.dataset.bad; }
  function toggle() { if (on) hush(); else sing(bgm.currentTime < 2.4 || bgm.ended ? 2.4 : null); }
  bgm.removeAttribute('controls'); go.hidden = false; three.parentNode.hidden = false; at.parentNode.parentNode.removeAttribute('role'); face();
  go.addEventListener('click', toggle);
  three.addEventListener('click', function () { if (on && notes) { hush(); return; } notes = true; sing(29.2); });
  bgm.addEventListener('timeupdate', function () { if (bgm.currentTime) at.textContent = clock(bgm.currentTime) + ' / 3:10'; });
  bgm.addEventListener('ended', function () { on = notes = false; face(); at.textContent = '3:10'; });
  bgm.addEventListener('error', function () { if (on) fail(); });
  bgm.addEventListener('pause', function () { if (on && !bgm.ended) { on = notes = false; face(); } });      /* 耳機拔掉、來電：按鈕跟著變回播放 */
  addEventListener('pagehide', function () { bgm.pause(); });

  /* 影片直接在頁面裡播（2026-12-29，Robert 選的）。按下「 先看影片 」才載入 YouTube，沒按就完全不連過去。
     播完（YouTube 回報 ENDED）才把下面的按鈕換成「 看完了，拆信 」，拆不拆由讀者決定；暫停、切分頁、換 app 都不算看完 */
  var play = $('#l15-play'), out = $('#l15-out'), frame = null, player = null, outside = location.protocol === 'file:';   /* 直接打開檔案時 YouTube 不給內嵌，封面照一般連結開新分頁 */
  function ready() { openBtn.textContent = T.seen; openBtn.classList.add('primary'); ask(); if (!mem.went) { mem.went = Date.now(); save(); } }
  function stop() { if (frame) { frame.remove(); frame = player = null; play.hidden = false; } }
  function hook() {
    if (!frame || player) return;
    var began = false;
    player = new YT.Player(frame, { events: {
      onStateChange: function (e) {
        if (e.data === 1) { hush(); began = true; count('film_start'); }      /* 真的開始播才算，按下海報不算 */
        if (e.data !== 0) return;
        if (began) count('film_end');
        var back = function () { stop(); ready(); $('#l15-doors').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); openBtn.focus({ preventScroll: true }); };
        if (document.fullscreenElement) document.exitFullscreen().then(back, back); else back();      /* 先退出全螢幕再捲，不然捲動會被瀏覽器還原 */
      },
      onError: function () { outside = true; stop(); }      /* 這支影片在這裡播不了：封面回來，再按就到 YouTube 看。還沒看完，所以按鈕不換 */
    } });
  }
  if (play) {
    play.addEventListener('click', function (e) {
      hush();
      if (outside || e.ctrlKey || e.metaKey || e.shiftKey) { count('youtube_out'); ready(); return; }
      e.preventDefault();
      var lang = { zh: 'zh-TW', en: 'en', ja: 'ja', ko: 'ko' }[(root.lang || 'zh').slice(0, 2)];
      frame = document.createElement('iframe'); frame.title = $('.l15-hall h1').textContent;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';      /* YouTube 要知道是哪個網站在播，只給網域，不給是哪一頁 */
      /* 按下播放就全螢幕（2026-12-29，Robert 要的）。電腦、Android、iPad：讓播放器這一格全螢幕。
         iPhone 的瀏覽器不給網頁這個功能，改用 playsinline=0，影片一開始播就由 iPhone 自己的播放器放到全螢幕 */
      var full = !!(frame.requestFullscreen && document.fullscreenEnabled);
      frame.src = 'https://www.youtube-nocookie.com/embed/' + film.dataset.yt + '?autoplay=1&playsinline=' + (full ? 1 : 0) + '&rel=0&enablejsapi=1&cc_load_policy=1&cc_lang_pref=' + lang + '&hl=' + lang + '&origin=' + encodeURIComponent(location.origin);
      play.hidden = true; film.insertBefore(frame, play); frame.focus({ preventScroll: true });
      if (full) frame.requestFullscreen({ navigationUI: 'hide' }).then(function () {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});      /* 手機直拿：轉成橫的，畫面才夠大。電腦不支援，略過 */
      }).catch(function () {});      /* App 內建瀏覽器可能不准全螢幕：照樣在頁面裡播 */
      if (window.YT && YT.Player) { hook(); return; }
      window.onYouTubeIframeAPIReady = hook;
      if (!$('#l15-api')) { var s = document.createElement('script'); s.id = 'l15-api'; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = ready; document.head.appendChild(s); }      /* 收不到播完的通知時，按鈕先換好 */
    });
    play.addEventListener('auxclick', function (e) { if (e.button === 1) count('youtube_out'); ready(); });
    out.addEventListener('click', function () { count('youtube_out'); hush(); stop(); ready(); });      /* 去 YouTube 看：這裡的先停，回來自己按「 看完了，拆信 」 */
    out.addEventListener('auxclick', function (e) { if (e.button === 1) count('youtube_out'); stop(); ready(); });
    addEventListener('pagehide', stop);      /* 換語言、離開這一頁：舊影片停掉 */
  }
  if (mem.went && !mem.open) ready();      /* 看過又離開的人回來，按鈕還是「 看完了，拆信 」 */

  /* 換語言：讀到哪一節，換過去還在同一節（三個語言的小標代號一樣）。信還沒拆就停在第一屏 */
  document.querySelectorAll('.lang-flags a').forEach(function (a) {
    a.addEventListener('click', function () {
      var at = ''; letter.querySelectorAll('.prose h2[id]').forEach(function (h) { if (h.offsetParent && h.getBoundingClientRect().top < innerHeight * .5) at = h.id; });
      a.hash = at;
    });
  });

  /* 先留著的那句話：兩個地方共用同一句 */
  var lakes = [$('#l15-lake1'), $('#l15-lake2')];
  $('label', lakes[0]).textContent = T.a1;
  $('label', lakes[1]).textContent = T.a2;
  function draw(byHand) {
    lakes.forEach(function (l, i) {
      var has = !!mem.say; if (has || !i) l.hidden = false;      /* 信末那一間：沒留過話就不出現，下面的明信片本來就會問同一題 */
      l.classList.toggle('l15-go', byHand === l); l.classList.toggle('l15-lamp-on', has);
      $('.l15-keep', l).hidden = has; $('.l15-kept', l).hidden = !has;
      $('.l15-lamp', l).alt = has ? T.lamp : '';
      if (!has) return;
      $('.l15-kept-say', l).textContent = T.q[0] + mem.say + T.q[1]; $('.l15-kept-say', l).classList.toggle('l15-long', mem.say.length > 26);
      $('.l15-kept-note', l).textContent = i && byHand !== l ? T.back : T.lit;
    });
  }
  /* 影片裡的那顆光點：從寫字的地方落進湖裡，漣漪、然後亮燈 */
  function fly(l, from) {
    if (calm || !l.animate) return;
    var b = l.getBoundingClientRect(), v = $('.l15-lake-view', l).getBoundingClientRect();
    var x0 = from.left + from.width / 2 - b.left, y0 = Math.min(from.top + from.height / 2, innerHeight - 30) - b.top, x1 = v.width * .25, y1 = v.height * .84, top = v.height * .3;
    var m = document.createElement('span'); m.className = 'l15-mote'; l.appendChild(m);
    var f = [], n = 24; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t, cx = (x0 + x1) / 2, cy = 2 * top - (y0 + y1) / 2;
      f.push({ transform: 'translate(' + (u * u * x0 + 2 * u * t * cx + t * t * x1) + 'px,' + (u * u * y0 + 2 * u * t * cy + t * t * y1) + 'px)', opacity: t < .06 ? 0 : t > .97 ? 0 : 1 }); }
    m.style.left = m.style.top = '0'; m.animate(f, { duration: 1100, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'both' }).onfinish = function () { m.remove(); };
  }
  /* 等畫面停穩（捲動、手機鍵盤收起都結束）才往下做，最多等 1.4 秒 */
  function still(done, least) {
    var t0 = performance.now(), last = '', same = 0;
    (function look() {
      var v = window.visualViewport, at = Math.round(scrollY) + '/' + Math.round(v ? v.height + v.offsetTop : innerHeight), ms = performance.now() - t0;
      same = at === last ? same + 1 : 0; last = at;
      if (ms > least && same > 5 || ms > 1400) done(); else requestAnimationFrame(look);
    })();
  }
  /* 光點落水、亮燈要在讀者眼前發生（2026-12-30，Robert 用手機看到光點在畫面外就飛完了）：手機先收鍵盤，湖景不在畫面裡就先帶過去，停穩了才開始。
     電腦上湖景本來就看得到，不捲動 */
  function bring(l, go) {
    var view = $('.l15-lake-view', l), touch = matchMedia('(pointer: coarse)').matches;
    function off() {
      var b = view.getBoundingClientRect(), line = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 72) + (parseFloat(getComputedStyle(view).scrollMarginTop) || 0);
      return b.top + b.height * .3 < line || b.top + b.height * .92 > innerHeight;
    }
    function show(how) { view.scrollIntoView({ block: 'start', behavior: how }); }
    if (touch && document.activeElement) document.activeElement.blur();
    var away = off(); if (!touch && !away) { go(); return; }
    if (away) show(calm ? 'auto' : 'smooth');
    still(function () { if (off()) show('instant'); go(); }, touch ? 500 : 250);      /* 鍵盤收起時手機自己也會挪畫面，所以最後再對一次 */
  }
  lakes.forEach(function (l) {
    var ta = $('textarea', l), wait = false;
    $('.l15-keep', l).addEventListener('submit', function (e) {
      e.preventDefault(); if (wait) return; var s = ta.value.trim().replace(/\n{2,}/g, '\n'); if (!s) { if (mem.say) { delete mem.say; save(); draw(); } ta.focus({ preventScroll: true }); return; }   /* 清空再按＝收回那句話，燈也熄掉 */
      mem.say = s; save(); wait = true;
      bring(l, function () { wait = false; fly(l, ta.getBoundingClientRect()); draw(l); $('.l15-kept-note', l).focus({ preventScroll: true }); });
    });
    $('.l15-edit', l).addEventListener('click', function () { var s = mem.say; delete mem.say; draw(); ta.value = s; ta.focus({ preventScroll: true }); mem.say = s; });   /* 還沒按「 先留著 」以前，舊的那句仍然留著 */
    $('.l15-use', l).addEventListener('click', function () {      /* 不捲動：讀者照原本的速度往下讀，讀到明信片時話已經在上面 */
      var d = { say: mem.say }, n = $('.l15-kept-note', l); document.dispatchEvent(new CustomEvent('l15-use', { detail: d }));      /* 明信片那邊會回報結果：真的寫上去了才說寫好了 */
      if (d.got) { n.textContent = d.got === 'full' ? T.full.replace('{left}', d.left).replace('{need}', d.say.length) : T.used; n.focus({ preventScroll: true }); }
    });
  });
  draw();
})();
