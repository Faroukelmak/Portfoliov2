// The engineer's page: where the defense sits, which tool does it, and the code.
import {DEFENSES} from "./defenses.js";
import {el, btn} from "./games.js";
export const toolNames = c => DEFENSES[c.n].tools.map(t => t[0]).join(" and ");
const link = (text, url) => { const a = el("a", "", text); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a; };

// Light coloring: comments, strings and keywords, nothing more.
const WORDS = /(#[^\n]*)|("""[\s\S]*?"""|f?"(?:[^"\\\n]|\\.)*"|'[^'\n]*')|\b(from|import|def|return|if|else|not|in|is|for|with|as|try|except|finally|raise|class|global|and|or|None|True|False)\b/g;
function color(code, yaml) {
  const out = el("code"); let at = 0;
  for (const m of code.matchAll(yaml ? /(#[^\n]*)|("[^"\n]*")|^([ -]*[\w]+)(?=:)/gm : WORDS)) { out.append(code.slice(at, m.index), el("span", m[1] ? "c" : m[2] ? "s" : "k", m[0])); at = m.index + m[0].length; }
  out.append(code.slice(at)); return out;
}
export function build(c) {
  const d = DEFENSES[c.n], pre = el("pre"), tabs = d.code.map(([name], i) => btn("tab" + (i ? "" : " bad"), i ? name : "Before", () => pick(i))); pre.tabIndex = 0;
  const copy = btn("copy", "Copy", async () => { try { await navigator.clipboard.writeText(d.code[now][1]); copy.textContent = "Copied"; } catch { getSelection().selectAllChildren(pre); copy.textContent = "Selected"; } setTimeout(() => { copy.textContent = "Copy"; }, 1600); }); let now = 1;
  const pick = i => { now = i; tabs.forEach((t, k) => t.setAttribute("aria-pressed", k === i)); pre.replaceChildren(color(d.code[i][1], /ya?ml$/.test(d.code[i][0]))); pre.classList.toggle("old", !i); pre.scrollLeft = 0; }; pick(1);
  return el("section", "build", el("h2", "", "How to build it"),
    el("ol", "flow", ...d.flow.map(s => el("li", s[0] === "*" ? "guard" : "", s.replace("*", "")))),
    el("ul", "kit", ...d.tools.map(([name, how, url]) => el("li", "", link(name, url), el("code", "", how)))),
    el("div", "code", el("div", "tabs", ...tabs, copy), pre),
    el("dl", "limits", el("div", "", el("dt", "", "What it won't stop"), el("dd", "", d.limit)), el("div", "", el("dt", "", "Go further"), el("dd", "", d.also, " ", link("Read the OWASP page", d.url)))));
}
