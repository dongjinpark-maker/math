/* 먼저 써 보기. 문제만 먼저 보이고, 종이에 쓴 다음에 한 단계씩 열어 견준다.
   다음 단계의 물음은 그 자체로 도움말이 되므로, 앞 단계를 고른 뒤에야 보인다. 목록과 기록은 ../assets/solvelog.js 에 있다. */
(function () {
  const GATE = window.MathGate || null;
  if (GATE && !GATE.id) return;            // 번호를 넣으면 페이지가 다시 열린다
  const WHO = GATE ? GATE.id : '', LOG = window.SolveLog, { esc, rich, figure } = window.Draw;
  const LIST = LOG.LIST.filter(p => window.SOLVE[p.id]), byId = Object.fromEntries(LIST.map(p => [p.id, p]));
  const view = document.getElementById('view');
  const SAID = { '2': '같은 뜻을 썼다', '1': '다르게 썼다', '0': '못 썼다' }, CHOICE = ['2', '1', '0'];
  let cur = null, ended = false;           // ended: 이 문제를 이번에 끝까지 견주었다(방금 본 풀이가 머리에 남아 있다)
  const shown = new Set();                 // 지금 열려 있는 단계

  /* ── 보관함과 맞추기 ── */
  const SYNC = WHO && window.MathSync ? window.MathSync : null;
  const lookNew = LOG.watchNew(() => !!cur);      // 문제를 쓰는 중에는 알리지 않고, 목록으로 돌아왔을 때 본다
  let timer = null, running = null, more = false;
  const soon = () => { if (!SYNC || !SYNC.state.on) return; clearTimeout(timer); timer = setTimeout(syncNow, 3000); };
  const canon = o => JSON.stringify(Object.keys(o || {}).sort().map(id => [id, ['f', 'l', 'o', 't', 'c'].map(k => o[id][k])]));
  async function once() {
    clearTimeout(timer); timer = null;
    for (let n = 0; n < 3; n++) {
      const far = await SYNC.pull('solve');
      if (!SYNC.state.ok) return;
      if (LOG.merge(far)) render();
      if (far && canon(far.r) === canon(LOG.doc().r)) return;
      if (!far && !Object.keys(LOG.doc().r).length) return;      // 올릴 것이 없다
      if (await SYNC.push('solve', LOG.doc()) !== 'stale') return;
    }
  }
  function syncNow() {
    if (!SYNC || !SYNC.state.on) return Promise.resolve();
    if (running) { more = true; return running; }
    running = (async () => { do { more = false; await once(); } while (more && SYNC.state.ok); })().finally(() => { running = null; if (!cur) render(); });
    return running;
  }
  if (SYNC) {
    const leave = () => { if (!timer || running) return; clearTimeout(timer); timer = null; SYNC.push('solve', LOG.doc(), true).then(r => { if (r !== 'ok') soon(); }); };
    addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); });
  }
  /* ── 목록 ── */
  // 기록은 첫 글자가 시작할 때, 그다음 넷이 단계다
  const which = (r, id, v) => [...r.slice(1)].map((ch, k) => ch === v ? `「${window.SOLVE[id].steps[k].name}」` : '').filter(Boolean).join(', ');
  const parts = (r, id) => { const d = which(r, id, '1'), n = which(r, id, '0'); return [r[0] === '0' && '막혀서 물음을 봄', d && `다르게 쓴 단계 ${d}`, n && `못 쓴 단계 ${n}`, !d && !n && '네 단계 모두 같은 뜻을 씀'].filter(Boolean).join(' · '); };
  function stateText(id) {
    const r = LOG.get(id);
    if (!r) return '';
    return LOG.done(id) ? `${r.c}번 씀 · ${parts(r.l, id)}` : r.c > 1 ? '다시 쓰는 중' : '이어서 쓰기';
  }
  function listHTML() {
    const units = [...new Set(LIST.map(p => p.unit))];
    return `<section class="how">
        <p>문제를 많이 푸는 곳이 아니라, 읽은 뜻을 내 손으로 적어 보는 곳입니다. 뜻이 아직 흐리면 개념을 먼저 다시 읽습니다. 개념 설명을 덮고 종이에 먼저 씁니다. 「따라가기」를 읽고 하루쯤 지난 뒤가 가장 좋습니다. 같은 날 하려면 다른 개념을 두세 개 본 다음에 합니다.</p>
        <ol><li>문제를 열고, 답이 나오기 전에 쓴 식까지 종이에 남깁니다.</li>
        <li>다 썼거나 막히면 한 단계씩 열어 견줍니다.</li>
        <li>단계마다 같은 뜻을 썼는지, 다르게 썼는지, 못 썼는지 고릅니다. 점수는 매기지 않습니다.</li></ol>
      </section>
      ${units.map(u => `<section><h2 class="unit">${esc(u)}</h2><ul class="list">${LIST.filter(p => p.unit === u).map(p => {
        const st = stateText(p.id);
        return `<li><a class="item" href="#p/${p.id}"><span class="nm">${esc(p.name)}</span>${LOG.isNew(p.id) ? '<span class="new">새 문제</span>' : ''}${st ? `<small>${st}</small>` : ''}</a>
          ${LOG.hasRead(p.concept) ? '' : `<p class="first">아직 열어 보지 않은 개념입니다. <a href="../concepts/#c/${p.concept}">개념 먼저 읽기</a></p>`}</li>`;
      }).join('')}</ul></section>`).join('')}
      <p class="foot">${GATE && GATE.label && WHO !== GATE.legacyOwner ? `지금 ${esc(GATE.label)} 칸입니다. ` : ''}문제를 연 때와 고른 것이 기록에 남습니다.${SYNC && SYNC.state.on ? ' 기록은 자동으로 보관되고, 이 자료를 고치는 데 쓰입니다.' : ' 기록은 이 브라우저에만 있습니다.'}</p>`;
  }

  /* ── 문제 하나 ── */
  // locked: 지난번에 끝까지 견준 것이다. 풀이는 다시 볼 수 있지만 고른 것은 바꾸지 못한다(바꾸려면 처음부터 다시 쓴다)
  function stepHTML(q, k, said, locked) {
    const x = q.steps[k], on = shown.has(k), last = k === q.steps.length - 1;
    return `<li data-k="${k}"><p class="sh"><strong>${k + 1}. ${esc(x.name)}</strong> <span>${esc(x.ask)}</span></p>
      ${on ? `<div class="body"><p>${rich(x.text)}</p>${x.fig ? figure(x.fig, true) : ''}</div>` : ''}
      <div class="row">${on && locked ? `<span class="said">${SAID[said]}</span>` : on ? CHOICE.map(v => `<button type="button" class="pick" data-say="${v}" aria-pressed="${said === v}">${SAID[v]}</button>`).join('')
        : `<button type="button" class="line" data-show="${k}">${said === '-' ? '열어서 견주기' : '다시 보기'}</button>${said === '-' ? '' : `<span class="said">${SAID[said]}</span>`}`}</div>
      ${on && last && q.other ? `<div class="other"><p><strong>다른 답이 나왔을 때</strong> ${rich(q.other)}</p></div>` : ''}</li>`;
  }
  function endHTML(p, r) {
    const d = which(r.l, p.id, '1'), n = which(r.l, p.id, '0'), alone = r.l[0] === '2';
    const say = !d && !n
      ? [alone ? '네 단계 모두 같은 뜻으로 썼습니다. 다음 개념으로 넘어가도 좋습니다.' : '처음에는 막혔지만 네 단계 모두 같은 뜻으로 썼습니다. 하루쯤 뒤에는 물음을 보지 않고 처음부터 써 봅니다.']
      : [d && `${d} 단계는 다르게 썼습니다. 어디가 달랐는지 종이에 표시해 둡니다.`, n && `${n} 단계는 못 썼습니다. 풀이를 덮고 그 줄만 다시 써 봅니다.`, '하루쯤 뒤에 이 문제를 처음부터 다시 씁니다.'].filter(Boolean);
    return `<div class="end" role="status">${say.map(t => `<p>${t}</p>`).join('')}
      ${r.c > 1 ? `<p class="mut">첫 번째에는: ${parts(r.f, p.id)}</p>` : ''}
      <div class="row">${ended ? '' : '<button type="button" class="go" id="again">처음부터 다시 쓰기</button>'}<a class="line" href="#">문제 목록</a></div></div>`;      // 방금 본 풀이를 옮겨 쓰지 않게, 마친 그 화면에는 다시 쓰기를 두지 않는다
  }
  function problemHTML(p) {
    const q = window.SOLVE[p.id], r = LOG.get(p.id) || { f: '-----', l: '-----', c: 1 };
    const said = r.l.slice(1), upto = said.indexOf('-'), last = upto < 0 ? q.steps.length - 1 : upto;      // 아직 고르지 않은 첫 단계까지만 보인다
    return `<article class="prob">
      <p class="eyebrow">${esc(p.unit)} · ${esc(p.name)}</p>
      <p class="qt">${rich(q.text)}</p>
      ${q.fig ? figure(q.fig, false) : ''}
      ${r.l[0] === '-' ? `<p class="note">종이에 먼저 풀어 봅니다. 기호가 무엇을 묻는지 한 줄 적고, 답이 나오기 전에 쓴 식도 남겨 둡니다. 막히면 거기까지만 써도 됩니다.</p>
        <p class="row"><button type="button" class="go" data-begin="2">다 썼다</button><button type="button" class="line" data-begin="0">막혔다</button></p>
        <p class="note">어느 쪽을 눌러도 한 단계씩 견주어 봅니다.</p>`
      : `<p class="note">단계를 열어, 그 단계의 물음을 보기 전에 종이에 써 둔 것과 견줍니다. 말이나 푸는 방법이 달라도 뜻이 같으면 「같은 뜻을 썼다」, 썼지만 뜻이나 값이 다르면 「다르게 썼다」, 비어 있거나 쓰다가 멈췄으면 「못 썼다」입니다. 그 단계의 물음이나 풀이를 보고 고친 것은 넣지 않습니다.${r.l[0] === '0' ? ' 열어 본 단계에서 길이 보이면, 고르기 전에 종이에 이어서 씁니다.' : ''}</p>
        <ol class="steps">${q.steps.slice(0, last + 1).map((_, k) => stepHTML(q, k, said[k], upto < 0 && !ended)).join('')}</ol>${upto < 0 ? endHTML(p, r) : ''}`}
      <p class="back"><a href="../concepts/#c/${p.concept}">「${esc(p.name)}」 개념 다시 읽기</a></p>
    </article>`;
  }

  function render() {
    view.innerHTML = cur ? problemHTML(cur) : listHTML();
    document.title = cur ? `${cur.name} · 먼저 써 보기` : '먼저 써 보기';
  }
  function route() {
    const m = location.hash.match(/^#p\/([\w-]+)$/);
    cur = (m && byId[m[1]]) || null; ended = false; shown.clear();
    if (cur && LOG.start(cur.id)) soon();       // 연 때부터 「새 문제」 표시가 사라진다
    render(); scrollTo(0, 0);
    if (!cur) lookNew();
  }
  const focus = s => { const el = view.querySelector(s); if (el) el.focus({ preventScroll: true }); };
  view.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !cur) return;
    if (b.dataset.begin) { LOG.mark(cur.id, 0, b.dataset.begin); soon(); render(); return focus('[data-show]'); }
    if (b.id === 'again') { LOG.again(cur.id); soon(); ended = false; shown.clear(); render(); scrollTo(0, 0); return focus('[data-begin]'); }
    if (b.dataset.show) { shown.add(+b.dataset.show); render(); return focus(`[data-k="${b.dataset.show}"] .pick`); }
    if (b.dataset.say) {
      const k = +b.closest('li').dataset.k, was = LOG.done(cur.id);
      LOG.mark(cur.id, k + 1, b.dataset.say); soon();
      if (!was && LOG.done(cur.id)) ended = true;
      render(); focus(`[data-k="${k}"] [data-say="${b.dataset.say}"]`);
    }
  });
  addEventListener('hashchange', route);
  route();
  LOG.watch(() => { if (!cur) render(); });
  if (SYNC) SYNC.ready.then(() => syncNow());
})();
