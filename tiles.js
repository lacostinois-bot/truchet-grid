// Smooth Truchet tile geometry. Unit tile [0,1]², y down. t = band width (default 1/3).
// Every edge midpoint carries a band of width t, so any arrangement joins up.
const Truchet = (() => {
  const rotP = ([x, y], k) => { for (let i = 0; i < k; i++) [x, y] = [1 - y, x]; return [x, y]; };
  const rot = (shape, k) => shape.map(p => p.C
    ? { C: rotP(p.C, k), r: p.r, a0: p.a0 + 90 * k, a1: p.a1 + 90 * k }
    : { L: rotP(p.L, k) });
  const at = (c, r, a) => [c[0] + r * Math.cos(a * Math.PI / 180), c[1] + r * Math.sin(a * Math.PI / 180)];
  const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;

  // shape -> closed list of edges
  function edges(shape) {
    const out = []; let cur = null, first = null;
    const line = to => { if (cur && !same(cur, to)) out.push({ f: cur, t: to }); if (!first) first = to; cur = to; };
    for (const p of shape) {
      if (p.L) line(p.L);
      else { const s = at(p.C, p.r, p.a0), e = at(p.C, p.r, p.a1); line(s); out.push({ f: s, t: e, c: p.C, r: p.r, a0: p.a0, a1: p.a1 }); cur = e; }
    }
    line(first);
    return out;
  }
  function area(es) {
    let A = 0;
    for (const e of es) {
      const pts = [e.f];
      if (e.c) for (let i = 1; i <= 16; i++) pts.push(at(e.c, e.r, e.a0 + (e.a1 - e.a0) * i / 16)); else pts.push(e.t);
      for (let i = 0; i < pts.length - 1; i++) A += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
    }
    return A / 2;
  }
  const reverse = es => es.slice().reverse().map(e => e.c ? { f: e.t, t: e.f, c: e.c, r: e.r, a0: e.a1, a1: e.a0 } : { f: e.t, t: e.f });
  const n = v => +v.toFixed(3);
  function pathD(shape, s, ox, oy) {
    let es = edges(shape);
    if (area(es) < 0) es = reverse(es);           // all shapes same winding → seamless union
    const P = ([x, y]) => `${n(ox + x * s)} ${n(oy + y * s)}`;
    let d = `M${P(es[0].f)}`;
    for (const e of es) d += e.c
      ? `A${n(e.r * s)} ${n(e.r * s)} 0 ${Math.abs(e.a1 - e.a0) > 180 ? 1 : 0} ${e.a1 > e.a0 ? 1 : 0} ${P(e.t)}`
      : `L${P(e.t)}`;
    return d + 'Z';
  }

  function families(t = 1 / 3) {
    const h = t / 2, a = 0.5 - h, b = 0.5 + h;
    const dotT = [{ C: [.5, 0], r: h, a0: 0, a1: 180 }];
    const dot = k => rot(dotT, k);                 // 0 top, 1 right, 2 bottom, 3 left
    const arcTR = [{ C: [1, 0], r: b, a0: 180, a1: 90 }, { C: [1, 0], r: a, a0: 90, a1: 180 }];
    const barH = [{ L: [0, a] }, { L: [1, a] }, { L: [1, b] }, { L: [0, b] }];
    const cross = [[a,0],[b,0],[b,a],[1,a],[1,b],[b,b],[b,1],[a,1],[a,b],[0,b],[0,a],[a,a]].map(L => ({ L }));
    const star = [{ L: [a, 0] }, { C: [1, 0], r: a, a0: 180, a1: 90 }, { C: [1, 1], r: a, a0: 270, a1: 180 },
                  { C: [0, 1], r: a, a0: 0, a1: -90 }, { C: [0, 0], r: a, a0: 90, a1: 0 }];
    const tee = [{ L: [a, 0] }, { C: [1, 0], r: a, a0: 180, a1: 90 }, { L: [1, b] }, { L: [0, b] }, { C: [0, 0], r: a, a0: 90, a1: 0 }];
    const fam = (name, base, nrot) => ({ name, variants: [...Array(nrot)].map((_, k) => base.map(s => rot(s, k))) });
    return [
      fam('double-arc', [arcTR, rot(arcTR, 2)], 2),
      fam('bar', [barH, dot(0), dot(2)], 2),
      fam('four-dots', [dot(0), dot(1), dot(2), dot(3)], 1),
      fam('star', [star], 1),
      fam('cross', [cross], 1),
      fam('single-arc', [arcTR, dot(3), dot(2)], 4),
      fam('t-junction', [tee, dot(2)], 4),
    ];
  }
  const tileD = (variant, s, ox = 0, oy = 0) => variant.map(sh => pathD(sh, s, ox, oy)).join('');
  // which tile edges (0 top, 1 right, 2 bottom, 3 left) a shape reaches
  function touches(shape) {
    const set = new Set(), mid = v => v > 0.01 && v < 0.99, z = v => Math.abs(v) < 1e-6;
    for (const e of edges(shape)) for (const [x, y] of [e.f, e.t]) {
      if (z(y) && mid(x)) set.add(0); if (z(x - 1) && mid(y)) set.add(1);
      if (z(y - 1) && mid(x)) set.add(2); if (z(x) && mid(y)) set.add(3);
    }
    return [...set];
  }
  const pieces = (variant, s) => variant.map(sh => ({ d: pathD(sh, s, 0, 0), touch: touches(sh) }));
  return { families, tileD, pieces };
})();
if (typeof module !== 'undefined') module.exports = Truchet;
