// A small WebGL2 renderer for flat-shaded paper models with ink outlines.
// Units: the ball always has radius 1, so the world shrinks as you grow.

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (x, a = 0, b = 1) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const hex = c => { const v = parseInt(c.slice(1), 16); return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

/* 3x3 rotations, column-major */
export const axis = (x, y, z, a) => {
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c];
};
export const mul3 = (a, b) => {
  const o = new Array(9);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
  return o;
};
export const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
export const flip = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// A frame whose "up" is d, spun by a. Things stuck to the ball stand on it like this.
export const stand = (d, a) => {
  const x = unit(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), z = cross(x, d), c = Math.cos(a), s = Math.sin(a);
  const X = x.map((q, i) => q * c + z[i] * s), Z = cross(X, d);
  return [...X, ...d, ...Z];
};

/* ---------- paper models ---------- */
export class Mesh {
  constructor() { this.v = []; }
  tri(a, b, c, col, mid, ha, hb, hc) {
    let n = cross(b.map((q, i) => q - a[i]), c.map((q, i) => q - a[i]));
    if (Math.hypot(...n) < 1e-9) return;
    n = unit(n);
    const out = (a[0] + b[0] + c[0]) / 3 - mid[0], ou = (a[1] + b[1] + c[1]) / 3 - mid[1], oz = (a[2] + b[2] + c[2]) / 3 - mid[2];
    if (n[0] * out + n[1] * ou + n[2] * oz < 0) { [b, c] = [c, b];[hb, hc] = [hc, hb]; n = n.map(q => -q); }
    for (const [p, h] of [[a, ha], [b, hb], [c, hc]]) this.v.push(...p, ...(this.soft ? unit(p) : n), ...unit(h || p.map((q, i) => q - mid[i])), ...col);
  }
  quad(a, b, c, d, col, mid, h) { this.tri(a, b, c, col, mid, h?.[0], h?.[1], h?.[2]); this.tri(a, c, d, col, mid, h?.[0], h?.[2], h?.[3]); }
  _t(x, y, z, r) { const m = r ? mul3(axis(0, 1, 0, r[1] || 0), mul3(axis(1, 0, 0, r[0] || 0), axis(0, 0, 1, r[2] || 0))) : null; return p => { const q = m ? app(m, p) : p; return [q[0] + x, q[1] + y, q[2] + z]; }; }
  // box, cylinder or cone, ellipsoid, ring, cut-out
  b(x, y, z, w, h, d, c, r) {
    const T = this._t(x, y, z, r), D = this._t(0, 0, 0, r), col = hex(c), mid = [x, y, z], P = (i, j, k) => T([i * w / 2, j * h / 2, k * d / 2]), H = (i, j, k) => D([i, j, k]);
    for (const f of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]]])
      this.quad(...f.map(q => P(...q)), col, mid, f.map(q => H(...q)));
    return this;
  }
  c(x, y, z, r0, r1, h, c, n = 10, r) {
    const T = this._t(x, y, z, r), D = this._t(0, 0, 0, r), col = hex(c), mid = [x, y, z], p = (i, k) => { const a = (i + .5) / n * TAU, q = k ? r1 : r0; return [Math.cos(a) * q, (k - .5) * h, Math.sin(a) * q]; };
    const H = (i, k) => { const a = (i + .5) / n * TAU; return D([Math.cos(a), k ? .8 : -.8, Math.sin(a)]); };
    for (let i = 0; i < n; i++) {
      this.quad(T(p(i, 0)), T(p(i + 1, 0)), T(p(i + 1, 1)), T(p(i, 1)), col, mid, [H(i, 0), H(i + 1, 0), H(i + 1, 1), H(i, 1)]);
      if (r1 > .001) this.tri(T([0, h / 2, 0]), T(p(i, 1)), T(p(i + 1, 1)), col, mid, D([0, 1, 0]), H(i, 1), H(i + 1, 1));
      if (r0 > .001) this.tri(T([0, -h / 2, 0]), T(p(i, 0)), T(p(i + 1, 0)), col, mid, D([0, -1, 0]), H(i, 0), H(i + 1, 0));
    }
    return this;
  }
  s(x, y, z, a, b, d, c, n = 9, r) {
    const T = this._t(x, y, z, r), D = this._t(0, 0, 0, r), cols = (Array.isArray(c) ? c : [c]).map(hex), mid = [x, y, z], m = Math.max(4, Math.round(n * .6));
    const u = (i, j) => { const la = (j / m - .5) * Math.PI, lo = i / n * TAU; return [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const f = [u(i, j), u(i + 1, j), u(i + 1, j + 1), u(i, j + 1)];
      this.quad(...f.map(q => T([q[0] * a, q[1] * b, q[2] * d])), cols[Math.floor(i * cols.length / n) % cols.length], mid, f.map(D));
    }
    return this;
  }
  t(x, y, z, R, q, c, r, n = 14) {
    const T = this._t(x, y, z, r), D = this._t(0, 0, 0, r), cols = (Array.isArray(c) ? c : [c]).map(hex), k = 6;
    const P = (i, j) => { const a = i / n * TAU, b = j / k * TAU; return [[Math.cos(a) * (R + Math.cos(b) * q), Math.sin(b) * q, Math.sin(a) * (R + Math.cos(b) * q)], [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const f = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], a = (i + .5) / n * TAU, mid = T([Math.cos(a) * R, 0, Math.sin(a) * R]);
      this.quad(...f.map(e => T(e[0])), cols[i % cols.length], mid, f.map(e => D(e[1])));
    }
    return this;
  }
  e(pts, x, y, z, d, c, r) {
    const T = this._t(x, y, z, r), D = this._t(0, 0, 0, r), col = hex(c), cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, mid = T([cx, cy, 0]);
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], h = (o, s) => D([o[0] - cx, o[1] - cy, s * .5 * Math.hypot(o[0] - cx, o[1] - cy)]);
      this.quad(T([...p, -d / 2]), T([...q, -d / 2]), T([...q, d / 2]), T([...p, d / 2]), col, mid, [h(p, -1), h(q, -1), h(q, 1), h(p, 1)]);
      for (const s of [-1, 1]) this.tri(T([cx, cy, s * d / 2]), T([...p, s * d / 2]), T([...q, s * d / 2]), col, mid, D([0, 0, s]), h(p, s), h(q, s));
    });
    return this;
  }
}

