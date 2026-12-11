/*
 * Animated explainers for blog articles.
 * In Markdown:  <div class="viz" data-viz="agent-loop"></div>
 * Available:    agent-loop, summarization, human-in-the-loop,
 *               text-to-object, schema-flow, nested, validation-gate, labels-vs-check,
 *               agent-rollout, loss-mask, rejection-sampling, training-signals
 * Labels follow <html lang>. With prefers-reduced-motion the final state is shown, no animation.
 */
(function () {
  var EN = document.documentElement.lang === 'en';
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var L = function (fr, en) { return EN ? en : fr; };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, REDUCED ? 0 : ms); }); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  var ICON = {
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5l12 7-12 7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6v12M15 6v12"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01"/></svg>',
    tool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-2.5z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/></svg>',
  };

  /* run a scene forever, only while visible */
  function loop(root, scene) {
    var visible = false, running = false;
    async function run() {
      if (running) return; running = true;
      do { await scene(); if (REDUCED) break; await wait(1600); } while (visible);
      running = false;
    }
    if (REDUCED || !('IntersectionObserver' in window)) { scene(); return; }
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting; if (visible) run();
    }, { threshold: 0.35 }).observe(root);
  }

  /* ------------------------------------------------------------ 1. agent loop */
  function agentLoop(root) {
    var steps = [
      ['node', ICON.user, L('Message', 'Message'), ''],
      ['hook', '', 'before_model', L('Résumé de l\'historique', 'Summarize history')],
      ['node', ICON.bot, L('Modèle', 'Model'), ''],
      ['hook', '', 'after_model', L('Validation humaine', 'Human approval')],
      ['node', ICON.tool, L('Outil', 'Tool'), ''],
      ['node', ICON.check, L('Réponse', 'Answer'), ''],
    ];
    var row = el('div', 'vz-loop');
    var items = steps.map(function (s, i) {
      var it = el('div', 'vz-step vz-' + s[0],
        (s[1] ? '<span class="vz-ic">' + s[1] + '</span>' : '') +
        '<span class="vz-t">' + s[2] + '</span>' + (s[3] ? '<span class="vz-s">' + s[3] + '</span>' : ''));
      row.appendChild(it);
      if (i < steps.length - 1) row.appendChild(el('span', 'vz-arrow', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'));
      return it;
    });
    var back = el('div', 'vz-back', L('L\'outil renvoie son résultat au modèle, puis la boucle recommence', 'The tool sends its result back to the model, then the loop starts again'));
    root.append(row, back);
    loop(root, async function () {
      for (var i = 0; i < items.length; i++) {
        items.forEach(function (x, j) { x.classList.toggle('on', j === i); x.classList.toggle('done', j < i); });
        await wait(i === 1 || i === 3 ? 1500 : 900);
      }
      if (REDUCED) items.forEach(function (x) { x.classList.remove('on'); x.classList.add('done'); });
      else { await wait(600); items.forEach(function (x) { x.classList.remove('on', 'done'); }); }
    });
  }

  /* ------------------------------------------------------------ 2. summarization */
  function summarization(root) {
    var head = el('div', 'vz-head');
    var count = el('span', 'vz-count');
    var rule = el('span', 'vz-rule', 'trigger <b>10</b> · keep <b>4</b>');
    head.append(count, rule);
    var list = el('div', 'vz-msgs');
    var note = el('div', 'vz-note');
    root.append(head, list, note);
    var setCount = function (n, hot) { count.innerHTML = '<b>' + n + '</b> messages'; count.classList.toggle('hot', !!hot); };
    var msg = function (who, n) {
      var m = el('div', 'vz-msg ' + (who === 'q' ? 'q' : 'a'),
        '<span class="vz-ic">' + (who === 'q' ? ICON.user : ICON.bot) + '</span>' +
        (who === 'q' ? L('Question ', 'Question ') : L('Réponse ', 'Answer ')) + n);
      list.appendChild(m); requestAnimationFrame(function () { m.classList.add('in'); });
      return m;
    };
    loop(root, async function () {
      list.innerHTML = ''; note.textContent = ''; setCount(0);
      var all = [];
      for (var i = 1; i <= 5; i++) {
        all.push(msg('q', i)); setCount(all.length); await wait(380);
        all.push(msg('a', i)); setCount(all.length); await wait(380);
      }
      all.push(msg('q', 6)); setCount(all.length, true);
      note.textContent = L('11 messages, le seuil de 10 est dépassé', '11 messages, the threshold of 10 is exceeded');
      await wait(1300);
      var old = all.slice(0, all.length - 4), kept = all.slice(-4);
      old.forEach(function (m) { m.classList.add('old'); });
      kept.forEach(function (m) { m.classList.add('kept'); });
      note.textContent = L('Les 4 derniers sont gardés, les 7 autres vont être résumés', 'The last 4 are kept, the other 7 will be summarized');
      await wait(1800);
      old.forEach(function (m) { m.classList.add('gone'); });
      await wait(REDUCED ? 0 : 500);
      old.forEach(function (m) { m.remove(); });
      var sum = el('div', 'vz-msg sum', '<span class="vz-ic">' + ICON.doc + '</span>' + L('Résumé de la conversation', 'Summary of the conversation'));
      list.insertBefore(sum, list.firstChild); requestAnimationFrame(function () { sum.classList.add('in'); });
      setCount(5);
      note.textContent = L('7 messages remplacés par 1 résumé', '7 messages replaced by 1 summary');
      await wait(1300);
      kept.forEach(function (m) { m.classList.remove('kept'); });
      msg('a', 6); setCount(6);
      note.textContent = L('Le modèle répond, l\'historique repart de 6 messages', 'The model answers, the history restarts from 6 messages');
      await wait(2200);
    });
  }

  /* ------------------------------------------------------------ 3. human in the loop */
  function hitl(root) {
    var lane = el('div', 'vz-hitl');
    var s1 = el('div', 'vz-card', '<span class="vz-ic">' + ICON.user + '</span><div><small>' + L('Utilisateur', 'User') + '</small>' + L('Envoie un email à john@example.com', 'Send an email to john@example.com') + '</div>');
    var s2 = el('div', 'vz-card', '<span class="vz-ic">' + ICON.bot + '</span><div><small>' + L('Agent', 'Agent') + '</small><code>send_email(recipient="<span class="vz-rcpt">john@example.com</span>")</code></div>');
    var s3 = el('div', 'vz-card pause', '<span class="vz-ic">' + ICON.pause + '</span><div><small>Middleware</small>' + L('Pause, en attente d\'une décision', 'Paused, waiting for a decision') + '</div>');
    var choices = el('div', 'vz-choices');
    var bA = el('span', 'vz-choice approve', ICON.check + 'approve');
    var bE = el('span', 'vz-choice edit', ICON.pen + 'edit');
    var bR = el('span', 'vz-choice reject', ICON.cross + 'reject');
    choices.append(bA, bE, bR);
    var s4 = el('div', 'vz-card result', '<span class="vz-ic">' + ICON.mail + '</span><div><small class="vz-rtitle"></small><span class="vz-rtext"></span></div>');
    lane.append(s1, s2, s3, choices, s4);
    root.appendChild(lane);
    var cards = [s1, s2, s3, choices, s4];
    var rcpt = s2.querySelector('.vz-rcpt');
    var scenarios = [
      [bA, L('Outil exécuté', 'Tool executed'), L('Email envoyé à john@example.com', 'Email sent to john@example.com'), 'ok', null],
      [bE, L('Outil exécuté avec les arguments modifiés', 'Tool executed with the edited arguments'), L('Email envoyé à jane@example.com', 'Email sent to jane@example.com'), 'ok', 'jane@example.com'],
      [bR, L('Outil non exécuté', 'Tool not executed'), L('L\'agent est informé du refus', 'The agent is told the call was rejected'), 'no', null],
    ];
    var k = 0;
    loop(root, async function () {
      var sc = scenarios[REDUCED ? 0 : k++ % scenarios.length];
      cards.forEach(function (c) { c.classList.remove('in', 'live'); });
      [bA, bE, bR].forEach(function (b) { b.classList.remove('picked', 'dim'); });
      rcpt.textContent = 'john@example.com'; rcpt.classList.remove('edited');
      s4.classList.remove('ok', 'no');
      for (var i = 0; i < 3; i++) { cards[i].classList.add('in', 'live'); await wait(i === 2 ? 1300 : 900); cards[i].classList.remove('live'); }
      s3.classList.add('live');
      choices.classList.add('in'); await wait(900);
      sc[0].classList.add('picked'); [bA, bE, bR].forEach(function (b) { if (b !== sc[0]) b.classList.add('dim'); });
      await wait(700);
      if (sc[4]) { rcpt.textContent = sc[4]; rcpt.classList.add('edited'); await wait(900); }
      s3.classList.remove('live');
      s4.querySelector('.vz-rtitle').textContent = sc[1];
      s4.querySelector('.vz-rtext').textContent = sc[2];
      s4.classList.add('in', sc[3]);
      await wait(2200);
    });
  }


  /* ------------------------------------------------------------ 4. free text -> object */
  function textToObject(root) {
    var wrap = el('div', 'vz-two');
    var left = el('div', 'vz-panel');
    left.innerHTML = '<small>' + L('Sans schéma, du texte libre', 'Without a schema, free text') + '</small><p class="vz-text">' +
      '<b class="tk" data-k="0">Inception</b> (<b class="tk" data-k="1">2010</b>) is a science-fiction film directed by ' +
      '<b class="tk" data-k="2">Christopher Nolan</b>. It has a rating of about <b class="tk" data-k="3">8.8</b>/10 and follows a thief who steals secrets through dreams...</p>';
    var mid = el('span', 'vz-arrow big', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>');
    var right = el('div', 'vz-panel vz-obj');
    var fields = [['title', 'str', '"Inception"'], ['year', 'int', '2010'], ['director', 'str', '"Christopher Nolan"'], ['rating', 'float', '8.8']];
    right.innerHTML = '<small>' + L('Avec un schéma, un objet Movie', 'With a schema, a Movie object') + '</small>' +
      fields.map(function (f, i) { return '<div class="vz-field" data-k="' + i + '"><span class="n">' + f[0] + '</span><span class="t">' + f[1] + '</span><span class="v">' + f[2] + '</span></div>'; }).join('');
    wrap.append(left, mid, right); root.appendChild(wrap);
    var tks = left.querySelectorAll('.tk'), fs = right.querySelectorAll('.vz-field');
    loop(root, async function () {
      tks.forEach(function (t) { t.classList.remove('on'); }); fs.forEach(function (f) { f.classList.remove('in', 'on'); });
      right.classList.remove('done'); await wait(900);
      for (var i = 0; i < tks.length; i++) {
        tks[i].classList.add('on'); fs[i].classList.add('in', 'on'); await wait(850); fs[i].classList.remove('on');
      }
      right.classList.add('done'); await wait(2200);
    });
  }

  /* ------------------------------------------------------------ 5. class -> tool -> values -> object */
  function schemaFlow(root) {
    var cols = [
      [L('1. Votre classe', '1. Your class'), '<code>class Movie(BaseModel)</code><span>title: str</span><span>year: int</span><span>rating: float</span>'],
      [L('2. Outil envoyé au modèle', '2. Tool sent to the model'), '<code>tool "Movie"</code><span>title  ' + L('texte', 'string') + '</span><span>year  ' + L('entier', 'integer') + '</span><span>rating  ' + L('nombre', 'number') + '</span>'],
      [L('3. Le modèle remplit', '3. The model fills it in'), '<code>Movie(...)</code><span>title = "Inception"</span><span>year = 2010</span><span>rating = 8.8</span>'],
      [L('4. Pydantic vérifie', '4. Pydantic checks'), '<code>Movie</code><span class="ok">title ' + ICON.check + '</span><span class="ok">year ' + ICON.check + '</span><span class="ok">rating ' + ICON.check + '</span>'],
    ];
    var row = el('div', 'vz-flow');
    var cards = cols.map(function (c, i) {
      var card = el('div', 'vz-fcard', '<small>' + c[0] + '</small>' + c[1]);
      row.appendChild(card);
      if (i < cols.length - 1) row.appendChild(el('span', 'vz-arrow', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'));
      return card;
    });
    root.appendChild(row);
    loop(root, async function () {
      cards.forEach(function (c) { c.classList.remove('in', 'on'); });
      for (var i = 0; i < cards.length; i++) {
        cards[i].classList.add('in', 'on'); await wait(1300); cards[i].classList.remove('on');
      }
      await wait(1800);
    });
  }

  /* ------------------------------------------------------------ 6. nested objects */
  function nested(root) {
    var box = el('div', 'vz-nest');
    box.innerHTML = '<div class="vz-nest-h"><code>MovieDetails</code><span>title = "Inception"</span><span>year = 2010</span></div>' +
      '<div class="vz-nest-row"><span class="n">genres</span><div class="vz-chips"></div></div>' +
      '<div class="vz-nest-row"><span class="n">cast</span><div class="vz-actors"></div></div>';
    root.appendChild(box);
    var chips = box.querySelector('.vz-chips'), actors = box.querySelector('.vz-actors');
    var G = ['Science fiction', 'Action', 'Thriller'];
    var A = [['Leonardo DiCaprio', 'Dom Cobb'], ['Joseph Gordon-Levitt', 'Arthur'], ['Elliot Page', 'Ariadne']];
    loop(root, async function () {
      chips.innerHTML = ''; actors.innerHTML = ''; await wait(700);
      for (var i = 0; i < G.length; i++) { var c = el('span', 'vz-chip', '"' + G[i] + '"'); chips.appendChild(c); (function (c) { requestAnimationFrame(function () { c.classList.add('in'); }); })(c); await wait(350); }
      await wait(400);
      for (var j = 0; j < A.length; j++) {
        var a = el('div', 'vz-actor', '<code>Actor</code><span>name = "' + A[j][0] + '"</span><span>role = "' + A[j][1] + '"</span>');
        actors.appendChild(a); (function (a) { requestAnimationFrame(function () { a.classList.add('in'); }); })(a); await wait(700);
      }
      await wait(2400);
    });
  }

  /* ------------------------------------------------------------ 7. validation gate */
  function validationGate(root) {
    var rows = [
      ['year', '"2010"', L('texte', 'string'), '2010', L('converti en entier', 'converted to integer'), 'ok'],
      ['rating', '88', '', L('refusé', 'rejected'), L('doit être ≤ 10', 'must be ≤ 10'), 'no'],
      ['phone', '"+33 6 42 75 98 75"', '', '"+33642759875"', L('nettoyé par normalize_phone()', 'cleaned by normalize_phone()'), 'ok'],
      ['phone', '"06 42 75 98 75"', '', L('refusé', 'rejected'), 'Missing country code', 'no'],
    ];
    var head = el('div', 'vz-gate-head', '<span>' + L('Réponse du modèle', 'Model answer') + '</span><span>Pydantic</span><span>' + L('Résultat', 'Result') + '</span>');
    var list = el('div', 'vz-gate');
    var items = rows.map(function (r) {
      var it = el('div', 'vz-grow',
        '<div class="in"><span class="n">' + r[0] + '</span> <code>' + r[1] + '</code>' + (r[2] ? '<em>' + r[2] + '</em>' : '') + '</div>' +
        '<div class="gate"><span class="dot"></span></div>' +
        '<div class="out ' + r[5] + '"><span class="ic2">' + (r[5] === 'ok' ? ICON.check : ICON.cross) + '</span><div><code>' + r[3] + '</code><em>' + r[4] + '</em></div></div>');
      list.appendChild(it); return it;
    });
    root.append(head, list);
    loop(root, async function () {
      items.forEach(function (i) { i.classList.remove('s1', 's2', 's3'); });
      for (var i = 0; i < items.length; i++) {
        items[i].classList.add('s1'); await wait(600);
        items[i].classList.add('s2'); await wait(700);
        items[i].classList.add('s3'); await wait(900);
      }
      await wait(2200);
    });
  }

  /* ------------------------------------------------------------ 8. TypedDict vs Pydantic */
  function labelsVsCheck(root) {
    var inp = el('div', 'vz-input', '<small>' + L('Le modèle renvoie', 'The model returns') + '</small><code>year = "deux mille dix"</code>');
    var lanes = el('div', 'vz-lanes');
    var td = el('div', 'vz-lane', '<small>TypedDict / dataclass</small><div class="vz-lane-res warn">' + ICON.check + '<span>' + L('accepté sans contrôle', 'accepted, nothing checked') + '</span></div><p>' + L('La valeur entre dans votre code et casse plus loin', 'The value enters your code and breaks later') + '</p>');
    var pd = el('div', 'vz-lane', '<small>Pydantic</small><div class="vz-lane-res no">' + ICON.cross + '<span>' + L('refusé à l\'entrée', 'rejected at the door') + '</span></div><p>' + L('year doit être un entier', 'year must be an integer') + '</p>');
    lanes.append(td, pd); root.append(inp, lanes);
    loop(root, async function () {
      [inp, td, pd].forEach(function (x) { x.classList.remove('in'); });
      inp.classList.add('in'); await wait(1100);
      td.classList.add('in'); await wait(1300);
      pd.classList.add('in'); await wait(2600);
    });
  }

  /* ------------------------------------------------------------ 9. agent rollout (training agents) */
  function agentRollout(root) {
    var lane = el('div', 'vz-hitl vz-roll');
    var rows = [
      ['', ICON.user, L('Utilisateur', 'User'), L('Je prends un parapluie demain à Lyon&nbsp;?', 'Should I take an umbrella in Lyon tomorrow?')],
      ['', ICON.bot, L('Modèle', 'Model'), L('Je demande la météo', 'I ask for the weather') + ' <code>meteo("Lyonn")</code>'],
      ['err', ICON.tool, L('Outil météo', 'Weather tool'), L('Erreur, ville introuvable', 'Error, city not found')],
      ['', ICON.bot, L('Modèle', 'Model'), L('Je corrige la faute', 'I fix the typo') + ' <code>meteo("Lyon")</code>'],
      ['ok', ICON.tool, L('Outil météo', 'Weather tool'), L('Pluie, 80&nbsp;%', 'Rain, 80%')],
      ['', ICON.bot, L('Modèle', 'Model'), L('Oui, prends un parapluie', 'Yes, take an umbrella')],
    ];
    var cards = rows.map(function (r) {
      var c = el('div', 'vz-card ' + r[0], '<span class="vz-ic">' + r[1] + '</span><div><small>' + r[2] + '</small>' + r[3] + '</div>');
      lane.appendChild(c); return c;
    });
    var rew = el('div', 'vz-card vz-reward', '<span class="vz-ic">' + ICON.check + '</span><div><small>' + L('Note', 'Score') +
      '</small>' + L('La réponse finale est juste, la note arrive seulement maintenant', 'The final answer is right, the score only arrives now') + '</div>');
    lane.appendChild(rew);
    var tag = el('div', 'vz-note', '');
    root.append(lane, tag);
    loop(root, async function () {
      cards.concat(rew).forEach(function (c) { c.classList.remove('in', 'live'); }); tag.textContent = '';
      for (var i = 0; i < cards.length; i++) {
        cards[i].classList.add('in', 'live'); await wait(i === 2 ? 1500 : 1000); cards[i].classList.remove('live');
      }
      tag.textContent = L('Tout cet échange forme une trace', 'This whole exchange is one trace');
      await wait(1300);
      rew.classList.add('in', 'live'); await wait(2400); rew.classList.remove('live');
    });
  }

  /* ------------------------------------------------------------ 10. loss mask */
  function lossMask(root) {
    var lines = [
      ['ctx', L('Système', 'System'), L('Tu as un outil météo', 'You have a weather tool')],
      ['ctx', L('Utilisateur', 'User'), L('Je prends un parapluie demain à Lyon&nbsp;?', 'Should I take an umbrella in Lyon tomorrow?')],
      ['mdl', L('Modèle', 'Model'), 'meteo("Lyon")'],
      ['ctx', L('Outil', 'Tool'), L('Pluie, 80&nbsp;%', 'Rain, 80%')],
      ['mdl', L('Modèle', 'Model'), L('Oui, prends un parapluie', 'Yes, take an umbrella')],
    ];
    var box = el('div', 'vz-mask');
    var ls = lines.map(function (l) {
      var r = el('div', 'vz-mline ' + l[0], '<span class="h">' + l[1] + '</span><span class="b">' + l[2] + '</span>');
      box.appendChild(r); return r;
    });
    var legend = el('div', 'vz-mleg', '<span class="it"><span class="k mdl"></span>' + L('le modèle apprend à l\'écrire', 'the model learns to write it') + '</span><span class="it"><span class="k ctx"></span>' + L('le modèle le lit seulement', 'the model only reads it') + '</span>');
    var note = el('div', 'vz-note', '');
    root.append(box, legend, note);
    loop(root, async function () {
      box.classList.remove('masked'); legend.classList.remove('in'); note.textContent = '';
      ls.forEach(function (x) { x.classList.remove('in'); });
      for (var i = 0; i < ls.length; i++) { ls[i].classList.add('in'); await wait(700); }
      note.textContent = L('Le modèle reçoit toute la conversation', 'The model receives the whole conversation');
      await wait(1500);
      box.classList.add('masked'); legend.classList.add('in');
      note.textContent = L('Mais il n\'est corrigé que sur ses propres lignes', 'But it is only corrected on its own lines');
      await wait(3200);
    });
  }

  /* ------------------------------------------------------------ 11. rejection sampling */
  function rejectionSampling(root) {
    var head = el('div', 'vz-head');
    var count = el('span', 'vz-count'); var rule = el('span', 'vz-rule', '464 ' + L('exercices', 'exercises') + ' × <b>4</b>');
    head.append(count, rule);
    var grid = el('div', 'vz-dots');
    var N = 48, FAIL = [3, 9, 14, 17, 22, 27, 30, 35, 38, 41, 44, 47];
    var dots = [];
    for (var i = 0; i < N; i++) { var d = el('span', 'vz-dot'); grid.appendChild(d); dots.push(d); }
    var note = el('div', 'vz-note', '');
    root.append(head, grid, note);
    var setC = function (html) { count.innerHTML = html; };
    loop(root, async function () {
      dots.forEach(function (d) { d.className = 'vz-dot'; }); note.textContent = ''; setC('<b>0</b> ' + L('tentatives', 'attempts'));
      for (var i = 0; i < N; i++) { dots[i].classList.add('in'); if (i % 4 === 3) { setC('<b>' + Math.round((i + 1) / N * 1856) + '</b> ' + L('tentatives', 'attempts')); await wait(70); } }
      note.textContent = L('Le gros modèle tente chaque exercice 4 fois', 'The big model tries each exercise 4 times');
      await wait(1400);
      dots.forEach(function (d, j) { d.classList.add(FAIL.indexOf(j) >= 0 ? 'no' : 'ok'); });
      note.textContent = L('Des tests automatiques vérifient chaque essai', 'Automatic tests check every attempt');
      await wait(1600);
      dots.forEach(function (d) { if (d.classList.contains('no')) d.classList.add('gone'); });
      setC('<b>1 380</b> ' + L('exemples gardés', 'examples kept')); count.classList.add('good');
      note.textContent = L('On ne garde que les essais réussis, ce sont les exemples à imiter', 'Only the successful attempts are kept, they become the examples to imitate');
      await wait(2800); count.classList.remove('good');
    });
  }

  /* ------------------------------------------------------------ 12. three training signals */
  function trainingSignals(root) {
    var cols = [
      [L('Imiter', 'Imitate'), L('Un modèle plus fort travaille', 'A stronger model works'), L('Notre modèle recopie ses traces', 'Our model copies its traces')],
      [L('Être corrigé', 'Get corrected'), L('Notre modèle travaille', 'Our model works'), L('Le professeur dit, mot par mot, ce qu\'il aurait écrit', 'The teacher says, word by word, what it would have written')],
      [L('Essayer', 'Try'), L('Notre modèle travaille seul', 'Our model works alone'), L('Une note à la fin de chaque essai', 'A score at the end of each attempt')],
    ];
    var wrap = el('div', 'vz-lanes vz-three');
    var lanes = cols.map(function (c) {
      var x = el('div', 'vz-lane', '<small>' + c[0] + '</small><div class="vz-sig"><span class="q">' + L('Qui fait la tâche', 'Who does the task') +
        '</span><span class="a">' + c[1] + '</span></div><div class="vz-sig"><span class="q">' + L('D\'où vient la leçon', 'Where the lesson comes from') + '</span><span class="a v">' + c[2] + '</span></div>');
      wrap.appendChild(x); return x;
    });
    root.appendChild(wrap);
    loop(root, async function () {
      lanes.forEach(function (x) { x.classList.remove('in', 'on'); });
      for (var i = 0; i < lanes.length; i++) { lanes[i].classList.add('in', 'on'); await wait(1900); lanes[i].classList.remove('on'); }
      await wait(900);
    });
  }

  var VIZ = { 'agent-loop': agentLoop, summarization: summarization, 'human-in-the-loop': hitl,
    'text-to-object': textToObject, 'schema-flow': schemaFlow, nested: nested, 'validation-gate': validationGate, 'labels-vs-check': labelsVsCheck,
    'agent-rollout': agentRollout, 'loss-mask': lossMask, 'rejection-sampling': rejectionSampling, 'training-signals': trainingSignals };
  document.querySelectorAll('.viz[data-viz]').forEach(function (root) {
    var fn = VIZ[root.dataset.viz]; if (fn) fn(root);
  });
})();
