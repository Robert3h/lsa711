// 子琦與雙宇的小遊戲（2026-11-17 正式上架，拿掉「試映」字眼）
// 台詞資料由頁面裡的 <script id="game-data"> 提供，全部取自已發表的宇琦對話，這支程式只負責流程。
(function () {
  var root = document.querySelector('[data-game]');
  if (!root) return;
  var dataEl = document.getElementById('game-data');
  var data = dataEl ? JSON.parse(dataEl.textContent) : {};
  var game = root.getAttribute('data-game');

  // ---------- 小工具 ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(text, cls, onClick) {
    var b = el('button', 'btn ' + (cls || ''), text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function link(text, href, cls) {
    var a = el('a', 'btn ' + (cls || ''), text);
    a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function clear() { root.innerHTML = ''; }
  // 複製文字並用頁面共用的提示框（site.js 建立的 .toast）告訴讀者結果
  function copy(text, msg) {
    var say = function (m) { var t = document.querySelector('.toast'); if (t) { t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 2600); } };
    var fallback = function () {
      var t = el('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      t.remove();
      say(ok ? msg : 'コピーできませんでした。文字を選択してコピーしてください。');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { say(msg); }, fallback);
    else fallback();
  }
  function focusFirst(n) { var f = n.querySelector('h2, button'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }
  // 不放國旗：Windows 電腦會把國旗顯示成「TW」「JP」字母，按鈕看起來像程式代碼（健檢 C10）
  var NAME = { julian: '陳雙宇（理性）', ginni: '永瀨子琦（感性）' };
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // 一則對話泡泡：子琦在左、雙宇在右（和合照的位置一樣）
  function bubble(turn) {
    var b = el('div', 'turn turn-' + turn.who);
    b.appendChild(el('p', 'turn-who', NAME[turn.who].replace(/\s*[（(].*[）)]/, '') + (turn.action ? '（' + turn.action + '）' : '')));
    turn.lines.forEach(function (l) { b.appendChild(el('p', /^[（(].*[）)]$/.test(l) ? 'turn-act' : '', l)); });
    return b;
  }

  // =========================================================
  // 01 這句話是誰說的？
  // =========================================================
  if (game === 'who-said') {
    var ROUNDS = 5;
    var play = function () {
      var qs = shuffle(data.quotes).slice(0, ROUNDS), i = 0, score = 0;
      var ask = function () {
        clear();
        var q = qs[i];
        var card = el('div', 'game-card');
        card.appendChild(el('p', 'log', '第 ' + (i + 1) + ' / ' + ROUNDS + ' 問'));
        card.appendChild(el('blockquote', 'game-quote', q.text));
        card.appendChild(el('h2', 'game-ask', 'このセリフは誰のもの？'));
        var row = el('div', 'actions');
        var result = el('div', 'game-result');
        result.setAttribute('aria-live', 'polite');
        ['julian', 'ginni'].forEach(function (who) {
          row.appendChild(btn(NAME[who], 'choice', function () {
            row.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
            var ok = who === q.who;
            if (ok) score++;
            result.appendChild(el('p', ok ? 'game-ok' : 'game-miss', (ok ? '正解です。' : '実はもう一人のほうでした。') + 'これは' + NAME[q.who] + 'のセリフです。'));
            result.appendChild(el('p', 'sub', '出典：二人の対話｜座標 ' + q.coord + '「' + q.topic + '」'));
            var nx = el('div', 'actions');
            nx.appendChild(btn(i + 1 < ROUNDS ? '次の問題へ →' : '結果を見る →', 'primary', function () { i++; i < ROUNDS ? ask() : end(); }));
            result.appendChild(nx);
            nx.querySelector('button').focus();
          }));
        });
        card.appendChild(row);
        card.appendChild(result);
        root.appendChild(card);
        focusFirst(card);
      };
      var end = function () {
        clear();
        var card = el('div', 'game-card');
        card.appendChild(el('p', 'log', '結果'));
        card.appendChild(el('h2', 'game-ask', '正解は ' + score + ' / ' + ROUNDS + ' 問'));
        card.appendChild(el('p', 'sub', score >= 4 ? 'この二人のことが、もうよくわかっていますね。' : '雙宇（ジュリアン）がいつも理性的とは限らず、子琦（ジニー）がいつも感性的とも限りません。そこが二人の面白いところです。'));
        var row = el('div', 'actions');
        row.appendChild(btn('もう一度遊ぶ（問題が変わります）', 'primary', play));
        row.appendChild(link('二人の対話を全部読む（中国語）', data.vocus));
        card.appendChild(row);
        root.appendChild(card);
        focusFirst(card);
      };
      ask();
    };
    play();
  }

  // =========================================================
  // 02 如果是你，會怎麼回？（座標 007）
  // =========================================================
  if (game === 'your-reply') {
    var start = function () {
      clear();
      var tally = { julian: 0, ginni: 0 };
      var log = el('div', 'dialogue');
      root.appendChild(log);
      var steps = data.script.slice(), k = 0;
      var next = function () {
        if (k >= steps.length) return end();
        var s = steps[k++];
        if (s.type === 'scene') { log.appendChild(el('p', 'turn-scene', s.text)); return next(); }
        if (s.type === 'turn') { log.appendChild(bubble(s)); return next(); }
        if (s.type === 'reveal') { log.appendChild(el('p', 'log turn-reveal', s.text)); return next(); }
        if (s.type === 'choice') {
          var box = el('div', 'game-card choice-box');
          box.appendChild(el('h2', 'game-ask', s.prompt));
          var row = el('div', 'choice-list');
          s.options.forEach(function (o) {
            row.appendChild(btn(o.text, 'choice', function () {
              tally[o.side]++;
              box.remove();
              var mine = el('div', 'turn turn-you');
              mine.appendChild(el('p', 'turn-who', 'あなたの選択'));
              mine.appendChild(el('p', '', o.text));
              log.appendChild(mine);
              next();
              var last = log.lastElementChild;
              if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest' });
            }));
          });
          box.appendChild(row);
          log.appendChild(box);
          box.querySelector('button').focus({ preventScroll: true });
        }
      };
      var end = function () {
        var card = el('div', 'game-card');
        card.appendChild(el('p', 'log', '（つづく）'));
        var line = 'この二回で、あなたは ' + tally.julian + ' 回は雙宇（ジュリアン）のやり方、' + tally.ginni + ' 回は子琦（ジニー）のやり方を選びました。';
        card.appendChild(el('h2', 'game-ask', line));
        card.appendChild(el('p', 'sub', 'LSA は、どちらがよいかを決めません。自分がいつもどちら側に立つのかを、見えるようにするだけです。'));
        var row = el('div', 'actions');
        row.appendChild(btn('最初からやり直す', 'primary', start));
        row.appendChild(link('このおまけに対応する文章 LSA_012 を読む（中国語）', '../../lsa-012/index.html'));
        card.appendChild(row);
        log.appendChild(card);
        focusFirst(card);   // 最後一個選項按下後就消失了，焦點移到結果卡，鍵盤使用者不用從頁首重來（健檢 C4）
      };
      next();
    };
    start();
  }

  // =========================================================
  // 03 傳訊碎片：收集狀態只存在讀者自己的瀏覽器
  // =========================================================
  if (game === 'fragments') {
    var KEY = 'lsa-fragments';
    var got = function () { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
    var render = function () {
      clear();
      var have = got();
      var n = data.fragments.filter(function (f) { return have.indexOf(f.id) >= 0; }).length;
      var head = el('div', 'game-card');
      head.appendChild(el('p', 'log', '受信済み ' + n + ' / ' + data.fragments.length + ' 個のかけら'));
      head.appendChild(el('h2', 'game-ask', n === data.fragments.length ? '対話の全文が解放されました：' + data.title : '収集中：' + data.title));
      head.appendChild(el('p', 'sub', '3篇の文章の署名の近くに、🥚 がひとつずつ隠れています。押すと、通信のかけらが届きます。'));
      root.appendChild(head);
      var log = el('div', 'dialogue');
      if (data.scene) log.appendChild(el('p', 'turn-scene', n ? data.scene : '（場面はまだロックされています）'));
      data.fragments.forEach(function (f, idx) {
        var slot = el('section', 'fragment');
        slot.appendChild(el('p', 'log', '通信のかけら ' + (idx + 1)));
        if (have.indexOf(f.id) >= 0) {
          f.turns.forEach(function (t) { slot.appendChild(bubble(t)); });
        } else {
          slot.classList.add('locked');
          slot.appendChild(el('p', 'fragment-lock', '▒▒▒▒▒▒ 未受信'));
          var a = el('a', '', 'ヒント：「' + f.hint + '」という文章の中に（中国語） →');
          a.href = f.href;
          var p = el('p'); p.appendChild(a);
          slot.appendChild(p);
        }
        log.appendChild(slot);
      });
      if (n === data.fragments.length) log.appendChild(el('p', 'log', '（つづく）'));
      root.appendChild(log);
      if (n === data.fragments.length) {                      // 三段都收到：行李箱會多一張貼紙，告訴讀者去哪裡看（2026-12-26）
        var got3 = el('p', 'actions'), box = el('a', 'btn', 'スーツケースにステッカーが増えました →');
        box.href = '../../suitcase/ja.html'; got3.appendChild(box); root.appendChild(got3);
      }
      if (n) {
        var row = el('div', 'actions');
        var wipe = btn('収集の記録を消して最初から', '', function () {
          LSA_ASK(wipe, { say: '本当に全部返してしまいますか？文章の中からひとつずつ拾ってきたものです。消すと、また探し直しになりますよ。', what: '消えるもの：' + n + ' 個の通信のかけら。元には戻せません。', yes: '消して最初から' }, function () {
            try { localStorage.removeItem(KEY); } catch (e) {}
            render();
          });
        });
        row.appendChild(wipe);
        root.appendChild(row);
      }
    };
    render();
  }

  // =========================================================
  // 04 五層除錯練習：寫的內容只在這個分頁裡，不送出、不儲存
  // =========================================================
  if (game === 'five-layers') {
    var layers = data.layers;
    var answers = [];
    var step = function (i) {
      clear();
      var L = layers[i];
      var card = el('div', 'game-card');
      card.appendChild(el('p', 'log', L.id + ' · ' + (i + 1) + ' / ' + layers.length + ' · ' + (L.view === 'julian' ? '雙宇（ジュリアン）の理性の視点' : '子琦（ジニー）の感性の視点')));
      card.appendChild(el('h2', 'game-ask', L.name));
      var label = el('label', 'game-prompt', L.prompt);
      label.setAttribute('for', 'ans');
      card.appendChild(label);
      var ta = el('textarea', 'game-text');
      ta.id = 'ans'; ta.rows = 4; ta.value = answers[i] || '';
      ta.placeholder = L.example;
      card.appendChild(ta);
      var row = el('div', 'actions');
      if (i > 0) row.appendChild(btn('← 前の層', '', function () { answers[i] = ta.value; step(i - 1); }));
      row.appendChild(btn(i + 1 < layers.length ? '次の層へ →' : '完了、五層ノートを見る', 'primary', function () { answers[i] = ta.value; i + 1 < layers.length ? step(i + 1) : end(); }));
      card.appendChild(row);
      root.appendChild(card);
      ta.focus({ preventScroll: true });
    };
    var end = function () {
      clear();
      var card = el('div', 'game-card');
      card.appendChild(el('p', 'log', '私の五層ノート'));
      card.appendChild(el('h2', 'game-ask', '今日、あなたが分解したもの'));
      var dl = el('dl', 'notes');
      var text = '私の五層ノート（LSA 人生システムアーキテクチャ）\n';
      layers.forEach(function (L, i) {
        var a = (answers[i] || '').trim() || '（スキップ）';
        dl.appendChild(el('dt', '', L.id + ' ' + L.name));
        dl.appendChild(el('dd', '', a));
        text += '\n' + L.id + ' ' + L.name + '\n' + a + '\n';
      });
      card.appendChild(dl);
      card.appendChild(el('p', 'sub', 'このタブを閉じると内容は消えます。残したいときは、先にコピーしてください。'));
      var row = el('div', 'actions');
      row.appendChild(btn('五層ノートをコピー', '', function () { copy(text, '五層ノートをコピーしました'); }));
      row.appendChild(btn('最初からやり直す', '', function () { answers = []; step(0); }));
      card.appendChild(row);

      // 自己寫完五層之後，常常會卡在「然後呢？」：把提示詞＋筆記一起帶給 AI，讓它一次問一個問題陪你往下整理
      if (data.prompt) {
        var ai = el('div', 'game-card handoff');
        ai.appendChild(el('h2', 'game-ask', 'もう少し深く考えたいときは、AIに続きを聞いてもらう'));
        ai.appendChild(el('p', 'sub', 'ボタンを押すと、「五層の問いのプロンプト＋いま書いたノート」をまとめてコピーします。普段使っている AI（ChatGPT、Gemini、Claude など）に貼り付けると、ノートの続きから、ひとつずつ質問してくれます。プロンプトは中国語ですが、あなたの言葉で答えるよう AI に指示してあります。'));
        ai.appendChild(el('p', 'sub', 'ご注意：AIサービスは会話の内容を保存することがあります。ノートに誰かの本名を書く必要はありません。'));
        var row2 = el('div', 'actions');
        var handoff = data.prompt + '\n\n---\n\n以下は、私が先に自分で書いた五層ノートです。まず読んでから、「開場」（はじめに）から始めて、一度にひとつの質問で、日本語で整理を手伝ってください：\n\n' + text;
        row2.appendChild(btn('📋 プロンプト＋ノートをコピー', 'primary', function () { copy(handoff, 'コピーしました！いつもの AI に貼り付ければ始められます'); }));
        row2.appendChild(link('このプロンプトは何ですか？', '../../toolkit/ja.html'));
        ai.appendChild(row2);
        root.appendChild(card);
        root.appendChild(ai);
      } else {
        root.appendChild(card);
      }
      focusFirst(card);
    };
    step(0);
  }
})();