const RED = '#f2503b', ORG = '#ff9a2e', SUN = '#ffcf2b', CRM = '#fff5d8', TEA = '#17cdb8', BLU = '#3d8fe0', PUR = '#8a5bd6', PNK = '#ff6a92', INK = '#3b1d4a', GRN = '#55b844', DGN = '#2f8a4a', WHT = '#fffdf3', SND = '#ffcf7a', WET = '#e9a850', WOD = '#b5713a', GRY = '#b9c4d2', GLS = '#bfe8ff', SKN = '#ffcf9f';
const burst = (n, a, b, rot = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const t = rot + i * Math.PI / n, r = i % 2 ? b : a; return [Math.cos(t) * r, Math.sin(t) * r]; });
const wheels = (m, xs, z, r = .1) => { for (const x of xs) for (const s of [-1, 1]) m.c(x, r, s * z, r, r, .07, INK, 8, [Math.PI / 2, 0, 0]).c(x, r, s * (z + .03), r * .45, r * .45, .04, CRM, 6, [Math.PI / 2, 0, 0]); return m; };
const auto = (m, c, top = GLS) => wheels(m.b(0, .2, 0, 1, .2, .46, c).b(-.04, .38, 0, .52, .2, .4, top).b(-.04, .49, 0, .46, .04, .38, c).b(.5, .2, .15, .03, .07, .09, SUN).b(.5, .2, -.15, .03, .07, .09, SUN), [-.3, .3], .22);
const van = (m, box, cab) => wheels(m.b(-.12, .36, 0, .7, .5, .44, box).b(.36, .27, 0, .28, .34, .42, cab).b(.42, .34, 0, .18, .16, .43, GLS), [-.28, .32], .21);
const isle = (m, sand, land) => m.c(0, .05, 0, .5, .42, .1, sand, 11).c(0, .13, 0, .36, .26, .1, land, 9);
const tree = (m, x, y, z, h, s = 1) => { m.c(x, y + h / 2, z, .025 * s, .018 * s, h, WOD, 5, [.12, x * 9, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.s(x + Math.cos(a) * .1 * s, y + h - .01, z + Math.sin(a) * .1 * s, .12 * s, .022 * s, .045 * s, i % 2 ? GRN : DGN, 5, [0, -a, -.35]); } return m; };
const tower = (m, w, h, d, c, win, rows, cols) => { m.b(0, h / 2, 0, w, h, d, c); for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = (k + .5) / cols * w * .86 - w * .43, y = (r + .7) / (rows + .4) * h, q = w * .5 / cols, e = h * .42 / rows; m.b(x, y, 0, q, e, d + .015, win); m.b(0, y, (k + .5) / cols * d * .86 - d * .43, w + .015, e, d * .5 / cols, win); } return m; };

