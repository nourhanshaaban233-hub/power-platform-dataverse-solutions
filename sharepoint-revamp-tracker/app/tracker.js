/* The tracker, part 1: the seven screens, the points, bulk assign and bulk update, the reports and undo. */
const CLUSTERS = [];

const TEAMS = [];

const CHANNELS = [];

const TODAY = function() {
  const n = new Date;
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}();

const DAY = 864e5;

const iso = d => {
  const z = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
};

const addDays = (d, n) => new Date(d.getTime() + n * DAY);

const MASTER = window.DEMO.items;

const baseWbs = w => String(w || '').replace(/[a-z]+$/, '');

const itemsByWbs = w => MASTER.filter(m => baseWbs(m.wbs) === baseWbs(w));

const PHASES = [ 'Preparation & Alignment', 'Teams - Channel Rationalization', 'SharePoint Architecture & Structure', 'SharePoint Data Migration', 'Metadata & Access Control', 'Reporting & Content Planning', 'Teams to SharePoint Integration', 'Training, Handover & Go-Live' ];

const PHASE_WS = {
  'Preparation & Alignment': 1,
  'Teams - Channel Rationalization': 2,
  'SharePoint Architecture & Structure': 3,
  'SharePoint Data Migration': 4,
  'Metadata & Access Control': 5,
  'Reporting & Content Planning': 6,
  'Teams to SharePoint Integration': 9,
  'Training, Handover & Go-Live': 13
};

function assignNumbers(list) {
  const sorted = list.slice().sort(byWbs);
  const wsOrder = [];
  sorted.forEach(x => {
    const ws = wbsKey(x.wbs)[0] || 0;
    if (wsOrder.indexOf(ws) < 0) wsOrder.push(ws);
  });
  const pos = {};
  sorted.forEach(x => {
    const n = wsOrder.indexOf(wbsKey(x.wbs)[0] || 0) + 1;
    pos[n] = (pos[n] || 0) + 1;
    x.ref = x.wbs;
    x.wsNo = n;
    x.no = n + '.' + pos[n];
  });
  return list;
}

function stepDate(t) {
  return t.baseStart || t.due || '';
}

function stepRank(t) {
  if (stepDate(t)) return 1;
  return t.status === 'Done' || t.status === 'N/A' ? 0 : 2;
}

function byStepDate(a, b) {
  const ra = stepRank(a), rb = stepRank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 1) {
    const da = stepDate(a), db = stepDate(b);
    if (da !== db) return da < db ? -1 : 1;
    if ((a.due || '') !== (b.due || '')) return (a.due || '9999') < (b.due || '9999') ? -1 : 1;
  }
  return byWbs(a, b);
}

const isOthersProject = p => !!p && /^\s*(others?|general(\s+steps)?)\s*$/i.test(p.name || '');

function numberProjects(list) {
  if (list && list.some(isOthersProject)) {
    const rest = list.filter(p => !isOthersProject(p)), oth = list.filter(isOthersProject);
    list.length = 0;
    list.push(...rest, ...oth);
  }
  (list || []).forEach((p, k) => {
    p.no = String(k + 1);
    (p.tasks || []).slice().sort(byStepDate).forEach((t, i) => {
      t.ref = t.wbs;
      t.no = k + 1 + '.' + (i + 1);
    });
  });
  return list;
}

function autoGrow(t) {
  if (!t || window.CSS && CSS.supports && CSS.supports('field-sizing', 'content')) return;
  if (!t.scrollHeight) return;
  t.style.height = 'auto';
  t.style.height = t.scrollHeight + 2 + 'px';
}

function codeChip(x) {
  const no = x.no || x.wbs || '';
  return '<span class="code">' + esc(no) + '</span>';
}

function wbsKey(w) {
  return String(w || '').split('.').map(n => parseInt(n, 10) || 0);
}

function byWbs(a, b) {
  const x = wbsKey(a && a.wbs), y = wbsKey(b && b.wbs);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}

function nextWbsId(ws) {
  let max = 0;
  const scan = id => {
    const m = String(id || '').match(/^(\d+)\.(\d+)/);
    if (m && +m[1] === ws) max = Math.max(max, +m[2]);
  };
  MASTER.forEach(m => scan(m.wbs));
  if (typeof PROJECTS !== 'undefined') PROJECTS.forEach(p => p.tasks.forEach(x => scan(x.wbs)));
  return ws + '.' + (max + 1);
}

const RULE_CATS = [ 'Naming', 'Channel type', 'Folder structure', 'Permissions & access', 'Migration', 'Lifecycle', 'Reporting' ];

const RULES = [];

const ROLE_MAP = window.DEMO.titles;

const ROLES = Object.keys(ROLE_MAP);

const ALL_EMAILS = Object.values(ROLE_MAP).flat();

let USERS = [];

function assigneeSelect(i, m) {
  const pool = ROLE_MAP[m.role] || [];
  const list = USERS.length ? USERS : ALL_EMAILS.map(e => ({
    id: e,
    name: e
  }));
  const inPool = u => pool.indexOf(u.name) >= 0 || pool.indexOf(u.id) >= 0;
  const sel = u => u.id === i.assigneeId || !i.assigneeId && u.name === i.assignee;
  const opt = u => '<option value="' + esc(u.id) + '"' + (sel(u) ? ' selected' : '') + '>' + esc(u.name) + '</option>';
  const mine = list.filter(inPool), rest = list.filter(u => !inPool(u));
  return '<select data-f="assignee" data-i="' + i.id + '">' + '<option value=""' + (!i.assignee ? ' selected' : '') + '>&mdash; unassigned &mdash;</option>' + (mine.length ? '<optgroup label="Default for ' + esc(m.role) + '">' + mine.map(opt).join('') + '</optgroup>' : '') + '<optgroup label="' + (USERS.length ? 'All users' : 'All') + '">' + rest.map(opt).join('') + '</optgroup>' + '</select>';
}

const STATUSES = [ 'Not Started', 'In Progress', 'Blocked', 'Done', 'Out of scope' ];

const statusOptions = cur => (STATUSES.indexOf(cur) < 0 && cur ? [ cur ] : []).concat(STATUSES).map(st => '<option' + (st === cur ? ' selected' : '') + '>' + st + '</option>').join('');

const IN_SCOPE = [ 'Approved', 'In Build', 'Live' ];

const inScope = ch => !!ch && IN_SCOPE.includes(ch.state);

let LOG = [];

let INSTANCES = [];

let seqNo = 0;

let role = 'Senior';

let waveFilter = 'all';

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

CHANNELS.forEach(ch => {
  const r = hash(ch.id + 'state');
  ch.state = r < .06 ? 'Requested' : r < .1 ? 'Archived' : r < .55 ? 'In Build' : 'Live';
  ch.wave = 1;
  ch.ownSite = true;
  ch.baselineStart = iso(addDays(TODAY, -70 + Math.floor(hash(ch.id + 'bs') * 60)));
});

let IDX_GEN = 0;

const _IDX = new WeakMap;

function invalidateIndex() {
  IDX_GEN++;
}

function byId(arr, id) {
  if (!arr) return undefined;
  let m = _IDX.get(arr);
  if (!m || m.gen !== IDX_GEN || m.len !== arr.length) {
    m = {
      gen: IDX_GEN,
      len: arr.length,
      map: new Map
    };
    for (let k = 0; k < arr.length; k++) m.map.set(arr[k].id, arr[k]);
    _IDX.set(arr, m);
  }
  return m.map.get(id);
}

const chOf = id => byId(CHANNELS, id);

const itOf = id => byId(MASTER, id);

function applies(item, ch) {
  if (!item.active) return false;
  if (item.scope !== 'Per team') return true;
  if (ch.isGeneral) return true;
  const mine = CHANNELS.filter(c => c.teamId === ch.teamId);
  return !mine.some(c => c.isGeneral) && mine.length > 0 && mine[0].id === ch.id;
}

const isRetired = i => {
  const m = itOf(i.itemId);
  return m && !m.active;
};

function defaultAssignee(item, ch) {
  const pool = ROLE_MAP[item.role] || ALL_EMAILS;
  return pool[Math.floor(hash(ch.id + item.id) * pool.length)];
}

function rawStart(item, ch) {
  if (!ch.baselineStart) return null;
  return addDays(new Date(ch.baselineStart + 'T00:00:00'), item.offset);
}

function defaultStart(item, ch) {
  let s = rawStart(item, ch);
  if (!s) return '';
  if (item.pred) {
    const pm = itemsByWbs(item.pred)[0];
    if (pm) {
      const pr = rawStart(pm, ch);
      if (pr) {
        const pFin = addDays(pr, pm.dur || 1);
        if (pFin >= s) s = addDays(pFin, 1);
      }
    }
  }
  return iso(s);
}

const defaultDue = (item, ch) => {
  const st = defaultStart(item, ch);
  if (!st) return '';
  return iso(addDays(new Date(st + 'T00:00:00'), item.dur || 1));
};

function generate(chId, seedStatuses) {
  const ch = chOf(chId);
  if (!inScope(ch)) return 0;
  let added = 0;
  MASTER.filter(m => applies(m, ch)).forEach(m => {
    if (INSTANCES.some(i => i.chId === chId && i.itemId === m.id)) return;
    const r = hash(chId + m.id + 's');
    let st = 'Not Started';
    if (seedStatuses) {
      const lean = hash(chId + 'lean');
      st = r < lean * .95 ? 'Done' : r < lean * .95 + .1 ? 'In Progress' : r > .965 ? 'Blocked' : 'Not Started';
      if (m.weight === 0) st = r < .9 ? 'Done' : 'Not Started';
    }
    const pct0 = st === 'Done' ? 100 : st === 'In Progress' ? 40 : 0;
    INSTANCES.push({
      id: 'CI' + (++seqNo).toString().padStart(5, '0'),
      chId: chId,
      itemId: m.id,
      assignee: defaultAssignee(m, ch),
      status: st,
      pct: pct0,
      start: defaultStart(m, ch),
      due: defaultDue(m, ch),
      actualStart: st === 'Not Started' ? '' : defaultStart(m, ch),
      actualEnd: st === 'Done' ? defaultDue(m, ch) : '',
      depStatus: m.pred ? 'Review' : 'No Dependency',
      remarks: '',
      lastUpdate: iso(TODAY),
      note: ''
    });
    added++;
  });
  return added;
}

function reconcile(chId) {
  const ch = chOf(chId);
  let n = 0;
  INSTANCES.filter(i => i.chId === chId).forEach(i => {
    const m = itOf(i.itemId);
    const should = inScope(ch) && applies(m, ch);
    let changed = false;
    if (!should && i.status !== 'Out of scope') {
      i.status = 'Out of scope';
      changed = true;
    } else if (should && i.status === 'Out of scope') {
      i.status = 'Not Started';
      changed = true;
    }
    if (changed) {
      n++;
      if (window.dvSave) window.dvSave(i, 'status');
    }
  });
  return n;
}

function channelDates(chId) {
  let start = '', end = '', dated = 0, total = 0;
  INSTANCES.forEach(i => {
    if (i.chId !== chId) return;
    const m = itOf(i.itemId);
    if (!m || m.active === false || i.status === 'N/A' || i.status === 'Out of scope') return;
    total++;
    if (i.start || i.due) dated++;
    if (i.start && (!start || i.start < start)) start = i.start;
    if (i.due && (!end || i.due > end)) end = i.due;
  });
  return {
    start: start,
    end: end,
    dated: dated,
    total: total
  };
}

function niceDate(ymdStr) {
  if (!ymdStr) return '';
  const d = new Date(ymdStr + 'T00:00:00');
  return isNaN(d) ? ymdStr : d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function actionPill(ch) {
  if (!ch || !ch.action) return '';
  const isNew = ch.action === 'Add';
  return '<span class="pill ' + (isNew ? 'b' : 'n') + '" title="Target action in the ' + 'teams and channels plan: ' + esc(ch.action) + '">' + (isNew ? 'New' : esc(ch.action)) + '</span>';
}

const WB_GROUPS = [ {
  key: 'progress',
  label: 'In progress',
  hint: 'Finish what has started.'
}, {
  key: 'blocked',
  label: 'Blocked',
  hint: 'Needs someone to clear it.'
}, {
  key: 'ready',
  label: 'Ready to start',
  hint: 'Nothing ahead of these is still open.'
}, {
  key: 'waiting',
  label: 'Waiting on an earlier activity',
  hint: 'Each starts once the activity it follows is done.'
}, {
  key: 'done',
  label: 'Done or not applicable',
  hint: ''
} ];

let WB_MODE = null;

function wbSortMode() {
  if (WB_MODE) return WB_MODE;
  try {
    WB_MODE = localStorage.getItem('wbSort') || 'next';
  } catch (e) {
    WB_MODE = 'next';
  }
  return WB_MODE;
}

function setWbSortMode(v) {
  WB_MODE = v;
  try {
    localStorage.setItem('wbSort', v);
  } catch (e) {}
}

function workState(i, m) {
  const closed = st => st === 'Done' || st === 'N/A' || st === 'Out of scope';
  if (closed(i.status)) return {
    g: 'done'
  };
  if (i.status === 'In Progress') return {
    g: 'progress'
  };
  if (i.status === 'Blocked') return {
    g: 'blocked'
  };
  const pm = m.pred ? itemsByWbs(m.pred)[0] : null;
  if (pm && pm.active !== false) {
    const pRow = INSTANCES.find(x => x.chId === i.chId && x.itemId === pm.id);
    if (pRow && !closed(pRow.status)) return {
      g: 'waiting',
      on: pm,
      onStatus: pRow.status
    };
  }
  return {
    g: 'ready'
  };
}

function orderForWork(rows, mode) {
  const rank = {
    progress: 0,
    blocked: 1,
    ready: 2,
    waiting: 3,
    done: 4
  };
  const withState = rows.map(r => Object.assign({}, r, {
    ws: workState(r.i, r.m)
  }));
  return mode === 'plan' ? withState.sort((a, b) => byWbs(a.m, b.m)) : withState.sort((a, b) => rank[a.ws.g] - rank[b.ws.g] || byWbs(a.m, b.m));
}

function rowsFor(chId) {
  return INSTANCES.filter(i => i.chId === chId).map(i => ({
    i: i,
    m: itOf(i.itemId)
  })).filter(r => !!r.m).sort((a, b) => (a.m.seq || 0) - (b.m.seq || 0));
}

function score(list) {
  let earned = 0, applicable = 0, done = 0, open = 0;
  list.forEach(({i: i, m: m}) => {
    if (i.status === 'N/A' || i.status === 'Out of scope' || !m.active) return;
    applicable += m.weight;
    const pc = i.status === 'Done' ? 100 : i.pct || 0;
    earned += m.weight * pc / 100;
    if (i.status === 'Done') done++; else open++;
  });
  return {
    earned: earned,
    applicable: applicable,
    done: done,
    open: open,
    total: done + open,
    pct: applicable ? earned / applicable * 100 : 0
  };
}

const inWave = () => true;

const scoreChannel = chId => score(rowsFor(chId));

const scoreMany = chIds => score(chIds.flatMap(rowsFor));

const scopedChannels = () => CHANNELS.filter(c => inScope(c) && inWave(c));

let _SCOPED = null, _SCOPED_GEN = -1, _SCOPED_WAVE = null;

const scopedRows = () => {
  if (_SCOPED && _SCOPED_GEN === IDX_GEN && _SCOPED_WAVE === waveFilter) return _SCOPED;
  const out = [];
  for (let k = 0; k < INSTANCES.length; k++) {
    const i = INSTANCES[k], m = itOf(i.itemId);
    if (!m) continue;
    const c = chOf(i.chId);
    if (inScope(c) && inWave(c)) out.push({
      i: i,
      m: m
    });
  }
  _SCOPED = out;
  _SCOPED_GEN = IDX_GEN;
  _SCOPED_WAVE = waveFilter;
  return out;
};

const orphanRows = () => INSTANCES.filter(i => !chOf(i.chId));

function schedule(i) {
  if (i.status === 'Done') return 'Done';
  if (i.status === 'N/A' || i.status === 'Out of scope') return '-';
  if (!i.due) return 'No date';
  const days = Math.round((new Date(i.due + 'T00:00:00') - TODAY) / DAY);
  if (isNaN(days)) return 'No date';
  return days < 0 ? 'Overdue' : days <= 7 ? 'Due soon' : 'On track';
}

const ragClass = s => s === 'Done' ? 'g' : s === 'Overdue' ? 'r' : s === 'Due soon' ? 'a' : s === '-' || s === 'No date' ? 'n' : 'g';

const pctClass = p => p >= 100 ? 'g' : p >= 60 ? 'b' : p >= 30 ? 'a' : 'r';

const WEIGHT_TOTAL = 100;

const activeItems = () => MASTER.filter(m => m.active);

const weightSum = () => activeItems().reduce((a, m) => a + (+m.weight || 0), 0);

function renormalise(pinId) {
  const act = activeItems();
  if (!act.length) return;
  const pin = pinId ? act.find(m => m.id === pinId) : null;
  const others = act.filter(m => m !== pin);
  const room = WEIGHT_TOTAL - (pin ? +pin.weight || 0 : 0);
  const base = others.reduce((a, m) => a + (+m.weight || 0), 0);
  if (others.length && base > 0 && room >= 0) {
    others.forEach(m => {
      m.weight = Math.round((+m.weight || 0) * room / base * 100) / 100;
    });
  } else if (others.length && room >= 0) {
    others.forEach(m => {
      m.weight = Math.round(room / others.length * 100) / 100;
    });
  }
  const drift = Math.round((WEIGHT_TOTAL - weightSum()) * 100) / 100;
  if (Math.abs(drift) >= .01) {
    const heaviest = others.length ? others.reduce((a, b) => +a.weight > +b.weight ? a : b) : act[0];
    heaviest.weight = Math.round((+heaviest.weight + drift) * 100) / 100;
  }
}

const activeRules = () => RULES.slice();

const rulesForItem = id => {
  const m = itOf(id);
  return m ? activeRules().filter(r => r.items.some(w => baseWbs(w) === baseWbs(m.wbs))) : [];
};

function validate(ch) {
  const out = [];
  const priv = CHANNELS.filter(c => c.teamId === ch.teamId && c.type === 'Private' && c.state !== 'Archived').length;
  if (ch.type === 'Private' && priv >= 28) out.push({
    code: 'GOV-006',
    msg: 'This Team now holds ' + priv + ' Private channels against a hard cap of 30. Deleted channels hold their slot for 30 days.'
  });
  if (ch.isGeneral && ch.type !== 'Standard') out.push({
    code: 'GOV-005',
    msg: 'General must remain a Standard channel.'
  });
  return out;
}

CHANNELS.forEach(ch => {
  if (inScope(ch) && hash(ch.id + 'gen') < .85) generate(ch.id, true);
});

const generated = chId => INSTANCES.some(i => i.chId === chId);

const missingCount = chId => {
  const ch = chOf(chId);
  if (!inScope(ch)) return 0;
  return MASTER.filter(m => applies(m, ch) && !INSTANCES.some(i => i.chId === chId && i.itemId === m.id)).length;
};

const $ = s => document.querySelector(s);

function setHTML(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
  return !!el;
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;'
}[c]));

const f1 = n => (Math.round(n * 10) / 10).toFixed(1);

let selected = (CHANNELS[1] || CHANNELS[0] || {}).id, filter = '';

const openItems = new Set;

const openTeams = new Set, openClusters = new Set;

function revealSelected() {
  const c = chOf(selected);
  if (!c) return;
  openTeams.add(c.teamId);
  openClusters.add(c.clusterId);
}

revealSelected();

const bar = p => '<span class="bar"><i style="width:' + Math.min(100, p) + '%"></i></span>';

const WBF = {
  type: '',
  act: '',
  prog: '',
  cl: ''
};

function wbfActive() {
  return !!(WBF.type || WBF.act || WBF.prog || WBF.cl);
}

