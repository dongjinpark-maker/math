/* 수식 표기와 그림. 표기법: $수식$, 분수 {{a//b}}, 위첨자 ^, 아래첨자 _ (두 글자 넘으면 중괄호), lim_{x→1}.
   MATH와 PLOT 자리는 concepts/app.js, concepts/figs.js의 것과 글자까지 같다. 한쪽을 고치면 다른 쪽도 똑같이 고친다.
   폴더 하나만 떼어도 돌게 하려고 따로 둔다. */
(function () {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* MATH */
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
  /* MATH 끝 */
  const rich = src => src.split('$').map((seg, i) => i % 2 ? math(seg)
    : esc(seg).replace(/\{\{(.+?)\/\/(.+?)\}\}/g, (_, a, b) => math(`{{${a}//${b}}}`))).join('');

  let uid = 0;
  const r2 = v => { const s = (Math.round(v * 100) / 100).toString(); return s.replace('-', '−'); };
  /* PLOT */
  function plot(o) {
    const W = o.w || 320, H = o.h || 200;
    const m = Object.assign({ l: 30, r: 14, t: 12, b: 24 }, o.m || {});
    const [x0, x1] = o.x, [y0, y1] = o.y;
    const sx = x => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r);
    const sy = y => H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b);
    const id = 'c' + (++uid);
    const out = [];
    out.push(`<defs><clipPath id="${id}"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath></defs>`);

    (o.areas || []).forEach(a => {
      const N = 60, [p, q] = a.d, g = a.g || (() => 0);
      if (q - p < 1e-9) return;
      let d = '';
      for (let i = 0; i <= N; i++) { const x = p + (q - p) * i / N; d += (i ? 'L' : 'M') + sx(x).toFixed(1) + ' ' + sy(a.f(x)).toFixed(1); }
      for (let i = N; i >= 0; i--) { const x = p + (q - p) * i / N; d += 'L' + sx(x).toFixed(1) + ' ' + sy(g(x)).toFixed(1); }
      out.push(`<path d="${d}Z" class="${a.cls || 'sh'}" clip-path="url(#${id})"/>`);
    });
    (o.rects || []).forEach(r => {
      const xa = sx(r.x), xb = sx(r.x + r.w), ya = sy(Math.max(r.y, 0)), yb = sy(Math.min(r.y, 0));
      out.push(`<rect x="${xa.toFixed(1)}" y="${ya.toFixed(1)}" width="${(xb - xa).toFixed(1)}" height="${(yb - ya).toFixed(1)}" class="${r.cls || 'bar'}"/>`);
    });

    // 축
    const ax = (y0 <= 0 && y1 >= 0) ? sy(0) : sy(y0);
    const ay = (x0 <= 0 && x1 >= 0) ? sx(0) : sx(x0);
    out.push(`<line x1="${m.l}" y1="${ax}" x2="${W - m.r}" y2="${ax}" class="ax"/>`);
    if (!o.noY) out.push(`<line x1="${ay}" y1="${m.t}" x2="${ay}" y2="${H - m.b}" class="ax"/>`);
    out.push(`<text x="${W - m.r + 2}" y="${ax + 4}" class="ft al">${o.xl || 'x'}</text>`);
    if (!o.noY) out.push(`<text x="${ay}" y="${m.t - 2}" class="ft am">${o.yl || 'y'}</text>`);
    (o.xt || []).forEach(([v, lab]) => {
      out.push(`<line x1="${sx(v)}" y1="${ax - 3}" x2="${sx(v)}" y2="${ax + 3}" class="ax"/>`);
      out.push(`<text x="${sx(v)}" y="${ax + 15}" class="ft am">${lab === undefined ? r2(v) : lab}</text>`);
    });
    (o.yt || []).forEach(([v, lab]) => {
      out.push(`<line x1="${ay - 3}" y1="${sy(v)}" x2="${ay + 3}" y2="${sy(v)}" class="ax"/>`);
      out.push(`<text x="${ay - 6}" y="${sy(v) + 4}" class="ft ae">${lab === undefined ? r2(v) : lab}</text>`);
    });

    (o.segs || []).forEach(s => {
      out.push(`<line x1="${sx(s.x1).toFixed(1)}" y1="${sy(s.y1).toFixed(1)}" x2="${sx(s.x2).toFixed(1)}" y2="${sy(s.y2).toFixed(1)}" class="${s.cls || 'dash'}" clip-path="url(#${id})"/>`);
    });
    (o.curves || []).forEach(c => {
      const [p, q] = c.d || o.x, N = c.n || 140;
      let d = '', pen = false;
      for (let i = 0; i <= N; i++) {
        const x = p + (q - p) * i / N, y = c.f(x);
        if (!isFinite(y) || y > y1 + (y1 - y0) || y < y0 - (y1 - y0)) { pen = false; continue; }
        d += (pen ? 'L' : 'M') + sx(x).toFixed(1) + ' ' + sy(y).toFixed(1); pen = true;
      }
      out.push(`<path d="${d}" class="${c.cls || 'c1'}" clip-path="url(#${id})"/>`);
    });
    (o.pts || []).forEach(p => {
      out.push(`<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${p.r || 4}" class="${p.open ? 'po' : (p.cls || 'pt')}"/>`);
      if (p.lab) out.push(`<text x="${(sx(p.x) + (p.dx === undefined ? 7 : p.dx)).toFixed(1)}" y="${(sy(p.y) + (p.dy === undefined ? -7 : p.dy)).toFixed(1)}" class="ft ${p.a || 'al'}">${p.lab}</text>`);
    });
    (o.texts || []).forEach(t => {
      out.push(`<text x="${sx(t.x).toFixed(1)}" y="${sy(t.y).toFixed(1)}" class="ft ${t.a || 'al'} ${t.cls || ''}">${t.t}</text>`);
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="fig" role="img" aria-label="${o.alt || '그래프'}">${out.join('')}</svg>`;
  }
  /* PLOT 끝 */
  const FIG = {};
  FIG.stdraw = {
    draw() {
      return {
        svg: plot({ x: [-1.2, 4.2], y: [-1, 8.6], h: 220, curves: [{ f: x => 2 * x + 1 }],
          pts: [{ x: 2, y: 5, open: true }, { x: 2, y: 7 }],
          segs: [{ x1: 2, y1: 0, x2: 2, y2: 7 }, { x1: 0, y1: 5, x2: 2, y2: 5 }, { x1: 0, y1: 7, x2: 2, y2: 7 }],
          xt: [[2]], yt: [[5], [7]], alt: '직선 y = 2x + 1에서 점 (2, 5)만 빈 점이고, 점 (2, 7)에 속이 찬 점이 있다.' }),
        cap: '직선은 높이 5의 빈 점으로 다가가고, 속이 찬 점은 높이 7에 있다.'
      };
    }
  };
  FIG.stmiddle = {
    draw() {
      return {
        svg: plot({ x: [-3, 3], y: [-0.7, 5], h: 220, curves: [{ f: x => x + 4, d: [-3, -1] }, { f: x => 3.5 + x - x * x / 2, d: [-1, 1] }, { f: x => x, d: [1, 3] }],
          pts: [{ x: -1, y: 3 }, { x: -1, y: 2, open: true }, { x: 1, y: 4 }, { x: 1, y: 1, open: true }],
          segs: [{ x1: -1, y1: 0, x2: -1, y2: 3 }, { x1: 1, y1: 0, x2: 1, y2: 4 }, { x1: -1, y1: 3, x2: 0, y2: 3 }, { x1: -1, y1: 2, x2: 0, y2: 2 }, { x1: 0, y1: 4, x2: 1, y2: 4 }, { x1: 0, y1: 1, x2: 1, y2: 1 }],
          xt: [[-1], [1]], yt: [[1], [2, ''], [3, ''], [4]], texts: [{ x: 0.12, y: 1.88, t: '2' }, { x: 0.12, y: 2.88, t: '3' }], alt: '함수 y = f(x)의 그래프. 왼쪽 선은 속이 찬 점 (-1, 3)에서 끝난다. 가운데 선은 빈 점 (-1, 2)에서 속이 찬 점 (1, 4)까지다. 오른쪽 선은 빈 점 (1, 1)에서 시작한다.' }),
        cap: '가운데 선은 빈 점 (-1, 2)에서 속이 찬 점 (1, 4)까지다.'
      };
    }
  };
  FIG.stbreaks = {
    draw() {
      return {
        svg: plot({ x: [-4, 5], y: [-0.7, 4.4], h: 210, curves: [{ f: x => 0.8 - (x + 2), d: [-4, -2] }, { f: x => 3.05 - (x + 0.5) * (x + 0.5), d: [-2, 1] }, { f: x => 2.4 - 0.8 * (x - 1), d: [1, 3] }, { f: x => 0.8 + 1.3 * (x - 3), d: [3, 5] }],
          pts: [{ x: 1, y: 0.8 }, { x: 1, y: 2.4, open: true }],
          segs: [{ x1: -2, y1: 0, x2: -2, y2: 0.8 }, { x1: 1, y1: 0, x2: 1, y2: 2.4 }, { x1: 3, y1: 0, x2: 3, y2: 0.8 }],
          xt: [[-2], [1], [3]], texts: [{ x: -0.12, y: -0.5, t: 'O', a: 'ae' }], alt: '함수 y = f(x)의 그래프. x = -2에서 뾰족하게 꺾이고, 둥글게 올라갔다 내려와 x = 1에서 끊긴다. 새로 시작한 선은 x = 3에서 뾰족하게 꺾여 올라간다.' }),
        cap: 'x = -2와 x = 3에서 꺾이고, x = 1에서 끊긴다.'
      };
    }
  };
  FIG.stfprime = {
    draw() {
      return {
        svg: plot({ x: [-2.6, 4.6], y: [-3.4, 5], h: 220, curves: [{ f: x => -(x + 1) * (x - 3) }], pts: [{ x: -1, y: 0 }, { x: 3, y: 0 }],
          segs: [{ x1: 1, y1: 0, x2: 1, y2: 4 }], xt: [[-1, ''], [1], [3, '']], texts: [{ x: 2.35, y: 3.4, t: 'y = f′(x)' }, { x: -0.86, y: -0.72, t: '−1' }, { x: 2.86, y: -0.72, t: '3', a: 'ae' }], alt: '도함수 y = f′(x)의 그래프. 위로 볼록한 포물선이고 x = -1과 x = 3에서 x축을 지난다. 꼭대기는 x = 1에 있다.' }),
        cap: 'x = -1에서 아래에서 위로, x = 3에서 위에서 아래로 x축을 지난다.'
      };
    }
  };
  FIG.stquartic = {
    draw() {
      return {
        svg: plot({ x: [-1.1, 3.1], y: [-18, 13], h: 220, curves: [{ f: x => 3 * x * x * x * x - 8 * x * x * x + 1 }], pts: [{ x: 0, y: 1 }, { x: 2, y: -15 }],
          segs: [{ x1: 2, y1: 0, x2: 2, y2: -15 }], xt: [[2, '']], texts: [{ x: 2, y: 1, t: '2', a: 'am' }, { x: -0.06, y: -2.6, t: 'O', a: 'ae' }], alt: '곡선은 왼쪽 위에서 내려와 x = 0에서 잠깐 평평해졌다가 계속 내려가고, x = 2에서 돌아 올라간다.' }),
        cap: 'x = 0에서는 잠깐 평평해졌다가 계속 내려가고, x = 2에서만 내리다가 오른다.'
      };
    }
  };
  FIG.stroots = {
    draw() {
      return {
        svg: plot({ x: [-2.9, 2.9], y: [-2, 7], h: 220, curves: [{ f: x => x * x * x - 3 * x + 3 }], pts: [{ x: -1, y: 5 }, { x: 2, y: 5 }, { x: -2.1038, y: 0 }],
          segs: [{ x1: -2.9, y1: 5, x2: 2.9, y2: 5 }, { x1: 0, y1: 1, x2: 1, y2: 1 }], yt: [[5, ''], [1]], texts: [{ x: 0.12, y: 5.25, t: '5' }, { x: -0.12, y: -0.75, t: 'O', a: 'ae' }], alt: '꼭대기의 높이가 5, 바닥의 높이가 1인 삼차함수의 그래프. 높이 5의 가로 점선과 두 점에서, x축과 한 점에서 만난다.' }),
        cap: '이런 모양이면 된다. 가로선과 만나는 점을 찍어 두었다.'
      };
    }
  };
  const PI = Math.PI;
  FIG.stsinwave = {
    draw() {
      return {
        svg: plot({ x: [0, 2 * PI + 0.25], y: [-1.5, 1.5], h: 180, curves: [{ f: Math.sin, d: [0, 2 * PI] }], pts: [{ x: PI / 2, y: 1 }, { x: 3 * PI / 2, y: -1 }], yt: [[1], [-1]], alt: 'y = sin x의 물결. 높이 0에서 출발해 꼭대기와 바닥을 한 번씩 지난다.' }),
        cap: '높이 0에서 출발해 꼭대기를 지나고, 그다음에 바닥을 지난다.'
      };
    }
  };
  FIG.stturns = {
    draw() {
      const s = 0.4, c = Math.sqrt(1 - 0.16), R = x => Math.sqrt(Math.max(0, 1 - x * x));
      return {
        svg: plot({ x: [-1.6, 1.6], y: [-1.3, 1.3], w: 300, h: 250, m: { l: 14, r: 14, t: 14, b: 14 }, curves: [{ f: R, d: [-1, 1], cls: 'c0', n: 200 }, { f: x => -R(x), d: [-1, 1], cls: 'c0', n: 200 }],
          segs: [{ x1: 0, y1: 0, x2: c, y2: s, cls: 'c1' }, { x1: 0, y1: 0, x2: -c, y2: -s, cls: 'c1' }, { x1: 0, y1: 0, x2: -s, y2: c, cls: 'c1' }, { x1: c, y1: 0, x2: c, y2: s, cls: 'c2' }, { x1: -c, y1: 0, x2: -c, y2: -s, cls: 'c2' }, { x1: 0, y1: c, x2: -s, y2: c, cls: 'c2' }],
          pts: [{ x: c, y: s, lab: '처음 점' }, { x: -c, y: -s, lab: '반 바퀴 뒤', dx: 14, dy: 16 }, { x: -s, y: c, lab: '직각 뒤', a: 'ae', dx: -8, dy: -4 }], alt: '위로 뻗은 처음 점의 세로 길이는, 반 바퀴 더 돌면 아래로 뻗은 세로가 되고, 직각만큼 더 돌면 왼쪽으로 뻗은 가로가 된다.' }),
        cap: '붉은 세 길이가 같다. 위로 뻗은 처음 세로가, 반 바퀴 뒤에는 아래로 뻗은 세로, 직각 뒤에는 왼쪽으로 뻗은 가로가 된다.'
      };
    }
  };
  FIG.stsinline = {
    draw() {
      const X = [PI / 6, 5 * PI / 6];
      return {
        svg: plot({ x: [0, 2 * PI + 0.25], y: [-1.4, 1.5], h: 180, curves: [{ f: Math.sin, d: [0, 2 * PI] }, { f: () => 0.5, cls: 'c2' }], pts: X.map(x => ({ x, y: 0.5 })), segs: X.map(x => ({ x1: x, y1: 0, x2: x, y2: 0.5 })),
          xt: [], yt: [[1], [0.5, '½'], [-1]], texts: [{ x: PI + 0.1, y: 0.1, t: 'π' }, { x: 2 * PI, y: 0.12, t: '2π', a: 'am' }], alt: 'y = sin x의 물결과 높이 1/2인 가로선. 0과 π 사이에서 두 번 만나고, 그 사이에서 물결이 가로선보다 위에 있다.' }),
        cap: '두 만나는 점 사이에서 물결이 가로선보다 위에 있다.'
      };
    }
  };
  FIG.stareas = {
    draw() {
      const f = x => 6 * x * x - 6 * x;
      return {
        svg: plot({ x: [-0.5, 2.5], y: [-3.4, 14], h: 220, areas: [{ f, d: [0, 1], cls: 'neg' }, { f, d: [1, 2] }], curves: [{ f }], segs: [{ x1: 2, y1: 0, x2: 2, y2: 12, cls: 'c0' }], pts: [{ x: 0, y: 0 }, { x: 1, y: 0 }], xt: [[1, ''], [2]], texts: [{ x: 1.04, y: -1.7, t: '1' }, { x: 2.05, y: 6, t: 'x = 2' }], alt: '곡선 y = 6x² − 6x와 직선 x = 2. 0과 1 사이의 x축 아래 부분과, 1과 2 사이의 x축 위 부분을 색칠했다.' }),
        cap: '0과 1 사이의 부분은 x축 아래에, 1과 2 사이의 부분은 위에 있다.'
      };
    }
  };
  // 문제와 함께 보일 때는 설명 글을 빼고 그림만 보인다
  const figure = (key, withCap) => {
    if (!FIG[key]) return '';
    const d = FIG[key].draw();
    return `<figure class="figbox"><div class="figsvg">${d.svg}</div>${withCap ? `<figcaption>${d.cap}</figcaption>` : ''}</figure>`;
  };
  window.Draw = { esc, rich, figure, FIG };
})();
