/* The guided tour of this toolkit: one move from Test to Live, with two stops and two undos. The player is in tour.js. */
(function () {
  'use strict';
  const D = window.DEMO, $ = (q) => document.querySelector(q), b = (step, apply) => `[data-run="${step}|${apply}"]`, last = () => [...document.querySelectorAll('.run')].pop();
  /* Bring the page to a known state, so a jump to any stage works. */
  const need = (state) => { if (D.at === state) return; D.start(); [['structure', 1], ['copy', 1], ['merge', 1]].slice(0, state).forEach(([s, a]) => D.run(s, a)); };
  const said = (step, apply) => { const r = last(); if (!r || r.dataset.step !== step || +r.dataset.apply !== apply) D.run(step, apply); };
  const row = (re) => () => [...document.querySelectorAll('#panel tbody tr')].find((r) => re.test(r.textContent));
  const term = '.term', panel = '.data';

  window.TOUR = Tour({
    id: 'migration-toolkit', button: '#tour', color: '#0a7d70', font: '"Segoe UI",system-ui,sans-serif',
    title: 'Move data to Live without surprises', text: 'Two teams are ready to move from Test to Live. Live already holds a part of their work, under other IDs. The tour compares, tests, copies, merges, and takes it all back.',
    endTitle: 'Look, write, count, undo', endText: 'Nothing was written before a list was read, every write had a limit, and each step could be taken back exactly.',
    stages: [
      { name: 'Compare', done: 'Live can hold everything Test has.' },
      { name: 'Dry run', done: 'A decision for every row, and no change yet.' },
      { name: 'Copy', done: 'All rows created and counted.' },
      { name: 'Merge', done: '34 rows became the 3 reports they really are.' },
      { name: 'Undo', done: 'Live is back to how it was.' }],
    reset: async () => { D.start(); scrollTo(0, 0); },
    steps: [
      { stage: 0, before: () => { need(0); D.look('live', 'channels'); }, at: '.counts', title: 'Live is not empty', text: 'Live already has 6 channels, 2 folders and 1 report. A plain copy would make doubles.', why: 'The two systems were filled separately, so the same channel can have two different IDs.' },
      { stage: 0, before: () => need(0), at: b('structure', 0), tap: true, title: 'Is Live built like Test?', text: 'Compare the tables before the data. This only reads.', how: 'The script reads the definition of each table from both sides: columns, types, lengths and links.' },
      { stage: 0, before: () => { need(0); said('structure', 0); }, at: term, title: 'One column is missing', text: 'Live has no "review day" column. Without this check its values would be lost quietly.', how: 'A shorter text length is shown too, but never changed. The script adds what is missing and touches nothing else.' },
      { stage: 0, before: () => need(0), at: b('copy', 1), tap: true, title: 'What if we copy now?', text: 'Try to copy before fixing it.' },
      { stage: 0, before: () => { need(0); said('copy', 1); }, at: term, title: 'It stops', text: 'The copy looks at the structure again and refuses, because values would be lost.' },
      { stage: 0, before: () => need(0), at: b('structure', 1), tap: true, title: 'Add the column', text: 'Now apply step 1.', how: 'Every script is a test run until the word "--apply" is added.' },
      { stage: 1, before: () => need(1), at: b('dry-run', 0), tap: true, title: 'Decide for every row', text: 'The dry run reads both sides and writes a list. It has no permission to write.', how: 'The connection keeps a list of tables it may change. For a dry run that list is empty.' },
      { stage: 1, before: () => { need(1); said('dry-run', 0); D.look('list', 'Rows'); }, at: row(/People \| Hiring/), title: 'Same channel, other name', text: '"Hiring" is called "Recruitment" in Live. The dry run sees that it is the same channel, and uses it again.', how: 'It tries the same ID first, then the same source row number, then the same team and channel names.' },
      { stage: 1, before: () => { need(1); said('dry-run', 0); D.look('list', 'Rows'); }, at: row(/Quality \| Policies/), title: 'When it is not sure, it asks', text: 'Live has two channels called "Policies". The script does not guess. It marks the row for a person.', why: 'A wrong guess puts folders under the wrong channel, and nobody sees it.' },
      { stage: 1, before: () => { need(1); said('dry-run', 0); D.look('list', 'Links left empty'); }, at: panel, title: 'What will stay empty', text: 'These links have no clear match in Live, so they stay empty and are listed with the reason.', how: 'People are matched by e-mail, and departments and positions by name. Only one exact match counts.' },
      { stage: 2, before: () => need(1), at: b('copy', 1), tap: true, title: 'Copy', text: 'The list is read, so create the rows.', how: 'The script makes the dry run again, on fresh data, and creates only what it marks "Create".' },
      { stage: 2, before: () => { need(2); said('copy', 1); D.look('live', 'channels'); }, at: term, title: 'Counted, not assumed', text: '410 rows were created with their old IDs. Then the script counts Live again and compares.', how: 'Rows go in batches of 100. The first batch goes alone, so a big mistake stops after 100 rows. Each new ID is written down at once.' },
      { stage: 3, before: () => { need(2); D.look('live', 'reports'); }, at: row(/Shift Handover D1Daily/), title: 'One report, 26 rows', text: '"Shift Handover" is stored once for each day: D1, D2, D3 and on to D26. It is one report.', why: 'Every list and count shows 26 reports, and nobody can see if one is late.' },
      { stage: 3, before: () => need(2), at: b('merge', 0), tap: true, title: 'Test the merge', text: 'See which rows belong together before anything changes.', how: 'Rows are one report only if the name without its day, and every other column and link, are the same.' },
      { stage: 3, before: () => { need(2); said('merge', 0); D.look('list', 'Would go'); }, at: panel, title: 'What would go', text: 'Yellow rows have submissions. Those move to the report that stays, before any row is deleted.' },
      { stage: 3, before: () => need(2), at: b('merge', 1), tap: true, title: 'Merge', text: 'Backup, rename, move the submissions, check again, delete.', how: 'The backup is saved and read back first. A row that is not in the backup can never be deleted.' },
      { stage: 3, before: () => { need(3); D.look('live', 'reports'); }, at: row(/Shift HandoverDaily/), title: 'One row, and nothing lost', text: 'One report now holds the submissions of all 26 days. The total did not change: still 157.' },
      { stage: 4, before: () => need(3), at: b('undo-copy', 1), tap: true, title: 'Undo in the wrong order', text: 'Try to undo the copy while the reports are merged.' },
      { stage: 4, before: () => { need(3); said('undo-copy', 1); }, at: term, title: 'It stops again', text: 'The merge came after the copy, so the merge must be undone first. The message says what to do.' },
      { stage: 4, before: () => need(3), at: b('undo-merge', 1), tap: true, title: 'Undo the merge', text: 'All 31 deleted rows come back from the backup, with their old IDs.' },
      { stage: 4, before: () => need(2), at: b('undo-copy', 1), tap: true, title: 'Undo the copy', text: 'Now remove the copied rows, and only those.', how: 'It uses the list of IDs written during the copy. If a newer row has started to use them, it stops.' },
      { stage: 4, before: () => { if (D.at === 2) D.run('undo-copy', 1); else need(1); D.look('live', 'channels'); }, at: '.counts', title: 'Back to the start', text: '6 channels, 2 folders and 1 report, exactly as before the copy.' },
      { stage: 4, before: () => { need(1); D.look('log'); }, at: panel, title: 'Every change is written down', text: 'The change log keeps each step with the old value, the new value and the result.' }]
  });
})();