function wbfToday() {
  const d = new Date;
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function wbfPass(c) {
  if (WBF.type && (c.type || 'Standard') !== WBF.type) return false;
  if (WBF.act && c.action !== WBF.act) return false;
  if (WBF.prog) {
    const rows = INSTANCES.filter(i => i.chId === c.id && i.status !== 'N/A' && i.status !== 'Out of scope');
    if (WBF.prog === 'late' || WBF.prog === 'unassigned') {
      const open = rows.filter(i => i.status !== 'Done');
      if (WBF.prog === 'late') {
        const t = wbfToday();
        if (!open.some(i => i.due && i.due < t)) return false;
      } else if (!open.some(i => !i.assigneeId && !i.assignee)) return false;
    } else {
      const pct = scoreChannel(c.id).pct;
      if (WBF.prog === 'none' && pct > 0) return false;
      if (WBF.prog === 'mid' && (pct <= 0 || pct >= 100)) return false;
      if (WBF.prog === 'done' && pct < 100) return false;
    }
  }
  return true;
}

function wireWbFilters() {
  const cl = document.getElementById('fCl');
  if (cl && cl.options.length !== CLUSTERS.length + 1) cl.innerHTML = '<option value="">All</option>' + CLUSTERS.map(x => '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>').join('');
  [ [ 'fType', 'type' ], [ 'fAct', 'act' ], [ 'fProg', 'prog' ], [ 'fCl', 'cl' ] ].forEach(([id, k]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = WBF[k];
    el.classList.toggle('on', !!WBF[k]);
    el.onchange = () => {
      WBF[k] = el.value;
      renderTree();
    };
  });
  const clr = document.getElementById('fClear');
  if (clr) {
    clr.hidden = !(wbfActive() || filter);
    clr.onclick = () => {
      WBF.type = WBF.act = WBF.prog = WBF.cl = '';
      filter = '';
      const q = document.getElementById('q');
      if (q) q.value = '';
      renderTree();
    };
  }
}

function renderTree() {
  const f = filter.toLowerCase();
  let html = '';
  const narrowed = !!f || wbfActive();
  let shown = 0;
  CLUSTERS.filter(cl => !WBF.cl || cl.id === WBF.cl).forEach(cl => {
    let inner = '';
    TEAMS.filter(t => t.clusterId === cl.id).forEach(t => {
      const chs = CHANNELS.filter(c => c.teamId === t.id).filter(c => !f || c.name.toLowerCase().includes(f) || t.name.toLowerCase().includes(f) || cl.name.toLowerCase().includes(f)).filter(wbfPass);
      if (!chs.length) return;
      shown += chs.length;
      const s = scoreMany(CHANNELS.filter(c => c.teamId === t.id && inScope(c)).map(c => c.id));
      const tOpen = openTeams.has(t.id) || narrowed;
      inner += '<div class="tm' + (tOpen ? ' open' : '') + '" data-tm="' + t.id + '">' + '<div class="tmh" data-tmtoggle="' + t.id + '">' + '<span class="tw">&#9654;</span>' + '<span class="tnm" title="' + esc(t.name) + '">' + esc(t.name) + '</span>' + '<span class="pill n">' + chs.length + '</span>' + bar(s.pct) + '<span class="pill ' + pctClass(s.pct) + '">' + Math.round(s.pct) + '%</span></div>';
      chs.forEach(c => {
        const sc = scoreChannel(c.id);
        const cls = c.type === 'Private' ? 'prv' : c.type === 'Shared' ? 'shr' : 'std';
        const tag = !inScope(c) ? '<span class="pill n">' + c.state + '</span>' : generated(c.id) ? '<span class="pill ' + pctClass(sc.pct) + '">' + Math.round(sc.pct) + '%</span>' : '<span class="pill n">none</span>';
        inner += '<div class="chli' + (c.id === selected ? ' on' : '') + '" data-ch="' + c.id + '" title="' + esc(c.name) + '"><span class="dot ' + cls + '"></span>' + '<span class="nm">' + esc(c.name) + (c.wave > 1 ? ' <span class="pill a">W' + c.wave + '</span>' : '') + '</span>' + actionPill(c) + tag + '</div>';
      });
      inner += '</div>';
    });
    const cOpen = openClusters.has(cl.id) || narrowed;
    if (inner) html += '<div class="cl' + (cOpen ? ' open' : '') + '" data-cl="' + cl.id + '">' + '<div class="clh" data-cltoggle="' + cl.id + '"><span class="tw">&#9654;</span>' + '<span style="flex:1">' + esc(cl.name) + '</span></div>' + inner + '</div>';
  });
  setHTML('tree', html || '<div class="hint">No channel matches these filters.</div>');
  setHTML('fCount', narrowed ? 'Showing <b>' + shown + '</b> of ' + CHANNELS.length + ' channels' : CHANNELS.length + ' channels');
  wireWbFilters();
  $('#tree').querySelectorAll('.chli').forEach(el => el.onclick = () => {
    selected = el.dataset.ch;
    revealSelected();
    renderTree();
    renderDetail();
  });
  $('#tree').querySelectorAll('[data-tmtoggle]').forEach(el => el.onclick = e => {
    e.stopPropagation();
    const id = el.dataset.tmtoggle;
    if (openTeams.has(id)) openTeams.delete(id); else {
      openTeams.add(id);
      const tm = byId(TEAMS, id);
      if (tm) openClusters.add(tm.clusterId);
    }
    renderTree();
  });
  $('#tree').querySelectorAll('[data-cltoggle]').forEach(el => el.onclick = () => {
    const id = el.dataset.cltoggle;
    openClusters.has(id) ? openClusters.delete(id) : openClusters.add(id);
    renderTree();
  });
}

function renderDetail() {
  const ch = chOf(selected);
  if (!ch) {
    setHTML('detail', '<div class="card"><h2 style="margin-bottom:6px">No channel selected</h2>' + '<p class="sub">' + (CHANNELS.length ? 'Pick a channel from the tree on the left.' : 'Waiting for Dataverse&hellip;') + '</p></div>');
    return;
  }
  const t = byId(TEAMS, ch.teamId) || {
    name: '(team missing)',
    siteUrl: ''
  };
  const cl = byId(CLUSTERS, ch.clusterId) || {
    name: '(cluster missing)'
  };
  const rows = rowsFor(ch.id), s = score(rows), miss = missingCount(ch.id);
  let head = '<div class="card" style="margin-bottom:14px">' + '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap">' + '<h2 style="margin:0">' + esc(ch.name) + '</h2>' + '<span class="pill ' + (ch.type === 'Private' ? 'b' : ch.type === 'Shared' ? 'a' : 'g') + '">' + ch.type + '</span>' + actionPill(ch) + '<span style="flex:1"></span>' + (!inScope(ch) ? '<span class="hint">' + (ch.state === 'Requested' ? 'Not approved yet - no checklist, excluded from every percentage.' : 'Archived - rows retained for audit, excluded from every percentage.') + '</span>' : rows.length ? '<button class="b" id="btnSync"' + (miss ? '' : ' disabled') + '>Sync checklist' + (miss ? ' (' + miss + ' new)' : ' - up to date') + '</button>' : '<button class="b pri" id="btnGen">Generate checklist</button>') + '</div><div class="sub" style="margin-top:3px">' + esc(cl.name) + ' &rsaquo; ' + (t.siteUrl ? '<a class="sitelink" href="' + esc(t.siteUrl) + '" target="_blank" rel="noopener" title="Open the Team site">' + esc(t.name) + '</a>' : esc(t.name)) + (ch.siteUrl ? ' &rsaquo; <a class="sitelink" href="' + esc(ch.siteUrl) + '" target="_blank" rel="noopener" title="Open the channel site">open site</a>' : '') + function() {
    const cd = channelDates(ch.id);
    if (!cd.total) return '';
    if (!cd.start && !cd.end) return ' &middot; <span class="hint" style="margin:0">no activity dated yet</span>';
    return ' &middot; <span title="Earliest planned Start to latest planned Due across this ' + 'channel\'s activities. ' + cd.dated + ' of ' + cd.total + ' activities carry a date.">' + '<b>' + (niceDate(cd.start) || '?') + '</b> &rarr; <b>' + (niceDate(cd.end) || '?') + '</b>' + (cd.dated < cd.total ? ' <span class="hint" style="margin:0">(' + cd.dated + ' of ' + cd.total + ' dated)</span>' : '') + '</span>';
  }() + '</div>';
  validate(ch).forEach(v => {
    head += '<div class="warnbox" style="margin-top:10px"><b>' + v.code + '</b> &mdash; ' + esc(v.msg) + '</div>';
  });
  if (rows.length && inScope(ch)) {
    head += '<div style="display:flex;gap:18px;align-items:center;margin-top:12px;flex-wrap:wrap">' + '<div><b style="font-size:26px">' + f1(s.pct) + '%</b> <span class="sub">complete</span></div>' + '<div style="flex:1;min-width:180px"><span class="bar barw" style="width:100%"><i style="width:' + s.pct + '%"></i></span>' + '<div class="hint">' + f1(s.earned) + ' of ' + f1(s.applicable) + ' applicable points &middot; ' + s.done + ' of ' + s.total + ' items done</div></div></div>' + '<div style="display:flex;gap:7px;margin-top:11px;flex-wrap:wrap">';
    PHASES.forEach(p => {
      const ps = score(rows.filter(r => r.m.phase === p));
      if (!ps.total) return;
      head += '<span class="chip ph">' + esc(p) + ' &nbsp;<b>' + Math.round(ps.pct) + '%</b></span>';
    });
    head += '</div>';
  } else if (inScope(ch)) {
    head += '<div class="hint" style="margin-top:10px">No checklist yet. Generate creates one row per applicable master item, ' + 'assigned from the role map and dated from this channel baseline start plus each item offset.</div>';
  }
  head += '</div>';
  let body = '';
  const wbMode = wbSortMode();
  const ordered = orderForWork(rows, wbMode);
  if (rows.length) {
    const counts = {};
    ordered.forEach(r => {
      counts[r.ws.g] = (counts[r.ws.g] || 0) + 1;
    });
    body += '<div class="wbsort">' + '<span class="seg" role="group" aria-label="Order the checklist">' + '<button type="button" data-wbsort="next" aria-pressed="' + (wbMode === 'next') + '">Next up</button>' + '<button type="button" data-wbsort="plan" aria-pressed="' + (wbMode === 'plan') + '">Plan order</button>' + '</span>' + '<span class="hint" style="margin:0">' + (wbMode === 'next' ? (counts.ready || 0) + ' ready to start &middot; ' + (counts.progress || 0) + ' in progress &middot; ' + (counts.waiting || 0) + ' waiting &middot; ' + (counts.done || 0) + ' done' : 'Workstream order, as written in the WBS.') + '</span></div>';
  }
  let wbLast = null;
  ordered.forEach(({i: i, m: m, ws: ws}) => {
    if (wbMode === 'next' && ws.g !== wbLast) {
      wbLast = ws.g;
      const G = WB_GROUPS.find(x => x.key === ws.g);
      const n = ordered.filter(r => r.ws.g === ws.g).length;
      body += '<div class="wbgrp wbgrp-' + ws.g + '"><b>' + G.label + '</b><span class="pill n">' + n + '</span>' + (G.hint ? '<span class="hint" style="margin:0">' + G.hint + '</span>' : '') + '</div>';
    }
    const sch = schedule(i), rl = rulesForItem(m.id);
    const isOpen = openItems.has(i.id);
    const days = i.status === 'Done' || !i.due ? null : Math.round((new Date(i.due + 'T00:00:00') - TODAY) / DAY);
    const pm = m.pred ? itemsByWbs(m.pred)[0] : null;
    const pRow = pm ? INSTANCES.find(x => x.chId === i.chId && x.itemId === pm.id) : null;
    const pLate = pRow && pRow.status !== 'Done' && i.start && pRow.due > i.start;
    const pc = i.status === 'Done' ? 100 : i.pct || 0;
    const pool = ROLE_MAP[m.role] || [];
    const dt = (lbl, f) => '<div><label class="fl">' + lbl + '</label>' + '<input type="date" data-f="' + f + '" data-i="' + i.id + '" value="' + (i[f] || '') + '"></div>';
    body += '<div class="itm' + (isOpen ? ' open' : '') + (i.status === 'Done' ? ' done' : '') + (i.status === 'N/A' || i.status === 'Out of scope' ? ' na' : '') + '" data-itm="' + i.id + '">' + '<div class="hd" data-itmtoggle="' + i.id + '"><span class="iw">&#9654;</span>' + codeChip(m) + '<span class="t" style="font-weight:650;font-size:13.5px">' + esc(m.name) + (m.desc ? '<span class="sub2">' + esc(m.desc) + '</span>' : '') + '</span>' + (ws.g === 'waiting' ? '<span class="pill a" title="Starts once ' + esc(ws.on.no || ws.on.wbs) + ' ' + esc(ws.on.name) + ' is done on this channel - it is currently ' + esc(ws.onStatus) + '.">after ' + esc(ws.on.no || ws.on.wbs) + '</span>' : '') + '<span class="pill ' + ragClass(sch) + '">' + sch + '</span>' + (days !== null ? '<span class="chip">' + days + 'd left</span>' : '') + '<span class="chip w">' + f1(m.weight) + ' pts</span>' + '<span class="lock" title="Defined in the Checklist Master. Edit it there and every channel updates.">&#128274;</span></div>' + '<div class="body"><div class="d">' + esc(m.desc) + '</div>' + '<div class="owner" style="margin-top:6px">Responsible <b>' + esc(m.role) + '</b>' + ' &nbsp;&middot;&nbsp; Deliverable <b>' + esc(m.deliverable || '-') + '</b>' + ' &nbsp;&middot;&nbsp; ' + (pm ? 'After <b>' + esc(pm.no || pm.wbs) + ' ' + esc(pm.name) + '</b>' + (pRow ? ' (' + pRow.status + ')' : '') : 'No dependency') + '</div>' + '<div class="meta"><span class="chip ph">' + esc(m.phase) + '</span>' + '<span class="chip">' + esc(m.exec) + '</span>' + (m.flag ? '<span class="chip nw" title="' + esc(m.flag) + '">source data issue</span>' : '') + (m.isNew ? '<span class="chip nw">added by governance</span>' : '') + (pLate ? '<span class="pill r">predecessor finishes after this starts</span>' : '') + (pm ? '<span class="pill ' + (i.depStatus === 'Review' ? 'a' : i.depStatus === 'Blocked' ? 'r' : 'g') + '">dep: ' + esc(i.depStatus) + '</span>' : '') + rl.map(r => '<span class="rulechip" title="' + esc(r.text) + '">' + r.code + '</span>').join('') + gateChip(m.id) + '</div>' + '<div class="fields">' + '<div class="a2"><label class="fl">Assignee</label>' + assigneeSelect(i, m) + '</div>' + dt('Start', 'start') + dt('Due', 'due') + dt('Actual start', 'actualStart') + dt('Actual end', 'actualEnd') + '<div><label class="fl" title="Blocked is your judgement, not a dependency the system detected. ' + 'Put the reason in Remarks - it is what the bottleneck analysis reports on.">Status</label>' + '<select data-f="status" data-i="' + i.id + '">' + statusOptions(i.status) + '</select></div>' + '<div><label class="fl">% done</label>' + '<input type="number" min="0" max="100" step="5" data-f="pct" data-i="' + i.id + '" value="' + pc + '"></div>' + '</div>' + '<div class="foot">' + '<div><label class="fl">Remarks / blocker</label>' + '<input data-f="remarks" data-i="' + i.id + '" value="' + esc(i.remarks || '') + '" placeholder="Why it is held up" style="width:100%"></div>' + '<div></div>' + '<div class="hint" style="margin:0;white-space:nowrap">Last update ' + (i.lastUpdate || '-') + '</div>' + '</div></div></div>';
  });
  setHTML('detail', head + body);
  const g = $('#btnGen'), sy = $('#btnSync');
  if (g) g.onclick = () => {
    const n = generate(ch.id, false);
    toast('Checklist generated for <b>' + esc(ch.name) + '</b> - ' + n + ' activities, undated and unassigned, ready to plan.');
    refresh();
  };
  if (sy) sy.onclick = () => {
    const n = generate(ch.id, false);
    toast(n + ' new master item(s) added to <b>' + esc(ch.name) + '</b>. Existing status, assignee and dates untouched.');
    refresh();
  };
  $('#detail').querySelectorAll('[data-wbsort]').forEach(b => b.onclick = () => {
    setWbSortMode(b.dataset.wbsort);
    renderDetail();
  });
  $('#detail').querySelectorAll('[data-itmtoggle]').forEach(el => el.onclick = e => {
    if (e.target.closest('input,select,textarea,a,button')) return;
    const id = el.dataset.itmtoggle;
    openItems.has(id) ? openItems.delete(id) : openItems.add(id);
    renderDetail();
  });
  $('#detail').querySelectorAll('[data-f]').forEach(el => el.onchange = () => {
    const inst = INSTANCES.find(x => x.id === el.dataset.i), f = el.dataset.f;
    if (f === 'pct') {
      const v = Math.max(0, Math.min(100, Number(el.value) || 0));
      inst.pct = v;
      inst.status = v >= 100 ? 'Done' : v > 0 ? 'In Progress' : 'Not Started';
      if (v >= 100 && !inst.actualEnd) inst.actualEnd = iso(TODAY);
      if (v > 0 && !inst.actualStart) inst.actualStart = iso(TODAY);
    } else if (f === 'status') {
      inst.status = el.value;
      if (el.value === 'Blocked' && !String(inst.remarks || '').trim()) {
        const why = prompt('What is blocking "' + (itOf(inst.itemId) || {}).name + '" on this channel?\n\n' + 'This goes in Remarks and is what the weekly report shows. ' + 'Blocked means somebody cannot proceed — it is not the same as waiting on a ' + 'tool that has not shipped, which the tracker already shows as a gate.');
        if (why && why.trim()) {
          inst.remarks = why.trim();
          if (window.dvSave) window.dvSave(inst, 'remarks');
        }
      }
      if (el.value === 'Done') {
        inst.pct = 100;
        if (!inst.actualEnd) inst.actualEnd = iso(TODAY);
      } else if (el.value === 'Not Started') {
        inst.pct = 0;
        inst.actualStart = '';
        inst.actualEnd = '';
      } else if (inst.pct >= 100) inst.pct = 50;
    } else if (f === 'actualStart') {
      inst.actualStart = el.value;
      if (el.value && (inst.status === 'Not Started' || !inst.status)) {
        inst.status = 'In Progress';
        if (!inst.pct) inst.pct = 10;
        if (window.dvSave) window.dvSave(inst, 'status');
        toast('Actual start recorded, so <b>' + esc(itOf(inst.itemId).name) + '</b> is now <b>In Progress</b>.');
      }
    } else if (f === 'actualEnd') {
      inst.actualEnd = el.value;
      if (el.value && inst.status !== 'Done') {
        inst.status = 'Done';
        inst.pct = 100;
        if (!inst.actualStart) inst.actualStart = el.value;
        if (window.dvSave) window.dvSave(inst, 'status');
        toast('Actual end recorded, so <b>' + esc(itOf(inst.itemId).name) + '</b> is now <b>Done</b>.');
      }
    } else if (f === 'assignee') {
      inst.assigneeId = el.value || '';
      inst.assignee = el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '';
      if (inst.assignee.indexOf('unassigned') >= 0) inst.assignee = '';
    } else {
      inst[f] = el.value;
    }
    inst.lastUpdate = iso(TODAY);
    if (window.dvSave) window.dvSave(inst, f);
    refresh();
  });
}

function ownerTitleSelect(m) {
  const names = (window.OWNER_TITLES && window.OWNER_TITLES.length ? window.OWNER_TITLES.map(t => t.name) : ROLES.slice()).filter(Boolean).sort((a, b) => a.localeCompare(b));
  if (m.role && names.indexOf(m.role) < 0) names.unshift(m.role);
  return '<select data-ot="' + esc(m.id) + '" title="Owner title" style="width:100%;font-size:12px">' + (m.role ? '' : '<option value="" selected>&mdash; none &mdash;</option>') + names.map(n => '<option' + (n === m.role ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>';
}

function renderMaster() {
  let h = '<thead><tr><th style="width:62px">No.</th><th style="min-width:190px">Item</th>' + '<th style="min-width:260px">Description</th><th style="min-width:180px">Deliverable</th>' + '<th style="width:150px">Owner title</th><th class="num" style="width:84px">Weight</th>' + '<th style="width:150px"></th></tr></thead><tbody>';
  const totalW = MASTER.filter(m => m.active).reduce((a, m) => a + m.weight, 0);
  MASTER.slice().sort(byWbs).forEach(m => {
    const inst = INSTANCES.filter(i => i.itemId === m.id);
    h += '<tr' + (m.active ? '' : ' style="opacity:.55"') + '>' + '<td>' + codeChip(m) + '</td>' + '<td><b style="font-size:12.5px">' + esc(m.name) + '</b>' + (m.isNew ? ' <span class="chip nw">new</span>' : '') + (m.active ? '' : ' <span class="pill n">retired</span>') + (m.flag ? '<div class="hint" style="color:var(--stop);margin-top:3px">&#9888; ' + esc(m.flag) + '</div>' : '') + '</td>' + '<td><textarea class="grow" data-d="' + m.id + '" title="' + esc(m.desc || '') + '" ' + 'placeholder="What this item asks the owner to do" ' + 'style="width:100%;font-size:12px;line-height:1.45">' + esc(m.desc) + '</textarea></td>' + '<td><input data-dl="' + m.id + '" value="' + esc(m.deliverable || '') + '" placeholder="What Done looks like" ' + 'title="' + esc(m.deliverable || '') + '" style="width:100%;font-size:12px"></td>' + '<td>' + ownerTitleSelect(m) + '</td>' + '<td class="num"><input type="number" min="0" step="0.5" value="' + m.weight + '" data-w="' + m.id + '" style="width:68px;text-align:right"></td>' + '<td style="white-space:nowrap">' + '<button class="b" data-retire="' + m.id + '" title="' + (m.active ? 'Keep the item and its history, but take it out of the active pool' : 'Put it back with the weight it had') + '">' + (m.active ? 'Retire' : 'Restore') + '</button> ' + '<button class="b" data-mdel="' + m.id + '" title="Delete the item and its rows on every channel. Cannot be undone."' + ' style="color:var(--stop);border-color:#f0cfcb">Delete</button></td></tr>';
  });
  const gap = Math.round((totalW - 100) * 100) / 100;
  const verdict = Math.abs(gap) < .01 ? '<span class="pill g">balanced at 100</span>' : gap < 0 ? '<span class="pill a">' + f1(-gap) + ' under 100</span>' : '<span class="pill r">' + f1(gap) + ' over 100</span>';
  h += '<tr><td></td><td colspan="3"><b>Total weight of active items</b> ' + verdict + '</td><td></td><td class="num"><b>' + f1(totalW) + '</b></td>' + '<td></td></tr>';
  setHTML('masterTbl', h + '</tbody>');
  document.querySelectorAll('#masterTbl textarea.grow').forEach(t => {
    autoGrow(t);
    t.addEventListener('input', () => autoGrow(t));
  });
  setHTML('masterNote', 'Weights are exactly what you typed &mdash; nothing is rescaled behind you. ' + 'Progress divides by whatever is active, so an unbalanced total still reports correctly; the badge ' + 'above simply tells you the plan does not add up to 100 yet.');
}

function renderRules() {
  setHTML('ruleGate', '<div class="okbox">Writing to the register is restricted to the ' + '<b>Governance Senior</b> security role in Dataverse; everyone else reads it. ' + 'A rule is <b>binding from the moment it is written</b> &mdash; there is no draft state to ' + 'forget to move it out of.</div>');
  $('#ruleForm').hidden = false;
  const q = $('#rq').value.trim().toLowerCase();
  const list = RULES.filter(r => !q || (r.code + ' ' + r.text + ' ' + r.why + ' ' + (r.owner || '')).toLowerCase().includes(q));
  setHTML('ruleList', list.length ? list.map(r => {
    const linked = r.items.map(id => {
      const m = itOf(id);
      return m ? esc(m.name) : id;
    });
    return '<div class="rule-c"><div class="rh">' + '<span class="code">' + r.code + ' v' + r.v + '</span><span class="st">' + esc(r.text) + '</span>' + (r.check ? '<span class="pill b">system-checked</span>' : '') + '<button class="b" data-rdel="' + esc(r.code) + '" title="Remove this rule from the register. Cannot be undone."' + ' style="color:var(--stop);border-color:#f0cfcb;margin-left:auto">Delete</button>' + '</div><div class="why"><b>Why:</b> ' + esc(r.why) + '</div>' + '<div class="meta"><span class="chip">owner: ' + esc(r.owner) + '</span>' + '<span class="chip">in force since ' + r.from + '</span>' + (linked.length ? '<span class="chip">on checklist: ' + esc(linked.join(', ')) + '</span>' : '<span class="chip">register only</span>') + '</div></div>';
  }).join('') : '<div class="hint">No rule matches that search.</div>');
  $('#ruleList').querySelectorAll('[data-rdel]').forEach(b => b.onclick = () => {
    const r = RULES.find(x => x.code === b.dataset.rdel);
    if (!r) return;
    const linked = r.items ? r.items.length : 0;
    confirmAction({
      title: 'Delete ' + r.code + ' from the register?',
      intro: '<b>' + esc(r.text) + '</b><br><br>The rule is removed from the register and stops appearing on ' + 'every checklist activity it was linked to. No checklist entry is changed &mdash; only the ' + 'standard shown against it.',
      impact: [ {
        label: 'Rule',
        before: r.code,
        after: 'deleted'
      }, {
        label: 'Activities it was shown on',
        before: linked,
        after: 0
      }, {
        label: 'Checklist entries affected',
        before: '-',
        after: 'none'
      } ],
      warn: 'The register is the record of what was agreed. Deleting a rule removes that history &mdash; ' + 'if it merely no longer applies, consider rewording it instead.',
      danger: true,
      reversible: false,
      confirmLabel: 'Delete ' + r.code,
      onConfirm() {
        if (window.dvDeleteRule) {
          window.dvDeleteRule(r);
          return;
        }
        const i = RULES.indexOf(r);
        if (i >= 0) RULES.splice(i, 1);
        refresh();
        toast('<b>' + esc(r.code) + '</b> deleted (this session only).');
      }
    });
  });
}

function addRule() {
  const text = $('#rlText').value.trim();
  if (!text) {
    toast('Give the rule a statement first &mdash; the register stores instructions, not titles.');
    return;
  }
  const used = RULES.map(r => parseInt(String(r.code).replace(/\D/g, ''), 10)).filter(n => !isNaN(n));
  const code = 'GOV-' + String((used.length ? Math.max.apply(null, used) : 0) + 1).padStart(3, '0');
  const r = {
    code: code,
    status: 'Approved',
    owner: $('#rlOwner') && $('#rlOwner').value || 'Unassigned',
    from: iso(TODAY),
    v: 1,
    check: false,
    items: $('#rlItem').value ? [ $('#rlItem').value ] : [],
    text: text,
    why: $('#rlWhy').value.trim()
  };
  RULES.push(r);
  if (window.dvCreateRule) {
    window.dvCreateRule(r);
    return;
  }
  toast('<b>' + code + '</b> added as <b>Draft</b> for this session only &mdash; no data layer is attached.');
  refresh();
}

function renderAssignee(p) {
  p = p || 'ass';
  const map = {};
  const q = ($('#' + p + 'Q') && $('#' + p + 'Q').value || '').trim().toLowerCase();
  const mode = $('#' + p + 'Filter') && $('#' + p + 'Filter').value || '';
  const slot = a => map[a] = map[a] || {
    rows: [],
    steps: [],
    overdue: 0
  };
  scopedRows().forEach(({i: i, m: m}) => {
    const v = slot(i.assignee || '(unassigned)');
    v.rows.push({
      i: i,
      m: m
    });
    if (schedule(i) === 'Overdue') v.overdue++;
  });
  if (typeof allTasks === 'function') allTasks().forEach(({p: p, t: t}) => {
    const v = slot(t.assignee || '(unassigned)');
    v.steps.push({
      p: p,
      t: t
    });
    if (typeof taskSched === 'function' && taskSched(t) === 'Overdue') v.overdue++;
  });
  const OPEN = st => st !== 'Done' && st !== 'N/A' && st !== 'Out of scope';
  let list = Object.entries(map).map(([email, v]) => {
    const s = score(v.rows);
    const live = v.steps.filter(x => x.t.status !== 'N/A');
    const sdone = live.filter(x => x.t.status === 'Done').length;
    return {
      email: email,
      s: s,
      n: v.rows.length,
      overdue: v.overdue,
      steps: live.length,
      sdone: sdone,
      spct: live.length ? sdone / live.length * 100 : null,
      open: v.rows.filter(x => OPEN(x.i.status)).length + live.filter(x => OPEN(x.t.status)).length
    };
  }).sort((a, b) => b.open - a.open || a.s.pct - b.s.pct);
  const total = list.length;
  if (q) list = list.filter(r => r.email.toLowerCase().includes(q));
  if (mode === 'open') list = list.filter(r => r.open > 0);
  if (mode === 'overdue') list = list.filter(r => r.overdue > 0);
  if (mode === 'unassigned') list = list.filter(r => r.email === '(unassigned)');
  const withSteps = Object.values(map).filter(v => v.steps.length).length;
  setHTML(p + 'Count', (list.length === total ? '<b>' + total + '</b> people (and unassigned work) hold something' : 'Showing <b>' + list.length + '</b> of ' + total) + ' &mdash; ' + withSteps + ' of them also hold project steps.');
  let h = '<thead><tr><th>Assignee</th>' + '<th style="width:180px">Channel progress</th>' + '<th style="width:180px">Project progress</th>' + '<th class="num">Overdue</th></tr></thead><tbody>';
  list.forEach(r => {
    h += '<tr><td style="min-width:220px">' + esc(r.email) + '</td>' + '<td>' + (r.n ? '<span class="bar barw" style="width:100%"><i style="width:' + r.s.pct + '%"></i></span>' + '<span class="hint">' + f1(r.s.pct) + '%</span>' : '<span class="hint">&mdash;</span>') + '</td>' + '<td>' + (r.spct === null ? '<span class="hint">&mdash;</span>' : '<span class="bar barw" style="width:100%"><i style="width:' + r.spct + '%"></i></span>' + '<span class="hint">' + f1(r.spct) + '%</span>') + '</td>' + '<td class="num">' + (r.overdue ? '<span class="pill r">' + r.overdue + '</span>' : '0') + '</td></tr>';
  });
  setHTML(p + 'Tbl', h + (list.length ? '' : '<tr><td colspan="4" class="hint">Nobody matches that filter.</td></tr>') + '</tbody>');
  const q1 = $('#' + p + 'Q'), f1el = $('#' + p + 'Filter');
  if (q1 && !q1._wired) {
    q1._wired = 1;
    q1.oninput = () => renderAssignee(p);
  }
  if (f1el && !f1el._wired) {
    f1el._wired = 1;
    f1el.onchange = () => renderAssignee(p);
  }
  if (p === 'ass') renderAssigneeSlots();
}

function renderAssigneeSlots() {
  if (!$('#assSlotTbl')) return;
  const today = new Date(TODAY.getTime() - TODAY.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const OPEN = st => st !== 'Done' && st !== 'N/A' && st !== 'Out of scope';
  const grid = {}, wins = {};
  scopedRows().forEach(({i: i}) => {
    if (!i.assignee || !i.start || !i.due || i.due < today || !OPEN(i.status)) return;
    const ch = chOf(i.chId), tm = ch && byId(TEAMS, ch.teamId);
    if (!tm) return;
    const w = i.start + '|' + i.due;
    wins[w] = 1;
    ((grid[i.assignee] = grid[i.assignee] || {})[w] = grid[i.assignee][w] || {})[tm.name] = 1;
  });
  const cols = Object.keys(wins).sort();
  const fmt = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short'
  });
  if (!cols.length) {
    setHTML('assSlotTbl', '<tbody><tr><td class="hint">No open activities with baseline dates from today on.</td></tr></tbody>');
    return;
  }
  let h = '<thead><tr><th>Assignee</th>' + cols.map(w => {
    const [s, d] = w.split('|');
    return '<th style="min-width:150px">' + fmt(s) + ' &rarr; ' + fmt(d) + '</th>';
  }).join('') + '<th class="num">Teams</th></tr></thead><tbody>';
  Object.keys(grid).sort((a, b) => a.localeCompare(b)).forEach(who => {
    const all = new Set;
    h += '<tr><td style="min-width:200px">' + esc(who) + '</td>' + cols.map(w => {
      const t = Object.keys(grid[who][w] || {}).sort();
      t.forEach(n => all.add(n));
      return '<td>' + (t.length ? t.map(esc).join('<br>') : '<span class="hint" style="margin:0">&mdash;</span>') + '</td>';
    }).join('') + '<td class="num">' + all.size + '</td></tr>';
  });
  setHTML('assSlotTbl', h + '</tbody>');
}

function renderDash() {
  if (typeof renderOvWeek === 'function') renderOvWeek();
  const rows = scopedRows(), all = score(rows), chs = scopedChannels();
  const inScopeCount = chs.length, outCount = CHANNELS.length - chs.length;
  const activeCount = MASTER.filter(m => m.active).length;
  const tw = weightSum(), gap = Math.round((tw - 100) * 100) / 100;
  setHTML('ovScope', '<span><b>' + inScopeCount + '</b> of ' + CHANNELS.length + ' channels in scope</span>' + '<span class="sep">|</span>' + '<span><b>' + activeCount + '</b> activities tracked on each</span>' + '<span class="sep">|</span>' + '<span>plan weight <b>' + f1(tw) + '</b> ' + (Math.abs(gap) < .01 ? '<span class="pill g">balanced</span>' : gap > 0 ? '<span class="pill r">' + f1(gap) + ' over 100</span>' : '<span class="pill a">' + f1(-gap) + ' under 100</span>') + '</span>' + (outCount ? '<span class="sep">|</span><span>' + outCount + ' out of scope, excluded from every percentage</span>' : ''));
  let ph = '<thead><tr><th>Workstream</th><th class="num">Activities</th><th class="num">Completed</th><th style="width:140px">Progress</th></tr></thead><tbody>';
  PHASES.forEach(p => {
    const s = score(rows.filter(r => r.m.phase === p));
    ph += '<tr><td>' + esc(p) + '</td><td class="num">' + s.total + '</td><td class="num">' + s.done + '</td>' + '<td><span class="bar barw" style="width:100%"><i style="width:' + s.pct + '%"></i></span><span class="hint">' + f1(s.pct) + '%</span></td></tr>';
  });
  setHTML('phaseTbl', ph + '</tbody>');
  let ct = '<thead><tr><th>Cluster</th><th class="num">Teams</th><th class="num">Channels</th><th style="width:140px">Progress</th></tr></thead><tbody>';
  CLUSTERS.forEach(cl => {
    const cc = chs.filter(c => c.clusterId === cl.id), s = scoreMany(cc.map(c => c.id));
    ct += '<tr><td>' + esc(cl.name) + '</td><td class="num">' + TEAMS.filter(t => t.clusterId === cl.id).length + '</td>' + '<td class="num">' + cc.length + '</td><td><span class="bar barw" style="width:100%"><i style="width:' + s.pct + '%"></i></span>' + '<span class="hint">' + f1(s.pct) + '%</span></td></tr>';
  });
  setHTML('clusTbl', ct + '</tbody>');
  renderOverviewCharts();
  renderAssignee('ovAss');
}

function renderRisk() {
  if (!document.getElementById('riskTbl')) return;
  const rows = scopedRows();
  const reasons = i => {
    if (i.status === 'Done' || i.status === 'N/A' || i.status === 'Out of scope') return [];
    const out = [];
    if (i.status === 'Blocked') out.push([ 'Blocked', 'r' ]);
    if (schedule(i) === 'Overdue') out.push([ 'Overdue', 'r' ]);
    if (schedule(i) === 'No date') out.push([ 'No date', 'n' ]);
    if (!i.assignee) out.push([ 'Unassigned', 'a' ]);
    return out;
  };
  const risk = rows.map(r => ({
    ...r,
    why: reasons(r.i)
  })).filter(r => r.why.length).sort((a, b) => b.why.length - a.why.length || b.m.weight - a.m.weight);
  const nOver = risk.filter(r => r.why.some(w => w[0] === 'Overdue')).length;
  const nBlock = risk.filter(r => r.why.some(w => w[0] === 'Blocked')).length;
  const nUnass = risk.filter(r => r.why.some(w => w[0] === 'Unassigned')).length;
  const nNoDate = risk.filter(r => r.why.some(w => w[0] === 'No date')).length;
  let rt = '<thead><tr><th>Channel</th><th>Team</th><th>Item</th><th class="num">Pts</th><th>Assignee</th><th>Due</th><th>Why</th></tr></thead><tbody>';
  risk.forEach(({i: i, m: m, why: why}) => {
    const ch = chOf(i.chId);
    rt += '<tr><td>' + esc(ch.name) + '</td><td>' + esc(byId(TEAMS, ch.teamId).name) + '</td><td>' + esc(m.name) + '</td>' + '<td class="num">' + f1(m.weight) + '</td>' + '<td>' + (i.assignee ? esc(i.assignee) : '<span class="hint" style="margin:0">&mdash;</span>') + '</td>' + '<td>' + (i.due ? esc(i.due) : '<span class="hint" style="margin:0">&mdash;</span>') + '</td>' + '<td>' + '<span style="white-space:nowrap">' + why.map(w => '<span class="pill ' + w[1] + '">' + w[0] + '</span>').join(' ') + '</span>' + (i.remarks ? '<div class="wk-flag">&#9888; ' + esc(i.remarks) + '</div>' : '') + '</td></tr>';
  });
  setHTML('riskStats', stat(risk.length, 'Open rows needing attention', risk.length ? 'worst first' : 'all clear') + stat(nOver, 'Overdue', 'past the due date') + stat(nBlock, 'Blocked', 'set by hand on the row') + stat(nUnass, 'Unassigned', 'nobody named yet') + stat(nNoDate, 'No due date', 'cannot be late, cannot be planned'));
  setHTML('riskNote', risk.length ? 'A row can appear for more than one reason, so these counts do not sum to the total. ' + '<b>Blocked</b> is set by hand on the row&rsquo;s Status &mdash; nothing sets it automatically. ' + '<b>No due date</b> used to be reported as On track, which is why it is called out separately now.' : 'Nothing open is overdue, blocked, unassigned or undated.');
  setHTML('riskTbl', rt + (risk.length ? '' : '<tr><td colspan="7" class="hint">Nothing to chase.</td></tr>') + '</tbody>');
}

const stat = (b, s, u) => '<div class="stat"><b>' + b + '</b><span>' + s + '</span><u>' + u + '</u></div>';

function addMasterItem() {
  const name = $('#niName').value.trim();
  if (!name) return;
  const w = parseFloat($('#niWeight').value) || 0;
  const before = score(scopedRows()).pct;
  MASTER.push({
    id: 'MI' + (MASTER.length + 1).toString().padStart(2, '0'),
    seq: MASTER.length + 1,
    offset: 35,
    name: name,
    phase: $('#niPhase').value,
    role: $('#niRole').value,
    weight: w,
    scope: 'channel',
    exec: 'Manual',
    active: true,
    from: iso(TODAY),
    isNew: true,
    desc: 'Added after the baseline. It appears on every existing checklist and enters the weight pool immediately.'
  });
  let touched = 0, created = 0;
  CHANNELS.forEach(c => {
    if (generated(c.id)) {
      const n = generate(c.id, false);
      if (n) {
        touched++;
        created += n;
      }
    }
  });
  const after = score(scopedRows()).pct;
  refresh();
  toast('<b>' + esc(name) + '</b> added at ' + f1(w) + ' pts. Cascaded to <b>' + touched + '</b> channels, <b>' + created + '</b> rows created, each pre-assigned from the role map. ' + 'Overall progress moved <b>' + f1(before) + '% &rarr; ' + f1(after) + '%</b> because the denominator grew - no stored percentage had to be rewritten.');
}

function exportCSV() {
  const head = [ 'Cluster', 'Team', 'Channel', 'Channel type', 'State', 'Wave', 'WBS phase', 'Checklist item', 'Description', 'Deliverable', 'Predecessor', 'Owner title', 'Assignee', 'Duration (days)', 'Weight (pts)', 'Start date', 'Due date', 'Actual start', 'Actual end', 'Status', '% complete', 'Days remaining', 'Schedule status', 'Remarks / blocker', 'Last update', 'Rules' ];
  const lines = [ head.join(',') ];
  INSTANCES.forEach(i => {
    const m = itOf(i.itemId), ch = chOf(i.chId), t = byId(TEAMS, ch.teamId), cl = byId(CLUSTERS, ch.clusterId);
    const days = i.due ? Math.round((new Date(i.due + 'T00:00:00') - TODAY) / DAY) : '';
    const sch = schedule(i);
    const pm = m.pred ? itemsByWbs(m.pred)[0] : null;
    lines.push([ cl.name, t.name, ch.name, ch.type, ch.state, ch.wave, m.phase, m.name, m.desc, m.deliverable || '', pm ? pm.name : '', m.role, i.assignee, m.dur || 1, m.weight, i.start || '', i.due || '', i.actualStart || '', i.actualEnd || '', i.status, i.status === 'Done' ? 100 : i.pct || 0, days, sch, i.remarks || '', i.lastUpdate || '', rulesForItem(m.id).map(r => r.code).join(' ') ].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','));
  });
  const blob = new Blob([ '\ufeff' + lines.join('\r\n') ], {
    type: 'text/csv;charset=utf-8;'
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'SharePoint_Revamp_Tracker_' + iso(new Date) + '.csv';
  a.click();
  toast('Exported ' + INSTANCES.length + ' rows including lifecycle state, wave and the rule codes in force.');
}

function toast(html) {
  const t = $('#toast');
  t.innerHTML = html;
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), 9e3);
}

function renderEstate() {
  const el = document.getElementById('estateLine');
  if (!el) return;
  const s = score(scopedRows()), n = scopedChannels().length;
  el.innerHTML = '<b style="color:var(--ink)">' + f1(s.pct) + '%</b> across <b style="color:var(--ink)">' + n + '</b> in-scope channels' + ' &middot; ' + CLUSTERS.length + ' clusters &middot; ' + TEAMS.length + ' teams &middot; ' + MASTER.filter(m => m.active).length + ' checklist items' + (waveFilter === 'all' ? '' : ' &middot; <b style="color:var(--fold)">wave ' + waveFilter + ' only</b>');
}

function renumber() {
  invalidateIndex();
  assignNumbers(MASTER);
  if (typeof PROJECTS !== 'undefined') numberProjects(PROJECTS);
}

function paneShown(id) {
  const p = document.getElementById(id);
  return !!p && !p.hidden;
}

function refresh() {
  renumber();
  if (paneShown('pane-work')) {
    renderTree();
    renderDetail();
  }
  if (paneShown('pane-master')) renderMaster();
  if (paneShown('pane-rules')) renderRules();
  if (paneShown('pane-assignee')) renderAssignee();
  if (paneShown('pane-dash')) renderDash();
  renderEstate();
}

function showPane(id) {
  document.querySelectorAll('[data-pane-panel]').forEach(p => {
    p.hidden = p.id !== id;
  });
  try {
    refresh();
  } catch (e) {
    console.error('pane render', e);
  }
  const pane = document.getElementById(id);
  if (pane && typeof autoGrow === 'function') pane.querySelectorAll('textarea.grow').forEach(autoGrow);
  document.querySelectorAll('[data-pane]').forEach(b => b.setAttribute('aria-current', b.dataset.pane === id ? 'true' : 'false'));
  window.scrollTo(0, 0);
}

document.querySelectorAll('[data-pane]').forEach(b => b.onclick = () => showPane(b.dataset.pane));

document.querySelectorAll('[data-wave]').forEach(b => b.onclick = () => {
  waveFilter = b.dataset.wave;
  document.querySelectorAll('[data-wave]').forEach(x => {
    const on = x === b;
    x.setAttribute('aria-pressed', on ? 'true' : 'false');
    x.style.background = on ? 'var(--ink)' : '#fff';
    x.style.color = on ? '#fff' : 'var(--muted)';
  });
  refresh();
  const n = scopedChannels().length;
  toast(waveFilter === 'all' ? 'Showing <b>all waves</b> &mdash; ' + n + ' channels in scope.' : 'Showing <b>wave ' + waveFilter + '</b> only &mdash; ' + n + ' channels. This is how you compare like for like after channels were added mid-project.');
});

$('#q').oninput = e => {
  filter = e.target.value;
  renderTree();
};

[ '#rq' ].forEach(s => {
  $(s).oninput = renderRules;
  $(s).onchange = renderRules;
});

$('#btnAddItem').onclick = () => addMasterItem();

$('#btnAddRule').onclick = () => addRule();

$('#btnExport').onclick = () => exportCSV();

$('#btnSyncAll').onclick = () => {
  let touched = 0, created = 0, rec = 0;
  CHANNELS.forEach(c => {
    const n = generate(c.id, false);
    if (n) {
      touched++;
      created += n;
    }
    rec += reconcile(c.id);
  });
  refresh();
  toast(created || rec ? 'Synced ' + touched + ' channels, ' + created + ' rows created, ' + rec + ' reconciled to Out of scope. Nothing existing was overwritten.' : 'Every in-scope channel already holds every applicable master item.');
};

if ($('#ncCancel')) $('#ncCancel').onclick = () => closeOverlay($('#ncOv'));

if ($('#ncOv')) $('#ncOv').addEventListener('click', e => {
  if (e.target === $('#ncOv')) closeOverlay($('#ncOv'));
});

$('#niRole').innerHTML = '<option value="">&mdash; choose an owner title &mdash;</option>' + Object.keys(ROLE_MAP).map(r => '<option>' + esc(r) + '</option>').join('');

if ($('#rlOwner')) $('#rlOwner').innerHTML = '<option value="">&mdash; choose an owner &mdash;</option>' + Object.keys(ROLE_MAP).map(r => '<option>' + esc(r) + '</option>').join('');

if ($('#ncStart')) $('#ncStart').value = iso(TODAY);

$('#rlItem').innerHTML = '<option value="">(register only)</option>' + MASTER.slice().sort(byWbs).map(m => '<option value="' + m.wbs + '">' + esc(m.no || m.wbs) + ' ' + esc(m.name) + ' &mdash; ' + esc(m.role) + '</option>').join('');

const PROJECTS = [];

const T_STATUS = [ 'Not Started', 'In Progress', 'Blocked', 'Done' ];

const taskStatusOptions = cur => (T_STATUS.indexOf(cur) < 0 && cur ? [ cur ] : []).concat(T_STATUS).map(x => '<option' + (x === cur ? ' selected' : '') + '>' + x + '</option>').join('');

function pDate(d) {
  if (!d) return '';
  const [y, m, dd] = String(d).slice(0, 10).split('-').map(Number);
  if (!y) return d;
  return new Date(y, m - 1, dd).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function projScore(p) {
  const live = p.tasks.filter(t => t.status !== 'N/A');
  const done = live.filter(t => t.status === 'Done').length;
  return {
    done: done,
    total: live.length,
    pct: live.length ? done / live.length * 100 : 0
  };
}

function taskSched(t) {
  if (t.status === 'Done') return 'Done';
  if (!t.due) return 'No date';
  const days = Math.round((new Date(t.due + 'T00:00:00') - TODAY) / DAY);
  return days < 0 ? 'Overdue' : days <= 7 ? 'Due soon' : 'On track';
}

const allTasks = () => PROJECTS.flatMap(p => p.tasks.map(t => ({
  p: p,
  t: t
})));

const schedPill = sc => '<span class="pill ' + (sc === 'Done' ? 'g' : sc === 'Overdue' ? 'r' : sc === 'Due soon' ? 'a' : sc === 'No date' ? 'n' : 'g') + '">' + sc + '</span>';

function gatedRows(p) {
  if (!p.gates || !p.gates.length) return {
    rows: 0,
    chans: 0
  };
  const rows = INSTANCES.filter(i => {
    const m = itOf(i.itemId);
    return m && p.gates.indexOf(m.wbs) >= 0 && i.status !== 'Done' && i.status !== 'N/A' && i.status !== 'Out of scope' && inScope(chOf(i.chId));
  });
  return {
    rows: rows.length,
    chans: new Set(rows.map(r => r.chId)).size
  };
}

function gateChip(itemId) {
  const m = itOf(itemId);
  if (!m) return '';
  const p = PROJECTS.find(x => x.gates && x.gates.indexOf(m.wbs) >= 0);
  if (!p) return '';
  const s = projScore(p);
  if (s.pct >= 100) return '';
  return '<span class="pill a" title="This cannot close until the tool ships. Tracked on Projects &amp; tools.">waiting on ' + esc(p.name) + ' &middot; ' + Math.round(s.pct) + '%</span>';
}

function userOptions(curId, curName) {
  const list = typeof USERS !== 'undefined' && USERS.length ? USERS : [];
  const sel = u => u.id === curId || !curId && u.name === curName;
  return '<option value="">&mdash; unassigned &mdash;</option>' + list.map(u => '<option value="' + esc(u.id) + '"' + (sel(u) ? ' selected' : '') + '>' + esc(u.name) + '</option>').join('');
}

let HIDE_DONE = false;

function stepById(id) {
  if (!id) return null;
  for (const p of PROJECTS) for (const t of p.tasks) if (t.id === id) return {
    p: p,
    t: t
  };
  return null;
}

function waitingOn(t) {
  const d = stepById(t.dependsOnId);
  return d && d.t.status !== 'Done' && d.t.status !== 'N/A' ? d : null;
}

function dependsOptions(self) {
  let h = '<option value="">&mdash; none</option>';
  PROJECTS.forEach(p => {
    const steps = p.tasks.filter(x => x.id !== self.id && x.id !== 'new');
    if (!steps.length) return;
    h += '<optgroup label="' + esc((p.no ? p.no + ' ' : '') + p.name) + '">' + steps.slice().sort(byStepDate).map(x => '<option value="' + x.id + '"' + (x.id === self.dependsOnId ? ' selected' : '') + '>' + esc((x.no || x.wbs || '') + ' ' + x.name) + '</option>').join('') + '</optgroup>';
  });
  return h;
}

function stepVariance(t) {
  const days = (x, y) => Math.round((new Date(x + 'T00:00:00') - new Date(y + 'T00:00:00')) / DAY);
  const d = n => n + (n === 1 ? ' day' : ' days');
  if (t.actualEnd && t.due) {
    const v = days(t.actualEnd, t.due);
    return v > 0 ? [ 'r', 'finished ' + d(v) + ' late' ] : v < 0 ? [ 'g', 'finished ' + d(-v) + ' early' ] : [ 'g', 'finished on time' ];
  }
  if (t.actualStart && t.baseStart) {
    const v = days(t.actualStart, t.baseStart);
    return v > 0 ? [ 'a', 'started ' + d(v) + ' late' ] : [ 'g', 'started on time' ];
  }
  return null;
}

function taskRow(p, t) {
  const k = p.id + '|' + t.id;
  const wait = waitingOn(t);
  const extra = window.STEP_EXTRA !== false;
  const variance = stepVariance(t);
  const f = (label, html, cls) => '<div class="sf' + (cls ? ' ' + cls : '') + '"><label class="fl">' + label + '</label>' + html + '</div>';
  const date = (field, val, label) => '<input type="date" value="' + (val || '') + '" data-t="' + k + '|' + field + '" aria-label="' + label + '">';
  const stClass = 'st-' + String(t.status || 'Not Started').toLowerCase().replace(/[^a-z]+/g, '-');
  const schedule = extra ? '<div class="dgrid">' + '<span></span><span class="dh">Start</span><span class="dh">End</span>' + '<span class="dl">Plan</span>' + date('baseStart', t.baseStart, 'Baseline start') + date('due', t.due, 'Baseline end (due)') + '<span class="dl">Actual</span>' + date('actualStart', t.actualStart, 'Actual start') + date('actualEnd', t.actualEnd, 'Actual end') + '</div>' : f('Due', date('due', t.due, 'Due'));
  return '<div class="step ' + stClass + '">' + '<div class="step-hd">' + '<span class="code">' + esc(t.no || t.wbs) + '</span>' + '<textarea class="grow step-name" rows="1" data-t="' + k + '|name" aria-label="Activity">' + esc(t.name) + '</textarea>' + '<div class="step-pills">' + (t.status === 'Blocked' ? '<span class="pill r">Blocked</span>' : schedPill(taskSched(t))) + (variance ? '<span class="pill ' + variance[0] + '">' + variance[1] + '</span>' : '') + (wait ? '<span class="pill a" title="' + esc(wait.t.name) + ' is ' + esc(wait.t.status) + '">waits for ' + esc(wait.t.no || wait.t.wbs) + '</span>' : '') + '</div>' + '<button class="step-del" data-tdel="' + k + '" title="Delete this step" aria-label="Delete this step">Delete</button>' + '</div>' + '<textarea class="grow step-sub" rows="1" data-t="' + k + '|sub" placeholder="Sub-activity" aria-label="Sub-activity">' + esc(t.sub || '') + '</textarea>' + '<div class="step-body">' + '<div class="sp sp-dates"><div class="sp-h">Schedule</div>' + schedule + '</div>' + '<div class="sp"><div class="sp-h">Ownership</div>' + f('Assignee', '<select data-t="' + k + '|assignee">' + userOptions(t.assigneeId, t.assignee) + '</select>') + f('Responsible', '<select data-t="' + k + '|who"><option value="">&mdash;</option>' + ROLES.map(r => '<option' + (r === t.who ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select>') + '</div>' + '<div class="sp"><div class="sp-h">Progress</div>' + f('Status', '<select class="st-sel" data-t="' + k + '|status">' + taskStatusOptions(t.status) + '</select>') + (extra ? f('Depends on', '<select data-t="' + k + '|dependsOnId">' + dependsOptions(t) + '</select>') : '') + '</div>' + '</div>' + '<div class="step-foot">' + f('Deliverable', '<textarea class="grow" rows="1" data-t="' + k + '|deliverable" placeholder="What done looks like">' + esc(t.deliverable || '') + '</textarea>') + (extra ? f('Blocker / bottleneck', '<textarea class="grow" rows="1" data-t="' + k + '|blocker" placeholder="What is holding this up, if anything">' + esc(t.blocker || '') + '</textarea>', 'blk') : '') + '</div></div>';
}

function fN(n) {
  const x = Math.round(n * 10) / 10;
  return x.toLocaleString('en-GB', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
}

const COMBO_MIN = 8;

let comboBox = null;

function comboStyles() {
  if (document.getElementById('comboCss')) return;
  const st = document.createElement('style');
  st.id = 'comboCss';
  st.textContent = '.combo{position:relative;display:block;width:100%}' + '.combo>select{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}' + '.combo-in{width:100%;cursor:text}' + '.combo-in.on{outline:2px solid var(--acc);outline-offset:-1px}' + '#comboList{position:fixed;z-index:9999;background:#fff;border:1px solid var(--line);' + 'border-radius:7px;box-shadow:0 10px 28px rgba(20,30,25,.18);max-height:270px;' + 'overflow:auto;font-size:12.5px;padding:4px;min-width:180px}' + '#comboList .ci{padding:6px 9px;border-radius:5px;cursor:pointer;white-space:nowrap;' + 'overflow:hidden;text-overflow:ellipsis}' + '#comboList .ci:hover,#comboList .ci.k{background:var(--acc);color:#fff}' + '#comboList .ci.clr{color:var(--muted);font-style:italic;border-bottom:1px solid var(--line);border-radius:0;margin-bottom:3px}' + '#comboList .cg{padding:7px 9px 3px;font-size:10px;text-transform:uppercase;' + 'letter-spacing:.06em;color:var(--muted)}' + '#comboList .cn{padding:9px;color:var(--muted)}';
  document.head.appendChild(st);
}

function comboClose() {
  if (comboBox) {
    comboBox.remove();
    comboBox = null;
  }
}

document.addEventListener('scroll', e => {
  if (comboBox && e.target && comboBox.contains(e.target.nodeType === 1 ? e.target : null)) return;
  if (comboBox && e.target === comboBox) return;
  comboClose();
}, true);

window.addEventListener('resize', comboClose);

function comboOpen(sel, inp) {
  comboClose();
  const box = document.createElement('div');
  box.id = 'comboList';
  document.body.appendChild(box);
  comboBox = box;
  const r = inp.getBoundingClientRect();
  box.style.left = r.left + 'px';
  box.style.width = Math.max(r.width, 200) + 'px';
  const below = window.innerHeight - r.bottom;
  if (below < 180 && r.top > below) {
    box.style.bottom = window.innerHeight - r.top + 4 + 'px';
  } else {
    box.style.top = r.bottom + 4 + 'px';
  }
  let keyed = -1;
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    const hits = [];
    let group = '';
    Array.from(sel.options).forEach((o, idx) => {
      if (o.value === '') {
        if (!q && sel.value !== '') hits.push({
          idx: idx,
          text: o.text,
          clear: true
        });
        return;
      }
      const g = o.parentNode && o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '';
      if (q && o.text.toLowerCase().indexOf(q) < 0) return;
      if (g !== group) {
        group = g;
        if (g) hits.push({
          g: g
        });
      }
      hits.push({
        idx: idx,
        text: o.text
      });
    });
    const rows = hits.filter(h => h.idx !== undefined);
    if (keyed >= rows.length) keyed = rows.length - 1;
    let n = -1;
    box.innerHTML = hits.length ? hits.map(h => {
      if (h.g !== undefined) return '<div class="cg">' + esc(h.g) + '</div>';
      n++;
      return '<div class="ci' + (n === keyed ? ' k' : '') + (h.clear ? ' clr' : '') + '" data-o="' + h.idx + '">' + esc(h.text) + '</div>';
    }).join('') : '<div class="cn">No match for &ldquo;' + esc(inp.value) + '&rdquo;</div>';
    box.querySelectorAll('[data-o]').forEach(d => d.onmousedown = e => {
      e.preventDefault();
      pick(+d.dataset.o);
    });
  };
  const pick = idx => {
    sel.selectedIndex = idx;
    inp.value = sel.options[idx] ? sel.options[idx].text : '';
    comboClose();
    sel.dispatchEvent(new Event('change', {
      bubbles: true
    }));
  };
  inp.oninput = () => {
    keyed = 0;
    draw();
  };
  inp.onkeydown = e => {
    const rows = box.querySelectorAll('[data-o]');
    if (e.key === 'ArrowDown') {
      keyed = Math.min(keyed + 1, rows.length - 1);
      draw();
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      keyed = Math.max(keyed - 1, 0);
      draw();
      e.preventDefault();
    } else if (e.key === 'Enter') {
      const r2 = box.querySelectorAll('[data-o]');
      if (r2[keyed < 0 ? 0 : keyed]) pick(+r2[keyed < 0 ? 0 : keyed].dataset.o);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      comboClose();
      inp.blur();
    }
  };
  draw();
}

let comboTimer = null;

function watchSelects() {
  const host = document.querySelector('main') || document.body;
  new MutationObserver(() => {
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => {
      try {
        enhanceSelects();
      } catch (e) {
        console.error('combo', e);
      }
    }, 40);
  }).observe(host, {
    childList: true,
    subtree: true
  });
  try {
    enhanceSelects();
  } catch (e) {
    console.error('combo', e);
  }
}

function enhanceSelects(root) {
  comboStyles();
  (root || document).querySelectorAll('select').forEach(sel => {
    if (sel.dataset.combo === '1') return;
    if (sel.multiple) return;
    if (sel.options.length < COMBO_MIN) return;
    sel.dataset.combo = '1';
    const wrap = document.createElement('span');
    wrap.className = 'combo';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'combo-in';
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    const blank = Array.from(sel.options).filter(o => o.value === '')[0];
    inp.placeholder = blank ? blank.text.replace(/^[\s\u2014-]+|[\s\u2014-]+$/g, '') : 'Type to search…';
    const label = () => {
      const o = sel.options[sel.selectedIndex];
      return !o || o.value === '' ? '' : o.text;
    };
    inp.value = label();
    wrap.appendChild(inp);
    inp.onfocus = () => {
      inp.classList.add('on');
      inp.select();
    };
    inp.onclick = () => {
      if (!comboBox) comboOpen(sel, inp);
    };
    inp.addEventListener('input', () => {
      if (!comboBox) comboOpen(sel, inp);
    });
    inp.addEventListener('keydown', e => {
      if (!comboBox && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) comboOpen(sel, inp);
    });
    inp.onblur = () => {
      inp.classList.remove('on');
      setTimeout(() => {
        inp.value = label();
        comboClose();
      }, 120);
    };
  });
}

function nextWorkstream() {
  let max = 0;
  PROJECTS.forEach(p => {
    const n = parseInt(String(p.ws || '').split('.')[0], 10);
    if (!isNaN(n)) max = Math.max(max, n);
  });
  if (typeof MASTER !== 'undefined') MASTER.forEach(m => {
    const n = parseInt(String(m.wbs || '').split('.')[0], 10);
    if (!isNaN(n)) max = Math.max(max, n);
  });
  return String(max + 1);
}

function fillProjectForm() {
  const w = document.getElementById('npWs');
  if (w) w.value = nextWorkstream();
  const o = document.getElementById('npOwner');
  if (o && o.classList.contains('ownbox')) {
    if (!o.children.length) o.innerHTML = ROLES.map(r => '<label><input type="checkbox" value="' + esc(r) + '"><span>' + esc(r) + '</span></label>').join('');
  } else if (o && !o.options.length) o.innerHTML = ROLES.map(r => '<option>' + esc(r) + '</option>').join('');
}

function myRange() {
  const basis = valOf('myBasis') || 'end';
  const per = valOf('myPeriod') || 'week';
  const fEl = document.getElementById('myFrom'), tEl = document.getElementById('myTo');
  let from, to;
  if (per === 'range') {
    from = fEl && fEl.value ? new Date(fEl.value + 'T00:00:00') : new Date(0);
    to = tEl && tEl.value ? new Date(tEl.value + 'T00:00:00') : TODAY;
  } else {
    const anchor = fEl && fEl.value ? new Date(fEl.value + 'T00:00:00') : TODAY;
    if (per === 'day') {
      from = anchor;
      to = anchor;
    } else if (per === 'week') {
      from = new Date(anchor);
      from.setDate(from.getDate() - (from.getDay() + 6) % 7);
      to = new Date(from);
      to.setDate(to.getDate() + 6);
    } else {
      from = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
      to = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    }
  }
  return {
    from: from,
    to: to,
    basis: basis,
    per: per
  };
}

function valOf(id) {
  const e = document.getElementById(id);
  return e ? e.value : '';
}

function basisDate(o, basis) {
  if (basis === 'end') return o.actualEnd || null;
  if (basis === 'start') return o.actualStart || null;
  return o.due || null;
}

function myRows() {
  const {from: from, to: to, basis: basis} = myRange();
  const who = valOf('myWho');
  const inWin = d => {
    if (!d) return false;
    const x = new Date(d + 'T00:00:00');
    return x >= from && x <= to;
  };
  const out = [];
  INSTANCES.forEach(i => {
    const mine = who ? i.assigneeId === who || i.assignee === who : true;
    if (!mine) return;
    const d = basisDate(i, basis);
    if (!inWin(d)) return;
    const m = itOf(i.itemId);
    if (!m) return;
    const ch = chOf(i.chId), tm = ch ? byId(TEAMS, ch.teamId) : null;
    out.push({
      date: d,
      track: 'Channel',
      what: (m.no || m.wbs) + '  ' + m.name,
      where: ch ? ch.name : '?',
      team: tm ? tm.name : '',
      who: i.assignee || '',
      status: i.status,
      start: i.actualStart || '',
      end: i.actualEnd || '',
      due: i.due || '',
      pts: i.status === 'Done' ? m.weight : 0,
      weight: m.weight
    });
  });
  allTasks().forEach(x => {
    const mine = who ? x.t.assigneeId === who || x.t.assignee === who : true;
    if (!mine) return;
    const d = basisDate(x.t, basis);
    if (!inWin(d)) return;
    out.push({
      date: d,
      track: 'Project',
      what: (x.t.no || x.t.wbs) + '  ' + x.t.name,
      where: x.p.name,
      team: '',
      who: x.t.assignee || x.t.who || '',
      status: x.t.status,
      start: x.t.actualStart || '',
      end: x.t.actualEnd || '',
      due: x.t.due || '',
      pts: 0,
      weight: 0
    });
  });
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}

function renderMyReport() {
  if (!document.getElementById('myTbl')) return;
  const sel = document.getElementById('myWho');
  if (sel && sel.options.length <= 1) {
    const seen = {};
    INSTANCES.forEach(i => {
      if (i.assignee) seen[i.assignee] = i.assigneeId || i.assignee;
    });
    allTasks().forEach(x => {
      if (x.t.assignee) seen[x.t.assignee] = x.t.assigneeId || x.t.assignee;
    });
    const me = window.DV_ME;
    if (me && me.name) seen[me.name] = me.id;
    const names = Object.keys(seen).sort();
    sel.innerHTML = '<option value="">Everyone</option>' + names.map(n => '<option value="' + esc(seen[n]) + '">' + esc(n) + '</option>').join('');
    if (me && me.id && names.length) sel.value = me.id;
  }
  const {from: from, to: to, basis: basis, per: per} = myRange();
  const fEl = document.getElementById('myFrom'), tEl = document.getElementById('myTo');
  if (fEl && !fEl.value) fEl.value = iso(from);
  if (tEl) {
    tEl.value = iso(to);
    tEl.disabled = per !== 'range';
  }
  const basisWord = {
    end: 'finished',
    start: 'started',
    due: 'scheduled'
  }[basis];
  const rows = myRows();
  const whoName = sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : 'everyone';
  setHTML('myWindow', 'Showing work <b>' + esc(basisWord) + '</b> between <b>' + iso(from) + '</b> and <b>' + iso(to) + '</b> for <b>' + esc(whoName) + '</b>.' + (basis === 'end' ? ' Only rows with an actual end date appear — a row marked Done without one ' + 'is invisible here, which is the honest answer rather than a guess.' : ''));
  const done = rows.filter(r => r.status === 'Done');
  const pts = done.reduce((a, r) => a + (r.weight || 0), 0);
  setHTML('myStats', stat(rows.length, 'Records in period', basisWord + ' in this window') + stat(done.length, 'Completed', 'status is Done') + stat(f1(pts), 'Weighted points', 'from completed channel items') + stat(rows.filter(r => r.track === 'Channel').length, 'Channel items', 'site checklist work') + stat(rows.filter(r => r.track === 'Project').length, 'Project steps', 'tools and enablement'));
  if (!rows.length) {
    setHTML('myTbl', '<tbody><tr><td class="hint">Nothing ' + esc(basisWord) + ' in this window. ' + (basis === 'end' ? 'If work was done but no actual end date was recorded, try <b>Scheduled</b> instead.' : 'Try a wider period, or a different date basis.') + '</td></tr></tbody>');
    return;
  }
  let h = '<thead><tr><th style="width:96px">' + esc(basisWord.replace(/^./, c => c.toUpperCase())) + '</th><th style="min-width:240px">What</th><th>Where</th><th>Track</th>' + '<th>Started</th><th>Finished</th><th>Due</th><th>Status</th></tr></thead><tbody>';
  rows.forEach(r => {
    h += '<tr><td>' + esc(r.date) + '</td>' + '<td>' + esc(r.what) + '</td>' + '<td class="hint" style="margin:0">' + esc(r.where) + (r.team ? ' <span class="chip">' + esc(r.team) + '</span>' : '') + '</td>' + '<td><span class="chip">' + r.track + '</span></td>' + '<td>' + esc(r.start || '—') + '</td>' + '<td>' + esc(r.end || '—') + '</td>' + '<td>' + esc(r.due || '—') + '</td>' + '<td>' + esc(r.status) + '</td></tr>';
  });
  setHTML('myTbl', h + '</tbody>');
}

function exportMyReport() {
  const {from: from, to: to, basis: basis} = myRange();
  const sel = document.getElementById('myWho');
  const whoName = sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : 'Everyone';
  const rows = myRows();
  const q = v => '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"';
  const line = a => a.map(q).join(',');
  const basisWord = {
    end: 'Finished (actual end)',
    start: 'Started (actual start)',
    due: 'Scheduled (due date)'
  }[basis];
  const L = [];
  L.push(line([ 'SharePoint Revamp - Personal report' ]));
  L.push(line([ 'Person', whoName, 'Dates mean', basisWord, 'From', iso(from), 'To', iso(to) ]));
  L.push(line([ 'Generated', iso(TODAY) ]));
  L.push('');
  L.push(line([ 'Date', 'Track', 'What', 'Where', 'Team', 'Assignee', 'Actual start', 'Actual end', 'Due', 'Status', 'Weight' ]));
  rows.forEach(r => L.push(line([ r.date, r.track, r.what, r.where, r.team, r.who, r.start, r.end, r.due, r.status, r.weight || '' ])));
  if (!rows.length) L.push(line([ '(nothing in this window)' ]));
  csvPanel('My_report_' + whoName.replace(/[^A-Za-z0-9]+/g, '_') + '_' + iso(from) + '_to_' + iso(to) + '.csv', L.join('\r\n'), rows.length + (rows.length === 1 ? ' entry' : ' entries') + ' for ' + whoName + '.');
}

function ownerPicker(value, attrs) {
  const held = String(value || '').split(',').map(x => x.trim()).filter(Boolean);
  return '<div class="ownbox" ' + (attrs || '') + '>' + ROLES.map(r => '<label><input type="checkbox" value="' + esc(r) + '"' + (held.indexOf(r) >= 0 ? ' checked' : '') + '><span>' + esc(r) + '</span></label>').join('') + '</div>';
}

function readSelect(el) {
  if (!el) return '';
  if (el.classList && el.classList.contains('ownbox')) return Array.from(el.querySelectorAll('input:checked')).map(i => i.value).join(', ');
  if (el.multiple) return Array.from(el.selectedOptions).map(o => o.value || o.text).join(', ');
  return el.value;
}

function csvPanel(filename, text, summary) {
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.innerHTML = '<div class="modal" style="max-width:820px">' + '<h3 style="margin:0 0 6px">Export ready</h3>' + '<div class="hint" style="margin:0 0 14px">' + esc(summary) + '<br>' + '<b>' + esc(filename) + '</b></div>' + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">' + '<button class="b pri" data-dl>Download file</button>' + '<button class="b" data-cp>Copy to clipboard</button>' + '<button class="b" data-cl>Close</button>' + '</div>' + '<div class="hint" style="margin:0 0 8px">If the download does nothing, this app is ' + 'blocking it &mdash; copy instead, and paste straight into Excel.</div>' + '<textarea readonly style="width:100%;height:240px;font-family:ui-monospace,Menlo,Consolas,monospace;' + 'font-size:11.5px;line-height:1.45"></textarea>' + '</div>';
  document.body.appendChild(ov);
  const ta = ov.querySelector('textarea');
  ta.value = text;
  ov.querySelector('[data-dl]').onclick = () => {
    try {
      const blob = new Blob([ '\ufeff' + text ], {
        type: 'text/csv;charset=utf-8;'
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 2e3);
    } catch (e) {
      toast('<b>Download blocked by the host app.</b> Use Copy instead.');
    }
  };
  ov.querySelector('[data-cp]').onclick = () => {
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {}
    if (!ok && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => toast('Copied. Paste into Excel and use Data &rarr; Text to Columns if needed.'), () => toast('Could not copy automatically &mdash; select the text and copy it.'));
      return;
    }
    toast(ok ? 'Copied. Paste into Excel.' : 'Select the text below and copy it.');
  };
  const close = () => {
    ov.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = e => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  ov.querySelector('[data-cl]').onclick = close;
  ov.onclick = e => {
    if (e.target === ov) close();
  };
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', 'Export ready');
  const dl = ov.querySelector('[data-dl]');
  if (dl) dl.focus();
}

const XL = function() {
  const enc = {
    encode(str) {
      if (typeof TextEncoder !== 'undefined') return (new TextEncoder).encode(str);
      const bin = unescape(encodeURIComponent(str)), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
  };
  let CRC = null;
  function crc32(bytes) {
    if (!CRC) {
      CRC = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
        CRC[n] = c >>> 0;
      }
    }
    let c = 4294967295;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ c >>> 8;
    return (c ^ 4294967295) >>> 0;
  }
  function zip(files) {
    const parts = [], central = [];
    let offset = 0;
    files.forEach(f => {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 67324752, true);
      h.setUint16(4, 20, true);
      h.setUint16(6, 2048, true);
      h.setUint16(8, 0, true);
      h.setUint16(10, 0, true);
      h.setUint16(12, 33, true);
      h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true);
      h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true);
      h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 33639248, true);
      c.setUint16(4, 20, true);
      c.setUint16(6, 20, true);
      c.setUint16(8, 2048, true);
      c.setUint16(10, 0, true);
      c.setUint16(12, 0, true);
      c.setUint16(14, 33, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true);
      c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true);
      c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    const csize = central.reduce((a, b) => a + b.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 101010256, true);
    e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true);
    e.setUint32(12, csize, true);
    e.setUint32(16, offset, true);
    const all = parts.concat(central, [ new Uint8Array(e.buffer) ]);
    const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
    let p = 0;
    all.forEach(b => {
      out.set(b, p);
      p += b.length;
    });
    return out;
  }
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const col = n => {
    let s = '';
    n++;
    while (n) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  };
  const serial = d => {
    const [y, m, dd] = String(d).slice(0, 10).split('-').map(Number);
    return (Date.UTC(y, m - 1, dd) - Date.UTC(1899, 11, 30)) / 864e5;
  };
  const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  function sheetXml(cols, rows) {
    const last = col(cols.length - 1);
    let s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + '<cols>' + cols.map((c, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.w || 14) + '" customWidth="1"/>').join('') + '</cols>' + '<sheetData><row r="1">' + cols.map((c, i) => '<c r="' + col(i) + '1" t="inlineStr" s="2"><is><t>' + x(c.h) + '</t></is></c>').join('') + '</row>';
    rows.forEach((r, ri) => {
      const rn = ri + 2;
      s += '<row r="' + rn + '">';
      r.forEach((v, ci) => {
        if (v === null || v === undefined || v === '') return;
        const ref = col(ci) + rn, t = cols[ci].t;
        if (t === 'date' && isDate(v)) s += '<c r="' + ref + '" s="1"><v>' + serial(v) + '</v></c>'; else if (t === 'num' && isFinite(Number(v))) s += '<c r="' + ref + '" s="4"><v>' + Number(v) + '</v></c>'; else s += '<c r="' + ref + '" t="inlineStr" s="' + (t === 'wrap' ? 3 : 4) + '"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
      });
      s += '</row>';
    });
    return s + '</sheetData><autoFilter ref="A1:' + last + (rows.length + 1) + '"/></worksheet>';
  }
  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd-mmm-yyyy"/></numFmts>' + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>' + '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>' + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + '<fill><patternFill patternType="solid"><fgColor rgb="FF0D6B54"/><bgColor indexed="64"/></patternFill></fill></fills>' + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' + '<cellXfs count="5">' + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>' + '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top"/></xf>' + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  function workbook(sheets) {
    const used = new Set;
    const names = sheets.map(sh => {
      let n = String(sh.name || 'Sheet').replace(/[\[\]:*?\/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Sheet';
      let k = 2, base = n;
      while (used.has(n.toLowerCase())) {
        const sfx = ' (' + k++ + ')';
        n = base.slice(0, 31 - sfx.length) + sfx;
      }
      used.add(n.toLowerCase());
      return n;
    });
    const files = [];
    const add = (name, str) => files.push({
      name: name,
      data: enc.encode(str)
    });
    add('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' + '<Default Extension="xml" ContentType="application/xml"/>' + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>');
    add('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' + '</Relationships>');
    add('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' + '<sheets>' + names.map((n, i) => '<sheet name="' + x(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets>' + '<definedNames>' + names.map((n, i) => '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + x(n.replace(/'/g, '\'\'')) + '\'!$A$1:$' + col(sheets[i].cols.length - 1) + '$' + (sheets[i].rows.length + 1) + '</definedName>').join('') + '</definedNames>' + '</workbook>');
    add('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + '</Relationships>');
    add('xl/styles.xml', STYLES);
    sheets.forEach((sh, i) => add('xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(sh.cols, sh.rows)));
    return zip(files);
  }
  return {
    workbook: workbook
  };
}();

const STEP_COLS = [ {
  h: 'Step',
  w: 7
}, {
  h: 'Activity',
  w: 38,
  t: 'wrap'
}, {
  h: 'Sub-activity',
  w: 44,
  t: 'wrap'
}, {
  h: 'Responsible',
  w: 22
}, {
  h: 'Assignee',
  w: 22
}, {
  h: 'Plan start',
  w: 13,
  t: 'date'
}, {
  h: 'Plan end (due)',
  w: 14,
  t: 'date'
}, {
  h: 'Actual start',
  w: 13,
  t: 'date'
}, {
  h: 'Actual end',
  w: 13,
  t: 'date'
}, {
  h: 'Status',
  w: 12
}, {
  h: 'Schedule',
  w: 11
}, {
  h: 'Days late',
  w: 10,
  t: 'num'
}, {
  h: 'Depends on',
  w: 32,
  t: 'wrap'
}, {
  h: 'Blocker / bottleneck',
  w: 36,
  t: 'wrap'
}, {
  h: 'Deliverable',
  w: 34,
  t: 'wrap'
} ];

function stepDaysLate(t) {
  if (!t.due) return '';
  const days = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / DAY);
  if (t.actualEnd) {
    const v = days(t.actualEnd, t.due);
    return v > 0 ? v : '';
  }
  if (t.status === 'Done' || t.status === 'N/A') return '';
  const v = days(iso(TODAY), t.due);
  return v > 0 ? v : '';
}

function stepCells(t) {
  const dep = stepById(t.dependsOnId);
  return [ t.no || t.wbs || '', t.name || '', t.sub || '', t.who || '', t.assignee || '', t.baseStart || '', t.due || '', t.actualStart || '', t.actualEnd || '', t.status || '', taskSched(t), stepDaysLate(t), dep ? (dep.t.no || dep.t.wbs || '') + ' ' + dep.t.name + ' (' + dep.t.status + ')' : '', t.blocker || '', t.deliverable || '' ];
}

function exportProjectsXlsx(onlyId) {
  const projects = PROJECTS.filter(p => p.id !== 'new' && (!onlyId || p.id === onlyId));
  if (!projects.length) {
    toast('There is no project to export.');
    return;
  }
  const ordered = p => p.tasks.filter(t => t.id !== 'new').slice().sort(byStepDate);
  const summary = {
    name: 'Summary',
    cols: [ {
      h: 'No.',
      w: 6
    }, {
      h: 'Project',
      w: 38,
      t: 'wrap'
    }, {
      h: 'Owner',
      w: 28,
      t: 'wrap'
    }, {
      h: 'Steps',
      w: 8,
      t: 'num'
    }, {
      h: 'Done',
      w: 8,
      t: 'num'
    }, {
      h: 'In progress',
      w: 11,
      t: 'num'
    }, {
      h: 'Blocked',
      w: 9,
      t: 'num'
    }, {
      h: 'Overdue',
      w: 9,
      t: 'num'
    }, {
      h: '% done',
      w: 9,
      t: 'num'
    }, {
      h: 'Plan start',
      w: 13,
      t: 'date'
    }, {
      h: 'Plan end',
      w: 13,
      t: 'date'
    }, {
      h: 'Next due step',
      w: 36,
      t: 'wrap'
    }, {
      h: 'Next due date',
      w: 14,
      t: 'date'
    } ],
    rows: projects.map(p => {
      const st = ordered(p), s = projScore(p);
      const starts = st.map(t => t.baseStart || t.due).filter(Boolean).sort();
      const ends = st.map(t => t.due).filter(Boolean).sort();
      const next = st.filter(t => t.status !== 'Done' && t.status !== 'N/A' && t.due).sort((a, b) => a.due < b.due ? -1 : 1)[0];
      return [ p.no || p.code || '', p.name, p.owner || '', s.total, s.done, st.filter(t => t.status === 'In Progress').length, st.filter(t => t.status === 'Blocked').length, st.filter(t => taskSched(t) === 'Overdue').length, Math.round(s.pct * 10) / 10, starts[0] || '', ends[ends.length - 1] || '', next ? (next.no || '') + ' ' + next.name : '', next ? next.due : '' ];
    })
  };
  const allSteps = {
    name: 'All steps',
    cols: [ {
      h: 'Project',
      w: 30,
      t: 'wrap'
    } ].concat(STEP_COLS),
    rows: [].concat(...projects.map(p => ordered(p).map(t => [ (p.no ? p.no + ' ' : '') + p.name ].concat(stepCells(t)))))
  };
  const perProject = projects.map(p => ({
    name: (p.no ? p.no + ' ' : '') + p.name,
    cols: STEP_COLS,
    rows: ordered(p).map(stepCells)
  }));
  const sheets = onlyId ? [ summary ].concat(perProject) : [ summary, allSteps ].concat(perProject);
  const bytes = XL.workbook(sheets);
  const nSteps = projects.reduce((a, p) => a + ordered(p).length, 0);
  const slug = onlyId ? projects[0].name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) : 'All_projects';
  const filename = 'Project_schedule_' + slug + '_' + iso(TODAY) + '.xlsx';
  try {
    const blob = new Blob([ bytes ], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 4e3);
    toast('<b>' + esc(filename) + '</b> downloaded &mdash; ' + projects.length + ' project' + (projects.length === 1 ? '' : 's') + ', ' + nSteps + ' steps, ' + sheets.length + ' sheets.');
  } catch (e) {
    toast('<b>The download was blocked by the host app.</b> ' + esc(String(e.message || e)));
  }
  return bytes;
}

function exportWeekly() {
  const q = v => '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"';
  const row = a => a.map(q).join(',');
  const L = [];
  const today = iso(TODAY);
  const horizon = iso(new Date(TODAY.getTime() + 7 * DAY));
  const _w = weekBounds(WKC.week), lim = _w.to, flo = _w.rolling ? null : _w.from;
  L.push(row([ 'SharePoint Revamp - Weekly report' ]));
  L.push(row([ 'Report date', today, 'Window', _w.label, iso(flo || TODAY), iso(lim) ]));
  const sc = score(scopedRows());
  const tk = allTasks().filter(x => x.t.status !== 'N/A');
  L.push(row([ 'Channels/sites development', f1(sc.pct) + '%', f1(sc.earned) + ' of ' + f1(sc.applicable) + ' pts' ]));
  L.push(row([ 'Projects/tools', tk.length ? f1(tk.filter(x => x.t.status === 'Done').length / tk.length * 100) + '%' : '-', tk.filter(x => x.t.status === 'Done').length + ' of ' + tk.length + ' steps' ]));
  L.push('');
  const OPEN = st => st !== 'Done' && st !== 'N/A' && st !== 'Out of scope';
  const del = weekDelivered(_w);
  L.push(row([ 'SECTION 1 - DELIVERED (' + del.win.label + ', ' + del.win.from + ' to ' + del.win.to + ')' ]));
  L.push(row([ 'Finished', 'Track', 'Activity', 'Deliverable', 'Where', 'Owner', 'Owner title' ]));
  del.rows.forEach(x => L.push(row([ x.when, x.track, x.name, x.deliverable, x.where, x.who, x.role ])));
  if (!del.rows.length) L.push(row([ '(nothing marked finished in this window)' ]));
  L.push('');
  L.push(row([ 'SECTION 2 - COMMITTED IN THE WINDOW' ]));
  L.push(row([ 'Due', 'Schedule', 'Track', 'Activity', 'Deliverable', 'Where', 'Owner', 'Owner title', 'Status now', 'Status at window start', 'Blocker / remarks' ]));
  const wk = weekCommitments(_w);
  wk.forEach(x => L.push(row([ x.due, x.when, x.track, x.name, x.deliverable, x.where, x.who, x.role, x.status, x.was || x.status, x.remarks ])));
  if (!wk.length) L.push(row([ '(nothing due in this window)' ]));
  L.push('');
  const blk = weekBlockers(), bot = bottlenecks(blk);
  L.push(row([ 'SECTION 3 - BLOCKERS AND BOTTLENECKS (all open, any due date)' ]));
  if (bot.length) {
    L.push(row([ 'Bottleneck', 'Items held' ]));
    bot.forEach(e => L.push(row([ e.text, e.n ])));
    L.push('');
  }
  L.push(row([ 'Kind', 'Blocker', 'Track', 'Activity', 'Deliverable', 'Where', 'Owner', 'Owner title', 'Status', 'Due' ]));
  blk.forEach(b => L.push(row([ b.kind, b.text || '(no reason recorded)', b.track, b.name, b.deliverable, b.where, b.who, b.role, b.status, b.due ])));
  if (!blk.length) L.push(row([ '(nothing open is blocked or waiting)' ]));
  L.push('');
  L.push(row([ 'SECTION 4 - NEEDS ATTENTION' ]));
  L.push(row([ 'Cluster', 'Team', 'Channel', 'Item', 'Points', 'Assignee', 'Due', 'Status', 'Flag' ]));
  const risk = scopedRows().filter(r => schedule(r.i) === 'Overdue' || r.i.status === 'Blocked' || !r.i.assignee).filter(r => OPEN(r.i.status)).sort((a, b) => b.m.weight - a.m.weight);
  risk.forEach(({i: i, m: m}) => {
    const ch = chOf(i.chId), tm = ch ? byId(TEAMS, ch.teamId) : null, cl = ch ? byId(CLUSTERS, ch.clusterId) : null;
    L.push(row([ cl ? cl.name : '', tm ? tm.name : '', ch ? ch.name : '', m.name, f1(m.weight), i.assignee || '(unassigned)', i.due || '', i.status, i.status === 'Blocked' ? 'Blocked' : schedule(i) === 'Overdue' ? 'Overdue' : 'Unassigned' ]));
  });
  if (!risk.length) L.push(row([ '(nothing overdue, blocked or unassigned)' ]));
  L.push('');
  L.push(row([ 'SECTION 5 - SNAPSHOT TREND' ]));
  L.push(row([ 'Snapshot date', 'Scope', 'Scope ref', 'Percent', 'Earned', 'Applicable', 'Channels in scope', 'Active items', 'Note' ]));
  const snaps = (typeof SNAPSHOTS !== 'undefined' ? SNAPSHOTS : []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
  snaps.forEach(x => L.push(row([ x.date, x.scope || '', x.ref || '', x.pct, x.earned, x.applicable, x.channels, x.items, x.note || '' ])));
  if (!snaps.length) L.push(row([ '(no snapshots yet - these are written weekly by a scheduled flow)' ]));
  csvPanel('Weekly_report_' + today + '.csv', L.join('\r\n'), del.rows.length + ' delivered, ' + wk.length + ' committed, ' + blk.length + ' blockers (' + bot.length + ' bottleneck' + (bot.length === 1 ? '' : 's') + '), ' + risk.length + ' needing attention, ' + snaps.length + ' snapshot entries.');
}

const DAYMS = 24 * 3600 * 1e3;

function mondayKey(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - (x.getDay() + 6) % 7);
  return iso(x);
}

function weekLabel(k) {
  if (!k) return '—';
  const d = new Date(k + 'T00:00:00'), e = new Date(d.getTime() + 6 * DAYMS);
  return d.getDate() + ' ' + d.toLocaleString('en-GB', {
    month: 'short'
  }) + '–' + e.getDate() + ' ' + e.toLocaleString('en-GB', {
    month: 'short'
  });
}

const WKC = {
  week: {
    win: null,
    mode: null,
    st: '',
    blk: '',
    blkT: '',
    pre: 'w',
    ids: {
      pick: 'weekPick',
      filter: 'weekFilter',
      tbl: 'weekTbl'
    }
  },
  ov: {
    win: null,
    mode: null,
    st: '',
    blk: '',
    blkT: '',
    pre: 'ovw',
    persist: 'trk_tracker_overview_filters',
    ids: {
      pick: 'ovWkPick',
      filter: 'ovWkFilter',
      tbl: 'ovWkTbl'
    }
  }
};

(function() {
  try {
    const o = JSON.parse(localStorage.getItem(WKC.ov.persist) || 'null');
    if (o && typeof o === 'object') [ 'win', 'mode', 'st', 'blk', 'blkT' ].forEach(k => {
      if (o[k] !== undefined) WKC.ov[k] = o[k];
    });
  } catch (e) {}
})();

function wkSave(c) {
  if (!c.persist) return;
  try {
    localStorage.setItem(c.persist, JSON.stringify({
      win: c.win,
      mode: c.mode,
      st: c.st,
      blk: c.blk,
      blkT: c.blkT
    }));
  } catch (e) {}
}

function wkRedraw(c) {
  wkSave(c);
  if (c === WKC.ov) renderOvWeek(); else refresh();
}

function weekBounds(c) {
  const weekWin = (c || WKC.week).win;
  if (weekWin) return {
    from: new Date(weekWin.from + 'T00:00:00'),
    to: new Date(weekWin.to + 'T00:00:00'),
    ranges: weekWin.ranges || null,
    label: weekWin.label,
    rolling: false
  };
  return {
    from: TODAY,
    to: new Date(TODAY.getTime() + 7 * DAY),
    ranges: null,
    label: 'the next seven days',
    rolling: true
  };
}

function inWeekWindow(win, d) {
  if (!d) return false;
  if (win.ranges && win.ranges.length) return win.ranges.some(r => d >= r.from && d <= r.to);
  return d >= iso(win.from) && d <= iso(win.to);
}

function monthsInPlay() {
  const set = new Set;
  const add = d => {
    if (d) set.add(String(d).slice(0, 7));
  };
  INSTANCES.forEach(i => {
    add(i.due);
    add(i.start);
  });
  allTasks().forEach(x => add(x.t.due));
  add(iso(TODAY));
  return [ ...set ].sort();
}

function weeksOfMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1), last = new Date(y, m, 0);
  const cur = new Date(first);
  cur.setDate(cur.getDate() - (cur.getDay() + 6) % 7);
  const out = [];
  while (cur <= last) {
    const end = new Date(cur);
    end.setDate(end.getDate() + 6);
    out.push({
      from: iso(cur),
      to: iso(end),
      label: cur.getDate() + ' ' + cur.toLocaleString('en-GB', {
        month: 'short'
      }) + ' – ' + end.getDate() + ' ' + end.toLocaleString('en-GB', {
        month: 'short'
      })
    });
    cur.setDate(cur.getDate() + 7);
  }
  return out;
}

function weekMode(c) {
  const weekWin = c.win;
  if (!weekWin) return 'next7';
  if (weekWin.custom) return 'custom';
  if (weekWin.ranges && weekWin.ranges.length) return 'weeks';
  return c.mode === 'weeks' ? 'weeks' : 'month';
}

function renderWeekPicker(c) {
  c = c || WKC.week;
  const host = document.getElementById(c.ids.pick);
  if (!host) return;
  const mode = weekMode(c);
  const weekWin = c.win, P = c.pre;
  const months = monthsInPlay();
  const curM = weekWin ? weekWin.month || weekWin.from.slice(0, 7) : iso(TODAY).slice(0, 7);
  if (months.indexOf(curM) < 0) {
    months.push(curM);
    months.sort();
  }
  const cur = weekBounds(c);
  const weeks = weeksOfMonth(curM);
  const ticked = new Set((weekWin && weekWin.ranges || []).map(r => r.from));
  const nm = ym => {
    const [y, m] = ym.split('-');
    return new Date(+y, +m - 1, 1).toLocaleString('en-GB', {
      month: 'long',
      year: 'numeric'
    });
  };
  const pretty = d => {
    const x = new Date(d + 'T00:00:00');
    return x.getDate() + ' ' + x.toLocaleString('en-GB', {
      month: 'short'
    }) + ' ' + x.getFullYear();
  };
  const wholeMonth = ym => ({
    month: ym,
    from: ym + '-01',
    to: iso(new Date(+ym.split('-')[0], +ym.split('-')[1], 0)),
    ranges: null,
    label: nm(ym)
  });
  const tab = (k, label, id) => '<button type="button" data-wmode="' + k + '"' + (id ? ' id="' + id + '"' : '') + ' aria-pressed="' + (mode === k) + '">' + label + '</button>';
  const monthSel = '<select id="' + P + 'Month" aria-label="Month">' + months.map(x => '<option value="' + x + '"' + (x === curM ? ' selected' : '') + '>' + esc(nm(x)) + '</option>').join('') + '</select>';
  let ctl = '';
  if (mode === 'next7') ctl = '<span class="wpk-note">Due from today to <b>' + esc(pretty(iso(cur.to))) + '</b>, and what was finished in the last seven days.</span>'; else if (mode === 'month') ctl = monthSel; else if (mode === 'weeks') ctl = monthSel + '<div class="wkchips" role="group" aria-label="Weeks">' + weeks.map(w => '<label class="wkchip' + (ticked.has(w.from) ? ' on' : '') + '">' + '<input type="checkbox" data-wk="' + w.from + '|' + w.to + '"' + (ticked.has(w.from) ? ' checked' : '') + '> ' + esc(w.label) + '</label>').join('') + '</div>'; else ctl = '<div class="wkcal-in"><input type="date" id="' + P + 'From" aria-label="From" value="' + iso(cur.from) + '">' + '<span aria-hidden="true">&rarr;</span><input type="date" id="' + P + 'To" aria-label="To" value="' + iso(cur.to) + '"></div>';
  host.innerHTML = '<div class="wpk-top"><span class="wpk-lbl">Period</span>' + '<span class="seg" role="group" aria-label="Period">' + tab('next7', 'Next 7 days', P + 'Reset') + tab('weeks', 'By week') + tab('month', 'By month') + tab('custom', 'Custom dates') + '</span></div>' + '<div class="wpk-ctl">' + ctl + '</div>' + '<div class="hint wpk-show">Showing <b>' + esc(cur.label) + '</b>' + (mode === 'weeks' && !ticked.size ? ' &mdash; tick one or more weeks to narrow it' : '') + (c === WKC.week ? ' &middot; the export follows this period.' : '.') + '</div>';
  host.querySelectorAll('[data-wmode]').forEach(b => b.onclick = () => {
    const k = b.dataset.wmode;
    c.mode = k;
    if (k === 'next7') c.win = null; else if (k === 'month') c.win = wholeMonth(curM); else if (k === 'weeks') {
      const wk = weeksOfMonth(curM), t = iso(TODAY);
      const w = wk.find(x => t >= x.from && t <= x.to) || wk[0];
      c.win = {
        month: curM,
        from: w.from,
        to: w.to,
        ranges: [ w ],
        label: 'the week of ' + w.label
      };
    } else {
      const f = iso(cur.from), t = iso(cur.to);
      c.win = {
        month: f.slice(0, 7),
        from: f,
        to: t,
        ranges: null,
        custom: true,
        label: f === t ? pretty(f) : pretty(f) + ' – ' + pretty(t)
      };
    }
    wkRedraw(c);
  });
  const mo = document.getElementById(P + 'Month');
  if (mo) mo.onchange = () => {
    c.win = wholeMonth(mo.value);
    wkRedraw(c);
  };
  host.querySelectorAll('[data-wk]').forEach(cb => cb.onchange = () => {
    const picked = [ ...host.querySelectorAll('[data-wk]:checked') ].map(x => {
      const [from, to] = x.dataset.wk.split('|');
      const w = weeks.find(y => y.from === from);
      return {
        from: from,
        to: to,
        label: w ? w.label : from
      };
    }).sort((p, q) => p.from < q.from ? -1 : 1);
    c.mode = 'weeks';
    if (!picked.length) {
      c.win = wholeMonth(mo.value);
      wkRedraw(c);
      return;
    }
    c.win = {
      month: mo.value,
      from: picked[0].from,
      to: picked[picked.length - 1].to,
      ranges: picked,
      label: picked.length === 1 ? 'the week of ' + picked[0].label : picked.length + ' weeks: ' + picked.map(p => p.label).join(', ')
    };
    wkRedraw(c);
  });
  const fIn = document.getElementById(P + 'From'), tIn = document.getElementById(P + 'To');
  const custom = () => {
    let x = fIn.value, y = tIn.value;
    if (!x || !y) return;
    if (y < x) {
      const t = x;
      x = y;
      y = t;
    }
    c.mode = 'custom';
    c.win = {
      month: x.slice(0, 7),
      from: x,
      to: y,
      ranges: null,
      custom: true,
      label: x === y ? pretty(x) : pretty(x) + ' – ' + pretty(y)
    };
    wkRedraw(c);
  };
  if (fIn) fIn.onchange = custom;
  if (tIn) tIn.onchange = custom;
}

let _WAS = null, _WAS_KEY = '';

function buildStatusAtStart(fromDate) {
  const from = +fromDate;
  const key = (window.DATA_GEN || 0) + '|' + LOG.length + '|' + from;
  if (_WAS && _WAS_KEY === key) return _WAS;
  const m = new Map;
  for (let k = 0; k < LOG.length; k++) {
    const l = LOG[k];
    if (!l.ref || l.field !== 'status' || !l.at) continue;
    if (+new Date(l.at) < from) continue;
    const prev = m.get(l.ref);
    if (!prev || l.at < prev.at) m.set(l.ref, l);
  }
  _WAS = m;
  _WAS_KEY = key;
  return m;
}

function statusAtStart(ref, fromDate) {
  if (!ref) return null;
  const hit = buildStatusAtStart(fromDate).get(ref);
  return hit ? hit.old || null : null;
}

const STATUS_RANK = {
  'Not Started': 0,
  Blocked: 1,
  'In Progress': 2,
  Done: 3
};

function movementCell(was, now) {
  if (!was || was === now) return '<span class="hint" style="margin:0">no change</span>';
  const a = STATUS_RANK[was], b = STATUS_RANK[now];
  const dir = a === undefined || b === undefined ? 'n' : b > a ? 'g' : b < a ? 'r' : 'a';
  return '<span class="fdold">' + esc(was) + '</span>' + '<span class="fdarrow">&rarr;</span>' + '<span class="pill ' + dir + '">' + esc(now) + '</span>';
}

function weekRow(kind, o) {
  const dayOf = d => d ? new Date(d + 'T00:00:00') : null;
  const due = o.due, d = dayOf(due);
  const days = d ? Math.round((d - TODAY) / DAY) : null;
  return Object.assign({
    due: due,
    overdue: d ? d < TODAY : false,
    when: days === null ? '' : days < 0 ? -days + (days === -1 ? ' day late' : ' days late') : days === 0 ? 'due today' : 'in ' + days + (days === 1 ? ' day' : ' days'),
    track: kind
  }, o);
}

function stepRemarks(t) {
  const out = [];
  const b = (t.blocker || '').trim() || stepBlocker(t);
  if (b) out.push(b);
  const w = waitingOn(t);
  if (w) out.push('Waits for ' + w.t.name + ' (' + w.t.status + ')');
  return out.join(' · ');
}

function stepBlocker(t) {
  const m = String(t.sub || '').match(/^\s*Blocked by:\s*(.+)$/im);
  return m ? m[1].trim() : '';
}

let _DONEAT = null, _DONEAT_N = -1;

function doneDates() {
  const _k = (window.DATA_GEN || 0) + '|' + LOG.length;
  if (_DONEAT && _DONEAT_N === _k) return _DONEAT;
  const m = new Map;
  for (let k = 0; k < LOG.length; k++) {
    const l = LOG[k];
    if (l.field !== 'status' || l.now !== 'Done' || !l.ref || !l.at) continue;
    const day = String(l.day || l.at).slice(0, 10);
    const prev = m.get(l.ref);
    if (!prev || day > prev) m.set(l.ref, day);
  }
  _DONEAT = m;
  _DONEAT_N = _k;
  return m;
}

function weekCommitments(win) {
  const OPEN = st => st !== 'Done' && st !== 'N/A' && st !== 'Out of scope';
  const inWin = due => win.rolling ? due <= iso(win.to) : inWeekWindow(win, due);
  const out = [];
  scopedRows().forEach(r => {
    if (!OPEN(r.i.status) || !r.i.due || !inWin(r.i.due)) return;
    const ch = chOf(r.i.chId), tm = ch ? byId(TEAMS, ch.teamId) : null;
    out.push(weekRow('Channel', {
      due: r.i.due,
      no: r.m.no || r.m.wbs,
      name: r.m.name,
      deliverable: r.m.deliverable || '',
      where: (ch ? ch.name : '?') + (tm ? ' ‹ ' + tm.name : ''),
      chan: ch ? ch.name : '?',
      team: tm ? tm.name : '',
      itemId: r.m.id,
      who: r.i.assignee || '',
      role: r.m.role || '',
      status: r.i.status,
      stored: r.i.statusStored || r.i.status,
      remarks: r.i.remarks || '',
      pts: r.m.weight,
      was: statusAtStart(r.i.id, win.from || new Date(0))
    }));
  });
  allTasks().forEach(x => {
    if (!OPEN(x.t.status) || !x.t.due || !inWin(x.t.due)) return;
    out.push(weekRow(isOthersProject(x.p) ? 'Others' : 'Project', {
      due: x.t.due,
      no: x.t.no || x.t.wbs,
      name: x.t.name,
      deliverable: x.t.deliverable || '',
      where: x.p.name,
      proj: x.p.name,
      who: x.t.assignee || '',
      role: x.t.who || '',
      status: x.t.status,
      stored: x.t.statusStored || x.t.status,
      remarks: stepRemarks(x.t),
      pts: null,
      was: statusAtStart(x.t.id, win.from || new Date(0))
    }));
  });
  return out.sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
}

function weekBlockers() {
  const OPEN = st => st !== 'Done' && st !== 'N/A' && st !== 'Out of scope';
  const out = [];
  scopedRows().forEach(r => {
    const i = r.i, text = (i.remarks || '').trim();
    if (!OPEN(i.status) || i.status !== 'Blocked' && !text) return;
    const ch = chOf(i.chId), tm = ch ? byId(TEAMS, ch.teamId) : null;
    out.push({
      kind: i.status === 'Blocked' ? 'Blocked' : 'Note',
      text: text,
      track: 'Channel',
      no: r.m.no || r.m.wbs,
      name: r.m.name,
      deliverable: r.m.deliverable || '',
      where: (ch ? ch.name : '?') + (tm ? ' ‹ ' + tm.name : ''),
      who: i.assignee || '',
      role: r.m.role || '',
      status: i.status,
      due: i.due || ''
    });
  });
  allTasks().forEach(x => {
    const t = x.t;
    if (!OPEN(t.status)) return;
    const text = (t.blocker || '').trim() || stepBlocker(t);
    const w = waitingOn(t);
    if (t.status !== 'Blocked' && !text && !w) return;
    const parts = [];
    if (text) parts.push(text);
    if (w) parts.push('Waits for ' + w.t.name + ' (' + w.t.status + ')');
    out.push({
      kind: t.status === 'Blocked' ? 'Blocked' : w ? 'Waiting' : 'Note',
      text: parts.join(' · '),
      blockerKey: text || (w ? 'Waits for ' + w.t.name : ''),
      track: isOthersProject(x.p) ? 'Others' : 'Project',
      no: t.no || t.wbs,
      name: t.name,
      deliverable: t.deliverable || '',
      where: x.p.name,
      who: t.assignee || '',
      role: t.who || '',
      status: t.status,
      due: t.due || ''
    });
  });
  const rank = {
    Blocked: 0,
    Waiting: 1,
    Note: 2
  };
  return out.sort((a, b) => {
    const r = rank[a.kind] - rank[b.kind];
    if (r) return r;
    const da = a.due || '9999-12-31', db = b.due || '9999-12-31';
    return da < db ? -1 : da > db ? 1 : 0;
  });
}

function bottlenecks(list) {
  const m = new Map;
  list.forEach(b => {
    const key = (b.blockerKey || b.text || '').trim();
    if (!key) return;
    const k = key.toLowerCase();
    const e = m.get(k) || {
      text: key,
      n: 0,
      tracks: new Set
    };
    e.n++;
    e.tracks.add(b.track);
    m.set(k, e);
  });
  return [ ...m.values() ].filter(e => e.n > 1).sort((a, b) => b.n - a.n);
}

function statusMismatches() {
  const rows = scopedRows().filter(r => r.i.statusStored && r.i.statusStored !== r.i.status).map(r => ({
    kind: 'row',
    obj: r.i,
    name: r.m.name,
    where: (chOf(r.i.chId) || {}).name || '?',
    from: r.i.statusStored,
    to: r.i.status
  }));
  const steps = allTasks().filter(x => x.t.statusStored && x.t.statusStored !== x.t.status).map(x => ({
    kind: 'step',
    obj: x.t,
    name: x.t.name,
    where: x.p.name,
    from: x.t.statusStored,
    to: x.t.status
  }));
  return rows.concat(steps);
}

function renderStatusFix() {
  const host = document.getElementById('statusFix');
  if (!host) return;
  const list = statusMismatches();
  if (!list.length) {
    host.innerHTML = '';
    host.hidden = true;
    return;
  }
  host.hidden = false;
  const by = {};
  list.forEach(x => {
    const k = x.from + ' → ' + x.to;
    by[k] = (by[k] || 0) + 1;
  });
  host.innerHTML = '<div class="fixbox"><b>' + list.length + ' item' + (list.length === 1 ? '' : 's') + ' had a saved status that disagreed with the progress recorded on them.</b> They are shown ' + 'corrected on every screen already; saving makes Dataverse agree too.' + '<div class="wk-sub" style="margin-top:6px">' + Object.keys(by).map(k => esc(k) + ': ' + by[k]).join(' &middot; ') + '</div>' + '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:600">Show them</summary><ul style="margin:6px 0 0;padding-left:18px">' + list.slice(0, 200).map(x => '<li>' + esc(x.name) + ' <span class="wk-sub" style="display:inline">&mdash; ' + esc(x.where) + ': ' + esc(x.from) + ' &rarr; <b>' + esc(x.to) + '</b></span></li>').join('') + (list.length > 200 ? '<li class="wk-sub">and ' + (list.length - 200) + ' more</li>' : '') + '</ul></details>' + '<div style="margin-top:9px"><button class="b" id="btnFixStatus">Save the corrected status for ' + list.length + ' item' + (list.length === 1 ? '' : 's') + '</button></div></div>';
  document.getElementById('btnFixStatus').onclick = () => {
    const todo = statusMismatches();
    confirmAction({
      title: 'Save ' + todo.length + ' corrected statuses?',
      intro: 'Each of these has an actual date or a % done that its saved status contradicts. ' + 'Only the <b>status</b> is written; dates, % done, owners and notes stay exactly as they are.',
      impact: [ {
        label: 'Channel activities',
        before: '-',
        after: todo.filter(x => x.kind === 'row').length
      }, {
        label: 'Project steps',
        before: '-',
        after: todo.filter(x => x.kind === 'step').length
      }, {
        label: 'Figures on screen',
        before: 'already corrected',
        after: 'unchanged'
      } ],
      confirmLabel: 'Save ' + todo.length + ' statuses',
      reversible: false,
      onConfirm() {
        let n = 0;
        const q = todo.slice();
        const next = () => {
          const x = q.shift();
          if (!x) return Promise.resolve();
          const p = x.kind === 'row' ? window.dvSave && window.dvSave(x.obj, 'status') : window.dvSaveTask && window.dvSaveTask(x.obj, 'status');
          return Promise.resolve(p).then(() => {
            n++;
          }, () => {}).then(next);
        };
        Promise.all([ next(), next(), next(), next() ]).then(() => {
          toast('<b>' + n + '</b> statuses saved to match their recorded progress.');
          refresh();
        });
      }
    });
  };
}

function renderBlockers(p) {
  const id = k => p ? p + k.charAt(0).toUpperCase() + k.slice(1) : k;
  if (!document.getElementById(id('blkTbl'))) return;
  const c = p === 'ov' ? WKC.ov : WKC.week;
  const all = weekBlockers();
  const top = bottlenecks(all);
  const nB = all.filter(b => b.kind === 'Blocked').length;
  const nW = all.filter(b => b.kind === 'Waiting').length;
  const noText = all.filter(b => b.kind === 'Blocked' && !b.text).length;
  setHTML(id('blkStats'), stat(nB, 'Blocked', nB ? 'marked Blocked' : 'nothing blocked') + stat(nW, 'Waiting on a step', nW ? 'dependency still open' : 'no open dependencies') + stat(top.length, 'Bottlenecks', top.length ? 'one blocker, several items' : 'none shared') + stat(noText, 'Blocked with no reason', noText ? 'add the reason on the item' : 'every block explained'));
  setHTML(id('blkTop'), top.length ? '<div class="blk-top"><b>Bottlenecks</b> &mdash; clearing one of these releases several items at once:' + '<ol>' + top.slice(0, 8).map(e => '<li><b>' + esc(e.text) + '</b> <span class="pill r">holds ' + e.n + ' items</span> <span class="wk-sub" style="display:inline">' + [ ...e.tracks ].join(' and ') + '</span></li>').join('') + '</ol></div>' : '');
  const KIND = {
    '': [ 'All', () => true ],
    Blocked: [ 'Blocked', b => b.kind === 'Blocked' ],
    Waiting: [ 'Waiting on a step', b => b.kind === 'Waiting' ],
    Note: [ 'Has a note', b => b.kind === 'Note' ]
  };
  const TRACK = {
    '': [ 'All tracks', () => true ],
    chan: [ 'Channels', b => b.track === 'Channel' ],
    proj: [ 'Projects &amp; tools', b => b.track !== 'Channel' ]
  };
  if (!KIND[c.blk]) c.blk = '';
  if (!TRACK[c.blkT]) c.blkT = '';
  const btn = (attr, k, label, on, n) => '<button type="button" ' + attr + '="' + k + '" aria-pressed="' + on + '"' + (n || on ? '' : ' disabled') + '>' + label + ' <b>' + n + '</b></button>';
  setHTML(id('blkFilter'), '<span>Show</span>' + Object.keys(KIND).map(k => btn('data-blkk', k, KIND[k][0], c.blk === k, all.filter(b => KIND[k][1](b) && TRACK[c.blkT][1](b)).length)).join('') + '<i class="sep"></i>' + Object.keys(TRACK).map(k => btn('data-blkt', k, TRACK[k][0], c.blkT === k, all.filter(b => TRACK[k][1](b) && KIND[c.blk][1](b)).length)).join(''));
  const fh = document.getElementById(id('blkFilter'));
  if (fh) {
    const again = () => {
      wkSave(c);
      renderBlockers(p);
    };
    fh.querySelectorAll('[data-blkk]').forEach(b => b.onclick = () => {
      c.blk = b.dataset.blkk;
      again();
    });
    fh.querySelectorAll('[data-blkt]').forEach(b => b.onclick = () => {
      c.blkT = b.dataset.blkt;
      again();
    });
  }
  const list = all.filter(b => KIND[c.blk][1](b) && TRACK[c.blkT][1](b));
  if (!list.length) {
    setHTML(id('blkTbl'), '<tbody><tr><td class="hint">' + (all.length ? 'Nothing matches this filter.' : 'Nothing open is blocked, waiting or carrying a blocker note.') + '</td></tr></tbody>');
    return;
  }
  const pill = k => k === 'Blocked' ? 'r' : k === 'Waiting' ? 'a' : 'n';
  let h = '<thead><tr><th style="width:30%">Blocker</th><th>Item</th><th style="width:20%">Where</th>' + '<th style="width:15%">Owner</th><th style="width:118px">Status</th></tr></thead><tbody>';
  list.forEach(b => {
    h += '<tr><td><span class="pill ' + pill(b.kind) + '">' + b.kind + '</span>' + '<div class="blk-text">' + (b.text ? esc(b.text) : '<span class="wk-none">no reason recorded</span>') + '</div></td>' + '<td>' + weekWhatCell(b) + '</td>' + '<td>' + esc(b.where) + '<div class="wk-sub"><span class="chip">' + b.track + '</span></div></td>' + '<td>' + weekWhoCell(b) + '</td>' + '<td><span class="pill ' + statusPillClass(b.status) + '">' + esc(b.status) + '</span>' + '<div class="wk-sub">' + (b.due ? 'due ' + esc(b.due) : 'no due date') + '</div></td></tr>';
  });
  setHTML(id('blkTbl'), h + '</tbody>');
}

function deliveredWindow(win) {
  if (!win.rolling) return {
    from: iso(win.from),
    to: iso(win.to),
    label: win.label,
    ranges: win.ranges
  };
  const f = new Date(TODAY.getTime() - 7 * DAY);
  return {
    from: iso(f),
    to: iso(TODAY),
    label: 'the last seven days'
  };
}

function weekDelivered(win) {
  const w = deliveredWindow(win), done = doneDates(), out = [];
  const inW = d => !!d && (w.ranges && w.ranges.length ? w.ranges.some(r => d >= r.from && d <= r.to) : d >= w.from && d <= w.to);
  scopedRows().forEach(r => {
    if (r.i.status !== 'Done') return;
    const when = inW(r.i.actualEnd) ? r.i.actualEnd : inW(done.get(r.i.id)) ? done.get(r.i.id) : null;
    if (!when) return;
    const ch = chOf(r.i.chId), tm = ch ? byId(TEAMS, ch.teamId) : null;
    out.push({
      when: when,
      track: 'Channel',
      no: r.m.no || r.m.wbs,
      name: r.m.name,
      deliverable: r.m.deliverable || '',
      where: (ch ? ch.name : '?') + (tm ? ' ‹ ' + tm.name : ''),
      chan: ch ? ch.name : '?',
      team: tm ? tm.name : '',
      itemId: r.m.id,
      status: 'Done',
      who: r.i.assignee || '',
      role: r.m.role || '',
      pts: r.m.weight
    });
  });
  allTasks().forEach(x => {
    if (x.t.status !== 'Done') return;
    const when = inW(x.t.actualEnd) ? x.t.actualEnd : inW(done.get(x.t.id)) ? done.get(x.t.id) : null;
    if (!when) return;
    out.push({
      when: when,
      track: isOthersProject(x.p) ? 'Others' : 'Project',
      no: x.t.no || x.t.wbs,
      name: x.t.name,
      deliverable: x.t.deliverable || '',
      where: x.p.name,
      proj: x.p.name,
      status: 'Done',
      who: x.t.assignee || '',
      role: x.t.who || '',
      pts: null
    });
  });
  return {
    rows: out.sort((a, b) => a.when > b.when ? -1 : a.when < b.when ? 1 : 0),
    win: w
  };
}

function weekWhatCell(x) {
  return '<div class="wk-what"><b>' + esc(x.name) + '</b></div>' + (x.deliverable ? '<div class="wk-sub">Delivers: ' + esc(x.deliverable) + '</div>' : '') + (x.remarks ? '<div class="wk-flag">&#9888; ' + esc(x.remarks) + '</div>' : '');
}

function weekWhoCell(x) {
  return (x.who ? esc(x.who) : '<span class="wk-none">unassigned</span>') + (x.role ? '<div class="wk-sub">' + esc(x.role) + '</div>' : '');
}

function renderWeekAhead() {
  if (!document.getElementById('weekTbl')) return;
  renderWeekPicker(WKC.week);
  const win = weekBounds(WKC.week);
  const items = weekCommitments(win);
  const del = weekDelivered(win);
  const late = items.filter(x => x.overdue), soon = items.filter(x => !x.overdue);
  const blocked = items.filter(x => x.status === 'Blocked').length;
  const unassigned = items.filter(x => !x.who).length;
  const moved = items.filter(x => x.was && x.was !== x.status).length;
  setHTML('weekStats', '');
  renderWeekSummary(win, items, del);
  renderWeekTable(WKC.week, win, items, del);
}

function renderOvWeek() {
  if (!document.getElementById('ovWkTbl')) return;
  const c = WKC.ov;
  renderWeekPicker(c);
  const win = weekBounds(c);
  renderWeekTable(c, win, weekCommitments(win), weekDelivered(win));
  renderBlockers('ov');
}

function renderWeekTable(c, win, items, del) {
  const rows = del.rows.map(x => ({
    kind: 'done',
    status: 'Done',
    date: x.when,
    x: x
  })).concat(items.map(x => ({
    kind: 'due',
    status: x.status,
    date: x.due,
    x: x
  })));
  const F = {
    '': {
      label: 'All',
      test: () => true
    },
    Delivered: {
      label: 'Delivered',
      test: r => r.kind === 'done'
    },
    Due: {
      label: 'All due',
      test: r => r.kind === 'due'
    },
    'Not Started': {
      label: 'Not Started',
      test: r => r.kind === 'due' && r.status === 'Not Started'
    },
    'In Progress': {
      label: 'In Progress',
      test: r => r.kind === 'due' && r.status === 'In Progress'
    },
    Blocked: {
      label: 'Blocked',
      test: r => r.kind === 'due' && r.status === 'Blocked'
    },
    Late: {
      label: 'Past due',
      test: r => r.kind === 'due' && r.x.overdue
    }
  };
  if (!F[c.st]) c.st = '';
  const chip = k => {
    const n = rows.filter(F[k].test).length;
    return '<button type="button" data-wkst="' + esc(k) + '" aria-pressed="' + (c.st === k) + '"' + (n || c.st === k ? '' : ' disabled') + '>' + F[k].label + ' <b>' + n + '</b></button>';
  };
  setHTML(c.ids.filter, '<span>Show</span>' + chip('') + chip('Delivered') + chip('Due') + '<i class="sep"></i>' + chip('Not Started') + chip('In Progress') + chip('Blocked') + chip('Late'));
  const fb = document.getElementById(c.ids.filter);
  if (fb) fb.querySelectorAll('[data-wkst]').forEach(bt => bt.onclick = () => {
    c.st = bt.dataset.wkst;
    wkSave(c);
    if (c === WKC.ov) renderOvWeek(); else renderWeekAhead();
  });
  const shown = rows.filter(F[c.st].test);
  if (!shown.length) {
    setHTML(c.ids.tbl, '<tbody><tr><td class="hint">' + (rows.length ? 'Nothing matches &ldquo;' + F[c.st].label + '&rdquo; in ' + esc(win.label) + '.' : 'Nothing was delivered or falls due in ' + esc(win.label) + '. That is either a quiet week or a sign ' + 'that dates have not been set &mdash; worth checking which.') + '</td></tr></tbody>');
    return;
  }
  let h = '<thead><tr><th style="width:130px">Date</th><th>Deliverable</th><th style="width:22%">Where</th>' + '<th style="width:16%">Owner</th><th style="width:150px">Status</th></tr></thead><tbody>';
  shown.forEach(r => {
    const x = r.x;
    if (r.kind === 'done') {
      h += '<tr class="wk-done">' + '<td><span class="pill g">' + esc(x.when) + '</span><div class="wk-sub">finished</div></td>' + '<td>' + weekWhatCell(x) + '</td>' + '<td>' + esc(x.where) + '<div class="wk-sub"><span class="chip">' + x.track + '</span></div></td>' + '<td>' + weekWhoCell(x) + '</td>' + '<td><span class="pill g">Delivered</span></td></tr>';
      return;
    }
    const changed = x.was && x.was !== x.status;
    h += '<tr class="' + (x.overdue ? 'wk-late' : '') + '">' + '<td><span class="pill ' + (x.overdue ? 'r' : 'a') + '">' + esc(x.due) + '</span>' + '<div class="wk-sub">due &middot; ' + esc(x.when) + '</div></td>' + '<td>' + weekWhatCell(x) + '</td>' + '<td>' + esc(x.where) + '<div class="wk-sub"><span class="chip">' + x.track + '</span></div></td>' + '<td>' + weekWhoCell(x) + '</td>' + '<td><span class="pill ' + statusPillClass(x.status) + '">' + esc(x.status) + '</span>' + (x.stored !== x.status ? '<div class="wk-sub" title="The saved status disagrees with the dates or % done recorded">' + 'saved as ' + esc(x.stored) + ', corrected from its progress</div>' : '') + (changed ? '<div class="wk-sub">was ' + esc(x.was) + '</div>' : '') + '</td></tr>';
  });
  setHTML(c.ids.tbl, h + '</tbody>');
}

function weekAggregate(rows) {
  const acts = new Map, projs = new Map;
  rows.forEach(x => {
    if (x.track === 'Channel') {
      const key = x.itemId || x.name;
      const a = acts.get(key) || {
        name: x.name,
        no: x.no || '',
        rows: [],
        teams: new Map,
        late: 0,
        blocked: 0,
        unassigned: 0,
        who: new Set
      };
      a.rows.push(x);
      const t = x.team || '(no team)';
      const list = a.teams.get(t) || [];
      if (list.indexOf(x.chan || '?') < 0) list.push(x.chan || '?');
      a.teams.set(t, list);
      if (x.overdue) a.late++;
      if (x.status === 'Blocked') a.blocked++;
      if (!x.who) a.unassigned++; else a.who.add(x.who);
      acts.set(key, a);
    } else {
      const k = x.proj || x.where;
      const p = projs.get(k) || {
        name: k,
        others: x.track === 'Others',
        steps: []
      };
      p.steps.push(x);
      projs.set(k, p);
    }
  });
  const byName = {};
  acts.forEach(a => {
    byName[a.name] = (byName[a.name] || 0) + 1;
  });
  acts.forEach(a => {
    if (byName[a.name] > 1 && a.no) a.name = a.name + ' (' + a.no + ')';
  });
  return {
    acts: [ ...acts.values() ].sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name)),
    projs: [ ...projs.values() ].sort((a, b) => a.others - b.others || b.steps.length - a.steps.length || a.name.localeCompare(b.name))
  };
}

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');

function shortDay(d) {
  if (!d) return '';
  const x = new Date(d + 'T00:00:00');
  return isNaN(x) ? d : x.getDate() + ' ' + x.toLocaleString('en-GB', {
    month: 'short'
  });
}

const wsIsChan = x => x.track === 'Channel';

const wsPart = part => part === 'chan' ? wsIsChan : x => !wsIsChan(x);

function weekSumHTML(rows, kind, part) {
  rows = rows.filter(wsPart(part));
  if (!rows.length) return '<div class="ws-none">' + (kind === 'done' ? 'Nothing finished in this period.' : 'Nothing due in this period.') + '</div>';
  const ag = weekAggregate(rows);
  let h = '';
  if (part === 'chan') {
    const key = 'chan-' + kind, open = !!WEEK_SUM_ALL[key];
    const max = Math.max(1, ...ag.acts.map(a => a.rows.length));
    const teamsText = a => [ ...a.teams.entries() ].sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0])).map(([t, chs]) => esc(t) + (chs.length > 1 ? ' <b>×' + chs.length + '</b>' : '')).join('<span class="ws-sep">·</span>');
    const nextDue = a => {
      const d = a.rows.map(r => r.due).filter(Boolean).sort();
      return d.length ? d[0] : '';
    };
    const list = open ? ag.acts : ag.acts.slice(0, 6);
    h += '<ul class="ws-acts">';
    list.forEach(a => {
      const n = a.rows.length, late = kind === 'due' ? a.late : 0;
      const w = Math.max(8, n / max * 100);
      const tip = n + ' channel' + (n === 1 ? '' : 's') + ' in ' + a.teams.size + ' team' + (a.teams.size === 1 ? '' : 's') + (late ? ', ' + late + ' late' : '') + (a.blocked ? ', ' + a.blocked + ' blocked' : '');
      h += '<li><details class="ws-item"><summary>' + '<span class="ws-name">' + esc(a.name) + '</span>' + '<span class="ws-bar" title="' + esc(tip) + '"><span style="width:' + w + '%">' + (late ? '<i class="late" style="flex:' + late + '"></i>' : '') + (n - late ? '<i class="' + (kind === 'done' ? 'done' : 'due') + '" style="flex:' + (n - late) + '"></i>' : '') + '</span></span>' + '<span class="ws-count">' + n + '</span>' + '<span class="ws-meta">in ' + plural(a.teams.size, 'team') + ': ' + teamsText(a) + (kind === 'due' && nextDue(a) ? '<span class="ws-sep">·</span>first due ' + esc(shortDay(nextDue(a))) : '') + (late ? ' <span class="ws-flag r">' + late + ' late</span>' : '') + (a.blocked ? ' <span class="ws-flag r">' + a.blocked + ' blocked</span>' : '') + (a.unassigned ? ' <span class="ws-flag a">' + a.unassigned + ' unassigned</span>' : '') + '</span></summary>' + '<div class="ws-chs">' + [ ...a.teams.entries() ].sort((x, y) => x[0].localeCompare(y[0])).map(([t, chs]) => '<div><b>' + esc(t) + '</b> &mdash; ' + esc(chs.join(', ')) + '</div>').join('') + (a.who.size ? '<div class="ws-who">Owners: ' + esc([ ...a.who ].join(', ')) + '</div>' : '') + '</div>' + '</details></li>';
    });
    h += '</ul>';
    if (ag.acts.length > 6) h += '<button type="button" class="linkb ws-all" data-wsall="' + key + '">' + (open ? 'Show the top 6 only' : 'Show all ' + ag.acts.length + ' activities') + '</button>';
  } else {
    h += '<div class="ws-projs">';
    ag.projs.forEach(p => {
      h += '<div class="ws-proj"><div class="ws-pname">' + esc(p.name) + (p.others ? ' <span class="chip">Others</span>' : '') + ' <span class="ws-n">' + plural(p.steps.length, 'step') + '</span></div>';
      p.steps.forEach(st => {
        const mark = kind === 'done' ? 'done' : st.status === 'Blocked' || st.overdue ? 'late' : 'due';
        h += '<div class="ws-step ' + mark + '"><span class="ws-mk" aria-hidden="true"></span>' + '<span class="ws-sname">' + esc(st.name) + '</span>' + '<span class="ws-sinfo">' + (kind === 'done' ? esc(shortDay(st.when)) : esc(shortDay(st.due))) + (st.overdue && kind === 'due' ? ' · <b>late</b>' : '') + (st.status === 'Blocked' ? ' · <b>blocked</b>' : '') + (st.who ? ' · ' + esc(st.who) : '') + '</span></div>';
      });
      h += '</div>';
    });
    h += '</div>';
  }
  return h;
}

