import { TAU, clamp, mix, smooth, rnd, axis, mul3, app, flip, unit, stand, pick, LEONIDA } from './gl.js';
import { CHARTS } from './stars.js';
const starCells = CHARTS.flatMap(chart => chart.stars.map(star => star.cell));

export const START = .1, END = 1.2e7, LAST = Math.log(END / START);
export const sizeAt = s => START * Math.exp(s), spotOf = d => Math.log(d / START);
const C = 9;                       // how far the ball rolls per step of growth, in ball radii
const LETTERS = 13;

/* ---------- the scroll roll ----------
   Everything here depends only on s, the natural log of how much the ball has grown.
   The ground is self-similar, so scrolling back up puts every find back where it was. */
export const trail = [];
{
  const rate = 30, recent = [];
  for (let i = 0; i < LAST * rate + 24; i++) {
    const s = .1 + (i + rnd(i) * .8) / rate, q = .27 + .27 * rnd(i + 400);
    let find; for (let k = 0; k < 9; k++) { find = pick(q * sizeAt(s), rnd(i + 777 + k * 41)); if (!recent.includes(find)) break; }
    trail.push({ s, q, l: (rnd(i + 90) * 2 - 1) * 1.02, spin: rnd(i + 31) * TAU, find });
    recent.push(find); if (recent.length > 5) recent.shift();
  }
  const home = spotOf(9500); let n = trail.findIndex(t => t.s > home);
  Object.assign(trail[n], { q: .6, l: 0, spin: .4, find: LEONIDA });
  trail.sort((a, b) => a.s - b.s);
}
const scenery = [];
for (let i = 0; i < LAST * 9 + 14; i++) {
  const s = (i + rnd(i + 5)) / 9 - .5, big = rnd(i + 61), q = .4 + big * big * 1.7, side = i % 2 ? 1 : -1, l = side * (2.2 + q * .9 + rnd(i + 12) * 7);
  const d = sizeAt(s), item = { s, q, l, spin: rnd(i + 3) * TAU, find: pick(q * d, rnd(i + 55)) };
  if (d > .5 && d < 90 && i % 3 === 0) item.find = { model: 'palm' }, item.q = 1 + big * .9;
  else if (i % 7 === 3 && (d < 60 || d > 2e4)) item.card = d < 60 ? (i % 2 ? 'rice' : 'radish') : 'stars', item.cell = starCells[Math.floor(i / 7) % starCells.length], item.q = d < 60 ? .55 : 1.1 + big;
  scenery.push(item);
}
export const honk = trail.find(t => t.find.model === 'car' || t.find.model === 'cab').s;
export const home = trail.find(t => t.find === LEONIDA).s;
export const letterAt = i => .1 + i * .042, letterFly = .16;
export const taken = s => { let a = 0, b = trail.length; while (a < b) { const m = (a + b) >> 1; if (trail[m].s <= s) a = m + 1; else b = m; } return a; };

const face = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const pop = x => { x = clamp(x); return x === 1 ? 1 : 1 - Math.cos(x * 7.5) * Math.exp(-x * 5); };

