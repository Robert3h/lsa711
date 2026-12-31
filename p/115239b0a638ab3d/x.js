(function () {
  var root = document.documentElement, KEY = 'l15-preview', mem = {};
  try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }   
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function count(n) { if (window.l15Count) l15Count(n); }      
  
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

  
  function openLetter() {
    if (!root.classList.contains('l15-sealed')) return;
    count('letter_open');
    if (player && player.pauseVideo) player.pauseVideo();
    root.classList.remove('l15-sealed'); letter.classList.add('l15-arrive'); mem.open = 1; save();
    tune.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); tune.focus({ preventScroll: true });      
    
    dispatchEvent(new Event('scroll')); setTimeout(function () { dispatchEvent(new Event('resize')); }, 150);
  }
  openBtn.addEventListener('click', openLetter);
  
  var wish = $('#l15-wish'), now = $('#l15-now');
  function ask() { try { if ((JSON.parse(localStorage.getItem('l15-preview-card')) || {}).sent) return; } catch (e) {} wish.hidden = now.hidden = false; }
  now.addEventListener('click', function () {
    root.classList.remove('l15-sealed'); mem.open = 1; save(); $('#l15-top').hidden = false;
    var go = function () { $('#reply').scrollIntoView({ behavior: 'instant', block: 'start' }); };
    go(); dispatchEvent(new Event('scroll')); setTimeout(function () { dispatchEvent(new Event('resize')); go(); if (matchMedia('(hover: hover)').matches) $('#l15-first').focus({ preventScroll: true }); }, 180);      
  });
  if (location.hash === '#reply') { root.classList.remove('l15-sealed'); addEventListener('load', function () { document.getElementById('reply').scrollIntoView(); }); }      

  
  var bgm = $('#l15-bgm'), go = $('#l15-tune-go'), three = $('#l15-three'), at = $('#l15-tune-at'), mini = null, on = false, notes = false, ramp = 0, LOUD = .6;
  var ICON = ['<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5l11 6.5-11 6.5z" fill="currentColor"/></svg>', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h3.6v12H3zM9.4 2H13v12H9.4z" fill="currentColor"/></svg>'];
  function clock(s) { return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }
  function face() {
    var word = on ? go.dataset.pause : go.dataset.play;
    go.innerHTML = ICON[+on] + '<span></span>'; go.lastChild.textContent = word;
    var n = on && notes; three.innerHTML = ICON[+n] + '<span></span>'; three.lastChild.textContent = n ? go.dataset.pause : three.dataset.play;
    if (on && !mini) {      
      mini = document.createElement('button'); mini.type = 'button'; mini.className = 'to-top l15-mini'; mini.addEventListener('click', toggle);
      $('.tx-dock').appendChild(mini);
    }
    if (mini) { mini.innerHTML = ICON[+on]; mini.title = word; mini.setAttribute('aria-label', word); mini.parentNode.classList.toggle('l15-on', on); dock(); }
  }
  
  var near = [];
  function dock() { if (mini) mini.style.display = near.indexOf(go) > -1 || notes && near.indexOf(three) > -1 ? 'none' : ''; }
  if (window.IntersectionObserver) { var eye = new IntersectionObserver(function (L) { L.forEach(function (e) { near = near.filter(function (x) { return x !== e.target; }); if (e.isIntersecting) near.push(e.target); }); dock(); }); eye.observe(go); eye.observe(three); }
  function volume(to, ms, done) {      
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
  bgm.addEventListener('pause', function () { if (on && !bgm.ended) { on = notes = false; face(); } });      
  addEventListener('pagehide', function () { bgm.pause(); });

  
  var play = $('#l15-play'), out = $('#l15-out'), frame = null, player = null, outside = location.protocol === 'file:';   
  function ready() { openBtn.textContent = T.seen; openBtn.classList.add('primary'); ask(); if (!mem.went) { mem.went = Date.now(); save(); } }
  function stop() { if (frame) { frame.remove(); frame = player = null; play.hidden = false; } }
  function hook() {
    if (!frame || player) return;
    var began = false;
    player = new YT.Player(frame, { events: {
      onStateChange: function (e) {
        if (e.data === 1) { hush(); began = true; count('film_start'); }      
        if (e.data !== 0) return;
        if (began) count('film_end');
        var back = function () { stop(); ready(); $('#l15-doors').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); openBtn.focus({ preventScroll: true }); };
        if (document.fullscreenElement) document.exitFullscreen().then(back, back); else back();      
      },
      onError: function () { outside = true; stop(); }      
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
      frame.referrerPolicy = 'strict-origin-when-cross-origin';      
      
      var full = !!(frame.requestFullscreen && document.fullscreenEnabled);
      frame.src = 'https://www.youtube-nocookie.com/embed/' + film.dataset.yt + '?autoplay=1&playsinline=' + (full ? 1 : 0) + '&rel=0&enablejsapi=1&cc_load_policy=1&cc_lang_pref=' + lang + '&hl=' + lang + '&origin=' + encodeURIComponent(location.origin);
      play.hidden = true; film.insertBefore(frame, play); frame.focus({ preventScroll: true });
      if (full) frame.requestFullscreen({ navigationUI: 'hide' }).then(function () {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});      
      }).catch(function () {});      
      if (window.YT && YT.Player) { hook(); return; }
      window.onYouTubeIframeAPIReady = hook;
      if (!$('#l15-api')) { var s = document.createElement('script'); s.id = 'l15-api'; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = ready; document.head.appendChild(s); }      
    });
    play.addEventListener('auxclick', function (e) { if (e.button === 1) count('youtube_out'); ready(); });
    out.addEventListener('click', function () { count('youtube_out'); hush(); stop(); ready(); });      
    out.addEventListener('auxclick', function (e) { if (e.button === 1) count('youtube_out'); stop(); ready(); });
    addEventListener('pagehide', stop);      
  }
  if (mem.went && !mem.open) ready();      

  
  document.querySelectorAll('.lang-flags a').forEach(function (a) {
    a.addEventListener('click', function () {
      var at = ''; letter.querySelectorAll('.prose h2[id]').forEach(function (h) { if (h.offsetParent && h.getBoundingClientRect().top < innerHeight * .5) at = h.id; });
      a.hash = at;
    });
  });

  
  var lakes = [$('#l15-lake1'), $('#l15-lake2')];
  $('label', lakes[0]).textContent = T.a1;
  $('label', lakes[1]).textContent = T.a2;
  function draw(byHand) {
    lakes.forEach(function (l, i) {
      var has = !!mem.say; if (has || !i) l.hidden = false;      
      l.classList.toggle('l15-go', byHand === l); l.classList.toggle('l15-lamp-on', has);
      $('.l15-keep', l).hidden = has; $('.l15-kept', l).hidden = !has;
      $('.l15-lamp', l).alt = has ? T.lamp : '';
      if (!has) return;
      $('.l15-kept-say', l).textContent = T.q[0] + mem.say + T.q[1]; $('.l15-kept-say', l).classList.toggle('l15-long', mem.say.length > 26);
      $('.l15-kept-note', l).textContent = i && byHand !== l ? T.back : T.lit;
    });
  }
  
  function fly(l, from) {
    if (calm || !l.animate) return;
    var b = l.getBoundingClientRect(), v = $('.l15-lake-view', l).getBoundingClientRect();
    var x0 = from.left + from.width / 2 - b.left, y0 = Math.min(from.top + from.height / 2, innerHeight - 30) - b.top, x1 = v.width * .25, y1 = v.height * .84, top = v.height * .3;
    var m = document.createElement('span'); m.className = 'l15-mote'; l.appendChild(m);
    var f = [], n = 24; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t, cx = (x0 + x1) / 2, cy = 2 * top - (y0 + y1) / 2;
      f.push({ transform: 'translate(' + (u * u * x0 + 2 * u * t * cx + t * t * x1) + 'px,' + (u * u * y0 + 2 * u * t * cy + t * t * y1) + 'px)', opacity: t < .06 ? 0 : t > .97 ? 0 : 1 }); }
    m.style.left = m.style.top = '0'; m.animate(f, { duration: 1100, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'both' }).onfinish = function () { m.remove(); };
  }
  
  function still(done, least) {
    var t0 = performance.now(), last = '', same = 0;
    (function look() {
      var v = window.visualViewport, at = Math.round(scrollY) + '/' + Math.round(v ? v.height + v.offsetTop : innerHeight), ms = performance.now() - t0;
      same = at === last ? same + 1 : 0; last = at;
      if (ms > least && same > 5 || ms > 1400) done(); else requestAnimationFrame(look);
    })();
  }
  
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
    still(function () { if (off()) show('instant'); go(); }, touch ? 500 : 250);      
  }
  lakes.forEach(function (l) {
    var ta = $('textarea', l), wait = false;
    $('.l15-keep', l).addEventListener('submit', function (e) {
      e.preventDefault(); if (wait) return; var s = ta.value.trim().replace(/\n{2,}/g, '\n'); if (!s) { if (mem.say) { delete mem.say; save(); draw(); } ta.focus({ preventScroll: true }); return; }   
      mem.say = s; save(); wait = true;
      bring(l, function () { wait = false; fly(l, ta.getBoundingClientRect()); draw(l); $('.l15-kept-note', l).focus({ preventScroll: true }); });
    });
    $('.l15-edit', l).addEventListener('click', function () { var s = mem.say; delete mem.say; draw(); ta.value = s; ta.focus({ preventScroll: true }); mem.say = s; });   
    $('.l15-use', l).addEventListener('click', function () {      
      var d = { say: mem.say }, n = $('.l15-kept-note', l); document.dispatchEvent(new CustomEvent('l15-use', { detail: d }));      
      if (d.got) { n.textContent = d.got === 'full' ? T.full.replace('{left}', d.left).replace('{need}', d.say.length) : T.used; n.focus({ preventScroll: true }); }
    });
  });
  draw();
})();
