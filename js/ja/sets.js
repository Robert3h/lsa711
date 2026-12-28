// 子琦的套餐（2026-11-30，Robert 的點子）：全部傳訊頁的 3～5 份閱讀組合。
// 滑鼠移過去（或用鍵盤移到）→ 子琦先說這份在講什麼、適合誰；點下去 → 列出那幾篇，照建議的閱讀順序編號。
// 手機沒有「滑過去」，點一下就同時換說明＋列出來。再點同一份就收起來。
// 文章從下面的清單複製（標題、連結、艙房標籤都一樣），套餐內容在 工具/套餐清單.csv。
// 沒有 JS 時整張卡片維持 hidden，讀者照樣看得到下面的完整清單。
(function () {
  var box = document.querySelector('.arc-sets');
  if (!box) return;
  var btns = box.querySelectorAll('.set-btn');
  var sayT = box.querySelector('.sets-say-t');
  var out = box.querySelector('.sets-out'), outH = box.querySelector('.sets-out-h'), ol = box.querySelector('.sets-list');
  var hover = matchMedia('(hover: hover)').matches;
  var HELLO = hover ? '航路にカーソルを合わせると、どこを飛ぶのか、どんな方に合うのかをお話しします。気に入ったら、押して搭乗してください。'
                    : '航路をひとつ選ぶと、どこを飛ぶのか、どんな方に合うのかをお話しします。下に経由地が並びます。';
  var picked = null;

  var landText = '';
  function say(b) { sayT.textContent = b ? b.dataset.say : HELLO; }
  // 滑走後回到已選的那條航線；選的是空投就回到落地台詞
  function back() { if (picked && picked.classList.contains('set-drop')) sayT.textContent = landText; else say(picked); }
  function find(slug) { var a = document.querySelector('.archive a[href="../' + slug + '/index.html"]'); return a && a.closest('.arc-item'); }
  function open(b) {
    picked = b;
    btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    ol.innerHTML = ''; ol.classList.remove('is-drop');
    if (!b) { out.hidden = true; say(null); return; }
    b.dataset.keys.split(' ').forEach(function (slug) {
      var li = find(slug);
      if (!li) return;
      var c = li.cloneNode(true); c.hidden = false; ol.appendChild(c);
    });
    outH.textContent = b.querySelector('.set-name').textContent + ' · ' + ol.children.length + ' か所の経由地を、この順番で飛びます';
    out.hidden = false; say(b);
  }
  // 🪂 空投（2026-11-30）：隨機落在一篇本站文章（不連到站外），每次都換一篇、不會連續落在同一篇。
  // 子琦的落地台詞隨機挑一句，像扭蛋一樣每次不太一樣（Claude 擬、Robert 2026-11-30 定稿；子琦愛試探、偶爾調皮，見 CLAUDE.md 寫作風格）
  var LAND = [
    '着地成功！この文章、私も好きなんです。ごゆっくりどうぞ。',
    'うーん……今日は少し風が強くて、ここまで流されちゃいました。せっかく来たんですから、読んでみませんか？',
    'パラシュートならたくさんあります。この着地点が気に入らなければ、もう一回どうぞ。',
    'おめでとうございます、ぴったり着地です。Julian は何度練習しても、ここまで正確じゃなかったんですよ。',
    'ここは電波がとてもいいんです。Robert もこれを書いたとき、きっとそう思っていたはず。',
    '着地点は、私がこの目で確認済み。海には落ちていません。チーフパーサーの投下技術は、けっこう頼りになるんですよ（笑）。'
  ];
  var pool = Array.prototype.filter.call(document.querySelectorAll('.archive .arc-item'), function (li) {
    return li.querySelector('.arc-read:not(.arc-ext)');
  });
  var lastLi = null, lastLine = -1, drops = 0;
  function drop(b) {
    if (!pool.length) return;
    var li, k;
    do { li = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && li === lastLi);
    do { k = Math.floor(Math.random() * LAND.length); } while (LAND.length > 1 && k === lastLine);
    lastLi = li; lastLine = k; drops++;
    picked = b;
    btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    ol.innerHTML = ''; ol.classList.add('is-drop');
    var c = li.cloneNode(true); c.hidden = false; ol.appendChild(c);
    // 2026-11-30 Robert：空投只留一篇、不會累積，讀者點開後要能回來繼續跳 → 落點的連結開新分頁，這頁和跳了幾次都還在
    c.querySelectorAll('a').forEach(function (a) { a.target = '_blank'; a.rel = 'noopener'; });
    outH.textContent = '🪂 着地点' + (drops > 1 ? ' · 第 ' + drops + ' 回' : '') + '（新しいタブで開くので、読み終えたら戻ってまた跳べます）';
    out.hidden = false; sayT.textContent = landText = LAND[k];
  }

  btns.forEach(function (b) {
    if (b.classList.contains('set-drop')) {
      b.addEventListener('click', function () { drop(b); });   // 空投每按一次就再跳一次，不會收起來
    } else b.addEventListener('click', function () { open(picked === b ? null : b); });
    // 只是滑過去：先換說明，不列文章；離開後回到已經選的那份（或打招呼）
    if (hover) {
      b.addEventListener('mouseenter', function () { say(b); });
      b.addEventListener('mouseleave', back);
    }
    b.addEventListener('focus', function () { say(b); });
    b.addEventListener('blur', back);
  });
  say(null);
  box.hidden = false;
  // 網址 #route-start、#route-ai……直接打開那條航線（維修日誌、貼文可以連到某一條）
  var m = location.hash.match(/^#route-([\w-]+)$/);
  if (m) { var rb = box.querySelector('.set-btn[data-set="' + m[1] + '"]'); if (rb) open(rb); }
})();
