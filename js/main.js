import { Stage, TAU, clamp, mix, smooth, sizeText } from './gl.js';
import { drawScroll, Toy, trail, taken, sizeAt, spotOf, honk, home, letterAt, letterFly } from './world.js';
import { edges, sheets, Rainbow, Blossom } from './paper.js';
import { STARS, CHARTS, BANDS } from './stars.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), media = window.MEDIA || { shots: [] };
const NS = 'http://www.w3.org/2000/svg';
const cell = (e, i) => { e.style.setProperty('--c', i % 8); e.style.setProperty('--r', i >> 3); return e; };
const goods = (e, i) => { e.style.backgroundPosition = `${i % 8 / 7 * 100}% ${(i >> 3) / 4 * 100}%`; return e; };
const burst = (n, a) => `polygon(${Array.from({ length: n * 2 }, (_, i) => { const t = i * Math.PI / n, r = i % 2 ? a : 50; return `${(50 + Math.sin(t) * r).toFixed(2)}% ${(50 - Math.cos(t) * r).toFixed(2)}%`; })})`;
root.style.setProperty('--burst', burst(15, 37));

/* ---------- things built from data ---------- */
[...'GRANDKATAMARI'].forEach((c, i) => { const t = $('#title'); if (i === 0 || i === 5) t.append(make('span', { className: 'word', ariaHidden: 'true' })); const l = make('i'); l.style.setProperty('--n', i); t.lastChild.append(l); });
const letters = $$('#title i');
$$('.bill li').forEach(li => { const i = +li.style.getPropertyValue('--i'); li.style.setProperty('--p', `${i % 8 / 7 * 100}% ${(i >> 3) / 4 * 100}%`); });
for (let i = 0; i < 10; i++) { const m = make('img', { src: `art/${i % 2 ? 'rice' : 'radish'}.webp`, alt: '' }); m.style.setProperty('--n', i); $('.parade').append(m); }