export function drawScroll(g, { s, t, x, y, zoom, turn = 0, look, still }) {
  const d = sizeAt(s), back = 8.6 * zoom;
  const ang = turn + look[0] * .16, ex = Math.sin(ang) * back, ez = Math.cos(ang) * back;
  g.begin({ eye: [ex, 3.1 * zoom + look[1] * .7, ez], at: [-Math.sin(ang) * 1.2, .95, -Math.cos(ang) * 1.2], shift: [x, y], d, t: still ? 0 : t, roll: { s, C } });
  const hop = still ? 0 : .03 * Math.abs(Math.sin(C * s * 1.5)), mid = [0, 1 + hop, 0];
  g.shade(0, .1, 2.5, .3);
  g.put('ball', axis(1, 0, 0, -C * s), 1, mid);
  for (let i = Math.max(0, taken(s - 2.7)); i < trail.length; i++) {
    const o = trail[i], e = o.s - s; if (e > 1.45) break;
    if (e > 0) {
      const k = Math.exp(e), z = -C * (k - 1) - .75, size = 2 * o.q * k;
      g.put(o.find.model, axis(0, 1, 0, o.spin), size, [o.l * k, 0, z], pop((1.45 - e) / .3));
      if (z > -14) g.shade(o.l * k, z, size * 1.05);
    } else stick(g, axis(1, 0, 0, C * e), unit([o.l, -1, -.75]), mid, 2 * o.q * Math.exp(.64 * e), o.spin, o.find.model, smooth(-e, 0, .02));
  }
  for (const o of scenery) {
    const e = o.s - s; if (e < -.9 || e > 1.5) continue;
    const k = Math.exp(e), z = -C * (k - 1), size = 2 * o.q * k, up = pop((1.5 - e) / .25), px = o.l * k;
    if (Math.hypot(px - ex, z - ez) < 3.4 + size * .6 || z > 6) continue;
    if (o.card) { const bob = still ? 0 : Math.abs(Math.sin(t * 3 + o.spin)) * .06 * size; g.flat(o.card, o.card === 'stars' ? [o.cell % 8 / 8, (o.cell >> 3) / 4, 1 / 8, 1 / 4] : [0, 0, 1, 1], face, size * (o.card === 'radish' ? .64 : o.card === 'rice' ? .8 : 1), size * up, [px, bob, z]); }
    else g.put(o.find.model, axis(0, 1, 0, o.spin), size, [px, 0, z], up);
    if (z > -14) g.shade(px, z, size * 1.05);
  }
  for (let i = 0; i < LETTERS; i++) {   // the title, once the ball has eaten it
    const e = letterAt(i) + letterFly - s; if (e > 0 || e < -2.7) continue;
    const R = axis(1, 0, 0, C * e), dir = unit([Math.sin(i * 2.4) * .8, -.8, -.75]), f = mul3(R, stand(dir, i * 1.7)), n = app(R, dir), w = .92 * Math.exp(.62 * e), yv = [-f[6], -f[7], -f[8]], h = w * 1.18, a = 1.1;
    g.flat('title', [i / LETTERS, 0, 1 / LETTERS, 1], [f[0], f[1], f[2], ...yv, ...n], w, h, mid.map((m, j) => m + n[j] * a - yv[j] * h / 2));
  }
  g.flush();
}
// Stand a model on the ball. dir is the outward direction, already in the ball's frame.
function stick(g, R, dir, mid, size, spin, model, k = 1) {
  const n = app(R, dir), sink = 1 - .1 * size;
  g.put(model, mul3(R, stand(dir, spin)), size, mid.map((m, j) => m + n[j] * mix(1.1, sink, k)));
}