/* Every model stands on y = 0 and is about 1 across. Names come from the game's album. */
const MAKE = {
  shell: m => { for (let i = 0; i < 4; i++) m.s(.16 - i * .11, .3, 0, .13, .34 - i * .055, .3 - i * .05, i % 2 ? PNK : CRM, 8); return m.b(.06, .06, 0, .34, .06, .16, WHT); },
  cap: m => { m.c(0, .14, 0, .5, .42, .2, RED, 14).c(0, .25, 0, .36, .36, .04, CRM, 14); return m; },
  die: m => { m.b(0, .45, 0, .86, .86, .86, CRM, [0, .5, 0]); for (const [x, z] of [[0, 0], [.22, .22], [-.22, -.22]]) m.c(x, .9, z, .09, .09, .04, RED, 8); for (const [x, y] of [[-.2, .28], [.2, .62]]) m.c(x * Math.cos(.5) + .44 * Math.sin(.5), y, -x * Math.sin(.5) + .44 * Math.cos(.5), .09, .09, .04, INK, 8, [Math.PI / 2, .5, 0]); return m; },
  brick: m => { m.b(0, .2, 0, 1, .4, .5, BLU); for (const x of [-.36, -.12, .12, .36]) for (const z of [-.12, .12]) m.c(x, .45, z, .08, .08, .1, BLU, 8); return m; },
  starfish: m => m.e(burst(5, .5, .22), 0, .5, 0, .2, ORG).s(0, .5, .1, .12, .12, .06, SUN, 7).s(0, .72, .08, .05, .05, .06, SUN, 5).s(.2, .56, .08, .05, .05, .06, SUN, 5).s(-.2, .56, .08, .05, .05, .06, SUN, 5),
  duck: m => m.s(-.06, .28, 0, .42, .28, .32, SUN, 9).s(.22, .62, 0, .24, .24, .24, SUN, 9).c(.5, .58, 0, .1, .02, .16, ORG, 6, [0, 0, -Math.PI / 2]).s(.34, .68, .16, .04, .05, .04, INK, 5).s(.34, .68, -.16, .04, .05, .04, INK, 5).s(-.45, .42, 0, .12, .07, .14, SUN, 6, [0, 0, -.6]),
  tennis: m => m.s(0, .5, 0, .5, .5, .5, '#c8e83a', 12).t(0, .5, 0, .46, .06, WHT, [.7, 0, .5], 16),
  donut: m => { m.t(0, .2, 0, .3, .19, WOD, null, 14).t(0, .27, 0, .3, .165, PNK, null, 14); for (let i = 0; i < 9; i++) m.b(Math.cos(i * .7) * .3, .44, Math.sin(i * .7) * .3, .1, .03, .035, [SUN, TEA, WHT][i % 3], [0, i, 0]); return m; },
  cup: m => m.c(0, .36, 0, .22, .32, .72, WHT, 12).c(0, .36, 0, .255, .31, .3, RED, 12).c(0, .76, 0, .36, .34, .09, TEA, 12).c(.08, .94, 0, .035, .035, .36, INK, 6, [0, 0, -.25]),
  pineapple: m => { m.s(0, .34, 0, .29, .36, .29, [SUN, ORG], 10); for (let i = 0; i < 7; i++) m.c(Math.cos(i * .9) * .09, .78, Math.sin(i * .9) * .09, .07, .005, .34, i % 2 ? GRN : DGN, 4, [Math.sin(i * .9) * .5, 0, -Math.cos(i * .9) * .5]); return m; },
  camera: m => m.b(0, .32, 0, .92, .56, .34, '#4b5568').c(.1, .32, .22, .22, .2, .16, GLS, 12, [Math.PI / 2, 0, 0]).c(.1, .32, .29, .1, .1, .06, INK, 8, [Math.PI / 2, 0, 0]).b(-.28, .65, 0, .2, .1, .18, RED),
  cone: m => m.b(0, .05, 0, .72, .1, .72, ORG).c(0, .3, 0, .27, .19, .42, ORG, 12).c(0, .57, 0, .19, .135, .16, WHT, 12).c(0, .8, 0, .135, .05, .32, ORG, 12),
  melon: m => m.s(0, .34, 0, .5, .34, .34, [GRN, DGN], 14, [0, 0, 0]),
  gnome: m => m.c(0, .2, 0, .24, .17, .4, BLU, 9).s(0, .48, 0, .18, .16, .17, SKN, 8).s(0, .4, .1, .16, .19, .1, WHT, 7).c(0, .79, 0, .2, .01, .5, RED, 9).s(0, .49, .18, .05, .05, .05, PNK, 5).b(-.09, .02, .1, .13, .08, .2, INK).b(.09, .02, .1, .13, .08, .2, INK),
  lifering: m => m.t(0, .5, 0, .35, .14, [RED, RED, WHT, WHT], [Math.PI / 2, 0, 0], 16),
  cooler: m => m.b(0, .26, 0, .9, .5, .5, RED).b(0, .58, 0, .96, .14, .56, WHT).b(0, .34, .26, .2, .1, .04, WHT),
  drum: m => m.c(0, .4, 0, .24, .36, .8, WOD, 12).c(0, .82, 0, .37, .37, .06, CRM, 12).t(0, .72, 0, .35, .04, SUN),
  hydrant: m => m.c(0, .05, 0, .28, .28, .1, RED, 10).c(0, .38, 0, .19, .19, .6, RED, 10).s(0, .7, 0, .22, .18, .22, RED, 10).c(0, .9, 0, .06, .06, .1, SUN, 6).c(.2, .46, 0, .1, .1, .2, SUN, 8, [0, 0, Math.PI / 2]).c(-.2, .46, 0, .1, .1, .2, SUN, 8, [0, 0, Math.PI / 2]),
  chair: m => { for (const s of [-1, 1]) m.b(-.06, .22, s * .3, .06, .56, .05, WOD, [0, 0, .7]).b(.02, .22, s * .3, .06, .56, .05, WOD, [0, 0, -.7]); return m.b(.08, .36, 0, .5, .05, .56, TEA, [0, 0, .12]).b(-.3, .66, 0, .06, .7, .56, WHT, [0, 0, .45]).b(-.29, .66, 0, .075, .7, .18, TEA, [0, 0, .45]); },
  parasol: m => { m.c(0, .45, 0, .025, .025, .9, WHT, 6); const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, c = hex(i % 2 ? CRM : RED), p = t => [Math.cos(t) * .5, .72, Math.sin(t) * .5]; m.tri([0, 1, 0], p(a), p(b), c, [0, .6, 0]); m.tri([0, .8, 0], p(a), p(b), c.map(q => q * .8), [0, 1.2, 0]); } return m; },
  flamingo: m => m.s(0, .52, 0, .28, .18, .16, PNK, 8).c(.24, .74, 0, .05, .045, .4, PNK, 6, [0, 0, -.15]).s(.3, .94, 0, .1, .08, .08, PNK, 6).c(.42, .9, 0, .05, .01, .14, INK, 5, [0, 0, -2]).c(-.04, .2, .05, .02, .02, .42, INK, 5).c(.06, .2, -.05, .02, .02, .42, INK, 5).s(-.28, .58, 0, .14, .06, .1, '#ff8fb0', 6, [0, 0, -.5]),
  crate: m => { m.b(0, .4, 0, .78, .78, .78, WET); for (const s of [-1, 1]) m.b(0, .4, s * .4, .84, .12, .04, WOD, [0, 0, .75]).b(s * .4, .4, 0, .04, .12, .84, WOD, [.75, 0, 0]); for (const y of [.05, .76]) m.b(0, y, 0, .86, .1, .86, WOD); return m; },
  surf: m => m.s(0, .5, 0, .17, .5, .05, SUN, 10).s(0, .5, 0, .05, .5, .062, RED, 8),
  barrier: m => { for (const s of [-1, 1]) m.b(s * .36, .3, 0, .08, .6, .3, INK); for (const y of [.38, .64]) { m.b(0, y, 0, 1, .17, .1, WHT); for (let i = 0; i < 4; i++) m.b(-.36 + i * .24, y, 0, .1, .17, .12, RED); } return m; },
  meter: m => m.c(0, .32, 0, .05, .05, .64, GRY, 6).b(0, .75, 0, .3, .28, .18, BLU).s(0, .89, 0, .15, .12, .09, BLU, 8).b(0, .8, .09, .18, .12, .03, SUN),
  guest: m => m.c(-.09, .16, 0, .07, .08, .32, BLU, 6).c(.09, .16, 0, .07, .08, .32, BLU, 6).c(0, .5, 0, .18, .15, .38, PNK, 8).s(0, .82, 0, .14, .15, .14, SKN, 8).s(0, .9, -.02, .155, .1, .155, WOD, 8).c(-.28, .72, 0, .045, .04, .34, SKN, 5, [0, 0, .7]).c(.28, .72, 0, .045, .04, .34, SKN, 5, [0, 0, -.7]),
  vending: m => m.b(0, .5, 0, .56, 1, .42, RED).b(-.07, .6, .2, .34, .56, .05, GLS).b(.19, .6, .2, .08, .3, .05, CRM).b(-.07, .16, .2, .34, .1, .05, INK).b(-.14, .7, .23, .07, .14, .02, SUN).b(0, .7, .23, .07, .14, .02, TEA).b(-.14, .48, .23, .07, .14, .02, PNK).b(0, .48, .23, .07, .14, .02, ORG),
  palm: m => { m.c(-.03, .2, 0, .06, .05, .4, WOD, 6, [0, 0, -.1]).c(.02, .56, 0, .05, .04, .4, WOD, 6, [0, 0, -.16]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.s(.05 + Math.cos(a) * .22, .78 - (i % 2) * .04, Math.sin(a) * .22, .26, .035, .08, i % 2 ? GRN : DGN, 6, [0, -a, -.45]); } return m.s(.09, .7, .05, .05, .05, .05, WET, 5).s(0, .69, -.05, .05, .05, .05, WET, 5); },
  car: m => auto(m, RED), cab: m => auto(m, PNK).b(-.04, .55, 0, .18, .08, .14, SUN),
  ice: m => van(m, CRM, PNK).b(-.12, .36, 0, .72, .12, .45, PNK).c(-.1, .7, 0, .02, .1, .2, WET, 7).s(-.1, .84, 0, .12, .11, .12, WHT, 7).b(-.12, .46, .22, .34, .14, .03, GLS),
  truck: m => van(m, TEA, SUN).b(-.12, .5, .24, .44, .03, .2, RED, [.35, 0, 0]).b(-.12, .4, .22, .4, .16, .03, INK),
  bus: m => { wheels(m.b(0, .27, 0, 1, .34, .32, SUN).b(0, .18, 0, 1.01, .04, .33, INK), [-.32, .32], .15, .09); for (let i = 0; i < 5; i++) m.b(-.38 + i * .17, .34, 0, .12, .12, .33, GLS); return m.b(.5, .33, 0, .02, .16, .27, GLS); },
  sail: m => m.e([[-.42, .24], [.46, .24], [.28, 0], [-.3, 0]], 0, 0, 0, .28, RED).c(0, .6, 0, .018, .018, .76, INK, 5).e([[.03, .3], [.4, .3], [.03, .95]], 0, 0, 0, .025, CRM).e([[-.03, .34], [-.3, .34], [-.03, .86]], 0, 0, 0, .025, SUN),
  speed: m => m.e([[-.45, .26], [.52, .3], [.3, .02], [-.4, .02]], 0, 0, 0, .3, WHT).e([[-.45, .28], [.53, .32], [.48, .24], [-.45, .2]], 0, 0, 0, .32, ORG).b(-.05, .38, 0, .24, .16, .2, GLS).b(-.46, .28, 0, .12, .22, .14, INK),
  light: m => m.c(0, .06, 0, .3, .26, .12, GRY, 9).c(0, .25, 0, .18, .16, .27, WHT, 10).c(0, .48, 0, .16, .135, .2, RED, 10).c(0, .67, 0, .135, .115, .18, WHT, 10).c(0, .78, 0, .16, .16, .04, INK, 10).c(0, .85, 0, .09, .09, .1, SUN, 8).c(0, .95, 0, .13, .01, .1, RED, 10),
  turbine: m => { m.c(0, .32, 0, .035, .022, .64, WHT, 7).s(0, .65, .02, .05, .05, .09, WHT, 6); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .3; m.b(Math.cos(a) * .19, .65 + Math.sin(a) * .19, .07, .36, .05, .015, i ? WHT : TEA, [0, 0, a]); } return m; },
  jet: m => m.s(0, .24, 0, .5, .1, .1, WHT, 10).b(.02, .22, 0, .2, .025, .96, BLU, [0, .0, 0]).b(-.4, .36, 0, .14, .22, .025, RED, [0, 0, .3]).b(-.41, .27, 0, .1, .02, .34, RED).c(.04, .16, .26, .045, .045, .16, INK, 6, [0, 0, Math.PI / 2]).c(.04, .16, -.26, .045, .045, .16, INK, 6, [0, 0, Math.PI / 2]).b(.36, .28, 0, .08, .04, .12, INK),
  balloon: m => { m.s(0, .64, 0, .34, .36, .34, [RED, CRM, SUN, CRM, TEA, CRM], 12).b(0, .08, 0, .16, .14, .16, WET); for (const s of [-1, 1]) m.c(s * .1, .23, 0, .01, .01, .2, INK, 4, [0, 0, -s * .2]); return m; },
  clock: m => m.b(0, .36, 0, .24, .72, .24, WET).b(0, .72, 0, .32, .24, .32, CRM).c(0, .72, .17, .1, .1, .03, WHT, 12, [Math.PI / 2, 0, 0]).b(0, .75, .19, .018, .08, .02, INK).b(.025, .72, .19, .06, .018, .02, INK).c(0, .93, 0, .24, .01, .2, PUR, 4),
  heli: m => m.s(.08, .3, 0, .27, .19, .17, ORG, 9).s(.2, .32, 0, .17, .13, .14, GLS, 8).b(-.34, .36, 0, .44, .06, .05, ORG).b(-.54, .44, 0, .06, .2, .03, RED).b(.05, .53, 0, 1, .015, .06, INK, [0, .4, 0]).c(.05, .5, 0, .02, .02, .08, INK, 5).b(.06, .06, .14, .46, .03, .03, INK).b(.06, .06, -.14, .46, .03, .03, INK),
  blimp: m => m.s(0, .42, 0, .5, .2, .2, [PUR, SUN, PUR, CRM], 12, [0, 0, 0]).b(.04, .2, 0, .22, .09, .1, INK).b(-.42, .42, 0, .16, .36, .03, RED).b(-.42, .42, 0, .16, .03, .36, RED),
  crane: m => { for (const s of [-1, 1]) for (const z of [-.14, .14]) m.b(s * .2, .3, z, .05, .6, .05, ORG); return m.b(0, .58, 0, .5, .06, .36, ORG).b(.12, .72, 0, 1, .06, .08, SUN, [0, 0, .1]).b(-.06, .78, 0, .06, .36, .06, ORG).b(.5, .56, 0, .015, .36, .015, INK).b(.5, .36, 0, .14, .1, .1, TEA); },
  hotel: m => tower(m, .56, .84, .34, PNK, '#fff5b8', 5, 4).b(0, .87, 0, .6, .06, .38, CRM).b(0, .96, 0, .34, .1, .04, TEA),
  tower: m => tower(m, .36, .82, .36, ORG, GLS, 7, 3).b(0, .85, 0, .26, .08, .26, RED).c(0, .97, 0, .014, .005, .18, INK, 5),
  block: m => { m.b(0, .03, 0, .96, .06, .96, GRY).b(-.22, .32, -.2, .34, .54, .34, TEA).b(.22, .22, -.22, .32, .34, .32, SUN).b(.2, .4, .22, .3, .7, .3, PUR).b(-.24, .19, .22, .36, .28, .34, RED); for (let i = 0; i < 5; i++) m.b(.2, .16 + i * .12, .22, .32, .05, .32, CRM); for (let i = 0; i < 4; i++) m.b(-.22, .14 + i * .12, -.2, .36, .05, .36, INK); return m; },
  wheel: m => { m.t(0, .54, 0, .38, .025, RED, [Math.PI / 2, 0, 0], 18); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.b(Math.cos(a) * .19, .54 + Math.sin(a) * .19, 0, .38, .014, .02, CRM, [0, 0, a]).b(Math.cos(a) * .4, .54 + Math.sin(a) * .4, 0, .09, .09, .12, [SUN, TEA, PNK, ORG][i % 4]); } for (const s of [-1, 1]) m.b(s * .13, .26, .06, .035, .6, .03, INK, [0, 0, s * .46]).b(s * .13, .26, -.06, .035, .6, .03, INK, [0, 0, s * .46]); return m; },
  bridge: m => { m.b(0, .22, 0, 1.1, .05, .2, INK); for (const s of [-1, 1]) { for (const z of [-.09, .09]) { m.b(s * .3, .38, z, .05, .76, .04, RED); for (let i = 0; i < 5; i++) m.b(s * (.3 - .055 * i), .24 + (5 - i) * .045, z, .012, (5 - i) * .09, .012, CRM); } m.b(s * .3, .72, 0, .06, .05, .24, RED).b(s * .15, .45, .09, .4, .02, .02, SUN, [0, 0, s * .82]).b(s * .43, .47, .09, .56, .02, .02, SUN, [0, 0, -s * 1.1]); } return m; },
  dome: m => m.c(0, .09, 0, .46, .46, .18, CRM, 12).s(0, .18, 0, .4, .4, .4, [GLS, '#8fd4f5'], 12).c(0, .62, 0, .03, .01, .16, SUN, 5).b(0, .1, .44, .16, .18, .08, INK),
  stadium: m => m.c(0, .16, 0, .42, .5, .32, CRM, 14).c(0, .3, 0, .38, .4, .06, RED, 14).c(0, .33, 0, .27, .27, .02, GRN, 12).b(-.44, .4, 0, .03, .5, .03, INK).b(-.44, .64, 0, .05, .1, .2, SUN).b(.44, .4, 0, .03, .5, .03, INK).b(.44, .64, 0, .05, .1, .2, SUN),
  fort: m => { m.b(0, .2, 0, .8, .4, .8, SND); for (const x of [-1, 1]) for (const z of [-1, 1]) m.c(x * .38, .3, z * .38, .15, .13, .6, WET, 8).c(x * .38, .68, z * .38, .17, .01, .2, RED, 8); return m.b(0, .5, 0, .32, .44, .32, SND).b(0, .14, .41, .16, .26, .03, INK).b(0, .84, 0, .015, .24, .015, INK).b(.07, .9, 0, .14, .09, .015, RED); },
  isle: m => tree(tree(tree(isle(m, SND, GRN), -.08, .16, .05, .34), .14, .15, -.06, .26), .06, .15, .16, .22),
  peaks: m => m.c(0, .04, 0, .5, .44, .08, SND, 10).c(-.12, .36, 0, .32, .02, .62, DGN, 7).c(.2, .26, .06, .24, .02, .42, GRN, 7).c(-.12, .58, 0, .102, .015, .19, WHT, 7).c(.2, .41, .06, .076, .01, .13, WHT, 7),
  volcano: m => m.c(0, .04, 0, .5, .44, .08, SND, 10).c(0, .3, 0, .38, .13, .5, PUR, 9).c(0, .55, 0, .14, .13, .05, RED, 9).s(0, .66, 0, .08, .12, .08, ORG, 7).s(.06, .8, .02, .09, .07, .08, CRM, 6).s(-.05, .9, 0, .12, .08, .1, CRM, 6),
  reef: m => { m.s(0, .06, 0, .5, .1, .4, TEA, 10); [[-.24, .3, PNK], [-.06, .46, SUN], [.12, .36, ORG], [.28, .26, PUR], [.02, .28, RED]].forEach(([x, h, c], i) => m.c(x, h / 2 + .06, (i % 3 - 1) * .13, .055, .05, h, c, 6, [0, 0, (i - 2) * -.1]).s(x + (i - 2) * h * .06, h + .07, (i % 3 - 1) * .13, .07, .07, .07, c, 6)); return m; },
  cloud: m => { for (const [x, y, r] of [[-.28, .42, .2], [0, .5, .28], [.28, .42, .2], [.1, .36, .2], [-.12, .36, .2]]) m.s(x, y, 0, r, r * .85, r, WHT, 8); for (let i = 0; i < 4; i++) m.c(-.24 + i * .16, .1, 0, .035, .005, .14, BLU, 5); return m; },
  iceberg: m => m.c(0, .1, 0, .5, .42, .2, GLS, 7).c(-.1, .4, 0, .28, .06, .5, WHT, 6).c(.2, .28, .1, .18, .03, .3, GLS, 5),
  leonida: m => { m.e([[-.5, .12], [-.46, .3], [-.1, .28], [.1, .34], [.22, .22], [.3, 0], [.4, -.24], [.34, -.46], [.22, -.42], [.12, -.16], [.02, .06], [-.24, .1]], 0, .06, 0, .12, SND, [-Math.PI / 2, 0, 0]).e([[-.44, .15], [-.42, .26], [-.1, .24], [.08, .3], [.18, .2], [.26, 0], [.35, -.24], [.3, -.4], [.25, -.38], [.16, -.14], [.05, .1], [-.2, .14]], 0, .12, 0, .06, GRN, [-Math.PI / 2, 0, 0]); [[.3, .3, .26, PNK], [.33, .22, .34, TEA], [.26, .24, .2, SUN], [.35, .38, .18, PUR], [.2, .1, .18, ORG]].forEach(([x, z, h, c]) => m.b(x, .14 + h / 2, z, .07, h, .07, c)); return tree(tree(tree(m, -.3, .14, -.2, .2), 0, .14, -.18, .24), .1, .14, -.02, .18); },
  moon: m => m.s(0, .45, 0, .45, .45, .45, [PNK, PNK, '#ff8fb0'], 14).s(.2, .6, .33, .1, .1, .06, CRM, 7).s(-.22, .36, .36, .08, .08, .05, CRM, 7).s(0, .78, .24, .06, .06, .05, CRM, 6),
  satellite: m => { m.b(0, .45, 0, .24, .32, .24, SUN).c(0, .68, 0, .02, .02, .16, INK, 5).c(0, .78, 0, .03, .14, .08, CRM, 9); for (const s of [-1, 1]) { m.b(s * .34, .45, 0, .34, .24, .03, BLU).b(s * .16, .45, 0, .08, .03, .03, INK); for (let i = 0; i < 2; i++) m.b(s * (.28 + i * .12), .45, 0, .015, .24, .04, GLS); } return m; },
  rock: m => m.s(0, .42, 0, .46, .4, .38, '#9a7fb5', 7, [.3, .4, .2]).s(.2, .58, .24, .1, .09, .07, INK, 6).s(-.18, .3, .3, .07, .06, .05, INK, 5),
  ufo: m => { m.s(0, .34, 0, .5, .12, .5, PUR, 14).s(0, .44, 0, .24, .24, .24, GLS, 10).t(0, .34, 0, .48, .03, SUN); for (let i = 0; i < 8; i++) m.s(Math.cos(i / 8 * TAU) * .34, .27, Math.sin(i / 8 * TAU) * .34, .05, .05, .05, i % 2 ? TEA : PNK, 5); return m; },
  comet: m => m.s(.26, .5, 0, .22, .22, .22, GLS, 9).c(-.14, .5, 0, .2, .01, .72, SUN, 8, [0, 0, Math.PI / 2]).c(-.06, .5, 0, .13, .01, .76, PNK, 7, [0, 0, Math.PI / 2]),
  crystal: m => { [[0, .8, 0, TEA], [-.18, .5, .5, PUR], [.2, .56, -.42, PNK], [.06, .4, -.9, BLU]].forEach(([x, h, r, c]) => m.c(x, h * .38, 0, .11, .13, h * .7, c, 6, [0, 0, r]).c(x - Math.sin(r) * h * .43, h * .38 + Math.cos(r) * h * .43, 0, .13, .005, h * .2, c, 6, [0, 0, r])); return m.c(0, .05, 0, .36, .28, .1, '#9a7fb5', 8); },
  sun: m => m.e(burst(12, .5, .34, .1), 0, .5, 0, .16, ORG).s(0, .5, 0, .29, .29, .2, SUN, 14),
  ringed: m => m.s(0, .45, 0, .3, .3, .3, [PUR, PUR, '#ad86f5'], 13).t(0, .45, 0, .45, .045, SUN, [.35, 0, .25], 22).t(0, .45, 0, .37, .022, CRM, [.35, 0, .25], 20),
  galaxy: m => { m.s(0, .5, 0, .14, .11, .14, CRM, 9); for (let k = 0; k < 2; k++) for (let i = 1; i < 13; i++) { const a = k * Math.PI + i * .34, r = .09 + i * .034; m.s(Math.cos(a) * r, .5 + Math.sin(a) * r * .5, Math.sin(a) * r, .085 - i * .0045, .055 - i * .002, .085 - i * .0045, [PNK, PUR, TEA, BLU][(i >> 1) % 4], 5); } return m; },
  twins: m => m.s(-.24, .36, 0, .25, .25, .25, TEA, 11).s(.26, .56, .06, .21, .21, .21, SUN, 11).t(0, .46, 0, .46, .012, CRM, [.3, 0, .35], 20),
  gate: m => m.t(0, .5, 0, .4, .09, [BLU, PUR, PNK, TEA], [Math.PI / 2, 0, 0], 16).c(0, .5, 0, .32, .32, .03, INK, 14, [Math.PI / 2, 0, 0]).e(burst(5, .16, .07), 0, .5, .03, .03, SUN),
  hole: m => m.s(0, .5, 0, .24, .24, .24, INK, 12).t(0, .5, 0, .4, .07, [ORG, RED, SUN], [.25, 0, .2], 20).t(0, .5, 0, .3, .02, CRM, [.25, 0, .2], 18),
  pearl: m => m.s(0, .45, 0, .45, .45, .45, [CRM, GLS, '#ffe0ea'], 15)
};