function weekSumText(win, items, del) {
  const L = [];
  const lines = (rows, kind, part) => {
    rows = rows.filter(wsPart(part));
    if (!rows.length) {
      L.push('- None');
      return;
    }
    const ag = weekAggregate(rows);
    ag.acts.forEach(a => {
      const teams = [ ...a.teams.entries() ].sort((x, y) => x[0].localeCompare(y[0])).map(([t, chs]) => t + (chs.length > 1 ? ' (' + chs.length + ')' : '')).join(', ');
      const fl = [ kind === 'due' && a.late ? a.late + ' late' : '', a.blocked ? a.blocked + ' blocked' : '', a.unassigned ? a.unassigned + ' unassigned' : '' ].filter(Boolean).join(', ');
      L.push('- ' + a.name + ': ' + plural(a.rows.length, 'channel') + ' in ' + plural(a.teams.size, 'team') + ' - ' + teams + (fl ? ' [' + fl + ']' : ''));
    });
    ag.projs.forEach(p => {
      L.push('- ' + p.name + (p.others ? ' (general)' : '') + ': ' + plural(p.steps.length, 'step') + ' - ' + p.steps.map(s => s.name + ' (' + (kind === 'done' ? shortDay(s.when) : shortDay(s.due) + (s.overdue ? ', late' : '')) + (s.status === 'Blocked' ? ', blocked' : '') + ')').join('; '));
    });
  };
  const section = (title, part) => {
    const d = del.rows.filter(wsPart(part)), u = items.filter(wsPart(part)), lt = u.filter(x => x.overdue).length;
    L.push(title.toUpperCase() + ' - ' + d.length + ' delivered, ' + u.length + ' due' + (lt ? ' (' + lt + ' late)' : ''));
    L.push('Done:');
    lines(del.rows, 'done', part);
    L.push('Coming up:');
    lines(items, 'due', part);
  };
  const late = items.filter(x => x.overdue).length;
  L.push('Weekly summary - ' + win.label);
  L.push(del.rows.length + ' delivered, ' + items.length + ' due' + (late ? ' (' + late + ' already late)' : '') + '.');
  L.push('');
  section('Channel activities', 'chan');
  L.push('');
  section('Projects & tools', 'proj');
  return L.join('\n');
}

