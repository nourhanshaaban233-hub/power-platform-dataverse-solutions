/* A small made-up Dataverse inside the browser.
   The tracker talks to it with the same calls it sends to the real one: read, filter, expand, create, change and delete.
   Every team, person, channel and address below is invented. Dates follow today, so the demo never looks old.
   Nothing is saved: reloading the page brings the first records back. */
(function () {
  'use strict';
  const FV = '@OData.Community.Display.V1.FormattedValue', T = {}, R = {};
  let seq = 0;
  const guid = () => { const h = (++seq * 2654435761 % 4294967296).toString(16).padStart(8, '0'); return `${h}-7b1c-4d25-8e40-${seq.toString(16).padStart(12, '0')}`; };
  const pad = (n) => String(n).padStart(2, '0'), ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = new Date(), day = (n) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  const monday = -((now.getDay() + 6) % 7), weekDay = (w, d) => day(monday + 7 * w + d);
  const chance = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

  /* ---- 1. Tables: their choices, lookups, many-to-many links and unique keys ---- */
  function table(name, set, choices, lookups, links, key) { T[name] = { name, set, pk: name + 'id', choices: {}, lookups: lookups || {}, links: links || {}, key }; Object.entries(choices || {}).forEach(([c, l]) => { T[name].choices[c] = l.map((label, i) => ({ label, value: 100000000 + i })); }); R[name] = []; }
  const STATUS = ['Not Started', 'In Progress', 'Blocked', 'Done', 'N/A', 'Out of scope'];
  const PHASES = ['Preparation & Alignment', 'Teams - Channel Rationalization', 'SharePoint Architecture & Structure', 'SharePoint Data Migration', 'Metadata & Access Control', 'Reporting & Content Planning', 'Teams to SharePoint Integration', 'Training, Handover & Go-Live'];
  table('systemuser', 'systemusers');
  table('org_teamschannelplan', 'org_teamschannelplans', { org_cluster: ['Care Delivery', 'Business Growth', 'Corporate Services', 'Strategy and Technology'], org_channeltype: ['Standard', 'Private', 'Shared'], org_targetaction: ['Add', 'Keep', 'Archive'], org_archivestatus: ['Not needed', 'Waiting', 'Archived'], org_roottype: ['Library', 'Folder'] });
  table('trk_ownertitle', 'trk_ownertitles', {}, { trk_defaultassignee: 'systemuser' });
  table('trk_checklistitem', 'trk_checklistitems', { trk_workstream: PHASES, trk_executionway: ['Manual', 'Automatic'], trk_scope: ['Per channel', 'Per team'] }, { trk_ownertitle: 'trk_ownertitle', trk_predecessor: 'trk_checklistitem' });
  table('trk_channelchecklist', 'trk_channelchecklists', { trk_status: STATUS, trk_dependencystatus: ['No Dependency', 'Review', 'Waiting', 'Cleared'] }, { trk_planchannel: 'org_teamschannelplan', trk_checklistitem: 'trk_checklistitem', trk_assignee: 'systemuser' }, {}, ['trk_planchannel', 'trk_checklistitem']);
  table('trk_rule', 'trk_rules', { trk_category: ['Naming', 'Access', 'Structure'], trk_severity: ['Mandatory', 'Recommended'], trk_rulestatus: ['Draft', 'Approved'] }, {}, { trk_rule_checklistitem: 'trk_checklistitem' });
  table('trk_project', 'trk_projects', {}, {}, { trk_project_checklistitem: 'trk_checklistitem' });
  table('trk_projecttask', 'trk_projecttasks', { trk_taskstatus: STATUS }, { trk_project: 'trk_project', trk_responsible: 'trk_ownertitle', trk_assignee: 'systemuser', trk_dependson: 'trk_projecttask' });
  table('trk_progresssnapshot', 'trk_progresssnapshots', { trk_scope: ['Overall', 'Cluster', 'Team', 'Channel', 'Project'] }, {}, {}, ['trk_snapshotdate', 'trk_scoperef']);
  table('trk_activitylog', 'trk_activitylogs', { trk_action: ['Created', 'Updated', 'Deleted', 'Retired', 'Restored', 'Reweighted', 'Cascaded', 'Snapshot'], trk_target: ['Checklist row', 'Master item', 'Project', 'Project step', 'Rule', 'Portfolio'] }, { trk_planchannel: 'org_teamschannelplan', trk_checklistitem: 'trk_checklistitem', trk_project: 'trk_project', trk_loggedby: 'systemuser' });
  const pick = (t, c, label) => { const o = T[t].choices[c].find((x) => x.label === label); return o ? o.value : null; };
  function add(t, data) { const r = { [T[t].pk]: guid() }; Object.entries(data).forEach(([k, v]) => { r[k] = T[t].choices[k] ? pick(t, k, v) : v; }); R[t].push(r); return r[T[t].pk]; }

  /* ---- 2. People and owner titles ---- */
  const who = {}, person = (n) => { who[n] = add('systemuser', { fullname: n, internalemailaddress: n.split(' ')[0].toLowerCase() + '@bluewater.example', domainname: '', isdisabled: false, applicationid: null }); };
  ['Lina Farouk', 'Omar Nabil', 'Dina Samir', 'Yara Adel', 'Karim Fathy', 'Salma Hany', 'Tarek Mostafa', 'Mona Ashraf', 'Hana Wael', 'Ziad Emad'].forEach(person);
  const TITLES = { 'Governance Lead': 'Lina Farouk', 'Governance Team': 'Yara Adel', 'SharePoint Admin': 'Karim Fathy', 'Data Solutions Team': 'Omar Nabil', 'Content Manager': 'Hana Wael', 'Business Owner': 'Dina Samir', 'Design Team': 'Salma Hany', 'Platform Team': 'Tarek Mostafa', 'Security Team': 'Mona Ashraf' }, title = {};
  Object.entries(TITLES).forEach(([n, p]) => { title[n] = add('trk_ownertitle', { trk_name: n, trk_defaultassignee: who[p] }); });

  /* ---- 3. The channel plan: one row is one Teams channel with its SharePoint site ---- */
  const PLAN = [
    ['Care Delivery', 'Hospital Operations', 0.72, ['General', 'Nursing', 'Operating Rooms', 'Emergency', 'Quality', 'HR Section*']],
    ['Care Delivery', 'Clinics', 0.55, ['General', 'Outpatient', 'Dental', 'Booking']],
    ['Care Delivery', 'Clinical Support', 0.4, ['General', 'Pharmacy', 'Laboratory', 'Supplier Meetings+']],
    ['Business Growth', 'Marketing', 0.8, ['General', 'Campaigns', 'Brand Library', 'Agencies+']],
    ['Business Growth', 'Patient Experience', 0.35, ['General', 'Contact Center', 'Complaints*']],
    ['Corporate Services', 'Finance', 0.6, ['General', 'Budget*', 'Payables', 'Internal Audit*']],
    ['Corporate Services', 'People and Culture', 0.25, ['General', 'Recruitment*', 'Learning', 'Payroll*']],
    ['Strategy and Technology', 'Transformation Office', 0.9, ['General', 'Strategy Team', 'Project Office', 'Steering Committee*']],
    ['Strategy and Technology', 'Technology', 0.5, ['General', 'Data Solutions', 'Service Desk', 'Architecture']]
  ], channels = [];
  PLAN.forEach(([cluster, team, level, names], t) => {
    const tid = guid(), site = 'https://bluewater.example/sites/' + team.replace(/ /g, '');
    names.concat(t % 4 === 1 ? ['Old Projects'] : []).forEach((raw, i) => {
      const name = raw.replace(/[*+]$/, ''), old = name === 'Old Projects', url = i ? site + '-' + name.replace(/ /g, '') : site;
      const id = add('org_teamschannelplan', { org_channelname: name, org_teamname: team, org_teamobjectid: tid, org_channelobjectid: guid(), org_cluster: cluster, org_channeltype: raw.endsWith('*') ? 'Private' : raw.endsWith('+') ? 'Shared' : 'Standard', org_targetaction: old ? 'Archive' : i && chance(team + name) < 0.45 ? 'Add' : 'Keep', org_archivestatus: old ? 'Waiting' : 'Not needed', org_sharepointsiteurl: url, org_rooturl: url + '/Shared%20Documents', org_rootpath: '/Shared Documents/' + name, org_roottype: 'Library', org_plankey: team + '|' + name });
      if (!old) channels.push({ id, name, team, t, general: name === 'General', level: Math.max(0.05, Math.min(1, level + (chance(name + team) - 0.5) * 0.45)) });
    });
  });

  /* ---- 4. The checklist master: 21 activities with 100 points, and one retired ---- */
  const ITEMS = [
    ['1.1', 'Review the current channel', 'Governance Lead', 6, 'List what the channel holds today and agree the new folder structure with its owner.', 'Signed review'],
    ['1.2', 'Create the folders', 'SharePoint Admin', 4, 'Create the approved folders on the channel site from the template.', 'Folders in place', '1.1'],
    ['2.1', 'Agree the channel type', 'Governance Team', 4, 'Confirm Standard, Private or Shared. The type cannot be changed later.', 'Approved type'],
    ['2.2', 'List the posts and files to move', 'Business Owner', 5, 'Say what moves to the new channel and what stays behind on purpose.', 'Move list', '2.1'],
    ['2.3', 'Validate the new channel', 'Business Owner', 3, 'Open the new channel and check that posts, files and members are right.', 'Validation note', '2.2'],
    ['2.4', 'Archive the old channel', 'SharePoint Admin', 3, 'Make the old channel read only after the owner confirms the new one.', 'Archived channel', '2.3'],
    ['3.1', 'Design the site', 'Data Solutions Team', 8, 'Design pages, navigation and metadata for the channel site.', 'Site design', '2.1'],
    ['3.2', 'Build the home page', 'Design Team', 6, 'Build the home page from the approved template.', 'Home page', '3.1'],
    ['3.3', 'Approve the home page content', 'Content Manager', 4, 'Supply texts, links and contacts, then sign off the page.', 'Approved content', '3.2'],
    ['3.4', 'Check the navigation', 'Governance Team', 3, 'Walk through the menus as a normal user and note what is missing.', 'Navigation check', '3.2'],
    ['4.1', 'Decide keep, change or drop', 'Governance Team', 7, 'Take one decision for every old folder before anything moves.', 'Decision list', '1.1'],
    ['4.2', 'Map old folders to new ones', 'SharePoint Admin', 8, 'Write the source and the target of each library and folder.', 'Source to target map', '4.1'],
    ['4.3', 'Move the content', 'SharePoint Admin', 10, 'Move files in batches and compare the counts after each batch.', 'Move report', '4.2'],
    ['5.1', 'Apply the sensitivity label', 'Security Team', 4, 'Apply the agreed label to the channel site.', 'Label applied'],
    ['5.2', 'Set the access for each folder', 'SharePoint Admin', 7, 'Give each folder the right groups. No access for single people.', 'Access list'],
    ['5.3', 'Check the access after the move', 'Governance Team', 4, 'Test with one member, one visitor and one outsider.', 'Access test', '5.2'],
    ['6.1', 'List the reports', 'Governance Team', 3, 'List every report the channel keeps, with its cycle.', 'Report list'],
    ['6.2', 'Confirm the report owners', 'Business Owner', 3, 'Name one owner for each report.', 'Owner list', '6.1'],
    ['9.1', 'Update tabs and links', 'Content Manager', 3, 'Point every tab and link to the new site.', 'Links checked', '4.3'],
    ['13.1', 'Announce the change', 'Governance Lead', 2, 'Tell the department what changes and when. Once for each team.', 'Announcement', '', 'Per team'],
    ['13.2', 'Train the users', 'Data Solutions Team', 3, 'One session for each team, with time for questions.', 'Attendance list', '13.1', 'Per team'],
    ['3.5', 'Add a site banner', 'Design Team', 2, 'Replaced by the shared home page template.', 'Banner']
  ], WS = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 9: 6, 13: 7 }, item = {};
  ITEMS.forEach(([wbs, name, role, points, text, result, before, scope], i) => {
    item[wbs] = add('trk_checklistitem', { trk_name: name, trk_itemcode: 'MI' + pad(i + 1), trk_wbsid: wbs, trk_description: text, trk_deliverable: result, trk_workstream: PHASES[WS[wbs.split('.')[0]]], trk_weightpoints: points, trk_durationdays: null, trk_offsetdays: 0, trk_sequence: i + 1, trk_executionway: 'Manual', trk_isactive: wbs !== '3.5', trk_scope: scope || 'Per channel', trk_baselineflag: null, trk_ownertitle: title[role], trk_predecessor: before ? item[before] : null });
  });

  /* ---- 5. One row for each channel and activity: status, dates, person and blocker ---- */
  const TEAMWORK = [['Omar Nabil', 'Salma Hany', 'Tarek Mostafa'], ['Dina Samir', 'Mona Ashraf', 'Hana Wael'], ['Lina Farouk', 'Yara Adel', 'Karim Fathy']];
  const GROUPS = 'Waiting for the new access groups', order = ['2.1', '1.1', '1.2', '6.1', '2.2', '3.1', '4.1', '5.1', '3.2', '6.2', '2.3', '4.2', '3.3', '5.2', '13.1', '3.4', '4.3', '5.3', '2.4', '9.1', '13.2'];
  const log = (at, row, name, was, is, by, target) => add('trk_activitylog', { trk_name: name, trk_occurred: at + 'T09:30:00Z', trk_dayof: at, trk_weekof: at, trk_action: 'Updated', trk_target: target || 'Checklist row', trk_field: 'status', trk_oldvalue: was, trk_newvalue: is, trk_recordref: row, trk_actorname: by, trk_loggedby: who[by] });
  let points = 0, earned = 0, blocked = 0, differ = 0;
  channels.forEach((c) => {
    const list = order.filter((w) => c.general || !w.startsWith('13')), crew = TEAMWORK[Math.floor(c.t / 3)];
    list.forEach((wbs, k) => {
      const f = ITEMS.find((x) => x[0] === wbs), dice = chance(c.id + wbs), at = (k + 0.5) / list.length, gap = at - c.level;
      let status = gap < -0.06 ? (dice < 0.97 ? 'Done' : 'N/A') : gap < 0.07 ? (dice < 0.75 ? 'In Progress' : 'Done') : 'Not Started';
      if (wbs === '5.2' && status !== 'Done' && blocked < 4) { status = 'Blocked'; blocked++; }
      const late = status !== 'Done' && dice > 0.9, w = status === 'Done' ? -Math.min(8, Math.max(0, Math.round((c.level - at) * 11))) : late ? -1 : Math.min(5, Math.max(0, Math.round(gap * 7)));
      const undated = status === 'Not Started' && gap > 0.5, start = undated ? null : weekDay(w, 0), due = undated ? null : weekDay(w, 4);
      let aStart = null, aEnd = null, pct = 0;
      if (status === 'Done') { aEnd = w === 0 ? day(-Math.floor(dice * 5)) : weekDay(w, 3); aStart = w === 0 ? day(-6) : weekDay(w, 0); pct = 100; }
      if (status === 'In Progress' || status === 'Blocked') { aStart = w > 0 ? day(-3) : weekDay(Math.min(w, -1), 1); pct = [20, 40, 50, 60, 80][Math.floor(dice * 5)]; }
      const saved = status === 'In Progress' && differ < 5 && dice > 0.35 && dice < 0.5 ? (differ++, 'Not Started') : status;
      const by = dice > 0.93 && status === 'Not Started' ? null : crew[Math.floor(chance(c.team + f[2] + (k % 2)) * 3)];
      const note = status === 'Blocked' ? GROUPS : status === 'In Progress' && dice < 0.06 ? 'The owner is away until next week' : null;
      const id = add('trk_channelchecklist', { trk_name: c.name + ' / ' + f[1], trk_planchannel: c.id, trk_checklistitem: item[wbs], trk_assignee: by && who[by], trk_status: saved, trk_percentcomplete: pct, trk_startdate: start, trk_duedate: due, trk_actualstart: aStart, trk_actualend: aEnd, trk_dependencystatus: f[6] ? 'Review' : 'No Dependency', trk_remarks: note, trk_lastupdate: aEnd || aStart || day(-9) });
      if (status !== 'N/A') { points += f[3]; earned += f[3] * pct / 100; }
      if (by && aStart && saved === status) log(aStart, id, c.name + ' / ' + f[1], 'Not Started', status === 'Done' ? 'In Progress' : status, by);
      if (by && aEnd) log(aEnd, id, c.name + ' / ' + f[1], 'In Progress', 'Done', by);
    });
  });

  /* ---- 6. Projects and tools: built once, used by every channel ---- */
  const PROJECTS = [
    ['1', 'Target structure', 'Governance Lead', ['2.1'], 'The approved list of teams, channels and folders that everything else follows.', [
      ['Review the current structure', 'List every team and channel with its owner.', 'Governance Lead', 'Lina Farouk', -8, -7, 'Done', 'Channel list'],
      ['Agree the new structure', 'Present the proposal to the departments and record the answers.', 'Governance Lead', 'Lina Farouk', -7, -5, 'Done', 'Approved structure'],
      ['Publish the channel plan', 'Load the plan table that feeds this tracker.', 'Data Solutions Team', 'Omar Nabil', -5, -4, 'Done', 'Plan table']]],
    ['5', 'Access groups', 'SharePoint Admin and Security Team', ['5.2'], 'Groups that follow the staff list, so nobody gives access by hand.', [
      ['Define the group rules', 'One rule for each department and level.', 'Governance Team', 'Yara Adel', -5, -3, 'Done', 'Group rules'],
      ['Create the groups', 'Create the groups and compare the members with the staff list.', 'SharePoint Admin', 'Karim Fathy', -2, 0, 'Blocked', 'Groups', 'Staff list has missing departments'],
      ['Connect the groups to the channels', 'Map each group to its team and channel.', 'SharePoint Admin', 'Karim Fathy', 0, 1, 'Not Started', 'Group map', '', 1],
      ['Test with real users', 'Test one person from each level.', 'Security Team', 'Mona Ashraf', 1, 2, 'Not Started', 'Test record', '', 2]]],
    ['3', 'Home page standard', 'Design Team', ['3.2'], 'One template for every site, with the same menu and the same places.', [
      ['Agree the page content', 'What every home page must show.', 'Content Manager', 'Hana Wael', -6, -5, 'Done', 'Content list'],
      ['Design the template', 'Page and menu design for computer and phone.', 'Design Team', 'Salma Hany', -5, -3, 'Done', 'Design'],
      ['Build the web parts', 'Build the parts that read the lists.', 'Data Solutions Team', 'Omar Nabil', -3, 0, 'In Progress', 'Web parts'],
      ['Write the page guide', 'Two pages that show an owner how to edit the page.', 'Content Manager', 'Hana Wael', 1, 2, 'Not Started', 'Guide', '', 2]]],
    ['5', 'Sensitivity labels', 'Security Team', ['5.1'], 'The labels every site must carry before content moves.', [
      ['Agree the label list', 'Four labels with one clear example each.', 'Security Team', 'Mona Ashraf', -4, -2, 'Done', 'Label list'],
      ['Publish the labels', 'Publish to a pilot group, then to everyone.', 'Security Team', 'Mona Ashraf', -1, 0, 'In Progress', 'Published labels']]],
    ['10', 'Smart Uploader', 'Data Solutions Team', [], 'The upload form that names the file and puts it in the right folder.', [
      ['Read the plan from Dataverse', 'Replace the old list with the plan table.', 'Data Solutions Team', 'Omar Nabil', -4, -1, 'Done', 'New data source'],
      ['Check file names while typing', 'Show the correct name before the upload.', 'Data Solutions Team', 'Tarek Mostafa', -1, 1, 'In Progress', 'Name check'],
      ['Update after the new structure', 'Load the final folders and test each department.', 'Data Solutions Team', 'Tarek Mostafa', 2, 4, 'Not Started', 'Release 2', '', 1]]],
    ['11', 'SharePoint guide', 'Data Solutions Team', [], 'The help pages and the assistant that answer how-to questions.', [
      ['Review the old guide', 'Mark what is wrong or missing.', 'Data Solutions Team', 'Yara Adel', -3, -2, 'Done', 'Review notes'],
      ['Rewrite the pages', 'Short pages with one task on each.', 'Content Manager', 'Hana Wael', -1, 2, 'In Progress', 'New pages'],
      ['Update the assistant', 'Load the new pages and test twenty questions.', 'Data Solutions Team', 'Omar Nabil', 2, 4, 'Not Started', 'Updated assistant', '', 1]]],
    ['12', 'Policies and ownership', 'Governance Lead', ['13.2'], 'The written rules and one named owner for each site.', [
      ['Update the Teams policy', 'Who can open a team and how names are chosen.', 'Governance Lead', 'Lina Farouk', -2, -1, 'In Progress', 'Teams policy'],
      ['Update the SharePoint policy', 'Structure, access and archive rules.', 'Governance Lead', 'Yara Adel', 0, 1, 'Not Started', 'SharePoint policy'],
      ['Confirm the site owners', 'One name for each site.', 'Business Owner', 'Dina Samir', 1, 3, 'Not Started', 'Owner list']]],
    ['', 'General steps', 'Governance Lead', [], 'Work that belongs to no single tool.', [
      ['Weekly progress meeting', 'Thirty minutes with the weekly report on screen.', 'Governance Lead', 'Lina Farouk', 0, 0, 'In Progress', 'Meeting notes'],
      ['Collect questions from departments', 'One list, answered every week.', 'Content Manager', 'Hana Wael', 0, 1, 'Not Started', 'Question list']]]
  ], done = [];
  PROJECTS.forEach(([ws, name, owner, waits, text, steps], n) => {
    const p = add('trk_project', { trk_name: name, trk_projectcode: 'PR' + pad(n + 1), trk_workstream2: ws, trk_owner2: owner, trk_description: text, trk_sortorder: n }), made = [];
    R.trk_project[n].trk_project_checklistitem = waits.map((w) => item[w]);
    steps.forEach(([step, sub, role, by, w1, w2, status, result, stop, after], k) => {
      const end = status === 'Done' ? weekDay(w2, 2) : null, start = status === 'Not Started' ? null : weekDay(Math.min(w1, 0), 0) > day(0) ? day(-1) : weekDay(w1, 0);
      const id = add('trk_projecttask', { trk_name: step, trk_wbsid: (ws || '99') + '.' + (k + 1), trk_subactivity: sub, trk_deliverable: result, trk_taskstatus: status, trk_duedate: weekDay(w2, 4), trk_sequence: k, trk_baselineflag: null, trk_project: p, trk_responsible: title[role], trk_assignee: who[by], trk_baselinestart: weekDay(w1, 0), trk_actualstart: start, trk_actualend: end, trk_blocker: stop || null, trk_dependson: after === undefined ? null : made[after] });
      made.push(id); if (end) log(end, id, step, 'In Progress', 'Done', by, 'Project step');
    });
    done.push([ 'PR' + pad(n + 1), steps.filter((s) => s[6] === 'Done').length, steps.length]);
  });

  /* ---- 7. The rule register ---- */
  [
    ['Three folder levels and no deeper.', 'People stop looking after the third click.', 'Governance Lead', ['1.1', '1.2'], true],
    ['No year folder. The year is part of the file name.', 'A year folder copies the whole tree every January.', 'Governance Lead', ['1.2', '4.2'], true],
    ['Report files are named Function, Category, Report, Scope, Period.', 'One pattern lets the views and the uploader find a file without exceptions.', 'Governance Team', ['6.1', '4.2'], true],
    ['Every HR section is a Private channel.', 'It holds staff data that the whole team must not see.', 'Governance Lead', ['2.1'], true],
    ['General stays a Standard channel.', 'Microsoft Teams needs one. Anything private goes to another channel.', 'SharePoint Admin', ['2.1'], true],
    ['A team holds at most 30 Private channels.', 'It is a platform limit, and a deleted channel still counts for 30 days.', 'SharePoint Admin', ['2.1', '2.4'], true],
    ['Archive before you move, and never delete.', 'It makes the move safe to reverse.', 'SharePoint Admin', ['2.4', '4.3'], false],
    ['Access goes to groups, never to single people.', 'When somebody changes job, the access changes too.', 'Security Team', ['5.2', '5.3'], false],
    ['Every site has one named owner.', 'If two people own it, nobody does.', 'Governance Lead', ['2.3', '13.2'], false]
  ].forEach(([text, why, owner, on, check], i) => { add('trk_rule', { trk_name: 'GOV-' + String(i + 1).padStart(3, '0'), trk_statement: text, trk_rationale: why, trk_owner: owner, trk_rulestatus: 'Approved', trk_severity: 'Mandatory', trk_category: 'Structure', trk_effectivefrom: day(-60 + i * 3), trk_version: 1 + (i % 3 === 0), trk_systemchecked: check }); R.trk_rule[i].trk_rule_checklistitem = on.map((w) => item[w]); });

  /* ---- 8. Forty days of history. The small drop is the day a new activity was added. ---- */
  const live = earned / points * 100;
  for (let d = 40; d > 0; d--) {
    const x = (40 - d) / 40, old = d > 8, pct = Math.max(3, live * (0.18 + 0.78 * x) + (old ? 2.6 : 0) + Math.sin(d) * 0.25), of = old ? points * 0.96 : points;
    add('trk_progresssnapshot', { trk_name: day(-d) + '  PORTFOLIO', trk_snapshotdate: day(-d), trk_scoperef: 'PORTFOLIO', trk_scope: 'Overall', trk_percent: Math.round(pct * 100) / 100, trk_earnedpoints: Math.round(of * pct / 100), trk_applicablepoints: Math.round(of), trk_channelsinscope: channels.length, trk_activeitems: old ? 20 : 21 });
    done.forEach(([code, n, all]) => { const k = Math.min(n, Math.floor(n * x * 1.15)); add('trk_progresssnapshot', { trk_name: day(-d) + '  PJ:' + code, trk_snapshotdate: day(-d), trk_scoperef: 'PJ:' + code, trk_scope: 'Project', trk_percent: k / all * 100, trk_earnedpoints: k, trk_applicablepoints: all, trk_channelsinscope: 0, trk_activeitems: 21 }); });
  }

  /* ---- 9. The answers: the same address, filters and error codes as the Dataverse Web API ---- */
  const main = (t) => t === 'systemuser' ? 'fullname' : t === 'org_teamschannelplan' ? 'org_channelname' : 'trk_name';
  function out(t, r) {
    const o = {}, d = T[t];
    Object.entries(r).forEach(([k, v]) => {
      if (d.links[k]) o[k] = v.map((id) => out(d.links[k], find(d.links[k], id)));
      else if (d.lookups[k]) { o['_' + k + '_value'] = v || null; const x = v && R[d.lookups[k]].find((y) => y[T[d.lookups[k]].pk] === v); if (x) o['_' + k + '_value' + FV] = x[main(d.lookups[k])]; }
      else { o[k] = v; const c = d.choices[k] && d.choices[k].find((y) => y.value === v); if (c) o[k + FV] = c.label; }
    });
    return o;
  }
  function find(t, id) { const r = R[t].find((x) => x[T[t].pk] === id); if (!r) throw Object.assign(new Error(T[t].set + ' record was not found'), { status: 404 }); return r; }
  function split(f, word) { const parts = []; let deep = 0, text = false, from = 0; for (let i = 0; i < f.length; i++) { const c = f[i]; if (c === "'") text = !text; else if (!text && c === '(') deep++; else if (!text && c === ')') deep--; else if (!text && !deep && f.startsWith(word, i)) { parts.push(f.slice(from, i)); from = i + word.length; i = from - 1; } } return parts.concat(f.slice(from)); }
  function test(r, f) {
    const any = split(f, ' or '), all = split(f, ' and '); if (any.length > 1) return any.some((x) => test(r, x)); if (all.length > 1) return all.every((x) => test(r, x));
    const s = f.trim().match(/^startswith\((\w+),\s*'(.*)'\)$/); if (s) return String(r[s[1]] || '').startsWith(s[2]);
    const m = f.trim().match(/^(\w+) (eq|ne|gt|ge|lt|le) (.+)$/); if (!m) throw new Error('This filter is not understood: ' + f);
    const v = r[m[1]] == null ? '' : String(r[m[1]]), q = m[3] === 'null' ? '' : m[3].replace(/^'|'$/g, '');
    return { eq: v === q, ne: v !== q, gt: v > q, ge: v >= q, lt: v < q, le: v <= q }[m[2]];
  }
  function many(t, q) {
    const p = new URLSearchParams(q || ''); let rows = R[t].map((r) => out(t, r));
    if (p.get('$filter')) rows = rows.filter((r) => test(r, p.get('$filter')));
    if (p.get('$orderby')) { const [k, way] = p.get('$orderby').split(' '); rows.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (way === 'desc' ? -1 : 1)); }
    return p.get('$top') ? rows.slice(0, Number(p.get('$top'))) : rows;
  }
  function put(t, r, data) { Object.entries(data).forEach(([k, v]) => { const b = k.split('@')[0]; if (b === k) r[k] = v; else { const id = v && String(v).match(/\(([^)]+)\)$/); if (id) find(T[t].lookups[b], id[1]); r[b] = id ? id[1] : null; } }); return r; }
  function create(t, data) {
    const d = T[t], r = put(t, { [d.pk]: guid() }, data); Object.keys(d.links).forEach((l) => { r[l] = []; });
    if (d.key && R[t].some((x) => d.key.every((k) => x[k] === r[k]))) throw Object.assign(new Error('A record with matching key values already exists.'), { status: 412 });
    R[t].push(r); return r[d.pk];
  }
  function drop(t, id) { const r = find(t, id); R[t].splice(R[t].indexOf(r), 1); Object.values(T).forEach((x) => Object.keys(x.links).filter((l) => x.links[l] === t).forEach((l) => R[x.name].forEach((y) => { y[l] = y[l].filter((z) => z !== id); }))); }
  const json = (body, status, head) => new Response(body == null ? null : JSON.stringify(body), { status: status || (body == null ? 204 : 200), headers: { 'Content-Type': 'application/json', ...(head || {}) } });
  function answer(url, opt) {
    const path = decodeURIComponent(url.split('/api/data/v9.2/')[1]), way = ((opt && opt.method) || 'GET').toUpperCase(), body = opt && opt.body ? JSON.parse(opt.body) : null;
    if (path === 'WhoAmI') return json({ UserId: who['Lina Farouk'] });
    const meta = path.match(/^EntityDefinitions\(LogicalName='(\w+)'\)\/Attributes\(LogicalName='(\w+)'\)/);
    if (meta) { const c = T[meta[1]] && T[meta[1]].choices[meta[2]]; return c ? json({ LogicalName: meta[2], OptionSet: { Options: c.map((o) => ({ Value: o.value, Label: { LocalizedLabels: [{ Label: o.label }] } })) } }) : json({ error: { message: 'Column not found' } }, 404); }
    const m = path.match(/^(\w+)(?:\(([^)]+)\))?(\/\w+\/\$ref)?(?:\?(.*))?$/), t = m && Object.keys(T).find((x) => T[x].set === m[1]);
    if (!t) return json({ error: { message: 'Resource not found: ' + path } }, 404);
    if (!m[2]) { if (way !== 'POST') return json({ value: many(t, m[4]) }); const id = create(t, body); return json(null, 204, { 'OData-EntityId': `${m[1]}(${id})` }); }
    if (m[3]) { const l = m[3].split('/')[1], id = body['@odata.id'].match(/\(([^)]+)\)$/)[1]; find(t, m[2])[l].push(id); return json(null, 204); }
    if (way === 'PATCH') put(t, find(t, m[2]), body); else if (way === 'DELETE') drop(t, m[2]); else return json(out(t, find(t, m[2])));
    return json(null, 204);
  }
  const real = window.fetch.bind(window), missing = [];
  window.fetch = async (u, opt) => {
    const s = String((u && u.url) || u); if (!s.includes('/api/data/v9.2/')) return real(u, opt);
    await new Promise((r) => setTimeout(r, 12)); let a;
    try { a = answer(s, opt); } catch (e) { a = json({ error: { message: e.message } }, e.status || 400); }
    if (!a.ok) missing.push(a.status + ' ' + s.split('/api/data/v9.2/')[1]); return a;
  };
  window.Xrm = { Utility: { getGlobalContext: () => ({ getClientUrl: () => location.origin }) } };
  /* What the page needs before the first answer arrives: the owner titles and the activity names for two pick lists. */
  window.DEMO = { tables: T, rows: R, missing, titles: Object.fromEntries(Object.keys(TITLES).map((k) => [k, []])),
    items: ITEMS.filter((x) => x[0] !== '3.5').map((x) => ({ id: item[x[0]], wbs: x[0], name: x[1], role: x[2], weight: x[3], active: true, desc: '', phase: '' })) };
})();
