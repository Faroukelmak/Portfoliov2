// All drawings. Sizes are in art pixels: set --u (screen pixels per art pixel) on a parent to scale a whole scene.
import {ICONES} from "./icones.js";
import {SIZE} from "./sizes.js";
const NS = "http://www.w3.org/2000/svg";
export const S = (tag, a = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...kids); return e; };
export const icon = (name, size = 20) => { const s = S("svg", {viewBox: "0 0 24 24", width: size, height: size, class: "ico", "aria-hidden": "true"}); s.innerHTML = ICONES[name]; return s; };
export const src = name => `img/${name}.webp`;
export function pic(name, cls = "") { const i = new Image(); i.src = src(name); i.alt = ""; i.draggable = false; i.className = cls; return i; }

function fig(cls, size, ...layers) {
  const f = document.createElement("span"); f.className = "fig " + cls; f.setAttribute("aria-hidden", "true");
  f.style.setProperty("--w", size[0]); f.style.setProperty("--h", size[1]); f.append(...layers); return f;
}
export const agent = id => fig("agent", SIZE[id], pic(id, "well"), pic(id + "-blink", "blink"), pic(id + "-hacked", "bad"));
export const person = id => fig("person", SIZE[id], pic(id));
export const hazel = () => fig("hazel", SIZE.hazel1, pic("hazel1", "shut"), pic("hazel2", "open"), pic("hazel3", "blink"));
export const thing = name => fig("thing", SIZE["o-" + name], pic("o-" + name));

// The spy is a film strip: 12 frames across, three moods down.
export function spy(costume = "classique") {
  const d = document.createElement("div"); d.className = "spy"; d.setAttribute("aria-hidden", "true"); d.style.backgroundImage = `url(${src("spy-" + costume)})`; d.dataset.mood = "idle"; return d;
}
export function seal(kind) {
  const label = {crown: "Crown seal", none: "No seal", star: "Star seal", broken: "Broken crown seal"}[kind];
  if (kind === "none") return S("svg", {viewBox: "0 0 64 64", width: 96, height: 96, class: "seal", role: "img", "aria-label": label}, S("circle", {cx: 32, cy: 32, r: 26, class: "empty"}));
  const i = pic("o-" + kind, "seal"); i.alt = label; return i;
}

// Tiny drawings made of letters: one letter, one pixel.
const TINY = {
  letter: ["KKKKKKKKKKKKK", "KBKWWWWWWWKBK", "KWBKWWWWWKBWK", "KWWBKWWWKBWWK", "KWWWBKKKBWWWK", "KWWWWBBBWWWWK", "KWWWWWWWWWWWK", "KKKKKKKKKKKKK"],
  shield: ["KKKKKKKKKKK", "KBBBBBBBBBK", "KBBBBBBBWBK", "KBBBBBBWWBK", "KBWBBBWWBBK", "KBWWBWWBBBK", "KBBWWWBBBBK", ".KBBWBBBBK.", "..KBBBBBK..", "...KBBBK...", "....KKK...."],
  user: ["...KKKK...", "..KBBBBK..", "..KBBBBK..", "..KBBBBK..", "...KBBK...", ".KKBBBBKK.", "KBBBBBBBBK", "KBBBBBBBBK", "KBBBBBBBBK"],
  star: [".....KK.....", "....KBBK....", "....KBBK....", "KKKKBBBBKKKK", "KBBBBBBBBBWK", ".KBBBBBBWBK.", "..KBBBBBBK..", "..KBBBBBBK..", ".KBBBKKBBBK.", ".KBKK..KKBK.", ".KK......KK."],
};
export function tiny(name, px = 4, color) {
  const rows = TINY[name], d = {}; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== ".") d[c] = (d[c] || "") + `M${x} ${y}h1v1h-1z`; }));
  const s = S("svg", {viewBox: `0 0 ${rows[0].length} ${rows.length}`, width: rows[0].length * px, height: rows.length * px, class: "tiny", "shape-rendering": "crispEdges", "aria-hidden": "true"});
  for (const c in d) s.append(S("path", {class: "t" + c, d: d[c]})); if (color) s.style.setProperty("--b", color); return s;
}