function copyPlain(text, okMsg) {
  const done = ok => toast(ok ? okMsg : 'Could not copy automatically &mdash; the text is shown so you can copy it.');
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {}
    ta.remove();
    if (ok) done(true); else csvPanel('weekly-summary.txt', text, 'Weekly summary');
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => done(true), fallback); else fallback();
}

function renderWeekSummary(win, items, del) {
  const host = document.getElementById('weekSum');
  if (!host) return;
  const late = items.filter(x => x.overdue).length;
  const blocked = items.filter(x => x.status === 'Blocked').length;
  const unassigned = items.filter(x => !x.who).length;
  const moved = items.filter(x => x.was && x.was !== x.status).length;
  const teams = rows => new Set(rows.filter(x => x.team).map(x => x.team)).size;
  const total = del.rows.length + items.length;
  const onTrack = items.length - late;
  const pctDone = total ? Math.round(del.rows.length / total * 100) : 0;
  const kpi = (n, label, sub, cls) => '<div class="ws-kpi ' + cls + '"><b>' + n + '</b><span>' + label + '</span>' + (sub ? '<u>' + sub + '</u>' : '') + '</div>';
  const seg = (n, cls, label) => n ? '<i class="' + cls + '" style="flex:' + n + '" title="' + n + ' ' + label + '"></i>' : '';
  const wsSection = (part, title, sub) => {
    const d = del.rows.filter(wsPart(part)), u = items.filter(wsPart(part));
    const lt = u.filter(x => x.overdue).length, bl = u.filter(x => x.status === 'Blocked').length;
    const unit = part === 'chan' ? [ 'activity', 'activities' ] : [ 'step', 'steps' ];
    return '<div class="ws-sec ' + part + '"><div class="ws-sec-h"><div><h3>' + title + '</h3><div class="ws-sec-sub">' + sub + '</div></div>' + '<div class="ws-sec-n"><span><b>' + d.length + '</b> delivered</span><span><b>' + u.length + '</b> due</span>' + (lt ? '<span class="r"><b>' + lt + '</b> late</span>' : '') + (bl ? '<span class="r"><b>' + bl + '</b> blocked</span>' : '') + '</div></div>' + (!d.length && !u.length ? '<div class="ws-none">No ' + unit[1] + ' delivered or due in this period.</div>' : '<div class="ws-cols">' + '<section class="ws-col done"><h4><span>Done</span><b>' + d.length + '</b></h4>' + weekSumHTML(del.rows, 'done', part) + '</section>' + '<section class="ws-col due"><h4><span>Coming up</span><b>' + u.length + '</b></h4>' + weekSumHTML(items, 'due', part) + '</section>' + '</div>') + '</div>';
  };
  host.innerHTML = '<div class="ws">' + '<div class="ws-hd"><div class="ws-title">Summary <span>&mdash; ' + esc(win.label) + '</span></div>' + '<div class="ws-act"><button type="button" class="b" id="wsCopy" title="Copy the summary as plain text for an email or a Teams post">Copy summary</button>' + '<button type="button" class="linkb" id="wsToggle" aria-expanded="' + !WEEK_SUM_HIDE + '">' + (WEEK_SUM_HIDE ? 'Show summary' : 'Hide summary') + '</button></div></div>' + '<div class="ws-kpis">' + kpi(del.rows.length, 'Delivered', teams(del.rows) ? 'across ' + plural(teams(del.rows), 'team') : '', 'g') + kpi(items.length, 'Due', teams(items) ? 'across ' + plural(teams(items), 'team') : '', 'a') + kpi(late, 'Late', late ? 'past their due date' : 'nothing late', late ? 'r' : 'n') + kpi(blocked, 'Blocked', blocked ? 'need someone to act' : 'nothing blocked', blocked ? 'r' : 'n') + kpi(unassigned, 'Unassigned', unassigned ? 'no owner yet' : 'all owned', unassigned ? 'a' : 'n') + kpi(moved, 'Moved', moved ? 'status changed in the period' : 'no status change yet', 'n') + '</div>' + (total ? '<div class="ws-split" role="img" aria-label="' + del.rows.length + ' delivered, ' + onTrack + ' due on track, ' + late + ' late">' + '<div class="ws-split-bar">' + seg(del.rows.length, 'done', 'delivered') + seg(onTrack, 'due', 'due, on track') + seg(late, 'late', 'late') + '</div>' + '<div class="ws-legend"><span><i class="done"></i>Delivered ' + del.rows.length + '</span><span><i class="due"></i>Due, on track ' + onTrack + '</span>' + '<span><i class="late"></i>Late ' + late + '</span><span class="ws-pct">' + pctDone + '% of this window&rsquo;s work is done</span></div></div>' : '') + (WEEK_SUM_HIDE ? '' : wsSection('chan', 'Channel activities', 'Work repeated on every channel, grouped by activity') + wsSection('proj', 'Projects &amp; tools', 'One-off delivery, steps listed under their project')) + '</div>';
  document.getElementById('wsCopy').onclick = () => copyPlain(weekSumText(win, items, del), 'Summary copied &mdash; paste it into an email or a Teams post.');
  document.getElementById('wsToggle').onclick = () => {
    WEEK_SUM_HIDE = !WEEK_SUM_HIDE;
    renderWeekSummary(win, items, del);
  };
  host.querySelectorAll('[data-wsall]').forEach(bt => bt.onclick = () => {
    WEEK_SUM_ALL[bt.dataset.wsall] = !WEEK_SUM_ALL[bt.dataset.wsall];
    renderWeekSummary(win, items, del);
  });
}

