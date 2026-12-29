// 來自 LSA-711 的傳訊（2026-12-01，Robert 的點子）：航電艙兩具儀表（股市晴雨表、家庭防災包）頁面最下面的小卡，
// 子琦推薦一篇 Robert 的文章，雙宇說一句那篇文章裡的原文；每次打開隨機一篇，按「換一篇」再換。
// 這支放在 LSA 網站，兩個工具只要放：
//   <div class="lsa-recs" data-tool="market_weather"></div>
//   <script src="https://robert3h.github.io/lsa711/js/lsa-recs.js" defer></script>
// 文章清單是 LSA 建站時產生的 avionics/recs.json（來源 工具/航電艙推薦文章.csv），換文章只要改 LSA、工具不用動。
// 讀不到清單（沒網路、本機直接開檔）就什麼都不顯示，工具本身照常用。
// 外語讀者從這兩個工具按「 Robert Huang 黃星翰 」回網站，不要掉進中文首頁（2026-12-29 Robert：「 回到我的個人網站時，肯定只有預設英文是合理的 」）。
//   從網站哪一種語言的頁點過來，就回那一種；看不出來、瀏覽器也沒有設中文的，回英文首頁。工具本身只有中文，這裡只改連回網站的那個連結。
(function () {
  var home = 'https://robert3h.github.io/lsa711/', ref = document.referrer, lang = 'zh', m;
  if (ref.indexOf(home) === 0) { m = /\/(en|ja|ko)\.html(?:[?#]|$)/.exec(ref) || /\/lsa711\/(en)\//.exec(ref); if (m) lang = m[1]; }
  else if (!(navigator.languages || [navigator.language || 'zh']).some(function (l) { return /^zh/i.test(l); })) lang = 'en';
  if (lang !== 'zh') document.querySelectorAll('a[href="' + home + '"]').forEach(function (a) { a.href = home + (lang === 'en' ? 'en/' : lang + '.html'); });
})();
(function () {
  var box = document.querySelector('.lsa-recs[data-tool]');
  if (!box || !window.fetch) return;
  var SRC = 'https://robert3h.github.io/lsa711/avionics/recs.json';
  // 兩個工具都有深色、淺色：看頁面底色決定用網站的深色橘（#d97757）還是淺色橘（#b4532e），白底上字才看得清楚
  function light() {
    var n = box, c;
    while (n && n.nodeType === 1) { c = getComputedStyle(n).backgroundColor; if (c && c !== 'transparent' && !/rgba\(.*, 0\)$/.test(c)) break; n = n.parentNode; c = ''; }
    var m = (c || 'rgb(15,17,19)').match(/\d+/g); return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) > 150;
  }
  var L = light(), OR = L ? '#b4532e' : '#d97757', OR2 = L ? '#8f3f20' : '#eb9474', DATA = L ? '#0b7285' : '#6fd3e3';
  var CSS = '.lsa-recs{max-width:760px;margin:28px auto 8px;padding:0 1rem;font-size:15px;line-height:1.7}' +
    '.lsa-recs .lr-card{border:1px solid rgba(128,128,128,.35);border-radius:10px;padding:16px 18px}' +
    '.lsa-recs .lr-label{margin:0 0 10px;font:12px/1.4 "Cascadia Mono",Consolas,monospace;letter-spacing:.06em;color:' + DATA + '}' +
    '.lsa-recs .lr-row{display:flex;gap:10px;align-items:flex-start;margin:0 0 10px}' +
    '.lsa-recs .lr-row img{width:36px;height:36px;border-radius:50%;flex:none;object-fit:cover}' +
    '.lsa-recs .lr-who{display:block;font-size:12px;opacity:.7}' +
    '.lsa-recs .lr-row p{margin:0}' +
    '.lsa-recs a.lr-title{color:' + OR + ';font-weight:700;text-underline-offset:3px}' +
    '.lsa-recs a.lr-title:hover{color:' + OR2 + '}' +
    '.lsa-recs .lr-foot{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:4px}' +
    '.lsa-recs button{font:inherit;font-size:14px;min-height:40px;padding:6px 14px;border-radius:999px;border:1px solid ' + OR + ';background:none;color:' + OR + ';cursor:pointer}' +
    '.lsa-recs button:hover,.lsa-recs button:focus-visible{background:' + OR + ';color:#fff}' +
    '.lsa-recs .lr-note{font-size:12px;opacity:.65;margin:0}';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function who(src, name, body) {
    var row = el('div', 'lr-row'), img = el('img'); img.src = src; img.alt = ''; img.width = 36; img.height = 36;
    var p = el('p'); p.appendChild(el('span', 'lr-who', name)); body.forEach(function (n) { p.appendChild(n); });
    row.appendChild(img); row.appendChild(p); return row;
  }
  fetch(SRC).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (j) {
    var T = j.tools && j.tools[box.getAttribute('data-tool')];
    if (!T || !T.items || !T.items.length) return;
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    var card = el('section', 'lr-card'); card.setAttribute('aria-label', '來自 LSA-711 的傳訊');
    var slot = el('div'), last = -1;
    function show() {
      var k; do { k = Math.floor(Math.random() * T.items.length); } while (T.items.length > 1 && k === last);
      last = k; var it = T.items[k];
      var a = el('a', 'lr-title', it.t); a.href = it.u; a.target = '_blank'; a.rel = 'noopener';
      var br = document.createElement('br');
      slot.innerHTML = '';
      slot.appendChild(who(j.ginni, '座艙長 子琦', [document.createTextNode(T.say.replace('{mood}', it.mood)), br, a]));
      slot.appendChild(who(j.julian, '機長 雙宇', [document.createTextNode('「 ' + it.q + ' 」'), el('span', 'lr-who', '— 摘自這篇，Robert 寫的')]));
    }
    card.appendChild(el('p', 'lr-label', 'FROM LSA-711 · 來自 Robert 的寫作星球'));
    card.appendChild(slot);
    var foot = el('div', 'lr-foot'), btn = el('button', '', '換一篇');
    btn.type = 'button'; btn.addEventListener('click', show);
    foot.appendChild(btn); foot.appendChild(el('p', 'lr-note', T.note));
    card.appendChild(foot);
    show(); box.appendChild(card);
  }).catch(function () {});
})();
