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
      say(ok ? msg : '복사하지 못했어요. 글자를 직접 선택해 복사해 주세요.');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { say(msg); }, fallback);
    else fallback();
  }
  function focusFirst(n) { var f = n.querySelector('h2, button'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }
  // 不放國旗：Windows 電腦會把國旗顯示成「TW」「JP」字母，按鈕看起來像程式代碼（健檢 C10）
  var NAME = { julian: '솽위(이성)', ginni: '지니(감성)' };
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
        card.appendChild(el('p', 'log', '문제 ' + (i + 1) + ' / ' + ROUNDS + ''));
        card.appendChild(el('blockquote', 'game-quote', q.text));
        card.appendChild(el('h2', 'game-ask', '이 말은 누가 했을까요?'));
        var row = el('div', 'actions');
        var result = el('div', 'game-result');
        result.setAttribute('aria-live', 'polite');
        ['julian', 'ginni'].forEach(function (who) {
          row.appendChild(btn(NAME[who], 'choice', function () {
            row.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
            var ok = who === q.who;
            if (ok) score++;
            result.appendChild(el('p', ok ? 'game-ok' : 'game-miss', (ok ? '맞았어요. ' : '사실은 다른 한 사람이에요. ') + '이 말은 ' + NAME[q.who] + '의 말이에요.'));
            result.appendChild(el('p', 'sub', '출처: 지니와 솽위 | 좌표 ' + q.coord + ' ‘' + q.topic + '’'));
            var nx = el('div', 'actions');
            nx.appendChild(btn(i + 1 < ROUNDS ? '다음 문제 →' : '결과 보기 →', 'primary', function () { i++; i < ROUNDS ? ask() : end(); }));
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
        card.appendChild(el('p', 'log', '결과'));
        card.appendChild(el('h2', 'game-ask', '맞힌 문제 ' + score + ' / ' + ROUNDS + ''));
        card.appendChild(el('p', 'sub', score >= 4 ? '이 두 사람을 이미 잘 아시네요.' : '솽위가 늘 이성적인 것도, 지니가 늘 감성적인 것도 아니에요. 그게 두 사람의 재미있는 점이죠.'));
        var row = el('div', 'actions');
        row.appendChild(btn('다시 하기(문제가 바뀌어요)', 'primary', play));
        row.appendChild(link('두 사람의 대화 전체 보기(중국어)', data.vocus));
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
              mine.appendChild(el('p', 'turn-who', '당신의 선택'));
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
        card.appendChild(el('p', 'log', '(계속)'));
        var line = '이 두 번의 선택에서 당신은 ' + tally.julian + ' 번은 솽위의 방식,' + tally.ginni + ' 번은 지니의 방식을 골랐어요.';
        card.appendChild(el('h2', 'game-ask', line));
        card.appendChild(el('p', 'sub', 'LSA는 어느 쪽이 더 낫다고 평가하지 않아요. 내가 평소 어느 쪽에 서는지 보여 줄 뿐이에요.'));
        var row = el('div', 'actions');
        row.appendChild(btn('처음부터 다시', 'primary', start));
        row.appendChild(link('이 이스터 에그의 글 LSA_012 읽기(중국어)', '../../lsa-012/index.html'));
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
      head.appendChild(el('p', 'log', '받은 조각 ' + n + ' / ' + data.fragments.length + ' 개'));
      head.appendChild(el('h2', 'game-ask', n === data.fragments.length ? '전체 대화가 열렸어요: ' + data.title : '모으는 중: ' + data.title));
      head.appendChild(el('p', 'sub', '글 세 편의 서명 근처에 🥚가 하나씩 숨어 있어요. 누르면 신호 조각을 받아요.'));
      root.appendChild(head);
      var log = el('div', 'dialogue');
      if (data.scene) log.appendChild(el('p', 'turn-scene', n ? data.scene : '(장면은 아직 잠겨 있어요)'));
      data.fragments.forEach(function (f, idx) {
        var slot = el('section', 'fragment');
        slot.appendChild(el('p', 'log', '신호 조각 ' + (idx + 1)));
        if (have.indexOf(f.id) >= 0) {
          f.turns.forEach(function (t) { slot.appendChild(bubble(t)); });
        } else {
          slot.classList.add('locked');
          slot.appendChild(el('p', 'fragment-lock', '▒▒▒▒▒▒ 아직 받지 못함'));
          var a = el('a', '', '힌트: ‘' + f.hint + '’ 글 속에 있어요(중국어) →');
          a.href = f.href;
          var p = el('p'); p.appendChild(a);
          slot.appendChild(p);
        }
        log.appendChild(slot);
      });
      if (n === data.fragments.length) log.appendChild(el('p', 'log', '(계속)'));
      root.appendChild(log);
      if (n === data.fragments.length) {                      // 三段都收到：行李箱會多一張貼紙，告訴讀者去哪裡看（2026-12-26）
        var got3 = el('p', 'actions'), box = el('a', 'btn', '여행 가방에 스티커가 늘었어요 →');
        box.href = '../../suitcase/ko.html'; got3.appendChild(box); root.appendChild(got3);
      }
      if (n) {
        var row = el('div', 'actions');
        var wipe = btn('수집 기록을 지우고 다시 시작', '', function () {
          LSA_ASK(wipe, { say: '정말 모두 돌려줄 거예요? 글 속에서 하나하나 주워 온 조각들이에요. 지우면 다시 찾아야 해요.', what: '지워지는 것: ' + n + ' 개의 신호 조각. 되돌릴 수 없어요.', yes: '지우고 다시 시작' }, function () {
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
      card.appendChild(el('p', 'log', L.id + ' · ' + (i + 1) + ' / ' + layers.length + ' · ' + (L.view === 'julian' ? '솽위의 이성적 시선' : '지니의 감성적 시선')));
      card.appendChild(el('h2', 'game-ask', L.name));
      var label = el('label', 'game-prompt', L.prompt);
      label.setAttribute('for', 'ans');
      card.appendChild(label);
      var ta = el('textarea', 'game-text');
      ta.id = 'ans'; ta.rows = 4; ta.value = answers[i] || '';
      ta.placeholder = L.example;
      card.appendChild(ta);
      var row = el('div', 'actions');
      if (i > 0) row.appendChild(btn('← 이전 단계', '', function () { answers[i] = ta.value; step(i - 1); }));
      row.appendChild(btn(i + 1 < layers.length ? '다음 단계 →' : '완료, 다섯 단계 노트 보기', 'primary', function () { answers[i] = ta.value; i + 1 < layers.length ? step(i + 1) : end(); }));
      card.appendChild(row);
      root.appendChild(card);
      ta.focus({ preventScroll: true });
    };
    var end = function () {
      clear();
      var card = el('div', 'game-card');
      card.appendChild(el('p', 'log', '나의 다섯 단계 노트'));
      card.appendChild(el('h2', 'game-ask', '오늘 당신이 풀어낸 것'));
      var dl = el('dl', 'notes');
      var text = '나의 다섯 단계 노트(LSA 인생 시스템 구조)\n';
      layers.forEach(function (L, i) {
        var a = (answers[i] || '').trim() || '(건너뜀)';
        dl.appendChild(el('dt', '', L.id + ' ' + L.name));
        dl.appendChild(el('dd', '', a));
        text += '\n' + L.id + ' ' + L.name + '\n' + a + '\n';
      });
      card.appendChild(dl);
      card.appendChild(el('p', 'sub', '이 탭을 닫으면 내용이 사라져요. 남기고 싶다면 먼저 복사하세요.'));
      var row = el('div', 'actions');
      row.appendChild(btn('다섯 단계 노트 복사', '', function () { copy(text, '다섯 단계 노트를 복사했어요'); }));
      row.appendChild(btn('처음부터 다시', '', function () { answers = []; step(0); }));
      card.appendChild(row);

      // 自己寫完五層之後，常常會卡在「然後呢？」：把提示詞＋筆記一起帶給 AI，讓它一次問一個問題陪你往下整理
      if (data.prompt) {
        var ai = el('div', 'game-card handoff');
        ai.appendChild(el('h2', 'game-ask', '더 깊이 들어가고 싶다면? AI에게 가져가 이어서 물어보세요'));
        ai.appendChild(el('p', 'sub', '버튼을 누르면 ‘다섯 단계 질문 프롬프트 + 방금 쓴 노트’를 한 번에 복사해요. 자주 쓰는 AI(ChatGPT, Gemini, Claude 등)에 붙여 넣으면, 노트에 이어서 한 번에 하나씩 질문해 줘요. 프롬프트는 중국어지만, 당신의 언어로 답하라고 적혀 있어요.'));
        ai.appendChild(el('p', 'sub', '알림: AI 서비스는 대화 내용을 저장할 수 있어요. 노트에 누군가의 실명을 쓸 필요는 없어요.'));
        var row2 = el('div', 'actions');
        var handoff = data.prompt + '\n\n---\n\n아래는 제가 먼저 직접 쓴 다섯 단계 노트예요. 먼저 읽은 다음 시작 부분(開場)부터, 한 번에 하나씩 질문하면서 한국어로 정리를 도와주세요:\n\n' + text;
        row2.appendChild(btn('📋 프롬프트 + 내 노트 복사', 'primary', function () { copy(handoff, '복사했어요! 자주 쓰는 AI에 붙여 넣으면 시작돼요'); }));
        row2.appendChild(link('이 프롬프트는 뭔가요?', '../../toolkit/ko.html'));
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