var WEEK_SUM_ALL = {};

var WEEK_SUM_HIDE = false;

function statusPillClass(st) {
  return st === 'Done' ? 'g' : st === 'Blocked' ? 'r' : st === 'In Progress' ? 'b' : 'n';
}

function renderOverviewCharts() {
  if (!document.getElementById('ovDelivery')) return;
  const rows = scopedRows(), chan = score(rows);
  const band = v => v >= 66 ? C_GREEN : v >= 33 ? C_BLUE : C_AMBER;
  const t = allTasks().filter(x => x.t.status !== 'N/A');
  const td = t.filter(x => x.t.status === 'Done').length;
  const en = t.length ? td / t.length * 100 : 0;
  setHTML('ovDelivery', htmlMeters([ {
    label: 'Channels/sites development',
    value: chan.pct,
    colour: band(chan.pct),
    note: fN(chan.earned) + ' of ' + fN(chan.applicable) + ' weighted points earned across ' + scopedChannels().length + ' channels'
  }, {
    label: 'Projects/tools',
    value: en,
    colour: band(en),
    note: td + ' of ' + t.length + ' build steps done across ' + PROJECTS.length + ' projects'
  } ]));
  const cnt = st => rows.filter(r => r.i.status === st).length;
  setHTML('ovStatus', svgStack([ {
    label: 'Done',
    value: cnt('Done'),
    colour: C_GREEN
  }, {
    label: 'In Progress',
    value: cnt('In Progress'),
    colour: C_BLUE
  }, {
    label: 'Blocked',
    value: cnt('Blocked'),
    colour: C_RED
  }, {
    label: 'Not Started',
    value: cnt('Not Started'),
    colour: C_GREY
  }, {
    label: 'N/A',
    value: cnt('N/A'),
    colour: '#c9cfc8'
  } ], rows.length));
  setHTML('ovStatusNote', rows.length ? 'These are counts of activities. Progress above is weighted, so the two will not agree — ' + 'completing a heavy activity moves the percentage more than a light one.' : 'Nothing in scope yet.');
  setHTML('ovProjChart', htmlBars(PROJECTS.map(pr => {
    const sc = projScore(pr);
    return {
      label: pr.name,
      value: Math.round(sc.pct),
      colour: band(sc.pct),
      note: Math.round(sc.pct) + '%'
    };
  }).sort((a, b) => a.value - b.value), {
    empty: 'No projects yet.'
  }));
}

function htmlMeters(rows) {
  return '<div style="display:grid;gap:18px">' + rows.map(r => '<div>' + '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px">' + '<span style="font-size:13px;font-weight:600">' + esc(r.label) + '</span>' + '<span style="font-size:20px;font-weight:650;letter-spacing:-.02em;' + 'font-variant-numeric:tabular-nums;color:' + r.colour + '">' + f1(r.value) + '%</span>' + '</div>' + '<div style="height:10px;border-radius:999px;background:var(--card2);overflow:hidden;margin-top:7px">' + '<div style="width:' + Math.max(0, Math.min(100, r.value)) + '%;height:100%;' + 'background:' + r.colour + ';border-radius:999px"></div></div>' + '<div class="hint" style="margin-top:6px">' + esc(r.note) + '</div>' + '</div>').join('') + '</div>';
}

function dayLabel(d) {
  const t = new Date(d + 'T00:00:00');
  if (isNaN(t)) return d;
  const n = new Date, today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const diff = Math.round((today - t) / DAYMS);
  const nice = t.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  if (diff === 0) return 'Today · ' + nice;
  if (diff === 1) return 'Yesterday · ' + nice;
  return nice;
}

function htmlBars(rows, opt) {
  opt = opt || {};
  if (!rows.length) return '<div class="hint">' + esc(opt.empty || 'Nothing to show.') + '</div>';
  const max = Math.max(1, ...rows.map(r => r.value));
  return '<div class="hbars">' + rows.map(r => {
    const pctW = Math.max(1.5, r.value / max * 100);
    return '<div class="hbar">' + '<div class="hb-l">' + esc(r.label) + (r.sub ? '<span class="hb-s"> ' + esc(r.sub) + '</span>' : '') + '</div>' + '<div class="hb-r">' + '<span class="hb-t"><i class="hb-f" style="width:' + pctW + '%;background:' + (r.colour || 'var(--acc)') + '"></i></span>' + '<span class="hb-n">' + esc(r.note !== undefined ? r.note : r.value) + '</span>' + '</div></div>';
  }).join('') + '</div>';
}

const TEAM_DIST = function() {
  const rows = [];
  const add = (senior, person, level, sector, module, depts) => depts.forEach(d => rows.push({
    senior: senior,
    person: person,
    level: level,
    sector: sector,
    dept: d,
    module: module
  }));
  add('Lina', 'Yara', '', 'Strategy and Technology', 'Governance', [ 'Transformation Office', 'Technology' ]);
  add('Lina', 'Karim', 'Mid', 'Corporate Services', 'SharePoint and Teams', [ 'People and Culture' ]);
  add('Omar', 'Salma', '', 'Care Delivery', 'Design', [ 'Hospital Operations', 'Clinics' ]);
  add('Omar', 'Tarek', 'Mid', 'Care Delivery', 'Power Apps', [ 'Clinical Support' ]);
  add('Dina', 'Mona', '', 'Business Growth', 'Security and Labels', [ 'Marketing', 'Patient Experience' ]);
  add('Dina', 'Hana', '', 'Corporate Services', 'Content', [ 'Finance' ]);
  return rows;
}();

const DIST_EMAIL = {
  Lina: 'lina@bluewater.example',
  Omar: 'omar@bluewater.example',
  Dina: 'dina@bluewater.example',
  Yara: 'yara@bluewater.example',
  Karim: 'karim@bluewater.example',
  Salma: 'salma@bluewater.example',
  Tarek: 'tarek@bluewater.example',
  Mona: 'mona@bluewater.example',
  Hana: 'hana@bluewater.example'
};

const DIST_EXTRA = {};

function distUserId(email) {
  if (!email) return null;
  const k = String(email).trim().toLowerCase();
  const u = (typeof USERS !== 'undefined' ? USERS : []).filter(x => String(x.email || '').trim().toLowerCase() === k)[0];
  return u ? u.id : null;
}

function distEmailOf(name) {
  return DIST_EMAIL[name] || DIST_EXTRA[name] || '';
}

function distWork(names) {
  const ids = names.map(n => distUserId(distEmailOf(n))).filter(Boolean);
  const res = {
    ids: ids,
    rows: [],
    steps: [],
    teams: [],
    projects: []
  };
  if (!ids.length) return res;
  res.rows = scopedRows().filter(r => ids.indexOf(r.i.assigneeId) >= 0);
  const byCh = {};
  res.rows.forEach(r => {
    (byCh[r.i.chId] = byCh[r.i.chId] || []).push(r);
  });
  const byTeam = {};
  Object.keys(byCh).forEach(chId => {
    const ch = chOf(chId);
    if (!ch) return;
    const t = byId(TEAMS, ch.teamId) || {
      id: '?',
      name: '(no team)'
    };
    (byTeam[t.id] = byTeam[t.id] || {
      team: t,
      channels: []
    }).channels.push({
      ch: ch,
      rows: byCh[chId],
      s: score(byCh[chId])
    });
  });
  res.teams = Object.values(byTeam).map(g => {
    g.channels.sort((x, y) => String(x.ch.name).localeCompare(String(y.ch.name)));
    g.s = score(g.channels.flatMap(c => c.rows));
    return g;
  }).sort((x, y) => String(x.team.name).localeCompare(String(y.team.name)));
  res.steps = allTasks().filter(x => ids.indexOf(x.t.assigneeId) >= 0 && x.t.status !== 'N/A');
  const byP = {};
  res.steps.forEach(x => {
    (byP[x.p.id] = byP[x.p.id] || {
      p: x.p,
      steps: []
    }).steps.push(x.t);
  });
  res.projects = Object.values(byP).map(g => {
    const done = g.steps.filter(t => t.status === 'Done').length;
    g.done = done;
    g.pct = g.steps.length ? done / g.steps.length * 100 : 0;
    return g;
  }).sort((x, y) => String(x.p.no || '').localeCompare(String(y.p.no || ''), undefined, {
    numeric: true
  }));
  return res;
}

function distChanPct(w) {
  return w.rows.length ? score(w.rows).pct : null;
}

function distToolPct(w) {
  if (!w.steps.length) return null;
  return w.steps.filter(x => x.t.status === 'Done').length / w.steps.length * 100;
}

function distBar(label, pct, meta) {
  if (pct === null) return '<div class="dbar dbar-empty"><span class="dbar-l">' + label + '</span><span class="dbar-m">nothing assigned</span></div>';
  const cls = pct >= 66 ? 'g' : pct >= 33 ? 'b' : 'a';
  return '<div class="dbar"><span class="dbar-l">' + label + '</span>' + '<span class="dbar-t"><i class="' + cls + '" style="width:' + Math.max(2, pct) + '%"></i></span>' + '<span class="dbar-v">' + Math.round(pct) + '%</span>' + (meta ? '<span class="dbar-m">' + meta + '</span>' : '') + '</div>';
}

let DIST_MODE = null;

function distMode() {
  if (DIST_MODE) return DIST_MODE;
  try {
    DIST_MODE = localStorage.getItem('distMode') || 'senior';
  } catch (e) {
    DIST_MODE = 'senior';
  }
  return DIST_MODE;
}

function setDistMode(v) {
  DIST_MODE = v;
  try {
    localStorage.setItem('distMode', v);
  } catch (e) {}
}

function distPersonBlock(name, opts) {
  opts = opts || {};
  const mail = distEmailOf(name), uid = distUserId(mail), w = distWork([ name ]);
  const nCh = w.teams.reduce((a, g) => a + g.channels.length, 0);
  let h = '<details class="dper"' + (opts.open ? ' open' : '') + '><summary>' + '<span class="dper-n"><b>' + esc(name) + '</b>' + (opts.mid ? ' <span class="pill n">Mid</span>' : '') + (opts.senior ? ' <span class="pill b">Senior</span>' : '') + '</span>' + (!mail ? '<span class="pill a">email needed</span>' : !uid ? '<span class="pill a" title="' + esc(mail) + ' matches no Dataverse user">no account</span>' : '') + '<span class="dper-s">' + distBar('Channels', distChanPct(w), nCh ? nCh + ' channel' + (nCh === 1 ? '' : 's') : '') + distBar('Tools', distToolPct(w), w.projects.length ? w.projects.length + ' project' + (w.projects.length === 1 ? '' : 's') : '') + '</span></summary><div class="dper-b">';
  if (!w.teams.length && !w.projects.length) {
    h += '<div class="hint" style="margin:0">' + (mail ? 'Nothing is assigned to ' + esc(mail) + ' yet.' : 'Add a work email for ' + esc(name) + ' to show their work.') + '</div>';
  }
  if (w.teams.length) {
    h += '<div class="dsec">Channels</div>';
    w.teams.forEach(g => {
      h += '<div class="dteam">' + distBar('<b>' + esc(g.team.name) + '</b>', g.s.pct, g.channels.length + ' channel' + (g.channels.length === 1 ? '' : 's')) + g.channels.map(c => distBar(esc(g.team.name) + ' &ndash; ' + esc(c.ch.name), c.s.pct, c.rows.length + ' activit' + (c.rows.length === 1 ? 'y' : 'ies'))).join('') + '</div>';
    });
  }
  if (w.projects.length) {
    h += '<div class="dsec">Projects &amp; tools</div>';
    w.projects.forEach(g => {
      h += distBar('<span class="code">' + esc(g.p.no || '') + '</span> ' + esc(g.p.name), g.pct, g.done + ' of ' + g.steps.length + ' steps');
    });
  }
  return h + '</div></details>';
}

