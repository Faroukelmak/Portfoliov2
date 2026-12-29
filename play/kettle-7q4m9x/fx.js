// Everything that moves on its own: snow, the pixel wipe, flying letters, bursts, little sounds.
import {S} from "./art.js";
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = ms => new Promise(r => setTimeout(r, still ? Math.min(ms, 60) : ms));
const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// ---- Snow and skyline, behind the building ----
let flakes = [], snowing = 0;
export function snow(host) {
  const c = document.createElement("canvas"); c.className = "snow"; c.setAttribute("aria-hidden", "true"); host.prepend(c); if (still) return;
  const x = c.getContext("2d"), P = 4, me = ++snowing; let W, H, last = 0;
  const fit = () => { W = c.width = Math.ceil(host.clientWidth / P); H = c.height = Math.ceil(host.clientHeight / P); flakes = Array.from({length: Math.min(150, W * H / 420 | 0)}, () => [Math.random() * W, Math.random() * H, .1 + Math.random() * .28, Math.random() * 7, Math.random() < .25 ? 2 : 1]); };
  fit(); const ro = new ResizeObserver(fit); ro.observe(host);
  (function tick(t) { if (me !== snowing || !c.isConnected) return ro.disconnect(); requestAnimationFrame(tick); if (t - last < 40 || document.hidden) return; last = t;
    x.clearRect(0, 0, W, H); for (const f of flakes) { f[1] += f[2]; f[0] += Math.sin(t / 1400 + f[3]) * .12; if (f[1] > H) { f[1] = -2; f[0] = Math.random() * W; } x.fillStyle = f[4] > 1 ? "#cdd6ea" : "#dbe2f1"; x.fillRect(f[0] | 0, f[1] | 0, f[4], f[4]); } })(0);
}
export function skyline() {
  let d = "", w = "", x = 0, n = 5; const r = m => (n = (n * 73 + 41) % 997) % m;
  while (x < 480) { const b = 14 + r(22), h = 18 + r(62); d += `M${x} 100v-${h}h${b}v${h}z`; if (r(3) === 0) d += `M${x + 4} ${100 - h}v-5h4v5z`; for (let i = 0; i < 5; i++) w += `M${x + 3 + r(b - 6)} ${100 - 6 - r(h - 10)}h2v3h-2z`; x += b + r(5); }
  return S("svg", {viewBox: "0 0 480 100", class: "skyline", preserveAspectRatio: "xMidYMax slice", "shape-rendering": "crispEdges", "aria-hidden": "true"}, S("path", {d, class: "far"}), S("path", {d: w, class: "lit"}));
}

// ---- Pixel wipe between two screens ----
const veil = document.createElement("canvas"); veil.className = "veil"; veil.setAttribute("aria-hidden", "true"); let wiping = false, goal = null;
// A second request during a wipe replaces the first one, so the last button pressed always wins.
export async function wipe(color, change) {
  if (still) return change(); goal = change; if (wiping) return; wiping = true; document.body.append(veil);
  const C = Math.max(26, innerWidth / 34 | 0), W = veil.width = Math.ceil(innerWidth / C), H = veil.height = Math.ceil(innerHeight / C), x = veil.getContext("2d"), far = Math.hypot(W, H) / 2 + 3, noise = Array.from({length: W * H}, () => Math.random() * 3);
  const run = (ms, out) => new Promise(done => { const t0 = performance.now(); (function f(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k * k * (3 - 2 * k); x.clearRect(0, 0, W, H); x.fillStyle = color;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = Math.hypot(i - W / 2 + .5, j - H / 2 + .5) + noise[j * W + i]; if (out ? p > e * (far + 3) : p > far - e * (far + 3)) x.fillRect(i, j, 1, 1); }
    k < 1 ? requestAnimationFrame(f) : done(); })(t0); });
  try { await run(300); for (let g = goal; g; g = goal) { goal = null; g(); } await run(340, true); if (goal) { const g = goal; goal = null; g(); } } finally { veil.remove(); wiping = false; }
}