// Smallest and largest diameter in metres, model, album name, icon on the goods sheet.
export const FINDS = [
  [0, .5, 'shell', 'Cowrie shell', 13], [0, .5, 'cap', 'Bottle cap', 11], [0, .5, 'die', 'Lucky die', 21], [0, .6, 'brick', 'Toy brick', 5], [0, .7, 'starfish', 'Starfish', 34], [.04, .8, 'duck', 'Toy duck', 21], [0, .6, 'tennis', 'Tennis ball', 4], [.03, .8, 'donut', 'Donut', 10],
  [.1, 1.4, 'cup', 'Coffee', 0], [.12, 1.6, 'pineapple', 'Pineapple', 36], [.1, 1.2, 'camera', 'Compact camera', 1], [.15, 2.6, 'cone', 'Safety cone', 3], [.15, 1.6, 'melon', 'Watermelon', 10], [.2, 2.4, 'gnome', 'Garden gnome', 22], [.3, 2.6, 'lifering', 'Life ring', 10], [.3, 2.4, 'cooler', 'Camp cooler', 6], [.3, 2.2, 'drum', 'Bongo drum', 7],
  [.6, 4, 'hydrant', 'Fire hydrant', 7], [.6, 4.5, 'chair', 'Beach chair', 8], [.9, 7, 'parasol', 'Parasol', 20], [.6, 4, 'flamingo', 'Lawn flamingo', 22], [.7, 5, 'crate', 'Wood crate', 5], [.9, 6, 'surf', 'Surfboard', 16], [.9, 6, 'barrier', 'Road barrier', 18], [.9, 5, 'meter', 'Parking meter', 38], [1.2, 6, 'guest', 'Passenger', 22], [1.2, 7, 'vending', 'Vending machine', 11],
  [2, 26, 'car', 'Parked car', 23], [2, 26, 'cab', 'Pink cab', 23], [2.4, 34, 'ice', 'Ice cream van', 25], [3, 44, 'bus', 'School bus', 25], [2.4, 40, 'sail', 'Dune ferry', 24], [2.4, 40, 'speed', 'Rescue boat', 24], [2.4, 40, 'truck', 'Food truck', 25],
  [9, 150, 'light', 'Lighthouse', 35], [10, 170, 'turbine', 'Wind turbine', 26], [10, 150, 'jet', 'Jumbo jet', 26], [8, 120, 'balloon', 'Weather balloon', 10], [10, 150, 'clock', 'Clock tower', 35], [7, 90, 'heli', 'News chopper', 26], [12, 190, 'blimp', 'Airship', 26], [12, 190, 'crane', 'Port crane', 29],
  [32, 900, 'hotel', 'Pink hotel', 28], [32, 900, 'tower', 'Citrus Tower', 28], [40, 1200, 'block', 'City block', 28], [30, 800, 'wheel', 'Marina wheel', 30], [40, 1000, 'bridge', 'Toll bridge', 29], [30, 800, 'dome', 'Glass atrium', 28], [40, 1000, 'stadium', 'City stadium', 28], [40, 1100, 'fort', 'Sea fort', 28],
  [220, 16000, 'isle', 'Barrier key', 31], [260, 16000, 'peaks', 'Twin peaks', 31], [260, 16000, 'volcano', 'Cinder cone', 31], [260, 14000, 'reef', 'Coral cay', 31], [400, 22000, 'cloud', 'Rain cloud', 31], [400, 18000, 'iceberg', 'Ice floe', 31],
  [5000, 3e5, 'moon', 'Soda moon', 33], [4000, 2e5, 'satellite', 'Lunar lab', 32], [5000, 4e5, 'rock', 'Asteroid', 33], [4000, 3e5, 'ufo', 'Wandering UFO', 32], [5000, 4e5, 'comet', 'Ice comet', 34], [5000, 3e5, 'crystal', 'Crystal reef', 33],
  [8e4, 1e12, 'sun', 'Red dwarf', 34], [8e4, 1e12, 'ringed', 'Orchid nebula', 33], [1.4e5, 1e12, 'galaxy', 'Spiral galaxy', 34], [1e5, 1e12, 'twins', 'Twin moons', 33], [1.4e5, 1e12, 'gate', 'Star gate', 32], [1.4e5, 1e12, 'hole', 'Black hole', 33], [8e4, 1e12, 'pearl', 'Giant pearl', 33]
].map(([lo, hi, model, name, icon]) => ({ lo, hi, model, name, icon }));
export const LEONIDA = { model: 'leonida', name: 'Leonida', icon: 31 };
export const pick = (size, r) => { const f = FINDS.filter(q => size >= q.lo && size < q.hi); return f[Math.floor(r * f.length) % f.length] || FINDS[0]; };

