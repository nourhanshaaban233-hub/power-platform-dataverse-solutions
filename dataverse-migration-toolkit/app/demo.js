/* Plays the recorded runs of the toolkit. RUN.runs["state|step|apply"] holds the output, RUN.states what Live looks like. */
(function () {
  'use strict';
  const $ = (q) => document.querySelector(q), esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const STEPS = [
    { id: 'structure', name: 'Compare', text: 'Is Live built like Test? Add the missing columns.', b: [['structure', 0, 'Test run'], ['structure', 1, 'Apply']] },
    { id: 'dry-run', name: 'Dry run', text: 'Decide what happens to every row. It cannot write.', b: [['dry-run', 0, 'Test run']] },
    { id: 'copy', name: 'Copy', text: 'Create the missing rows in batches, then count them.', b: [['copy', 0, 'Test run'], ['copy', 1, 'Apply'], ['undo-copy', 1, 'Undo']] },
    { id: 'merge', name: 'Merge', text: 'Turn 26 daily rows into the one report they are.', b: [['merge', 0, 'Test run'], ['merge', 1, 'Apply'], ['undo-merge', 1, 'Undo']] },
    { id: 'change-log', name: 'Change log', text: 'Everything that was changed, in one workbook.', b: [['change-log', 0, 'Make it']] }];
  const COUNT = [['channelplan', 'Channels', 'channels'], ['folder', 'Folders', 'folders'], ['report', 'Reports', 'reports'], ['submission', 'Submissions'], ['file', 'Files']];
  const HEAD = { channels: ['Team', 'Channel', 'Folders'], folders: ['Folder', 'Channel', 'Owner'], reports: ['Report', 'How often', 'Folder', 'Submissions'] };
  let at, was, tab, show, sheet, book, log;

  function start() { at = 0; was = 0; tab = 'live'; show = 'channels'; sheet = ''; book = null; log = []; $('#out').innerHTML = '<div class="run"><div>Pick a step above. "Test run" only looks. "Apply" writes to Live.</div></div>'; draw(); }

  function steps() {
    const done = { structure: at > 0, 'dry-run': !!book && /dry/.test(book.name) || at > 1, copy: at > 1, merge: at > 2, 'change-log': false };
    $('#steps').innerHTML = STEPS.map((s, i) => `<article class="step${done[s.id] ? ' done' : ''}"><h2><span>${done[s.id] ? '✓' : i + 1}</span>${s.name}</h2><p>${s.text}</p><div class="step__b">${s.b.map(([step, apply, label]) => `<button type="button" data-run="${step}|${apply}" class="${/Undo/.test(label) ? 'u' : apply ? 'w' : ''}" aria-label="${label}: ${s.name}">${label}</button>`).join('')}</div></article>`).join('');
  }
  const kind = (l) => /^(STOPPED|There is no|Nothing has been)/.test(l) ? 'stop' : /WARNING|CHECK/.test(l) ? 'warn' : /( OK$|Every count is right|back to the rows|saved and read back|created again|^ {2}deleted)/.test(l) ? 'ok' : '';

  function run(step, apply) {
    const r = window.RUN.runs[`${at}|${step}|${+apply}`], out = $('#out'), e = document.createElement('div');
    e.className = 'run'; e.dataset.step = step; e.dataset.apply = +apply; if (r.stop) e.dataset.stop = 1;
    e.innerHTML = `<div class="cmd">&gt; ${esc(r.cmd)}</div>` + r.lines.map((l) => `<div class="${kind(l)}${/ {3,}|\d {2,}/.test(l.trim()) || /^ {15}/.test(l) ? ' t' : ''}">${esc(l) || '&nbsp;'}</div>`).join('');
    if (!out.querySelector('.cmd')) out.innerHTML = '';
    out.append(e); out.scrollTop = e.offsetTop - out.offsetTop - 8;
    const now = new Date().toTimeString().slice(0, 5); log.push(...r.log.map((x) => [now, ...x]));
    if (r.book) { book = r.book; sheet = /dry/.test(book.name) ? 'Rows' : 'Keep'; tab = 'list'; }
    if (r.to !== at) { was = at; at = r.to; tab = 'live'; if (/merge/.test(step)) show = 'reports'; if (/^structure/.test(step)) tab = 'log'; }
    if (step === 'change-log') tab = 'log';
    draw(); $('#panel').scrollTop = 0;
  }

  function live() {
    const s = window.RUN.states[at], b = window.RUN.states[was], rows = s[show], had = b[show].map(String);
    const tag = (r) => r.at(-1) === '2026-12' ? (show === 'reports' && at === 3 && !had.includes(String(r)) ? ['one', 'Merged'] : ['new', 'Copied']) : ['', 'Was there'];
    return `<div class="counts">${COUNT.map(([k, n, t]) => { const d = s.count[k] - b.count[k]; return `<button type="button" data-show="${t || ''}" ${t ? '' : 'disabled'} aria-pressed="${t === show}"><b>${s.count[k]}${d ? ` <em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}</b><span>${n}</span></button>`; }).join('')}</div>
<div class="tw"><table><thead><tr>${HEAD[show].map((h, i) => `<th class="${typeof rows[0][i] === 'number' ? 'n' : ''}">${h}</th>`).join('')}<th>State</th></tr></thead><tbody>${rows.map((r) => { const [c, t] = tag(r); return `<tr>${r.slice(0, -1).map((v) => `<td class="${typeof v === 'number' ? 'n' : ''}">${esc(v) || '<span class="tag ask">Empty</span>'}</td>`).join('')}<td><span class="tag ${c}">${t}</span></td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function list() {
    if (!book) return '<p class="empty">A test run writes a workbook to read before anything changes.<br>Run step 2 or step 4 to see it here.</p>';
    const rows = book.sheets[sheet], yellow = (r) => sheet === 'Rows' ? /^ASK/.test(r[2]) || r[3] : sheet === 'Would go' && r[2] > 0;
    return `<p class="say"><b>${esc(book.name)}</b>${sheet === 'Rows' ? ' · yellow rows need a decision. Submissions and files are left out here.' : ''}</p><div class="chips">${Object.keys(book.sheets).map((k) => `<button type="button" data-sheet="${esc(k)}" aria-pressed="${k === sheet}">${esc(k)}</button>`).join('')}</div>${rows.length < 2 ? '<p class="empty">Nothing in this sheet.</p>' : grid(rows[0], rows.slice(1), yellow)}`;
  }
  const grid = (head, rows, yellow) => `<div class="tw"><table><thead><tr>${head.map((h, i) => `<th class="${typeof rows[0][i] === 'number' ? 'n' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr class="${yellow && yellow(r) ? 'y' : ''}">${r.map((v) => `<td class="${typeof v === 'number' ? 'n' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const changes = () => log.length ? `<p class="say"><b>${log.length} lines.</b> Newest first.</p>` + grid(['Time', 'Step', 'Action', 'Table', 'Before', 'After', 'Result'], [...log].reverse()) : '<p class="empty">Nothing has been changed yet.<br>Test runs leave no line here, because they write nothing.</p>';

  function draw() {
    steps(); document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    $('#panel').innerHTML = tab === 'live' ? live() : tab === 'list' ? list() : changes();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.run) { const [s, a] = d.run.split('|'); run(s, +a); const again = document.querySelector(`[data-run="${d.run}"]`); if (again) again.focus({ preventScroll: true }); if (innerWidth <= 860 && !(window.TOUR && window.TOUR.state().on)) $('.term').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (d.tab) { tab = d.tab; draw(); } else if (d.show) { show = d.show; draw(); } else if (d.sheet) { sheet = d.sheet; draw(); }
    else if (b.id === 'reset') start(); else if (b.id === 'clear') $('#out').innerHTML = '';
  });
  window.DEMO = { start, run, look: (t, s) => { tab = t; if (s) { if (t === 'live') show = s; else sheet = s; } draw(); $('#panel').scrollTop = 0; }, get at() { return at; }, get tab() { return tab; }, get book() { return book; } };
  start();
})();