// ---- Things that fly ----
export async function fly(box, node, from, to, {ms = 620, high = 90, spin = 0} = {}) {
  if (still || !box.isConnected) return; const b = box.getBoundingClientRect(), [x0, y0] = mid(from), [x1, y1] = mid(to), n = 28, frames = [];
  for (let i = 0; i <= n; i++) { const k = i / n; frames.push({transform: `translate(${(x0 - b.left + (x1 - x0) * k).toFixed(1)}px,${(y0 - b.top + (y1 - y0) * k - Math.sin(k * Math.PI) * high).toFixed(1)}px) translate(-50%,-50%) rotate(${(spin * k + Math.sin(k * 9) * 9 * (1 - k)).toFixed(1)}deg) scale(${(.7 + .3 * Math.min(1, k * 4)).toFixed(2)})`}); }
  const f = document.createElement("div"); f.className = "flying"; f.append(node); box.append(f); const a = f.animate(frames, {duration: ms, easing: "linear", fill: "forwards"});
  const trail = setInterval(() => { const r = f.getBoundingClientRect(), p = document.createElement("i"); p.className = "speck"; p.style.left = r.left - b.left + r.width / 2 + "px"; p.style.top = r.top - b.top + r.height / 2 + "px"; box.append(p); setTimeout(() => p.remove(), 420); }, 45);
  await a.finished.catch(() => {}); clearInterval(trail); f.remove();
}
export function burst(box, at, colors, n = 18, far = 110) {
  if (still || !box.isConnected) return; const b = box.getBoundingClientRect(), [x, y] = mid(at);
  for (let i = 0; i < n; i++) { const p = document.createElement("i"), a = Math.random() * 6.28, d = far * (.35 + Math.random() * .65), s = 5 + (Math.random() * 3 | 0) * 3; p.className = "bit"; p.style.cssText = `left:${x - b.left}px;top:${y - b.top}px;width:${s}px;height:${s}px;background:${colors[i % colors.length]}`; box.append(p);
    p.animate([{transform: "none"}, {transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 30}px)`, offset: .6, easing: "ease-in"}, {transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d + 50}px)`, opacity: 0}], {duration: 650 + Math.random() * 350, easing: "cubic-bezier(.1,.7,.3,1)"}).finished.then(() => p.remove(), () => p.remove()); }
}
export function confetti() {
  if (still) return; const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true"); document.body.append(box); const col = ["#7c4fd6", "#ffc21a", "#17ab9c", "#ff6f9f", "#221d33"];
  for (let i = 0; i < 70; i++) { const p = document.createElement("i"), s = 6 + (Math.random() * 3 | 0) * 4; p.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;background:${col[i % 5]}`; box.append(p); p.animate([{transform: "translateY(-30px)"}, {transform: `translate(${Math.random() * 120 - 60}px,${innerHeight + 40}px) rotate(${(Math.random() * 4 | 0) * 180}deg)`}], {duration: 1700 + Math.random() * 1500, delay: Math.random() * 500, easing: "cubic-bezier(.3,.1,.7,1)", fill: "both"}); }
  setTimeout(() => box.remove(), 3800);
}

// ---- Little sounds, made on the spot ----
let ac = null; export const sound = {on: true, wake() { try { ac ??= new AudioContext(); ac.resume(); } catch { /* no sound */ } }};
const TUNES = {tap: [[520, .04]], hop: [[330, .05], [440, .05]], no: [[190, .09], [140, .14]], hit: [[300, .06], [200, .07], [110, .2]], block: [[420, .05], [840, .12]], win: [[523, .08], [659, .08], [784, .08], [1047, .2]], star: [[880, .06], [1320, .14]]};
export function beep(name) { if (!sound.on || !ac || ac.state !== "running") return; let t = ac.currentTime + .01; for (const [f, d] of TUNES[name]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.028, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .85; } }
