/* 그림. FIG[이름] = { slider: {min, max, step, value, label}, draw(값) → { svg, cap } }
   slider가 없으면 움직이지 않는 그림이다. 색은 style.css의 .fig 아래 클래스가 정한다. */
(function () {
  let uid = 0;
  const r2 = v => { const s = (Math.round(v * 100) / 100).toString(); return s.replace('-', '−'); };
  const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '0');
  // 소수 둘째 자리에서 딱 떨어지면 「=」, 반올림한 값이면 「≈」
  const eq = v => { const z = Math.abs(v) < 1e-9 ? 0 : v; return (Math.abs(z * 100 - Math.round(z * 100)) < 1e-9 ? '= ' : '≈ ') + r2(z); };

  // 좌표평면 하나를 그린다.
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
  const raw = (W, H, body, alt) => `<svg viewBox="0 0 ${W} ${H}" class="fig" role="img" aria-label="${alt}">${body}</svg>`;
  const shift = p => (p === 0 ? 'x' : p > 0 ? `(x − ${r2(p)})` : `(x + ${r2(-p)})`);

  const FIG = {};

  FIG.machine = {
    slider: { min: -3, max: 4, step: 1, value: 2, label: '넣는 수 x' },
    draw(x) {
      const y = 2 * x + 1;
      const b = `<rect x="10" y="38" width="70" height="44" rx="6" class="box"/><text x="45" y="65" class="ft am big">${r2(x)}</text>
        <path d="M84 60H112" class="arr"/><path d="M106 54l8 6-8 6" class="arr"/>
        <rect x="116" y="26" width="118" height="68" rx="8" class="box hot"/><text x="175" y="54" class="ft am">f</text><text x="175" y="74" class="ft am">두 배 하고 1 더하기</text>
        <path d="M238 60H266" class="arr"/><path d="M260 54l8 6-8 6" class="arr"/>
        <rect x="270" y="38" width="70" height="44" rx="6" class="box"/><text x="305" y="65" class="ft am big">${r2(y)}</text>`;
      return { svg: raw(350, 120, b, '함수 기계'), cap: `f(${r2(x)}) = ${r2(y)}. 넣은 수 하나에 나오는 수도 하나다.` };
    }
  };

  FIG.graphpoint = {
    slider: { min: -3, max: 3, step: 0.5, value: 2, label: '넣는 수 a' },
    draw(a) {
      const f = x => x * x / 2 + 1, y = f(a);
      return {
        svg: plot({ x: [-3.6, 3.6], y: [-1, 6.2], curves: [{ f }],
          segs: [{ x1: a, y1: 0, x2: a, y2: y }, { x1: 0, y1: y, x2: a, y2: y }],
          pts: [{ x: a, y, lab: `(${r2(a)}, ${r2(y)})`, dx: a < 0 ? -7 : 7, a: a < 0 ? 'ae' : 'al' }],
          xt: [[a, r2(a)]], yt: a === 0 ? [] : [[y, r2(y)]], alt: '그래프 위의 점' }),
        cap: `넣은 수 ${r2(a)}, 나온 값 ${r2(y)}. 그래서 가로가 ${r2(a)}, 세로가 ${r2(y)}인 점이 그래프 위에 찍힌다. 좌표로는 (${r2(a)}, ${r2(y)}).`
      };
    }
  };

  FIG.slope = {
    slider: { min: -2, max: 2, step: 0.5, value: 1.5, label: '기울기 m' },
    draw(mm) {
      return {
        svg: plot({ x: [-1.5, 4], y: [-4.6, 4.6], curves: [{ f: x => mm * x }],
          segs: [{ x1: 0, y1: 0, x2: 2, y2: 0, cls: 'c2' }, { x1: 2, y1: 0, x2: 2, y2: 2 * mm, cls: 'c2' }],
          pts: [{ x: 0, y: 0 }, { x: 2, y: 2 * mm }],
          texts: [{ x: 1, y: mm >= 0 ? -0.9 : 0.5, t: '가로 2', a: 'am' }, { x: 2.15, y: mm, t: `세로 ${r2(2 * mm)}` }],
          alt: '기울기' }),
        cap: `기울기 ${r2(mm)}: 가로로 1 갈 때 세로로 ${r2(mm)}만큼 ${mm > 0 ? '오른다' : mm < 0 ? '내린다' : '변하지 않는다'}.`
      };
    }
  };

  FIG.intersect = {
    slider: { min: -3, max: 3, step: 0.5, value: 1, label: '가로선의 높이 k' },
    draw(k) {
      const f = x => x * x - 2, n = k < -2 ? 0 : k === -2 ? 1 : 2, pts = [];
      if (n === 1) pts.push({ x: 0, y: -2 });
      if (n === 2) { const s = Math.sqrt(k + 2); pts.push({ x: -s, y: k }, { x: s, y: k }); }
      return {
        svg: plot({ x: [-3.2, 3.2], y: [-3.6, 4], curves: [{ f }, { f: () => k, cls: 'c2' }], pts, yt: [[k, 'k']], alt: '곡선과 가로선' }),
        cap: `곡선 y = x² − 2와 직선 y = ${r2(k)}가 만나는 점은 ${n}개. 방정식 x² − 2 = ${r2(k)}의 실근도 ${n}개.`
      };
    }
  };

  FIG.factor = {
    slider: { min: -2, max: 3, step: 0.5, value: -1, label: '인수 (x − a)의 a' },
    draw(a) {
      return {
        svg: plot({ x: [-3, 4], y: [-4, 6], curves: [{ f: x => (x - a) * (x - 2) }],
          pts: a === 2 ? [{ x: 2, y: 0 }] : [{ x: a, y: 0 }, { x: 2, y: 0 }], xt: a === 2 ? [[2]] : [[a], [2]], alt: '인수와 근' }),
        cap: a === 2 ? 'y = (x − 2)². 인수가 겹치면 x축에 닿기만 한다(중근).' : `y = ${shift(a)}(x − 2)는 x = ${r2(a)}와 x = 2에서 0이 된다.`
      };
    }
  };

  FIG.vertex = {
    slider: { min: -2, max: 2, step: 0.5, value: 1, label: 'p' },
    draw(p) {
      return {
        svg: plot({ x: [-4, 4], y: [-2.4, 5.5], curves: [{ f: x => (x - p) * (x - p) - 1 }],
          segs: [{ x1: p, y1: -2.4, x2: p, y2: 5.5 }], pts: [{ x: p, y: -1, lab: `(${r2(p)}, −1)`, dy: 15 }], alt: '이차함수의 꼭짓점' }),
        cap: `y = ${shift(p)}² − 1의 꼭짓점은 (${r2(p)}, −1), 축은 x = ${r2(p)}. 최솟값은 −1.`
      };
    }
  };

  FIG.translate = {
    slider: { min: -2, max: 2, step: 0.5, value: 1.5, label: '오른쪽으로 옮기는 양 a' },
    draw(a) {
      return {
        svg: plot({ x: [-4, 4], y: [-1, 6], curves: [{ f: x => x * x, cls: 'c0' }, { f: x => (x - a) * (x - a) + 1 }],
          pts: [{ x: 0, y: 0, cls: 'pm' }, { x: a, y: 1 }], alt: '평행이동' }),
        cap: `y = x²(흐린 선)을 오른쪽으로 ${r2(a)}, 위로 1만큼 옮기면 y = ${shift(a)}² + 1.`
      };
    }
  };

  FIG.absfold = {
    draw() {
      const f = x => x * x - 2;
      return {
        svg: plot({ x: [-3, 3], y: [-2.6, 4.5], curves: [{ f, cls: 'c0' }, { f: x => Math.abs(f(x)) }], alt: '절댓값 그래프' }),
        cap: 'y = x² − 2(흐린 선)에서 x축 아래 부분을 위로 접어 올리면 y = |x² − 2|.'
      };
    }
  };

  FIG.inverse = {
    draw() {
      return {
        svg: plot({ x: [-3, 5], y: [-3, 5], h: 230, curves: [{ f: x => x, cls: 'dash' }, { f: x => Math.pow(2, x) }, { f: x => Math.log2(x), d: [0.03, 5], cls: 'c2' }],
          pts: [{ x: 0, y: 1, lab: '(0, 1)', dx: -7, a: 'ae' }, { x: 1, y: 0, lab: '(1, 0)', dy: 15 }, { x: 1, y: 2 }, { x: 2, y: 1 }],
          texts: [{ x: 2.35, y: 4.5, t: 'y = 2ˣ' }, { x: 3.4, y: 1.2, t: 'y = log₂x' }, { x: 3.7, y: 3.9, t: 'y = x' }], alt: '역함수' }),
        cap: '직선 y = x를 거울로 서로 마주 본다. 점 (1, 2)와 (2, 1)처럼 x와 y가 바뀐다.'
      };
    }
  };

  FIG.expo = {
    slider: { min: 0.25, max: 3, step: 0.25, value: 2, label: '밑 a' },
    draw(a) {
      return {
        svg: plot({ x: [-3.2, 3.2], y: [-0.6, 6], curves: [{ f: x => Math.pow(a, x) }], pts: [{ x: 0, y: 1, lab: '(0, 1)', dx: -7, a: 'ae' }], alt: '지수함수' }),
        cap: a === 1 ? '밑이 1이면 값이 변하지 않는다. 그래서 밑에서 1은 뺀다.' : `y = ${r2(a)}ˣ: 밑이 1보다 ${a > 1 ? '크므로 오른쪽으로 갈수록 오른다' : '작으므로 오른쪽으로 갈수록 내린다'}.`
      };
    }
  };

  FIG.asym = {
    draw() {
      return {
        svg: plot({ x: [-5, 3.4], y: [-0.6, 8], curves: [{ f: x => Math.pow(2, x - 1) + 3 }], segs: [{ x1: -5, y1: 3, x2: 3.4, y2: 3 }], yt: [[3]],
          texts: [{ x: -4.8, y: 3.35, t: '점근선 y = 3' }], alt: '점근선' }),
        cap: 'y = 2ˣ⁻¹ + 3은 왼쪽으로 갈수록 y = 3에 가까워지지만 닿지 않는다.'
      };
    }
  };

  FIG.radian = {
    draw() {
      const cx = 120, cy = 118, R = 84, ex = cx + R * Math.cos(1), ey = cy - R * Math.sin(1);
      const b = `<circle cx="${cx}" cy="${cy}" r="${R}" class="c0"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + R}" y2="${cy}" class="c2"/><line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" class="c2"/>
        <path d="M${cx + R} ${cy}A${R} ${R} 0 0 0 ${ex.toFixed(1)} ${ey.toFixed(1)}" class="c1"/>
        <text x="${cx + R / 2}" y="${cy + 15}" class="ft am">반지름 r</text><text x="${cx + R + 8}" y="${cy - 40}" class="ft al">호의 길이 r</text>
        <text x="${cx + 22}" y="${cy - 8}" class="ft al">1라디안</text><text x="232" y="150" class="ft al">반 바퀴 = π</text><text x="232" y="168" class="ft al">한 바퀴 = 2π</text>`;
      return { svg: raw(330, 215, b, '라디안'), cap: '호의 길이가 반지름과 같을 때의 각이 1라디안(약 57°)이다.' };
    }
  };

  FIG.unitcircle = {
    slider: { min: 0, max: 360, step: 15, value: 135, label: '각 θ', fmt: d => d + '°' },
    draw(deg) {
      const th = deg * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
      const fx = v => (Math.abs(v) < 1e-9 ? 0 : v);
      const q = (deg % 90 === 0) ? '축 위' : `제${Math.floor(deg / 90) % 4 + 1}사분면`;
      const N = 80, f1 = x => Math.sqrt(Math.max(0, 1 - x * x));
      return {
        svg: plot({ x: [-1.6, 1.6], y: [-1.3, 1.3], w: 300, h: 250, m: { l: 14, r: 14, t: 14, b: 14 },
          curves: [{ f: f1, d: [-1, 1], cls: 'c0', n: N }, { f: x => -f1(x), d: [-1, 1], cls: 'c0', n: N }],
          segs: [{ x1: 0, y1: 0, x2: c, y2: s, cls: 'c2' }, { x1: 0, y1: 0, x2: c, y2: 0, cls: 'c1' }, { x1: c, y1: 0, x2: c, y2: s, cls: 'c3' }],
          pts: [{ x: c, y: s, lab: `(${r2(fx(c))}, ${r2(fx(s))})`, dx: c < 0 ? -8 : 8, a: c < 0 ? 'ae' : 'al', dy: s < 0 ? 16 : -8 }],
          xt: [[1], [-1]], alt: '단위원' }),
        cap: `θ = ${deg}° (${q}): cos θ ${eq(c)} (가로, ${sgn(fx(Math.round(c * 1e6) / 1e6))}), sin θ ${eq(s)} (세로, ${sgn(fx(Math.round(s * 1e6) / 1e6))}).`
      };
    }
  };

  // 삼각함수의 그래프: 각 x를 움직이면 두 물결 위의 점이 함께 움직인다
  FIG.trigraph = {
    slider: { min: 0, max: 360, step: 30, value: 30, label: '각 x', fmt: d => d + '°' },
    draw(deg) {
      const pi = Math.PI, x = deg * pi / 180, k = deg / 30;
      const g = [6, 1, 2, 3, 2, 1][k % 6], num = k / g, den = 6 / g;
      const rad = k === 0 ? '0' : (num === 1 ? '' : num) + 'π' + (den === 1 ? '' : '/' + den);
      return {
        svg: plot({ x: [0, 2 * pi + 0.25], y: [-1.5, 1.75], w: 340, h: 190,
          curves: [{ f: Math.cos, cls: 'c3', d: [0, 2 * pi] }, { f: Math.sin, d: [0, 2 * pi] }],
          segs: [{ x1: x, y1: -1.5, x2: x, y2: 1.5 }],
          pts: [{ x, y: Math.sin(x) }, { x, y: Math.cos(x), cls: 'pm' }],
          texts: [{ x: pi / 2, y: 1.2, t: 'sin x', a: 'am' }, { x: 2 * pi, y: 1.2, t: 'cos x', a: 'ae' }],
          xt: [[pi / 2, 'π/2'], [pi, 'π'], [3 * pi / 2, '3π/2'], [2 * pi, '2π']], yt: [[1], [-1]], alt: 'sin과 cos의 그래프' }),
        cap: `x = ${deg}°(라디안으로 ${rad})일 때 sin x ${eq(Math.sin(x))}, cos x ${eq(Math.cos(x))}. sin은 0에서, cos은 1에서 출발하는 같은 모양의 물결이다.`
      };
    }
  };

  // 확률밀도함수: 넓이가 확률이고 높이는 확률이 아니다
  FIG.density = {
    slider: { min: 0.5, max: 2, step: 0.5, value: 1, label: '구간의 오른쪽 끝 b' },
    draw(b) {
      const f = x => x / 2, n4 = v => String(Math.round(v * 1e4) / 1e4);
      return {
        svg: plot({ x: [-0.3, 2.5], y: [-0.15, 1.3], areas: [{ f, d: [0, b] }], curves: [{ f, d: [0, 2] }],
          segs: [{ x1: 2, y1: 0, x2: 2, y2: 1 }, { x1: b, y1: 0, x2: b, y2: f(b), cls: 'c2' }],
          pts: [{ x: b, y: f(b), lab: `높이 ${n4(f(b))}`, dx: -8, a: 'ae' }],
          xt: b === 2 ? [[2]] : [[b], [2]], yt: [[1]], alt: '확률밀도함수' }),
        cap: `0부터 ${n4(b)}까지 색칠한 삼각형의 넓이는 ½ × ${n4(b)} × ${n4(f(b))} = ${n4(b * b / 4)}. 이 넓이가 P(0 ≤ X ≤ ${n4(b)})이다. 그 자리의 높이(${n4(f(b))})는 확률이 아니다. 전체 넓이는 1.`
      };
    }
  };

  FIG.period = {
    slider: { min: 0.5, max: 3, step: 0.5, value: 2, label: 'x에 곱한 수 b' },
    draw(b) {
      const P = 2 * Math.PI / b, pi = Math.PI;
      return {
        svg: plot({ x: [0, 4 * pi + 0.2], y: [-1.5, 1.7], w: 340, h: 170, curves: [{ f: x => Math.sin(b * x), n: 300 }],
          segs: [{ x1: 0, y1: 1.3, x2: P, y2: 1.3, cls: 'c2' }, { x1: P, y1: -1.5, x2: P, y2: 1.3 }],
          texts: [{ x: P / 2, y: 1.42, t: '한 주기', a: 'am' }], xt: [[pi, 'π'], [2 * pi, '2π'], [3 * pi, '3π'], [4 * pi, '4π']], yt: [[1], [-1]], alt: '주기' }),
        cap: `y = sin ${b === 1 ? '' : r2(b)}x의 주기는 2π ÷ ${r2(b)} = ${r2(2 / b)}π. 곱한 수가 클수록 짧다.`
      };
    }
  };

  FIG.amp = {
    slider: { min: 0.5, max: 3, step: 0.5, value: 2, label: 'sin 앞의 수 a' },
    draw(a) {
      const pi = Math.PI;
      return {
        svg: plot({ x: [0, 2 * pi + 0.2], y: [-2.6, 4.8], w: 320, h: 200, curves: [{ f: x => a * Math.sin(x) + 1 }],
          segs: [{ x1: 0, y1: 1, x2: 2 * pi, y2: 1 }, { x1: 0, y1: 1 + a, x2: 2 * pi, y2: 1 + a, cls: 'dash2' }, { x1: 0, y1: 1 - a, x2: 2 * pi, y2: 1 - a, cls: 'dash2' }],
          yt: [[1 + a], [1], [1 - a]], xt: [[pi, 'π'], [2 * pi, '2π']], alt: '최댓값과 최솟값' }),
        cap: `y = ${r2(a)} sin x + 1: 가운데 선 y = 1에서 위아래로 ${r2(a)}씩. 최댓값 ${r2(1 + a)}, 최솟값 ${r2(1 - a)}.`
      };
    }
  };

  FIG.trigeq = {
    slider: { min: -1, max: 1, step: 0.25, value: 0.5, label: '가로선의 높이 k' },
    draw(k) {
      const pi = Math.PI; let xs;
      if (k === 1) xs = [pi / 2]; else if (k === -1) xs = [3 * pi / 2];
      else { const a = Math.asin(k); xs = k >= 0 ? [a, pi - a] : [pi - a, 2 * pi + a]; }
      return {
        svg: plot({ x: [0, 2 * pi + 0.2], y: [-1.5, 1.6], w: 320, h: 180, curves: [{ f: Math.sin }, { f: () => k, cls: 'c2' }],
          pts: xs.map(x => ({ x, y: k })), segs: xs.map(x => ({ x1: x, y1: 0, x2: x, y2: k })),
          xt: [[pi / 2, 'π/2'], [pi, 'π'], [3 * pi / 2, '3π/2'], [2 * pi, '2π']], yt: [[1], [-1]], alt: '삼각방정식' }),
        cap: `0 ≤ x < 2π에서 sin x = ${r2(k)}의 해는 ${xs.length}개. ` + (xs.length === 1 ? `물결의 ${k > 0 ? '꼭대기' : '바닥'}에 닿는 한 곳뿐이다.` : `두 해는 ${k >= 0 ? '꼭대기 x = π/2' : '바닥 x = 3π/2'}를 가운데 두고 대칭이다.`)
      };
    }
  };

  FIG.tri = {
    draw() {
      const b = `<path d="M40 160L270 160L110 36Z" class="c1"/>
        <text x="104" y="28" class="ft am">A</text><text x="28" y="172" class="ft am">B</text><text x="282" y="172" class="ft am">C</text>
        <text x="155" y="178" class="ft am">a (A를 마주 보는 변)</text><text x="200" y="92" class="ft al">b</text><text x="62" y="96" class="ft ae">c</text>
        <path d="M100 52A20 20 0 0 0 126 48" class="c2"/>`;
      return { svg: raw(320, 190, b, '삼각형'), cap: '각 A와 변 a, 각 B와 변 b처럼 마주 보는 것끼리 같은 글자를 쓴다.' };
    }
  };

  FIG.special = {
    draw() {
      const b = `<path d="M24 150L124 150L124 50Z" class="c1"/><rect x="112" y="138" width="12" height="12" class="c2"/>
        <text x="74" y="166" class="ft am">1</text><text x="132" y="104" class="ft al">1</text><text x="62" y="92" class="ft ae">√2</text><text x="48" y="146" class="ft al">45°</text>
        <path d="M184 150L324 150L324 69Z" class="c1"/><rect x="312" y="138" width="12" height="12" class="c2"/>
        <text x="254" y="166" class="ft am">√3</text><text x="332" y="114" class="ft al">1</text><text x="246" y="100" class="ft ae">2</text><text x="216" y="146" class="ft al">30°</text><text x="300" y="92" class="ft ae">60°</text>`;
      return { svg: raw(360, 180, b, '특수한 직각삼각형'), cap: '왼쪽: 직각을 낀 두 변이 1이면 빗변은 √2. 오른쪽: 빗변이 2이면 30°를 마주 보는 변이 1, 60°를 마주 보는 변이 √3.' };
    }
  };

  FIG.arith = {
    slider: { min: -2, max: 3, step: 1, value: 3, label: '공차 d' },
    draw(d) {
      const a = n => 2 + (n - 1) * d, ns = [1, 2, 3, 4, 5, 6];
      return {
        svg: plot({ x: [0, 6.8], y: [-10, 20], xl: 'n', yl: '', noY: true, pts: ns.map(n => ({ x: n, y: a(n), lab: r2(a(n)), dx: 0, a: 'am', dy: -9 })),
          segs: ns.slice(1).map(n => ({ x1: n - 1, y1: a(n - 1), x2: n, y2: a(n), cls: 'c2' })), xt: ns.map(n => [n]), alt: '등차수열' }),
        cap: `첫째항 2에 ${r2(d)}를 5번 더하면 여섯째 항 ${r2(a(6))}. 여섯째 항까지 더하는 횟수는 5번이다.`
      };
    }
  };

  FIG.geom = {
    slider: { min: 0.5, max: 2, step: 0.5, value: 2, label: '공비 r' },
    draw(r) {
      const a = n => Math.pow(r, n - 1), ns = [1, 2, 3, 4, 5, 6];
      return {
        svg: plot({ x: [0, 6.8], y: [-2, 38], xl: 'n', yl: '', noY: true, pts: ns.map(n => ({ x: n, y: a(n), lab: r2(a(n)), dx: 0, a: 'am', dy: -9 })),
          segs: ns.slice(1).map(n => ({ x1: n - 1, y1: a(n - 1), x2: n, y2: a(n), cls: 'c2' })), xt: ns.map(n => [n]), alt: '등비수열' }),
        cap: `첫째항 1에 ${r2(r)}를 5번 곱하면 여섯째 항 ${r2(a(6))}. 더할 때와 달리 간격이 일정하지 않다.`
      };
    }
  };

  FIG.limit = {
    slider: { min: 0, max: 2, step: 0.1, value: 0.5, label: 'x' },
    draw(x) {
      x = Math.round(x * 10) / 10;
      const at = x === 1;
      return {
        svg: plot({ x: [-0.6, 2.6], y: [-0.4, 4], curves: [{ f: v => v + 1 }],
          segs: at ? [] : [{ x1: x, y1: 0, x2: x, y2: x + 1 }, { x1: 0, y1: x + 1, x2: x, y2: x + 1 }],
          pts: [{ x: 1, y: 2, open: true }, { x: 1, y: 3, cls: 'pm' }].concat(at ? [{ x: 1, y: 3, r: 6 }] : [{ x, y: x + 1 }]),
          xt: [[1]], yt: [[2], [3]], alt: '극한' }),
        cap: at ? 'x = 1에 찍힌 값은 3. 하지만 양쪽에서 다가가던 높이는 2였다. 극한값은 2, 함숫값은 3.' : `x = ${r2(x)}일 때 높이 ${r2(x + 1)}. x가 1에 가까워지면 높이는 2에 가까워진다.`
      };
    }
  };

  FIG.onesided = {
    draw() {
      return {
        svg: plot({ x: [-1.4, 3.4], y: [-1.4, 4], curves: [{ f: x => x + 1, d: [-1.4, 1] }, { f: x => -x + 2, d: [1, 3.4] }],
          pts: [{ x: 1, y: 2, open: true }, { x: 1, y: 1, open: true }, { x: 1, y: 3 }],
          segs: [{ x1: 1, y1: 0, x2: 1, y2: 3 }, { x1: 0, y1: 2, x2: 1, y2: 2 }, { x1: 0, y1: 3, x2: 1, y2: 3 }],
          xt: [[1], [2]], yt: [[1], [2], [3]], alt: '왼쪽과 오른쪽이 다른 그래프' }),
        cap: '왼쪽에서 걸어오면 높이 2, 오른쪽에서 걸어오면 높이 1에 닿는다. x = 1에 찍힌 값(●)은 3이다.'
      };
    }
  };

  // 「따라가기」(steps.js)에서 보는 그림. 문제에 붙는 것에는 답을 말하는 글을 달지 않는다.
  FIG.stlimit = {
    draw() {
      return {
        svg: plot({ x: [-1, 4.6], y: [-0.8, 7], h: 210, curves: [{ f: x => 6 - x }],
          pts: [{ x: 1, y: 5, open: true }, { x: 1, y: 2 }],
          segs: [{ x1: 1, y1: 0, x2: 1, y2: 5 }, { x1: 0, y1: 5, x2: 1, y2: 5 }, { x1: 0, y1: 2, x2: 1, y2: 2 }],
          xt: [[1]], yt: [[2], [5]], alt: '함수 y = f(x)의 그래프. 오른쪽 아래로 내려가는 직선인데 점 (1, 5)는 빈 점이고, 점 (1, 2)에 속이 찬 점이 따로 있다.' }),
        cap: '선은 높이 5의 빈 점으로 다가가고, 속이 찬 점은 높이 2에 있다.'
      };
    }
  };
  FIG.stsides = {
    draw() {
      return {
        svg: plot({ x: [-2.6, 4.6], y: [-1.8, 3.8], h: 210, curves: [{ f: x => x / 2 + 2, d: [-2.6, 0] }, { f: x => x - 1, d: [0, 2] }, { f: x => 5 - x, d: [2, 4.6] }],
          pts: [{ x: 0, y: 2, open: true }, { x: 0, y: -1 }, { x: 2, y: 1, open: true }, { x: 2, y: 3 }],
          segs: [{ x1: 2, y1: 0, x2: 2, y2: 3 }, { x1: 0, y1: 3, x2: 2, y2: 3 }, { x1: 0, y1: 1, x2: 2, y2: 1 }],
          xt: [[2]], yt: [[-1], [1], [2, ''], [3]], texts: [{ x: 0.2, y: 1.85, t: '2' }, { x: -0.12, y: -0.45, t: 'O', a: 'ae' }], alt: '함수 y = f(x)의 그래프. 왼쪽 선은 빈 점 (0, 2)에서 끝난다. 가운데 선은 속이 찬 점 (0, -1)에서 빈 점 (2, 1)까지다. 오른쪽 선은 속이 찬 점 (2, 3)에서 시작한다.' }),
        cap: '왼쪽 선은 빈 점 (0, 2)에서 끝나고, 오른쪽 선은 속이 찬 점 (2, 3)에서 시작한다.'
      };
    }
  };
  FIG.sthole = {
    slider: { min: 2, max: 4, step: 0.1, value: 2.5, label: 'x' },
    draw(x) {
      x = Math.round(x * 10) / 10;
      const at = x === 3;
      return {
        svg: plot({ x: [-0.6, 4.6], y: [-0.6, 7], curves: [{ f: v => v + 2 }],
          segs: [{ x1: x, y1: 0, x2: x, y2: x + 2 }, { x1: 0, y1: x + 2, x2: x, y2: x + 2 }],
          pts: [{ x: 3, y: 5, open: true }].concat(at ? [] : [{ x, y: x + 2 }]),
          xt: [[3]], yt: [[5]], alt: '처음 분수의 그래프. 직선 y = x + 2에서 점 (3, 5)만 비어 있다.' }),
        cap: at ? 'x = 3이면 분모가 0이라 값이 없다. 그래도 양쪽에서 다가가는 높이는 5다.' : `x = ${r2(x)}일 때 분수의 값은 ${r2(x + 2)}. x가 3에 가까워지면 5에 가까워진다.`
      };
    }
  };

  FIG.sttan = {
    draw() {
      return {
        svg: plot({ x: [-0.6, 4.6], y: [-0.7, 6], h: 220, curves: [{ f: x => 5 - (x - 1) * (x - 1) }, { f: x => 8 - 2 * x, cls: 'c2' }],
          pts: [{ x: 2, y: 4 }, { x: 3, y: 2 }],
          segs: [{ x1: 2, y1: 0, x2: 2, y2: 4 }, { x1: 0, y1: 4, x2: 2, y2: 4 }, { x1: 3, y1: 0, x2: 3, y2: 2 }, { x1: 0, y1: 2, x2: 3, y2: 2 }],
          xt: [[2], [3]], yt: [[2], [4]], texts: [{ x: 2.15, y: 4.3, t: '접점' }], alt: '곡선 y = f(x)와 점 (2, 4)에서의 접선. 접선은 점 (3, 2)를 지난다.' }),
        cap: '접선은 접점 (2, 4)와 점 (3, 2)를 지난다.'
      };
    }
  };
  FIG.stkink = {
    draw() {
      return {
        svg: plot({ x: [-3, 4], y: [-0.7, 4], h: 210, curves: [{ f: x => 0.6 * (x + 1.5) * (x + 1.5) + 0.65, d: [-3, 0] }, { f: x => 2 - 0.6 * x, d: [0, 2] }, { f: x => 3 - 0.4 * (x - 2), d: [2, 4] }],
          pts: [{ x: 2, y: 0.8, open: true }, { x: 2, y: 3 }], segs: [{ x1: 2, y1: 0, x2: 2, y2: 3 }],
          xt: [[2]], texts: [{ x: -0.12, y: -0.5, t: 'O', a: 'ae' }], alt: '함수 y = f(x)의 그래프. 왼쪽 곡선은 둥글게 내려갔다 올라와 x = 0에서 뾰족하게 꺾인다. 그다음 선은 빈 점 (2, 0.8)에서 끝나고, 속이 찬 점 (2, 3)에서 새 선이 시작한다.' }),
        cap: 'x = 0에서 꺾이고, x = 2에서 끊긴다.'
      };
    }
  };
  FIG.stwave = {
    draw() {
      return {
        svg: plot({ x: [-2.7, 2.7], y: [-1, 10], h: 220, curves: [{ f: x => x * x * x - 3 * x + 5 }], pts: [{ x: -1, y: 7 }, { x: 1, y: 3 }],
          segs: [{ x1: -1, y1: 0, x2: -1, y2: 7 }, { x1: -1, y1: 7, x2: 0, y2: 7 }, { x1: 1, y1: 0, x2: 1, y2: 3 }, { x1: 0, y1: 3, x2: 1, y2: 3 }],
          xt: [[-1], [1]], yt: [[7, ''], [3]], texts: [{ x: 0.1, y: 7.2, t: '7' }], alt: '곡선은 점 (-1, 7)까지 오르고, 점 (1, 3)까지 내리고, 다시 오른다.' }),
        cap: '표의 화살표대로 이은 그림. 꼭대기의 높이는 7, 바닥의 높이는 3이다.'
      };
    }
  };
  FIG.stlevel = {
    slider: { min: -9, max: 1, step: 0.5, value: -3, label: '가로선의 높이 k' },
    draw(k) {
      const f = x => 2 * x * x * x - 6 * x * x, n = k > -8 && k < 0 ? 3 : k === -8 || k === 0 ? 2 : 1;
      return {
        svg: plot({ x: [-1.6, 3.7], y: [-10.5, 3], h: 220, curves: [{ f }, { f: () => k, cls: 'c2' }], pts: [{ x: 0, y: 0 }, { x: 2, y: -8 }],
          segs: [{ x1: 2, y1: 0, x2: 2, y2: -8 }, { x1: 0, y1: -8, x2: 2, y2: -8 }], xt: [[2, '']], yt: [[-8]], texts: [{ x: 2, y: 0.45, t: '2', a: 'am' }], alt: '곡선 y = 2x³ − 6x²과 가로선 y = k. 꼭대기의 높이는 0, 바닥의 높이는 -8이다.' }),
        cap: `k = ${r2(k)}일 때 가로선과 만나는 점은 ${n}개. 꼭대기의 높이는 0, 바닥의 높이는 −8이다.`
      };
    }
  };
  // 증감표. 자리(f′이 0인 x)와 그 사이의 칸이 번갈아 온다
  FIG.sttable = {
    draw() {
      const X = [75, 125, 175, 225, 275], rows = [['x', '…', '−1', '…', '1', '…'], ['f′(x)', '+', '0', '−', '0', '+'], ['f(x)', '↗', '극대', '↘', '극소', '↗']];
      const line = (a, b, c, d) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="ax"/>`;
      return {
        svg: `<svg viewBox="0 0 310 100" class="fig" role="img" aria-label="증감표. x가 -1보다 작으면 f′은 +이고 f는 오른다. -1에서 극대. -1과 1 사이에서 f′은 −이고 f는 내린다. 1에서 극소. 1보다 크면 f′은 +이고 f는 오른다.">`
          + line(5, 34, 305, 34) + line(5, 66, 305, 66) + line(50, 5, 50, 97)
          + rows.map((r, i) => r.map((t, k) => `<text x="${k ? X[k - 1] : 27}" y="${23 + i * 32}" class="ft am">${t}</text>`).join('')).join('') + '</svg>',
        cap: '자리 −1과 1이 칸을 나누고, 칸마다 부호와 화살표를 적는다.'
      };
    }
  };

  // 확인 물음(51번)에서 보는 그림. 답이 드러나지 않게 글을 붙이지 않는다.
  FIG.qonesided = {
    draw() {
      return {
        svg: plot({ x: [-1.4, 4.4], y: [-0.8, 4.8], curves: [{ f: x => x / 2 + 2, d: [-1.4, 2] }, { f: x => x - 1, d: [2, 4.4] }],
          pts: [{ x: 2, y: 3, open: true }, { x: 2, y: 1, open: true }, { x: 2, y: 4 }],
          segs: [{ x1: 2, y1: 0, x2: 2, y2: 4 }, { x1: 0, y1: 1, x2: 2, y2: 1 }, { x1: 0, y1: 3, x2: 2, y2: 3 }, { x1: 0, y1: 4, x2: 2, y2: 4 }],
          xt: [[2]], yt: [[1], [3], [4]], alt: '함수 y = f(x)의 그래프. 왼쪽 선은 점 (2, 3)의 빈 점에서 끝나고, 오른쪽 선은 점 (2, 1)의 빈 점에서 시작한다. 점 (2, 4)는 속이 찬 점이다.' }),
        cap: '왼쪽 선은 높이 3으로, 오른쪽 선은 높이 1로 다가가고, 찍힌 값은 4다.'
      };
    }
  };

  FIG.contfit = {
    slider: { min: -1, max: 3, step: 0.5, value: 2.5, label: '상수 a' },
    draw(a) {
      return {
        svg: plot({ x: [-1.6, 2.6], y: [-1.6, 6], curves: [{ f: x => x * x + a, d: [-1.6, 1] }, { f: x => 3 * x - 1, d: [1, 2.6], cls: 'c2' }],
          pts: a === 1 ? [{ x: 1, y: 2 }] : [{ x: 1, y: 1 + a, open: true }, { x: 1, y: 2 }], xt: [[1]], yt: [[2]], alt: '이음매' }),
        cap: a === 1 ? 'a = 1이면 왼쪽 끝과 오른쪽 시작의 높이가 2로 같다. 이어진다.' : `왼쪽 끝의 높이 ${r2(1 + a)}, 오른쪽 시작의 높이 2. 끊겨 있다. a를 움직여 맞춰 보자.`
      };
    }
  };

  FIG.secant = {
    slider: { min: 0.1, max: 2, step: 0.1, value: 1.5, label: '두 점의 가로 간격 h' },
    draw(h) {
      h = Math.round(h * 10) / 10;
      const f = x => x * x, s = 2 + h;
      return {
        svg: plot({ x: [-0.8, 3.4], y: [-1.2, 9.5], curves: [{ f }, { f: x => 1 + 2 * (x - 1), cls: 'dash' }, { f: x => 1 + s * (x - 1), cls: 'c2' }],
          pts: [{ x: 1, y: 1 }, { x: 1 + h, y: f(1 + h) }], xt: [[1], [1 + h, '1+h']], alt: '평균변화율과 미분계수' }),
        cap: `두 점을 이은 직선의 기울기 = ${r2(s)}. h를 0에 가깝게 하면 2에 가까워진다. 그 2가 x = 1에서의 미분계수(점선, 접선의 기울기).`
      };
    }
  };

  FIG.cusp = {
    draw() {
      return {
        svg: plot({ x: [-3, 3], y: [-0.8, 3.4], curves: [{ f: Math.abs }], pts: [{ x: 0, y: 0 }],
          texts: [{ x: -2.6, y: 1.5, t: '기울기 −1' }, { x: 1.2, y: 1.5, t: '기울기 1' }], alt: '뾰족한 점' }),
        cap: 'y = |x|는 x = 0에서 이어져 있지만 꺾여 있다. 왼쪽 기울기와 오른쪽 기울기가 달라 미분가능하지 않다.'
      };
    }
  };

  FIG.tangent = {
    slider: { min: -2, max: 2, step: 0.25, value: 0.5, label: '접점의 x좌표 a' },
    draw(a) {
      const f = x => x * x * x - 3 * x, s = 3 * a * a - 3;
      return {
        svg: plot({ x: [-2.6, 2.6], y: [-4.5, 4.5], curves: [{ f }, { f: x => f(a) + s * (x - a), cls: 'c2' }], pts: [{ x: a, y: f(a) }], xt: [[a, 'a']], alt: '접선' }),
        cap: `x = ${r2(a)}에서 접선의 기울기 f′(a) = ${r2(s)}. ${s > 0 ? '양수이므로 오르는 중이다.' : s < 0 ? '음수이므로 내리는 중이다.' : '0이고 앞뒤로 부호가 바뀐다. 여기가 극값이다.'}`
      };
    }
  };

  FIG.extremum = {
    draw() {
      const f = x => x * x * x - 3 * x;
      return {
        svg: plot({ x: [-2.6, 2.6], y: [-4, 4], curves: [{ f }], pts: [{ x: -1, y: 2 }, { x: 1, y: -2 }],
          segs: [{ x1: -1, y1: 0, x2: -1, y2: 2 }, { x1: -1, y1: 2, x2: 0, y2: 2 }, { x1: 1, y1: 0, x2: 1, y2: -2 }, { x1: 0, y1: -2, x2: 1, y2: -2 }],
          xt: [[-1], [1]], yt: [[2], [-2]], texts: [{ x: -1, y: 2.5, t: '극댓값 2', a: 'am' }, { x: 1.15, y: -2.6, t: '극솟값 −2' }], alt: '극대와 극소' }),
        cap: 'y = x³ − 3x. 극값은 세로 눈금에서 읽는다. x = −1에서 극댓값 2, x = 1에서 극솟값 −2.'
      };
    }
  };

  FIG.rootscount = {
    slider: { min: -3, max: 3, step: 0.5, value: 1, label: '가로선의 높이 k' },
    draw(k) {
      const f = x => x * x * x - 3 * x, xs = [];
      if (k === 2) xs.push(-1, 2); else if (k === -2) xs.push(-2, 1);
      else {
        const g = x => f(x) - k; let a = -3;
        for (let i = 1; i <= 600; i++) { const b = -3 + i * 0.01; if (g(a) * g(b) < 0) { let lo = a, hi = b; for (let j = 0; j < 30; j++) { const mid = (lo + hi) / 2; (g(lo) * g(mid) <= 0) ? hi = mid : lo = mid; } xs.push((lo + hi) / 2); } a = b; }
      }
      return {
        svg: plot({ x: [-2.8, 2.8], y: [-4, 4], curves: [{ f }, { f: () => k, cls: 'c2' }], pts: xs.map(x => ({ x, y: k })), yt: [[2], [-2]], alt: '실근의 개수' }),
        cap: `y = x³ − 3x와 y = ${r2(k)}가 만나는 점은 ${xs.length}개. k가 극솟값 −2와 극댓값 2 사이에 있을 때만 3개다.`
      };
    }
  };

  FIG.riemann = {
    slider: { min: 2, max: 20, step: 2, value: 4, label: '직사각형의 개수' },
    draw(n) {
      const f = x => x * x / 2 + 0.5, w = 2 / n, rects = []; let sum = 0;
      for (let i = 0; i < n; i++) { const x = i * w; rects.push({ x, w, y: f(x), cls: 'bar' }); sum += f(x) * w; }
      return {
        svg: plot({ x: [-0.4, 2.6], y: [-0.4, 3.4], rects, curves: [{ f }], segs: [{ x1: 2, y1: 0, x2: 2, y2: f(2) }], xt: [[2]], alt: '작은 넓이의 합' }),
        cap: `직사각형 ${n}개의 넓이의 합 = ${sum.toFixed(3)}. 잘게 나눌수록 곡선 아래 넓이 2.333…(정적분의 값)에 가까워진다.`
      };
    }
  };

  FIG.signedarea = {
    slider: { min: 0, max: 3, step: 0.25, value: 2, label: '위끝 b' },
    draw(b) {
      const f = x => x - 1, areas = [{ f, d: [0, Math.min(b, 1)], cls: 'neg' }];
      if (b > 1) areas.push({ f, d: [1, b], cls: 'sh' });
      const I = b * b / 2 - b, A = b <= 1 ? b - b * b / 2 : 0.5 + (b - 1) * (b - 1) / 2;
      return {
        svg: plot({ x: [-0.5, 3.4], y: [-1.5, 2.5], areas, curves: [{ f }], segs: [{ x1: b, y1: 0, x2: b, y2: f(b) }], xt: [[1], [b, 'b']], alt: '부호가 있는 넓이' }),
        cap: `0부터 ${r2(b)}까지 y = x − 1의 정적분 = ${r2(I)}, 넓이 = ${r2(A)}. x축 아래(붉은 쪽)는 정적분에서 빼지고 넓이에서는 더해진다.`
      };
    }
  };

  FIG.between = {
    draw() {
      return {
        svg: plot({ x: [-2.2, 3], y: [-0.8, 5.5], areas: [{ f: x => x + 2, g: x => x * x, d: [-1, 2] }], curves: [{ f: x => x * x }, { f: x => x + 2, cls: 'c2' }],
          pts: [{ x: -1, y: 1 }, { x: 2, y: 4 }], xt: [[-1], [2]], alt: '두 곡선 사이의 넓이' }),
        cap: 'y = x²과 y = x + 2는 x = −1, 2에서 만난다. 그 사이에서 직선이 위에 있으므로 (x + 2) − x²을 −1부터 2까지 적분한다.'
      };
    }
  };

  FIG.velocity = {
    slider: { min: 0, max: 4, step: 0.5, value: 3, label: '시각 t' },
    draw(T) {
      const v = t => 2 - t, areas = [{ f: v, d: [0, Math.min(T, 2)], cls: 'sh' }];
      if (T > 2) areas.push({ f: v, d: [2, T], cls: 'neg' });
      const D = 2 * T - T * T / 2, L = T <= 2 ? D : 2 + (T - 2) * (T - 2) / 2;
      return {
        svg: plot({ x: [-0.4, 4.4], y: [-2.5, 2.6], xl: 't', yl: 'v', areas, curves: [{ f: v }], xt: [[2], [4]], yt: [[2]], alt: '속도 그래프' }),
        cap: `속도 v = 2 − t. 시각 ${r2(T)}까지 위치의 변화량 ${r2(D)}, 움직인 거리 ${r2(L)}. t = 2부터는 되돌아오므로 둘이 달라진다.`
      };
    }
  };

  FIG.starsbars = {
    draw() {
      const seq = ['o', 'o', '|', 'o', 'o', 'o', '|'], b = seq.map((c, i) => {
        const x = 40 + i * 40;
        return c === 'o' ? `<circle cx="${x}" cy="48" r="11" class="pt"/>` : `<line x1="${x}" y1="26" x2="${x}" y2="70" class="c2"/>`;
      }).join('') + `<text x="60" y="96" class="ft am">첫째 2개</text><text x="200" y="96" class="ft am">둘째 3개</text><text x="296" y="96" class="ft am">셋째 0개</text>`;
      return { svg: raw(340, 108, b, '물건과 칸막이'), cap: '사탕 5개(●)와 칸막이 2개(|)를 한 줄에 놓는 방법의 수가 나누는 방법의 수. 7자리 가운데 칸막이 자리 2개를 고르면 ₇C₂ = 21.' };
    }
  };

  FIG.condtable = {
    draw() {
      const h = `<table class="ctab"><thead><tr><th></th><th>1학년</th><th>2학년</th><th>합계</th></tr></thead><tbody>
        <tr class="on"><th>버스</th><td>6</td><td class="hit">10</td><td>16</td></tr>
        <tr><th>도보</th><td>14</td><td>10</td><td>24</td></tr><tr><th>합계</th><td>20</td><td>20</td><td>40</td></tr></tbody></table>`;
      return { svg: h, cap: '「버스로 통학하는 회원일 때」는 버스 줄 16명만 남긴다는 뜻. 그 가운데 2학년은 10명. 확률은 10/16.' };
    }
  };

  FIG.binom = {
    slider: { min: 0.1, max: 0.9, step: 0.1, value: 0.3, label: '성공 확률 p' },
    draw(p) {
      p = Math.round(p * 10) / 10;
      const n = 10, rects = []; let c = 1;
      for (let k = 0; k <= n; k++) { if (k) c = c * (n - k + 1) / k; rects.push({ x: k - 0.4, w: 0.8, y: c * Math.pow(p, k) * Math.pow(1 - p, n - k) }); }
      return {
        svg: plot({ x: [-0.8, 10.8], y: [-0.02, 0.42], xl: '횟수', noY: true, m: { r: 34 }, rects, segs: [{ x1: n * p, y1: 0, x2: n * p, y2: 0.42, cls: 'c2' }], xt: [[0], [2], [4], [6], [8], [10]], alt: '이항분포' }),
        cap: `B(10, ${r2(p)}): 10번 가운데 성공한 횟수마다의 확률. 평균은 np = ${r2(n * p)}(세로선). 막대의 높이를 모두 더하면 1.`
      };
    }
  };

  const npdf = (x, m, s) => Math.exp(-(x - m) * (x - m) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));

  // 횟수가 커질수록 이항분포의 막대가 정규분포 곡선에 겹쳐진다
  FIG.binomn = {
    slider: { min: 1, max: 4, step: 1, value: 1, label: '횟수 n', fmt: i => [10, 20, 50, 100][i - 1] },
    draw(i) {
      const n = [10, 20, 50, 100][i - 1], p = 0.3, m = n * p, sd = Math.sqrt(n * p * (1 - p));
      const lo = Math.max(0, Math.floor(m - 4 * sd)), hi = Math.min(n, Math.ceil(m + 4 * sd)), rects = [];
      let pk = Math.pow(1 - p, n), peak = 0;
      for (let k = 0; k <= hi; k++) { if (k) pk = pk * (n - k + 1) / k * p / (1 - p); if (k >= lo) { rects.push({ x: k - 0.4, w: 0.8, y: pk }); peak = Math.max(peak, pk); } }
      return {
        svg: plot({ x: [lo - 1, hi + 1], y: [-0.06 * peak, 1.25 * peak], xl: '횟수', noY: true, m: { r: 34 }, rects,
          curves: [{ f: x => npdf(x, m, sd), cls: 'c2', n: 200 }], xt: [[lo], [m, r2(m)], [hi]], alt: '이항분포와 정규분포' }),
        cap: `B(${n}, 0.3): 막대는 이항분포, 곡선은 평균 ${r2(m)}, 표준편차 ${r2(sd)}인 정규분포. 횟수가 클수록 막대가 곡선에 겹쳐진다.`
      };
    }
  };

  FIG.normal = {
    slider: { min: 5, max: 20, step: 5, value: 10, label: '표준편차 σ' },
    draw(s) {
      const f = x => npdf(x, 50, s);
      return {
        svg: plot({ x: [5, 95], y: [-0.004, 0.085], noY: true, areas: [{ f, d: [50 - s, 50 + s] }], curves: [{ f, n: 200 }], segs: [{ x1: 50, y1: 0, x2: 50, y2: f(50) }],
          xt: [[50 - s, r2(50 - s)], [50, '50'], [50 + s, r2(50 + s)]], alt: '정규분포' }),
        cap: `N(50, ${s}²): 평균 50을 가운데 둔 좌우 대칭. 색칠한 곳은 평균에서 양쪽으로 σ만큼, 지금은 ${50 - s}부터 ${50 + s}까지다. σ를 바꾸면 구간도 따라 바뀌고, 그 넓이(확률)는 늘 0.6826이다. 넓이 전체는 1.`
      };
    }
  };

  FIG.samplemean = {
    slider: { min: 1, max: 5, step: 1, value: 2, label: '표본의 크기 n', fmt: i => i * i },
    draw(i) {
      const n = i * i, s = 10 / i;
      return {
        svg: plot({ x: [15, 85], y: [-0.01, 0.21], noY: true, curves: [{ f: x => npdf(x, 50, 10), cls: 'c0', n: 200 }, { f: x => npdf(x, 50, s), n: 300 }], xt: [[30], [50], [70]], alt: '표본평균의 분포' }),
        cap: `모표준편차 10인 모집단(흐린 선)에서 ${n}개를 뽑아 낸 평균의 분포. 표준편차는 10 ÷ √${n} = ${r2(s)}. 많이 뽑을수록 좁아진다.`
      };
    }
  };

  FIG.ci = {
    slider: { min: 2, max: 10, step: 1, value: 8, label: '표본의 크기 n', fmt: i => i * i },
    draw(i) {
      const n = i * i, w = 1.96 * 4 / i, a = 50 - w, b = 50 + w, sx = v => 30 + (v - 45.5) / 9 * 280;
      const body = `<line x1="30" y1="60" x2="310" y2="60" class="ax"/>` + [46, 48, 50, 52, 54].map(v => `<line x1="${sx(v)}" y1="56" x2="${sx(v)}" y2="64" class="ax"/><text x="${sx(v)}" y="80" class="ft am">${v}</text>`).join('') +
        `<line x1="${sx(a).toFixed(1)}" y1="36" x2="${sx(b).toFixed(1)}" y2="36" class="c1 thick"/><line x1="${sx(a).toFixed(1)}" y1="28" x2="${sx(a).toFixed(1)}" y2="44" class="c1"/><line x1="${sx(b).toFixed(1)}" y1="28" x2="${sx(b).toFixed(1)}" y2="44" class="c1"/>
        <circle cx="${sx(50)}" cy="36" r="4" class="pt"/><text x="${sx(50)}" y="20" class="ft am">표본평균 50</text>`;
      return { svg: raw(340, 92, body, '신뢰구간'), cap: `σ = 4, n = ${n}: 50 ± 1.96 × 4/√${n} → ${a.toFixed(2)} ≤ m ≤ ${b.toFixed(2)}. 많이 뽑을수록 구간이 좁아진다.` };
    }
  };

  /* ── 나중에 더한 그림 ── */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const piOver = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return (n === 1 ? '' : n) + 'π' + (d === 1 ? '' : '/' + d); };
  const n3f = v => (Math.round(v * 1000) / 1000).toString().replace('-', '−');
  const sub = n => String(n).split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[+c]).join('');

  FIG.sector = {
    slider: { min: 30, max: 180, step: 30, value: 60, label: '중심각', fmt: v => v + '°' },
    draw(deg) {
      const cx = 150, cy = 150, R = 110, t = deg * Math.PI / 180;
      const P = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
      const b = `<path d="M${cx} ${cy}L${P(R, 0)}A${R} ${R} 0 0 0 ${P(R, t)}Z" class="sh"/>
        <path d="M${P(R, 0)}L${cx} ${cy}L${P(R, t)}" class="c0"/>
        <path d="M${P(R, 0)}A${R} ${R} 0 0 0 ${P(R, t)}" class="c1 thick"/>
        <path d="M${P(26, 0)}A26 26 0 0 0 ${P(26, t)}" class="c2"/>
        <text x="${cx + R / 2}" y="${cy + 15}" class="ft am">반지름 6</text>
        <text x="${(cx + (R + 16) * Math.cos(t / 2)).toFixed(1)}" y="${(cy - (R + 16) * Math.sin(t / 2) + 4).toFixed(1)}" class="ft am">호</text>
        <text x="${(cx + 44 * Math.cos(t / 2)).toFixed(1)}" y="${(cy - 44 * Math.sin(t / 2) + 4).toFixed(1)}" class="ft am">${piOver(deg, 180)}</text>`;
      return { svg: raw(300, 176, b, '부채꼴'),
        cap: `반지름 6, 중심각 ${deg}° = ${piOver(deg, 180)}. 호의 길이 = 6 × ${piOver(deg, 180)} = ${piOver(deg, 30)}. 넓이 = ½ × 6 × ${piOver(deg, 30)} = ${piOver(deg, 10)}. 각이 두 배가 되면 호도 넓이도 두 배가 된다.` };
    }
  };

  FIG.triarea = {
    slider: { min: 30, max: 150, step: 30, value: 30, label: '끼인각 C', fmt: v => v + '°' },
    draw(deg) {
      const t = deg * Math.PI / 180, k = 30, cx = 160, cy = 150, ob = deg > 90;
      const ax = cx + 6 * k, px = cx + 4 * k * Math.cos(t), py = cy - 4 * k * Math.sin(t), h = 4 * Math.sin(t);
      const b = `${px < cx ? `<path d="M${px.toFixed(1)} ${cy}L${cx} ${cy}" class="dash"/>` : ''}
        <path d="M${cx} ${cy}L${ax} ${cy}L${px.toFixed(1)} ${py.toFixed(1)}Z" class="sh"/>
        <path d="M${cx} ${cy}L${ax} ${cy}L${px.toFixed(1)} ${py.toFixed(1)}Z" class="c1"/>
        <path d="M${px.toFixed(1)} ${py.toFixed(1)}L${px.toFixed(1)} ${cy}" class="dash2"/>
        <text x="${(cx + ax) / 2}" y="${cy + 16}" class="ft am">6</text>
        <text x="${((cx + px) / 2 + (ob ? 6 : -8)).toFixed(1)}" y="${((cy + py) / 2 + (ob ? 14 : -4)).toFixed(1)}" class="ft ${ob ? 'al' : 'ae'}">4</text>
        <text x="${(px + (ob ? -5 : 5)).toFixed(1)}" y="${((cy + py) / 2 + 12).toFixed(1)}" class="ft ${ob ? 'ae' : 'al'}">높이 ${r2(h)}</text>
        <text x="${cx + (deg > 90 ? 6 : 16)}" y="${cy - 6}" class="ft al">${deg}°</text>`;
      return { svg: raw(360, 176, b, '두 변과 끼인각으로 정해지는 삼각형'),
        cap: (h % 1 > 1e-9 && 1 - h % 1 > 1e-9
          ? `높이 = 4 × sin ${deg}° = 2√3 ≈ 3.46. 넓이 = ½ × 6 × 2√3 = 6√3 ≈ 10.39.`
          : `높이 = 4 × sin ${deg}° = ${r2(h)}. 넓이 = ½ × 6 × ${r2(h)} = ${r2(3 * h)}.`)
          + (ob ? ` 각이 90°보다 크면 밑변을 늘인 선까지 높이를 잰다. ${180 - deg}°일 때와 높이가 같아 넓이도 같다.` : deg === 90 ? ' 직각일 때 높이가 가장 높아 넓이도 가장 크다.' : '') };
    }
  };

  // 합을 거꾸로 한 번 더 쌓으면 기둥의 높이가 모두 같아진다.
  function pairSum(a1, d, slider, lead = '', tail = () => '') {
    return {
      slider,
      draw(n) {
        const a = k => a1 + (k - 1) * d, top = a(1) + a(n), base = 150, x0 = 30;
        const sc = 112 / (2 * a1 + (slider.max - 1) * d), bw = Math.min(34, (270 - 4 * n) / n);
        let b = '';
        for (let k = 1; k <= n; k++) {
          const x = x0 + (k - 1) * (bw + 4), h1 = a(k) * sc, h2 = a(n + 1 - k) * sc, mid = (x + bw / 2).toFixed(1);
          b += `<rect x="${x.toFixed(1)}" y="${(base - h1).toFixed(1)}" width="${bw.toFixed(1)}" height="${h1.toFixed(1)}" class="bar"/>
            <rect x="${x.toFixed(1)}" y="${(base - h1 - h2).toFixed(1)}" width="${bw.toFixed(1)}" height="${h2.toFixed(1)}" class="neg"/>
            <text x="${mid}" y="${base + 14}" class="ft am">${a(k)}</text>
            <text x="${mid}" y="${(base - top * sc - 5).toFixed(1)}" class="ft am mut">${a(n + 1 - k)}</text>`;
        }
        b += `<text x="${x0}" y="${base + 30}" class="ft al">아래 수: 원래 차례. 위 수: 거꾸로 쌓은 것.</text>`;
        const list = n <= 6 ? Array.from({ length: n }, (_, i) => a(i + 1)).join(' + ') : `${a(1)} + ${a(2)} + … + ${a(n)}`;
        return { svg: raw(320, 188, b, '합을 거꾸로 한 번 더 쌓은 그림'),
          cap: `${lead}합 ${list}. 거꾸로 한 번 더 쌓으면 기둥 ${n}개의 높이가 모두 ${top}. 두 번 더한 것이 ${top} × ${n} = ${top * n}, 합은 그 절반 ${top * n / 2}.${tail(n)}` };
      }
    };
  }
  FIG.arithsum = pairSum(3, 4, { min: 2, max: 6, step: 1, value: 5, label: '항의 개수' });
  FIG.natsum = pairSum(1, 1, { min: 2, max: 10, step: 1, value: 10, label: 'n' }, '먼저 자연수를 그대로 더하는 경우다. ', n => ` 그래서 1부터 n까지의 합은 n(n + 1) ÷ 2. 제곱의 합은 이렇게 쌓아서는 나오지 않아 공식을 쓴다.`);

  FIG.geomsum = {
    slider: { min: 3, max: 6, step: 1, value: 5, label: '항의 개수' },
    draw(n) {
      const a = k => 3 * Math.pow(2, k), cw = 42, x0 = 40;
      const cell = (col, row, v, cls, tc) => `<rect x="${x0 + col * cw}" y="${row ? 74 : 26}" width="${cw - 6}" height="30" rx="4" class="${cls}"/><text x="${x0 + col * cw + (cw - 6) / 2}" y="${(row ? 74 : 26) + 20}" class="ft am ${tc}">${v}</text>`;
      let b = `<text x="30" y="46" class="ft ae">2S</text><text x="30" y="94" class="ft ae">S</text>`;
      for (let k = 0; k < n; k++) {
        b += cell(k + 1, 0, a(k + 1), k === n - 1 ? 'neg' : 'box', k === n - 1 ? '' : 'mut');
        b += cell(k, 1, a(k), k === 0 ? 'bar' : 'box', k === 0 ? '' : 'mut');
      }
      b += `<text x="${x0}" y="128" class="ft al">위아래로 같은 수(흐린 칸)는 빼면 지워진다.</text>`;
      return { svg: raw(350, 138, b, '합에 공비를 곱해 한 칸 밀어 놓은 그림'),
        cap: `S = ${Array.from({ length: n }, (_, k) => a(k)).join(' + ')}. 공비 2를 곱한 2S는 한 칸씩 밀린다. 2S − S에서 같은 수끼리 지워지고 ${a(n)} − 3만 남는다. S = ${a(n) - 3}. 공비가 r이면 rS − S = (r − 1)S가 남으므로 마지막에 r − 1로 나눈다(여기서는 2 − 1 = 1).` };
    }
  };

  FIG.sn = {
    slider: { min: 1, max: 5, step: 1, value: 5, label: 'n' },
    draw(n) {
      const a = k => 2 * k + 1, S = k => k * k + 2 * k, u = 8, x0 = 20;
      const row = (m, y, hot) => { let s = '', x = x0; for (let k = 1; k <= m; k++) { const w = a(k) * u; s += `<rect x="${x}" y="${y}" width="${w - 2}" height="30" rx="3" class="${hot && k === m ? 'neg' : 'bar'}"/><text x="${x + (w - 2) / 2}" y="${y + 20}" class="ft am">${a(k)}</text>`; x += w; } return s; };
      const b = `<text x="${x0}" y="22" class="ft al">S${sub(n)} = ${S(n)}</text>${row(n, 28, true)}
        ${n > 1 ? `<text x="${x0}" y="88" class="ft al">S${sub(n - 1)} = ${S(n - 1)}</text>${row(n - 1, 94, false)}` : `<text x="${x0}" y="104" class="ft al mut">뺄 앞의 합이 없다.</text>`}`;
      return { svg: raw(320, 134, b, '합에서 앞의 합을 뺀 그림'),
        cap: n === 1 ? 'S₁ = 3. 첫째항까지의 합에는 첫째항 하나만 들어 있다. 그래서 a₁ = S₁ = 3. 첫째항은 빼서 구하지 않고 이렇게 따로 구한다.'
          : `S${sub(n)} − S${sub(n - 1)} = ${S(n)} − ${S(n - 1)} = ${a(n)}. 앞의 ${n - 1}개는 두 줄에 똑같이 들어 있어 지워지고, ${n}번째 항만 남는다.` };
    }
  };

  FIG.sigma = {
    slider: { min: 1, max: 5, step: 1, value: 3, label: '시작 번호(아래에 적는 수)' },
    draw(m) {
      const a = k => 2 * k + 1, ks = [1, 2, 3, 4, 5], on = ks.filter(k => k >= m), sum = on.reduce((s, k) => s + a(k), 0);
      return {
        svg: plot({ x: [0.3, 5.9], y: [0, 13.5], xl: 'k', noY: true, rects: ks.map(k => ({ x: k - 0.32, w: 0.64, y: a(k), cls: k >= m ? 'bar' : 'box' })),
          texts: ks.map(k => ({ x: k, y: a(k) + 0.6, t: a(k), a: 'am', cls: k >= m ? '' : 'mut' })), xt: ks.map(k => [k]), alt: 'Σ로 더하는 항' }),
        cap: `k = ${m}부터 5까지 (2k + 1)을 더한다: ${on.map(a).join(' + ')}${on.length > 1 ? ' = ' + sum : ''}. 더한 것은 ${on.length}개다. 위에 적는 5는 끝 번호이지 개수가 아니다.`
      };
    }
  };

  FIG.inflim = {
    slider: { min: 2, max: 50, step: 4, value: 10, label: 'x' },
    draw(x) {
      const f = t => (2 * t * t + 3 * t) / (t * t - 1);
      return {
        svg: plot({ x: [0, 54], y: [0, 5.6], curves: [{ f, d: [1.55, 54] }], segs: [{ x1: 0, y1: 2, x2: 54, y2: 2 }, { x1: x, y1: 0, x2: x, y2: f(x) }],
          pts: [{ x, y: f(x), lab: r2(f(x)) }], xt: [[10], [20], [30], [40], [50]], yt: [[2]], alt: 'x가 커질 때 2에 다가가는 그래프' }),
        cap: `x = ${x}일 때 (2x² + 3x) ÷ (x² − 1) ${eq(f(x))}. 3x도 커지지만 x²에 견주면 차지하는 몫이 점점 작아진다. 그래서 값이 2에 가까워진다. 2가 되는 것은 아니고, 한없이 가까워지는 값이 2다.`
      };
    }
  };

  FIG.ivt = {
    slider: { min: -0.75, max: 0.75, step: 0.25, value: 0, label: '사이의 높이 k' },
    draw(k) {
      const f = x => x * x * x + x - 1;
      let lo = 0, hi = 1;
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (f(mid) < k) lo = mid; else hi = mid; }
      const c = (lo + hi) / 2;
      return {
        svg: plot({ x: [-0.35, 1.45], y: [-1.7, 1.9], curves: [{ f, cls: 'c0' }, { f, d: [0, 1] }],
          segs: [{ x1: -0.35, y1: k, x2: 1.45, y2: k, cls: 'dash2' }, { x1: c, y1: 0, x2: c, y2: k }],
          pts: [{ x: 0, y: -1, lab: 'f(0) = −1', dx: 9, dy: 14 }, { x: 1, y: 1, lab: 'f(1) = 1', dx: -8, a: 'ae' }, { x: c, y: k, cls: 'pm' }], xt: [[1]], yt: [[-1], [1]], alt: '사잇값 정리' }),
        cap: `f(0) = −1과 f(1) = 1 사이의 높이 ${r2(k)}. 그래프는 x ${eq(c)}에서 이 높이를 지난다. 끊기지 않은 그래프는 사이의 높이를 건너뛸 수 없다. 그래서 이 높이를 지나는 곳이 적어도 한 곳 있다.${k === 0 ? ' 높이 0을 지나는 곳이 방정식 f(x) = 0의 근이다.' : ''}`
      };
    }
  };

  FIG.piecediff = {
    slider: { min: 1, max: 3, step: 0.5, value: 2, label: '오른쪽 식의 기울기 b' },
    draw(b) {
      const L = x => x * x + (b - 1), R = x => b * x;
      return {
        svg: plot({ x: [-1.2, 2.7], y: [-0.6, 8.4], curves: [{ f: L, d: [-1.2, 1] }, { f: R, d: [1, 2.7], cls: 'c3' }],
          segs: b === 2 ? [] : [{ x1: 1, y1: b, x2: 2.7, y2: b + 2 * 1.7, cls: 'dash2' }], pts: [{ x: 1, y: b, lab: '이음매', dx: 8, dy: 12 }], xt: [[1]], alt: '이음매에서 꺾이거나 매끄러운 그래프' }),
        cap: b === 2 ? '왼쪽 식은 x² + 1, 오른쪽 식은 2x. 이음매 x = 1에서 값이 둘 다 2로 같고, 기울기도 양쪽 모두 2다. 매끄럽게 이어진다(미분가능).'
          : `왼쪽 식은 x²${b === 1 ? '' : ' + ' + r2(b - 1)}, 오른쪽 식은 ${b === 1 ? '' : r2(b)}x. 이음매 x = 1에서 두 식의 값이 모두 ${r2(b)}(연속). 하지만 기울기가 다르다. 왼쪽은 2, 오른쪽은 ${r2(b)}. 그래서 꺾인다(미분가능하지 않다). 점선은 왼쪽 식이 가던 방향이다.`
      };
    }
  };

  FIG.deriv = {
    slider: { min: -2, max: 2, step: 0.5, value: 1, label: '점의 자리 x' },
    draw(a) {
      const f = x => x * x * x - 3 * x, g = x => 3 * x * x - 3, s = g(a), dx = 0.9 / Math.sqrt(1 + s * s / 6);
      const dots = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
      const top = plot({ h: 150, x: [-2.7, 2.7], y: [-4.6, 4.6], yl: 'f', curves: [{ f }], segs: [{ x1: a - dx, y1: f(a) - s * dx, x2: a + dx, y2: f(a) + s * dx, cls: 'c2' }],
        pts: [{ x: a, y: f(a) }], xt: [[-2], [-1], [1], [2]], alt: '함수 f와 접선' });
      const bot = plot({ h: 150, x: [-2.7, 2.7], y: [-4.5, 10.5], yl: 'f′', curves: [{ f: g, cls: 'c3' }],
        pts: dots.filter(x => x !== a).map(x => ({ x, y: g(x), cls: 'pm', r: 2.5 })).concat([{ x: a, y: g(a), lab: r2(s) }]), xt: [[-2], [-1], [1], [2]], yt: [[9]], alt: '도함수 f′' });
      return { svg: top + bot, cap: `위: x = ${r2(a)}에서 f의 접선 기울기는 ${r2(s)}. 아래: 그 기울기를 높이로 찍은 점. 점마다의 기울기를 찍어 이으면 f′의 그래프가 된다. f′(${r2(a)}) = ${r2(s)}.` };
    }
  };

  FIG.minmax = {
    slider: { min: -1, max: 2.5, step: 0.5, value: 2, label: '구간의 오른쪽 끝' },
    draw(b) {
      const f = x => x * x * x - 3 * x, n3 = v => (Math.round(v * 1000) / 1000).toString().replace('-', '−');
      const cand = [{ x: -1.5, kind: '끝' }].concat([-1, 1].filter(c => c < b).map(x => ({ x, kind: '극값' })), [{ x: b, kind: '끝' }]);
      const vals = cand.map(c => f(c.x)), M = Math.max(...vals), m = Math.min(...vals);
      const at = v => cand.filter(c => Math.abs(f(c.x) - v) < 1e-9).map(c => r2(c.x)).join(', ');
      const say = kind => cand.filter(c => c.kind === kind).map(c => `f(${r2(c.x)}) = ${n3(f(c.x))}`).join(', ');
      return {
        svg: plot({ x: [-3.3, 3.1], y: [-3.6, 9.4], curves: [{ f, d: [-2.3, 3.1], cls: 'c0' }, { f, d: [-1.5, b], cls: 'c1 thick' }],
          segs: [{ x1: -1.5, y1: 0, x2: -1.5, y2: f(-1.5) }, { x1: b, y1: 0, x2: b, y2: f(b) }],
          pts: cand.map(c => ({ x: c.x, y: f(c.x), cls: c.kind === '끝' ? 'pt' : 'pm', lab: `(${r2(c.x)}, ${n3(f(c.x))})`, dx: c.x === -1.5 ? -8 : c.x === -1 ? -16 : c.x > 1.5 ? -8 : 7, a: c.x === -1.5 || c.x > 1.5 ? 'ae' : 'al', dy: c.x === -1.5 ? 14 : f(c.x) < 0 ? 16 : -8 })), alt: '닫힌구간에서의 최대와 최소' }),
        cap: `닫힌구간 [−1.5, ${r2(b)}]. 후보 가운데 양 끝: ${say('끝')}.${cand.some(c => c.kind === '극값') ? ' 극값: ' + say('극값') + '.' : ''} 최댓값 ${n3(M)}(x = ${at(M)}), 최솟값 ${n3(m)}(x = ${at(m)}). 구간이 바뀌면 후보를 다시 견준다.`
      };
    }
  };

  FIG.mvt = {
    slider: { min: 1, max: 2, step: 0.5, value: 2, label: '오른쪽 끝 b' },
    draw(b) {
      const f = x => x * x * x, m = b * b, c = b / Math.sqrt(3), w = 0.6;
      return {
        svg: plot({ x: [-0.5, 2.6], y: [-1.2, 9.4], curves: [{ f }], segs: [{ x1: 0, y1: 0, x2: b, y2: f(b), cls: 'c2' }, { x1: c - w, y1: f(c) - m * w, x2: c + w, y2: f(c) + m * w, cls: 'c3' }],
          pts: [{ x: 0, y: 0 }, { x: b, y: f(b) }, { x: c, y: f(c), cls: 'pm' }], xt: [[b], [c, 'c']], alt: '평균값 정리' }),
        cap: `f(x) = x³. (0, 0)에서 (${r2(b)}, ${n3f(f(b))})까지 이은 직선의 기울기는 ${r2(m)}. 이 직선과 나란한 접선이 c ≈ ${r2(c)}에서 그어진다. c는 0과 ${r2(b)} 사이에 있지만 한가운데(${r2(b / 2)})는 아니다. 정리가 말하는 것은 그런 자리가 사이에 있다는 것뿐이다.`
      };
    }
  };

  FIG.family = {
    slider: { min: -2, max: 3, step: 1, value: 3, label: '적분상수 C' },
    draw(C) {
      const Cs = [-2, -1, 0, 1, 2, 3];
      return {
        svg: plot({ x: [-2.7, 1.9], y: [-3, 7], curves: Cs.filter(k => k !== C).map(k => ({ f: x => x * x + x + k, cls: 'c0' })).concat([{ f: x => x * x + x + C }]),
          pts: [{ x: 0, y: C, lab: `(0, ${r2(C)})`, dx: 8, dy: 4 }], xt: [[-1], [1]], alt: '위아래로 옮긴 그래프들' }),
        cap: `미분하면 2x + 1이 되는 함수의 그래프는 x² + x를 위아래로 옮긴 것 모두다. 모양과 기울기는 같고 높이만 다르다. 지금은 C = ${r2(C)}. x = 0일 때의 높이도 ${r2(C)}.${C === 3 ? ' 「x = 0일 때의 값이 3」이라는 조건이 붙으면 이 하나로 정해진다.' : ''}`
      };
    }
  };

  FIG.intsplit = {
    slider: { min: 1, max: 4, step: 1, value: 2, label: '나누는 자리 c' },
    draw(c) {
      const f = x => x / 2 + 1, A1 = c * c / 4 + c, A2 = 11.25 - A1;
      return {
        svg: plot({ x: [-0.5, 5.7], y: [-0.5, 4.3], areas: [{ f, d: [0, c] }, { f, d: [c, 5], cls: 'sh2' }], curves: [{ f, d: [0, 5] }],
          segs: [{ x1: c, y1: 0, x2: c, y2: f(c) }, { x1: 5, y1: 0, x2: 5, y2: f(5) }],
          texts: [{ x: c / 2, y: 0.5, t: r2(A1), a: 'am' }, { x: (c + 5) / 2, y: 0.5, t: r2(A2), a: 'am' }], xt: [[c], [5]], alt: '구간을 나눈 넓이' }),
        cap: `0부터 ${c}까지의 넓이 ${r2(A1)}, ${c}부터 5까지의 넓이 ${r2(A2)}. 더하면 0부터 5까지의 넓이 11.25. 어디서 나눠도 합은 같다.`
      };
    }
  };

  /* ── 삼각함수와 적분의 「따라가기」 그림 ── */
  // 원점이 가운데인 원 하나. R은 원의 반지름이고, 가로와 세로의 눈금 너비가 같다
  const PI = Math.PI;
  const ring = (o, R = 1) => plot(Object.assign({ x: [-1.6 * R, 1.6 * R], y: [-1.3 * R, 1.3 * R], w: 300, h: 250, m: { l: 14, r: 14, t: 14, b: 14 } }, o,
    { curves: [{ f: x => Math.sqrt(Math.max(0, R * R - x * x)), d: [-R, R], cls: 'c0', n: 200 }, { f: x => -Math.sqrt(Math.max(0, R * R - x * x)), d: [-R, R], cls: 'c0', n: 200 }].concat(o.curves || []) }));
  // 중심에서 r만큼 떨어져 각 a에서 b까지(라디안) 도는 길. 화면의 점으로 적는다
  const turn = (cx, cy, r, a, b) => { let d = ''; for (let i = 0; i <= 60; i++) { const t = a + (b - a) * i / 60; d += (i ? 'L' : 'M') + (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy - r * Math.sin(t)).toFixed(1); } return d; };

  FIG.stback = {
    draw() {
      const cx = 150, cy = 120, L = 92, t = -210 * PI / 180, ex = cx + L * Math.cos(t), ey = cy - L * Math.sin(t), hx = cx + 46 * Math.cos(t), hy = cy - 46 * Math.sin(t);
      const b = `<path d="M30 ${cy}H270M${cx} 14V226" class="ax"/><path d="M${cx} ${cy}H${cx + L}" class="c0"/><path d="M${cx} ${cy}L${ex.toFixed(1)} ${ey.toFixed(1)}" class="c1"/>
        <path d="${turn(cx, cy, 46, 0, t)}" class="c2"/><path d="M${(hx - 8).toFixed(1)} ${(hy + 5).toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}L${(hx + 2).toFixed(1)} ${(hy + 10).toFixed(1)}" class="c2"/>
        <text x="${cx + L}" y="${cy - 7}" class="ft am">출발</text><text x="${(ex - 4).toFixed(1)}" y="${(ey - 7).toFixed(1)}" class="ft am">멈춘 선</text><text x="${cx + 40}" y="${cy + 48}" class="ft al">−210°</text>
        <text x="236" y="34" class="ft am mut">제1</text><text x="64" y="34" class="ft am mut">제2</text><text x="64" y="212" class="ft am mut">제3</text><text x="236" y="212" class="ft am mut">제4</text>`;
      return { svg: raw(300, 240, b, '오른쪽에서 출발해 시계 방향으로 210°를 돌아 왼쪽 위의 제2사분면에서 멈춘 선'), cap: '오른쪽에서 출발해 아래와 왼쪽을 지나, 왼쪽 위에서 멈춘다.' };
    }
  };
  FIG.stsector = {
    draw() {
      const cx = 170, cy = 140, r = 104, a = 3 * PI / 4, px = cx + r * Math.cos(a), py = cy - r * Math.sin(a);
      const arc = turn(cx, cy, r, 0, a);
      const b = `<path d="${arc}L${cx} ${cy}Z" class="sh"/><path d="M${cx + r} ${cy}L${cx} ${cy}L${px.toFixed(1)} ${py.toFixed(1)}" class="c1"/><path d="${arc}" class="c2 thick"/><path d="${turn(cx, cy, 20, 0, a)}" class="c0"/>
        <text x="${cx + r / 2}" y="${cy + 16}" class="ft am">4</text><text x="${cx + 12}" y="${cy - 24}" class="ft al">3π/4</text><text x="${cx + 52}" y="${cy - r + 4}" class="ft al">호의 길이 3π</text>`;
      return { svg: raw(320, 166, b, '반지름 4, 중심각 3π/4인 부채꼴. 둥근 부분이 길이 3π인 호다.'), cap: '굵은 선이 호다. 길이는 4 × 3π/4 = 3π.' };
    }
  };
  FIG.stpoint = {
    draw() {
      return {
        svg: ring({ segs: [{ x1: 0, y1: 0, x2: 3, y2: -4, cls: 'c1' }, { x1: 3, y1: 0, x2: 3, y2: -4 }], pts: [{ x: 3, y: -4, lab: 'P(3, −4)', dx: 8, dy: 12 }],
          texts: [{ x: 1.5, y: 0.35, t: '3', a: 'am' }, { x: 3.25, y: -2.1, t: '4' }, { x: 1.1, y: -2.5, t: '5', a: 'ae' }], xt: [], alt: '반지름이 5인 원과 그 위의 점 P(3, -4)' }, 5),
        cap: '원점에서 P까지의 거리가 5이므로 P는 반지름이 5인 원 위에 있다.'
      };
    }
  };
  FIG.stsign = {
    draw() {
      const k = 0.94;
      return {
        svg: ring({ segs: [{ x1: -k, y1: k * 0.9, x2: k, y2: -k * 0.9, cls: 'c2' }], pts: [{ x: 0.743, y: -0.669 }],
          texts: [{ x: -1.25, y: 1.08, t: '제2', a: 'am' }, { x: 1.25, y: 1.08, t: '제1', a: 'am' }, { x: -1.25, y: -1.18, t: '제3', a: 'am' }, { x: 1.25, y: -1.18, t: '제4', a: 'am' }], alt: '원점을 지나고 기울기가 음수인 선은 제2사분면과 제4사분면을 지난다. 그 가운데 x축 아래쪽은 제4사분면이다.' }),
        cap: '원점을 지나고 기울기가 음수인 선은 제2, 제4사분면을 지난다. 찍은 점은 그 가운데 아래쪽에 있다.'
      };
    }
  };
  FIG.stcoswave = {
    draw() {
      return {
        svg: plot({ x: [0, 2 * PI + 0.25], y: [-1.4, 1.5], h: 180, curves: [{ f: Math.cos, d: [0, 2 * PI] }], pts: [{ x: PI / 2, y: 0 }, { x: 3 * PI / 2, y: 0 }], xt: [[PI, ''], [2 * PI, '2π']], texts: [{ x: PI, y: 0.14, t: 'π', a: 'am' }], yt: [[1], [-1]], alt: 'y = cos x의 물결. 높이 1에서 출발해 x축을 두 번 지난다. 한 번은 0과 π 사이, 한 번은 π와 2π 사이다.' }),
        cap: '높이 1에서 출발한 물결이 x축을 두 번 지난다.'
      };
    }
  };
  FIG.stquarter = {
    draw() {
      const t = Math.asin(0.25), c = Math.cos(t), s = 0.25;
      return {
        svg: ring({ segs: [{ x1: 0, y1: 0, x2: c, y2: s, cls: 'c1' }, { x1: c, y1: 0, x2: c, y2: s, cls: 'c2' }, { x1: 0, y1: 0, x2: -s, y2: c, cls: 'c1' }, { x1: 0, y1: c, x2: -s, y2: c, cls: 'c2' }],
          pts: [{ x: c, y: s, lab: '처음 점', dx: 6, dy: -8 }, { x: -s, y: c, lab: '돌린 점', a: 'ae', dx: -8, dy: -6 }], alt: '처음 점의 세로 길이가, 직각만큼 돌린 점에서는 왼쪽으로 뻗은 가로 길이가 된다.' }),
        cap: '붉은 두 길이가 같다. 처음 점에서는 위로 뻗은 세로였고, 돌린 점에서는 왼쪽으로 뻗은 가로다.'
      };
    }
  };
  FIG.stamp = {
    draw() {
      return {
        svg: plot({ x: [0, 4.4], y: [-4.2, 6.2], h: 210, curves: [{ f: x => -4 * Math.cos(3 * x) + 1, n: 260 }], segs: [{ x1: 0, y1: 1, x2: 4.4, y2: 1, cls: 'dash2' }, { x1: PI / 3, y1: 1, x2: PI / 3, y2: 5, cls: 'c3' }, { x1: 2 * PI / 3, y1: 1, x2: 2 * PI / 3, y2: -3, cls: 'c3' }],
          yt: [[1]], texts: [{ x: PI / 3 + 0.08, y: 2.7, t: '4' }, { x: 2 * PI / 3 + 0.08, y: -1.5, t: '4' }], alt: '바닥에서 출발해 가운데 높이 1의 위로 4, 아래로 4만큼 오르내리는 물결' }),
        cap: '가운데 높이 1에서 위로 4, 아래로 4만큼 오르내린다.'
      };
    }
  };
  FIG.stcosline = {
    draw() {
      const X = [PI / 3, 5 * PI / 3];
      return {
        svg: plot({ x: [0, 2 * PI + 0.25], y: [-1.4, 1.5], h: 180, curves: [{ f: Math.cos, d: [0, 2 * PI] }, { f: () => 0.5, cls: 'c2' }], pts: X.map(x => ({ x, y: 0.5 })), segs: X.map(x => ({ x1: x, y1: 0, x2: x, y2: 0.5 })).concat([{ x1: PI, y1: -1.3, x2: PI, y2: 1.3 }]),
          xt: [[2 * PI, '2π']], texts: [{ x: PI + 0.1, y: 0.1, t: 'π' }], yt: [[1], [0.5, '½'], [-1]], alt: 'y = cos x의 물결과 높이 1/2인 가로선. 바닥 π를 가운데 두고 양쪽에서 한 번씩 만난다.' }),
        cap: '두 만나는 점은 바닥 x = π를 가운데 두고 대칭이다.'
      };
    }
  };
  FIG.stlaw = {
    draw() {
      const cx = 150, cy = 112, r = 92, P = [100, 210, 330].map(d => [cx + r * Math.cos(d * PI / 180), cy - r * Math.sin(d * PI / 180)]), q = P.map(p => p.map(v => v.toFixed(1)).join(' '));
      const b = `<circle cx="${cx}" cy="${cy}" r="${r}" class="c0"/><path d="M${q[0]}L${q[1]}L${q[2]}Z" class="c1"/><path d="M${q[1]}L${q[2]}" class="c2 thick"/>
        <text x="${P[0][0].toFixed(1)}" y="${(P[0][1] - 7).toFixed(1)}" class="ft am">A</text><text x="${(P[1][0] - 8).toFixed(1)}" y="${(P[1][1] + 10).toFixed(1)}" class="ft ae">B</text><text x="${(P[2][0] + 8).toFixed(1)}" y="${(P[2][1] + 10).toFixed(1)}" class="ft al">C</text>
        <text x="${(P[0][0] + 3).toFixed(1)}" y="${(P[0][1] + 30).toFixed(1)}" class="ft am">60°</text><text x="${cx}" y="${(P[1][1] + 17).toFixed(1)}" class="ft am">6</text>`;
      return { svg: raw(300, 214, b, '세 꼭짓점을 지나는 원 안의 삼각형 ABC. 각 A는 60°이고 마주 보는 변 BC의 길이는 6이다.'), cap: '굵은 변 BC가 각 A를 마주 본다. 둘레의 원이 외접원이다.' };
    }
  };
  const corner = (u, ax, ay, c, b, deg) => { const t = deg * PI / 180; return [[ax + c * u, ay], [ax + b * u * Math.cos(t), ay - b * u * Math.sin(t)]]; };
  FIG.stcosine = {
    draw() {
      const [B, C] = corner(22, 60, 176, 5, 8, 60);
      const b = `<path d="M60 176L${B[0]} 176L${C[0].toFixed(1)} ${C[1].toFixed(1)}Z" class="c1"/><path d="M${B[0]} 176L${C[0].toFixed(1)} ${C[1].toFixed(1)}" class="c2 thick"/><path d="${turn(60, 176, 20, 0, PI / 3)}" class="c0"/>
        <text x="50" y="186" class="ft ae">A</text><text x="${B[0] + 9}" y="186" class="ft al">B</text><text x="${C[0].toFixed(1)}" y="${(C[1] - 7).toFixed(1)}" class="ft am">C</text>
        <text x="115" y="192" class="ft am">5</text><text x="94" y="98" class="ft ae">8</text><text x="86" y="166" class="ft al">60°</text><text x="${((B[0] + C[0]) / 2 + 9).toFixed(1)}" y="100" class="ft al">?</text>`;
      return { svg: raw(260, 200, b, '두 변이 5와 8이고 그 사이의 각이 60°인 삼각형. 마주 보는 변 BC를 구한다.'), cap: '굵은 변 BC가 각 A를 마주 본다.' };
    }
  };
  FIG.stobtuse = {
    draw() {
      const [B, C] = corner(22, 110, 130, 8, 5, 120);
      const b = `<path d="M${C[0].toFixed(1)} 130H110" class="dash"/><path d="M110 130L${B[0]} 130L${C[0].toFixed(1)} ${C[1].toFixed(1)}Z" class="sh"/><path d="M110 130L${B[0]} 130L${C[0].toFixed(1)} ${C[1].toFixed(1)}Z" class="c1"/><path d="M${C[0].toFixed(1)} ${C[1].toFixed(1)}V130" class="c2"/>
        <text x="112" y="147" class="ft am">A</text><text x="${B[0] + 8}" y="136" class="ft al">B</text><text x="${C[0].toFixed(1)}" y="${(C[1] - 7).toFixed(1)}" class="ft am">C</text>
        <text x="200" y="147" class="ft am">8</text><text x="90" y="78" class="ft al">5</text><text x="118" y="122" class="ft al">120°</text><text x="98" y="124" class="ft ae">60°</text><text x="${(C[0] - 6).toFixed(1)}" y="88" class="ft ae">높이</text>`;
      return { svg: raw(310, 158, b, '각 A가 120°인 삼각형. C에서 내린 높이는 밑변을 A 쪽으로 늘인 선 위에 떨어진다.'), cap: '높이는 밑변을 늘인 선까지 잰다. 거기 생긴 직각삼각형에서 A 쪽의 각은 60°다.' };
    }
  };
  FIG.stint = {
    draw() {
      const f = x => 2 * x + 3;
      return {
        svg: plot({ x: [-0.6, 4.7], y: [-1, 13], h: 210, areas: [{ f, d: [1, 4] }], curves: [{ f }], segs: [{ x1: 1, y1: 0, x2: 1, y2: 5, cls: 'c0' }, { x1: 4, y1: 0, x2: 4, y2: 11, cls: 'c0' }, { x1: 0, y1: 5, x2: 1, y2: 5 }, { x1: 0, y1: 11, x2: 4, y2: 11 }], xt: [[1], [4]], yt: [[5], [11]], alt: '직선 y = 2x + 3과 x축 사이, x = 1부터 x = 4까지 색칠한 사다리꼴' }),
        cap: '색칠한 사다리꼴의 나란한 두 변은 5와 11, 그 사이의 거리는 3이다.'
      };
    }
  };
  FIG.stspan = {
    draw() {
      const X = v => 40 + v * 48, bar = (a, c, y, t, cls) => `<path d="M${X(a)} ${y}H${X(c)}M${X(a)} ${y - 5}V${y + 5}M${X(c)} ${y - 5}V${y + 5}" class="${cls}"/><text x="${(X(a) + X(c)) / 2}" y="${y - 7}" class="ft am">${t}</text>`;
      const b = `<path d="M20 100H300" class="ax"/>` + [0, 3, 5].map(v => `<path d="M${X(v)} 96V104" class="ax"/><text x="${X(v)}" y="118" class="ft am">${v}</text>`).join('') + bar(0, 5, 30, '9', 'c1') + bar(0, 3, 72, '?', 'c2') + bar(3, 5, 72, '4', 'c3');
      return { svg: raw(320, 126, b, '위에는 0부터 5까지의 구간(값 9), 아래에는 0부터 3까지의 구간(값 ?)과 3부터 5까지의 구간(값 4)을 이어 그린 선'), cap: '아래의 두 구간을 이으면 위의 전체 구간이 된다.' };
    }
  };
  FIG.starea = {
    draw() {
      const f = x => 3 * x * x - 12;
      return {
        svg: plot({ x: [-3, 3], y: [-14, 8], h: 210, areas: [{ f, d: [-2, 2], cls: 'neg' }], curves: [{ f }], pts: [{ x: -2, y: 0 }, { x: 2, y: 0 }], xt: [[-2, ''], [2, '']], texts: [{ x: -2.15, y: 0.8, t: '−2', a: 'ae' }, { x: 2.2, y: 0.8, t: '2' }, { x: 0.12, y: -13.6, t: '−12' }], alt: '곡선 y = 3x² − 12. -2와 2 사이에서 곡선과 x축으로 둘러싸인 부분을 색칠했다. 모두 x축 아래에 있다.' }),
        cap: '색칠한 부분이 모두 x축 아래에 있다.'
      };
    }
  };
  FIG.stbetween = {
    draw() {
      const f = x => 6 * x, g = x => 3 * x * x;
      return {
        svg: plot({ x: [-0.8, 2.7], y: [-1.5, 15], h: 220, areas: [{ f, g, d: [0, 2] }], curves: [{ f: g }, { f, cls: 'c2' }], pts: [{ x: 0, y: 0 }, { x: 2, y: 12 }], segs: [{ x1: 1, y1: 3, x2: 1, y2: 6, cls: 'c3' }, { x1: 2, y1: 0, x2: 2, y2: 12 }], xt: [[1], [2]], alt: '곡선 y = 3x²과 직선 y = 6x. 0과 2 사이에서 직선이 위에 있고, x = 1에 높이 3부터 6까지 세로 띠를 세웠다.' }),
        cap: 'x = 1에 세운 띠의 높이는 6 − 3이다. 직선이 위, 곡선이 아래다.'
      };
    }
  };
  FIG.stvel = {
    draw() {
      const f = t => 2 * t - 4;
      return {
        svg: plot({ x: [-0.4, 3.7], y: [-4.8, 3.4], h: 200, xl: 't', yl: 'v', areas: [{ f, d: [0, 2], cls: 'neg' }, { f, d: [2, 3] }], curves: [{ f, d: [0, 3.5] }], segs: [{ x1: 3, y1: 0, x2: 3, y2: 2 }, { x1: 0, y1: 2, x2: 3, y2: 2 }], xt: [[2], [3]], yt: [[2], [-4]],
          texts: [{ x: 0.62, y: -1.5, t: '뒤로 4', a: 'am' }, { x: 3.08, y: 0.55, t: '앞으로 1' }], alt: '속도 v = 2t − 4의 그래프. t = 0일 때 -4, t = 3일 때 2다. t = 2에서 t축과 만나고, 그 전에는 아래, 그 뒤에는 위에 있다.' }),
        cap: '뒤로 간 거리는 아래 삼각형의 넓이 4, 앞으로 간 거리는 위 삼각형의 넓이 1이다.'
      };
    }
  };

  window.FIG = FIG;
})();
