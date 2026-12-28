// 我的行李箱（試作，2026-12-26，頁面在 工具/site_page_suitcase.py）：依讀者自己的紀錄貼貼紙、填數字。
// 只讀讀者這個瀏覽器裡的紀錄（js/reading.js 的 LSA_ME、登機證 lsa-ticket、碎片 lsa-fragments），不送出。
// 預覽：網址加 ?demo=1 全部貼滿、?demo=2 貼一半，都不寫入紀錄。正面是登機證、護照、星海圖、航線、碎片，背面是艙房的窗。
(function () {
  var box = document.getElementById('suitcase');
  if (!box) return;
  var _ = window.LSA_SAY, gap = /^(en|ko)/.test(document.documentElement.lang) ? ' ' : '';      // 外語頁的字（js/site.js、js/lang-xx.js）；英文、韓文兩句話之間要空一格
  var stage = box.querySelector('.cs-stage'), demo = +(location.search.match(/[?&]demo=([12])/) || [])[1] || 0;
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function got() {
    if (demo === 1) return { n: 82, total: 82, stamps: 11, all: 11, k: { ship: 1, passport: 1, ticket: 1, map: 1, start: 1, ai: 1, people: 1, mind: 1, world: 1, egg: 1, a: 1, b: 1, crew: 1, lab: 1, avionics: 1, manual: 1 }, ticket: { t: 'W', zh: '白羽艙', seat: 'W-01A', date: '2026-12-24' }, frags: 3, full: true };
    if (demo === 2) return { n: 23, total: 82, stamps: 6, all: 11, k: { ship: 1, passport: 1, ticket: 1, map: 1, start: 1, ai: 1, a: 1, crew: 1, lab: 1, avionics: 1 }, ticket: { t: 'S+', zh: '銀羽豪華艙', seat: 'S+-D4-12', date: '2026-12-24' }, frags: 1 };
    var me = window.LSA_ME ? LSA_ME() : { n: 0, total: 0, stamps: [], done: null }, k = {}, on = me.stamps.filter(function (s) { return s.on; }), t = load('lsa-ticket', null), f = [].concat(load('lsa-fragments', [])).length;
    on.forEach(function (s) { k[s.k] = 1; });                       // 四間艙房和五條航線：和護照的章同一套條件
    if (on.length) k.passport = 1; if (me.n) k.map = 1; if (t && t.zh) k.ticket = 1; if (f >= 3) k.egg = 1;
    // 航電艙：軌道計時器的任務紀錄裡有一次倒數完成（kind: 'cd'）。計時器的紀錄讀者可以清掉，所以看到就另外記一筆，貼紙不會掉
    if ([].concat(load('lsa711-orbit-log', [])).some(function (x) { return x && x.kind === 'cd'; })) try { localStorage.setItem('lsa-focus', '1'); } catch (e) {}
    if (load('lsa-focus', 0)) k.avionics = 1; if (load('lsa-manual', 0)) k.manual = 1; if (load('lsa-ship', 0)) k.ship = 1;       // 手冊：翻過一頁就算（js/flip.js）；星羽號：逛過艙位配置圖（js/site.js）
    return { n: me.n, total: me.total, stamps: on.length, all: me.stamps.length, k: k, ticket: t, frags: f, full: !!me.done };
  }
  var keep = box.querySelector('.cs-keep button'), now = { n: 0, all: 0 }, turned = false;       // turned：翻到背面看過了，子琦就不再提醒背面有貼紙
  function draw() {
    var g = got(), list = [].slice.call(stage.querySelectorAll('.stk:not(.is-lock)')), have = 0, behind = 0, todo = box.querySelector('.cs-todo'), wait = { front: 0, back: 0 };
    var fill = function (k, v) { [].forEach.call(stage.querySelectorAll('[data-fill="' + k + '"]'), function (x) { x.textContent = v; }); };
    fill('stamps', g.stamps + '/' + g.all); fill('stars', g.n + '/' + g.total); fill('frags', Math.min(3, g.frags) + '/3');
    if (g.k.ticket) { fill('class', _(g.ticket.zh)); fill('seat', String(g.ticket.seat || '').split('-').pop())   /* S+-D4-12 太長，票根只放最後一段 */; fill('date', 'SW711 · ' + g.ticket.date); stage.querySelector('[data-k="ticket"]').dataset.tier = g.ticket.t; }
    stage.querySelector('[data-k="passport"]').classList.toggle('is-gold', !!g.all && g.stamps === g.all); stage.querySelector('[data-k="map"]').classList.toggle('is-gold', !!g.full);
    todo.textContent = '';
    list.forEach(function (li) {
      var a = li.firstElementChild, on = !!g.k[li.dataset.k];
      if (on) { have++; if (li.closest('.cs-face').dataset.side === 'back') behind++; if (!li.classList.contains('is-on')) { li.style.animationDelay = (.25 + wait[li.closest('.cs-face').dataset.side]++ * .16) + 's'; li.classList.add('is-on'); } a.setAttribute('aria-label', _('{k}：已經貼上', { k: a.dataset.name })); return; }
      li.classList.remove('is-on');
      a.setAttribute('aria-label', _('{k}：還沒拿到，{how}', { k: a.dataset.name, how: a.dataset.how }));
      var row = document.createElement('li'), l = document.createElement('a'); l.href = a.getAttribute('href'); l.textContent = a.dataset.how + ' →'; row.appendChild(document.createTextNode(_('{k}：', { k: a.dataset.name }))); row.appendChild(l); todo.appendChild(row);
    });
    box.querySelector('.cs-num b').textContent = have; keep.hidden = !have; now = { n: have, all: list.length };
    // 貼滿一次就把五種顏色打開並記住：之後網站加了新貼紙，已經拿到的顏色不收回
    if (have === list.length && !demo) try { localStorage.setItem('lsa-colors', '1'); } catch (e) {}
    [].forEach.call(box.querySelectorAll('.cs-gift'), function (b) { b.hidden = !(have === list.length || (!demo && load('lsa-colors', 0))); });
    box.querySelector('.cs-h').hidden = todo.hidden = have === list.length;
    box.querySelector('.cs-say').textContent = !have ? _('行李箱還是新的，一張貼紙都沒有。先去哪一站好呢？') : have === list.length ? _('全部貼滿了。海關一看就知道你是常客，所以我多留了幾種顏色給你挑。') :
      !behind || turned ? _('已經貼了 {n} 張。點貼紙可以回到那個地方，虛線是還沒去過的。', { n: have }) : behind === have ? _('已經貼了 {n} 張，貼在背面。翻過來看看呀。', { n: have }) : _('已經貼了 {n} 張，其中 {m} 張在背面。翻過來看看呀。', { n: have, m: behind });
  }
  // 轉身：箱子側過去再轉回來，中途換面。貼紙第一次看到時才播貼上去的動畫，之後翻面不重播
  var turn = stage.querySelector('.cs-turn'), flip = stage.querySelector('.cs-flip'), say = box.querySelector('.cs-say'), still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, busy = false;
  flip.addEventListener('click', function () {
    if (busy) return; busy = turned = true;
    var here = stage.querySelector('.cs-face:not([hidden])'), then = stage.querySelector('.cs-face[hidden]'), back = then.dataset.side === 'back';
    if (!still) turn.classList.add('is-out');
    setTimeout(function () {
      [].forEach.call(here.querySelectorAll('.stk.is-on'), function (x) { x.classList.add('is-set'); });
      here.hidden = true; then.hidden = false; flip.textContent = back ? _('翻回正面 ↻') : _('翻到背面 ↻');
      if (back) say.textContent = _('背面是艙房的窗戶，去過哪一間，就有哪一扇。'); else draw();
      if (!still) { turn.classList.remove('is-out'); turn.classList.add('is-in'); void turn.offsetWidth; turn.classList.remove('is-in'); }
      setTimeout(function () { busy = false; }, still ? 0 : 260);
    }, still ? 0 : 240);
  });
  stage.querySelector('.is-lock button').addEventListener('click', function () { say.textContent = _('這間艙房還鎖著。我知道裡面是什麼，但我不說。'); say.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); });
  function color(c) { var b = c && /^\w+$/.test(c) && box.querySelector('.cs-pick [data-c="' + c + '"]:not([hidden])'); c = b ? c : 'silver'; stage.dataset.case = c; [].forEach.call(box.querySelectorAll('.cs-pick button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === c)); }); }
  box.querySelector('.cs-pick').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    color(b.dataset.c); if (!demo) try { localStorage.setItem('lsa-case', b.dataset.c); } catch (x) {}
  });
  function mine() { try { color(localStorage.getItem('lsa-case')); } catch (e) { color(''); } }   // 還沒拿到的顏色認不得，就回到白羽銀
  draw(); mine();
  // 下載圖片（js/keepsake.js）：現在看到的是哪一面、哪個顏色，圖就是那個樣子
  keep.addEventListener('click', function () {
    var b = box.querySelector('.cs-pick [aria-pressed="true"]');
    if (!busy) LSA_KEEP.suitcase({ face: stage.querySelector('.cs-face:not([hidden])'), defs: stage.querySelector('.cs-defs defs'), color: b.textContent, id: b.dataset.c, n: now.n, all: now.all });
  });
  // 紀錄檔（js/backup.js）：下載帶走，換裝置再上傳。上傳是併進來，只會變多；下載前先問要不要放名字、照片和任務名稱（2026-12-27）
  var up = box.querySelector('.cs-load'), pick = box.querySelector('.cs-file input'), tell = function (t) { say.textContent = t; say.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); };
  var OOPS = { json: _('這個檔案我讀不懂，可能是少了一個逗號或引號。你原本的紀錄沒有動到。'), other: _('這不是 LSA-711 的紀錄檔。你原本的紀錄沒有動到。'), empty: _('這個檔案裡沒有我認得的紀錄。你原本的紀錄沒有動到。'), big: _('這個檔案太大了，不像是紀錄檔。你原本的紀錄沒有動到。') };
  box.querySelector('.cs-save').addEventListener('click', function () {
    var own = LSA_BACKUP.own(LSA_BACKUP.keys).join(_('、')), go = function (bare) {
      var n = LSA_BACKUP.save(LSA_BACKUP.keys, _('LSA-711_我的紀錄'), bare);
      tell(!n ? _('行李箱還是空的，沒有東西可以打包。先去走走吧。') : !own ? _('紀錄檔開始下載了。') : bare ? _('紀錄檔開始下載了。裡面只有旅程紀錄。') : _('紀錄檔開始下載了。裡面有你的{what}，傳給別人之前先想一下。', { what: own }));
    };
    if (!own) return go(false);
    LSA_ASK(this, { say: _('要把你的{what}也一起裝箱嗎？檔案如果會傳給別人，只帶旅程紀錄比較安心。', { what: own }), what: _('旅程紀錄：讀過的文章、護照的章、登機證、貼紙和計時器的時間。'), no: _('只帶旅程紀錄'), other: function () { go(true); }, yes: _('全部都帶') }, function () { go(false); });
  });
  up.addEventListener('click', function () { pick.click(); });
  pick.addEventListener('change', function () {
    var f = pick.files && pick.files[0]; pick.value = ''; if (!f) return;
    LSA_BACKUP.read(f, LSA_BACKUP.keys, function (err, r) {
      if (err) return tell(OOPS[err]);
      var d = r.data, has = [], go = function () {
        var was = LSA_ME().n, more = r.put(), n;
        if (more === null) return tell(_('這台裝置存不下，可能是照片太大。你原本的紀錄沒有動到。'));
        draw(); mine(); n = LSA_ME().n;
        tell([more ? _('歡迎回來，行李都到齊了，我一件一件幫你貼回去。') : _('這個檔案裡的，這台裝置都已經有了，不用再搬。'), was && n > was ? _('星星從 {a} 顆變成 {b} 顆。', { a: was, b: n }) : '', r.bad ? _('有 {n} 項我認不得，先跳過了。', { n: r.bad }) : ''].filter(Boolean).join(gap));
      };
      if (d['lsa-read']) has.push(_('{n} 顆星', { n: Object.keys(d['lsa-read']).length })); if (d['lsa-ticket']) has.push(_('登機證')); if (d['lsa-fragments']) has.push(_('{n} 段傳訊碎片', { n: d['lsa-fragments'].length })); if (d['lsa711-orbit-log']) has.push(_('計時器日誌 {n} 筆', { n: d['lsa711-orbit-log'].length })); if (d['voy-name'] || d['voy-photo']) has.push(_('名字或照片'));
      if (!LSA_BACKUP.keys.some(function (k) { return k !== 'lsa-case' && localStorage.getItem(k) !== null; })) return go();   // 新裝置，直接放進來，不用問
      LSA_ASK(up, { say: _('要把這個檔案裡的行李搬進來嗎？這台裝置上已經有的都會留著，只會變多。'), what: (function (v) { return r.saved ? _('檔案裡有：{what}（{d} 下載的）。', v) : _('檔案裡有：{what}。', v); })({ what: has.join(_('、')) || _('一些小紀錄'), d: r.saved }), no: _('先不要'), yes: _('搬進來') }, go);
    });
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) draw(); });
  window.addEventListener('storage', draw);
})();