/* ---------- colours by size: sand, lawn, street, coast, sky, space ---------- */
const STAGE = [ // diameter, sky rays, ground rays, rim, night
  [.1, '#7fdccb', '#a6ecd8', '#ffcf86', '#ffdca0', '#fff0c9', 0],
  [.62, '#7fdccb', '#a6ecd8', '#ffcf86', '#ffdca0', '#fff0c9', 0],
  [.86, '#83dcdf', '#aeeaea', '#3f9f48', '#4fb155', '#a6e35f', 0],
  [3, '#83dcdf', '#aeeaea', '#3f9f48', '#4fb155', '#a6e35f', 0],
  [4.1, '#8fd6f2', '#b9e8f8', '#9087ab', '#9d94b8', '#d6cde4', 0],
  [9, '#f7c6d4', '#fcd8de', '#9087ab', '#9d94b8', '#d6cde4', 0],
  [15, '#ffbf86', '#ffd19f', '#9087ab', '#9d94b8', '#d6cde4', 0],
  [45, '#ff9e86', '#ffb396', '#14a8b8', '#25b8c4', '#8ff0e0', 0],
  [500, '#f5749a', '#fb8daa', '#1487b8', '#2098c6', '#83e4ff', .1],
  [4000, '#8a5bd6', '#9a6ee0', '#2a68c9', '#3a7bd8', '#a9d6ff', .5],
  [3e4, '#4a2f86', '#573a98', '#5836a0', '#6645b0', '#c39aff', .9],
  [6e5, '#241447', '#2f1c5a', '#3a2272', '#452b82', '#ad86f5', 1],
  [1e8, '#1b0f38', '#26174a', '#33206a', '#3f2a7c', '#ff9ec0', 1]
].map(([d, ...c]) => [Math.log(d), ...c.map(q => typeof q === 'string' ? hex(q) : q)]);
export const stage = d => {
  const l = Math.log(d); let i = 0; while (i < STAGE.length - 2 && l > STAGE[i + 1][0]) i++;
  const a = STAGE[i], b = STAGE[i + 1], t = smooth(l, a[0], b[0]);
  return { k: [1, 2, 3, 4, 5].map(j => a[j].map((q, n) => mix(q, b[j][n], t))), night: mix(a[6], b[6], t) };
};

