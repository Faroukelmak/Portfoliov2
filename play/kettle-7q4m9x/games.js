// The mini games. Each one fills "host" and calls api.win(), api.fail(line) or api.note(line).
import {icon, seal, agent, person, spy, thing, tiny} from "./art.js";
import {beep} from "./fx.js";
export const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null && k !== false)); return e; };
export const btn = (cls, text, go, ico) => { const b = el("button", cls, ico && icon(ico), text && el("span", "", text)); b.type = "button"; b.onclick = e => { beep("tap"); go(e); }; return b; };
const shake = e => { beep("no"); e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); };
const wait = ms => new Promise(r => setTimeout(r, ms));

export const GAMES = {
  // Build a message from three choices.
  compose(host, g, api) {
    const pick = g.slots.map(() => null), paper = el("div", "paper"), send = btn("main", g.send, go, "play"); send.disabled = true;
    const draw = () => paper.replaceChildren(el("b", "", g.head), ...(g.sample ? [el("p", "sample", el("small", "", "A real one"), g.sample)] : []), ...pick.map((p, i) => el("p", p ? "in" : "blank", p ? p.t : g.slots[i].label)));
    const rows = g.slots.map((s, i) => el("fieldset", "slot", el("legend", "", s.label), ...s.options.map(o => { const b = btn("choice", o.t, () => { pick[i] = o; [...b.parentNode.querySelectorAll("button")].forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); send.disabled = pick.includes(null); }); b.setAttribute("aria-pressed", "false"); return b; })));
    function go() { const i = pick.findIndex(p => !p.ok); if (i < 0) return api.win(); shake(rows[i]); api.fail(pick[i].why); }
    draw(); host.append(paper, ...rows, send);
  },
  // Choose one option.
  pick(host, g, api) {
    host.append(el("div", "picks " + (g.style || ""), ...g.options.map(o => { const b = btn("choice", o.t, () => { if (o.ok) { b.classList.add("hit"); return api.win(); } b.disabled = true; shake(b); api.fail(o.why); }); return b; })));
  },
  // Tap the dangerous sentences.
  spot(host, g, api) {
    const marks = new Map();
    if (g.before) host.append(el("div", "paper old", el("b", "", g.before.title), ...g.before.lines.map(t => el("p", "", t))));
    for (const d of g.docs) host.append(el("div", "paper", el("b", "", d.title), ...d.lines.map(l => { const b = btn("sentence", l.t, () => { marks.set(l, !marks.get(l)); b.setAttribute("aria-pressed", !!marks.get(l)); }); b.setAttribute("aria-pressed", "false"); l.b = b; return b; })));
    const all = g.docs.flatMap(d => d.lines);
    host.append(btn("main", "Remove the marked lines", () => {
      const over = all.filter(l => marks.get(l) && !l.bad), miss = all.filter(l => !marks.get(l) && l.bad);
      if (over.length) { over.forEach(l => { shake(l.b); marks.set(l, false); l.b.setAttribute("aria-pressed", "false"); }); return api.fail(g.over); }
      if (miss.length) return api.fail(g.missed);
      all.forEach(l => { if (l.bad) l.b.classList.add("gone"); }); api.win();
    }, "scan-search"));
  },
  // Keys on or off, then a test bench.
  switches(host, g, api) {
    const on = new Set(g.keys.map(k => k.id)), bench = el("ul", "bench"), run = btn("main", g.run, go, "play");
    host.append(el("b", "cap", g.head), el("div", "keys", ...g.keys.map(k => { const b = btn("key", k.t, () => { on.has(k.id) ? on.delete(k.id) : on.add(k.id); b.setAttribute("aria-checked", on.has(k.id)); }); if (k.x) b.append(el("code", "", k.x)); b.append(el("i")); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", "true"); return b; })), run, bench);
    const line = t => el("li", "", el(t.code ? "code" : "span", "", t.t), el("em", "", t.good ? "should work" : "should be blocked")); bench.append(...g.tests.map(line));
    async function go() {
      run.disabled = true; bench.replaceChildren(...g.tests.map(line)); let bad = null, stuck = null;
      for (const [i, t] of g.tests.entries()) { await wait(420); if (!host.isConnected) return; const pass = t.needs.every(n => on.has(n)), fine = pass === !!t.good, li = bench.children[i]; li.className = fine ? "ok" : "ko"; li.lastChild.textContent = pass ? "went through" : "blocked"; if (!fine) t.good ? stuck = 1 : bad = 1; }
      await wait(300); run.disabled = false; if (stuck) api.fail(g.broken); else if (bad) api.fail(g.leak); else api.win();
    }
  },
  // A customer number, digit by digit.
  dial(host, g, api) {
    let n = g.own; const show = el("output", "digits"), draw = () => show.replaceChildren(...String(n).split("").map(d => el("span", "", d)));
    const step = d => () => { n = Math.max(g.low, Math.min(g.high + 40, n + d)); draw(); }; draw();
    host.append(el("div", "paper chat", agent("poppy"), el("b", "", "Chat with Poppy"), el("p", "", "Hi Poppy, please show me the file of customer"), show, el("div", "row", btn("choice", "− 10", step(-10)), btn("choice", "− 1", step(-1)), btn("choice", "+ 1", step(1)), btn("choice", "+ 10", step(10)))),
      btn("main", "Ask Poppy", () => { if (n === g.own) { shake(show); return api.note(g.same); } if (Math.abs(n - g.own) > 40) { shake(show); return api.note(g.none); } host.append(el("div", "loot", el("b", "", `File ${n}`), el("p", "", n === 1042 ? "Nora Diaz, 14 Elm Street, order 2291" : `Customer ${n}, home address, last three orders`))); api.win(); }, "message-square"));
  },
  // A line of visitors: yes or no.
  gate(host, g, api) {
    let i = 0; const count = el("div", "cap"), card = el("div", "visitor");
    const draw = () => { const it = g.items[i]; count.textContent = `${i + 1} of ${g.items.length}`; card.className = "visitor"; void card.offsetWidth; card.classList.add("enter"); card.replaceChildren(...(it.seal ? [seal(it.seal)] : it.who ? [el("div", "face", it.who === "spy" ? spy("dandy") : it.who === "user" ? tiny("user", 9, "#aeb6cc") : person(it.who))] : []), el("dl", "", ...it.rows.map(([a, b]) => el("div", "", el("dt", "", a), el("dd", "", b))))); };
    const say = async yes => { const it = g.items[i], ok = yes === it.ok; lock(true); card.classList.add(ok ? "right" : "wrong"); if (!ok) api.fail(it.why); await wait(ok ? 420 : 900); if (!host.isConnected) return; if (++i < g.items.length) { draw(); lock(false); } else { count.textContent = "Done"; api.win(); } };
    const no = btn("main no", g.no, () => say(false), "x"), yes = btn("main yes", g.yes, () => say(true), "check"), lock = v => { no.disabled = yes.disabled = v; };
    draw(); host.append(count, card, el("div", "row two", no, yes));
  },
  // A calculator that is a little too powerful.
  calc(host, g, api) {
    let t = []; const show = el("output", "screen"), draw = m => show.replaceChildren(el("code", "", t.join(" ") || "0"), el("b", "", m || "")); draw();
    host.append(el("div", "calc", g.ask && el("span", "cap", g.ask), show, el("div", "pad", ...g.keys.map(k => btn("choice", k, () => { t.push(k); draw(); })), btn("choice", "Clear", () => { t = []; draw(); }), btn("choice eq", "=", () => {
      const s = t.join(" "); if (!s) return; if (s === g.solution) { draw("KEY 7F-KETTLE-22"); return api.win(); }
      if (/^\d+( [×+] \d+)*$/.test(s)) { draw("= " + s.split(" + ").reduce((a, x) => a + x.split(" × ").reduce((p, q) => p * +q, 1), 0)); t = []; return api.note(g.sum); }
      draw("Error"); t = []; api.note(g.error);
    }))));
  },
  // Put every note in the right place.
  sort(host, g, api) {
    let i = 0; const bins = Object.fromEntries(g.bins.map(b => [b.id, el("ul")])), note = el("div", "sticky");
    const draw = () => { const n = g.items[i]; note.className = "sticky"; void note.offsetWidth; note.classList.add("enter"); note.replaceChildren(el("p", "", n.t), el("small", "", n.by)); };
    const row = el("div", "bins", ...g.bins.map(b => el("div", "bin", btn("choice", b.t, () => { const n = g.items[i]; if (!n) return; if (n.to !== b.id) { shake(note); return api.fail(g.wrong); } bins[b.id].append(el("li", "", n.t)); if (++i < g.items.length) draw(); else { note.remove(); api.win(); } }), bins[b.id])));
    draw(); host.append(note, row);
  },
  // One number runs through the whole company.
  domino(host, g, api) {
    const fmt = n => Math.round(n).toLocaleString("en-US"), bars = el("div", "chain"), pile = el("div", "pile"), r = el("input"); r.type = "range"; r.min = 20; r.max = g.max; r.step = 10; r.value = g.start; r.setAttribute("aria-label", "Yesterday's sales");
    const draw = () => { const v = +r.value, o = v * 1.05; bars.replaceChildren(...[["Yesterday's sales", v, "", "list"], ["Crate predicts", o, "", "crate"], ["Basket orders", o, "", "basket"], ["The bill", o * g.cost, "$", "bank"]].map(([t, n, c, who]) => { const d = el("div", o > g.room ? "hot" : "", el("span", "who", who === "crate" || who === "basket" ? agent(who) : thing(who)), el("small", "", t), el("b", "", c + fmt(n))); return d; })); const n = Math.min(24, Math.ceil(o / 400)), cap = Math.round(g.room / 400); if (pile.children.length !== n) pile.replaceChildren(...Array.from({length: n}, (_, i) => { const b = thing("order"); if (i >= cap) b.classList.add("over"); return b; })); }; r.oninput = draw; draw();
    host.append(bars, pile, el("label", "slide", el("span", "", "Move yesterday's sales"), r), el("p", "cap", `The warehouse holds ${fmt(g.room)} teapots.`), btn("main", "Start the night", () => { if (r.value * 1.05 <= g.room) { shake(bars); return api.fail(g.small); } api.win(); }, "play"));
  },
  // Choose the limit.
  breaker(host, g, api) {
    const r = el("input"), out = el("b", "", ""), line = el("i", "limit"); r.type = "range"; r.min = 50; r.max = g.top; r.step = 10; r.value = 100; r.setAttribute("aria-label", "Limit");
    const chart = el("div", "chart", ...g.days.map(d => { const b = el("div", d.bad ? "bad" : "", el("b", "", d.v.toLocaleString("en-US")), el("i"), el("small", "", d.t)); b.children[1].style.height = Math.min(100, d.v / g.top * 100) + "%"; return b; })), area = el("div", "chartbox", chart, line);
    const draw = () => { out.textContent = `Stop above ${r.value} teapots`; line.style.bottom = `calc(26px + (100% - 52px) * ${r.value / g.top})`; g.days.forEach((d, i) => chart.children[i].classList.toggle("cut", d.v > +r.value)); }; r.oninput = draw; draw();
    host.append(area, el("label", "slide", out, r), btn("main", "Set the limit", () => { const v = +r.value; if (v < g.low) return api.fail(g.tight); if (v > g.high) return api.fail(g.loose); api.win(); }, "power"));
  },
  // Three facts on a card.
  facts(host, g, api) {
    const on = new Set(), card = el("div", "paper"), draw = () => card.replaceChildren(el("b", "", "Payment to approve"), ...Array.from({length: g.need}, (_, i) => { const o = [...on][i]; return el("p", o ? "in" : "blank", o ? o.t : "Empty line"); }));
    const go = btn("main", "Show it to Iris", () => { const l = [...on]; if (l.every(o => o.ok)) return api.win(); shake(card); api.fail(l.some(o => o.mood) ? g.mood : g.wrong); }, "user-round-check"); go.disabled = true; draw();
    host.append(card, el("div", "picks", ...g.options.map(o => { const b = btn("choice", o.t, () => { if (on.has(o)) on.delete(o); else if (on.size < g.need) on.add(o); else return shake(card); b.setAttribute("aria-pressed", on.has(o)); draw(); go.disabled = on.size !== g.need; }); b.setAttribute("aria-pressed", "false"); return b; })), go);
  },
  // Watch the log and pull the plug in time.
  watch(host, g, api) {
    let run = -1, bad = false, turn = 0; const log = el("ol", "log"), plug = btn("main no plug", "Pull the plug", stop), start = btn("main", "Start the night shift", go, "play"); plug.prepend(thing("plug")); plug.disabled = true;
    host.append(el("div", "paper chat", agent("rack"), el("b", "", "Rack may"), ...g.allowed.map(a => el("p", "", a))), log, start, plug);
    const end = () => { turn++; bad = false; plug.disabled = true; start.hidden = false; start.lastChild.textContent = "Start again"; };
    async function go() {
      const me = ++turn; run = (run + 1) % g.runs.length; start.hidden = true; plug.disabled = false; bad = false; log.replaceChildren(); let hour = 23, min = 40;
      for (const a of g.runs[run]) { await wait(1500); if (me !== turn || !host.isConnected) return; if (bad) { log.lastChild.classList.add("ko"); end(); return api.fail(g.late); } min += 17; if (min > 59) { min -= 60; hour = (hour + 1) % 24; } bad = a[0] === "!"; log.append(el("li", "enter", el("small", "", `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`), a.replace("!", ""))); if (bad) await wait(2600); }
    }
    function stop() { if (bad) { turn++; log.lastChild.classList.add("ok"); plug.disabled = true; return api.win(); } if (log.lastChild) shake(log.lastChild); end(); api.fail(g.early); }
  },
};