const hill = (y, amp) => { // a rainbow hill for the placeholders
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 160 50'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
  ['#f2503b', '#ff9a2e', '#ffe04a', '#fff5d8', '#3d8fe0', '#8a5bd6', '#a6e35f', '#3f9f48'].forEach((c, i) => { const p = document.createElementNS(NS, 'path'), q = y + i * 3.6 + (i > 6 ? 1.5 : 0); p.setAttribute('d', `M-2 ${q + amp}Q80 ${q - amp} 162 ${q + amp}V60H-2Z`); p.setAttribute('fill', c); s.append(p); });
  return s;
};
const put = (e, l, t, w, r = 0) => { Object.assign(e.style, { left: l + '%', top: t + '%', width: w + '%', rotate: r + 'deg' }); return e; };
const starling = i => cell(make('span', { className: 'star' }), i), pic = n => make('img', { src: `art/${n}.webp`, alt: '' });
{
  const tube = $('#tube'), id = (media.video || '').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1];
  if (id) {
    const b = make('button', { className: 'playbtn', type: 'button', ariaLabel: 'Play the gameplay video' });
    b.onclick = () => { const f = make('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, title: 'Grand Katamari gameplay video', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true }); tube.replaceChildren(f); f.focus(); };
    tube.append(make('img', { src: media.poster || `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, alt: '', loading: 'lazy' }), b);
  } else if (media.video) {
    tube.append(make('video', { src: media.video, poster: media.poster || '', controls: true, playsInline: true, preload: media.poster ? 'none' : 'metadata' }));
  } else {
    tube.append(make('div', { className: 'soon' }, hill(9, 7), put(starling(0), 4, 9, 14, -8), put(starling(3), 82, 7, 14, 8), put(pic('rice'), 22, 58, 8), put(pic('radish'), 70, 54, 7.5), make('strong', { textContent: 'Gameplay video' }), make('em', { textContent: 'Coming soon' })));
  }
  const looks = [['#7fdccb', '#a6ecd8', 0, 'rice'], ['#8fd6f2', '#b9e8f8', 3, 'radish'], ['#ffbf86', '#ffd19f', 18, 'cloud'], ['#ffe04a', '#ffea85', 0, 'king-1'], ['#f5749a', '#fb8daa', 5, 'radish'], ['#4a2f86', '#573a98', 9, 'rice']];
  media.shots.forEach((s, i) => {
    const li = make('li'); li.style.setProperty('--n', i); let box;
    if (s.src) { box = make('button', { className: 'shot', type: 'button', ariaLabel: `Enlarge: ${s.caption || s.alt}` }, make('div', { className: 'pic' }, make('img', { src: s.src, alt: s.alt || s.caption || '', loading: 'lazy' }))); box.onclick = () => { const d = $('#big'); d.querySelector('img').src = s.src; d.querySelector('img').alt = s.alt || ''; d.querySelector('p').textContent = s.caption || ''; d.showModal(); }; }
    else {
      const [a, b, k, who] = looks[i % looks.length], bg = make('div', { className: 'blank' }); bg.style.setProperty('--a', a); bg.style.setProperty('--b', b);
      bg.append(hill(16, 6)); const king = who.startsWith('king');
      if (!king) bg.append(put(starling(k), 12 + i * 7 % 20, 12, 27, i % 2 ? 6 : -6)); bg.append(king ? put(pic(who), 31, 5, 38) : put(pic(who), 62 - i * 3, who === 'cloud' ? 12 : 30, who === 'cloud' ? 26 : 14), make('span', { className: 'tag', textContent: 'Screenshot coming soon' }));
      box = make('div', { className: 'shot empty' }, make('div', { className: 'pic' }, bg));
    }
    box.dataset.edge = 'ripple 34 3 26'; li.append(make('img', { className: 'hand', src: 'art/hand.webp', alt: '' }), box, make('p', { textContent: s.caption || '' })); $('#wall').append(li);
  });
  $('#big button').onclick = () => $('#big').close(); $('#big').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };
  const go = media.download ? make('a', { className: 'go', href: media.download }) : make('span', { className: 'go wait' }); go.dataset.edge = 'ripple 30 3 28'; go.append(make('span', { textContent: media.download ? 'Download ZIP' : 'Download coming soon' })); $('#download').append(go);
}

/* ---------- the 32 stars ---------- */
const sky = $('#sky'), pins = [];
CHARTS.forEach((name, c) => {
  const col = make('div', { className: 'chart', role: 'group', ariaLabel: name }, make('h3', { textContent: name }));
  for (let r = 0; r < 4; r++) { const i = c * 4 + r, b = make('button', { type: 'button', ariaLabel: STARS[i][0] }, starling(i)); b.style.setProperty('--o', [0, 14, -12, 8, -6, 12, -14, 4][(i * 3 + c) % 8]); b.onclick = () => wish(i); pins.push(b); col.append(b); }
  sky.append(col);
});
const clock = s => s < 100 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60 ? s % 60 + ' s' : ''}`.trim();
function wish(i) {
  const [name, goal, gold, limit, says] = STARS[i];
  pins.forEach((p, k) => p.setAttribute('aria-pressed', k === i)); cell($('#wishStar'), i);
  $('#wishName').textContent = name; $('#wishGoal').textContent = goal; $('#wishTime').textContent = `Gold in ${clock(gold)} or less · ` + (limit ? `${clock(limit)} limit` : 'No time limit'); $('#wishSays').textContent = says;
}
wish(0);
sky.addEventListener('keydown', e => { const i = pins.indexOf(document.activeElement), wide = innerWidth > 900, m = wide ? { ArrowRight: 4, ArrowLeft: -4, ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }; if (i < 0 || !m[e.key]) return; e.preventDefault(); const n = clamp(i + m[e.key], 0, 31); pins[n].focus(); wish(n); });
const lines = () => { const s = sky.querySelector('svg'), b = sky.getBoundingClientRect(); s.replaceChildren(); pins.forEach((p, i) => { if (i % 4 === 3) return; const c = [p, pins[i + 1]].map(q => { const r = q.getBoundingClientRect(); return [r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top]; }), l = document.createElementNS(NS, 'line'); c.forEach(([x, y], k) => { l.setAttribute('x' + (k + 1), x); l.setAttribute('y' + (k + 1), y); }); s.append(l); }); };

sheets(); edges();

/* ---------- layout: which size belongs to which scroll position ---------- */
const tall = matchMedia('(max-width:900px) and (orientation:portrait)');   // King Sol on top, title below
let stops = [], W = 0, H = 0, king = {}, spots = [], runs = [];
function measure() {
  W = root.clientWidth; H = innerHeight; const small = tall.matches, st = root.style;
  const kw = small ? Math.min(W * .5, 210) : clamp(Math.min(W * .22, H * .36), 190, 400), shout = $('.shout').offsetHeight;
  const kx = small ? W / 2 : Math.max(W * .185, kw * .75), ky = small ? 74 : shout * .56 - kw * .52;
  const tx = small ? 0 : kx + kw * .62, tw = small ? W : W - tx - 20, lw = small ? Math.min(W / 8.1, 90) : Math.min(tw / 7.7, shout * .3), ty = small ? ky + kw + 66 : shout * .56 - lw * 1.02;
  for (const [k, v] of Object.entries({ kw, kx, ky, tx, tw, lw, ty, bw: small ? Math.min(W * .62, lw * 5) : lw * 3.5 })) st.setProperty('--' + k, v.toFixed(1) + 'px');
  king = { small, from: small ? [W / 2, ky + kw * .74] : [kx + kw * .06, ky + kw * .73], half: small ? W * .455 : lw * 1.24, h: shout, to: small ? ty + lw * 2.3 + 34 : W + 60, mid: shout * .56 };
  stops = []; runs = [];
  for (const e of $$('[data-d]')) {
    const top = e.offsetTop, [a, b] = e.dataset.d.split(' ').map(Number), v = { x: W < 900 ? 0 : +(e.dataset.x || 0), y: +(e.dataset.y || -.03) - (small ? .1 : 0), a: +(e.dataset.turn || 0), z: +(e.dataset.zoom || 1) * (!small ? 1 : W <= 720 ? 1.42 : 1.2) };
    stops.push({ p: Math.max(0, top - H / 2), s: spotOf(a), ...v }, { p: top + e.offsetHeight - H / 2, s: spotOf(b), ...v });
    if (e.classList.contains('runway')) runs.push([top - H * .62, top + e.offsetHeight - H * .38]);
  }
  stops[0].p = 0; stops.at(-1).p = Math.min(stops.at(-1).p, root.scrollHeight - H);
  letters.forEach(l => l.style.transform = 'none'); const y = scrollY; spots = letters.map(l => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + y, r.width]; });
  papers = $$('.paper').map(e => [e.offsetTop - 40, e.offsetTop + e.offsetHeight + 40]); quiet = ['#video', '#shots', '#more', '#stars', '#get', '#end'].map(q => { const e = $(q); return [e.offsetTop - H * .55, e.offsetTop + e.offsetHeight - H * .45]; });
  lines();
}
let papers = [], quiet = [];
function where(p) {
  let i = 0; while (i < stops.length - 2 && p > stops[i + 1].p) i++;
  const a = stops[i], b = stops[i + 1], t = clamp((p - a.p) / Math.max(1, b.p - a.p)), o = {}; for (const k of ['s', 'x', 'y', 'z', 'a']) o[k] = mix(a[k], b[k], k === 's' ? t : smooth(t)); return o;
}

/* ---------- display ---------- */
const bloom = new Blossom($('#bloom')), rainbow = new Rainbow($('#rainbow')), toastBow = new Rainbow($('#toast svg'));
let shown = { size: '', band: '', finds: -1 };
function display(d, count, last, t) {
  const text = sizeText(d); if (text !== shown.size) { shown.size = text; const e = $('#size'); e.textContent = text; e.style.fontSize = text.length > 7 ? (W <= 720 ? '14px' : '22px') : ''; }
  let i = 0; while (i < BANDS.length - 2 && d >= BANDS[i + 1][0]) i++;
  if (BANDS[i][1] !== shown.band) { shown.band = BANDS[i][1]; $('#band i').textContent = shown.band; }
  bloom.draw(clamp(Math.log(d / BANDS[i][0]) / Math.log(BANDS[i + 1][0] / BANDS[i][0])), t);
  if (count !== shown.finds) { shown.finds = count; $('#finds').textContent = count; $('#lines').replaceChildren(...last.map(f => make('li', {}, goods(make('span', { className: 'icon' }), f.icon), make('span', { textContent: f.name }), make('span', { textContent: '1' })))); }
}
const SAYS = [[spotOf(.9), 'Round! We approve of round.'], [spotOf(1.85), 'Rounder! We approve.'], [spotOf(2.4), 'Look at you. Nearly a moon.'], [spotOf(3.6), 'Big enough for cars. Oh dear.'], [Math.max(honk, spotOf(4.4)), 'We heard a honk. Delicious.'], [spotOf(24), 'We can see you from Our throne.'], [home, 'You found Leonida! We left Our sandals there.'], [spotOf(1e6), 'A thousand kilometres. We did say stretch first.']];
let toastText = '', toastAt = 0;
function toast(text, t) {
  if (text !== toastText) { if (text) { $('#toast p').textContent = text; toastAt = t; } toastText = text; $('#toast').classList.toggle('on', !!text); }
  if (text) { const e = $('#toast'), w = e.clientWidth, h = e.clientHeight, k = h; toastBow.draw(w, h, { from: [k * .52, h * .72], to: w - 22, half: h * .36, t: calm.matches ? 0 : t, foam: 6, open: calm.matches ? 1 : smooth(t - toastAt, 0, .45) }); }
}

/* ---------- sound, off until asked for ---------- */
const sound = { on: false, bank: {}, ctx: null, last: 0,
  async load() { this.ctx ||= new AudioContext(); await this.ctx.resume(); for (const n of ['pop', 'shine', 'bonk', 'zip', 'slam', 'bubble']) this.bank[n] ||= await fetch(`sound/${n}.wav`).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).catch(() => null); },
  play(n, rate = 1, vol = .5) { if (!this.on || !this.bank[n]) return; const now = this.ctx.currentTime; if (n === 'pop' && now - this.last < .06) return; if (n === 'pop') this.last = now; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.bank[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.ctx.destination); s.start(); } };
$('#sound').onclick = async e => { sound.on = !sound.on; e.currentTarget.setAttribute('aria-pressed', sound.on); if (sound.on) { await sound.load(); sound.play('bubble'); } };

/* ---------- the scroll roll ---------- */
let world = null; try { world = new Stage($('#world')); for (const [n, f] of [['title', 'title'], ['stars', 'stars'], ['rice', 'rice'], ['radish', 'radish']]) world.image(n, `art/${f}.webp`); world.warm(); } catch (e) { root.classList.add('nogl'); }
let lastY = 0, cur = null, look = [0, 0], aim = [0, 0], before = 0, toy = null;
addEventListener('pointermove', e => { aim = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; }, { passive: true });

function page(t, dt) {
  const y = scrollY, still = calm.matches, want = where(clamp(y, 0, stops.at(-1).p));
  if (!cur || still) cur = { ...want }; else { const k = 1 - Math.exp(-dt * 9); for (const q in want) cur[q] += (want[q] - cur[q]) * k; if (Math.abs(want.s - cur.s) > 3) cur.s = want.s - Math.sign(want.s - cur.s) * 3; }
  if (!still) look = look.map((v, i) => v + (aim[i] - v) * (1 - Math.exp(-dt * 3)));
  const s = cur.s, n = taken(s), hidden = papers.some(([a, b]) => y >= a && y + H <= b);
  if (world && !hidden) drawScroll(world, { s, t, x: cur.x, y: cur.y, zoom: cur.z, turn: cur.a, look: still ? [0, 0] : look, still });
  if (before !== n && Math.abs(before - n) < 12 && n > before) sound.play('pop', .85 + n % 7 * .06, .3); before = n;
  if (Math.abs(y - lastY) > 6) { root.classList.toggle('down', y > lastY && y > 300); lastY = y; } root.classList.toggle('fresh', n < 6); root.classList.toggle('calm', quiet.some(([a, b]) => y > a && y < b));
  display(sizeAt(s), n, trail.slice(Math.max(0, n - 5), n).map(q => q.find), still ? 0 : t);
  if (y < H * 2.4) {
    if (y < H * 1.6) rainbow.draw(W, king.small ? king.h : king.mid * 2, { from: king.from, to: king.to, half: king.half, t: still ? 0 : t, down: king.small, foam: king.small ? 7 : 0, open: still ? 1 : smooth(t, .15, 1.1) });
    if (world && world.V && !still) { // the ball eats the title
      const p = world.project([0, .75, .4]), bx = (p[0] + 1) / 2 * W, by = (1 - p[1]) / 2 * $('#world').clientHeight, r = $('#world').clientHeight / p[2] * 1.5;
      letters.forEach((l, i) => { const k = clamp((s - letterAt(i)) / letterFly); if (k >= 1) { l.style.visibility = 'hidden'; return; } l.style.visibility = ''; if (!k) { l.style.transform = t < 2.4 ? `scale(${smooth(t - .5 - i * .05, 0, .3)})` : ''; return; } const e = k * k, [x, yy, w] = spots[i]; l.style.transform = `translate(${((bx - x) * e).toFixed(1)}px,${((by + y - yy) * e - Math.sin(k * Math.PI) * 60).toFixed(1)}px) rotate(${(e * (i % 2 ? 300 : -300)).toFixed(0)}deg) scale(${mix(1, Math.min(1, r * .5 / w), e).toFixed(3)})`; });
    }
  }
  const hit = runs.some(([a, b]) => y > a && y < b) && SAYS.findLast(([q]) => s >= q && s < q + .42); toast(hit ? hit[1] : '', t);
}

/* ---------- the browser roll ---------- */
const keys = new Set(), hold = { id: null, x: 0, y: 0, dx: 0, dy: 0 }; let dash = false, best = 0, opener = null, sayUntil = 0, sayText = '';
try { best = +localStorage.getItem('grand-katamari-best') || 0; } catch { }
const say = (text, t = performance.now() / 1000, len = 2) => { sayText = text; sayUntil = t + len; };
const CHEER = [[.9, 'Round! We approve of round.'], [3.6, 'Big enough for cars. Oh dear.'], [24, 'We can see you from Our throne.'], [1000, 'Look at you. Nearly a moon.'], [1e6, 'We have always wanted siblings.']];
function start(e) {
  if (!world) { $('#shots').scrollIntoView(); return; }
  opener = e?.currentTarget || opener; keys.clear(); hold.id = null; $('#stick').style.display = 'none';
  toy = new Toy((what, f) => {
    if (what === 'go') { $('#how').classList.add('gone'); sound.play('slam', 1, .4); }
    if (what === 'find') { sound.play('pop', .8 + toy.finds % 9 * .06, .45); while (toy.rank < CHEER.length && toy.d >= CHEER[toy.rank][0]) { say(CHEER[toy.rank][1]); sound.play('shine', 1, .4); toy.rank++; } }
    if (what === 'bonk') sound.play('bonk', 1, .5); if (what === 'dash') sound.play('zip', 1, .5); if (what === 'late') { say('Ten seconds. We are looking at Our watch.'); sound.play('bubble'); } if (what === 'end') setTimeout(finish, 900);
  });
  shown.finds = -1; root.classList.add('playing'); $('#toy').hidden = false; $('#tally').hidden = true; $('#quit').hidden = false; $('#how').classList.remove('gone'); $('#quit').focus({ preventScroll: true });
}
function finish() {
  if (!toy) return; const d = toy.d, record = d > best; if (record) { best = d; try { localStorage.setItem('grand-katamari-best', d); } catch { } }
  $('#tallySize').textContent = sizeText(d); $('#tallyFinds').textContent = toy.finds; $('#tallyTop').textContent = record ? 'Your biggest yet on this device' : `Your biggest: ${sizeText(best)}`;
  $('#tallySays').textContent = d < 3 ? 'We have always believed in crumbs.' : d < 1000 ? 'Round! We approve of round.' : d < 1e6 ? 'We can see you from Our throne.' : 'Bring Us another. The sky has room.';
  const count = new Map(); for (const b of toy.bits) count.set(b.find, (count.get(b.find) || 0) + 1);
  $('#tallyBest').replaceChildren(...[...count].slice(-4).reverse().map(([f, n]) => make('li', {}, goods(make('span', { className: 'icon' }), f.icon), make('span', { textContent: f.name }), make('span', { textContent: n }))));
  $('#tally').hidden = false; $('#quit').hidden = true; sound.play('shine', .9, .5); $('#again').focus({ preventScroll: true });
}
function stop() { toy = null; toast('', 0); sayUntil = 0; root.classList.remove('playing'); $('#toy').hidden = true; shown.finds = -1; cur = null; opener?.focus({ preventScroll: true }); }
$$('[data-play]').forEach(b => b.onclick = start); $('#again').onclick = () => start(); $('#leave').onclick = $('#quit').onclick = stop;
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (!toy) return; if (e.code === 'Escape') { e.preventDefault(); return stop(); }
  if (e.key === 'Tab') { const f = $$('#toy button, #sound').filter(b => b.offsetParent && !b.closest('[hidden]')), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); return; }
  if (toy.over) return; if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); } if (e.code === 'Space') { dash = true; e.preventDefault(); }
});
addEventListener('keyup', e => { keys.delete(e.code); if (toy && !toy.over && e.code === 'Space') e.preventDefault(); }); addEventListener('blur', () => keys.clear());
const pad = $('#toy');
pad.addEventListener('pointerdown', e => { if (e.target.closest('button,.tally') || !toy || toy.over) return; if (hold.id !== null) { dash = true; return; } Object.assign(hold, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); pad.setPointerCapture(e.pointerId); Object.assign($('#stick').style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' }); });
pad.addEventListener('pointermove', e => { if (e.pointerId !== hold.id) return; const x = e.clientX - hold.x, y = e.clientY - hold.y, l = Math.max(1, Math.hypot(x, y) / 56); hold.dx = x / l / 56; hold.dy = y / l / 56; $('#stick i').style.translate = `${x / l}px ${y / l}px`; });
const drop = e => { if (e.pointerId !== hold.id) return; Object.assign(hold, { id: null, dx: 0, dy: 0 }); $('#stick').style.display = 'none'; $('#stick i').style.translate = ''; }; pad.addEventListener('pointerup', drop); pad.addEventListener('pointercancel', drop);

const dial = $('#clock svg'); { const p = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'); p.setAttribute('fill', '#ff9a2e'); p.setAttribute('stroke', '#3b1d4a'); p.setAttribute('stroke-width', 6); p.setAttribute('stroke-linejoin', 'round'); c.setAttribute('r', 34); c.setAttribute('fill', '#ffe04a'); c.setAttribute('stroke', '#3b1d4a'); c.setAttribute('stroke-width', 6); dial.append(p, c); }
function game(t, dt) {
  let x = hold.dx, y = hold.dy; for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  for (let left = dt; left > 0; left -= 1 / 60) toy.tick(Math.min(left, 1 / 60), x, y, dash); dash = false;
  toy.draw(world, t, 0, -.12, king.small ? 1.35 : 1);
  display(toy.d, toy.finds, toy.bits.slice(-5).map(b => b.find), t); $('#clock b').textContent = Math.ceil(toy.time);
  let d = ''; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * .3, live = (i >> 1) / 12 < toy.time / 60, r = i % 2 ? 34 : live ? 54 + Math.sin(t * 5 + i) * 1.5 : 34; d += (i ? 'L' : 'M') + (Math.sin(a) * r).toFixed(1) + ' ' + (-Math.cos(a) * r).toFixed(1); } dial.firstChild.setAttribute('d', d + 'Z');
  toast(performance.now() / 1000 < sayUntil && !toy.over ? sayText : '', t);
}

/* ---------- go ---------- */
let then = performance.now(), slow = 0; const t0 = then;
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - then) / 1000), t = (now - t0) / 1000; then = now;
  if (world && t > 4) { slow = clamp(slow + (dt > .026 ? 1 : -1.5), 0, 60); if (slow === 60 && (world.quality || 1) > .7) { world.quality = (world.quality || 1) * .8; slow = 0; } } // softer picture on slow devices
  if (toy) game(t, dt); else page(t, dt); }
$('#endFinds').textContent = trail.filter(q => q.s <= spotOf(1.2e7)).length;
measure(); new ResizeObserver(measure).observe($('main')); addEventListener('resize', measure); document.fonts?.ready.then(measure); requestAnimationFrame(frame);
window.__gk = { world, get toy() { return toy; }, start, stop }; // for checks in the console