function renderDistribution() {
  if (!document.getElementById('distBody')) return;
  const mode = distMode();
  const seniors = [ ...new Set(TEAM_DIST.map(r => r.senior)) ];
  const people = [ ...new Set(TEAM_DIST.map(r => r.person)) ];
  const everyone = seniors.concat(people.filter(p => seniors.indexOf(p) < 0)).concat(Object.keys(DIST_EXTRA));
  const noEmail = everyone.filter(n => !distEmailOf(n));
  const noAcct = everyone.filter(n => distEmailOf(n) && !distUserId(distEmailOf(n)));
  const all = distWork(everyone);
  setHTML('distStats', stat(seniors.length, 'Seniors', seniors.join(', ')) + stat(people.length, 'Juniors and mids', 'reporting to them') + stat(everyone.length - noEmail.length + ' / ' + everyone.length, 'Have a work email', noEmail.length ? 'missing: ' + noEmail.join(', ') : 'everyone') + stat(all.rows.length, 'Channel activities assigned', all.teams.length + ' team' + (all.teams.length === 1 ? '' : 's')) + stat(all.steps.length, 'Project steps assigned', all.projects.length + ' project' + (all.projects.length === 1 ? '' : 's')));
  document.querySelectorAll('#distToggle [data-dist]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dist === mode)));
  if (mode === 'person') {
    let h = '<thead><tr><th>Person</th><th>Work email</th><th>Reports to</th>' + '<th>Channels</th><th>Tools</th></tr></thead><tbody>';
    everyone.forEach(n => {
      const w = distWork([ n ]), mail = distEmailOf(n), uid = distUserId(mail);
      const sen = [ ...new Set(TEAM_DIST.filter(r => r.person === n).map(r => r.senior)) ];
      const cp = distChanPct(w), tp = distToolPct(w);
      const nCh = w.teams.reduce((a, g) => a + g.channels.length, 0);
      h += '<tr><td><b>' + esc(n) + '</b>' + (TEAM_DIST.some(r => r.person === n && r.level === 'Mid') ? ' <span class="pill n">Mid</span>' : '') + (seniors.indexOf(n) >= 0 ? ' <span class="pill b">Senior</span>' : '') + '</td>' + '<td>' + (mail ? esc(mail) + (uid ? '' : ' <span class="pill a">no account</span>') : '<span class="pill a">email needed</span>') + '</td>' + '<td>' + (sen.length ? sen.map(esc).join(', ') : '<span class="hint" style="margin:0">&mdash;</span>') + (sen.length > 1 ? ' <span class="pill a">' + sen.length + ' seniors</span>' : '') + '</td>' + '<td>' + (cp === null ? '<span class="hint" style="margin:0">none</span>' : '<b>' + Math.round(cp) + '%</b> <span class="hint" style="margin:0">&middot; ' + nCh + ' ch &middot; ' + w.rows.length + ' act</span>') + '</td>' + '<td>' + (tp === null ? '<span class="hint" style="margin:0">none</span>' : '<b>' + Math.round(tp) + '%</b> <span class="hint" style="margin:0">&middot; ' + w.projects.length + ' proj &middot; ' + w.steps.length + ' steps</span>') + '</td></tr>';
    });
    setHTML('distBody', '<div class="scroll"><table>' + h + '</tbody></table></div>');
    return;
  }
  let h = '<div class="dist2">';
  seniors.forEach(sn => {
    const team = [ ...new Set(TEAM_DIST.filter(r => r.senior === sn).map(r => r.person)) ];
    const w = distWork([ sn ].concat(team));
    h += '<section class="dsen"><header class="dsen-h"><div><b>' + esc(sn) + '</b>' + '<span class="hint" style="margin:0">Senior &middot; ' + team.length + ' ' + (team.length === 1 ? 'person' : 'people') + '</span></div>' + '<div class="dsen-s">' + distBar('Channels', distChanPct(w), '') + distBar('Tools', distToolPct(w), '') + '</div></header>' + distPersonBlock(sn, {
      senior: true
    });
    team.forEach(p => {
      const others = [ ...new Set(TEAM_DIST.filter(r => r.person === p && r.senior !== sn).map(r => r.senior)) ];
      h += distPersonBlock(p, {
        mid: TEAM_DIST.some(r => r.person === p && r.level === 'Mid')
      }) + (others.length ? '<div class="hint dshared">' + esc(p) + ' also reports to ' + others.map(esc).join(', ') + ' &mdash; the same work appears there.</div>' : '');
    });
    h += '</section>';
  });
  const extras = Object.keys(DIST_EXTRA);
  if (extras.length) {
    h += '<section class="dsen"><header class="dsen-h"><div><b>Other contributors</b>' + '<span class="hint" style="margin:0">not in the distribution table</span></div></header>' + extras.map(n => distPersonBlock(n)).join('') + '</section>';
  }
  setHTML('distBody', h + '</div>');
}

function svgBars(rows, opt) {
  opt = opt || {};
  const max = Math.max(1, ...rows.map(r => r.value));
  return '<div class="hbars">' + rows.map(r => {
    const pc = Math.max(1.5, r.value / max * 100);
    return '<div class="hbar">' + '<div class="hbl"><span class="hlab">' + esc(String(r.label)) + '</span>' + '<span class="hval">' + esc(r.note !== undefined ? String(r.note) : String(r.value)) + '</span></div>' + '<div class="htr"><i style="width:' + pc + '%;background:' + (r.colour || 'var(--acc)') + '"></i></div></div>';
  }).join('') + '</div>';
}

function svgBarsLegacy(rows, opt) {
  opt = opt || {};
  const rowH = 28, pad = 5;
  const labelW = opt.labelW || 150;
  const maxLabel = opt.maxLabel || 26;
  const max = Math.max(1, ...rows.map(r => r.value));
  const noteOf = r => r.note !== undefined ? String(r.note) : String(r.value);
  const noteW = Math.max(44, Math.round(6.1 * Math.max.apply(null, rows.map(r => noteOf(r).length).concat([ 4 ]))));
  const track = Math.max(opt.barMin || 110, Math.round((opt.width || 460) * .42));
  const w = labelW + track + noteW + 16;
  const h = rows.length * rowH + pad * 2;
  const cut = t => String(t).length > maxLabel ? String(t).slice(0, maxLabel - 1) + '…' : String(t);
  const bars = rows.map((r, i) => {
    const y = pad + i * rowH;
    const bw = Math.max(2, r.value / max * track);
    return '<text x="0" y="' + (y + 15) + '" font-size="11.5" fill="#5f665f">' + esc(cut(r.label)) + '<title>' + esc(r.label) + '</title></text>' + '<rect x="' + labelW + '" y="' + (y + 5) + '" width="' + bw + '" height="13" rx="3" fill="' + (r.colour || 'var(--acc)') + '"><title>' + esc(r.label) + ': ' + r.value + '</title></rect>' + '<text x="' + (labelW + bw + 7) + '" y="' + (y + 15) + '" font-size="11" font-weight="600" ' + 'fill="#16211d">' + esc(noteOf(r)) + '</text>';
  }).join('');
  return '<div class="scroll"><svg width="' + w + '" height="' + h + '" role="img">' + bars + '</svg></div>';
}

function svgStack(segments, total) {
  const live = segments.filter(s => s.value > 0);
  const sum = Math.max(1, total);
  const bar = live.map(s => {
    const pc = s.value / sum * 100;
    return '<div title="' + esc(s.label) + ': ' + s.value + '" style="width:' + pc + '%;' + 'background:' + s.colour + ';display:flex;align-items:center;justify-content:center;' + 'overflow:hidden;min-width:2px">' + (pc > 7 ? '<span style="font-size:11px;font-weight:700;color:#fff;' + 'white-space:nowrap">' + s.value + '</span>' : '') + '</div>';
  }).join('');
  const key = segments.map(s => '<span class="chip" style="background:' + s.colour + '22;color:' + s.colour + '">' + esc(s.label) + ' ' + s.value + '</span>').join(' ');
  return '<div style="display:flex;height:26px;border-radius:6px;overflow:hidden;' + 'background:var(--card2)">' + bar + '</div>' + '<div class="meta" style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px">' + key + '</div>';
}

const C_GREEN = '#0d6b54', C_AMBER = '#8a5d00', C_RED = '#a8352c', C_GREY = '#9aa39c', C_BLUE = '#2f5d9e';

function renderProjectAnalysis() {
  if (!document.getElementById('projChart')) return;
  const tasks = allTasks();
  setHTML('projChart', svgBars(PROJECTS.map(p => {
    const s = projScore(p);
    return {
      label: p.name,
      value: Math.round(s.pct),
      note: Math.round(s.pct) + '%  (' + s.done + '/' + s.total + ')',
      colour: s.pct >= 100 ? C_GREEN : s.pct >= 50 ? C_BLUE : s.pct > 0 ? C_AMBER : C_RED
    };
  }).sort((a, b) => a.value - b.value), {
    labelW: 170
  }));
  const count = st => tasks.filter(x => x.t.status === st).length;
  setHTML('projStatusChart', svgStack([ {
    label: 'Done',
    value: count('Done'),
    colour: C_GREEN
  }, {
    label: 'In Progress',
    value: count('In Progress'),
    colour: C_BLUE
  }, {
    label: 'Blocked',
    value: count('Blocked'),
    colour: C_RED
  }, {
    label: 'Not Started',
    value: count('Not Started'),
    colour: C_GREY
  }, {
    label: 'N/A',
    value: count('N/A'),
    colour: '#cfd4cd'
  } ], tasks.length));
  const byWho = {};
  tasks.forEach(x => {
    const k = x.t.who || '(unassigned)';
    byWho[k] = byWho[k] || {
      n: 0,
      done: 0,
      overdue: 0
    };
    byWho[k].n++;
    if (x.t.status === 'Done') byWho[k].done++;
    if (taskSched(x.t) === 'Overdue') byWho[k].overdue++;
  });
  const owners = Object.entries(byWho).map(([k, v]) => ({
    who: k,
    ...v,
    pct: v.n ? v.done / v.n * 100 : 0
  })).sort((a, b) => b.n - b.done - (a.n - a.done));
  setHTML('projOwnerTbl', '<thead><tr><th>Responsible</th><th class="num">Steps</th><th class="num">Done</th>' + '<th class="num">Open</th><th style="width:110px">Progress</th><th class="num">Overdue</th></tr></thead><tbody>' + owners.map(o => '<tr><td>' + esc(o.who) + '</td><td class="num">' + o.n + '</td>' + '<td class="num">' + o.done + '</td><td class="num">' + (o.n - o.done) + '</td>' + '<td><span class="bar barw" style="width:100%"><i style="width:' + o.pct + '%"></i></span>' + '<span class="hint">' + f1(o.pct) + '%</span></td>' + '<td class="num">' + (o.overdue ? '<span class="pill r">' + o.overdue + '</span>' : '0') + '</td></tr>').join('') + '</tbody>');
  const open = tasks.filter(x => x.t.status !== 'Done' && x.t.status !== 'N/A');
  const bucket = st => open.filter(x => taskSched(x.t) === st).length;
  setHTML('projSchedChart', svgBars([ {
    label: 'Overdue',
    value: bucket('Overdue'),
    colour: C_RED
  }, {
    label: 'Due soon',
    value: bucket('Due soon'),
    colour: C_AMBER
  }, {
    label: 'On track',
    value: bucket('On track'),
    colour: C_GREEN
  }, {
    label: 'No date',
    value: bucket('No date'),
    colour: C_GREY
  }, {
    label: 'Blocked',
    value: open.filter(x => x.t.status === 'Blocked').length,
    colour: C_RED
  } ], {
    labelW: 90,
    width: 430
  }));
}

function renderProjects() {
  if (!document.getElementById('projList')) return;
  const tasks = allTasks();
  const done = tasks.filter(x => x.t.status === 'Done').length;
  const overdue = tasks.filter(x => taskSched(x.t) === 'Overdue').length;
  const nodate = tasks.filter(x => taskSched(x.t) === 'No date').length;
  const gates = PROJECTS.reduce((a, p) => a + gatedRows(p).rows, 0);
  const pct = tasks.length ? done / tasks.length * 100 : 0;
  fillProjectForm();
  setHTML('projKpis', stat(PROJECTS.length, 'Projects & tools', 'built once, not per channel') + stat(tasks.length, 'Steps', done + ' complete') + stat(gates, 'Channel activities waiting', 'held up by a tool not yet shipped'));
  const ptb = '<div class="plisttb">' + '<button type="button" class="linkb" id="pExpandAll">Expand all</button>' + '<button type="button" class="linkb" id="pCollapseAll">Collapse all</button>' + '<button type="button" class="b sm" id="pXlsx" title="Summary, all steps, and one sheet per project">&#8615; Download schedule (Excel)</button>' + '<label class="pchk"><input type="checkbox" id="pHideDone"' + (HIDE_DONE ? ' checked' : '') + '> Hide completed steps</label>' + '</div>';
  setHTML('projList', ptb + PROJECTS.map(p => {
    const s = projScore(p), g = gatedRows(p);
    const isOpen = projOpen.has(projKey(p));
    const open = p.tasks.filter(t => t.status !== 'Done' && t.status !== 'N/A');
    const late = open.filter(t => taskSched(t) === 'Overdue').length;
    const next = open.filter(t => t.due).sort((a, b) => a.due < b.due ? -1 : 1)[0];
    const owners = String(p.owner || '').split(',').map(x => x.trim()).filter(Boolean);
    const meta = [].concat(isOthersProject(p) ? [ '<span class="pill b" title="Steps that belong to no single project or tool. They still count in progress, workload and the weekly report.">General steps</span>' ] : []).concat(owners.length ? owners.map(o => '<span class="chip">' + esc(o) + '</span>') : [ '<span class="chip" style="font-style:italic">no owner</span>' ]).concat([ '<span class="pmeta">' + s.done + ' / ' + s.total + ' steps done</span>' ]).concat(next ? [ '<span class="pmeta">Next: <b>' + esc(next.name) + '</b> &middot; ' + esc(pDate(next.due)) + '</span>' ] : []).concat(late ? [ '<span class="pill r">' + late + ' overdue</span>' ] : []);
    return '<details class="card projd" data-pid="' + p.id + '"' + (isOpen ? ' open' : '') + '>' + '<summary class="phd">' + '<span class="caret" aria-hidden="true">▾</span>' + '<span class="pno">' + esc(p.no || p.code) + '</span>' + '<div class="ptitle"><div class="pname">' + esc(p.name) + '</div>' + (p.desc ? '<div class="pdesc">' + esc(p.desc) + '</div>' : '') + '<div class="pmetas">' + meta.join('') + '</div></div>' + '<div class="pprog"><span class="ppct ' + (s.total && s.pct ? pctClass(s.pct) : 'n') + '">' + Math.round(s.pct) + '%</span>' + '<span class="bar barw"><i style="width:' + s.pct + '%"></i></span></div>' + '</summary>' + '<div class="pbody">' + '<section class="psec pinfo"><div class="psec-h">Project details</div>' + '<div class="pgrid">' + '<div class="sf span2"><label class="fl">Project name</label><input value="' + esc(p.name) + '" data-p="' + p.id + '|name"></div>' + '<div class="sf"><label class="fl">Workstream</label><input value="' + esc(p.ws || '') + '" data-p="' + p.id + '|ws"></div>' + '<div class="sf span3"><label class="fl">Description</label>' + '<textarea class="grow" rows="1" data-p="' + p.id + '|desc" placeholder="What this tool delivers and who uses it">' + esc(p.desc || '') + '</textarea></div>' + '<div class="sf span3"><label class="fl">Owner &mdash; one or more titles</label>' + ownerPicker(p.owner, 'data-p="' + p.id + '|owner"') + '</div>' + '</div>' + '</section>' + '<section class="psec"><div class="psec-h">Steps <span class="hint">' + s.done + ' of ' + s.total + ' done</span></div>' + '<div class="steps">' + function() {
      const list = p.tasks.slice().sort(byStepDate);
      const vis = HIDE_DONE ? list.filter(t => t.status !== 'Done') : list;
      const hidden = list.length - vis.length;
      if (!list.length) return '<div class="hint">No steps yet - add the first one below.</div>';
      return vis.map(t => taskRow(p, t)).join('') + (hidden ? '<div class="hint">' + hidden + ' completed step' + (hidden > 1 ? 's' : '') + ' not shown - untick <b>Hide completed steps</b> above to see them.</div>' : '');
    }() + '</div></section>' + '<section class="psec padd"><div class="psec-h">Add a step <span class="hint">numbered automatically</span></div>' + '<div class="pgrid">' + '<div class="sf span2"><label class="fl">Activity</label><input data-n="' + p.id + '|name" placeholder="Activity name"></div>' + (window.STEP_EXTRA !== false ? '<div class="sf"><label class="fl">Baseline start</label><input data-n="' + p.id + '|start" type="date"></div>' : '') + '<div class="sf"><label class="fl">' + (window.STEP_EXTRA !== false ? 'Baseline end (due)' : 'Due') + '</label><input data-n="' + p.id + '|due" type="date"></div>' + '<div class="sf"><label class="fl">Responsible</label><select data-n="' + p.id + '|who">' + '<option value="">&mdash;</option>' + ROLES.map(r => '<option>' + esc(r) + '</option>').join('') + '</select></div>' + '<div class="sf"><label class="fl">Assignee</label><select data-n="' + p.id + '|assignee">' + userOptions('', '') + '</select></div>' + '<div class="sf pbtn"><button class="b warn" data-tadd="' + p.id + '">+ Add step</button></div>' + '</div></section>' + '<div class="pfoot"><button class="b" data-pxlsx="' + p.id + '">&#8615; Download this project (Excel)</button>' + '<button class="b pdanger" data-pdel="' + p.id + '">Delete project</button></div>' + '</div></details>';
  }).join(''));
  renderProjectAnalysis();
  wireProjects();
}

const projOpen = function() {
  try {
    return new Set(JSON.parse(localStorage.getItem('projOpen') || '[]'));
  } catch (e) {
    return new Set;
  }
}();

function projKey(p) {
  return p && (p.code || p.id) || '';
}

function saveProjOpen() {
  try {
    localStorage.setItem('projOpen', JSON.stringify([ ...projOpen ]));
  } catch (e) {}
}

function wireProjects() {
  const root = document.getElementById('projList');
  if (!root) return;
  root.querySelectorAll('details.projd').forEach(d => d.addEventListener('toggle', () => {
    const pj = PROJECTS.find(x => x.id === d.dataset.pid);
    const k = projKey(pj) || d.dataset.pid;
    if (d.open) projOpen.add(k); else projOpen.delete(k);
    saveProjOpen();
  }));
  root.querySelectorAll('div.ownbox[data-p]').forEach(box => box.onchange = () => {
    const [pid, field] = box.dataset.p.split('|');
    const p = PROJECTS.find(x => x.id === pid);
    if (!p) return;
    p[field] = readSelect(box);
    if (window.dvSaveProject) window.dvSaveProject(p, field);
    refresh();
  });
  root.querySelectorAll('[data-p]:not(.ownbox)').forEach(el => el.onchange = () => {
    const [pid, field] = el.dataset.p.split('|');
    const p = PROJECTS.find(x => x.id === pid);
    if (!p) return;
    p[field] = readSelect(el);
    if (window.dvSaveProject) window.dvSaveProject(p, field);
    refresh();
  });
  root.querySelectorAll('[data-t]').forEach(el => el.onchange = () => {
    const [pid, tid, field] = el.dataset.t.split('|');
    const p = PROJECTS.find(x => x.id === pid);
    if (!p) return;
    const t = p.tasks.find(x => x.id === tid);
    if (!t) return;
    if (field === 'assignee') {
      t.assigneeId = el.value || '';
      t.assignee = el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '';
      if (t.assignee.indexOf('unassigned') >= 0) t.assignee = '';
    } else {
      t[field] = el.value;
    }
    if (window.dvSaveTask) window.dvSaveTask(t, field);
    let restatus = null;
    if (field === 'actualEnd' && t.actualEnd && t.status !== 'Done') restatus = 'Done'; else if (field === 'actualStart' && t.actualStart && t.status === 'Not Started') restatus = 'In Progress';
    if (restatus) {
      t.status = restatus;
      if (window.dvSaveTask) window.dvSaveTask(t, 'status');
      toast('Status set to <b>' + restatus + '</b> from the actual date.');
    }
    refresh();
  });
  const xb = document.getElementById('pXlsx');
  if (xb) xb.onclick = () => exportProjectsXlsx();
  root.querySelectorAll('[data-pxlsx]').forEach(b => b.onclick = () => exportProjectsXlsx(b.dataset.pxlsx));
  const hd = document.getElementById('pHideDone');
  if (hd) hd.onchange = () => {
    HIDE_DONE = hd.checked;
    renderProjects();
  };
  const setAll = open => {
    PROJECTS.forEach(p => {
      if (open) projOpen.add(projKey(p)); else projOpen.delete(projKey(p));
    });
    saveProjOpen();
    renderProjects();
  };
  const ea = document.getElementById('pExpandAll');
  if (ea) ea.onclick = () => setAll(true);
  const ca = document.getElementById('pCollapseAll');
  if (ca) ca.onclick = () => setAll(false);
  root.querySelectorAll('[data-tadd]').forEach(b => b.onclick = () => {
    const pid = b.dataset.tadd, p = PROJECTS.find(x => x.id === pid);
    if (!p) return;
    const v = f => {
      const el = root.querySelector('[data-n="' + pid + '|' + f + '"]');
      return el ? el.value.trim() : '';
    };
    const name = v('name');
    if (!name) {
      toast('Give the step an activity name first.');
      return;
    }
    const asel = root.querySelector('[data-n="' + pid + '|assignee"]');
    const t = {
      id: 'new',
      wbs: nextProjectWbs(p),
      name: name,
      sub: '',
      who: v('who'),
      assigneeId: asel ? asel.value : '',
      assignee: asel && asel.selectedIndex >= 0 ? asel.options[asel.selectedIndex].text : '',
      deliverable: '',
      due: v('due') || '',
      baseStart: v('start') || '',
      status: 'Not Started'
    };
    if (t.assignee.indexOf('unassigned') >= 0) t.assignee = '';
    p.tasks.push(t);
    projOpen.add(projKey(p));
    saveProjOpen();
    if (window.dvCreateTask) window.dvCreateTask(p, t);
    refresh();
  });
  root.querySelectorAll('[data-tdel]').forEach(b => b.onclick = () => {
    const [pid, tid] = b.dataset.tdel.split('|');
    const p = PROJECTS.find(x => x.id === pid);
    if (!p) return;
    const t = p.tasks.find(x => x.id === tid);
    if (!t) return;
    confirmAction({
      title: 'Delete step ' + (t.no || t.wbs) + '?',
      intro: 'A project step exists <b>once</b>, so deleting it is safe. The channel checklist ' + 'never allows a delete - only Out of scope - because those rows exist hundreds of times over.',
      impact: [ {
        label: 'Activity',
        before: '-',
        after: esc(t.name)
      }, {
        label: 'Steps left in this project',
        before: p.tasks.length,
        after: p.tasks.length - 1
      } ],
      danger: true,
      confirmLabel: 'Delete step',
      reversible: false,
      onConfirm() {
        p.tasks = p.tasks.filter(x => x !== t);
        if (window.dvDeleteTask) window.dvDeleteTask(t);
        refresh();
      }
    });
  });
  root.querySelectorAll('[data-pdel]').forEach(b => b.onclick = () => {
    const p = PROJECTS.find(x => x.id === b.dataset.pdel);
    if (!p) return;
    confirmAction({
      title: 'Delete ' + p.name + '?',
      intro: 'The project and all of its steps are removed.',
      impact: [ {
        label: 'Steps deleted with it',
        before: '-',
        after: p.tasks.length
      }, {
        label: 'Channel rows it gates',
        before: '-',
        after: gatedRows(p).rows
      } ],
      danger: true,
      confirmLabel: 'Delete project and ' + p.tasks.length + ' steps',
      reversible: false,
      onConfirm() {
        PROJECTS.splice(PROJECTS.indexOf(p), 1);
        if (window.dvDeleteProject) window.dvDeleteProject(p);
        refresh();
      }
    });
  });
}

function nextProjectWbs(p) {
  const ws = String(p.ws || '0').split('.')[0];
  let max = 0;
  p.tasks.forEach(t => {
    const m = String(t.wbs || '').match(/^(\d+)\.(\d+)/);
    if (m && m[1] === ws) max = Math.max(max, +m[2]);
  });
  return ws + '.' + (max + 1);
}

const SNAPSHOTS = [];

function takeSnapshot(date, note) {
  const s = score(scopedRows());
  let pe = 0, pa = 0;
  PROJECTS.forEach(p => {
    const x = projScore(p);
    pe += x.earned;
    pa += x.applicable;
  });
  SNAPSHOTS.push({
    date: date,
    scope: 'Overall',
    pct: s.pct,
    earned: s.earned,
    applicable: s.applicable,
    channels: scopedChannels().length,
    items: MASTER.filter(m => m.active).length,
    enablement: pa ? pe / pa * 100 : 0,
    note: note || ''
  });
}

(function seedSnapshots() {
  const live = score(scopedRows());
  const curve = [ 17.4, 21.8, 26.3, 30.1, 34.6, 33.2, 37.9, 41.5, 45 ];
  const notes = [ 'Baseline set', '', '', '', '', 'Master item added (15 to 16) - denominator grew', '', '', 'Wave 1 only' ];
  let d = addDays(TODAY, -2);
  while (d.getDay() !== 5) d = addDays(d, -1);
  const dates = [];
  for (let i = curve.length - 1; i >= 0; i--) dates.unshift(iso(addDays(d, -7 * (i + 1))));
  curve.forEach((p, i) => SNAPSHOTS.push({
    date: dates[i],
    scope: 'Overall',
    pct: p,
    earned: live.applicable * p / 100,
    applicable: live.applicable,
    channels: scopedChannels().length - (i < 6 ? 3 : 0),
    items: i < 5 ? 15 : 16,
    enablement: Math.max(0, p * .42),
    note: notes[i]
  }));
  takeSnapshot(iso(d), 'Latest scheduled run');
})();

let SNAP_VIEW = null;

function snapshotsByWeek(list) {
  const m = new Map;
  list.forEach(r => {
    const d = new Date(r.date + 'T00:00:00');
    const end = new Date(d);
    end.setDate(d.getDate() + (7 - (d.getDay() + 6) % 7 - 1));
    const key = iso(end);
    const prev = m.get(key);
    if (!prev || r.date >= prev.src) m.set(key, Object.assign({}, r, {
      date: key,
      src: r.date
    }));
  });
  return [ ...m.values() ].sort((x, y) => x.date < y.date ? -1 : 1);
}

function renderSnapshots() {
  if (!document.getElementById('snapTbl')) return;
  const all = SNAPSHOTS.slice().sort((x, y) => x.date < y.date ? -1 : 1);
  const weeks = snapshotsByWeek(all);
  const view = SNAP_VIEW || (weeks.length >= 3 ? 'week' : 'day');
  const rows = (view === 'week' ? weeks : all).slice(view === 'week' ? -12 : -14);
  const pick = '<div class="seg" role="group" aria-label="Snapshot period" style="margin-bottom:12px">' + '<button type="button" data-snapv="day" aria-pressed="' + (view === 'day') + '">By day</button>' + '<button type="button" data-snapv="week" aria-pressed="' + (view === 'week') + '">By week</button></div>';
  if (!rows.length) {
    document.getElementById('snapChart').innerHTML = pick + '<div class="hint">No snapshot has been recorded yet.</div>';
    document.getElementById('snapTbl').innerHTML = '';
    wireSnapView();
    return;
  }
  const max = Math.max(100, ...rows.map(r => r.pct));
  const W = 44, H = 120, gap = 8;
  const bars = rows.map((r, i) => {
    const h = Math.max(2, r.pct / max * H);
    const drop = i > 0 && r.pct < rows[i - 1].pct - .05;
    return '<g><rect x="' + i * (W + gap) + '" y="' + (H - h) + '" width="' + W + '" height="' + h + '" rx="3" fill="' + (drop ? '#a32d2d' : '#0f6e56') + '" opacity="' + (drop ? .85 : .9) + '"><title>' + r.date + ' - ' + f1(r.pct) + '%</title></rect>' + '<text x="' + (i * (W + gap) + W / 2) + '" y="' + (H - h - 5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#5b615c">' + f1(r.pct) + '</text>' + '<text x="' + (i * (W + gap) + W / 2) + '" y="' + (H + 13) + '" text-anchor="middle" font-size="9" fill="#8b918c">' + r.date.slice(5) + '</text></g>';
  }).join('');
  const span = all.length ? all[0].date + ' to ' + all[all.length - 1].date : '';
  document.getElementById('snapChart').innerHTML = pick + '<div class="scroll"><svg width="' + rows.length * (W + gap) + '" height="' + (H + 22) + '" role="img" ' + 'aria-label="Overall progress over time, most recent last">' + bars + '</svg></div>' + '<div class="hint">' + (window.SNAP_LOADED ? all.length + ' day' + (all.length === 1 ? '' : 's') + ' recorded (' + esc(span) + '). ' : 'Only the live figure so far - the stored history has not loaded. ') + 'A red bar is a ' + (view === 'week' ? 'week' : 'day') + ' where the percentage fell.</div>';
  let h = '<thead><tr><th>' + (view === 'week' ? 'Week ending' : 'Day') + '</th><th class="num">Channels %</th><th class="num">Change</th>' + '<th class="num">Tools %</th><th class="num">Channels in scope</th><th class="num">Master items</th><th>What changed</th></tr></thead><tbody>';
  rows.slice().reverse().forEach((r, idx, rev) => {
    const prev = rev[idx + 1] || null;
    const d = prev ? r.pct - prev.pct : null;
    const why = [];
    if (prev && r.items !== prev.items) why.push('master items ' + prev.items + ' &rarr; ' + r.items);
    if (prev && r.channels !== prev.channels) why.push('channels in scope ' + prev.channels + ' &rarr; ' + r.channels);
    if (d !== null && d < -.05 && !why.length) why.push('progress fell with no change in scope - a status was reverted');
    h += '<tr><td>' + r.date + (r.stored === false || !window.SNAP_LOADED ? ' <span class="pill n">live</span>' : r.date > iso(TODAY) ? ' <span class="pill n">so far</span>' : '') + '</td>' + '<td class="num"><b>' + f1(r.pct) + '</b></td>' + '<td class="num">' + (d === null ? '&mdash;' : '<span class="pill ' + (d < -.05 ? 'r' : d > .05 ? 'g' : 'n') + '">' + (d > 0 ? '+' : '') + f1(d) + '</span>') + '</td>' + '<td class="num">' + (r.enablement ? f1(r.enablement) : '&mdash;') + '</td><td class="num">' + (r.channels || '&mdash;') + '</td><td class="num">' + (r.items || '&mdash;') + '</td>' + '<td>' + (why.join('; ') || '<span class="hint" style="margin:0">&mdash;</span>') + '</td></tr>';
  });
  document.getElementById('snapTbl').innerHTML = h + '</tbody>';
  wireSnapView();
}

function wireSnapView() {
  document.querySelectorAll('[data-snapv]').forEach(b => b.onclick = () => {
    SNAP_VIEW = b.dataset.snapv;
    renderSnapshots();
  });
}

const _baseRefresh = refresh;

refresh = function() {
  _baseRefresh();
  if (paneShown('pane-proj')) renderProjects();
  if (paneShown('pane-weekly')) {
    renderStatusFix();
    renderWeekAhead();
    renderBlockers();
    renderRisk();
    renderSnapshots();
  }
  if (paneShown('pane-assignee')) {
    renderMyReport();
    renderDistribution();
  }
  try {
    enhanceSelects();
  } catch (e) {
    console.error('combo', e);
  }
};

const _snapBtn = document.getElementById('btnSnap');

if (_snapBtn) _snapBtn.onclick = () => {
  const prev = SNAPSHOTS[SNAPSHOTS.length - 1];
  takeSnapshot(iso(TODAY), 'Manual snapshot');
  const now = SNAPSHOTS[SNAPSHOTS.length - 1];
  const d = now.pct - prev.pct;
  renderSnapshots();
  toast('Snapshot written for ' + now.date + ' at <b>' + f1(now.pct) + '%</b> (' + (d >= 0 ? '+' : '') + f1(d) + ' on the previous row). ' + 'It is immutable - later edits move the live number but never this one, which is what keeps the trend readable after a master or channel change.');
};

$('#niPhase').innerHTML = '<option value="">&mdash; choose a workstream &mdash;</option>' + PHASES.map(x => '<option>' + esc(x) + '</option>').join('');

watchSelects();

const _addProj = document.getElementById('btnAddProj');

if (_addProj) _addProj.onclick = () => {
  const name = ($('#npName') || {}).value ? $('#npName').value.trim() : '';
  if (!name) {
    toast('Give the project a name first.');
    return;
  }
  const p = {
    id: 'new',
    code: '',
    name: name,
    ws: ($('#npWs') || {}).value || '',
    owner: readSelect($('#npOwner')),
    desc: ($('#npDesc') || {}).value || '',
    gates: [],
    tasks: []
  };
  PROJECTS.push(p);
  if (window.dvCreateProject) window.dvCreateProject(p);
  refresh();
};

if ($('#btnWeekExport')) $('#btnWeekExport').onclick = exportWeekly;

try {
  refresh();
} catch (e) {
  console.error('initial render failed', e);
}

[ 'myWho', 'myBasis', 'myPeriod', 'myFrom', 'myTo' ].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.onchange = renderMyReport;
});

if (document.getElementById('myExport')) document.getElementById('myExport').onclick = () => exportMyReport();

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#distToggle [data-dist]');
  if (!b) return;
  setDistMode(b.dataset.dist);
  renderDistribution();
});

const BU_BLANK = () => ({
  status: '',
  reason: '',
  start: {
    m: '',
    v: ''
  },
  due: {
    m: '',
    v: ''
  },
  actualStart: {
    m: '',
    v: ''
  },
  actualEnd: {
    m: '',
    v: ''
  }
});

const BA = {
  mode: 'assign',
  chg: BU_BLANK(),
  step: 'who',
  who: null,
  sel: new Set,
  open: new Set,
  group: 'team',
  f: {
    q: '',
    teams: new Set,
    chans: new Set,
    item: '',
    type: '',
    act: '',
    status: 'open',
    cur: ''
  },
  whoQ: '',
  busy: false,
  done: null,
  view: null,
  t: 0
};

const baClosed = st => st === 'Done' || st === 'N/A' || st === 'Out of scope';

const baHeld = i => !!(i.assigneeId || i.assignee);

const baIsTarget = i => BA.mode === 'assign' && !!BA.who && !!i.assigneeId && i.assigneeId === BA.who.id;

const BU_DATES = [ [ 'start', 'Baseline start' ], [ 'due', 'Baseline end (due)' ], [ 'actualStart', 'Actual start' ], [ 'actualEnd', 'Actual end' ] ];

const BU_STATUSES = [ 'Not Started', 'In Progress', 'Blocked', 'Done', 'Out of scope' ];