/* ---------- the browser roll ---------- */
export class Toy {
  constructor(on) { this.on = on; this.seed = Math.random() * 1e4; this.reset(); }
  r() { return rnd(this.seed++); }
  reset() {
    Object.assign(this, { x: 0, z: 0, d: START, cam: 0, vx: 0, vz: 0, R: axis(0, 1, 0, .4), items: [], bits: [], finds: 0, time: 60, going: false, over: false, shake: 0, hop: 0, vy: 0, dash: 0, rank: 0, clock: 0 });
    for (let i = 0; i < 70; i++) this.spawn(2.6 + this.r() * 20);
  }
  spawn(far) {
    const a = this.cam + (this.r() - .5) * (this.going ? 3.4 : TAU), u = this.d / 2, big = this.r() < .24, q = big ? .85 + this.r() * 1.7 : .2 + this.r() * .42, size = q * this.d;
    if (far < 5 && big) return;
    this.items.push({ x: this.x + Math.sin(a) * far * u, z: this.z - Math.cos(a) * far * u, size, spin: this.r() * TAU, find: pick(size, this.r()), born: this.going ? this.clock : -9 });
  }
  tick(dt, ix, iy, dash) {
    this.clock += dt; this.shake = Math.max(0, this.shake - dt * 3); this.dash = Math.max(0, this.dash - dt);
    const push = Math.min(1, Math.hypot(ix, iy));
    if (!this.going && push > .15 && !this.over) { this.going = true; this.on('go'); }
    if (this.going) { const was = this.time; this.time = Math.max(0, this.time - dt); if (was > 10 && this.time <= 10) this.on('late'); if (!this.time) { this.going = false; this.over = true; this.on('end'); } }
    if (dash && this.dash <= 0 && this.going) { this.dash = 1.1; this.on('dash'); }
    this.cam += ix * push * 1.5 * dt;
    const c = Math.cos(this.cam), s = Math.sin(this.cam), top = this.over ? 0 : this.dash > .55 ? 15 : 7.6, k = 1 - Math.exp(-dt * (this.over ? 1.5 : 4.5));
    this.vx += ((ix * c - iy * s) * top - this.vx) * k; this.vz += ((ix * s + iy * c) * top - this.vz) * k;
    const v = Math.hypot(this.vx, this.vz), u = this.d / 2;
    if (v > .01) this.R = mul3(axis(this.vz / v, 0, -this.vx / v, v * dt), this.R);
    this.x += this.vx * dt * u; this.z += this.vz * dt * u;
    this.vy -= 22 * dt; this.hop = Math.max(0, this.hop + this.vy * dt); if (!this.hop) this.vy = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const o = this.items[i], X = (o.x - this.x) / u, Z = (o.z - this.z) / u, r = Math.hypot(X, Z), q = o.size / this.d;
      if (r > 30 || q < .035) { this.items.splice(i, 1); continue; }
      if (r > 1.12 + q * .8) continue;
      if (q < .72) {
        if (this.over) continue;
        this.items.splice(i, 1);
        this.bits.push({ dir: app(flip(this.R), unit([X, -.7, Z])), size: o.size, at: this.d, spin: o.spin, find: o.find });
        if (this.bits.length > 120) this.bits.shift();
        this.d *= 1 + .6 * q * q; this.finds++; this.on('find', o.find);
      } else if (this.shake <= .2) {   // too big for now
        const nx = X / r, nz = Z / r, w = this.vx * nx + this.vz * nz;
        if (w > 0) { this.vx -= 1.7 * w * nx; this.vz -= 1.7 * w * nz; this.shake = Math.min(1, w / 8); this.vy = 3; this.hop = .02; if (w > 2) this.on('bonk'); }
      }
    }
    while (this.items.length < 84) this.spawn(this.going ? 15 + this.r() * 11 : 4 + this.r() * 20);
  }
  draw(g, t, x, y, zoom) {
    const c = Math.cos(this.cam), s = Math.sin(this.cam), b = 9.4 * zoom, j = this.shake * .12 * Math.sin(t * 70), u = this.d / 2, mid = [0, 1 + this.hop, 0];
    g.begin({ eye: [-s * b + j, 3.7 * zoom + j, c * b], at: [s * 1.6, 1, -c * 1.6], shift: [x, y], d: this.d, t, roll: { free: true, x: this.x, z: this.z } });
    g.shade(0, .05, 2.5 - this.hop * .4, .3); g.put('ball', this.R, 1, mid);
    for (const o of this.items) {
      const X = (o.x - this.x) / u, Z = (o.z - this.z) / u, near = Math.min(1, Math.max(0, (b * .75 - (Z * c - X * s)) / (b * .45))), q = o.size / u * near; if (near < .05) continue;   // things shrink out of the camera's way
      g.put(o.find.model, axis(0, 1, 0, o.spin), q, [X, 0, Z], pop((this.clock - o.born) / .5)); if (X * X + Z * Z < 200) g.shade(X, Z, q * 1.05);
    }
    for (const o of this.bits) { const q = o.size / u * (this.d / o.at) ** .42; if (q > .09) stick(g, this.R, o.dir, mid, q, o.spin, o.find.model); }
    g.flush();
  }
}
