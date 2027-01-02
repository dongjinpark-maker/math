/* 「먼저 써 보기」(solve/)의 문제 목록과 기록. 들머리, concepts/, solve/ 세 곳이 함께 쓴다. gate.js와 sync.js 다음에 부른다.
     <script src="../assets/solvelog.js"></script>

   「새 문제」 표시는 가장 최근 날짜에 더했고, 더한 지 30일이 안 되었고, 그 개념을 열어 보았고, 문제는 아직 열지 않은 것에만 붙는다.
   목록을 본 때가 아니라 그 문제를 연 때 사라진다. 먼저 더한 것은 열지 않았어도 표시하지 않고, 남은 개수도 세지 않는다.

   기록은 문제마다 한 칸뿐이라 쌓이지 않는다: { f, l, o, t, c }
     f 첫 번째로 썼을 때, l 지금(가장 나중에) 썼을 때. 다섯 글자다
       첫 글자는 견주기를 시작한 때: '2' 다 썼다, '0' 막혔다, '-' 아직
       그다음 넷은 단계마다: '2' 같은 뜻을 썼다, '1' 다르게 썼다, '0' 못 썼다, '-' 아직
     o 처음 연 때, t 마지막으로 고친 때, c 몇 번째 쓰는 중인가
   브라우저에는 'mathsolve.<칸 이름>.rec.v1'로, 보관함에는 'solve'라는 이름으로 남는다. */
