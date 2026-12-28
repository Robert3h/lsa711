(function () {
  var root = document.documentElement, KEY = 'l15-preview', mem = {};
  try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }   
  var $ = function (s, r) { return (r || document).querySelector(s); };
  
  var T = {
    zh: { seen: '看完了，拆信', a1: '第一個跑回你\u2060／\u2060妳腦海裡的是……', a2: '剛剛沒有留也沒關係，現在寫也可以。', lamp: '房子裡亮起了第二盞燈', q: ['「\u00a0', '\u00a0」'],
      back: '剛剛藏在這裡的那句，還給你\u2060／\u2060妳。', lit: '藏好了。右邊那盞燈是我的，左邊那盞，是你\u2060／\u2060妳剛剛點亮的。', copy: '複製這句話', copied: '複製好了，貼到星際回信就可以',
      take: '把剛剛那句話一起帶去', sure: '會先填進星際回信，按下送出之後，我才看得到。' },
    en: { seen: 'I’ve watched it. Open the letter', a1: 'The first thing that came back to you…', a2: 'If you didn’t leave anything earlier, you still can.', lamp: 'A second light has come on in the house', q: ['“', '”'],
      back: 'The words you hid here earlier. They’re yours again.', lit: 'Safely hidden. The light on the right is mine. The one on the left, you just lit.', copy: 'Copy this line', copied: 'Copied. You can paste it into your letter',
      take: 'Bring the words I hid earlier', sure: 'They’ll be filled in for you. I only see them once you press send.' },
    ja: { seen: '観終わったので、手紙を開ける', a1: '真っ先に頭に浮かんだのは……', a2: 'さっき書かなかった方も、今からで大丈夫です。', lamp: '家に二つ目の明かりが灯った', q: ['「', '」'],
      back: 'さっきここに隠した言葉を、あなたにお返しします。', lit: '隠しておきました。右の明かりは僕の。左の明かりは、今あなたが灯したものです。', copy: 'この言葉をコピー', copied: 'コピーしました。返信に貼り付けてください',
      take: 'さっき隠した言葉も一緒に持っていく', sure: '返信にあらかじめ入れておきます。送信を押すまで、僕には見えません。' },
    ko: { seen: '다 봤어요, 편지 뜯기', a1: '가장 먼저 떠오른 건……', a2: '아까 남기지 않으셨어도 괜찮아요. 지금 쓰셔도 돼요.', lamp: '집에 두 번째 불이 켜졌다', q: ['“', '”'],
      back: '아까 여기에 숨겨 둔 말, 돌려드릴게요.', lit: '잘 숨겨 뒀어요. 오른쪽 불빛은 제 것, 왼쪽 불빛은 방금 당신이 켠 거예요.', copy: '이 말 복사하기', copied: '복사했어요. 답장에 붙여 넣으시면 돼요',
      take: '아까 숨겨 둔 말도 함께 가져가기', sure: '답장에 미리 채워 둘게요. 보내기를 누르기 전까지 저에게는 보이지 않아요.' }
  }[(root.lang || 'zh').slice(0, 2)];
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var letter = $('#l15-letter'), openBtn = $('#l15-open'), film = $('#l15-film'), seen = $('#l15-seen');

  
  function openLetter() {
    if (!root.classList.contains('l15-sealed')) return;
    if (player && player.pauseVideo) player.pauseVideo();
    root.classList.remove('l15-sealed'); letter.classList.add('l15-arrive'); mem.open = 1; save();
    seen.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); seen.focus({ preventScroll: true });
    
    dispatchEvent(new Event('scroll')); setTimeout(function () { dispatchEvent(new Event('resize')); }, 150);
  }
  openBtn.addEventListener('click', openLetter);

  
  var play = $('#l15-play'), out = $('#l15-out'), frame = null, player = null, outside = location.protocol === 'file:';   
  function ready() { openBtn.textContent = T.seen; openBtn.classList.add('primary'); if (!mem.went) { mem.went = Date.now(); save(); } }
  function stop() { if (frame) { frame.remove(); frame = player = null; play.hidden = false; } }
  function hook() {
    if (!frame || player) return;
    player = new YT.Player(frame, { events: {
      onStateChange: function (e) {
        if (e.data !== 0) return;
        if (document.fullscreenElement) document.exitFullscreen();
        stop(); ready(); openBtn.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); openBtn.focus({ preventScroll: true });
      },
      onError: function () { outside = true; stop(); }      
    } });
  }
  if (play) {
    play.addEventListener('click', function (e) {
      if (outside || e.ctrlKey || e.metaKey || e.shiftKey) { ready(); return; }
      e.preventDefault();
      var lang = { zh: 'zh-TW', en: 'en', ja: 'ja', ko: 'ko' }[(root.lang || 'zh').slice(0, 2)];
      frame = document.createElement('iframe'); frame.title = $('.l15-hall h1').textContent;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';      
      frame.src = 'https://www.youtube-nocookie.com/embed/' + film.dataset.yt + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1&cc_load_policy=1&cc_lang_pref=' + lang + '&hl=' + lang + '&origin=' + encodeURIComponent(location.origin);
      play.hidden = true; film.insertBefore(frame, play); frame.focus({ preventScroll: true });
      if (window.YT && YT.Player) { hook(); return; }
      window.onYouTubeIframeAPIReady = hook;
      if (!$('#l15-api')) { var s = document.createElement('script'); s.id = 'l15-api'; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = ready; document.head.appendChild(s); }      
    });
    play.addEventListener('auxclick', ready);
    out.addEventListener('click', function () { stop(); ready(); });      
    out.addEventListener('auxclick', function () { stop(); ready(); });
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
  
  var reply = $('.l15-reply a'), take = null, tick = null;
  if (reply && (reply.dataset.say === '1' || location.protocol === 'file:')) {
    take = document.createElement('div'); take.className = 'l15-take'; take.hidden = true;
    var lab = document.createElement('label'), sure = document.createElement('p'); tick = document.createElement('input'); tick.type = 'checkbox'; tick.id = 'l15-take'; tick.setAttribute('aria-describedby', 'l15-sure');
    lab.appendChild(tick); lab.appendChild(document.createTextNode(T.take)); sure.id = 'l15-sure'; sure.textContent = T.sure; take.appendChild(lab); take.appendChild(sure);
    reply.parentNode.insertAdjacentElement('afterend', take); tick.addEventListener('change', bring);
  }
  function bring() { if (!take) return; take.hidden = !mem.say; if (!mem.say) tick.checked = false; reply.hash = tick.checked ? 'say=' + encodeURIComponent(mem.say) : ''; }
  function draw(byHand) {
    bring();
    lakes.forEach(function (l, i) {
      var has = !!mem.say; l.hidden = false;
      l.classList.toggle('l15-go', byHand === l); l.classList.toggle('l15-lamp-on', has);
      $('.l15-keep', l).hidden = has; $('.l15-kept', l).hidden = !has;
      $('.l15-lamp', l).alt = has ? T.lamp : '';
      if (!has) return;
      $('.l15-kept-say', l).textContent = T.q[0] + mem.say + T.q[1]; $('.l15-kept-say', l).classList.toggle('l15-long', mem.say.length > 26);
      $('.l15-kept-note', l).textContent = i && byHand !== l ? T.back : T.lit;
      $('.l15-copy', l).textContent = T.copy;
    });
  }
  
  function fly(l, from) {
    if (calm || !l.animate) return;
    var b = l.getBoundingClientRect(), v = $('.l15-lake-view', l).getBoundingClientRect();
    var x0 = from.left + from.width / 2 - b.left, y0 = from.top + from.height / 2 - b.top, x1 = v.width * .25, y1 = v.height * .84, top = v.height * .3;
    var m = document.createElement('span'); m.className = 'l15-mote'; l.appendChild(m);
    var f = [], n = 24; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t, cx = (x0 + x1) / 2, cy = 2 * top - (y0 + y1) / 2;
      f.push({ transform: 'translate(' + (u * u * x0 + 2 * u * t * cx + t * t * x1) + 'px,' + (u * u * y0 + 2 * u * t * cy + t * t * y1) + 'px)', opacity: t < .06 ? 0 : t > .97 ? 0 : 1 }); }
    m.style.left = m.style.top = '0'; m.animate(f, { duration: 1100, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'both' }).onfinish = function () { m.remove(); };
  }
  lakes.forEach(function (l) {
    var ta = $('textarea', l);
    $('.l15-keep', l).addEventListener('submit', function (e) {
      e.preventDefault(); var s = ta.value.trim().replace(/\n{2,}/g, '\n'); if (!s) { if (mem.say) { delete mem.say; save(); draw(); } ta.focus({ preventScroll: true }); return; }   
      var from = ta.getBoundingClientRect(); mem.say = s; save(); fly(l, from); draw(l);
      $('.l15-kept-note', l).focus({ preventScroll: true });
    });
    $('.l15-edit', l).addEventListener('click', function () { var s = mem.say; delete mem.say; draw(); ta.value = s; ta.focus({ preventScroll: true }); mem.say = s; });   
    $('.l15-copy', l).addEventListener('click', function () {
      var b = this, ok = function () { b.textContent = T.copied; };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(mem.say).then(ok, old); else old();
      function old() { var a = document.createElement('textarea'); a.value = mem.say; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); if (document.execCommand('copy')) ok(); a.remove(); b.focus(); }
    });
  });
  draw();
})();
