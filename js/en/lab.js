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
      say(ok ? msg : 'Copying didn’t work. Please select the text and copy it yourself.');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { say(msg); }, fallback);
    else fallback();
  }
  function focusFirst(n) { var f = n.querySelector('h2, button'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }
  // 不放國旗：Windows 電腦會把國旗顯示成「TW」「JP」字母，按鈕看起來像程式代碼（健檢 C10）
  var NAME = { julian: 'Julian (reason)', ginni: 'Ginni (emotion)' };
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // 一則對話泡泡：子琦在左、雙宇在右（和合照的位置一樣）
  function bubble(turn) {
    var b = el('div', 'turn turn-' + turn.who);
    b.appendChild(el('p', 'turn-who', NAME[turn.who].replace(/\s*[（(].*[）)]/, '') + (turn.action ? ' (' + turn.action + ')' : '')));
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
        card.appendChild(el('p', 'log', 'Question ' + (i + 1) + ' / ' + ROUNDS + ''));
        card.appendChild(el('blockquote', 'game-quote', q.text));
        card.appendChild(el('h2', 'game-ask', 'Who said this line?'));
        var row = el('div', 'actions');
        var result = el('div', 'game-result');
        result.setAttribute('aria-live', 'polite');
        ['julian', 'ginni'].forEach(function (who) {
          row.appendChild(btn(NAME[who], 'choice', function () {
            row.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
            var ok = who === q.who;
            if (ok) score++;
            result.appendChild(el('p', ok ? 'game-ok' : 'game-miss', (ok ? 'Correct. ' : 'It was the other one. ') + 'This line belongs to ' + NAME[q.who] + '.'));
            result.appendChild(el('p', 'sub', 'Source: Ginni x Julian | Coordinate ' + q.coord + ' “' + q.topic + '”'));
            var nx = el('div', 'actions');
            nx.appendChild(btn(i + 1 < ROUNDS ? 'Next question →' : 'See the result →', 'primary', function () { i++; i < ROUNDS ? ask() : end(); }));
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
        card.appendChild(el('p', 'log', 'Result'));
        card.appendChild(el('h2', 'game-ask', 'You got ' + score + ' / ' + ROUNDS + ''));
        card.appendChild(el('p', 'sub', score >= 4 ? 'You know these two very well.' : 'Julian isn’t always rational, and Ginni isn’t always emotional. That is what makes them interesting.'));
        var row = el('div', 'actions');
        row.appendChild(btn('Play again (new questions)', 'primary', play));
        row.appendChild(link('Read the full conversations (Chinese)', data.vocus));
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
              mine.appendChild(el('p', 'turn-who', 'You chose'));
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
        card.appendChild(el('p', 'log', '(つづく) To be continued'));
        var line = 'In these two choices, you answered ' + tally.julian + ' time(s) in Julian’s way and' + tally.ginni + ' time(s) in Ginni’s way.';
        card.appendChild(el('h2', 'game-ask', line));
        card.appendChild(el('p', 'sub', 'LSA doesn’t judge which side is better. It only lets you see where you tend to stand.'));
        var row = el('div', 'actions');
        row.appendChild(btn('Start over', 'primary', start));
        row.appendChild(link('Read LSA_012, the article behind this easter egg (Chinese)', '../../lsa-012/index.html'));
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
      head.appendChild(el('p', 'log', 'Received ' + n + ' / ' + data.fragments.length + ' fragments'));
      head.appendChild(el('h2', 'game-ask', n === data.fragments.length ? 'Full conversation unlocked: ' + data.title : 'Collecting: ' + data.title));
      head.appendChild(el('p', 'sub', 'Near the signature of three articles, a 🥚 is hidden. Click it to receive a piece of the transmission.'));
      root.appendChild(head);
      var log = el('div', 'dialogue');
      if (data.scene) log.appendChild(el('p', 'turn-scene', n ? data.scene : '(Scene still locked)'));
      data.fragments.forEach(function (f, idx) {
        var slot = el('section', 'fragment');
        slot.appendChild(el('p', 'log', 'Signal fragment ' + (idx + 1)));
        if (have.indexOf(f.id) >= 0) {
          f.turns.forEach(function (t) { slot.appendChild(bubble(t)); });
        } else {
          slot.classList.add('locked');
          slot.appendChild(el('p', 'fragment-lock', '▒▒▒▒▒▒ Not received yet'));
          var a = el('a', '', 'Clue: it’s hidden in “' + f.hint + '” (Chinese) →');
          a.href = f.href;
          var p = el('p'); p.appendChild(a);
          slot.appendChild(p);
        }
        log.appendChild(slot);
      });
      if (n === data.fragments.length) log.appendChild(el('p', 'log', '(つづく) To be continued'));
      root.appendChild(log);
      if (n === data.fragments.length) {                      // 三段都收到：行李箱會多一張貼紙，告訴讀者去哪裡看（2026-12-26）
        var got3 = el('p', 'actions'), box = el('a', 'btn', 'A new sticker is on your suitcase →');
        box.href = '../../suitcase/en.html'; got3.appendChild(box); root.appendChild(got3);
      }
      if (n) {
        var row = el('div', 'actions');
        var wipe = btn('Clear my collection and start over', '', function () {
          LSA_ASK(wipe, { say: 'Are you sure you want to give them all back? You picked these up from the articles one by one. If you clear them, you’ll have to find them again.', what: 'This clears ' + n + ' signal fragments. It can’t be undone.', yes: 'Clear and start over' }, function () {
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
      card.appendChild(el('p', 'log', L.id + ' · ' + (i + 1) + ' / ' + layers.length + ' · ' + (L.view === 'julian' ? 'Julian’s rational view' : 'Ginni’s emotional view')));
      card.appendChild(el('h2', 'game-ask', L.name));
      var label = el('label', 'game-prompt', L.prompt);
      label.setAttribute('for', 'ans');
      card.appendChild(label);
      var ta = el('textarea', 'game-text');
      ta.id = 'ans'; ta.rows = 4; ta.value = answers[i] || '';
      ta.placeholder = L.example;
      card.appendChild(ta);
      var row = el('div', 'actions');
      if (i > 0) row.appendChild(btn('← Previous layer', '', function () { answers[i] = ta.value; step(i - 1); }));
      row.appendChild(btn(i + 1 < layers.length ? 'Next layer →' : 'Done, show my five-layer notes', 'primary', function () { answers[i] = ta.value; i + 1 < layers.length ? step(i + 1) : end(); }));
      card.appendChild(row);
      root.appendChild(card);
      ta.focus({ preventScroll: true });
    };
    var end = function () {
      clear();
      var card = el('div', 'game-card');
      card.appendChild(el('p', 'log', 'My five-layer notes'));
      card.appendChild(el('h2', 'game-ask', 'This is what you took apart today'));
      var dl = el('dl', 'notes');
      var text = 'My five-layer notes (LSA)\n';
      layers.forEach(function (L, i) {
        var a = (answers[i] || '').trim() || '(skipped)';
        dl.appendChild(el('dt', '', L.id + ' ' + L.name));
        dl.appendChild(el('dd', '', a));
        text += '\n' + L.id + ' ' + L.name + '\n' + a + '\n';
      });
      card.appendChild(dl);
      card.appendChild(el('p', 'sub', 'Close this tab and the text is gone. If you’d like to keep it, copy it first.'));
      var row = el('div', 'actions');
      row.appendChild(btn('Copy my five-layer notes', '', function () { copy(text, 'Five-layer notes copied'); }));
      row.appendChild(btn('Start over', '', function () { answers = []; step(0); }));
      card.appendChild(row);

      // 自己寫完五層之後，常常會卡在「然後呢？」：把提示詞＋筆記一起帶給 AI，讓它一次問一個問題陪你往下整理
      if (data.prompt) {
        var ai = el('div', 'game-card handoff');
        ai.appendChild(el('h2', 'game-ask', 'Want to go deeper? Take it to an AI and keep asking'));
        ai.appendChild(el('p', 'sub', 'This copies the five-layer prompt together with the notes you just wrote. Paste it into any AI you use (ChatGPT, Gemini, Claude…). It picks up from your notes and asks one question at a time. The prompt is in Chinese, but it tells the AI to answer in your language.'));
        ai.appendChild(el('p', 'sub', 'Note: AI services may keep your conversations. There is no need to write anyone’s real name in your notes.'));
        var row2 = el('div', 'actions');
        var handoff = data.prompt + '\n\n---\n\nBelow are the five-layer notes I wrote on my own. Please read them first, then begin from the opening (「開場」) and help me go further, one question at a time, in English:\n\n' + text;
        row2.appendChild(btn('📋 Copy the prompt + my notes', 'primary', function () { copy(handoff, 'Copied! Paste it into your usual AI to begin'); }));
        row2.appendChild(link('What is this prompt?', '../../../en/lsa/toolkit/index.html'));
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
