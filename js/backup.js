// 讀者的紀錄檔（2026-12-26 Robert：「紀錄可以下載的，應該也都會有上傳」「知道的人都可以自己修改，跟金手指一樣」）。
// 下載是一個看得懂的 JSON 檔，上傳是在讀者自己的裝置上讀進來，兩邊都不經過任何伺服器。
// 檔案和畫面都不提示可以改（同一天 Robert：「不就等於暗示大家可以修改，就少了蒐集的樂趣」）；懂的人自己會發現。
// 改過數字的檔案照樣收；但只認下面列出來的紀錄、格式也要對，壞掉的欄位跳過，不會把網站弄壞。
(function () {
  var DAY = /^\d{4}-\d\d-\d\d$/, SLUG = /^[\w-]{1,80}$/;
  function day(v) { return typeof v === 'string' && DAY.test(v) ? v : null; }
  function text(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function num(v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, 1e15) : null; }
  function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function one(v) { return v ? 1 : null; }
  function slugs(v) { return Array.isArray(v) ? v.filter(function (s) { return typeof s === 'string' && SLUG.test(s); }).slice(0, 500) : null; }
  function rows(v, f, n) { return Array.isArray(v) ? v.map(function (x) { return obj(x) ? f(x) : null; }).filter(Boolean).slice(0, n) : null; }
  var KEYS = {
    'lsa-read': function (v) { if (!obj(v)) return null; var o = {}; Object.keys(v).slice(0, 1000).forEach(function (s) { if (SLUG.test(s) && s !== '__proto__' && day(v[s])) o[s] = v[s]; }); return o; },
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
  var RAW = { 'voy-name': 1, 'lsa-case': 1 };                          // 這兩個直接存文字，其他存 JSON
  function get(k) { try { var v = localStorage.getItem(k); return v === null ? null : RAW[k] ? v : JSON.parse(v); } catch (e) { return null; } }
  function put(k, v) { localStorage.setItem(k, RAW[k] ? v : JSON.stringify(v)); }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  window.LSA_BACKUP = {
    keys: Object.keys(KEYS),
    // 下載：回傳裡面有幾種紀錄，0 就是還沒有東西可以存
    save: function (keys, name) {
      var data = {}, n = 0;
      keys.forEach(function (k) { var v = get(k); if (v !== null && KEYS[k]) { data[k] = v; n++; } });
      if (!n) return 0;
      var u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'LSA-711', version: 1, saved: today(), data: data }, null, 2)], { type: 'application/json' })), a = document.createElement('a');
      a.href = u; a.download = name + '_' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      return n;
    },
    // 讀檔：then(錯誤代號或 null, { data, saved, bad, put })。真的寫進去要呼叫 put()，中途存不下就全部退回原樣
    read: function (file, keys, then) {
      if (file.size > 12e6) return then('big');
      var r = new FileReader();
      r.onerror = function () { then('json'); };
      r.onload = function () {
        var j, data = {}, bad = 0;
        try { j = JSON.parse(String(r.result).replace(/^\uFEFF/, '')); } catch (e) { return then('json'); }   // 用記事本改過的檔案，開頭可能多一個看不見的字元
        if (!obj(j) || j.app !== 'LSA-711' || !obj(j.data)) return then('other');
        keys.forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(j.data, k)) return; var v = KEYS[k](j.data[k]); if (v === null) bad++; else data[k] = v; });
        if (!Object.keys(data).length) return then('empty');
        then(null, { data: data, saved: day(j.saved), bad: bad, put: function () {
          var old = {}, ks = Object.keys(data);
          try { ks.forEach(function (k) { old[k] = localStorage.getItem(k); }); ks.forEach(function (k) { put(k, data[k]); }); return true; }
          catch (e) { ks.forEach(function (k) { try { if (old[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, old[k]); } catch (x) {} }); return false; }
        } });
      };
      r.readAsText(file);
    }
  };
})();
