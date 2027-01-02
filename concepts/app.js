/* 화면. 자료는 terms.js와 explain.js(MW), 그림은 figs.js(FIG)에 있다.
   먼저 개념을 하나씩 읽고(개념 읽기), 그다음 문제에서 그 말을 다시 만난다(문제에서 보기). */
(function () {
  // 번호 확인(../assets/gate.js)이 있는 곳에서는 들어온 사람의 칸 이름으로 기록을 나눈다.
  // 번호를 넣기 전에는 아무것도 하지 않는다. 넣으면 페이지가 다시 열린다. 번호 확인이 없는 곳에서는 칸을 나누지 않는다.
  const GATE = window.MathGate || null;
  if (GATE && !GATE.id) return;
  const WHO = GATE ? GATE.id : '';
  const { UNITS, TERMS, PROBLEMS } = window.MW;
  const MORE = window.MW.MORE || {};
  const QUIZ = window.MW.QUIZ || {};
  const STEPS = window.MW.STEPS || {}, STAGE = window.MW.STAGE || [];
  const FIG = window.FIG;
  const byId = Object.fromEntries(TERMS.map(t => [t.id, t]));
  const unitName = Object.fromEntries(UNITS.map(u => [u.id, u.name]));
  const $ = s => document.querySelector(s);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // 읽는 차례: 단원 차례대로, 단원 안에서는 적힌 차례대로
  const unitTerms = Object.fromEntries(UNITS.map(u => [u.id, TERMS.filter(t => t.u === u.id)]));
  const ORDER = UNITS.flatMap(u => unitTerms[u.id]);
  const pos = Object.fromEntries(ORDER.map((t, i) => [t.id, i]));

  /* ── 수식 표기를 HTML로 ── */
  const UPRIGHT = new Set(['sin', 'cos', 'tan', 'log', 'lim']);
  const ITAL_CAP = new Set('FGSXYZMRDT'.split(''));
  function math(src) {
    let s = esc(src);
    s = s.replace(/\{\{(.+?)\/\/(.+?)\}\}/g, (_, a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`);
    const arg = '(\\{[^}]*\\}|[^\\s{])';
    const un = v => (v[0] === '{' ? v.slice(1, -1) : v);
    s = s.replace(new RegExp('(∑|∫|lim)_' + arg + '(?:\\^' + arg + ')?', 'g'), (_, op, lo, hi) => {
      lo = un(lo); hi = hi ? un(hi) : '';
      if (op === '∫') return `<span class="intg"><span class="isym">∫</span><span class="ilim"><span>${hi}</span><span>${lo}</span></span></span>`;
      return `<span class="op"><span class="ohi">${hi}</span><span class="osym${op === 'lim' ? ' word' : ''}">${op}</span><span class="olo">${lo}</span></span>`;
    });
    s = s.replace(new RegExp('\\^' + arg, 'g'), (_, v) => `<sup>${un(v)}</sup>`);
    s = s.replace(new RegExp('_' + arg, 'g'), (_, v) => `<sub>${un(v)}</sub>`);
    // 글자 기울이기: 태그 밖의 로마자만
    s = s.split(/(<[^>]+>|&[a-z]+;)/).map(part => {
      if (part[0] === '<' || part[0] === '&') return part;
      return part.replace(/-/g, '−').replace(/[A-Za-z][A-Za-z\u0300-\u036f]*/g, w => {
        if (UPRIGHT.has(w)) return w;
        return w.replace(/[A-Za-z][\u0300-\u036f]*/g, ch => (ch[0] >= 'a' || ITAL_CAP.has(ch[0])) ? `<i>${ch}</i>` : ch);
      });
    }).join('');
    return `<span class="m">${s}</span>`;
  }
  // 글 한 줄: $수식$, 수식 밖의 {{a//b}}, [[말|id]].
  // mode 'card'는 누르면 짧은 설명이 열리는 형광펜 낱말, 'read'는 그 개념으로 가는 고리, false는 고리 없이.
  function rich(src, mode = 'card') {
    // 고리와 고리 사이의 글을 통째로 한 조각으로 둔다. $[0, 3]$처럼 수식 안에 [가 있어도 갈라지지 않는다.
    const parts = [], re = /\[\[(.+?)\|(\w+)\]\]/g;
    let at = 0, m;
    while ((m = re.exec(src))) {
      if (m.index > at) parts.push({ plain: src.slice(at, m.index) });
      parts.push({ lab: m[1], id: m[2] });
      at = re.lastIndex;
    }
    if (at < src.length) parts.push({ plain: src.slice(at) });
    const inline = str => str.split('$').map((seg, i) => {
      if (i % 2) return math(seg);
      return esc(seg).replace(/\{\{(.+?)\/\/(.+?)\}\}/g, (_, a, b) => math(`{{${a}//${b}}}`));
    }).join('');
    return parts.map(p => {
      if (p.plain !== undefined) return inline(p.plain);
      if (mode === false || !byId[p.id]) return inline(p.lab);
      if (mode === 'read') return `<button type="button" class="lk" data-read="${p.id}">${inline(p.lab)}</button>`;
      return `<button type="button" class="tm" data-term="${p.id}">${inline(p.lab)}</button>`;
    }).join('');
  }

  /* ── 브라우저에 남는 것(보관 링크가 있으면 보관함에도 둔다): 다시 볼 개념, 열어 본 개념, 마지막으로 읽던 곳 ── */
  // 저장 이름은 'mathwords.marks.v2' 꼴로 쓰고, 칸이 있으면 'mathwords.<칸 이름>.marks.v2'로 남긴다.
  const slot = k => WHO ? k.replace(/^mathwords\./, 'mathwords.' + WHO + '.') : k;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(slot(k)); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(slot(k), JSON.stringify(v)); } catch (e) { /* 저장소가 없어도 돈다 */ } }
  };
  // 칸을 나누기 전에 이 주소에 남은 기록은 그때 하나뿐이던 번호의 것이다. 그 사람의 칸이 비어 있는 이름만 한 번 옮긴다.
  if (WHO && GATE.legacyOwner === WHO) {
    try {
      for (const name of ['marks.v2', 'marks.v1', 'notes.v1', 'seen.v1', 'last.v1', 'quiz.v1']) {
        const from = 'mathwords.' + name, old = localStorage.getItem(from);
        if (old === null) continue;
        if (localStorage.getItem(slot(from)) === null) localStorage.setItem(slot(from), old);
        localStorage.removeItem(from);
      }
    } catch (e) { /* 저장소가 없어도 돈다 */ }
  }
  // 다시 볼 개념: 낱말 id → 걸리는 까닭(고르지 않았으면 빈 글)
  const REASONS = [['mean', '뜻이 안 잡힌다'], ['fig', '그림이 이해 안 된다'], ['ex', '숫자 보기에서 막혔다'], ['prob', '문제에 나오면 못 알아보겠다'], ['again', '한 번 더 보고 싶다']];
  const reasonName = Object.fromEntries(REASONS);
  const marks = new Map();
  {
    const v2 = store.get('mathwords.marks.v2', null);
    if (v2 && typeof v2 === 'object') { for (const [id, r] of Object.entries(v2)) if (byId[id]) marks.set(id, reasonName[r] ? r : ''); }
    else for (const id of store.get('mathwords.marks.v1', [])) if (byId[id]) marks.set(id, '');   // 첫 판에서 표시해 둔 것
  }
  const saveMarks = () => store.set('mathwords.marks.v2', Object.fromEntries(marks));
  // 내 메모: 낱말 id → 짧은 글
  const NOTE_MAX = 200;
  const notes = new Map();
  {
    const v = store.get('mathwords.notes.v1', null);
    if (v && typeof v === 'object') for (const [id, txt] of Object.entries(v)) if (byId[id] && typeof txt === 'string' && txt.trim()) notes.set(id, txt);
  }
  const saveNotes = () => store.set('mathwords.notes.v1', Object.fromEntries(notes));
  // 확인 물음: 낱말 id → { f: 처음 고른 결과, l: 마지막에 고른 결과 }. 물음마다 한 글자. '1' 맞음, '0' 틀림, '-' 아직.
  const quizLen = id => (QUIZ[id] || []).length;
  const fitQ = (v, n) => (typeof v === 'string' ? v : '').replace(/[^01-]/g, '').padEnd(n, '-').slice(0, n);
  const quiz = new Map();
  {
    const v = store.get('mathwords.quiz.v1', null);
    if (v && typeof v === 'object') for (const [id, r] of Object.entries(v)) {
      const n = quizLen(id);
      if (!byId[id] || !n || typeof r !== 'string') continue;
      const [f, l] = r.split('|');
      if (/[01]/.test(fitQ(f, n))) quiz.set(id, { f: fitQ(f, n), l: fitQ(l, n) });
    }
  }
  // 따라가기에서 연 줄 수: 개념 id → 1~4. 다시 열었을 때 본 데까지 보인다
  const walkKey = (id, n) => id + (n ? ':' + n : ''), walked = {};
  const addWalk = o => { for (const [key, v] of Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {})) if (byId[key.split(':')[0]] && STEPS[key.split(':')[0]] && v >= 1 && v <= 9) walked[key] = Math.max(walked[key] || 1, Math.floor(v)); };
  addWalk(store.get('mathwords.walk.v1', {}));
  const quizOut = () => Object.fromEntries([...quiz].map(([id, r]) => [id, r.f + '|' + r.l]));
  const saveQuiz = () => store.set('mathwords.quiz.v1', quizOut());
  const missed = id => quiz.has(id) && quiz.get(id).f.includes('0');      // 처음에 틀린 물음이 있는 개념
  const QTOTAL = TERMS.reduce((n, t) => n + quizLen(t.id), 0);
  const qCount = chars => [...quiz.values()].reduce((n, r) => n + r.f.split('').filter(c => chars.includes(c)).length, 0);
  const seen = new Set(store.get('mathwords.seen.v1', []).filter(id => byId[id]));
  let last = store.get('mathwords.last.v1', null);
  if (!byId[last]) last = null;

  /* ── 보관함과 맞추기(../assets/sync.js). 열쇠를 받은 브라우저에서만 돈다. 고칠 때마다 자동으로 보관하고, 「지금 보관」을 누르면 바로 맞춘다 ──
     개념마다 표시·메모·확인 물음을 마지막으로 고친 때를 적어 두고, 두 쪽이 다르면 나중에 고친 쪽을 따른다.
     때가 같으면(때를 적기 전의 기록) 없는 것만 채운다. 열어 본 개념은 합치고, 처음 고른 결과는 지우지 않는다. */
  const SYNC = WHO && window.MathSync ? window.MathSync : null;
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const stamp = new Map(Object.entries(obj(store.get('mathwords.stamp.v1', {}))).filter(([id, t]) => byId[id] && t > 0));
  let lastAt = +store.get('mathwords.lastat.v1', 0) || 0;
  const syncDoc = () => ({ v: 1, m: Object.fromEntries(marks), n: Object.fromEntries(notes), q: quizOut(), s: ORDER.filter(t => seen.has(t.id)).map(t => t.id), l: last, lt: lastAt, u: Object.fromEntries(stamp), wk: { ...walked } });
  const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(key => [key, x[key]])) : x));
  let pushTimer = null;
  const pushSoon = () => { if (!SYNC || !SYNC.state.on) return; clearTimeout(pushTimer); pushTimer = setTimeout(syncNow, 4000); };
  const touch = id => { stamp.set(id, Date.now()); store.set('mathwords.stamp.v1', Object.fromEntries(stamp)); pushSoon(); };
  function mergeRemote(o) {
    if (!o || typeof o !== 'object') return false;
    const before = canon(syncDoc());
    const rm = obj(o.m), rn = obj(o.n), rq = obj(o.q), ru = obj(o.u);
    const fill = (a, b) => a.split('').map((c, i) => (c === '-' ? b[i] : c)).join('');
    for (const id of new Set([...Object.keys(rm), ...Object.keys(rn), ...Object.keys(rq), ...Object.keys(ru)])) {
      if (!byId[id]) continue;
      const mine = stamp.get(id) || 0, theirs = +ru[id] > 0 ? +ru[id] : 0, n = quizLen(id);
      const r = typeof rq[id] === 'string' ? rq[id].split('|') : [], rf = fitQ(r[0], n), rl = fitQ(r[1], n);
      const rec = quiz.get(id) || { f: '-'.repeat(n), l: '-'.repeat(n) };
      const rmark = id in rm ? (reasonName[rm[id]] ? rm[id] : '') : null;
      const rnote = typeof rn[id] === 'string' && rn[id].trim() ? rn[id].slice(0, NOTE_MAX) : '';
      if (theirs > mine) {               // 저쪽에서 더 나중에 고쳤다
        rmark === null ? marks.delete(id) : marks.set(id, rmark);
        rnote ? notes.set(id, rnote) : notes.delete(id);
        rec.l = fill(rl, rec.l);
        stamp.set(id, theirs);
      } else {
        if (theirs === mine) {           // 어느 쪽이 나중인지 모른다: 없는 것만 채운다
          if (rmark !== null && (!marks.has(id) || (rmark && !marks.get(id)))) marks.set(id, rmark);
          if (rnote && !notes.has(id)) notes.set(id, rnote);
        }
        rec.l = fill(rec.l, rl);
      }
      // 처음 고른 결과: 빈 칸은 채우고, 두 쪽이 다르게 적었으면 틀린 쪽으로 둔다(어느 기기에서 맞춰도 같은 결과가 되게)
      rec.f = rec.f.split('').map((c, i) => (c === '-' ? rf[i] : rf[i] === '-' || rf[i] === c ? c : '0')).join('');
      if (n && /[01]/.test(rec.f)) quiz.set(id, rec);
    }
    for (const id of Array.isArray(o.s) ? o.s : []) if (byId[id]) seen.add(id);
    addWalk(o.wk); store.set('mathwords.walk.v1', walked);      // 더 많이 연 쪽을 따른다
    const rlt = +o.lt > 0 ? +o.lt : 0;
    if (byId[o.l] && (!last || rlt > lastAt)) { last = o.l; lastAt = Math.max(rlt, lastAt); }
    saveMarks(); saveNotes(); saveQuiz();
    store.set('mathwords.seen.v1', [...seen]); store.set('mathwords.last.v1', last); store.set('mathwords.lastat.v1', lastAt);
    store.set('mathwords.stamp.v1', Object.fromEntries(stamp));
    return canon(syncDoc()) !== before;
  }
  const plain = o => ({ v: 1, m: obj(o.m), n: obj(o.n), q: obj(o.q), s: Array.isArray(o.s) ? o.s : [], l: o.l === undefined ? null : o.l, lt: +o.lt || 0, u: obj(o.u), wk: obj(o.wk) });
  const redraw = () => { renderToc(); if (!/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) render(false); };      // 글을 쓰는 중이면 차례만 고친다
  // 상자에서 받아 합치고, 합친 것이 상자의 것과 다르면 올린다. 그사이 다른 기기가 고쳤으면 다시 받아 합친다.
  async function syncOnce() {
    clearTimeout(pushTimer); pushTimer = null;
    for (let tries = 0; tries < 3; tries++) {
      const remote = await SYNC.pull('concepts');
      if (!SYNC.state.ok) return;
      const solved = !!SOLVE && !!SYNC.peek && SOLVE.merge(SYNC.peek('solve'));     // 다른 기기에서 연 문제의 「새 문제」 표시를 지운다
      if (mergeRemote(remote) || solved) redraw();
      if (remote && canon(syncDoc()) === canon(plain(remote))) return;
      if (await SYNC.push('concepts', syncDoc()) !== 'stale') return;
    }
  }
  let running = null, again = false;
  function syncNow() {
    if (!SYNC || !SYNC.state.key) return Promise.resolve();
    if (running) { again = true; return running; }       // 맞추는 중에 또 고쳤으면 끝난 뒤 한 번 더
    running = (async () => { do { again = false; await syncOnce(); } while (again && SYNC.state.ok); })().finally(() => { running = null; });
    return running;
  }
  const memoHint = () => (SYNC && SYNC.state.key ? '' : '이 기기의 브라우저에만 남습니다. ') + NOTE_MAX + '자까지.';   // 보관 링크가 있으면 사실이 아닌 말은 뺀다
  const OTHER = '방금 연 보관 링크는 다른 번호의 것이라 쓰지 않았습니다. 「자료 목록」 아래의 「다른 번호로 들어가기」에서 그 링크와 짝이 되는 번호로 들어온 뒤 링크를 다시 열어 주세요.';
  const clock = t => { const d = new Date(t); return `${d.getHours()}시 ${String(d.getMinutes()).padStart(2, '0')}분`; };
  const syncLine = () => !SYNC || !SYNC.state.key ? '이 기록은 이 기기의 이 브라우저에만 있습니다. 직접 내보내서 보내지 않으면 누구에게도 가지 않습니다.'
    : !SYNC.state.on ? '자동 보관이 꺼져 있습니다. 고친 기록은 이 브라우저에만 남고, 「지금 보관」을 누를 때만 보관됩니다.'
    : SYNC.state.ok === false ? '기록은 이 브라우저에 적어 두었습니다. 지금은 보관함에 닿지 않습니다. 닿으면 자동으로 보관합니다.'
    : SYNC.state.ok ? `기록은 고칠 때마다 자동으로 보관됩니다. 보관된 기록은 이 자료의 설명을 고치는 데 쓰입니다. 마지막으로 보관한 때 ${clock(SYNC.state.at)}.`
    : '기록은 고칠 때마다 자동으로 보관됩니다. 지금 보관함과 맞추는 중입니다.';
  if (SYNC) {
    const mode = () => (SYNC.state.key ? (SYNC.state.on ? 'on' : 'off') : 'none') + (SYNC.state.other ? '!' : '');
    let was = mode();
    SYNC.watch(() => {
      const now = mode();
      if (now !== was) {                  // 열쇠가 생기거나 없어졌거나 자동 보관을 켜고 껐다: 단추가 달라지므로 첫 화면을 다시 그린다
        was = now;
        if (!state.cur && state.view === 'read' && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) render(false);
        if (SYNC.state.on) syncNow();
      }
      const el = $('#syncline'); if (el) el.textContent = syncLine();
      const mh = $('#memohint'); if (mh) mh.textContent = memoHint();
    });
    // 떠날 때 아직 올리지 않은 것이 있으면 바로 보낸다. 상자가 그사이 바뀌었으면 받지 않으므로, 페이지가 살아 있으면 다시 맞춘다.
    const leave = () => {
      if (!pushTimer || running) return;
      clearTimeout(pushTimer); pushTimer = null;
      SYNC.push('concepts', syncDoc(), true).then(r => { if (r !== 'ok') pushSoon(); });
    };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); });
  }

  const state = { view: 'read', cur: null, card: null, unit: 'all', q: '', onlyMarked: false, rec: false, open: new Set(['base']) };
  let pendingProblem = null;
  const termProblems = {};
  PROBLEMS.forEach((p, i) => {
    const all = [p.text].concat(p.read).join(' ');
    all.replace(/\[\[.+?\|(\w+)\]\]/g, (_, id) => { (termProblems[id] = termProblems[id] || new Set()).add(i); return ''; });
  });

  /* ── 그림 ── */
  function figureHTML(key, withCap) {
    const f = FIG[key];
    if (!f) return '';
    const v = f.slider ? f.slider.value : undefined, d = f.draw(v);
    const sl = f.slider ? `<label class="sl"><span>${f.slider.label} <em>손잡이를 움직여 보세요</em></span>
        <input type="range" data-fig="${key}" min="${f.slider.min}" max="${f.slider.max}" step="${f.slider.step}" value="${v}">
        <output>${f.slider.fmt ? f.slider.fmt(v) : v}</output></label>` : '';
    return `<figure class="figbox" data-figbox="${key}"><div class="figsvg">${d.svg}</div>${withCap ? sl + `<figcaption aria-live="polite">${d.cap}</figcaption>` : ''}</figure>`;
  }
  document.addEventListener('input', e => {
    const key = e.target.dataset && e.target.dataset.fig;
    if (!key) return;
    const box = e.target.closest('.figbox'), d = FIG[key].draw(parseFloat(e.target.value));
    box.querySelector('.figsvg').innerHTML = d.svg;
    box.querySelector('figcaption').textContent = d.cap;
    const sl = FIG[key].slider;
    box.querySelector('output').textContent = sl.fmt ? sl.fmt(parseFloat(e.target.value)) : e.target.value;
  });

  /* ── 확인 물음 ── */
  // 보기는 자료에 정답을 맨 앞에 적어 두고, 화면에서는 물음마다 정해진 만큼 돌려서 보여 준다.
  const rotOf = (id, k, n) => ([...id].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) + k * 5 + 1) % n;
  const picked = {};      // 이번에 이 화면에서 고른 것: 'id:k' → 고른 보기
  const redo = new Set();      // 「다시 풀기」를 누른 개념. 다른 개념에 다녀오면 풀린다
  const DID = '<span class="did">✓ 했음</span>';
  const quizDone = id => quiz.has(id) && !quiz.get(id).f.includes('-');
  function quizItemHTML(id, k) {
    const it = QUIZ[id][k], n = it.c.length, rot = rotOf(id, k, n), key = id + ':' + k;
    // 지난번에 맞힌 물음은 푼 그대로 보인다. 틀린 채로 둔 것은 무엇을 골랐는지 적어 두지 않았으므로 다시 고르게 한다
    const was = quiz.has(id) && !redo.has(id) ? quiz.get(id).l[k] : '-', pick = key in picked ? picked[key] : was === '1' ? 0 : undefined;
    const opts = it.c.map((_, i) => (i + rot) % n).map(o =>
      `<button type="button" class="chip qopt${pick === undefined ? '' : o === 0 ? ' ok' : o === pick ? ' no' : ''}" data-ans="${key}:${o}" aria-pressed="${pick === o}">${rich(it.c[o], false)}</button>`).join('');
    const res = pick === undefined
      ? (was === '0' ? '<p class="qr was">지난번에 틀렸습니다. 다시 골라 봅니다.</p>' : '')
      : `<p class="qr ${pick === 0 ? 'ok' : 'no'}" role="status"><strong>${pick === 0 ? '맞습니다.' : '다시 봅시다.'}</strong> ${pick === 0 ? '' : `정답은 「${rich(it.c[0], false)}」. `}${rich(it.why, false)}</p>`;
    return `<div class="qa" data-qa="${key}"><p class="qt">${rich(it.q, false)}</p>${it.fig ? figureHTML(it.fig, false) : ''}<div class="chips">${opts}</div>${res}</div>`;
  }
  function quizHTML(id) {
    if (!quizLen(id)) return '';
    return `<section class="sec quiz" data-quiz="${id}"><h3>확인 물음${quizDone(id) ? DID : ''}</h3>
      <p class="qnote">읽고 나서 뜻을 잡았는지 가볍게 봅니다. 점수는 매기지 않습니다. 틀리면 까닭을 읽고 넘어가면 됩니다.</p>
      ${QUIZ[id].map((_, k) => quizItemHTML(id, k)).join('')}
      ${quizDone(id) && !redo.has(id) ? '<p class="redo"><button type="button" class="lk" data-redo="1">지우고 다시 풀기</button></p>' : ''}</section>`;
  }
  function answer(b) {
    const [id, ks, os] = b.dataset.ans.split(':'), k = +ks, o = +os, ch = o === 0 ? '1' : '0', n = quizLen(id);
    const rec = quiz.get(id) || { f: '-'.repeat(n), l: '-'.repeat(n) };
    const put = (v, c) => v.slice(0, k) + c + v.slice(k + 1);
    if (rec.f[k] === '-') rec.f = put(rec.f, ch);      // 처음 고른 것만 「처음」으로 남는다
    rec.l = put(rec.l, ch);
    quiz.set(id, rec); saveQuiz(); touch(id);
    picked[id + ':' + k] = o;
    b.closest('.qa').outerHTML = quizItemHTML(id, k);
    const again = document.querySelector(`[data-qa="${id}:${k}"] [aria-pressed="true"]`);
    if (again) again.focus({ preventScroll: true });
    markDid('.quiz h3', quizDone(id));
    renderToc();
  }
  // 방금 마쳤으면 제목 옆에 바로 표시한다
  function markDid(where, done) { const h = $('#view ' + where); if (h && done && !h.querySelector('.did')) h.insertAdjacentHTML('beforeend', DID); }

  /* ── 다음 단계: 따라가기. 예제는 steps.js, 혼자 써 보는 문제는 ../solve/ 에 있다 ── */
  const SOLVE = window.SolveLog || null;      // 이 폴더만 떼어 열면 없다. 그때는 따라가기만 보인다
  const isNew = id => !!SOLVE && SOLVE.of(id).some(p => SOLVE.isNew(p.id));
  const NEW = '<span class="new">새 문제</span>';
  const walkDone = id => !STEPS[id] || STEPS[id].every((x, n) => walked[walkKey(id, n)] >= x.steps.length);
  // 확인 물음을 모두 풀고, 따라가기가 있으면 끝까지 연 개념
  const allDone = id => quizDone(id) && walkDone(id);
  function stepsHTML(id) {
    const list = STEPS[id] || [], solve = SOLVE ? SOLVE.of(id) : [];
    if (!list.length) return '';
    return `<section class="sec next"><p class="stage">다음 단계</p><h3>따라가기${walkDone(id) ? DID : ''}</h3>
      ${list.map((x, n) => { const key = walkKey(id, n), on = walked[key] || 1, end = on >= x.steps.length; return `<div class="walk" data-walk="${key}">
        <p class="qt">${rich(x.text, false)}</p>${x.fig ? figureHTML(x.fig, false) : ''}
        <ol>${x.steps.map(([txt, fig, name], k) => `<li${k < on ? '' : ' hidden'}><p class="sh"><strong>${name || STAGE[k]}</strong></p><p>${rich(txt, false)}</p>${fig ? figureHTML(fig, true) : ''}</li>`).join('')}</ol>
        <p class="more"${end ? ' hidden' : ''}><button type="button" class="go" data-more="1">다음 줄 보기</button></p>
        ${x.other ? `<details class="other"${end ? '' : ' hidden'}><summary>다른 답이 나왔다면</summary><p>${rich(x.other, false)}</p></details>` : ''}</div>`; }).join('')}
      ${solve.length ? `<p class="tosolve">하루쯤 뒤에 혼자 해 봅니다. ${solve.map((p, n) => `<a class="chip line" href="../solve/#p/${p.id}">먼저 써 보기${solve.length > 1 ? ' ' + (n + 1) : ''} →</a>${SOLVE.isNew(p.id) ? NEW : SOLVE.done(p.id) ? DID : ''}`).join(' ')}</p>` : ''}</section>`;
  }
  function nextLine(b) {
    const w = b.closest('.walk'), li = w.querySelector('li[hidden]');
    if (li) li.hidden = false;
    walked[w.dataset.walk] = Math.max(walked[w.dataset.walk] || 1, w.querySelectorAll('li:not([hidden])').length);
    store.set('mathwords.walk.v1', walked); pushSoon();
    if (w.querySelector('li[hidden]')) return b.scrollIntoView({ block: 'nearest' });
    b.closest('.more').hidden = true;
    markDid('.next h3', true); renderToc();
    const o = w.querySelector('.other');
    if (o) { o.hidden = false; o.querySelector('summary').focus({ preventScroll: true }); o.scrollIntoView({ block: 'nearest' }); }
  }

  /* ── 다시 볼 개념 표시와, 어디가 걸리는지 고르기 ── */
  function markHTML(id) {
    const on = marks.has(id), r = marks.get(id), t = byId[id];
    return `<button type="button" class="mark" data-mark="${id}" aria-pressed="${on}">${on ? '★ 다시 볼 개념에서 빼기' : '☆ 다시 볼 개념으로 표시'}</button>` +
      (on ? `<div class="pickbox"><span>어디가 걸리나요? 고르지 않아도 됩니다.</span><div class="chips">${REASONS.filter(([k]) => k !== 'fig' || t.fig).map(([k, n]) =>
        `<button type="button" class="chip pick" data-reason="${k}" data-for="${id}" aria-pressed="${r === k}">${n}</button>`).join('')}</div></div>` : '');
  }

  /* ── 내 기록: 내보내기와 가져오기 ── */
  const CODE = 'MW1.';
  const plainName = s => s.replace(/\$/g, '').replace(/\{\{(.+?)\/\/(.+?)\}\}/g, '$1/$2').replace(/([\^_])\{([^}]*)\}/g, '$1$2');
  // 메모에 한글이 들어가므로 UTF-8 바이트로 바꾼 뒤에 base64url로 적는다
  const encode = o => {
    let bin = '';
    new TextEncoder().encode(JSON.stringify(o)).forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const decode = c => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0))));
  function recordText() {
    const d = new Date(), two = n => String(n).padStart(2, '0');
    const day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
    const ms = ORDER.filter(t => marks.has(t.id));
    const lines = [`[뜻부터 읽는 수학 개념] 내 기록 · ${day}`, '', `다시 볼 개념 ${ms.length}개`];
    ms.forEach(t => lines.push(`· ${plainName(t.term)} (${unitName[t.u]}) — ${reasonName[marks.get(t.id)] || '까닭은 고르지 않음'}`));
    const ns = ORDER.filter(t => notes.has(t.id));
    lines.push('', `메모 ${ns.length}개`);
    ns.forEach(t => lines.push(`· ${plainName(t.term)} (${unitName[t.u]}): ${notes.get(t.id).trim().replace(/\s*\n\s*/g, ' / ')}`));
    const ws = ORDER.filter(t => missed(t.id));
    lines.push('', `확인 물음 ${qCount('01')} / ${QTOTAL} 풀어 봄 · 처음에 맞은 것 ${qCount('1')}개`, `처음에 틀린 물음이 있는 개념 ${ws.length}개`);
    ws.forEach(t => lines.push(`· ${plainName(t.term)} (${unitName[t.u]}) — ${marks.has(t.id) ? '다시 볼 개념으로 표시함' : '표시하지 않음'}`));
    lines.push('', `열어 본 개념 ${seen.size} / ${TERMS.length}`);
    UNITS.forEach(u => lines.push(`· ${u.name} ${unitTerms[u.id].filter(t => seen.has(t.id)).length} / ${unitTerms[u.id].length}`));
    if (last) lines.push('', `마지막으로 읽던 곳: ${plainName(byId[last].term)} (${unitName[byId[last].u]})`);
    lines.push('', '가져오기 코드(다른 기기로 옮길 때 쓴다. 지우지 않는다):',
      CODE + encode({ v: 1, d: day, m: Object.fromEntries(marks), n: Object.fromEntries(ns.map(t => [t.id, notes.get(t.id).trim()])), s: ORDER.filter(t => seen.has(t.id)).map(t => t.id), l: last, q: quizOut(), ...(WHO ? { w: WHO } : {}) }));
    return lines.join('\n');
  }
  // 지금 기록에 더한다. 지우는 것은 없다.
  function importRecord(text) {
    const m = text.match(/MW1\.([A-Za-z0-9_\-\s]+)/);
    if (!m) return { err: '가져오기 코드(MW1.으로 시작하는 줄)를 찾지 못했습니다. 내보낸 글을 통째로 붙여 넣어 주세요.' };
    let o;
    try { o = decode(m[1].replace(/\s+/g, '')); } catch (e) { o = null; }
    if (!o || o.v !== 1) return { err: '코드를 읽지 못했습니다. 중간에 잘렸을 수 있으니 내보낸 글을 처음부터 끝까지 다시 복사해 주세요.' };
    let nm = 0, ns = 0, nn = 0;
    for (const [id, r] of Object.entries(o.m && typeof o.m === 'object' ? o.m : {})) {
      if (!byId[id]) continue;
      if (!marks.has(id)) { nm++; marks.set(id, ''); }
      if (reasonName[r]) marks.set(id, r);
    }
    for (const id of Array.isArray(o.s) ? o.s : []) if (byId[id] && !seen.has(id)) { seen.add(id); ns++; }
    if (!last && byId[o.l]) { last = o.l; store.set('mathwords.last.v1', last); }
    // 메모는 잃지 않게 합친다.
    for (const [id, txt] of Object.entries(o.n && typeof o.n === 'object' ? o.n : {})) {
      if (!byId[id] || typeof txt !== 'string' || !txt.trim()) continue;
      const mine = (notes.get(id) || '').trim(), theirs = txt.trim();
      if (mine.includes(theirs)) continue;
      // 가져온 글이 여기 글을 이어 쓴 것이면 그것으로 바꾸고, 서로 다른 글이면 아래에 붙인다
      notes.set(id, !mine || theirs.includes(mine) ? theirs : mine + '\n' + theirs);
      nn++;
    }
    // 확인 물음은 여기에 아직 없는 칸만 채운다(처음 고른 결과를 덮어쓰지 않는다).
    let nq = 0;
    for (const [id, r] of Object.entries(o.q && typeof o.q === 'object' ? o.q : {})) {
      const n = quizLen(id);
      if (!byId[id] || !n || typeof r !== 'string') continue;
      const [f, l] = r.split('|'), rec = quiz.get(id) || { f: '-'.repeat(n), l: '-'.repeat(n) };
      const mix = (mine, theirs) => mine.split('').map((c, i) => (c === '-' ? theirs[i] : c)).join('');
      const nf = mix(rec.f, fitQ(f, n));
      nq += nf.split('').filter((c, i) => c !== rec.f[i]).length;
      rec.f = nf; rec.l = mix(rec.l, fitQ(l, n));
      if (/[01]/.test(rec.f)) quiz.set(id, rec);
    }
    saveMarks(); saveNotes(); saveQuiz(); store.set('mathwords.seen.v1', [...seen]);
    pushSoon();
    return { nm, ns, nn, nq };
  }
  function recordHTML() {
    const ms = ORDER.filter(t => marks.has(t.id)), rows = ORDER.filter(t => marks.has(t.id) || notes.has(t.id) || missed(t.id));
    const blind = ORDER.filter(t => missed(t.id) && !marks.has(t.id)).length;
    return `${SYNC && SYNC.state.other ? `<p class="rnote" id="othernote" role="alert">${OTHER}</p>` : ''}<details class="record" data-rec="1"${state.rec ? ' open' : ''}>
      <summary>내 기록${GATE && GATE.label && WHO !== GATE.legacyOwner ? ' · ' + GATE.label : ''}${ms.length ? ` <small>다시 볼 개념 ${ms.length}개</small>` : ''}</summary>
      <div class="rbody">
      <p class="rsum">열어 본 개념 ${seen.size} / ${TERMS.length} · 다시 볼 개념 ${ms.length}개 · 메모 ${notes.size}개 · 확인 물음 ${qCount('01')} / ${QTOTAL}</p>
      ${rows.length ? `<ul class="rlist">${rows.map(t => `<li><button type="button" class="lk" data-read="${t.id}">${rich(t.term, false)}</button><span>${unitName[t.u]}${marks.has(t.id) ? ' · ★' + (marks.get(t.id) ? ' ' + reasonName[marks.get(t.id)] : ' 다시 볼 개념') : ''}${missed(t.id) ? ' · △ 확인 물음에서 처음에 틀림' : ''}</span>${notes.has(t.id) ? `<p class="rmemo">${esc(notes.get(t.id).trim())}</p>` : ''}</li>`).join('')}</ul>` : ''}
      ${blind ? `<p class="rnote">★ 없이 △만 있는 개념이 ${blind}개 있습니다. 안다고 느꼈지만 확인 물음에서 처음에 틀린 곳입니다. 먼저 다시 읽어 볼 만합니다.</p>` : ''}
      <p class="rnote" id="syncline" role="status">${syncLine()}</p>
      <p class="rbtn">${SYNC && SYNC.state.key ? '<button type="button" id="savenow">지금 보관</button>' : ''}<button type="button" id="exp">기록 내보내기</button><button type="button" id="imp">기록 가져오기</button>${SYNC ? `<button type="button" id="conn">${SYNC.state.on ? '자동 보관 끄기' : '자동 보관 켜기'}</button>${SYNC.state.key && !SYNC.state.on ? '<button type="button" id="delkey">보관 링크 지우기</button>' : ''}` : ''}<span id="savemsg" role="status"></span></p>
      <div id="io" hidden></div></div>
    </details>`;
  }
  function showExport() {
    const io = $('#io');
    io.hidden = false;
    io.innerHTML = `<label for="iotext">아래 글을 통째로 보내면 됩니다. 위쪽은 사람이 읽는 요약이고, 맨 끝 줄은 다른 기기에서 가져올 때 쓰는 코드입니다.</label>
      <textarea id="iotext" readonly rows="14"></textarea>
      <p class="rbtn"><button type="button" id="copy">복사</button>${navigator.share ? '<button type="button" id="share">다른 앱으로 보내기</button>' : ''}<span id="iomsg" role="status"></span></p>`;
    $('#iotext').value = recordText();
  }
  function showImport() {
    const io = $('#io');
    io.hidden = false;
    io.innerHTML = `<label for="iotext">내보낸 글을 통째로 붙여 넣으세요. 지금 기록에 더해집니다. 지워지는 것은 없습니다.</label>
      <textarea id="iotext" rows="6"></textarea>
      <p class="rbtn"><button type="button" id="doimp">가져오기</button><span id="iomsg" role="status"></span></p>`;
    $('#iotext').focus();
  }
  async function copyRecord() {
    const ta = $('#iotext'), say = m => { $('#iomsg').textContent = m; };
    try { await navigator.clipboard.writeText(ta.value); return say('복사했습니다.'); } catch (e) { /* 막혀 있으면 옛 방법으로 */ }
    ta.focus(); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* 아래에서 알린다 */ }
    say(ok ? '복사했습니다.' : '복사가 막혀 있습니다. 글을 길게 눌러 모두 선택한 뒤 직접 복사해 주세요.');
  }

  // 메모는 치는 대로 저장한다. 차례의 ✎ 표시는 칸에서 나올 때 고친다.
  document.addEventListener('input', e => {
    const id = e.target.dataset && e.target.dataset.memo;
    if (!id) return;
    const v = e.target.value;
    v.trim() ? notes.set(id, v) : notes.delete(id);
    saveNotes(); touch(id);
    $('#memomsg').textContent = v.trim() ? `저장됨 · ${v.length} / ${NOTE_MAX}` : '';
  });
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.memo) renderToc(); });

  /* ── 개념 읽기: 개념 하나 ── */
  function lessonHTML(id) {
    const t = byId[id], more = MORE[id] || { why: [], ex: [] };
    const list = unitTerms[t.u], k = list.indexOf(t) + 1;
    const i = pos[id], prev = ORDER[i - 1], next = ORDER[i + 1];
    const probs = [...(termProblems[id] || [])];
    const step = (o, cls, lab) => o
      ? `<button type="button" class="${cls}" data-read="${o.id}"><small>${lab}${o.u !== t.u ? ' · ' + unitName[o.u] : ''}</small><span>${rich(o.term, false)}</span></button>`
      : '<span></span>';
    return `<article class="lesson">
      <p class="eyebrow">${unitName[t.u]} · ${k} / ${list.length}</p>
      <h2>${rich(t.term, false)}</h2>
      ${t.sym ? `<p class="sym">${rich(t.sym, false)}</p>` : ''}
      <p class="mean">${rich(t.mean, false)}</p>
      <div class="why">${more.why.map(p => `<p>${rich(p, 'read')}</p>`).join('')}</div>
      ${t.fig ? `<section class="sec"><h3>그림으로 보기</h3>${figureHTML(t.fig, true)}</section>` : ''}
      ${more.ex.length ? `<section class="sec"><h3>숫자로 보기</h3><ul class="ex">${more.ex.map(p => `<li>${rich(p, 'read')}</li>`).join('')}</ul></section>` : ''}
      ${t.trap ? `<section class="sec"><h3>헷갈리기 쉬운 것</h3><p class="trap">${rich(t.trap, false)}</p></section>` : ''}
      <section class="sec inprob"><h3>문제에서는 이렇게 만난다</h3>
        <ul class="phr">${t.phr.map(p => `<li>${rich(p, false)}</li>`).join('')}</ul>
        <p class="todo"><span class="lab">이 말을 보면</span> ${rich(t.todo, false)}</p>
        ${probs.length ? `<p class="chips">${probs.map(n => `<button type="button" class="chip line" data-goto="${n + 1}">예제 ${n + 1}</button>`).join('')}</p>` : ''}
      </section>
      ${quizHTML(id)}
      ${stepsHTML(id)}
      ${t.rel.length ? `<section class="sec"><h3>이어진 개념</h3><p class="chips">${t.rel.filter(r => byId[r]).map(r => `<button type="button" class="chip" data-read="${r}">${rich(byId[r].term, false)}</button>`).join('')}</p></section>` : ''}
      <div class="markrow" id="markbox">${markHTML(id)}</div>
      <div class="memo">
        <label for="memo">내 메모 <small id="memohint">${memoHint()}</small></label>
        <textarea id="memo" data-memo="${id}" rows="2" maxlength="${NOTE_MAX}" placeholder="막힌 곳, 물어볼 것, 내 말로 다시 쓴 뜻">${esc(notes.get(id) || '')}</textarea>
        <span id="memomsg" role="status"></span>
      </div>
      <nav class="pn" aria-label="앞뒤 개념">${step(prev, 'prev', '← 이전')}${step(next, 'next', '다음 →')}</nav>
    </article>`;
  }

  /* ── 개념 읽기: 첫 화면 ── */
  function homeHTML() {
    const start = last || ORDER[0].id;
    const cards = UNITS.map(u => {
      const list = unitTerms[u.id], n = list.filter(t => seen.has(t.id)).length;
      const to = (list.find(t => !seen.has(t.id)) || list[0]).id;
      return `<button type="button" class="ucard" data-read="${to}">
        <strong>${u.name}</strong><span>${u.desc}</span>
        <small>개념 ${list.length}개${n ? ` · ${n}개 열어 봄` : ''}</small></button>`;
    }).join('');
    return `<section class="home">
      <div class="howto">
        <p>위에서부터 하나씩 읽고, 물음에 답한 뒤 「다음」을 누릅니다.<br>막히면 「다시 볼 개념으로 표시」를 누르고 넘어갑니다.</p>
        <p><button type="button" class="go" data-read="${start}">${last ? `이어 읽기: ${rich(byId[start].term, false)}` : '처음부터 읽기'}</button></p>
      </div>
      <h2 class="uh">단원</h2>
      <div class="ucards">${cards}</div>
      ${recordHTML()}
    </section>`;
  }

  /* ── 차례 ── */
  const plainOf = t => (t.term + ' ' + t.sym + ' ' + t.mean + ' ' + t.phr.join(' ')).replace(/[$]|\{\{|\}\}|\/\//g, '').toLowerCase();
  function tocHTML() {
    const q = state.q.trim().toLowerCase(), filtered = q || state.onlyMarked;
    const groups = UNITS.map(u => {
      const rows = unitTerms[u.id].filter(t => (!q || plainOf(t).includes(q)) && (!state.onlyMarked || marks.has(t.id) || missed(t.id)));
      if (!rows.length) return '';
      const open = filtered || state.open.has(u.id);
      return `<details data-u="${u.id}"${open ? ' open' : ''}><summary><span>${u.name}</span><small>${rows.length}</small></summary><ul>${rows.map(t =>
        `<li><button type="button" class="trow${state.cur === t.id ? ' cur' : ''}" data-read="${t.id}"${state.cur === t.id ? ' aria-current="page"' : ''}>
          <span>${marks.has(t.id) ? '<span class="star" aria-label="다시 볼 개념">★</span>' : ''}${rich(t.term, false)}</span>${isNew(t.id) ? NEW : ''}${missed(t.id) ? '<span class="ck" aria-label="확인 물음에서 처음에 틀림">△</span>' : ''}${notes.has(t.id) ? '<span class="ck" aria-label="메모 있음">✎</span>' : ''}${allDone(t.id) ? DID : seen.has(t.id) ? '<span class="ck" aria-label="열어 봄">✓</span>' : ''}</button></li>`).join('')}</ul></details>`;
    }).join('');
    return `<button type="button" class="trow homerow${state.cur ? '' : ' cur'}" data-home="1">첫 화면</button>` +
      (groups || `<p class="empty">${state.onlyMarked && !q ? '표시한 개념이 없습니다. 「다시 볼 개념으로 표시」를 누른 개념과, 확인 물음에서 처음에 틀린 개념이 여기에 모입니다.' : '찾는 말이 없습니다. 다른 말로 찾아보세요.'}</p>`);
  }
  function renderToc() {
    $('#toc').innerHTML = tocHTML();
    $('#only').setAttribute('aria-pressed', state.onlyMarked);
  }
  document.addEventListener('toggle', e => {
    if (e.target.dataset && e.target.dataset.rec) { state.rec = e.target.open; return; }
    const u = e.target.dataset && e.target.dataset.u;
    if (!u || state.q.trim() || state.onlyMarked) return;
    e.target.open ? state.open.add(u) : state.open.delete(u);
  }, true);

  /* ── 문제에서 보기 ── */
  function problemsHTML() {
    const list = PROBLEMS.map((p, i) => ({ p, i })).filter(({ p }) => state.unit === 'all' || p.u === state.unit);
    const note = `<p class="note">개념을 읽은 다음에 보는 곳입니다. 형광펜으로 칠한 말을 누르면 그 개념이 짧게 열립니다. 수능 2·3점 꼴로 새로 만든 예제입니다.</p>`;
    if (!list.length) return note + `<p class="empty">이 단원에는 아직 예제가 없습니다.</p>`;
    return note + list.map(({ p, i }) => {
      const piece = p.piece ? `<div class="piece">${math('f(x)=')}<span class="brace">${p.piece.map(r => `<span>${rich(r[0])}</span><span>${rich(r[1])}</span>`).join('')}</span></div>` : '';
      const table = p.table ? `<div class="twrap"><table class="ptab"><thead><tr>${p.table.head.map(h => `<th>${rich(h)}</th>`).join('')}</tr></thead><tbody>${p.table.rows.map(r => `<tr>${r.map((c, k) => k ? `<td>${rich(c)}</td>` : `<th>${rich(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
      return `<article class="prob" id="q${i + 1}">
        <header><span class="no">예제 ${i + 1}</span><span class="tag">${unitName[p.u]}</span><span class="tag ghost">${p.pts}점 꼴</span></header>
        ${piece}<p class="ptext">${rich(p.text)}</p>
        ${p.fig ? figureHTML(p.fig, false) : ''}${table}
        <details><summary>이렇게 읽는다</summary><ol>${p.read.map(r => `<li>${rich(r)}</li>`).join('')}</ol><p class="ans"><span class="lab">답</span> ${rich(p.ans)}</p></details>
      </article>`;
    }).join('');
  }
  // 문제 옆에 열리는 짧은 설명
  function cardHTML(id) {
    const t = byId[id];
    if (!t) return `<div class="hello"><h2>형광펜 낱말을 눌러 보세요</h2><p>문제에서 칠해진 말을 누르면 여기에 그 개념의 뜻과, 문제에서 보았을 때 할 일이 짧게 나옵니다.</p></div>`;
    return `<div class="card">
      <p class="eyebrow">${unitName[t.u]}</p>
      <h2>${rich(t.term, false)}</h2>
      ${t.sym ? `<p class="sym">${rich(t.sym, false)}</p>` : ''}
      <p class="mean">${rich(t.mean, false)}</p>
      ${t.fig ? figureHTML(t.fig, true) : ''}
      <h3>이 말을 보면</h3>
      <p class="todo">${rich(t.todo, false)}</p>
      ${t.trap ? `<h3>헷갈리기 쉬운 것</h3><p class="trap">${rich(t.trap, false)}</p>` : ''}
      <p class="markrow"><button type="button" class="go" data-read="${id}">풀어 쓴 설명 읽기 →</button></p>
      ${t.rel.length ? `<h3>이어진 개념</h3><p class="chips">${t.rel.filter(r => byId[r]).map(r => `<button type="button" class="chip" data-term="${r}">${rich(byId[r].term, false)}</button>`).join('')}</p>` : ''}
    </div>`;
  }

  /* ── 그리기 ── */
  function render(scroll) {
    const read = state.view === 'read';
    document.body.dataset.view = state.view;
    document.body.classList.toggle('reading', read && !!byId[state.cur]);      // 개념을 읽는 동안에는 위쪽을 한 줄로 줄인다
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-selected', b.dataset.view === state.view));
    $('#units').hidden = read;
    $('#readbar').hidden = !read;
    $('#tocbox').hidden = !read;
    $('#card').hidden = read;
    if (read) {
      const t = byId[state.cur];
      if (t) {
        if (!seen.has(t.id)) { seen.add(t.id); store.set('mathwords.seen.v1', [...seen]); pushSoon(); }
        if (last !== t.id) { last = t.id; lastAt = Date.now(); store.set('mathwords.last.v1', last); store.set('mathwords.lastat.v1', lastAt); pushSoon(); }
        state.open.add(t.u);
      }
      $('#view').innerHTML = t ? lessonHTML(t.id) : homeHTML();
      const i = t ? pos[t.id] : -1;
      $('#where').textContent = t ? `${unitName[t.u]} · ${unitTerms[t.u].indexOf(t) + 1} / ${unitTerms[t.u].length}` : '첫 화면';
      $('#prev').disabled = i <= 0;
      $('#next').disabled = i === ORDER.length - 1;
      $('#prev').dataset.read = i > 0 ? ORDER[i - 1].id : '';
      $('#next').dataset.read = i < 0 ? (last || ORDER[0].id) : (ORDER[i + 1] ? ORDER[i + 1].id : '');
      $('#count').textContent = `${TERMS.length}개 가운데 ${seen.size}개 열어 봄`;
      renderToc();
      const row = $('#toc .trow.cur'), box = $('#panelbody');
      if (row && t) {
        const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
        if (top < box.scrollTop + 60 || top > box.scrollTop + box.clientHeight - 60) box.scrollTop = Math.max(0, top - box.clientHeight / 2);
      }
    } else {
      $('#view').innerHTML = problemsHTML();
      document.querySelectorAll('[data-unit]').forEach(b => b.setAttribute('aria-pressed', b.dataset.unit === state.unit));
      $('#count').textContent = `예제 ${PROBLEMS.length}개`;
      $('#card').innerHTML = cardHTML(state.card);
      markCurrent();
    }
    if (scroll) {
      const y = $('.cols').getBoundingClientRect().top + window.scrollY - $('.nav').offsetHeight - 8;
      if (window.scrollY > y) window.scrollTo(0, y);
    }
    if (!read && pendingProblem) {
      const el = document.getElementById('q' + pendingProblem);
      pendingProblem = null;
      if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
    }
  }
  function markCurrent() {
    document.querySelectorAll('#view .tm').forEach(b => b.classList.toggle('cur', b.dataset.term === state.card));
  }
  function openCard(id) {
    state.card = id;
    $('#card').innerHTML = cardHTML(id);
    $('#panelbody').scrollTop = 0;
    openSheet();
    markCurrent();
  }
  const openSheet = () => { document.body.classList.add('sheet'); $('#close').focus({ preventScroll: true }); };
  const closeSheet = () => document.body.classList.remove('sheet');

  /* ── 길: #c/낱말id 는 개념 하나, #problems 는 예제, 그 밖은 첫 화면 ── */
  let routeNow = null;
  function applyRoute(h) {
    routeNow = h;
    for (const key in picked) delete picked[key];
    redo.clear();
    const m = h.match(/^c\/(\w+)$/);
    if (h === 'problems') state.view = 'problems';
    else { state.view = 'read'; state.cur = m && byId[m[1]] ? m[1] : null; }
    closeSheet();
    render(true);
  }
  function go(h) {
    applyRoute(h);
    try { if (location.hash.slice(1) !== h) location.hash = h; } catch (e) { /* 주소를 못 바꿔도 화면은 바뀐다 */ }
  }
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== routeNow) applyRoute(h); });

  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) { if (e.target.id === 'scrim') closeSheet(); return; }
    if (b.dataset.read) return go('c/' + b.dataset.read);
    if (b.dataset.home) return go('');
    if (b.dataset.term) return openCard(b.dataset.term);
    if (b.dataset.view) {
      if (b.dataset.view === 'problems') return go('problems');
      return go(state.view === 'problems' && last ? 'c/' + last : '');
    }
    if (b.dataset.unit) { state.unit = b.dataset.unit; return render(false); }
    if (b.id === 'only') { state.onlyMarked = !state.onlyMarked; return renderToc(); }
    if (b.id === 'opentoc') return openSheet();
    if (b.id === 'close') return closeSheet();
    if (b.dataset.ans) return answer(b);
    if (b.dataset.more) return nextLine(b);
    if (b.dataset.redo) {
      const id = b.closest('[data-quiz]').dataset.quiz;
      redo.add(id); for (let k = 0; k < quizLen(id); k++) delete picked[id + ':' + k];
      b.closest('[data-quiz]').outerHTML = quizHTML(id);
      return $('#view .qopt').focus({ preventScroll: true });
    }
    if (b.dataset.mark) {
      const id = b.dataset.mark;
      marks.has(id) ? marks.delete(id) : marks.set(id, '');
      saveMarks(); touch(id);
      $('#markbox').innerHTML = markHTML(id);
      $('#markbox .mark').focus({ preventScroll: true });
      return renderToc();
    }
    if (b.dataset.reason) {
      const id = b.dataset.for, k = b.dataset.reason;
      marks.set(id, marks.get(id) === k ? '' : k);
      saveMarks(); touch(id);
      $('#markbox').innerHTML = markHTML(id);
      const again = $(`#markbox [data-reason="${k}"]`);
      if (again) again.focus({ preventScroll: true });
      return;
    }
    if (b.id === 'conn') {
      if (SYNC.state.key) {      // 열쇠가 있으면 누르는 대로 켜고 끈다
        const on = !SYNC.state.on;
        if (!on) { clearTimeout(pushTimer); pushTimer = null; }
        SYNC.auto(on);
        $('#savemsg').textContent = on ? '자동 보관을 켰습니다.' : '자동 보관을 껐습니다.';
        $('#conn').focus({ preventScroll: true });
        return;
      }
      const io = $('#io');
      io.hidden = false;
      io.innerHTML = `<label for="iotext">받은 보관 링크를 통째로 붙여 넣으세요. 켜면 이 브라우저의 기록이 자동으로 보관되고, 다른 기기에서 쓴 기록과 합쳐집니다.</label>
      <textarea id="iotext" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
      <p class="rbtn"><button type="button" id="doconn">켜기</button><span id="iomsg" role="status"></span></p>`;
      $('#iotext').focus();
      return;
    }
    if (b.id === 'delkey') {
      SYNC.forget();
      $('#savemsg').textContent = '이 기기에서 보관 링크를 지웠습니다. 기록은 그대로 있습니다. 다시 켜려면 받은 링크로 들어오면 됩니다.';
      return;
    }
    if (b.id === 'doconn') {
      SYNC.connect($('#iotext').value).then(ok => {
        if (!ok) { const m = $('#iomsg'); if (m) m.textContent = SYNC.state.other ? OTHER : '링크가 온전하지 않거나 이 브라우저에 넣어 둘 수 없습니다. 끝까지 복사했는지 확인해 주세요.'; return; }
        render(false);      // 붙여 넣는 칸에 커서가 남아 있어도 단추와 안내를 바로 고친다. 맞추기는 켜질 때 저절로 시작한다
      });
      return;
    }
    if (b.id === 'savenow') {
      $('#savemsg').textContent = '보관하는 중입니다.';
      syncNow().then(() => { const el = $('#savemsg'); if (el) el.textContent = SYNC.state.ok ? '보관했습니다.' : '지금은 보관함에 닿지 않습니다. 기록은 이 브라우저에 남아 있고, 닿으면 자동으로 보관합니다.'; });
      return;
    }
    if (b.id === 'exp') return showExport();
    if (b.id === 'imp') return showImport();
    if (b.id === 'copy') return copyRecord();
    if (b.id === 'share') { navigator.share({ text: $('#iotext').value }).catch(() => { /* 닫았을 뿐 */ }); return; }
    if (b.id === 'doimp') {
      const r = importRecord($('#iotext').value);
      if (r.err) { $('#iomsg').textContent = r.err; return; }
      render(false);
      const io = $('#io');
      io.hidden = false;
      io.innerHTML = `<p role="status">가져왔습니다. 다시 볼 개념 ${r.nm}개, 메모 ${r.nn}개, 확인 물음 ${r.nq}개, 열어 본 개념 ${r.ns}개가 더해졌습니다.</p>`;
      return;
    }
    if (b.dataset.goto) { pendingProblem = b.dataset.goto; state.unit = 'all'; return go('problems'); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return closeSheet();
    if (state.view !== 'read' || !state.cur || e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const i = pos[state.cur];
    if (e.key === 'ArrowRight' && ORDER[i + 1]) go('c/' + ORDER[i + 1].id);
    if (e.key === 'ArrowLeft' && ORDER[i - 1]) go('c/' + ORDER[i - 1].id);
  });
  $('#q').addEventListener('input', e => { state.q = e.target.value; renderToc(); });

  $('#units').innerHTML = `<button type="button" class="u" data-unit="all">모두</button>` + UNITS.map(u => `<button type="button" class="u" data-unit="${u.id}">${u.name}</button>`).join('');
  applyRoute(location.hash.slice(1));
  if (SOLVE) { SOLVE.watchNew(); SOLVE.watch(redraw); }
  if (SYNC) SYNC.ready.then(() => { if (SYNC.state.on) syncNow(); });
})();