(function () {
  'use strict';
  // 문제 이름, 개념 번호, 개념 이름, 단원, 더한 날. 문제를 더할 때 여기에 한 줄, solve/problems.js에 내용을 적는다. 있던 이름은 바꾸지 않는다
  // 같은 날 두 번째로 더한 것은 다음 날로 적는다. 먼저 더한 것과 나뉘어야 「새 문제」 표시가 새것에만 붙는다
  var LIST = [
    ['24-2', '24', '일반각, 동경', '삼각함수', '2027-01-03'],
    ['25-2', '25', '호도법(라디안)', '삼각함수', '2027-01-03'],
    ['26-2', '26', '부채꼴의 호의 길이와 넓이', '삼각함수', '2027-01-03'],
    ['27-2', '27', 'sin, cos, tan의 뜻', '삼각함수', '2027-01-03'],
    ['28-2', '28', '사분면과 부호', '삼각함수', '2027-01-03'],
    ['29-2', '29', 'sin²θ+cos²θ=1', '삼각함수', '2027-01-03'],
    ['30-2', '30', '각을 바꾼 삼각함수', '삼각함수', '2027-01-03'],
    ['39-2', '39', '삼각함수의 그래프', '삼각함수', '2027-01-03'],
    ['31-2', '31', '주기', '삼각함수', '2027-01-03'],
    ['32-2', '32', '삼각함수의 최댓값과 최솟값', '삼각함수', '2027-01-03'],
    ['33-2', '33', '삼각방정식, 삼각부등식', '삼각함수', '2027-01-03'],
    ['34-2', '34', '사인법칙', '삼각함수', '2027-01-03'],
    ['35-2', '35', '코사인법칙', '삼각함수', '2027-01-03'],
    ['36-2', '36', '삼각형의 넓이', '삼각함수', '2027-01-03'],
    ['50-2', '50', '극한값', '극한과 연속', '2027-01-02'],
    ['51-2', '51', '좌극한, 우극한', '극한과 연속', '2027-01-02'],
    ['52-2', '52', '0/0 꼴', '극한과 연속', '2027-01-02'],
    ['53-2', '53', '∞/∞ 꼴', '극한과 연속', '2027-01-02'],
    ['55-2', '55', '연속', '극한과 연속', '2027-01-02'],
    ['56-2', '56', '구간마다 식이 다른 함수의 연속', '극한과 연속', '2027-01-02'],
    ['54-2', '54', '극한값이 있을 조건', '극한과 연속', '2027-01-02'],
    ['57-2', '57', '사잇값 정리', '극한과 연속', '2027-01-02'],
    ['58-2', '58', '평균변화율', '미분', '2027-01-02'],
    ['59-2', '59', '미분계수', '미분', '2027-01-02'],
    ['60-2', '60', '미분계수의 정의식', '미분', '2027-01-02'],
    ['61-2', '61', '미분가능과 연속', '미분', '2027-01-02'],
    ['63-2', '63', '도함수', '미분', '2027-01-02'],
    ['64-2', '64', '미분법', '미분', '2027-01-02'],
    ['62-2', '62', '구간마다 식이 다른 함수의 미분가능', '미분', '2027-01-02'],
    ['65-2', '65', '접선의 방정식', '미분', '2027-01-02'],
    ['66-2', '66', '곡선 밖의 점에서 그은 접선', '미분', '2027-01-02'],
    ['67-2', '67', '증가와 감소', '미분', '2027-01-02'],
    ['68-2', '68', '극대, 극소, 극값', '미분', '2027-01-02'],
    ['69-2', '69', '증감표, 그래프의 개형', '미분', '2027-01-02'],
    ['70-2', '70', '삼차함수와 사차함수의 모양', '미분', '2027-01-02'],
    ['71-2', '71', '최대와 최소', '미분', '2027-01-02'],
    ['72-2', '72', '방정식의 실근의 개수', '미분', '2027-01-02'],
    ['73-2', '73', '부등식이 항상 성립', '미분', '2027-01-02'],
    ['74-2', '74', '속도와 가속도', '미분', '2027-01-02'],
    ['75-2', '75', '평균값 정리', '미분', '2027-01-02'],
    ['76-2', '76', '부정적분, 적분상수', '적분', '2027-01-03'],
    ['78-2', '78', '정적분', '적분', '2027-01-03'],
    ['77-2', '77', 'F와 f의 사이', '적분', '2027-01-03'],
    ['79-2', '79', '정적분의 성질', '적분', '2027-01-03'],
    ['80-2', '80', '대칭인 함수의 정적분', '적분', '2027-01-03'],
    ['81-2', '81', '정적분으로 정의된 함수', '적분', '2027-01-03'],
    ['82-2', '82', '넓이', '적분', '2027-01-03'],
    ['83-2', '83', '두 곡선 사이의 넓이', '적분', '2027-01-03'],
    ['84-2', '84', '위치의 변화량과 움직인 거리', '적분', '2027-01-03']
  ].map(function (a) { return { id: a[0], concept: a[1], name: a[2], unit: a[3], on: a[4] }; });
  var SRC = (document.currentScript || {}).src || '';
  var gate = window.MathGate, who = gate ? gate.id : '', open = !gate || !!who;
  var KEY = 'mathsolve.' + (who ? who + '.' : '') + 'rec.v1';
  var STEPS = 4, MOST = 400, DAYS = 30;
  var latest = LIST.reduce(function (d, p) { return p.on > d ? p.on : d; }, '');
  var blank = new Array(STEPS + 2).join('-');

  function fit(v) { return ((typeof v === 'string' ? v : '').replace(/[^012-]/g, '') + blank).slice(0, STEPS + 1); }
  function tidy(o) {      // 꼴이 맞는 칸만 남긴다. 이 판이 모르는 문제의 기록도 버리지 않는다(다른 기기가 새 판일 수 있다)
    var out = {};
    if (!o || typeof o !== 'object') return out;
    Object.keys(o).sort().slice(0, MOST).forEach(function (id) {
      var r = o[id];
      if (!/^\w{1,8}-\d{1,3}$/.test(id) || !r || typeof r !== 'object' || !(+r.o > 0)) return;
      out[id] = { f: fit(r.f), l: fit(r.l), o: +r.o, t: Math.max(+r.t || 0, +r.o), c: Math.max(1, Math.min(99, Math.floor(+r.c) || 1)) };
    });
    return out;
  }
  var rec = {};
  function load() { try { var v = localStorage.getItem(KEY); return v === null ? rec : tidy(JSON.parse(v)); } catch (e) { return rec; } }      // 저장소가 막혀 있으면 들고 있던 것
  if (open) rec = load();
  function save() { rec = tidy(rec); try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { /* 저장소가 없어도 돈다 */ } }

  // 두 기기의 같은 문제. 나중에 고친 쪽을 따르고, 같은 번째에 쓰던 것이면 빈 단계를 서로 채운다. 어느 쪽에서 합쳐도 같다
  function join(a, b) {
    if (!a || !b) return a || b;
    if (b.t > a.t || (b.t === a.t && JSON.stringify(b) > JSON.stringify(a))) { var s = a; a = b; b = s; }
    var l = a.c === b.c ? a.l.split('').map(function (ch, i) { return ch === '-' ? b.l[i] : ch; }).join('') : a.l;
    var f = a.c === 1 && b.c === 1 ? l : a.c === 1 ? b.f : b.c === 1 ? a.f : (a.o < b.o || (a.o === b.o && a.f <= b.f)) ? a.f : b.f;
    return { f: f, l: l, o: Math.min(a.o, b.o), t: a.t, c: Math.max(a.c, b.c) };
  }
  function merge(remote) {
    var theirs = tidy(remote && remote.r), before = JSON.stringify(rec);
    rec = load();           // 다른 탭에서 고친 것도 함께 본다
    Object.keys(theirs).forEach(function (id) { rec[id] = join(rec[id], theirs[id]); });
    save();
    return JSON.stringify(rec) !== before;
  }

  var log = window.SolveLog = {
    LIST: LIST, STEPS: STEPS,
    of: function (concept) { return LIST.filter(function (p) { return p.concept === concept; }); },
    get: function (id) { return rec[id] || null; },
    // 개념 페이지에서 그 개념을 열어 보았나. 이 브라우저의 기록과, 보관함에서 방금 가져온 것을 함께 본다
    hasRead: function (concept) {
      var here = [], sync = window.MathSync, far = sync && sync.peek && sync.peek('concepts');
      try { here = JSON.parse(localStorage.getItem('mathwords.' + (who ? who + '.' : '') + 'seen.v1') || '[]'); } catch (e) { /* 저장소가 없어도 돈다 */ }
      return [].concat(here, (far && far.s) || []).indexOf(concept) >= 0;
    },
    isNew: function (id) {
      var p = LIST.filter(function (x) { return x.id === id; })[0];
      return !!p && open && p.on === latest && !rec[id] && Date.now() - Date.parse(p.on) < DAYS * 864e5 && log.hasRead(p.concept);
    },
    news: function () { return LIST.filter(function (p) { return log.isNew(p.id); }); },
    done: function (id) { return !!rec[id] && rec[id].l.indexOf('-') < 0; },
    doc: function () { return { v: 1, r: rec }; },
    merge: merge,
    // 문제를 열었다
    start: function (id) { rec = load(); if (!open || rec[id]) return false; var n = Date.now(); rec[id] = { f: blank, l: blank, o: n, t: n, c: 1 }; save(); return true; },
    // k가 0이면 시작할 때, 1부터 4까지는 그 단계. 잘못 누른 것은 다시 눌러 고친다. 처음 쓰는 동안 고친 것은 첫 기록도 고친다
    mark: function (id, k, v) {
      rec = load();
      var r = rec[id]; if (!r) return;
      var put = function (s) { return s.slice(0, k) + v + s.slice(k + 1); };
      r.l = put(r.l); if (r.c === 1) r.f = r.l;
      r.t = Date.now(); save();
    },
    again: function (id) { rec = load(); var r = rec[id]; if (!r || r.l.indexOf('-') >= 0) return; r.c++; r.l = blank; r.t = Date.now(); save(); },
    // 뒤로 가기로 돌아왔거나 다른 탭에서 문제를 열었으면 다시 읽고 알린다
    watch: function (f) {
      var look = function () { var was = JSON.stringify(rec); rec = load(); if (JSON.stringify(rec) !== was) f(); };
      window.addEventListener('pageshow', function (e) { if (e.persisted) look(); });
      window.addEventListener('storage', function (e) { if (e.key === KEY) look(); });
    },
    // 열어 둔 채로 오래 있던 화면에 돌아왔을 때, 그사이 더한 문제가 있으면 한 줄로 알린다. busy()가 참이면(문제를 쓰는 중) 알리지 않고 미룬다
    watchNew: function (busy) {
      if (!open || !SRC || !window.fetch) return function () {};
      var at = Date.now(), have = LIST.map(function (p) { return p.id; });
      var look = function () {
        if (document.visibilityState !== 'visible' || Date.now() - at < 600000 || document.getElementById('freshbar') || (busy && busy())) return;
        at = Date.now();
        fetch(SRC, { cache: 'reload' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (text) {
          var ids = [], m, re = /\['(\w+-\d+)', '/g;
          while ((m = re.exec(text))) ids.push(m[1]);
          ids = ids.filter(function (id) { return have.indexOf(id) < 0; });
          if (!ids.length || (busy && busy())) return;
          have = have.concat(ids);                  // 「나중에」를 누르면 같은 문제로 다시 알리지 않는다
          bar();
        }).catch(function () { /* 닿지 않으면 다음에 본다 */ });
      };
      document.addEventListener('visibilitychange', look);
      return look;
    }
  };
  function bar() {
    var b = document.createElement('div');
    b.id = 'freshbar'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:30;margin:0 auto;max-width:460px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;' +
      'padding:10px 14px;border-radius:10px;border:1px solid var(--accent);background:var(--surface);color:var(--ink);box-shadow:0 6px 24px rgb(0 0 0 / .18)';
    b.innerHTML = '<span style="flex:1 1 auto">새 문제가 더해졌습니다.</span>';
    [['새로 고치기', function () { location.reload(); }], ['나중에', function () { b.remove(); }]].forEach(function (x, i) {
      var t = document.createElement('button');
      t.type = 'button'; t.textContent = x[0]; t.onclick = x[1];
      t.style.cssText = 'font:inherit;cursor:pointer;border-radius:8px;padding:4px 12px;border:1px solid var(--accent);' + (i ? 'background:none;color:var(--accent)' : 'background:var(--accent);color:var(--surface)');
      b.appendChild(t);
    });
    document.body.appendChild(b);
  }
})();
