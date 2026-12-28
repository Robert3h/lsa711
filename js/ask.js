// 不可逆的動作之前，子琦再問一次（2026-12-26 Robert：像 GitHub 一樣要再確認；不用輸入驗證碼，改成確認按鈕換位置）。
// 用法：LSA_ASK(剛才按的按鈕, { say: 子琦的話, what: 會發生什麼, keep: 什麼會留著, yes: 確認按鈕的字 }, 確定之後做的事)
// 兩個選項都要做事的時候（2026-12-27 下載紀錄檔）：o.no 是第一個按鈕的字，o.other 是按了它要做的事；按 Esc 或點視窗外面＝什麼都不做
// 軌道計時器是獨立的一頁，建站時把這支直接嵌進去（工具/site_page_orbit_timer.py），所以頭像、名字、「先留著」可以另外指定
(function () {
  var _ = window.LSA_SAY || function (s) { return s; };                // 外語頁的字；軌道計時器是獨立的一頁，沒有 site.js，就原樣顯示
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  var src = (document.currentScript || {}).src || '', face = src.replace(/js\/ask\.js.*$/, 'assets/lab/avatar-ginni.jpg');
  window.LSA_ASK = function (from, o, go) {
    var d = el('dialog', 'ask');
    if (!d.showModal) { if (window.confirm(o.say + '\n' + o.what)) go(); else if (o.other) o.other(); return; }   // 舊瀏覽器沒有這種視窗：用內建的確認框
    var crew = el('div', 'qa-crew qa-crew-ginni'), im = el('img'), box = el('div'), say = el('p', 'qa-bubble', o.say), row = el('div', 'ask-go'), no = el('button', 'btn primary', o.no || _('先留著')), yes = el('button', 'btn', o.yes);
    im.src = o.face || face; im.width = im.height = 40; im.alt = '';
    box.appendChild(el('span', 'qa-who', o.who || _('座艙長 永瀨子琦 · Ginni'))); box.appendChild(say); crew.appendChild(im); crew.appendChild(box); d.appendChild(crew);
    say.id = 'ask-say'; d.setAttribute('aria-labelledby', 'ask-say');
    d.appendChild(el('p', 'ask-what', o.what)); if (o.keep) d.appendChild(el('p', 'ask-keep', o.keep));
    no.type = yes.type = 'button'; yes.className += ' ask-yes'; row.appendChild(no); row.appendChild(yes); d.appendChild(row);
    // 確認按鈕避開剛才按的位置：視窗開在畫面的另一半，按鈕也換到左右的另一邊。手指連點兩下，不會直接確認
    var r = from.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight;
    d.style.margin = r.top + r.height / 2 < H / 2 ? 'auto auto 16px' : '16px auto auto';
    if (r.left + r.width / 2 > W / 2) row.classList.add('is-left');
    no.addEventListener('click', function () { d.close(); if (o.other) o.other(); });
    yes.addEventListener('click', function () { d.close(); go(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });     // 點視窗外面＝先留著，Esc 也一樣
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d); d.showModal(); no.focus();
  };
})();
