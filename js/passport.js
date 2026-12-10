// 關於頁「 LSA-711 星際護照 」翻頁（2026-12-10，版面在 工具/site_passport.py）
// 最後一頁的「下一頁」變成 ↺ 回到封面，點封底也會回到封面（2026-12-10 Robert：「翻頁到最後一頁，希望可以回到第一頁」）。
// 本體是橫向 scroll-snap，沒有 JS 也能滑；這裡加上一頁／下一頁、頁碼、方向鍵，點封面＝翻開。
(function () {
  var box = document.querySelector('.passport');
  if (!box) return;
  var track = box.querySelector('.pp-track'), nav = box.querySelector('.pp-nav');
  var prev = nav.querySelector('.pp-prev'), next = nav.querySelector('.pp-next'), count = nav.querySelector('.pp-count');
  var phone = window.matchMedia('(max-width: 759px)');
  var en = document.documentElement.lang === 'en', nextLabel = next.getAttribute('aria-label'), atEnd = false;
  function units() { return box.querySelectorAll(phone.matches ? '.pp-page' : '.pp-spread'); }
  function index() { return Math.round(track.scrollLeft / track.clientWidth); }
  // 蓋章動畫（2026-12-10 Robert：只放紀念版）：第一次翻到的那一頁（電腦是那一組攤開頁），章一枚一枚蓋下去；系統設定減少動態時不播
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function stamp(i) {
    if (box.dataset.ed !== 'special' || calm.matches) return;
    var u = units()[i]; if (!u) return;
    var list = [].filter.call(u.querySelectorAll('.pp-stamp'), function (s) { return !s.classList.contains('pp-stamped'); });
    list.forEach(function (s, k) { s.style.animationDelay = (0.25 + k * 0.22) + 's'; s.classList.add('pp-stamped'); });
    // 簽名像手寫一樣，從左到右慢慢寫出來（12/10 Robert：「紀念版的 Robert 簽名，應該也要像書寫一樣慢慢出現」），也是只寫一次
    // 封面的雙星：小金星繞著白星轉一圈半，再停回原位（12/10 Robert：「封面的雙星會稍微像是環繞一下，最後停下來，可可愛愛」）
    var orbit = u.querySelector('.pp-cover:not(.pp-back) .pp-orbit:not(.pp-orbited)');
    if (orbit) orbit.classList.add('pp-orbited');
    // 星羽號噴著藍色光圈飛進來停住（12/10），也是只飛一次
    var ship = u.querySelector('.pp-across:not(.pp-flown)');
    if (ship) ship.classList.add('pp-flown');
    var sig = u.querySelector('.pp-hand:not(.pp-signed)');
    if (sig) sig.classList.add('pp-signed');
    // 備註像湯姆．瑞斗的日記：墨水一段一段滲出來（12/10 Robert），標題先在，內文依序浮現，只寫一次
    var rm = u.querySelector('.pp-remarks:not(.pp-inked)');
    if (rm) {
      rm.classList.add('pp-inked');
      [].forEach.call(rm.querySelectorAll('p:not(.log)'), function (p, k) { p.style.animationDelay = (0.8 + k * 1.15) + 's'; });
    }
  }
  function update() {
    var n = units().length, i = Math.min(index(), n - 1);
    stamp(i);
    count.textContent = (i + 1) + ' / ' + n;
    prev.disabled = i <= 0;
    atEnd = i >= n - 1;
    next.textContent = atEnd ? '↺' : '→';
    next.setAttribute('aria-label', atEnd ? (en ? 'Back to the cover' : '回到封面') : nextLabel);
    var cur = units()[i];
    if (atEnd || (cur && (cur.classList.contains('pp-last') || cur.querySelector('.pp-last')))) hint();
  }
  function go(d) { track.scrollBy({ left: d * track.clientWidth, behavior: 'smooth' }); }
  prev.addEventListener('click', function () { go(-1); });
  function replay() {
    box.querySelectorAll('.pp-stamped, .pp-signed, .pp-inked, .pp-flown, .pp-orbited').forEach(function (el) {
      el.classList.remove('pp-stamped', 'pp-signed', 'pp-inked', 'pp-flown', 'pp-orbited');
    });
  }
  function rewind() { replay(); track.scrollTo({ left: 0, behavior: 'smooth' }); }
  next.addEventListener('click', function () { if (atEnd) rewind(); else go(1); });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  var cover = box.querySelector('.pp-cover:not(.pp-back)'), back = box.querySelector('.pp-back');
  if (cover) cover.addEventListener('click', function () { go(1); });
  if (back) back.addEventListener('click', rewind);
  var t;
  track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(update, 80); });
  window.addEventListener('resize', update);
  // 一般版／紀念版（2026-12-10）：只記到關掉網頁為止（sessionStorage），每次新來都從一般版開始；網站不收任何資料
  var ed = box.querySelector('.pp-ed'), KEY = 'lsa711-passport-ed'   // 12/10 改名：預設改一般版後，舊的存檔不沿用;
  function setEd(v) {
    box.dataset.ed = v;
    if (v === 'special') setTimeout(function () { stamp(Math.min(index(), units().length - 1)); }, 30);
    ed.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ed === v)); });
  }
  if (ed) {
    try { var saved = sessionStorage.getItem(KEY); if (saved === 'std' || saved === 'special') setEd(saved); } catch (e) {}
    ed.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { setEd(b.dataset.ed); try { sessionStorage.setItem(KEY, b.dataset.ed); } catch (e) {} });
    });
    ed.hidden = false;
  }
  // 讀到最後一頁、還在一般版：子琦跳出來提示可以看看紀念版（每次開啟網頁只提示一次）
  var ginni = box.querySelector('.pp-ginni');
  function hint() {
    if (!ginni || box.dataset.ed !== 'std') return;
    try { if (sessionStorage.getItem('lsa711-pp-hint')) return; } catch (e) {}   // 12/10 改：只有按 ✕ 才記住，重新整理也會再出來
    ginni.hidden = false;
  }
  if (ginni) {
    ginni.querySelector('.pp-try').addEventListener('click', function () {
      setEd('special'); try { sessionStorage.setItem(KEY, 'special'); } catch (e) {} ginni.hidden = true; rewind();
    });
    ginni.querySelector('.pp-x').addEventListener('click', function () { ginni.hidden = true; try { sessionStorage.setItem('lsa711-pp-hint', '1'); } catch (e) {} });
  }
  // 全螢幕（2026-12-10 Robert：「希望可以有全螢幕的功能，比較有沉靜感」）：
  //   支援的瀏覽器用真的全螢幕；iPhone 的 Safari 不支援，就用 .pp-full 把護照鋪滿整個畫面，看起來一樣。
  var fullBtn = box.querySelector('.pp-full-btn'), fullLabel = fullBtn && fullBtn.getAttribute('aria-label');
  function setFull(on) {
    var i = index();
    box.classList.toggle('pp-full', on);
    document.documentElement.classList.toggle('pp-lock', on);
    fullBtn.setAttribute('aria-label', on ? fullBtn.dataset.exit : fullLabel);
    track.style.scrollBehavior = 'auto'; track.scrollLeft = i * track.clientWidth; track.style.scrollBehavior = '';
    update();
  }
  if (fullBtn) {
    fullBtn.addEventListener('click', function () {
      var on = !box.classList.contains('pp-full');
      if (on && box.requestFullscreen) box.requestFullscreen().catch(function () {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(function () {});
      setFull(on);
    });
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && box.classList.contains('pp-full')) setFull(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('pp-full')) setFull(false); });
  }
  // 全螢幕時頁首被蓋住，在翻頁列放一顆深淺色切換（太陽／月亮），按了等於按頁首的「切換淺色」
  var themeBtn = box.querySelector('.pp-theme-btn'), siteToggle = document.querySelector('.theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    if (siteToggle) siteToggle.click();
    else { var r = document.documentElement, n = r.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; r.setAttribute('data-theme', n); try { localStorage.setItem('theme', n); } catch (e) {} }
  });
  nav.hidden = false;
  update();
})();
