// Cut-paper edges, King Sol's rainbow and the size blossom. No plain rectangles allowed.
import { TAU, clamp, mix, smooth } from './gl.js';
const NS = 'http://www.w3.org/2000/svg';
const RB = ['#f2503b', '#ff9a2e', '#ffe04a', '#fff5d8', '#3d8fe0', '#8a5bd6'];
const svg = (tag, a = {}, kids = []) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
const n1 = x => x.toFixed(1);

// Points and outward normals around a rounded rectangle, evenly spaced.
function rim(w, h, r, gap) {
  r = Math.min(r, w / 2, h / 2);
  const run = [[r, 0, w - r, 0], [w, r, w, h - r], [w - r, h, r, h], [0, h - r, 0, r]], mid = [[w - r, r], [w - r, h - r], [r, h - r], [r, r]], arc = Math.PI / 2 * r, total = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 4 * arc, n = Math.max(8, Math.round(total / gap)), out = [];
  for (let i = 0; i < n; i++) {
    let d = i / n * total;
    for (let k = 0; k < 4; k++) {
      const [x0, y0, x1, y1] = run[k], l = Math.hypot(x1 - x0, y1 - y0), a0 = -Math.PI / 2 + k * Math.PI / 2;
      if (d <= l) { const t = l ? d / l : 0; out.push([mix(x0, x1, t), mix(y0, y1, t), Math.cos(a0), Math.sin(a0)]); break; }
      d -= l;
      if (d <= arc) { const a = a0 + d / (r || 1); out.push([mid[k][0] + Math.cos(a) * r, mid[k][1] + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); break; }
      d -= arc;
    }
  }
  return out;
}
export function ripple(w, h, { r = 26, wave = 30, amp = 3, t = 0 } = {}) {
  const p = rim(w, h, r, wave / 4).map(([x, y, a, b], i, all) => { const k = Math.sin(i / all.length * TAU * Math.round(all.length / 4) + t) * amp; return [x + a * k, y + b * k]; });
  return p.map((q, i) => { const z = p[(i + 1) % p.length]; return (i ? '' : `M${n1((p.at(-1)[0] + q[0]) / 2)} ${n1((p.at(-1)[1] + q[1]) / 2)}`) + `Q${n1(q[0])} ${n1(q[1])} ${n1((q[0] + z[0]) / 2)} ${n1((q[1] + z[1]) / 2)}`; }).join('') + 'Z';
}
export function cloud(w, h, { r = 30, wave = 34 } = {}) {
  const p = rim(w, h, r, wave); return p.map((q, i) => { const z = p[(i + 1) % p.length], l = Math.hypot(z[0] - q[0], z[1] - q[1]); return (i ? '' : `M${n1(q[0])} ${n1(q[1])}`) + `A${n1(l * .56)} ${n1(l * .56)} 0 0 1 ${n1(z[0])} ${n1(z[1])}`; }).join('') + 'Z';
}
export function receipt(w, h) {
  const n = Math.round(w / 13), z = i => (i % 2 ? 7 : 0), side = Math.round(h / 40); let d = 'M0 7';
  for (let i = 1; i <= n; i++) d += `L${n1(w * i / n)} ${i === n ? 7 : z(i)}`;
  for (let i = 1; i <= side; i++) d += `L${n1(w + (i === side ? 0 : Math.sin(i * 1.9) * 2.5))} ${n1(7 + (h - 14) * i / side)}`;
  for (let i = n - 1; i >= 0; i--) d += `L${n1(w * i / n)} ${n1(i ? h - 7 + z(i) : h - 7)}`;
  for (let i = side - 1; i > 0; i--) d += `L${n1(Math.sin(i * 2.3) * 2.5)} ${n1(7 + (h - 14) * i / side)}`;
  return d + 'Z';
}
const SHAPE = { ripple, cloud, receipt };

const seen = new ResizeObserver(list => { for (const e of list) cut(e.target); });
function cut(el) {
  const w = el.offsetWidth, h = el.offsetHeight, o = el._cut; if (!w || !h) return;
  const d = SHAPE[o.kind](w, h, o);
  if (o.pic) o.pic.style.clipPath = `path("${d}")`;
  o.svg.setAttribute('viewBox', `0 0 ${w} ${h}`); for (const p of o.paths) p.setAttribute('d', d);
}
// data-edge="cloud | ripple | receipt". A child with .pic is clipped to the same shape.
export function edges(root = document) {
  for (const el of root.querySelectorAll('[data-edge]')) {
    if (el._cut) continue;
    const [kind, wave, amp, r] = el.dataset.edge.split(' '), pic = el.querySelector(':scope > .pic'), paths = [svg('path', { class: 'fall' }), svg('path', { class: 'sheet' })];
    const s = svg('svg', { class: 'edge', 'aria-hidden': 'true' }, [paths[0], paths[1]]);
    el._cut = { kind, pic, svg: s, paths };
    if (wave) el._cut.wave = +wave; if (amp) el._cut.amp = +amp; if (r) el._cut.r = +r;
    if (pic) { const line = svg('path', { class: 'line' }); paths.push(line); s.append(line); el.append(s); s.classList.add('over'); paths[0].remove(); paths[1].remove(); const u = svg('svg', { class: 'edge', 'aria-hidden': 'true' }, [paths[0], paths[1]]); el.prepend(u); const set = s.setAttribute.bind(s); s.setAttribute = (k, v) => { set(k, v); u.setAttribute(k, v); }; }
    else el.prepend(s);
    seen.observe(el); cut(el);
  }
}

/* ---------- full-width paper sheets ---------- */
export function sheets() {
  for (const el of document.querySelectorAll('.paper')) for (const side of ['top', 'low']) {
    const fill = svg('path', { class: 'fill' }), rule = svg('path', { class: 'rule' }), s = svg('svg', { class: 'torn ' + side, 'aria-hidden': 'true' }, [fill, rule]); el.append(s);
    new ResizeObserver(() => {
      const w = el.clientWidth, n = Math.max(4, Math.round(w / 80) * 2), q = w / n; let d = '';
      for (let i = 0; i < n; i++) d += `q${n1(q / 2)} ${i % 2 ? 22 : -22} ${n1(q)} 0`;
      fill.setAttribute('d', `M0 46L0 20${d}L${w} 46Z`); rule.setAttribute('d', 'M0 20' + d);
    }).observe(el);
  }
}

/* ---------- King Sol talks in rainbows ---------- */
export class Rainbow {
  constructor(el) { this.el = el; this.shade = svg('path', { class: 'fall' }); this.back = svg('path', { class: 'rim' }); this.rows = RB.map(c => svg('path', { fill: c })); this.foam = []; el.append(this.shade, this.back, ...this.rows); }
  // from: mouth [x, y]. Runs right to `to` or, when down is true, pours toward the bottom.
  draw(w, h, { from, to, half, t, down = false, foam = 0, open = 1 }) {
    const n = 26, len = (to - (down ? from[1] : from[0])) * open, P = (i, k) => {
      const u = i / n, a = (down ? from[1] : from[0]) + len * u, g = smooth(u, 0, down ? .3 : .2), wob = Math.sin(u * 7 - t * 1.7) * 7 * g + Math.sin(u * 15 - t * 2.6) * 2.5 * g;
      const c = mix(down ? from[0] : from[1], down ? w / 2 : h / 2, g) + wob, q = mix(7, half, g);
      return down ? [c - q * k, a] : [a, c + q * k];
    };
    const band = (k0, k1) => { let d = ''; for (let i = 0; i <= n; i++) { const p = P(i, k0); d += (i ? 'L' : 'M') + n1(p[0]) + ' ' + n1(p[1]); } for (let i = n; i >= 0; i--) { const p = P(i, k1); d += 'L' + n1(p[0]) + ' ' + n1(p[1]); } return d + 'Z'; };
    this.rows.forEach((r, i) => r.setAttribute('d', band(i / 3 - 1 - (i ? .01 : 0), (i + 1) / 3 - 1)));
    const all = band(-1, 1); this.back.setAttribute('d', all); this.shade.setAttribute('d', all);
    while (this.foam.length < foam) { const c = svg('circle', { class: 'foam', fill: this.foam.length % 2 ? '#8fe6dc' : '#fffdf3' }); this.foam.push(c); this.el.append(c); }
    this.foam.forEach((c, i) => { c.style.display = i < foam ? '' : 'none'; if (i >= foam) return; const p = P(n, (i + .5) / foam * 2 - 1); c.setAttribute('cx', n1(p[0])); c.setAttribute('cy', n1(p[1])); c.setAttribute('r', n1(half / foam * 1.45 + Math.sin(t * 2 + i) * 1.2)); });
  }
}

/* ---------- the size blossom ---------- */
export class Blossom {
  constructor(el) {
    this.el = el; this.rows = [];
    const flower = (r, n) => { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = r * Math.sin(Math.PI / n) * 1.12; d += (i ? '' : `M${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}`) + `A${n1(q)} ${n1(q)} 0 0 1 ${n1(Math.cos(b) * r)} ${n1(Math.sin(b) * r)}`; } return d + 'Z'; };
    el.append(svg('circle', { r: 92, class: 'goal' }));
    [84, 71, 60, 49, 39, 29].forEach((r, i) => { const p = svg('path', { d: flower(r, 14), fill: RB[i], class: i ? '' : 'rim' }); this.rows.push(p); el.append(p); });
  }
  draw(open, t) { this.rows.forEach((p, i) => p.setAttribute('transform', `rotate(${n1(t * (i % 2 ? -5 : 5) + i * 13)}) scale(${(mix(.8, 1.03, smooth(open * 1.3 - (5 - i) * .06)) + Math.sin(t * 2 + i) * .008).toFixed(3)})`)); }
}
export { clamp };