/* ---------- programs ---------- */
const HEAD = '#version 300 es\nprecision highp float;\n';
const MESH_V = HEAD + `layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 h;layout(location=3) in vec3 c;
uniform mat4 V,M;uniform float ink,cap,bend;out vec3 C,N;
void main(){vec4 w=M*vec4(p,1.);mat3 R=mat3(M);vec4 q=w;q.y-=bend*dot(w.xz,w.xz);float d=(V*q).w;
if(ink>0.)w.xyz+=normalize(R*h)*min(ink*d,cap);w.y-=bend*dot(w.xz,w.xz);gl_Position=V*w;N=normalize(R*n);C=c;}`;
const MESH_F = HEAD + `in vec3 C,N;uniform float ink;uniform vec3 L,tint;uniform float glow;out vec4 o;
void main(){if(ink>0.){o=vec4(.231,.114,.29,1.);return;}
float d=dot(normalize(N),L)*.5+.5;float k=.5*smoothstep(.36,.4,d)+.5*smoothstep(.66,.7,d);
vec3 c=C*mix(vec3(.66,.55,.80),vec3(1.05,1.04,1.),k);o=vec4(mix(c,tint,glow),1.);}`;
const FLOOR_V = HEAD + `layout(location=0) in vec2 p;uniform mat4 V;uniform float bend;out vec2 q;
void main(){q=p;gl_Position=V*vec4(p.x,-bend*dot(p,p),p.y,1.);}`;
const FLOOR_F = HEAD + `in vec2 q;uniform float s,C,mode,k0,k1,fade;uniform vec2 oa,ob;uniform vec3 g0,g1,g2;out vec4 o;
float H(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float dash(vec2 u,vec2 r){vec2 i=floor(u),f=fract(u)-.5;float a=H(i);vec2 e=abs(f-vec2(a*1.2-.2,0.))-r;float d=max(e.x,e.y),w=min(fwidth(d),.5);return a>.32?0.:1.-smoothstep(-.01,.01+w,d);}
void main(){float R=length(q);vec3 c;
if(mode<.5){vec2 v=q-vec2(0.,C);float a=atan(v.x,-v.y),l=log(length(v))+s,x=a*28./6.28318;float e=abs(fract(x)-.5)-.25,w=fwidth(x);
c=mix(g0,g1,smoothstep(-w,w,e));c=mix(c,g2,.6*dash(vec2(a*22.,l*13.),vec2(.3,.09)));}
else{float x=dash(q*k0+oa,vec2(.34,.06)),y=dash(q*k1+ob,vec2(.34,.06));vec2 z=floor((q*k1+ob)*.25),z0=floor((q*k0+oa)*.25);
float m=mod(z.x+z.y,2.),m0=mod(z0.x+z0.y,2.);c=mix(g0,g1,mix(m0,m,fade));c=mix(c,g2,.6*mix(x,y,fade));}
c=mix(c,g2,smoothstep(12.5,17.,R));o=vec4(c,1.);}`;
const SKY_V = HEAD + `out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p*2.-1.;gl_Position=vec4(u,.9999,1.);}`;
const SKY_F = HEAD + `in vec2 u;uniform vec2 mid;uniform float asp,t,night,px,bow;uniform vec3 k0,k1;out vec4 o;
float H(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 v=vec2((u.x-mid.x)*asp,u.y-mid.y);float a=atan(v.x,v.y)*28./6.28318+t*.05,r=length(v),w=px*28./6.28318/max(r,.02);
vec3 c=mix(k0,k1,smoothstep(-w,w,abs(fract(a)-.5)-.25));
vec2 g=v*7.,i=floor(g),f=fract(g)-.5;float h=H(i+7.);vec2 j=(vec2(H(i+3.),H(i+9.))-.5)*.6;float d=length(f-j),z=mix(.03+h*.07,.02+h*.03,night);
if(h>mix(.72,.45,night)){vec3 e=h>.9?vec3(1.,.88,.29):h>.8?vec3(1.,.7,.77):vec3(1.,.96,.85);float tw=mix(1.,.55+.45*sin(t*2.+h*60.),night);c=mix(c,e,(1.-smoothstep(z-px*4.,z+px*4.,d))*.85*tw);}
float R=2.6,b=(R+bow-length(v+vec2(0.,R)))/(bow/6.);
if(b>-1.&&bow>.001){float q=px*5./bow;vec3 e=mix(c,vec3(.949,.314,.231),smoothstep(-q,q,b));e=mix(e,vec3(1.,.604,.18),smoothstep(-q,q,b-1.));e=mix(e,vec3(1.,.878,.29),smoothstep(-q,q,b-2.));e=mix(e,vec3(1.,.961,.847),smoothstep(-q,q,b-3.));e=mix(e,vec3(.239,.561,.878),smoothstep(-q,q,b-4.));e=mix(e,vec3(.541,.357,.839),smoothstep(-q,q,b-5.));
c=e;}
o=vec4(c,1.);}`;
const CARD_V = HEAD + `layout(location=0) in vec2 p;uniform mat4 V,M;uniform float bend;uniform vec4 cut;out vec2 t;
void main(){vec4 w=M*vec4(p.x,p.y,0.,1.);w.y-=bend*dot(w.xz,w.xz);gl_Position=V*w;t=cut.xy+vec2(p.x+.5,1.-p.y)*cut.zw;}`;
const CARD_F = HEAD + `in vec2 t;uniform sampler2D T;out vec4 o;void main(){o=texture(T,t);if(o.a<.4)discard;o=vec4(o.rgb/max(o.a,.01),1.);}`;
const DISC_F = HEAD + `in vec2 t;uniform float a;out vec4 o;void main(){float d=length(t-.5)*2.;float k=(1.-smoothstep(.86,.98,d))*a;o=vec4(vec3(.231,.114,.29)*k,k);}`;