function buPlan(i) {
  const C = BA.chg;
  const b = {
    status: i.status || 'Not Started',
    pct: Number(i.pct || 0),
    start: i.start || '',
    due: i.due || '',
    actualStart: i.actualStart || '',
    actualEnd: i.actualEnd || '',
    remarks: i.remarks || ''
  };
  const a = Object.assign({}, b);
  BU_DATES.forEach(([f]) => {
    const c = C[f];
    if (c.m === 'set' && c.v) a[f] = c.v; else if (c.m === 'clear') a[f] = '';
  });
  let err = '';
  if (C.status) {
    a.status = C.status;
    if (a.status === 'Done') {
      a.pct = 100;
      if (!a.actualEnd) a.actualEnd = iso(TODAY);
      if (!a.actualStart) a.actualStart = a.actualEnd;
    } else if (a.status === 'Not Started') {
      a.pct = 0;
      if (C.actualStart.m === 'set' || C.actualEnd.m === 'set') err = 'Not Started cannot carry an actual date';
      a.actualStart = '';
      a.actualEnd = '';
    } else if (a.status === 'In Progress' || a.status === 'Blocked') {
      if (C.actualEnd.m === 'set') err = a.status + ' cannot carry an actual end - that would make it Done';
      a.actualEnd = '';
      if (a.pct >= 100) a.pct = 50;
    }
  } else if (a.status !== 'N/A' && a.status !== 'Out of scope') {
    if (a.actualEnd && a.actualEnd !== b.actualEnd) {
      a.status = 'Done';
      a.pct = 100;
      if (!a.actualStart) a.actualStart = a.actualEnd;
    } else if (!a.actualEnd && b.actualEnd && a.status === 'Done') {
      a.status = a.actualStart ? 'In Progress' : 'Not Started';
      a.pct = a.actualStart ? 50 : 0;
    }
    if (a.actualStart && !b.actualStart && a.status === 'Not Started') {
      a.status = 'In Progress';
      if (!a.pct) a.pct = 10;
    }
    if (!a.actualStart && b.actualStart && a.status === 'In Progress' && !a.actualEnd && !a.pct) {
      a.status = 'Not Started';
    }
  }
  if (a.status === 'Blocked' && C.reason.trim() && !b.remarks.trim()) a.remarks = C.reason.trim();
  if (!err && a.start && a.due && a.due < a.start) err = 'baseline end ' + a.due + ' is before baseline start ' + a.start;
  if (!err && a.actualStart && a.actualEnd && a.actualEnd < a.actualStart) err = 'actual end ' + a.actualEnd + ' is before actual start ' + a.actualStart;
  const fields = [ 'status', 'start', 'due', 'actualStart', 'actualEnd', 'remarks', 'pct' ].filter(k => a[k] !== b[k]);
  return {
    b: b,
    a: a,
    fields: fields,
    err: err
  };
}

function buChosen() {
  const C = BA.chg;
  return !!C.status || BU_DATES.some(([f]) => C[f].m === 'clear' || C[f].m === 'set' && C[f].v);
}

function buFormError() {
  const C = BA.chg, v = f => C[f].m === 'set' ? C[f].v : '';
  for (const [f, l] of BU_DATES) if (C[f].m === 'set' && !C[f].v) return 'Pick a date for ' + l + ', or set it back to Leave as is.';
  if (v('start') && v('due') && v('due') < v('start')) return 'Baseline end is before baseline start.';
  if (v('actualStart') && v('actualEnd') && v('actualEnd') < v('actualStart')) return 'Actual end is before actual start.';
  if (C.status === 'Not Started' && (v('actualStart') || v('actualEnd'))) return 'Not Started cannot carry actual dates.';
  if ((C.status === 'In Progress' || C.status === 'Blocked') && v('actualEnd')) return 'An actual end means Done - choose Done, or leave Actual end alone.';
  return '';
}

function buSummary() {
  const C = BA.chg, out = [];
  if (C.status) out.push('Status &rarr; <b>' + esc(C.status) + '</b>');
  BU_DATES.forEach(([f, l]) => {
    if (C[f].m === 'set' && C[f].v) out.push(l + ' &rarr; <b>' + esc(C[f].v) + '</b>');
    if (C[f].m === 'clear') out.push(l + ' <b>cleared</b>');
  });
  return out.join(' &middot; ');
}

const BU_LABEL = {
  status: 'Status',
  start: 'Baseline start',
  due: 'Baseline end',
  actualStart: 'Actual start',
  actualEnd: 'Actual end',
  remarks: 'Remarks',
  pct: '% done'
};

const baNo = m => m.no || m.wbs || '';

function baUsers() {
  return USERS.length ? USERS : ALL_EMAILS.map(e => ({
    id: e,
    name: e,
    email: e
  }));
}

function baAll() {
  const out = [];
  for (let k = 0; k < INSTANCES.length; k++) {
    const i = INSTANCES[k], c = chOf(i.chId);
    if (!inScope(c)) continue;
    const m = itOf(i.itemId);
    if (!m) continue;
    out.push({
      i: i,
      m: m,
      c: c,
      t: byId(TEAMS, c.teamId) || {
        id: '',
        name: '(no team)'
      }
    });
  }
  const k2 = x => String(x).toLowerCase();
  return out.sort((a, b) => k2(a.t.name).localeCompare(k2(b.t.name)) || k2(a.c.name).localeCompare(k2(b.c.name)) || byWbs({
    wbs: baNo(a.m)
  }, {
    wbs: baNo(b.m)
  }));
}

function baPass(x) {
  const F = BA.f, st = x.i.status || 'Not Started';
  if (F.status === 'open' && baClosed(st)) return false;
  if (F.status && F.status !== 'open' && F.status !== 'all' && st !== F.status) return false;
  if (F.teams.size && !F.teams.has(x.c.teamId)) return false;
  if (F.chans.size && !F.chans.has(x.c.id)) return false;
  if (F.item && x.m.id !== F.item) return false;
  if (F.type && (x.c.type || 'Standard') !== F.type) return false;
  if (F.act && x.c.action !== F.act) return false;
  if (F.cur === 'none' && baHeld(x.i)) return false;
  if (F.cur === 'other' && (!baHeld(x.i) || baIsTarget(x.i))) return false;
  if (F.q) {
    const hay = (baNo(x.m) + ' ' + x.m.name + ' ' + x.c.name + ' ' + x.t.name + ' ' + (x.i.assignee || '')).toLowerCase();
    if (hay.indexOf(F.q) < 0) return false;
  }
  return true;
}

function baBuild() {
  const rows = baAll().filter(baPass), groups = [], gi = {};
  rows.forEach(x => {
    let gk, gname, gsub, sk, sname, ssub;
    if (BA.group === 'item') {
      gk = 'm' + x.m.id;
      gname = x.m.name;
      gsub = baNo(x.m);
      sk = null;
    } else {
      gk = 't' + x.t.id;
      gname = x.t.name;
      gsub = '';
      sk = 'c' + x.c.id;
      sname = x.c.name;
      ssub = x.c.type || 'Standard';
    }
    let g = gi[gk];
    if (!g) {
      g = gi[gk] = {
        key: gk,
        name: gname,
        sub: gsub,
        rows: [],
        subs: [],
        si: {}
      };
      groups.push(g);
    }
    g.rows.push(x);
    if (sk) {
      let s = g.si[sk];
      if (!s) {
        s = g.si[sk] = {
          key: sk,
          name: sname,
          sub: ssub,
          action: x.c.action,
          rows: []
        };
        g.subs.push(s);
      }
      s.rows.push(x);
    }
  });
  if (BA.group === 'item') groups.sort((a, b) => byWbs({
    wbs: a.sub
  }, {
    wbs: b.sub
  }));
  BA.view = {
    rows: rows,
    groups: groups
  };
  return BA.view;
}

const baPickable = rows => rows.filter(x => !baIsTarget(x.i));

function baTeamOpts() {
  return TEAMS.filter(t => CHANNELS.some(c => c.teamId === t.id && inScope(c))).sort((a, b) => String(a.name).localeCompare(String(b.name))).map(t => [ t.id, t.name, '' ]);
}

function baChanOpts() {
  const F = BA.f;
  return CHANNELS.filter(c => inScope(c) && (!F.teams.size || F.teams.has(c.teamId))).map(c => [ c.id, c.name, (byId(TEAMS, c.teamId) || {}).name || '' ]).sort((a, b) => String(a[2]).localeCompare(String(b[2])) || String(a[1]).localeCompare(String(b[1])));
}

function baMsLabel(k) {
  const set = BA.f[k], all = k === 'teams' ? 'All teams' : 'All channels';
  if (!set.size) return all;
  const opts = k === 'teams' ? baTeamOpts() : baChanOpts();
  const names = opts.filter(o => set.has(o[0])).map(o => o[1]);
  return names.length === 1 ? names[0] : set.size + (k === 'teams' ? ' teams' : ' channels');
}

function baMsOptsHTML(k) {
  const set = BA.f[k], q = (BA['msq_' + k] || '').toLowerCase();
  const opts = (k === 'teams' ? baTeamOpts() : baChanOpts()).filter(o => !q || (o[1] + ' ' + o[2]).toLowerCase().indexOf(q) >= 0);
  return opts.length ? opts.map(o => '<label class="ba-msopt"><input type="checkbox" data-msopt="' + k + '" value="' + esc(o[0]) + '"' + (set.has(o[0]) ? ' checked' : '') + '><span>' + esc(o[1]) + (o[2] ? '<span class="hint" style="margin:0"> &middot; ' + esc(o[2]) + '</span>' : '') + '</span></label>').join('') : '<div class="hint" style="padding:6px 8px">No match.</div>';
}

function baMsHTML(k, label) {
  return '<div class="ba-ms"><span>' + label + '</span>' + '<button type="button" class="ba-msbtn' + (BA.f[k].size ? ' on' : '') + '" data-msbtn="' + k + '" aria-haspopup="true">' + '<span data-mslbl="' + k + '">' + esc(baMsLabel(k)) + '</span><span aria-hidden="true">&#9662;</span></button>' + '<div class="ba-mspop" data-mspop="' + k + '" hidden>' + '<input type="search" data-msq="' + k + '" placeholder="Find ' + (k === 'teams' ? 'a team' : 'a channel') + '&hellip;">' + '<div class="ba-msopts" data-msopts="' + k + '">' + baMsOptsHTML(k) + '</div>' + '<div class="ba-msact"><button type="button" class="linkb" data-msall="' + k + '">Select all listed</button>' + '<button type="button" class="linkb" data-msnone="' + k + '">Clear</button>' + '<span style="flex:1"></span><button type="button" class="b" data-msdone="1">Done</button></div>' + '</div></div>';
}

function baMsRefresh(k) {
  const l = document.querySelector('[data-mslbl="' + k + '"]');
  if (l) l.textContent = baMsLabel(k);
  const b = document.querySelector('[data-msbtn="' + k + '"]');
  if (b) b.classList.toggle('on', !!BA.f[k].size);
  const o = document.querySelector('[data-msopts="' + k + '"]');
  if (o) o.innerHTML = baMsOptsHTML(k);
}

function baMsClose() {
  document.querySelectorAll('[data-mspop]').forEach(p => {
    p.hidden = true;
  });
}

function baRowHTML(x) {
  const st = x.i.status || 'Not Started', mine = baIsTarget(x.i);
  const where = BA.group === 'item' ? '<span class="ba-where"><b>' + esc(x.c.name) + '</b><span class="hint" style="margin:0"> &middot; ' + esc(x.t.name) + '</span></span>' : '<span class="ba-where"><span class="code">' + esc(baNo(x.m)) + '</span> ' + esc(x.m.name) + '</span>';
  return '<label class="ba-row' + (mine ? ' mine' : '') + '">' + '<input type="checkbox" data-row="' + esc(x.i.id) + '"' + (mine ? ' disabled' : BA.sel.has(x.i.id) ? ' checked' : '') + '>' + where + '<span class="pill ' + statusPillClass(st) + '">' + esc(st) + '</span>' + '<span class="ba-cur">' + (mine ? '<b>already theirs</b>' : baHeld(x.i) ? esc(x.i.assignee || 'assigned') : '<i>unassigned</i>') + '</span>' + (BA.mode === 'edit' ? '<span class="ba-dates"><span>Plan ' + (x.i.start ? esc(x.i.start) : '&mdash;') + ' &rarr; ' + (x.i.due ? esc(x.i.due) : '&mdash;') + '</span>' + '<span>Actual ' + (x.i.actualStart ? esc(x.i.actualStart) : '&mdash;') + ' &rarr; ' + (x.i.actualEnd ? esc(x.i.actualEnd) : '&mdash;') + '</span></span>' : '<span class="ba-due">' + (x.i.due ? esc(x.i.due) : '&mdash;') + '</span>') + '</label>';
}

function baListHTML() {
  const v = baBuild();
  if (!v.rows.length) return '<div class="ba-empty">Nothing matches these filters.</div>';
  const sig = BA.group + '|' + JSON.stringify(BA.f, (k, x) => x instanceof Set ? [ ...x ].sort() : x);
  if (sig !== BA.openSig) {
    BA.openSig = sig;
    if (v.rows.length <= 150) v.groups.forEach(g => BA.open.add(g.key));
  }
  return v.groups.map(g => {
    const open = BA.open.has(g.key);
    let body = '';
    if (open) {
      body = g.subs.length ? g.subs.map(s => '<div class="ba-sub"><label class="ba-subh"><input type="checkbox" data-sub="' + esc(g.key + '|' + s.key) + '">' + '<b>' + esc(s.name) + '</b><span class="chip">' + esc(s.sub) + '</span>' + (s.action ? '<span class="chip">' + (s.action === 'Add' ? 'New' : esc(s.action)) + '</span>' : '') + '<span class="ba-cnt" data-cnt="' + esc(g.key + '|' + s.key) + '"></span></label>' + s.rows.map(baRowHTML).join('') + '</div>').join('') : g.rows.map(baRowHTML).join('');
    }
    return '<div class="ba-grp' + (open ? ' open' : '') + '">' + '<div class="ba-gh"><input type="checkbox" data-grp="' + esc(g.key) + '" title="Select every activity shown in this group">' + '<button type="button" class="ba-tog" data-tog="' + esc(g.key) + '"' + ' aria-expanded="' + open + '">' + '<span class="ba-car">' + (open ? '&#9662;' : '&#9656;') + '</span>' + (g.sub ? '<span class="code">' + esc(g.sub) + '</span> ' : '') + esc(g.name) + '</button>' + '<span class="ba-cnt" data-cnt="' + esc(g.key) + '"></span></div>' + (open ? '<div class="ba-gb">' + body + '</div>' : '') + '</div>';
  }).join('');
}

function baRowsOf(key) {
  const v = BA.view;
  if (!v) return [];
  const [gk, sk] = key.split('|');
  const g = v.groups.find(x => x.key === gk);
  if (!g) return [];
  if (!sk) return g.rows;
  const s = g.subs.find(x => x.key === sk);
  return s ? s.rows : [];
}

function baSync() {
  const ov = document.getElementById('baOv');
  if (!ov || !BA.view) return;
  const setBox = (el, rows) => {
    const p = baPickable(rows), n = p.filter(x => BA.sel.has(x.i.id)).length;
    el.checked = !!p.length && n === p.length;
    el.indeterminate = n > 0 && n < p.length;
    el.disabled = !p.length;
    return {
      n: n,
      of: p.length
    };
  };
  ov.querySelectorAll('[data-grp]').forEach(el => {
    const r = setBox(el, baRowsOf(el.dataset.grp));
    const c = ov.querySelector('[data-cnt="' + el.dataset.grp + '"]');
    if (c) c.innerHTML = r.n ? '<b>' + r.n + '</b> of ' + r.of + ' selected' : r.of + ' activit' + (r.of === 1 ? 'y' : 'ies');
  });
  ov.querySelectorAll('[data-sub]').forEach(el => {
    const r = setBox(el, baRowsOf(el.dataset.sub));
    const c = ov.querySelector('[data-cnt="' + el.dataset.sub + '"]');
    if (c) c.textContent = r.n ? r.n + ' of ' + r.of : r.of + '';
  });
  ov.querySelectorAll('[data-row]').forEach(el => {
    if (!el.disabled) el.checked = BA.sel.has(el.dataset.row);
  });
  const all = baAll(), picked = all.filter(x => BA.sel.has(x.i.id));
  const shown = new Set(BA.view.rows.map(x => x.i.id));
  const hidden = picked.filter(x => !shown.has(x.i.id)).length;
  const chs = new Set(picked.map(x => x.c.id)).size, tms = new Set(picked.map(x => x.t.id)).size;
  const moving = picked.filter(x => baHeld(x.i)).length;
  const pv = baPickable(BA.view.rows);
  setHTML('baShown', '<b>' + BA.view.rows.length + '</b> shown in ' + new Set(BA.view.rows.map(x => x.c.id)).size + ' channels');
  const sa = document.getElementById('baSelShown');
  if (sa) {
    sa.textContent = 'Select all shown (' + pv.length + ')';
    sa.disabled = !pv.length;
  }
  setHTML('baFoot', picked.length ? '<b>' + picked.length + '</b> selected &middot; ' + chs + ' channel' + (chs === 1 ? '' : 's') + ' &middot; ' + tms + ' team' + (tms === 1 ? '' : 's') + (moving && BA.mode === 'assign' ? ' &middot; <span style="color:var(--fold)">' + moving + ' held by someone else now</span>' : '') + (hidden ? ' &middot; <span class="hint" style="margin:0">' + hidden + ' hidden by filters</span>' : '') : '<span class="hint" style="margin:0">Tick activities, a whole channel, a team or an activity group.</span>');
  const go = document.getElementById('baNext');
  if (go) {
    go.disabled = !picked.length;
    go.textContent = 'Review ' + (picked.length || '') + ' →';
  }
}

function baRenderList() {
  const box = document.getElementById('baList');
  if (!box) return;
  const top = box.scrollTop;
  box.innerHTML = baListHTML();
  box.scrollTop = top;
  baSync();
}

function baWhoHTML() {
  const openBy = {};
  baAll().forEach(x => {
    if (x.i.assigneeId && !baClosed(x.i.status)) openBy[x.i.assigneeId] = (openBy[x.i.assigneeId] || 0) + 1;
  });
  const q = BA.whoQ.toLowerCase();
  const list = baUsers().filter(u => !q || (u.name + ' ' + (u.email || '')).toLowerCase().indexOf(q) >= 0).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const ini = n => String(n || '?').split(/[\s.@_-]+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('');
  return list.slice(0, 120).map(u => '<button type="button" class="ba-person" data-who="' + esc(u.id) + '">' + '<span class="ba-av">' + esc(ini(u.name)) + '</span>' + '<span class="ba-pn"><b>' + esc(u.name) + '</b><span>' + esc(u.email || '') + '</span></span>' + '<span class="ba-load">' + (openBy[u.id] ? openBy[u.id] + ' open' : 'no open work') + '</span></button>').join('') + (list.length > 120 ? '<div class="hint">' + (list.length - 120) + ' more &mdash; keep typing to narrow it.</div>' : '') + (list.length ? '' : '<div class="ba-empty">Nobody matches &ldquo;' + esc(BA.whoQ) + '&rdquo;.</div>');
}

function baShell(inner, wide, fit) {
  let ov = document.getElementById('baOv');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'baOv';
    ov.className = 'ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Bulk assign');
    document.body.appendChild(ov);
    ov.addEventListener('mousedown', e => {
      if (e.target === ov && !BA.busy && !BA.sel.size) baClose();
    });
    baWire(ov);
  }
  ov.innerHTML = '<div class="modal ba-modal' + (wide ? ' wide' : '') + (fit ? ' fit' : '') + '">' + inner + '</div>';
  ov.hidden = false;
  ov.style.display = 'flex';
  return ov;
}

function baClose() {
  const ov = document.getElementById('baOv');
  if (!ov || BA.busy) return;
  ov.hidden = true;
  ov.style.display = 'none';
}

function baHead(title, sub) {
  return '<div class="ba-head"><div><h2>' + title + '</h2>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + '<button type="button" class="ba-x" data-ba="close" aria-label="Close">&times;</button></div>';
}

function baSteps(n) {
  return '<div class="ba-steps">' + [ BA.mode === 'edit' ? 'Changes' : 'Person', 'Activities', 'Review' ].map((s, k) => '<span class="' + (k + 1 === n ? 'on' : k + 1 < n ? 'past' : '') + '">' + (k + 1) + '. ' + s + '</span>').join('') + '</div>';
}

function openBulkAssign() {
  openBulk('assign');
}

function openBulk(mode) {
  if (!INSTANCES.length) {
    toast('The checklist has not loaded yet &mdash; try again in a moment.');
    return;
  }
  if (BA.mode !== mode) {
    BA.sel.clear();
    BA.mode = mode;
  }
  BA.done = null;
  BA.step = mode === 'edit' ? 'chg' : BA.who ? 'pick' : 'who';
  baShow();
}

function buFormHTML() {
  const C = BA.chg, err = buFormError();
  const row = (f, l) => '<div class="bu-row"><label class="bu-l" for="bu_' + f + '">' + l + '</label>' + '<select data-chgm="' + f + '" aria-label="' + l + '">' + [ [ '', 'Leave as is' ], [ 'set', 'Set to' ], [ 'clear', 'Clear' ] ].map(o => '<option value="' + o[0] + '"' + (C[f].m === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' + '<input type="date" id="bu_' + f + '" data-chgv="' + f + '" value="' + esc(C[f].v) + '"' + (C[f].m === 'set' ? '' : ' disabled') + '></div>';
  return '<div class="bu-form">' + '<div class="bu-row"><label class="bu-l" for="bu_status">Status</label>' + '<select id="bu_status" data-chg="status"><option value="">Leave as is</option>' + BU_STATUSES.map(s => '<option' + (C.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select><span></span></div>' + (C.status === 'Blocked' ? '<div class="bu-row"><label class="bu-l" for="bu_reason">Blocked because</label>' + '<input id="bu_reason" data-chg="reason" value="' + esc(C.reason) + '" placeholder="Written into Remarks on activities that have none" style="grid-column:2 / 4"></div>' : '') + BU_DATES.map(([f, l]) => row(f, l)).join('') + '</div>' + '<div class="hint" style="margin-top:10px">Same rules as editing one activity: an <b>actual end</b> makes it Done, an ' + '<b>actual start</b> moves Not Started to In Progress, and <b>Done</b> fills a missing actual end with today. ' + 'Anything left as is stays exactly as it is on each activity.</div>' + (err ? '<div class="warnbox" style="margin-top:10px">' + esc(err) + '</div>' : '');
}

function baShow() {
  const ovEl = document.getElementById('baOv');
  if (ovEl) ovEl.setAttribute('aria-label', BA.mode === 'edit' ? 'Bulk update' : 'Bulk assign');
  if (BA.step === 'chg') {
    const ready = buChosen() && !buFormError();
    baShell(baHead('Bulk update', 'Choose what to change. You pick the activities next.') + baSteps(1) + '<div id="buForm" style="margin-top:12px">' + buFormHTML() + '</div>' + '<div class="ba-bar"><span style="flex:1"></span><button class="b" data-ba="close">Cancel</button>' + '<button class="b pri" id="buNext" data-ba="pickact"' + (ready ? '' : ' disabled') + '>Choose activities &rarr;</button></div>');
    return;
  }
  if (BA.step === 'who') {
    baShell(baHead('Bulk assign', 'Choose who the work is going to. You pick the activities next.') + baSteps(1) + '<input type="search" id="baWhoQ" placeholder="Search people by name or email&hellip;" value="' + esc(BA.whoQ) + '" style="width:100%;margin-top:12px">' + '<div class="ba-people" id="baPeople">' + baWhoHTML() + '</div>' + '<div class="ba-bar"><span style="flex:1"></span><button class="b" data-ba="close">Cancel</button></div>');
    const q = document.getElementById('baWhoQ');
    if (q) {
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
    }
    return;
  }
  if (BA.step === 'pick') {
    const F = BA.f;
    const items = MASTER.filter(m => m.active).slice().sort((a, b) => byWbs({
      wbs: baNo(a)
    }, {
      wbs: baNo(b)
    }));
    const sel = (id, label, opts) => '<label><span>' + label + '</span><select data-bf="' + id + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (F[id] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
    baShell((BA.mode === 'edit' ? baHead('Bulk update', buSummary() + ' &middot; <button type="button" class="linkb" data-ba="chg">change what</button>') : baHead('Bulk assign to ' + esc(BA.who.name), esc(BA.who.email || '') + ' &middot; <button type="button" class="linkb" data-ba="who">change person</button>')) + baSteps(2) + '<div class="ba-mode" role="group" aria-label="Group by">' + '<span>Group by</span>' + '<button type="button" data-grpby="team" class="' + (BA.group === 'team' ? 'on' : '') + '">Team &rsaquo; Channel</button>' + '<button type="button" data-grpby="item" class="' + (BA.group === 'item' ? 'on' : '') + '">Activity</button>' + '<span class="hint" style="margin:0">' + (BA.group === 'item' ? BA.mode === 'edit' ? 'One activity across every team and channel &mdash; tick the group to schedule it the same everywhere.' : 'One activity across every team and channel &mdash; tick the group to give it to the same person everywhere.' : 'Tick a team or a channel to take everything in it.') + '</span></div>' + '<div class="ba-filters">' + '<label class="grow"><span>Search</span><input type="search" data-bf="q" value="' + esc(F.q) + '" placeholder="Activity, channel, team or current assignee&hellip;"></label>' + sel('item', 'Activity', [ [ '', 'All activities' ] ].concat(items.map(m => [ m.id, (baNo(m) ? baNo(m) + '  ' : '') + m.name ]))) + baMsHTML('teams', 'Teams') + baMsHTML('chans', 'Channels') + sel('type', 'Channel type', [ [ '', 'All' ], [ 'Standard', 'Standard' ], [ 'Private', 'Private' ], [ 'Shared', 'Shared' ] ]) + sel('act', 'Action', [ [ '', 'All' ], [ 'Add', 'New' ], [ 'Keep', 'Keep' ] ]) + sel('status', 'Status', [ [ 'open', 'Open work' ], [ 'Not Started', 'Not Started' ], [ 'In Progress', 'In Progress' ], [ 'Blocked', 'Blocked' ], [ 'all', 'All, incl. Done / N/A / Out of scope' ] ]) + sel('cur', 'Held by', [ [ '', 'Anyone' ], [ 'none', 'Unassigned only' ], [ 'other', 'Someone else' ] ]) + '</div>' + '<div class="ba-tools"><span id="baShown"></span><span style="flex:1"></span>' + '<button type="button" class="linkb" id="baSelShown">Select all shown</button>' + '<button type="button" class="linkb" data-ba="unshown">Clear shown</button>' + '<button type="button" class="linkb" data-ba="expand">Expand all</button>' + '<button type="button" class="linkb" data-ba="collapse">Collapse all</button>' + '<button type="button" class="linkb" data-ba="reset">Reset filters</button></div>' + '<div class="ba-list' + (BA.mode === 'edit' ? ' edit' : '') + '" id="baList"></div>' + '<div class="ba-bar"><div id="baFoot"></div><span style="flex:1"></span>' + '<button class="b" data-ba="clear">Clear selection</button>' + '<button class="b" data-ba="close">Cancel</button>' + '<button class="b pri" id="baNext" data-ba="review" disabled>Review</button></div>', true);
    baRenderList();
    return;
  }
  if (BA.step === 'review' && BA.mode === 'edit') {
    const picked = baAll().filter(x => BA.sel.has(x.i.id)).map(x => Object.assign({
      p: buPlan(x.i)
    }, x));
    const go = picked.filter(x => !x.p.err && x.p.fields.length);
    const bad = picked.filter(x => x.p.err), same = picked.filter(x => !x.p.err && !x.p.fields.length);
    const chs = new Set(go.map(x => x.c.id)).size;
    const show = (f, v) => v ? esc(v) : '<i class="hint" style="margin:0">blank</i>';
    const diff = x => x.p.err ? '<span class="pill r">Not applied</span> <span class="wk-sub" style="display:inline">' + esc(x.p.err) + '</span>' : !x.p.fields.length ? '<span class="hint" style="margin:0">already like this &mdash; nothing to change</span>' : x.p.fields.filter(f => f !== 'pct').map(f => '<div class="bu-d"><span>' + BU_LABEL[f] + '</span> ' + '<s>' + show(f, x.p.b[f]) + '</s> &rarr; <b>' + show(f, x.p.a[f]) + '</b></div>').join('');
    baShell(baHead('Review: update ' + go.length + ' activit' + (go.length === 1 ? 'y' : 'ies'), buSummary()) + baSteps(3) + '<div class="stats" style="margin:14px 0 0">' + stat(go.length, 'Will change', 'across ' + chs + ' channel' + (chs === 1 ? '' : 's')) + stat(same.length, 'Already like this', same.length ? 'left as they are' : 'none') + stat(bad.length, 'Cannot apply', bad.length ? 'see the reason on each' : 'none') + '</div>' + '<div class="okbox" style="margin-top:12px">Only the fields shown below are written. Assignee, weights, the checklist ' + 'master and anything left as is stay exactly as they are. Each change is logged, and you can undo the whole batch from the next screen.</div>' + '<div class="ba-list" style="max-height:44vh;flex:none"><table class="ba-rev"><thead><tr><th>Team</th><th>Channel</th><th>Activity</th><th>Change</th><th></th></tr></thead><tbody>' + picked.map(x => '<tr' + (x.p.err ? ' class="bu-bad"' : '') + '><td>' + esc(x.t.name) + '</td><td>' + esc(x.c.name) + '</td>' + '<td><span class="code">' + esc(baNo(x.m)) + '</span> ' + esc(x.m.name) + '</td>' + '<td>' + diff(x) + '</td>' + '<td><button type="button" class="linkb" data-unpick="' + esc(x.i.id) + '" title="Leave this one as it is">remove</button></td></tr>').join('') + '</tbody></table></div>' + '<div class="ba-bar"><button class="b" data-ba="back">&larr; Back to selection</button><span style="flex:1"></span>' + '<button class="b" data-ba="close">Cancel</button>' + '<button class="b pri" data-ba="save"' + (go.length ? '' : ' disabled') + '>Save ' + go.length + ' update' + (go.length === 1 ? '' : 's') + '</button></div>', true, true);
    return;
  }
  if (BA.step === 'review') {
    const picked = baAll().filter(x => BA.sel.has(x.i.id));
    const from = {};
    picked.forEach(x => {
      const k = baHeld(x.i) ? x.i.assignee || 'assigned' : 'Unassigned';
      from[k] = (from[k] || 0) + 1;
    });
    const chs = new Set(picked.map(x => x.c.id)).size, tms = new Set(picked.map(x => x.t.id)).size;
    const moving = picked.filter(x => baHeld(x.i)).length;
    baShell(baHead('Review: ' + picked.length + ' activit' + (picked.length === 1 ? 'y' : 'ies') + ' to ' + esc(BA.who.name), 'Nothing is saved until you press Save.') + baSteps(3) + '<div class="stats" style="margin:14px 0 0">' + stat(picked.length, 'Activities', 'across ' + chs + ' channel' + (chs === 1 ? '' : 's') + ' in ' + tms + ' team' + (tms === 1 ? '' : 's')) + stat(picked.length - moving, 'Unassigned now', 'gain an owner') + stat(moving, 'Held by someone else', moving ? 'will move to ' + BA.who.name : 'none') + '</div>' + '<div class="ba-from">' + Object.keys(from).sort((a, b) => from[b] - from[a]).map(k => '<span class="chip">' + esc(k) + ' &rarr; ' + esc(BA.who.name) + ': <b>' + from[k] + '</b></span>').join(' ') + '</div>' + '<div class="okbox" style="margin-top:12px">Only the <b>Assignee</b> is written. Status, dates, % done, remarks, ' + 'weights and the checklist master stay exactly as they are. Each change is logged, and you can undo the whole batch from the next screen.</div>' + '<div class="ba-list" style="max-height:44vh;flex:none"><table class="ba-rev"><thead><tr><th>Team</th><th>Channel</th><th>Activity</th><th>Now</th><th>After</th><th></th></tr></thead><tbody>' + picked.map(x => '<tr><td>' + esc(x.t.name) + '</td><td>' + esc(x.c.name) + '</td>' + '<td><span class="code">' + esc(baNo(x.m)) + '</span> ' + esc(x.m.name) + '</td>' + '<td>' + (baHeld(x.i) ? '<span style="color:var(--fold)">' + esc(x.i.assignee || 'assigned') + '</span>' : '<i class="hint" style="margin:0">unassigned</i>') + '</td>' + '<td><b>' + esc(BA.who.name) + '</b></td>' + '<td><button type="button" class="linkb" data-unpick="' + esc(x.i.id) + '" title="Leave this one as it is">remove</button></td></tr>').join('') + '</tbody></table></div>' + '<div class="ba-bar"><button class="b" data-ba="back">&larr; Back to selection</button><span style="flex:1"></span>' + '<button class="b" data-ba="close">Cancel</button>' + '<button class="b pri" data-ba="save">Save ' + picked.length + ' assignment' + (picked.length === 1 ? '' : 's') + '</button></div>', true, true);
    return;
  }
  if (BA.step === 'saving' || BA.step === 'done') {
    const d = BA.done || {
      n: 0,
      of: 0,
      failed: []
    };
    const pct = d.of ? Math.round(d.n / d.of * 100) : 0;
    const finished = BA.step === 'done';
    baShell(baHead(finished ? d.undo ? 'Undone' : d.mode === 'edit' ? 'Updated' : 'Assigned' : d.undo ? 'Undoing&hellip;' : 'Saving&hellip;', finished ? '' : 'Keep this open until it finishes.') + '<div style="margin-top:14px"><div class="ba-prog"><i style="width:' + pct + '%"></i></div>' + '<div class="hint">' + d.n + ' of ' + d.of + ' saved</div></div>' + (finished ? '<div class="' + (d.failed.length ? 'warnbox' : 'okbox') + '" style="margin-top:12px">' + (d.mode === 'edit' ? d.undo ? '<b>' + (d.of - d.failed.length) + '</b> activities are back as they were.' : '<b>' + (d.of - d.failed.length) + '</b> activities updated: ' + d.summary + '.' : d.undo ? '<b>' + (d.of - d.failed.length) + '</b> activities are back with who held them before.' : '<b>' + (d.of - d.failed.length) + '</b> activities are now assigned to <b>' + esc(d.whoName) + '</b>.') + (d.failed.length ? '<br><b>' + d.failed.length + '</b> did not save and were left as they were:<ul style="margin:6px 0 0;padding-left:18px">' + d.failed.slice(0, 30).map(x => '<li>' + esc(x.label) + '</li>').join('') + '</ul>' : '') + '</div>' + '<div class="ba-bar"><span style="flex:1"></span>' + (!d.undo && d.of > d.failed.length ? '<button class="b" data-ba="undo">Undo this batch</button>' : '') + '<button class="b" data-ba="more">' + (d.mode === 'edit' ? 'Update more' : 'Assign more') + '</button>' + '<button class="b pri" data-ba="close">Done</button></div>' : ''));
  }
}

function baRun(changes, undo) {
  BA.busy = true;
  BA.step = 'saving';
  BA.done = {
    n: 0,
    of: changes.length,
    failed: [],
    undo: !!undo,
    whoName: BA.who ? BA.who.name : '',
    batch: changes,
    mode: 'assign'
  };
  baShow();
  window.DV_QUIET = true;
  const q = changes.slice();
  const next = () => {
    const x = q.shift();
    if (!x) return Promise.resolve();
    x.inst.assigneeId = x.toId;
    x.inst.assignee = x.toName;
    x.inst.lastUpdate = iso(TODAY);
    const p = window.dvSave ? window.dvSave(x.inst, 'assignee') : null;
    return Promise.resolve(p).then(() => {
      if (x.inst._saveErr) {
        BA.done.failed.push(x);
        x.inst.assigneeId = x.fromId;
        x.inst.assignee = x.fromName;
      }
      BA.done.n++;
      const now = Date.now();
      if (now - BA.t > 150 || !q.length) {
        BA.t = now;
        baShow();
      }
    }).then(next);
  };
  return Promise.all([ next(), next(), next(), next() ]).then(() => {
    window.DV_QUIET = false;
    BA.busy = false;
    BA.step = 'done';
    if (!undo) BA.sel.clear();
    refresh();
    baShow();
    const ok = changes.length - BA.done.failed.length;
    toast(undo ? '<b>' + ok + '</b> assignments undone.' : '<b>' + ok + '</b> activities assigned to <b>' + esc(BA.done.whoName) + '</b>.' + (BA.done.failed.length ? ' ' + BA.done.failed.length + ' did not save.' : ''));
  });
}

function buRun(changes, undo) {
  BA.busy = true;
  BA.step = 'saving';
  BA.done = {
    n: 0,
    of: changes.length,
    failed: [],
    undo: !!undo,
    mode: 'edit',
    summary: buSummary(),
    batch: changes
  };
  baShow();
  window.DV_QUIET = true;
  const q = changes.slice();
  const put = (inst, v) => {
    [ 'status', 'pct', 'start', 'due', 'actualStart', 'actualEnd', 'remarks' ].forEach(k => {
      inst[k] = v[k];
    });
  };
  const next = () => {
    const x = q.shift();
    if (!x) return Promise.resolve();
    put(x.inst, x.after);
    x.inst.lastUpdate = iso(TODAY);
    const p = window.dvSaveFields ? window.dvSaveFields(x.inst, x.fields, x.before) : null;
    return Promise.resolve(p).then(() => {
      if (x.inst._saveErr) {
        BA.done.failed.push(x);
        put(x.inst, x.before);
      }
      BA.done.n++;
      const now = Date.now();
      if (now - BA.t > 150 || !q.length) {
        BA.t = now;
        baShow();
      }
    }).then(next);
  };
  return Promise.all([ next(), next(), next(), next() ]).then(() => {
    window.DV_QUIET = false;
    BA.busy = false;
    BA.step = 'done';
    if (!undo) BA.sel.clear();
    refresh();
    baShow();
    const ok = changes.length - BA.done.failed.length;
    toast(undo ? '<b>' + ok + '</b> updates undone.' : '<b>' + ok + '</b> activities updated.' + (BA.done.failed.length ? ' ' + BA.done.failed.length + ' did not save.' : ''));
  });
}

function baMsFilterChanged(k) {
  if (k === 'teams' && BA.f.teams.size) BA.f.chans.forEach(id => {
    const c = chOf(id);
    if (!c || !BA.f.teams.has(c.teamId)) BA.f.chans.delete(id);
  });
  baMsRefresh('teams');
  baMsRefresh('chans');
  baRenderList();
}

function baWire(ov) {
  let tmr = 0;
  ov.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'baWhoQ') {
      BA.whoQ = el.value;
      setHTML('baPeople', baWhoHTML());
      return;
    }
    if (el.dataset.msq) {
      const k = el.dataset.msq;
      BA['msq_' + k] = el.value;
      const o = ov.querySelector('[data-msopts="' + k + '"]');
      if (o) o.innerHTML = baMsOptsHTML(k);
      return;
    }
    if (el.dataset.chg === 'reason') {
      BA.chg.reason = el.value;
      return;
    }
    if (el.dataset.bf === 'q') {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        BA.f.q = el.value.trim().toLowerCase();
        baRenderList();
      }, 160);
    }
  });
  ov.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'baWhoQ') {
      const first = ov.querySelector('[data-who]');
      if (first) first.click();
    }
  });
  ov.addEventListener('change', e => {
    const el = e.target, d = el.dataset;
    if (d.bf && el.tagName === 'SELECT') {
      BA.f[d.bf] = el.value;
      baRenderList();
      return;
    }
    if (d.chgm) {
      BA.chg[d.chgm].m = el.value;
      if (el.value !== 'set') BA.chg[d.chgm].v = '';
      buRefreshForm(d.chgm);
      return;
    }
    if (d.chgv) {
      BA.chg[d.chgv].v = el.value;
      buRefreshForm(d.chgv);
      return;
    }
    if (d.chg === 'status') {
      BA.chg.status = el.value;
      buRefreshForm('status');
      return;
    }
    if (d.msopt) {
      const set = BA.f[d.msopt];
      el.checked ? set.add(el.value) : set.delete(el.value);
      baMsFilterChanged(d.msopt);
      return;
    }
    if (d.row) {
      el.checked ? BA.sel.add(d.row) : BA.sel.delete(d.row);
      baSync();
      return;
    }
    const key = d.grp || d.sub;
    if (key) {
      baPickable(baRowsOf(key)).forEach(x => el.checked ? BA.sel.add(x.i.id) : BA.sel.delete(x.i.id));
      baSync();
    }
  });
  ov.addEventListener('click', e => {
    if (!(e.target.closest && e.target.closest('.ba-ms'))) baMsClose();
    const t = e.target.closest ? e.target.closest('button') : null;
    if (!t) return;
    const d = t.dataset;
    if (d.msbtn) {
      const pop = ov.querySelector('[data-mspop="' + d.msbtn + '"]'), was = pop.hidden;
      baMsClose();
      pop.hidden = !was;
      if (!pop.hidden) {
        const q = pop.querySelector('input[type=search]');
        if (q) q.focus();
      }
      return;
    }
    if (d.msdone) {
      baMsClose();
      return;
    }
    if (d.msall) {
      ov.querySelectorAll('[data-msopt="' + d.msall + '"]').forEach(x => BA.f[d.msall].add(x.value));
      baMsFilterChanged(d.msall);
      return;
    }
    if (d.msnone) {
      BA.f[d.msnone].clear();
      baMsFilterChanged(d.msnone);
      return;
    }
    if (d.who) {
      const u = baUsers().find(x => String(x.id) === d.who);
      if (!u) return;
      if (BA.who && BA.who.id !== u.id) BA.sel.clear();
      BA.who = u;
      BA.step = 'pick';
      baShow();
      return;
    }
    if (d.grpby) {
      BA.group = d.grpby;
      BA.open.clear();
      baShow();
      return;
    }
    if (d.tog) {
      BA.open.has(d.tog) ? BA.open.delete(d.tog) : BA.open.add(d.tog);
      baRenderList();
      return;
    }
    if (d.unpick) {
      BA.sel.delete(d.unpick);
      if (!BA.sel.size) {
        BA.step = 'pick';
      }
      baShow();
      return;
    }
    if (t.id === 'baSelShown') {
      baPickable(BA.view.rows).forEach(x => BA.sel.add(x.i.id));
      baSync();
      return;
    }
    switch (d.ba) {
     case 'close':
      baClose();
      break;

     case 'who':
      BA.step = 'who';
      baShow();
      break;

     case 'chg':
      BA.step = 'chg';
      baShow();
      break;

     case 'pickact':
      if (buChosen() && !buFormError()) {
        BA.step = 'pick';
        baShow();
      }
      break;

     case 'unshown':
      BA.view.rows.forEach(x => BA.sel.delete(x.i.id));
      baSync();
      break;

     case 'clear':
      BA.sel.clear();
      baSync();
      break;

     case 'expand':
      BA.view.groups.forEach(g => BA.open.add(g.key));
      baRenderList();
      break;

     case 'collapse':
      BA.open.clear();
      baRenderList();
      break;

     case 'reset':
      BA.f = {
        q: '',
        teams: new Set,
        chans: new Set,
        item: '',
        type: '',
        act: '',
        status: 'open',
        cur: ''
      };
      baShow();
      break;

     case 'review':
      if (BA.sel.size) {
        BA.step = 'review';
        baShow();
      }
      break;

     case 'back':
      BA.step = 'pick';
      baShow();
      break;

     case 'more':
      BA.step = BA.mode === 'edit' ? 'chg' : 'pick';
      BA.done = null;
      baShow();
      break;

     case 'save':
      {
        if (BA.mode === 'edit') {
          const list = baAll().filter(x => BA.sel.has(x.i.id)).map(x => ({
            x: x,
            p: buPlan(x.i)
          })).filter(o => !o.p.err && o.p.fields.length);
          buRun(list.map(o => ({
            inst: o.x.i,
            before: o.p.b,
            after: o.p.a,
            fields: o.p.fields,
            label: o.x.t.name + ' / ' + o.x.c.name + ' / ' + o.x.m.name
          })));
          break;
        }
        const picked = baAll().filter(x => BA.sel.has(x.i.id) && !baIsTarget(x.i));
        baRun(picked.map(x => ({
          inst: x.i,
          toId: BA.who.id,
          toName: BA.who.name,
          fromId: x.i.assigneeId || '',
          fromName: x.i.assignee || '',
          label: x.t.name + ' / ' + x.c.name + ' / ' + x.m.name
        })));
        break;
      }

     case 'undo':
      {
        if (BA.done.mode === 'edit') {
          buRun(BA.done.batch.filter(x => BA.done.failed.indexOf(x) < 0).map(x => ({
            inst: x.inst,
            before: x.after,
            after: x.before,
            fields: x.fields,
            label: x.label
          })), true);
          break;
        }
        const back = BA.done.batch.filter(x => BA.done.failed.indexOf(x) < 0).map(x => ({
          inst: x.inst,
          toId: x.fromId,
          toName: x.fromName,
          fromId: x.toId,
          fromName: x.toName,
          label: x.label
        }));
        baRun(back, true);
        break;
      }
    }
  });
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const ov = document.getElementById('baOv');
  if (!ov || ov.hidden || BA.busy) return;
  const pop = ov.querySelector('[data-mspop]:not([hidden])');
  if (pop) {
    baMsClose();
    return;
  }
  if (BA.step === 'review') {
    BA.step = 'pick';
    baShow();
  } else baClose();
});

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-bulk-assign],[data-bulk-edit]');
  if (b) openBulk(b.hasAttribute('data-bulk-edit') ? 'edit' : 'assign');
});

