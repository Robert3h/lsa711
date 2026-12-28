// 讀者的紀錄檔（2026-12-26 Robert：「紀錄可以下載的，應該也都會有上傳」「知道的人都可以自己修改，跟金手指一樣」）。
// 下載是一個看得懂的 JSON 檔，上傳是在讀者自己的裝置上讀進來，兩邊都不經過任何伺服器。
// 上傳是「併進來」，只會變多、不會變少（2026-12-27 墨羽審查：舊備份或壞掉的檔案會讓星星變少）。
// 檔案和畫面都不提示可以改（同一天 Robert：「不就等於暗示大家可以修改，就少了蒐集的樂趣」）；懂的人自己會發現。
// 改過數字的檔案照樣收；但只認下面列出來的紀錄、格式也要對，壞掉的欄位跳過，不會把網站弄壞。
(function () {
  var _ = window.LSA_SAY || function (s) { return s; };                // 外語頁的字；軌道計時器是獨立的一頁，沒有 site.js，就原樣顯示
  var DAY = /^\d{4}-\d\d-\d\d$/, SLUG = /^[\w-]{1,80}$/;
  function day(v) { return typeof v === 'string' && DAY.test(v) ? v : null; }
  function text(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function num(v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, 1e15) : null; }
  function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function one(v) { return v ? 1 : null; }
  function known(s) { var L = window.LSA_LOG; return SLUG.test(s) && (L ? L.a.concat(L.b, L.eggs).indexOf(s) >= 0 : s !== '__proto__'); }   // 網站上真的有這一篇
  function slugs(v) { return Array.isArray(v) ? v.filter(function (s) { return typeof s === 'string' && SLUG.test(s); }).slice(0, 500) : null; }
  function rows(v, f, n) { return Array.isArray(v) ? v.map(function (x) { return obj(x) ? f(x) : null; }).filter(Boolean).slice(0, n) : null; }
  var KEYS = {
    'lsa-read': function (v) { if (!obj(v)) return null; var o = {}, ks = Object.keys(v); ks.slice(0, 1000).forEach(function (s) { if (known(s) && day(v[s])) o[s] = v[s]; }); return ks.length && !Object.keys(o).length ? null : o; },
    'lsa-last': function (v) { if (!obj(v) || !SLUG.test(v.s)) return null; var o = { s: v.s, t: text(v.t, 200) }; if (v.done) o.done = 1; else o.p = Math.min(1, num(v.p) || 0); return o; },
    'lsa-done': function (v) { if (!obj(v) || !day(v.d)) return null; var o = { d: v.d }; if (v.seen) o.seen = 1; return o; },
    'lsa-stamped': slugs, 'lsa-entry': day, 'lsa-fragments': slugs,
    'lsa-ticket': function (v) { return obj(v) && day(v.date) && text(v.zh, 20) ? { t: text(v.t, 4), zh: text(v.zh, 20), n: num(v.n) || 0, seat: text(v.seat, 20), date: v.date, first: day(v.first) || v.date } : null; },
    'lsa-focus': one, 'lsa-manual': one, 'lsa-ship': one, 'lsa-colors': one, 'voy-battle': one,
    'lsa-case': function (v) { return /^(silver|graphite|orange|snow|gold|blue|jade)$/.test(v) ? v : null; },
    'voy-name': function (v) { return text(v, 20) || null; },
    'voy-photo': function (v) { return obj(v) && /^data:image\/(jpeg|png|webp);base64,[\w+\/=]+$/.test(v.src) ? { src: v.src, cx: Math.min(1, num(v.cx) || 0), cy: Math.min(1, num(v.cy) || 0), z: Math.max(1, Math.min(4, num(v.z) || 1)) } : null; },
    'lsa711-orbit-log': function (v) { return rows(v, function (x) { if (isNaN(new Date(x.at).getTime()) || num(x.ms) === null) return null; var o = { at: x.at, kind: x.kind === 'sw' ? 'sw' : 'cd', mode: x.mode === 'defense' ? 'defense' : 'liner', world: x.world === 'lsa' ? 'lsa' : 'earth', ms: num(x.ms), name: text(x.name, 200) }; if (x.pomo) o.pomo = true; return o; }, 60); },
    'lsa711-orbit-week': function (v) { return rows(v, function (x) { return num(x.at) === null || num(x.ms) === null ? null : { at: x.at, ms: x.ms }; }, 2000); },
    'lsa711-orbit-stats': function (v) { return obj(v) ? { toLsa: num(v.toLsa) || 0, toEarth: num(v.toEarth) || 0, linerMs: num(v.linerMs) || 0, defMs: num(v.defMs) || 0 } : null; }
  };
  // 併進來的規則：a 是這台裝置上的，b 是檔案裡的。清單取聯集，日期留比較早的那天；沒列在這裡的（名字、照片、箱子顏色、停在哪一篇），這台已經有就不動
  function list(v) { return Array.isArray(v) ? v : []; }
  function early(a, b) { return !day(a) ? b : !day(b) ? a : a < b ? a : b; }
  function union(a, b) { a = list(a); return a.concat(b.filter(function (x) { return a.indexOf(x) < 0; })); }
  function byAt(n) {
    return function (a, b) {
      var seen = {};
      return list(a).filter(obj).concat(b).filter(function (x) {
        var k = new Date(x.at).getTime() + '_' + x.ms, was = seen[k];
        if (was) { if (!was.name && x.name) was.name = x.name; return false; }          // 同一筆：不重複算，只補上缺的任務名稱
        seen[k] = x; return true;
      }).sort(function (x, y) { return new Date(y.at) - new Date(x.at); }).slice(0, n);
    };
  }
  var MERGE = {
    'lsa-read': function (a, b) { var o = {}; if (Array.isArray(a)) a.forEach(function (s) { o[s] = today(); }); else if (obj(a)) Object.keys(a).forEach(function (s) { o[s] = a[s]; }); Object.keys(b).forEach(function (s) { o[s] = early(o[s], b[s]); }); return o; },
    'lsa-done': function (a, b) { if (!obj(a)) return b; var o = { d: early(a.d, b.d) }; if (a.seen || b.seen) o.seen = 1; return o; },
    'lsa-stamped': union, 'lsa-fragments': union, 'lsa-entry': early,
    'lsa-ticket': function (a, b) { if (!obj(a) || !a.date) return b; a.first = early(a.first || a.date, b.first); return a; },
    'lsa711-orbit-log': byAt(60), 'lsa711-orbit-week': byAt(2000),
    'lsa711-orbit-stats': function (a, b) { if (!obj(a)) return b; var o = {}; Object.keys(b).forEach(function (k) { o[k] = Math.max(num(a[k]) || 0, b[k]); }); return o; }   // 累積時間取比較大的：同一段時間可能兩邊都有，相加會重複算
  };
  var RAW = { 'voy-name': 1, 'lsa-case': 1 };                          // 這兩個直接存文字，其他存 JSON
  function get(k) { try { var v = localStorage.getItem(k); return v === null ? null : RAW[k] ? v : JSON.parse(v); } catch (e) { return null; } }
  function put(k, v) { localStorage.setItem(k, RAW[k] ? v : JSON.stringify(v)); }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  window.LSA_BACKUP = {
    keys: Object.keys(KEYS),
    // 這份紀錄裡有哪些私人的東西：下載之前先問要不要一起放進去
    own: function (keys) {
      var has = function (k) { return keys.indexOf(k) >= 0 && get(k); }, o = [];
      if (has('voy-name')) o.push(_('名字')); if (has('voy-photo')) o.push(_('照片'));
      if (list(has('lsa711-orbit-log')).some(function (x) { return x && x.name; })) o.push(_('計時器的任務名稱'));
      return o;
    },
    // 下載：回傳裡面有幾種紀錄，0 就是還沒有東西可以存。bare：不放名字、照片和任務名稱
    save: function (keys, name, bare) {
      var data = {}, n = 0;
      keys.forEach(function (k) {
        var v = get(k); if (v === null || !KEYS[k] || bare && (k === 'voy-name' || k === 'voy-photo')) return;
        if (bare && k === 'lsa711-orbit-log') list(v).forEach(function (x) { if (x) x.name = ''; });
        data[k] = v; n++;
      });
      if (!n) return 0;
      var u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'LSA-711', version: 1, saved: today(), data: data }, null, 2)], { type: 'application/json' })), a = document.createElement('a');
      a.href = u; a.download = name + '_' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      return n;
    },
    // 讀檔：then(錯誤代號或 null, { data, saved, bad, put })。真的寫進去要呼叫 put()：回傳有幾種紀錄變多了；中途存不下就全部退回原樣，回傳 null
    read: function (file, keys, then) {
      if (file.size > 12e6) return then('big');
      var r = new FileReader();
      r.onerror = function () { then('json'); };
      r.onload = function () {
        var j, data = {}, bad = 0;
        try { j = JSON.parse(String(r.result).replace(/^\uFEFF/, '')); } catch (e) { return then('json'); }   // 用記事本改過的檔案，開頭可能多一個看不見的字元
        if (!obj(j) || j.app !== 'LSA-711' || !obj(j.data)) return then('other');
        keys.forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(j.data, k)) return; var v = KEYS[k](j.data[k]); if (v === null) bad++; else { data[k] = v; if (k === 'lsa-read' && Object.keys(v).length < Object.keys(j.data[k]).length) bad++; } });
        if (!Object.keys(data).length) return then('empty');
        then(null, { data: data, saved: day(j.saved), bad: bad, put: function () {
          var old = {}, ks = Object.keys(data), n = 0;
          try {
            ks.forEach(function (k) { old[k] = localStorage.getItem(k); });
            ks.forEach(function (k) { var a = get(k), was = JSON.stringify(a), b = a === null ? data[k] : MERGE[k] ? MERGE[k](a, data[k]) : a; if (JSON.stringify(b) !== was) { put(k, b); n++; } });
            return n;
          }
          catch (e) { ks.forEach(function (k) { try { if (old[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, old[k]); } catch (x) {} }); return null; }
        } });
      };
      r.readAsText(file);
    }
  };
})();
