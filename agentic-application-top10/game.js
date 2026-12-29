// Kettle & Co.: the title screen, the building, the cases, the notebook and the final round.
import {DEPTS, AGENTS, PEOPLE, INTRO, CASES, lines} from "./cases.js";
import {agent, person, hazel, thing, spy, icon, S, pic, src, tiny} from "./art.js";
import {GAMES, el, btn} from "./games.js";
import {snow, skyline, wipe, confetti, beep, sound, still, wait, fly, burst} from "./fx.js";
import {stage, emote, hearts} from "./stage.js";
import {build, toolNames} from "./build.js";
import {DEFENSES} from "./defenses.js";
lines();
const $ = s => document.querySelector(s), app = $("#app"), KEY = "kettle-game";
const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(); save.stars ??= {};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* the game works without it */ } };
const total = () => Object.values(save.stars).reduce((a, b) => a + b, 0), solved = () => Object.keys(save.stars).length;

// ---- Hazel's voice ----
// The recordings (Kokoro, voice af_heart, speed 1.06) are grouped in one file per case.
const voice = new Audio(), packs = {}; let current = null, playing = "";
const pack = name => packs[name] ??= fetch(`voice-${name}.json`).then(r => { if (!r.ok) throw new Error("no voice"); return r.json(); }).catch(() => { delete packs[name]; return {}; });
const SILENCE = "data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAABwAAA2AAVVVVVVVVVVVVVVVVVVVxcXFxcXFxcXFxcXFxcY6Ojo6Ojo6Ojo6Ojo6Oqqqqqqqqqqqqqqqqqqqqx8fHx8fHx8fHx8fHx8fj4+Pj4+Pj4+Pj4+Pj4///////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEIAAAAAAAAANgmVBi7QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NExAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExFMAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKYAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKwAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKwAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NExKwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NExKwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV"; // played on the first tap, so that phones allow the voice later
// On a phone, Hazel's panel shrinks to two lines once there was time to read it. A tap opens it again.
let folding = 0; function fold(text) { clearTimeout(folding); const g = $(".guide"); if (!g) return; g.classList.remove("folded"); folding = setTimeout(() => g.isConnected && g.classList.add("folded"), 2500 + text.length * 62); }
function hush() { voice.pause(); document.body.classList.remove("talking"); }
// Words appear one after the other, like in an old adventure game. Screen readers get the whole line from #live.
function write(text) { const p = $(".bubble p"); if (!p) return; p.replaceChildren(...text.split(" ").flatMap((w, i) => { const s = el("span", "w", w); s.style.animationDelay = Math.min(i * 28, 1400) + "ms"; return [s, " "]; })); $("#live").textContent = text; }
function tell(text) { hush(); current = null; write(text); fold(text); const a = $(".again"); if (a) a.hidden = true; }
function say(line) {
  current = line; write(line.text); fold(line.text); const a = $(".again"); if (a) a.hidden = false;
  hush(); if (save.mute) return;
  pack(line.file.split("-")[0]).then(p => { if (current !== line || save.mute || !p[line.file]) return; URL.revokeObjectURL(playing); playing = URL.createObjectURL(new Blob([Uint8Array.from(atob(p[line.file]), c => c.charCodeAt(0))], {type: "audio/mpeg"})); voice.src = playing; return voice.play().then(() => document.body.classList.add("talking")); }).catch(() => {});
}
voice.onended = () => document.body.classList.remove("talking");
const bubble = () => { const b = btn("again", "", () => current && say(current), "rotate-ccw"); b.setAttribute("aria-label", "Hear it again"); const p = el("p"), g = el("div", "guide", hazel(), el("div", "bubble", el("b", "", "Hazel"), p, b)); p.onclick = () => { clearTimeout(folding); g.classList.toggle("folded"); }; return g; };
function soundButton() { const b = $("#sound"); b.replaceChildren(speaker(!save.mute)); b.setAttribute("aria-pressed", !save.mute); sound.on = !save.mute; }
const speaker = on => S("svg", {viewBox: "0 0 24 24", width: 22, height: 22, class: "ico"}, S("path", {d: "M4 9v6h4l5 4V5L8 9z"}), S("path", {d: on ? "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" : "M17 9.5l5 5M22 9.5l-5 5"}));
$("#sound").onclick = () => { save.mute = !save.mute; keep(); soundButton(); if (save.mute) hush(); else { sound.wake(); if (current) say(current); } };

