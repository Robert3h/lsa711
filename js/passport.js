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
  function update() {
    var n = units().length, i = Math.min(index(), n - 1);
    count.textContent = (i + 1) + ' / ' + n;
    prev.disabled = i <= 0;
    atEnd = i >= n - 1;
    next.textContent = atEnd ? '↺' : '→';
    next.setAttribute('aria-label', atEnd ? (en ? 'Back to the cover' : '回到封面') : nextLabel);
  }
  function go(d) { track.scrollBy({ left: d * track.clientWidth, behavior: 'smooth' }); }
  prev.addEventListener('click', function () { go(-1); });
  function rewind() { track.scrollTo({ left: 0, behavior: 'smooth' }); }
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
  // 一般版／紀念版（2026-12-10）：記在讀者自己的瀏覽器（localStorage），網站不收任何資料
  var ed = box.querySelector('.pp-ed'), KEY = 'lsa711-passport-edition';
  function setEd(v) {
    box.dataset.ed = v;
    ed.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ed === v)); });
  }
  if (ed) {
    try { var saved = localStorage.getItem(KEY); if (saved === 'std' || saved === 'special') setEd(saved); } catch (e) {}
    ed.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { setEd(b.dataset.ed); try { localStorage.setItem(KEY, b.dataset.ed); } catch (e) {} });
    });
    ed.hidden = false;
  }
  nav.hidden = false;
  update();
})();
