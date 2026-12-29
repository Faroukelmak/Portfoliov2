// The little theater at the top of a case. The scene is the real room of the building, seen from closer.
import {AGENTS, PEOPLE, DEPTS} from "./cases.js";
import {agent, person, thing, spy, pic, tiny} from "./art.js";
import {el} from "./games.js";
import {fly, burst, wait, beep} from "./fx.js";
const RED = ["#d8351f", "#ff7a5c", "#221d33"], GREEN = ["#0e9f5a", "#7fe0ae", "#ffffff"];
export function hearts() { const h = el("div", "lives", ...[0, 1, 2].map(() => tiny("star", 3))); h.setAttribute("role", "img"); h.set = n => { h.setAttribute("aria-label", `${n} of 3 stars left`); [...h.children].forEach((s, i) => s.classList.toggle("lost", i >= n)); }; h.set(3); return h; }
export function emote(at, text, cls = "") { at.querySelector(".emote")?.remove(); const e = el("span", "emote " + cls, text); at.append(e); setTimeout(() => e.remove(), 1700); }

export function stage(c) {
  const actor = (w, cls) => {
    const isSpy = w === "spy", a = AGENTS[w], p = PEOPLE[w], body = isSpy ? spy(c.costume) : a ? agent(w) : p ? person(w) : thing(w.art);
    const f = el("figure", `actor ${cls} ${isSpy ? "is-spy" : a || p ? "" : "is-thing"}`, body, !a && !p && !isSpy && el("i", "plinth"), el("figcaption", "", isSpy ? "The spy" : a?.name || p?.name || w.name)); f.body = body; return f;
  };
  const s = c.scene, L = actor(s.left, "left"), M = actor(s.mid, "mid"), R = actor(s.right, "right"), lives = hearts(), shield = el("div", "shield", tiny("shield", 7, "#0e9f5a"));
  const view = el("div", "view", pic("b-" + c.dept, "room"), R, M, shield, L, lives), box = el("section", "stage", view, el("div", "place", el("b", "", DEPTS[c.dept].name), el("span", "", c.when))); box.lives = lives;
  const isSpy = s.left === "spy", shot = w => c.throws ? pic("o-" + c.throws, "shot-pic" + (w < 4 ? " little" : "")) : tiny("letter", w, "#d8351f"); let act = 0;
  const reset = () => { view.classList.remove("jolt", "alarm", "safe", "push"); M.classList.remove("hacked", "hop", "no"); R.classList.remove("hacked", "hit"); if (isSpy) L.body.dataset.mood = "idle"; view.querySelectorAll(".flying,.emote").forEach(x => x.remove()); };
  const kick = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  box.set = async state => {
    const me = ++act, live = () => me === act && box.isConnected; reset(); if (state === "idle") return; const high = view.clientHeight * .3;
    if (state === "slip") { await fly(view, shot(3), L.body, M.body, {high}); if (!live()) return; kick(M, "no"); emote(M, "?"); if (isSpy) { L.body.dataset.mood = "angry"; await wait(1500); if (live()) L.body.dataset.mood = "idle"; } return; }
    if (state === "leak") {
      await fly(view, shot(4), L.body, M.body, {high}); if (!live()) return; beep("hit"); view.classList.add("push"); await wait(120); if (!live()) return; kick(view, "jolt"); view.classList.add("alarm"); M.classList.add("hacked"); burst(view, M.body, RED); await wait(520); if (!live()) return;
      await fly(view, shot(4), M.body, R.body, {high}); if (!live()) return; beep("hit"); kick(R, "hit"); burst(view, R.body, RED, 12, 80); if (PEOPLE[s.right]) emote(R, "!", "red"); await wait(380); if (!live()) return;
      if (isSpy) { if (s.right.art) await fly(view, pic("o-" + s.right.art, "loot-pic"), R.body, L.body, {ms: 900, high: high * 1.1, spin: -360}); if (live()) { L.body.dataset.mood = "gloat"; beep("hop"); } }
      return;
    }
    if (state === "block") { shield.classList.add("up"); await fly(view, shot(4), L.body, shield, {ms: 460, high: high * .6}); if (!live()) return; beep("block"); kick(shield, "thud"); burst(view, shield, GREEN); view.classList.add("safe"); if (isSpy) L.body.dataset.mood = "angry"; kick(M, "hop"); emote(M, "♥", "green"); }
  };
  // Between the two rounds, the agent gets its own mind back.
  box.calm = () => { const was = M.classList.contains("hacked"); shield.classList.remove("up", "thud"); box.set("idle"); if (was) { burst(view, M.body, GREEN, 14, 80); kick(M, "hop"); } };
  return box;
}