// ---- Shared pieces ----
function show(...kids) { document.body.classList.remove("playing", "titled"); app.replaceChildren(...kids); scrollTo(0, 0); focusOn(app); }
// After a change of screen, the keyboard starts again from the new title.
function focusOn(box) { const t = box.querySelector(".title, h1"); if (t) { t.tabIndex = -1; t.focus({preventScroll: true}); } }
const stars = n => { const s = el("span", "stars"); s.setAttribute("role", "img"); s.setAttribute("aria-label", `${n} of 3 stars`); for (let i = 0; i < 3; i++) s.append(S("svg", {viewBox: "0 0 12 11", width: 24, height: 22, class: i < n ? "on" : "", "shape-rendering": "crispEdges"}, S("path", {d: "M5 0h2v1h1v2h4v2h-1v1h-1v1h-1v2h1v2h-2v-1h-1v-1h-2v1h-1v1h-2v-2h1v-2h-1v-1h-1v-1h-1v-2h4v-2h1z"}))); return s; };
const paint = (e, dept) => { e.style.setProperty("--c", DEPTS[dept].color); e.style.setProperty("--cd", DEPTS[dept].dark); e.style.setProperty("--on", DEPTS[dept].on || "#221d33"); return e; };
function head(kids = []) { $("#steps").replaceChildren(...kids); $("#book").replaceChildren(icon("file-text", 20), el("span", "", `Notebook ${solved()}/10`)); soundButton(); }

// ---- The building ----
// Who stands where, in pixels of the building drawing (756 wide). The rooms are empty on the left, furnished on the right.
const ROOMS = {it: [["sam", 82], ["rack", 190]], fin: [["iris", 78], ["chief", 150], ["penny", 252]], ops: [["tom", 62], ["dot", 120], ["crate", 214], ["basket", 306]], care: [["maya", 78], ["pip", 160], ["poppy", 262]]};
const LAMPS = {it: () => [...[333, 348, 364, 379, 399].flatMap((y, i) => [0, 1].map(k => [435 + k * 58 + (i * 5) % 9, y - 256, 4, 3, ["#54e08a", "#ff6f6f", "#ffd34d"][(i + k) % 3], i * .37 + k * .2])), [535, 74, 34, 3, "#54e08a", 0, "scan"]], fin: () => [[590, 90, 46, 46, "", 0, "lamp"]], ops: () => [[642, 129, 14, 4, "#1f8a57", 0, "scan"]], care: () => [[514, 74, 30, 4, "#7fe0ae", 0, "type"], [514, 82, 22, 4, "#ff9dc0", .6, "type"], [514, 90, 36, 4, "#cfd6ea", 1.1, "type"]]};
const px = v => `calc(${v} * var(--k))`;
let walkers = 0;
function folk(id, x, next) {
  const w = AGENTS[id] || PEOPLE[id], b = btn("folk", "", () => { emote(b, w.job, "wide"); beep("hop"); hopOnce(b); }); b.append(AGENTS[id] ? agent(id) : person(id), el("span", "name", w.name)); b.setAttribute("aria-label", `${w.name}. ${w.job}`); b.style.left = px(x); b.home = b.x = x;
  if (next) { b.classList.add("calls"); b.append(el("span", "call", "!")); } return b;
}
const hopOnce = b => { b.classList.remove("hop"); void b.offsetWidth; b.classList.add("hop"); };
// Every now and then, somebody takes a little walk.
async function live(host) { const me = ++walkers; if (still) return; while (me === walkers && host.isConnected) { await wait(700 + Math.random() * 1100); if (document.hidden) continue; const all = [...host.querySelectorAll(".folk:not(.calls)")], b = all[Math.random() * all.length | 0]; if (!b || b.classList.contains("walk") || b.matches(":hover")) continue; const to = b.home + Math.round(Math.random() * 36 - 18), ms = Math.abs(to - b.x) * 34; if (ms < 250) continue; b.style.transition = `left ${ms}ms linear`; b.style.left = px(b.x = to); b.classList.add("walk"); setTimeout(() => b.classList.remove("walk"), ms); } }

