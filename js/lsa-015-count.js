// LSA_015 的匿名次數統計（2026-12-31，Robert 和墨羽：「 一封允許你自由來去的邀請函 」）。沿用全站的 GoatCounter，只多送幾個固定的動作名稱。
// 送出去的只有「 lsa015-來源-入口語言-動作 」，例如 lsa015-nl-zh-film_start。讀者寫的字、選項、信箱、回信代號、網址參數都不送，也不和回信配對。
// 同一個分頁、四種語言合起來算一次觀察，同一個動作只送一次；超過 30 分鐘沒有動靜，下次打開這一頁才重新起算。
// 統計載不到、被擋、存不進去都安靜放棄，不影響看電影、讀信、換語言和寄明信片：別的程式一律先看 window.l15Count 在不在才叫它。
(function () {
  if (location.hostname !== 'robert3h.github.io') return;      /* 電腦上試看、翻譯網站、網頁快照都不算 */
  try {
    var KEY = 'lsa-015-count', IDLE = 30 * 60e3, GIVE_UP = 20e3, born = Date.now(), langs = ['zh', 'en', 'ja', 'ko'];
    var names = ['entry', 'engaged', 'film_start', 'film_end', 'youtube_out', 'letter_open', 'card_sent', 'near_end', 'next_click'];
    var from = { nl: 'linkedin_newsletter/newsletter/lsa015', post: 'linkedin_post/social/lsa015', line: 'line/message/lsa015' };
    var st = null, root = document.documentElement;
    try { st = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
    if (!st || !st.done || !st.wait || !(born - st.at < IDLE)) {
      var q = new URLSearchParams(location.search), tag = ['source', 'medium', 'campaign'].map(function (k) { return q.get('utm_' + k); }).join('/');
      var src = Object.keys(from).filter(function (k) { return from[k] === tag; })[0] || 'other', lang = (root.lang || '').slice(0, 2);
      st = { src: src, lang: langs.indexOf(lang) > -1 ? lang : 'zh', done: {}, wait: [], step: 0 };
    }
    var save = function () { st.at = Date.now(); try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };      /* 存不進去就只在這一頁有效 */
    save();

    /* 全站的瀏覽統計載好、也送過這一頁之後，才送動作；等 20 秒還沒有就放棄 */
    var ready = false, send = function () {
      if (!ready) return;
      var list = st.wait; st.wait = []; save();
      list.forEach(function (n) { goatcounter.count({ event: true, path: 'lsa015-' + st.src + '-' + st.lang + '-' + n, title: 'LSA_015 ' + n, referrer: '' }); });
    };
    var add = function (n) { if (names.indexOf(n) < 0 || st.done[n]) return; st.done[n] = 1; st.wait.push(n); };
    window.l15Count = function (n) {
      try { add(n); if (n === 'film_start' || n === 'letter_open') add('engaged'); save(); send(); } catch (e) {}
    };
    var look = setInterval(function () {
      try {
        if (document.visibilityState !== 'visible') { born = Date.now(); return; }      /* 在背景打開的分頁：等讀者真的看到才算到站 */
        add('entry');
        if (window.goatcounter && goatcounter.count) {
          clearInterval(look);
          /* 來源已經記下了，網址還原成乾淨的：讀者複製、分享出去的不會帶著電子報的標籤 */
          if (location.search) history.replaceState(history.state, '', location.pathname + location.hash);
          ready = true; send();
        } else if (Date.now() - born > GIVE_UP) { clearInterval(look); st.wait = []; save(); }
      } catch (e) { clearInterval(look); }
    }, 300);

    /* 讀者還在用這一頁：30 分鐘從最後一次動作起算 */
    ['scroll', 'pointerdown', 'keydown'].forEach(function (k) { addEventListener(k, function () { if (Date.now() - st.at > 15e3) save(); }, { passive: true }); });

    /* 抵達文末：照順序看到信的中段、第五題、最後一句，每一段都在畫面裡停 2 秒以上。直接跳到明信片或頁尾，前面沒停過就不算 */
    var stops = [document.getElementById('l15-5'), document.querySelector('.l15-five .q:last-child'), document.querySelector('.l15-last')];
    if (window.IntersectionObserver && stops.every(Boolean) && !st.done.near_end) {
      var on = [false, false, false], since = 0;
      var eye = new IntersectionObserver(function (L) { L.forEach(function (e) { var i = stops.indexOf(e.target); on[i] = e.isIntersecting; if (i === st.step) since = 0; }); });
      stops.forEach(function (x) { eye.observe(x); });
      var pace = setInterval(function () {
        if (!on[st.step] || document.visibilityState !== 'visible') { since = 0; return; }
        if (!since) { since = Date.now(); return; }
        if (Date.now() - since < 2000) return;
        since = 0; st.step++; save();
        if (st.step > 2) { clearInterval(pace); eye.disconnect(); window.l15Count('near_end'); }
      }, 250);
    }

    /* 點往其他文章：上一篇、下一篇、文中連到的別篇，還有「 全部文章 」。換語言、頁內跳轉、站外連結都不算 */
    var next = function (e) {
      var a = e.target.closest && e.target.closest('.l15-letter a[href], a.float-nav');
      if (!a || e.type === 'auxclick' && e.button !== 1 || a.origin !== location.origin) return;
      var m = /^\/lsa711\/lsa\/([^\/]+)\//.exec(a.pathname); if (m && m[1] !== 'lsa-015') window.l15Count('next_click');
    };
    document.addEventListener('click', next); document.addEventListener('auxclick', next);
  } catch (e) {}
})();