export class Stage {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.bend = .0125; this.meshes = {}; this.now = null; this.night = 0;
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
      gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
    };
    this.mesh = prog(MESH_V, MESH_F); this.floor = prog(FLOOR_V, FLOOR_F); this.sky = prog(SKY_V, SKY_F); this.card = prog(CARD_V, CARD_F); this.disc = prog(CARD_V, DISC_F);
    const vao = (data, sizes) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); const step = sizes.reduce((x, y) => x + y); let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, step * 4, o * 4); o += n; }); return { a, n: data.length / step }; };
    this.vao = vao;
    const f = [], rings = 34, seg = 64, P = (i, j) => { const r = 34 * (i / rings) ** 1.4, a = j / seg * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; };
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; f.push(...a, ...b, ...c, ...a, ...c, ...d); }
    this.ground = vao(f, [2]); this.quad = vao([-.5, 0, .5, 0, .5, 1, -.5, 0, .5, 1, -.5, 1], [2]); this.none = gl.createVertexArray();
    const ball = Object.assign(new Mesh(), { soft: true }), cols = ['#f05b4c', '#fff2d7', '#16b5b8', '#ffc540', '#f05b4c', '#fff2d7', '#16b5b8', '#ffc540'];
    const u = (i, j) => { const la = (j / 16 - .5) * Math.PI, lo = i / 32 * TAU; return [Math.sin(la), Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo)]; };
    for (let i = 0; i < 32; i++) for (let j = 0; j < 16; j++) ball.quad(u(i, j), u(i + 1, j), u(i + 1, j + 1), u(i, j + 1), hex(j === 0 || j === 15 ? '#fffdf3' : cols[i >> 2]), [0, 0, 0]);
    this.meshes.ball = vao(ball.v, [3, 3, 3, 3]);
    this.tex = {};
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }
  model(name) { return this.meshes[name] ||= this.vao(MAKE[name](new Mesh()).v, [3, 3, 3, 3]); }
  warm() { const left = Object.keys(MAKE).filter(k => !this.meshes[k]); const go = () => { for (let i = 0; i < 3 && left.length; i++) this.model(left.pop()); if (left.length) setTimeout(go, 30); }; go(); }
  image(name, src) {
    const gl = this.gl, img = new Image(); this.tex[name] = null;
    img.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.tex[name] = t; };
    img.src = src;
  }
  canvasTexture(name, c) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.tex[name] = t; }
  resize() {
    const c = this.canvas, dpr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.75 : 2) * (this.quality || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.asp = w / Math.max(1, h);
  }
  // eye and target in ball units; shift moves the picture on screen without changing the view
  begin({ eye, at, shift = [0, 0], fov = .62, d, t, roll, bow = .3 }) {
    const gl = this.gl, { k, night } = stage(d); this.resize(); this.night = night; this.k = k;
    const z = unit(eye.map((q, i) => q - at[i])), x = unit(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), n = .1, e = 90, D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const vm = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -D(x, eye), -D(y, eye), -D(z, eye), 1], pm = [f / this.asp, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], (e + n) / (n - e), -1, 0, 0, 2 * e * n / (n - e), 0], V = this.V = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let i = 0; i < 4; i++) s += pm[i * 4 + r] * vm[c * 4 + i]; V[c * 4 + r] = s; }
    const w = unit([-.42, .82, .52]);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(...k[0], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // horizon: the highest point of the bent ground straight ahead
    const dir = unit([at[0] - eye[0], 0, at[2] - eye[2]]); let top = -9; for (let i = 4; i < 34; i++) { const p = this.project([dir[0] * i, -this.bend * i * i, dir[2] * i]); if (p[2] > 0) top = Math.max(top, p[1]); }
    this.horizon = top;
    gl.useProgram(this.sky.p); gl.bindVertexArray(this.none); let u = this.sky.u;
    gl.uniform2f(u.mid, shift[0], top); gl.uniform1f(u.asp, this.asp); gl.uniform1f(u.t, t); gl.uniform1f(u.night, night); gl.uniform1f(u.px, 1.5 / this.canvas.height); gl.uniform1f(u.bow, bow); gl.uniform3fv(u.k0, k[0]); gl.uniform3fv(u.k1, k[1]);
    gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    gl.useProgram(this.floor.p); gl.bindVertexArray(this.ground.a); u = this.floor.u;
    gl.uniformMatrix4fv(u.V, false, V); gl.uniform1f(u.bend, this.bend); gl.uniform3fv(u.g0, k[2]); gl.uniform3fv(u.g1, k[3]); gl.uniform3fv(u.g2, k[4]);
    if (roll.free) {   // two sizes of pattern, cross-faded, so the ground never runs out of detail
      const l = Math.log2(d), a = Math.floor(l), P = 512, m = q => ((q % P) + P) % P, sa = 2 ** a, sb = sa * 2;
      gl.uniform1f(u.mode, 1); gl.uniform1f(u.fade, l - a); gl.uniform1f(u.k0, d / 2 / sa); gl.uniform1f(u.k1, d / 2 / sb); gl.uniform2f(u.oa, m(roll.x / sa), m(roll.z / sa)); gl.uniform2f(u.ob, m(roll.x / sb), m(roll.z / sb));
    } else { gl.uniform1f(u.mode, 0); gl.uniform1f(u.s, roll.s % 100); gl.uniform1f(u.C, roll.C); }
    gl.drawArrays(gl.TRIANGLES, 0, this.ground.n);
    gl.useProgram(this.mesh.p); gl.uniformMatrix4fv(this.mesh.u.V, false, V); gl.uniform1f(this.mesh.u.bend, this.bend); gl.uniform3fv(this.mesh.u.L, w);
    for (const q of [this.card, this.disc]) { gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.V, false, V); gl.uniform1f(q.u.bend, this.bend); }
    this.jobs = []; this.cards = []; this.discs = [];
  }
  project(p) { const V = this.V, w = V[3] * p[0] + V[7] * p[1] + V[11] * p[2] + V[15]; return [(V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12]) / w, (V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13]) / w, w]; }
  // queue things, then flush them in passes
  put(name, R, s, p, sy = 1) { this.jobs.push([this.model(name), [R[0] * s, R[1] * s, R[2] * s, 0, R[3] * s * sy, R[4] * s * sy, R[5] * s * sy, 0, R[6] * s, R[7] * s, R[8] * s, 0, p[0], p[1], p[2], 1], s]); }
  shade(x, z, r, a = .2) { this.discs.push([[r, 0, 0, 0, 0, 0, r, 0, 0, 1, 0, 0, x, .012, z - r / 2, 1], a]); }
  flat(tex, cut, R, w, h, p) { if (this.tex[tex]) this.cards.push([tex, cut, [R[0] * w, R[1] * w, R[2] * w, 0, R[3] * h, R[4] * h, R[5] * h, 0, R[6], R[7], R[8], 0, ...p, 1]]); }
  flush() {
    const gl = this.gl; let u = this.disc.u;
    gl.useProgram(this.disc.p); gl.bindVertexArray(this.quad.a); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform4f(u.cut, 0, 0, 1, 1); gl.disable(gl.DEPTH_TEST);
    for (const [m, a] of this.discs) { gl.uniformMatrix4fv(u.M, false, m); gl.uniform1f(u.a, a); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.useProgram(this.mesh.p); u = this.mesh.u; gl.enable(gl.CULL_FACE); gl.uniform1f(u.glow, 0);
    for (const pass of [0, 1]) {
      gl.cullFace(pass ? gl.FRONT : gl.BACK); gl.uniform1f(u.ink, pass ? .0032 : 0);
      for (const [g, m, s] of this.jobs) { gl.bindVertexArray(g.a); gl.uniformMatrix4fv(u.M, false, m); if (pass) gl.uniform1f(u.cap, s * .035); gl.drawArrays(gl.TRIANGLES, 0, g.n); }
    }
    gl.disable(gl.CULL_FACE); gl.useProgram(this.card.p); u = this.card.u; gl.bindVertexArray(this.quad.a); gl.activeTexture(gl.TEXTURE0);
    for (const [t, c, m] of this.cards) { gl.bindTexture(gl.TEXTURE_2D, this.tex[t]); gl.uniform4f(u.cut, ...c); gl.uniformMatrix4fv(u.M, false, m); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  }
}

export const sizeText = d => d < .995 ? `${Math.max(1, Math.round(d * 100))} cm` : d < 9.995 ? `${d.toFixed(2)} m` : d < 99.95 ? `${d.toFixed(1)} m` : d < 999.5 ? `${Math.round(d)} m` : d < 9995 ? `${(d / 1000).toFixed(2)} km` : d < 99950 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d / 1000).toLocaleString('en-US')} km`;