function buRefreshForm(focusKey) {
  const host = document.getElementById('buForm');
  if (!host) return;
  host.innerHTML = buFormHTML();
  const nx = document.getElementById('buNext');
  if (nx) nx.disabled = !(buChosen() && !buFormError());
  if (focusKey) {
    const el = host.querySelector(focusKey === 'status' ? '[data-chg="status"]' : BA.chg[focusKey] && BA.chg[focusKey].m === 'set' ? '[data-chgv="' + focusKey + '"]' : '[data-chgm="' + focusKey + '"]');
    if (el) el.focus();
  }
}

const UNDO = [];

function pushUndo(label) {
  UNDO.push({
    label: label,
    instances: INSTANCES.map(o => ({
      ...o
    })),
    master: MASTER.map(o => ({
      ...o
    })),
    channels: CHANNELS.map(o => ({
      ...o
    })),
    rules: RULES.map(o => ({
      ...o
    })),
    projects: PROJECTS.map(p => ({
      ...p,
      gates: [ ...p.gates ],
      tasks: p.tasks.map(t => ({
        ...t
      }))
    }))
  });
  if (UNDO.length > 12) UNDO.shift();
}

function doUndo() {
  const u = UNDO.pop();
  if (!u) return;
  const swap = (arr, src) => {
    arr.length = 0;
    src.forEach(o => arr.push(o));
  };
  swap(INSTANCES, u.instances);
  swap(MASTER, u.master);
  swap(CHANNELS, u.channels);
  swap(RULES, u.rules);
  swap(PROJECTS, u.projects);
  refresh();
  if (window.dvSyncMaster) {
    baseToast('Reverted: <b>' + esc(u.label) + '</b>. Writing it back to Dataverse…');
    window.dvSyncMaster();
  } else {
    baseToast('Reverted: <b>' + esc(u.label) + '</b> (this session only).');
  }
}

const baseToast = toast;

toast = function(html, opts) {
  opts = opts || {};
  const t = document.getElementById('toast');
  t.innerHTML = html + (opts.undo ? '<div style="margin-top:9px"><button class="b" id="tUndo" style="background:transparent;border-color:#5b615c;color:#fff">Undo this</button></div>' : '');
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), opts.undo ? 15e3 : 9e3);
  const u = document.getElementById('tUndo');
  if (u) u.onclick = () => {
    t.classList.remove('on');
    doUndo();
  };
};

function closeOverlay(el) {
  if (!el) return;
  el.hidden = true;
  el.style.display = 'none';
}

function openOverlay(el) {
  el.hidden = false;
  el.style.display = 'flex';
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  [ 'cfOv', 'ncOv' ].forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.hidden) closeOverlay(el);
  });
});

function confirmAction(o) {
  let ov = document.getElementById('cfOv');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'cfOv';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(31,35,32,.42);z-index:95;' + 'display:none;align-items:center;justify-content:center;padding:20px;cursor:pointer';
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
      if (e.target === ov) closeOverlay(ov);
    });
  }
  const impact = (o.impact || []).map(r => '<tr><td>' + esc(r.label) + '</td>' + (r.after === undefined ? '<td class="num" colspan="2"><b>' + r.before + '</b></td>' : '<td class="num">' + r.before + '</td><td class="num"><b>' + r.after + '</b></td>') + '</tr>').join('');
  ov.innerHTML = '<div class="modal" style="max-width:560px">' + '<h2 style="margin-bottom:6px">' + esc(o.title) + '</h2>' + '<div class="sub" style="margin-bottom:13px">' + o.intro + '</div>' + (impact ? '<div class="scroll"><table><thead><tr><th>What this touches</th><th class="num">Now</th><th class="num">After</th></tr></thead><tbody>' + impact + '</tbody></table></div>' : '') + (o.warn ? '<div class="warnbox" style="margin-top:12px">' + o.warn + '</div>' : '') + (o.reversible === false ? '<div class="warnbox" style="margin-top:12px">This one cannot be undone from here.</div>' : '<div class="okbox" style="margin-top:12px">You can undo this immediately afterwards.</div>') + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">' + '<button class="b" id="cfNo">Cancel</button>' + '<button class="b ' + (o.danger ? 'warn' : 'pri') + '" id="cfYes">' + esc(o.confirmLabel || 'Confirm') + '</button></div></div>';
  ov.querySelector('.modal').style.cursor = 'default';
  openOverlay(ov);
  document.getElementById('cfNo').onclick = () => closeOverlay(ov);
  document.getElementById('cfYes').onclick = () => {
    closeOverlay(ov);
    o.onConfirm();
  };
}

const liveScore = () => score(scopedRows());

const projected = (dEarned, dApplicable) => {
  const s = liveScore();
  const a = s.applicable + dApplicable;
  return a ? (s.earned + dEarned) / a * 100 : 0;
};

addMasterItem = function() {
  const name = $('#niName').value.trim();
  if (!name) {
    toast('Give the item a name first.');
    return;
  }
  const desc = $('#niDesc').value.trim();
  if (!desc) {
    toast('Give the item a description. An item without one is an instruction nobody can act on.');
    return;
  }
  const deliv = $('#niDeliv').value.trim() || 'To be defined';
  const w = Math.max(.1, Math.min(99, parseFloat($('#niWeight').value) || 5));
  const wbs = nextWbsId(PHASE_WS[$('#niPhase').value]);
  const targets = CHANNELS.filter(c => generated(c.id));
  const scoped = targets.filter(c => inScope(c) && inWave(c));
  const s = liveScore();
  confirmAction({
    title: 'Add "' + name + '" as WBS ' + wbs + '?',
    intro: '<b>' + esc(desc) + '</b><br><br>This is a <b>governance change</b>, not an edit. The item is written once to <code>trk_checklistitem</code> and then ' + 'cascaded to every channel that already has a generated site-development checklist. Existing status, assignee and dates are never touched.',
    impact: [ {
      label: 'WBS ID (assigned automatically)',
      before: '-',
      after: wbs
    }, {
      label: 'Weight of the new item',
      before: '-',
      after: f1(w) + ' of 100'
    }, {
      label: 'Owner title',
      before: '-',
      after: esc($('#niRole').value)
    }, {
      label: 'Deliverable',
      before: '-',
      after: esc(deliv)
    }, {
      label: 'Channels receiving the item',
      before: '-',
      after: targets.length
    }, {
      label: 'New checklist rows created',
      before: '-',
      after: targets.length
    }, {
      label: 'Its weight',
      before: '-',
      after: f1(w) + ' of 100'
    }, {
      label: 'Total weight',
      before: f1(weightSum()),
      after: f1(weightSum() + w) + (Math.abs(weightSum() + w - 100) < .01 ? '  (balanced)' : weightSum() + w > 100 ? '  (over 100)' : '  (under 100)')
    }, {
      label: 'Overall progress',
      before: f1(s.pct) + '%',
      after: f1(projected(0, w * scoped.length)) + '%'
    } ],
    warn: Math.abs(weightSum() + w - 100) < .01 ? '' : 'This leaves the active checklist at <b>' + f1(weightSum() + w) + '</b>, not 100. ' + 'Nothing is rescaled &mdash; percentages still compute correctly, but the plan does not add up ' + 'until you adjust the other weights yourself.',
    confirmLabel: 'Add and cascade to ' + targets.length + ' channels',
    onConfirm() {
      pushUndo('Add master item "' + name + '"');
      const before = liveScore().pct;
      MASTER.push({
        id: 'MI' + (MASTER.length + 1).toString().padStart(2, '0'),
        seq: MASTER.length + 1,
        wbs: wbs,
        offset: 35,
        dur: null,
        pred: '',
        deliverable: deliv,
        name: name,
        phase: $('#niPhase').value,
        role: $('#niRole').value,
        weight: w,
        exec: 'Manual',
        active: true,
        from: iso(TODAY),
        isNew: true,
        desc: desc
      });
      const fresh = MASTER[MASTER.length - 1];
      let touched = 0, created = 0;
      CHANNELS.forEach(c => {
        if (generated(c.id)) {
          const n = generate(c.id, false);
          if (n) {
            touched++;
            created += n;
          }
        }
      });
      refresh();
      if (window.dvAddChecklistItem) window.dvAddChecklistItem(fresh);
      toast('<b>' + esc(wbs) + ' ' + esc(name) + '</b> cascaded to <b>' + touched + '</b> channels &mdash; ' + created + ' rows created at ' + f1(w) + ' pts each, ' + 'assigned from the role map. Overall moved <b>' + f1(before) + '% &rarr; ' + f1(liveScore().pct) + '%</b>.', {
        undo: true
      });
    }
  });
};

const _renderMaster = renderMaster;

renderMaster = function() {
  _renderMaster();
  document.querySelectorAll('#masterTbl [data-w]').forEach(el => el.onchange = () => {
    const m = itOf(el.dataset.w), old = m.weight, w = parseFloat(el.value);
    if (!isFinite(w) || w < 0 || w > 100) {
      el.value = old;
      toast('Weight must be between 0 and 100. Left it at ' + f1(old) + '.');
      return;
    }
    if (w === old) return;
    const rows = INSTANCES.filter(i => i.itemId === m.id && inScope(chOf(i.chId)) && inWave(chOf(i.chId)) && i.status !== 'N/A' && i.status !== 'Out of scope');
    const done = rows.filter(i => i.status === 'Done').length;
    const s = liveScore();
    confirmAction({
      title: 'Change the weight of "' + m.name + '"?',
      intro: 'Weight lives on the master, never on the row, so this re-scores <b>every channel at once</b>. ' + 'No other item is touched, and no checklist is regenerated.',
      impact: [ {
        label: 'Weight (points)',
        before: f1(old),
        after: f1(w)
      }, {
        label: 'Rows re-scored',
        before: '-',
        after: rows.length
      }, {
        label: 'Of which already complete',
        before: '-',
        after: done
      }, {
        label: 'Overall progress',
        before: f1(s.pct) + '%',
        after: f1(projected(done * (w - old), rows.length * (w - old))) + '%'
      }, {
        label: 'Total weight',
        before: f1(weightSum()),
        after: f1(weightSum() - old + w) + (Math.abs(weightSum() - old + w - 100) < .01 ? '  (balanced)' : weightSum() - old + w > 100 ? '  (over 100)' : '  (under 100)')
      } ],
      confirmLabel: 'Re-score ' + rows.length + ' rows',
      onConfirm() {
        pushUndo('Weight of "' + m.name + '" ' + f1(old) + ' to ' + f1(w));
        const before = liveScore().pct;
        m.weight = w;
        refresh();
        if (window.dvSaveWeights) window.dvSaveWeights();
        toast('<b>' + esc(m.name) + '</b> re-weighted ' + f1(old) + ' &rarr; ' + f1(w) + ' pts across ' + rows.length + ' rows. ' + 'Overall moved <b>' + f1(before) + '% &rarr; ' + f1(liveScore().pct) + '%</b>.', {
          undo: true
        });
      }
    });
    el.value = old;
  });
  const wording = (sel, field, label) => document.querySelectorAll('#masterTbl [' + sel + ']').forEach(el => el.onchange = () => {
    const m = itOf(el.getAttribute(sel.replace('data-', 'data-')));
    const v = el.value.trim();
    if (!m || v === (m[field] || '')) return;
    if (!v && field === 'desc') {
      el.value = m.desc;
      toast('An item cannot have an empty description.');
      return;
    }
    const rows = INSTANCES.filter(i => i.itemId === m.id).length;
    pushUndo(label + ' of ' + (m.no || m.wbs));
    m[field] = v;
    refresh();
    if (window.dvSaveItemText) window.dvSaveItemText(m, field);
    toast(label + ' updated on <b>' + esc(m.no || m.wbs) + ' ' + esc(m.name) + '</b>. It is now the wording on <b>' + rows + '</b> channel rows. ' + 'Nothing was regenerated &mdash; the row reads the text through the lookup, which is the whole point of the design.', {
      undo: true
    });
  });
  wording('data-d', 'desc', 'Description');
  wording('data-dl', 'deliverable', 'Deliverable');
  document.querySelectorAll('#masterTbl [data-ot]').forEach(el => el.onchange = () => {
    const m = itOf(el.dataset.ot), v = el.value;
    if (!m || v === (m.role || '')) return;
    const old = m.role || '';
    const rows = INSTANCES.filter(i => i.itemId === m.id).length;
    pushUndo('Owner title of ' + (m.no || m.wbs));
    m.role = v;
    refresh();
    if (window.dvSaveItemOwner) window.dvSaveItemOwner(m, old);
    toast('Owner title of <b>' + esc(m.no || m.wbs) + ' ' + esc(m.name) + '</b> is now <b>' + esc(v || 'none') + '</b>' + (old ? ' (was ' + esc(old) + ')' : '') + '. It shows on <b>' + rows + '</b> channel rows; the people already assigned keep their work.', {
      undo: true
    });
  });
  document.querySelectorAll('#masterTbl [data-mdel]').forEach(b => b.onclick = () => {
    const m = itOf(b.dataset.mdel);
    const rows = INSTANCES.filter(i => i.itemId === m.id);
    const done = rows.filter(i => i.status === 'Done').length;
    confirmAction({
      title: 'Delete "' + (m.no || m.wbs) + ' ' + m.name + '" everywhere?',
      intro: 'This removes the item <b>and every one of its channel rows</b>, including their status, ' + 'dates and remarks. <b>Retire</b> is the reversible option: it keeps all of this and simply ' + 'takes the item out of the active pool.',
      impact: [ {
        label: 'Channel rows deleted',
        before: '-',
        after: rows.length
      }, {
        label: 'Of which recorded as Done',
        before: '-',
        after: done
      }, {
        label: 'Total weight',
        before: f1(weightSum()),
        after: f1(weightSum() - (m.active ? m.weight : 0))
      } ],
      warn: done ? '<b>' + done + ' rows are marked Done.</b> That progress is destroyed, not archived.' : '',
      danger: true,
      reversible: false,
      confirmLabel: 'Delete item and ' + rows.length + ' rows',
      onConfirm() {
        if (window.dvDeleteChecklistItem) window.dvDeleteChecklistItem(m); else {
          const i = MASTER.indexOf(m);
          if (i >= 0) MASTER.splice(i, 1);
          for (let k = INSTANCES.length - 1; k >= 0; k--) if (INSTANCES[k].itemId === m.id) INSTANCES.splice(k, 1);
          refresh();
        }
      }
    });
  });
  document.querySelectorAll('#masterTbl [data-retire]').forEach(b => b.onclick = () => {
    const m = itOf(b.dataset.retire), retiring = m.active;
    const rows = INSTANCES.filter(i => i.itemId === m.id);
    const scoped = rows.filter(i => inScope(chOf(i.chId)) && inWave(chOf(i.chId)) && i.status !== 'N/A' && i.status !== 'Out of scope');
    const done = scoped.filter(i => i.status === 'Done').length;
    const s = liveScore();
    confirmAction({
      title: (retiring ? 'Retire' : 'Restore') + ' "' + m.name + '"?',
      intro: retiring ? 'Retiring keeps every row for audit but takes the item out of the active pool everywhere. ' + '<b>Nothing is deleted</b>, and its weight is left untouched so restoring returns it exactly.' : 'Restoring puts the item back with the weight it had before, on every channel that already holds it.',
      impact: [ {
        label: 'Rows affected',
        before: '-',
        after: rows.length
      }, {
        label: 'Points per row',
        before: '-',
        after: f1(m.weight)
      }, {
        label: 'Overall progress',
        before: f1(s.pct) + '%',
        after: f1(retiring ? projected(-done * m.weight, -scoped.length * m.weight) : projected(done * m.weight, scoped.length * m.weight)) + '%'
      }, {
        label: 'Total weight',
        before: f1(weightSum()),
        after: f1(retiring ? weightSum() - m.weight : weightSum() + m.weight)
      } ],
      danger: retiring,
      confirmLabel: (retiring ? 'Retire' : 'Restore') + ' across ' + rows.length + ' rows',
      onConfirm() {
        pushUndo((retiring ? 'Retire' : 'Restore') + ' "' + m.name + '"');
        const before = liveScore().pct;
        m.active = !m.active;
        refresh();
        if (window.dvSaveActive) window.dvSaveActive(m);
        if (window.dvSaveWeights) window.dvSaveWeights();
        toast('<b>' + esc(m.name) + '</b> ' + (retiring ? 'retired' : 'restored') + '. ' + rows.length + ' rows kept for audit. ' + 'Overall moved <b>' + f1(before) + '% &rarr; ' + f1(liveScore().pct) + '%</b>.', {
          undo: true
        });
      }
    });
  });
};

$('#btnSyncAll').onclick = function() {
  if (window.dvBoot) {
    const was = CHANNELS.length;
    toast('Re-reading the teams and channels plan…');
    window.dvBoot().then(() => {
      const now = CHANNELS.length, diff = now - was;
      if (diff) toast('Plan re-read: <b>' + now + '</b> channels in scope (' + (diff > 0 ? '+' + diff + ' new' : diff + ' left the plan') + ').');
      syncAllNow();
    }).catch(e => {
      toast('<b>Could not re-read the plan.</b> ' + esc(String(e.message || e).slice(0, 160)) + ' Syncing against what is already loaded.');
      syncAllNow();
    });
    return;
  }
  syncAllNow();
};

function syncAllNow() {
  let create = 0, chans = 0, rec = 0;
  CHANNELS.forEach(c => {
    const n = missingCount(c.id);
    if (n) {
      chans++;
      create += n;
    }
    const ch = chOf(c.id);
    INSTANCES.filter(i => i.chId === c.id).forEach(i => {
      const m = itOf(i.itemId);
      const should = inScope(ch) && applies(m, ch);
      if (!should && i.status !== 'Out of scope' || should && i.status === 'Out of scope') rec++;
    });
  });
  if (!create && !rec) {
    toast('Every in-scope channel already holds every applicable master item. Nothing to do.');
    return;
  }
  confirmAction({
    title: 'Sync all checklists?',
    intro: 'Generate is <b>idempotent</b>: it adds only what is missing and never overwrites a status, an assignee or a date. ' + 'Reconcile marks anything that no longer applies as Out of scope rather than deleting it.',
    impact: [ {
      label: 'Channels to update',
      before: '-',
      after: chans
    }, {
      label: 'Rows to create',
      before: '-',
      after: create
    }, {
      label: 'Rows to reconcile',
      before: '-',
      after: rec
    }, {
      label: 'Rows overwritten',
      before: '-',
      after: '0'
    } ],
    confirmLabel: 'Sync ' + chans + ' channels',
    onConfirm() {
      pushUndo('Sync all checklists');
      const before = liveScore().pct;
      let t = 0, c = 0, r = 0;
      CHANNELS.forEach(x => {
        const n = generate(x.id, false);
        if (n) {
          t++;
          c += n;
        }
        r += reconcile(x.id);
      });
      refresh();
      toast('Synced <b>' + t + '</b> channels &mdash; ' + c + ' rows created, ' + r + ' reconciled to Out of scope, 0 overwritten. ' + 'Overall moved <b>' + f1(before) + '% &rarr; ' + f1(liveScore().pct) + '%</b>.', {
        undo: true
      });
    }
  });
}

const _renderRules = renderRules;

renderRules = function() {
  _renderRules();
};

const _renderProjects = renderProjects;

renderProjects = function() {
  _renderProjects();
  document.querySelectorAll('#projList [data-del]').forEach(b => b.onclick = () => {
    const [pid, wbs] = b.dataset.del.split('|');
    const p = PROJECTS.find(x => x.id === pid), t = p.tasks.find(x => x.wbs === wbs);
    const s = projScore(p);
    confirmAction({
      title: 'Remove step ' + wbs + ' from ' + p.name + '?',
      intro: 'A project task is <b>one-off</b>, so removing it is safe here. The channel checklist never allows a delete &mdash; ' + 'only Out of scope &mdash; because those rows exist hundreds of times over.',
      impact: [ {
        label: 'Activity',
        before: '-',
        after: esc(t.name)
      }, {
        label: 'Working days removed',
        before: '-',
        after: t.dur == null ? '1 (no baseline)' : t.dur
      }, {
        label: 'Project progress',
        before: f1(s.pct) + '%',
        after: f1((() => {
          const w = taskWeight(t), e = s.earned - (t.status === 'Done' ? w : 0), a = s.applicable - w;
          return a ? e / a * 100 : 0;
        })()) + '%'
      } ],
      danger: true,
      confirmLabel: 'Remove step',
      onConfirm() {
        pushUndo('Remove step ' + wbs);
        if (window.dvDeleteTask) window.dvDeleteTask(t);
        p.tasks = p.tasks.filter(x => x.wbs !== wbs);
        refresh();
        toast('Step <b>' + esc(wbs) + '</b> removed from ' + esc(p.name) + '.', {
          undo: true
        });
      }
    });
  });
};

refresh();

const bx = document.getElementById('btnExpandAll');

if (bx) bx.onclick = () => {
  TEAMS.forEach(t => openTeams.add(t.id));
  CLUSTERS.forEach(c => openClusters.add(c.id));
  renderTree();
};

const bc = document.getElementById('btnCollapseAll');

if (bc) bc.onclick = () => {
  openTeams.clear();
  openClusters.clear();
  renderTree();
};

renderEstate();

showPane('pane-dash');