const room = (d, next) => el("div", "cut", pic("b-" + d, "wall"), ...LAMPS[d]().map(([x, y, w, h, col, t, k]) => { const i = el("i", "glow " + (k || "led")); i.style.cssText = `left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};${col ? `background:${col};` : ""}animation-delay:-${t}s`; return i; }), ...ROOMS[d].map(([id, x]) => folk(id, x, next?.scene.mid === id)));
function roof(...behind) {
  const sign = el("div", "sign", ..."KETTLE & CO.".split("").map((l, i) => { const s = el("span", "", l === " " ? "\u00a0" : l); s.style.animationDelay = -i * .9 + "s"; return s; })), smoke = el("div", "smoke", ...[0, 1, 2, 3].map(i => { const p = el("i"); p.style.animationDelay = -i * .8 + "s"; return p; }));
  return el("div", "cut", ...behind, pic("b-roof", "wall"), sign, smoke);
}
function building() {
  document.title = "OWASP Top 10 for Agentic Applications 2026"; const next = CASES.find(c => !save.stars[c.n]); pack(next ? "c" + next.n : "intro");
  const ticket = c => { const b = btn("ticket" + (c === next ? " next" : "") + (save.stars[c.n] ? " done" : ""), "", () => enter(c, b)); b.append(el("b", "", String(c.n)), el("span", "", c.title), save.stars[c.n] ? stars(save.stars[c.n]) : el("em", "", c === next ? "Start here" : c.when)); return b; };
  const floor = d => { const many = CASES.filter(c => c.dept === d), view = room(d, next); if (many.every(c => save.stars[c.n])) { const s = thing("crown"); s.classList.add("medal"); view.append(s); } return paint(el("section", "floor", view, el("div", "list" + (many.length > 2 ? " wide" : ""), el("h2", "", DEPTS[d].name), ...many.map(ticket))), d); };
  const last = btn("ticket night" + (next ? "" : " next"), "", () => wipe("#221d33", night)); last.append(el("b", "", "★"), el("span", "", "The last night"), el("em", "", save.night != null ? `${save.night} of 10` : next ? "Final round" : "Start here"));
  const lurker = el("div", "lurk", spy(next?.costume || "classique"));
  const house = el("div", "house", el("div", "floor top", roof()), ...["it", "fin", "ops", "care"].map(floor), el("div", "floor base", el("div", "cut", pic("b-street", "wall"), lurker, pic("hedge", "hedge")), el("div", "list", last)));
  const truck = el("div", "truck", thing("truck")), line = !solved() ? (save.met ? INTRO.rules : INTRO.hello) : next ? null : save.night == null ? INTRO.night : INTRO.again;
  const bar = el("div", "meter", ...CASES.map(c => el("i", save.stars[c.n] ? "on" : c === next ? "now" : ""))); bar.setAttribute("aria-hidden", "true");
  const town = el("div", "town", skyline(), el("div", "ground"), el("div", "hq", el("div", "intro", el("h1", "", "Kettle\u00a0&\u00a0Co. headquarters"), bubble(), el("div", "score", bar, el("p", "small", solved() ? `${solved()} of 10 cases solved, ${total()} of 30 stars` : "Ten short cases, based on the OWASP Top 10 for Agentic Applications 2026"))), house), truck);
  show(town); snow(town); head(); live(house);
  if (line) say(line); else tell(`Good work. Case ${next.n} is waiting in ${DEPTS[next.dept].name}: ${next.title.toLowerCase()}.`);
  if (next && (save.met || solved())) $(".guide").after(btn("main", `Play case ${next.n}`, () => enter(next, $(".ticket.next")), "play"));
  if (!next) $(".guide").after(btn("main", save.night == null ? "Play the last night" : "Try for ten", () => wipe("#221d33", night), "play"));
  if (!save.met && !solved()) { const go = btn("main", "Meet the team", () => { save.met = 1; keep(); go.replaceWith(btn("main", "Play case 1", () => enter(next, $(".ticket.next")), "play")); say(INTRO.rules); [...document.querySelectorAll(".folk")].forEach((b, i) => setTimeout(() => { hopOnce(b); if (i % 3 === 0) beep("hop"); }, i * 110)); }, "play"); $(".guide").after(go); }
}
// The camera goes into the room, then the case begins.
function enter(c, b) {
  const house = $(".house"), room = b?.closest(".floor")?.querySelector(".cut") || document.querySelector(".ticket.next")?.closest(".floor").querySelector(".cut");
  if (!still && house && room) { const h = house.getBoundingClientRect(), r = room.getBoundingClientRect(), z = 1.9, cx = r.left + r.width / 2 - h.left, cy = r.top + r.height / 2 - h.top; house.style.transformOrigin = `${cx}px ${cy}px`; house.animate([{transform: "none"}, {transform: `translate(${innerWidth / 2 - r.left - r.width / 2}px,${innerHeight / 2 - r.top - r.height / 2}px) scale(${z})`}], {duration: 460, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards"}); setTimeout(() => wipe(DEPTS[c.dept].color, () => open(c)), 140); }
  else open(c);
}

// ---- A case: story, break, fix, lesson ----
function open(c) {
  walkers++; document.title = `Case ${c.n}: ${c.title}`; let left = 3; const st = stage(c), panel = el("div", "panel"), guide = bubble(), page = paint(el("div", "case", el("div", "side", st, guide), panel), c.dept); show(page);
  const dots = k => head(["Story", "Break it", "Fix it", "Lesson"].map((t, i) => { const s = el("span", i === k ? "now" : i < k ? "past" : "", t); if (i === k) s.setAttribute("aria-current", "step"); return s; }));
  const title = (tag, cls, text) => el("div", "title", el("span", "tag " + cls, tag), el("h1", "", text)), swap = (...kids) => { panel.replaceChildren(...kids.filter(Boolean)); panel.classList.remove("in"); void panel.offsetWidth; panel.classList.add("in"); focusOn(panel); };
  const story = () => { dots(0); st.set("idle"); swap(title(`Case ${c.n}`, "", c.title), el("ul", "cast", ...[c.scene.mid, c.scene.with, c.scene.left, c.scene.right].filter(w => typeof w === "string" && w !== "spy").map(w => { const a = AGENTS[w], p = PEOPLE[w]; return el("li", "", el("div", "frame", a ? agent(w) : person(w)), el("div", "", el("b", "", (a || p).name), el("small", "", a ? "AI agent" : w === "nora" ? "Customer" : "Human"), el("span", "", (a || p).job))); })), btn("main big red", "Break it", () => round("break"), "play")); say(c.brief); };
  const round = kind => {
    const g = c[kind], brk = kind === "break", host = el("div", "play"); let over = false; document.body.classList.add("playing"); document.body.dataset.side = kind; dots(brk ? 1 : 2); st.calm(); swap(title(brk ? "Round 1, you attack" : "Round 2, you defend", brk ? "red" : "green", brk ? "Break it" : "Fix it"), !brk && el("p", "role", icon("shield-check", 22), DEFENSES[c.n].role), host); say(g.how); scrollTo({top: 0});
    GAMES[g.game](host, g, {
      note: say, fail: why => { if (over) return; left = Math.max(1, left - 1); st.lives.set(left); st.set("slip"); say(why); },
      win: () => { if (over) return; over = true; st.set(brk ? "leak" : "block"); say(g.win); host.inert = true; host.classList.add("over"); const go = btn("main", brk ? "Now fix it" : "What did we learn?", () => brk ? round("fix") : lesson(), "play"); panel.append(el("div", "result " + (brk ? "red" : "green"), brk ? thing("broken") : thing("crown"), el("b", "", brk ? c.got || "You're in" : "Blocked"), go)); go.focus({preventScroll: true});
        go.parentNode.scrollIntoView({block: innerWidth <= 900 ? "center" : "nearest", behavior: "smooth"}); }});
  };
  const lesson = () => {
    document.body.classList.remove("playing"); save.stars[c.n] = Math.max(save.stars[c.n] || 0, left); keep(); dots(3); const next = CASES.find(x => x.n > c.n && !save.stars[x.n]) || CASES.find(x => !save.stars[x.n]), won = stars(left); won.classList.add("stamp");
    page.classList.add("learn"); const sum = title("Case closed", "green", c.owasp); sum.append(won); swap(sum, build(c), page_(c, true), el("div", "row next", next ? btn("main", `Next: case ${next.n}`, () => wipe(DEPTS[next.dept].color, () => open(next)), "play") : btn("main", "The last night", () => wipe("#221d33", night), "play"), btn("quiet", "Back to the building", () => wipe("#ffffff", building)))); say(c.lesson); scrollTo({top: 0, behavior: "smooth"});
    confetti(); beep("win"); for (let i = 0; i < left; i++) setTimeout(() => beep("star"), 500 + i * 220);
  };
  story(); pack("c" + c.n);
}
const page_ = (c, short) => el("dl", "note", el("div", "", el("dt", "", "The official name"), el("dd", "", `${c.id}, ${c.owasp}`)), el("div", "", el("dt", "", "How it breaks"), el("dd", "", c.quiz.alarm)), el("div", "", el("dt", "", "How to stop it"), el("dd", "", c.quiz.answer)), !short && el("div", "", el("dt", "", "Tools"), el("dd", "", toolNames(c))));

// ---- The notebook ----
function notebook() {
  walkers++; document.title = "Notebook"; const g = bubble();
  show(el("div", "book", el("h1", "", "Field notebook"), g, ...CASES.map(c => paint(save.stars[c.n] ? el("article", "", el("header", "", el("div", "frame", agent(c.scene.mid)), el("div", "", el("h2", "", c.title), stars(save.stars[c.n]))), page_(c), el("p", "", c.lesson.text), el("details", "", el("summary", "", "See the code"), build(c)), el("div", "row", btn("quiet", "Hear it", () => { say(c.lesson); g.scrollIntoView({block: "nearest", behavior: "smooth"}); }, "play"), btn("quiet", "Play again", () => wipe(DEPTS[c.dept].color, () => open(c)), "rotate-ccw"))) : el("article", "locked", el("header", "", el("div", "frame", agent(c.scene.mid)), el("div", "", el("h2", "", `Case ${c.n}`), el("span", "", "Not solved yet"))), btn("quiet", "Open the case", () => wipe(DEPTS[c.dept].color, () => open(c)), "play")), c.dept))));
  head(); tell(solved() ? "Everything you learned is here. Press a lesson and I'll read it to you." : "This fills up as you solve cases.");
}

// ---- The last night: ten alarms ----
function night() {
  walkers++; document.title = "The last night"; let i = 0, good = 0; const panel = el("div", "panel"), guide = bubble(), who = spy("mage"), order = [3, 7, 1, 9, 4, 0, 6, 2, 8, 5], lamp = el("div", "siren"), view = el("div", "view dawn", pic("b-care", "room above"), pic("b-street", "room"), el("div", "lurk", who), pic("hedge", "hedge"), lamp), track = el("div", "track", ...order.map(() => el("i"))); track.setAttribute("aria-hidden", "true");
  show(el("div", "case final", el("div", "side", el("section", "stage", view, el("div", "place", el("b", "", "Saturday, 6:00"), el("span", "", "One hour before the sale"))), guide), panel)); document.body.classList.add("playing"); document.body.dataset.side = "night"; head(); say(INTRO.night); pack("intro");
  const mood = m => { who.dataset.mood = m; }, kick = cls => { view.classList.remove("jolt", "safe", "alarm"); void view.offsetWidth; if (cls) view.classList.add(...cls.split(" ")); };
  const ask = () => {
    const c = CASES[order[i]], others = [1, 4, 7].map(k => CASES[order[(i + k) % 10]]).filter(o => o.n + c.n !== 12 || o.n * c.n !== 20).slice(0, 2), opts = [c, ...others].sort((a, b) => (a.n * 7 + i) % 5 - (b.n * 7 + i) % 5 || a.n - b.n); track.children[i].className = "now"; kick("alarm"); if (i) beep("hit");
    const after = el("div", "after"), list = el("div", "picks", ...opts.map(o => { const b = btn("choice", o.quiz.answer, () => { list.inert = true; const ok = o === c; if (ok) good++; track.children[i].className = ok ? "good" : "bad"; b.classList.add(ok ? "hit" : "miss"); if (!ok) list.children[opts.indexOf(c)].classList.add("hit"); mood(ok ? "angry" : "gloat"); kick(ok ? "safe" : "alarm jolt"); beep(ok ? "block" : "no"); say(INTRO[ok ? "good" + (1 + good % 3) : "bad" + (1 + i % 2)]); const go = btn("main", i < 9 ? "Next alarm" : "Open the shop", () => { mood("idle"); i++; i < 10 ? ask() : end(); }, "play"); after.append(el("p", "small", (ok ? `Right. That is ${c.owasp}. ` : `This one is ${c.owasp}. ${c.quiz.answer}. `) + `In code: ${toolNames(c)}.`), go); go.focus({preventScroll: true}); go.scrollIntoView({block: "nearest", behavior: "smooth"}); }); return b; }));
    panel.replaceChildren(track, el("div", "title", el("span", "tag red", `Alarm ${i + 1} of 10`), el("h1", "ask", c.quiz.alarm)), list, after); panel.classList.remove("in"); void panel.offsetWidth; panel.classList.add("in");
  };
  const end = () => { save.night = Math.max(save.night || 0, good); keep(); const won = good >= 7; kick(); $(".place").replaceChildren(el("b", "", won ? "Saturday, 7:00" : "Saturday, 9:30"), el("span", "", won ? "Doors open" : "Two hours late")); mood(won ? "angry" : "gloat"); view.classList.add("day", won ? "won" : "lost"); if (won) view.append(el("div", "queue", ...["nora", "maya", "tom", "iris", "sam"].map((id, k) => { const p = person(id); p.style.animationDelay = `${.6 + k * .35}s`; return p; }))); panel.replaceChildren(track, el("div", "title", el("span", "tag " + (won ? "green" : "red"), won ? "The shop is open" : "The shop opens late"), el("h1", "ask", `${good} of 10 alarms stopped`)), el("div", "crew" + (won ? "" : " sad"), ...Object.keys(AGENTS).map((id, k) => { const a = agent(id); a.style.animationDelay = k * .12 + "s"; return a; })), el("p", "small", `${solved()} of 10 cases solved, ${total()} of 30 stars.`), el("div", "row", btn("main", "Back to the building", () => wipe("#ffffff", building), "play"), btn("quiet", "Try the night again", night, "rotate-ccw")), credit()); if (won) { say(INTRO.end); confetti(); beep("win"); } else say(INTRO.low); focusOn(panel); scrollTo({top: 0, behavior: "smooth"}); };
  ask();
}

// ---- Who made this ----
function credit() {
  const link = (text, url) => { const a = el("a", "", text); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a; };
  return el("footer", "credit", el("p", "", "Made by ", el("b", "", "Farouk El Makhchoune"), " ", link("Portfolio", "https://faroukelmak.vercel.app/"), " ", link("LinkedIn", "https://www.linkedin.com/in/farouk-el-makhchoune-6753b1248/")), el("p", "", "Based on the OWASP list, not affiliated with OWASP"));
}

// ---- The title screen ----
// The spy pops up behind the roof and turns one agent after the other. How to stop him is for the game to tell.
function door() {
  document.title = "OWASP Top 10 for Agentic Applications 2026"; const h1 = el("h1"); h1.append(el("span", "atk", "Hack"), " ten", el("br"), "AI agents.", el("br"), "Then ", el("span", "def", "save"), " them.");
  const wake = () => { sound.wake(); voice.src = SILENCE; voice.play().catch(() => {}); };
  const cards = CASES.map(c => { const b = paint(btn("risk", "", () => { wake(); wipe(DEPTS[c.dept].color, () => open(c)); }), c.dept); b.append(el("span", "on", agent(c.n === 7 ? "chief" : c.scene.mid)), el("span", "plate", el("b", "", String(c.n)), el("span", "", c.owasp))); b.who = b.querySelector(".on"); return b; });
  const start = btn("main big", solved() ? "Continue" : "Start your first day", () => { wake(); wipe("#7c4fd6", building); }, "play"), who = el("div", "peek", spy("mage"));
  const tower = el("div", "tower", el("div", "floor top", roof(who)), ...["it", "fin", "ops", "care"].map(d => el("div", "floor", room(d))), el("div", "floor base", el("div", "cut", pic("b-street", "wall"), pic("hedge", "hedge"))));
  const page = el("div", "door", skyline(), el("div", "ground"), tower, el("div", "copy", el("span", "topic", "OWASP Top 10 for Agentic Applications 2026"), h1, el("p", "", "The ten biggest security risks for AI agents, as ten short games. First you break an agent. Then you fix it, and you leave with the tool and the code that stop the attack."), start, el("p", "small", "Defenses built with NeMo Guardrails, LangGraph, Cisco MCP Scanner and Microsoft Agent Governance Toolkit.")), el("div", "risks", ...cards), credit());
  show(page); document.body.classList.add("titled"); snow(page); head(); live(page); if (still) return;
  (async () => { const on = () => page.isConnected; let k = 0; await wait(900); while (on()) {
    while (document.hidden && on()) await wait(500); who.classList.add("up"); await wait(750); if (!on()) return; const card = cards[k = (k + 3) % 10], body = card.who; who.firstChild.dataset.mood = "gloat";
    await fly(page, tiny("letter", 4, "#d8351f"), who, body, {ms: 900, high: 60}); if (!on()) return; body.classList.add("hacked"); burst(page, body, ["#d8351f", "#ff7a5c", "#221d33"], 14, 80); hopOnce(body); await wait(1500); if (!on()) return;
    who.classList.remove("up"); who.firstChild.dataset.mood = "idle"; await wait(900); if (!on()) return; body.classList.remove("hacked"); hopOnce(body); await wait(700); } })();
}
for (const n of ["b-roof", "b-it", "b-fin", "b-ops", "b-care", "b-street", "hedge", ...Object.keys(PEOPLE)]) new Image().src = src(n);
$("#home").prepend(hazel()); $("#home").onclick = () => wipe("#ffffff", building); $("#book").onclick = () => wipe("#ffffff", notebook);
pack("intro"); door(); document.body.classList.add("ready");
