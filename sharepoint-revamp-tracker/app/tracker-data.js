/* The tracker, part 2: reading and writing Dataverse, the change log, the daily snapshot and the quiet refresh. */
(function() {
  'use strict';
  var P = 'trk';
  var ORG_FALLBACK = 'https://example.crm.dynamics.com';
  function orgBase() {
    try {
      if (window.Xrm && Xrm.Utility && Xrm.Utility.getGlobalContext) return Xrm.Utility.getGlobalContext().getClientUrl();
    } catch (e) {}
    try {
      if (window.parent && window.parent !== window && window.parent.Xrm && window.parent.Xrm.Utility && window.parent.Xrm.Utility.getGlobalContext) return window.parent.Xrm.Utility.getGlobalContext().getClientUrl();
    } catch (e) {}
    if (/[.]crm[0-9]*[.]dynamics[.]com$/i.test(location.hostname)) return location.origin;
    return ORG_FALLBACK;
  }
  var ORG = String(orgBase()).replace(/\/+$/, '');
  var API = ORG + '/api/data/v9.2/';
  var SAME_ORIGIN = ORG.toLowerCase() === location.origin.toLowerCase();
  console.log('tracker: page origin', location.origin, '| Dataverse', ORG, SAME_ORIGIN ? '(same origin)' : '(CROSS ORIGIN - browser will block)');
  var FV = '@OData.Community.Display.V1.FormattedValue';
  function setName(base) {
    return P + '_' + base + 's';
  }
  var PLAN_SET = 'org_teamschannelplans';
  var PLAN_IN_SCOPE = {
    Add: 1,
    Keep: 1
  };
  function pv(rec, col) {
    return rec['org_' + col];
  }
  function pl(rec, col) {
    return rec['org_' + col + FV] || null;
  }
  function isGuid(v) {
    return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  }
  function headers(extra) {
    var h = {
      Accept: 'application/json',
      'OData-MaxVersion': '4.0',
      'OData-Version': '4.0',
      Prefer: 'odata.include-annotations="*"'
    };
    for (var k in extra || {}) h[k] = extra[k];
    return h;
  }
  function fail(where, detail) {
    var msg = '<b>' + where + '</b><br>' + String(detail || '').slice(0, 600);
    var line = document.getElementById('estateLine');
    if (line) line.innerHTML = '<span style="color:var(--stop);font-weight:600">' + 'Could not load: ' + where + '</span>';
    var pane = document.getElementById('pane-dash');
    if (pane && !document.getElementById('dvErr')) {
      var d = document.createElement('div');
      d.id = 'dvErr';
      d.className = 'warnbox';
      d.style.marginBottom = '14px';
      pane.insertBefore(d, pane.firstChild);
    }
    var box = document.getElementById('dvErr');
    if (box) {
      box.innerHTML = '<b>The tracker could not read Dataverse.</b><br>' + msg + '<br><br><b>Page origin:</b> ' + location.origin + '<br><b>Dataverse:</b> ' + ORG + (SAME_ORIGIN ? '' : '<br><br><b>Different origins - the browser blocks this.</b> Open the page at ' + '<b>' + ORG + '/WebResources/trk_tracker</b> rather than through make.powerapps.com.') + '<br><br>Open the browser console for the full response.';
    }
    console.error('tracker:', where, detail);
  }
  function pageAll(url, label) {
    var out = [];
    function next(u) {
      return fetch(u, {
        headers: headers({
          Prefer: 'odata.include-annotations="*",odata.maxpagesize=5000'
        }),
        credentials: 'same-origin'
      }).then(function(r) {
        if (!r.ok) {
          return r.text().then(function(t) {
            throw new Error('HTTP ' + r.status + ' on ' + label + ' — ' + t.slice(0, 400));
          });
        }
        return r.json();
      }).then(function(j) {
        out = out.concat(j.value || []);
        var link = j['@odata.nextLink'];
        return link ? next(link) : out;
      });
    }
    return next(url);
  }
  function query(base, options) {
    return pageAll(API + setName(base) + (options ? '?' + options : ''), setName(base));
  }
  var WRITES = [];
  var DV_PENDING = 0, WRITE_SEQ = 0;
  function tracked(p, prep) {
    DV_PENDING++;
    WRITE_SEQ++;
    return p.then(function(v) {
      DV_PENDING--;
      if (!prep) announce();
      return v;
    }, function(e) {
      DV_PENDING--;
      throw e;
    });
  }
  window.dvPending = function() {
    return DV_PENDING;
  };
  function logWrite(method, entity, ok, detail) {
    WRITES.push({
      t: (new Date).toISOString().slice(11, 19),
      method: method,
      entity: entity,
      ok: ok,
      detail: detail || ''
    });
    if (WRITES.length > 60) WRITES.shift();
    if (!ok) console.error('[dv] ' + method + ' ' + entity + ' FAILED - ' + detail);
  }
  window.dvWriteLog = function() {
    return WRITES.slice();
  };
  window.dvWriteLogText = function() {
    return WRITES.map(function(w) {
      return w.t + '  ' + (w.ok ? 'ok   ' : 'FAIL ') + w.method + ' ' + w.entity + (w.detail ? '  ' + w.detail : '');
    }).join('\n');
  };
  function patch(base, id, body) {
    return tracked(fetch(API + setName(base) + '(' + id + ')', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: headers({
        'Content-Type': 'application/json',
        'If-Match': '*'
      }),
      body: JSON.stringify(body)
    }).then(function(r) {
      if (!r.ok) return r.text().then(function(t) {
        logWrite('PATCH', setName(base), false, 'HTTP ' + r.status + ' ' + t.slice(0, 300));
        throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 300));
      });
      logWrite('PATCH', setName(base), true, '');
    }));
  }
  function ymd(d) {
    d = d || new Date;
    var z = function(n) {
      return String(n).length < 2 ? '0' + n : String(n);
    };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  function mk(k, v) {
    var o = {};
    o[k] = v;
    return o;
  }
  function del(base, id) {
    return tracked(fetch(API + setName(base) + '(' + id + ')', {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: headers()
    }).then(function(r) {
      if (!r.ok && r.status !== 404) return r.text().then(function(t) {
        throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 300));
      });
    }));
  }
  function create(base, body) {
    return tracked(fetch(API + setName(base), {
      method: 'POST',
      credentials: 'same-origin',
      headers: headers({
        'Content-Type': 'application/json'
      }),
      body: JSON.stringify(body)
    }).then(function(r) {
      if (!r.ok) return r.text().then(function(t) {
        logWrite('POST', setName(base), false, 'HTTP ' + r.status + ' ' + t.slice(0, 300) + '  body=' + JSON.stringify(body).slice(0, 300));
        throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 300));
      });
      var id = ((r.headers.get('OData-EntityId') || '').split('(').pop() || '').replace(')', '');
      logWrite('POST', setName(base), true, id);
      if (!isGuid(id)) throw new Error('Created, but Dataverse returned no record id ' + '(OData-EntityId header missing). The record may exist - reload before retrying.');
      return id;
    }));
  }
  function lbl(rec, col) {
    return rec[P + '_' + col + FV] || null;
  }
  function val(rec, col) {
    return rec[P + '_' + col];
  }
  function lk(rec, col) {
    return rec['_' + P + '_' + col + '_value'] || null;
  }
  function lkName(rec, col) {
    return rec['_' + P + '_' + col + '_value' + FV] || null;
  }
  function day(v) {
    return v ? String(v).slice(0, 10) : '';
  }
  var OPTS = {};
  function loadOptions(base, col) {
    var key = base + '.' + col;
    if (OPTS[key]) return Promise.resolve(OPTS[key]);
    var path = API + 'EntityDefinitions(LogicalName=\'' + P + '_' + base + '\')/Attributes(LogicalName=\'' + P + '_' + col + '\')/Microsoft.Dynamics.CRM.PicklistAttributeMetadata' + '?$select=LogicalName&$expand=OptionSet($select=Options)';
    return fetch(path, {
      credentials: 'same-origin',
      headers: headers()
    }).then(function(r) {
      if (!r.ok) throw new Error('option metadata HTTP ' + r.status + ' for ' + key);
      return r.json();
    }).then(function(j) {
      var m = {};
      ((j.OptionSet || {}).Options || []).forEach(function(o) {
        var lab = o.Label || {};
        var L = lab.LocalizedLabels || [];
        var text = L.length ? L[0].Label : (lab.UserLocalizedLabel || {}).Label;
        if (text) {
          m[text] = o.Value;
          m['~' + text.toLowerCase().replace(/\s+/g, ' ').trim()] = o.Value;
        }
      });
      if (Object.keys(m).length) OPTS[key] = m; else console.warn('[dv] no options resolved for ' + key + ' - not cached');
      return m;
    }).catch(function(e) {
      console.warn('[dv] option metadata failed for ' + key, e);
      return {};
    });
  }
  var Q = {
    cluster: '$select=' + P + '_name,' + P + '_clustercode,' + P + '_sortorder,' + P + '_channelaxis,' + P + '_rationale&$orderby=' + P + '_sortorder&$top=500',
    team: '$select=' + P + '_name,' + P + '_teamtype,' + P + '_membershiprule,' + P + '_channelaxis,' + P + '_siteurl,_' + P + '_cluster_value',
    channel: '$select=' + P + '_name,' + P + '_channeltype,' + P + '_lifecyclestate,' + P + '_baselinestart,' + P + '_naminggrammar,' + P + '_siteurl,_' + P + '_team_value,_' + P + '_cluster_value',
    ownertitle: '$select=' + P + '_name,_' + P + '_defaultassignee_value&$top=500',
    checklistitem: '$select=' + P + '_name,' + P + '_itemcode,' + P + '_wbsid,' + P + '_description,' + P + '_deliverable,' + P + '_workstream,' + P + '_weightpoints,' + P + '_durationdays,' + P + '_offsetdays,' + P + '_sequence,' + P + '_executionway,' + P + '_isactive,' + P + '_scope,' + P + '_baselineflag,_' + P + '_ownertitle_value,_' + P + '_predecessor_value&$top=500&$orderby=' + P + '_sequence',
    rule: '$select=' + P + '_name,' + P + '_statement,' + P + '_rationale,' + P + '_severity,' + P + '_rulestatus,' + P + '_owner,' + P + '_effectivefrom,' + P + '_version,' + P + '_systemchecked' + '&$expand=' + P + '_rule_checklistitem($select=' + P + '_wbsid)' + '&$top=500',
    project: '$select=' + P + '_name,' + P + '_projectcode,' + P + '_workstream2,' + P + '_owner2,' + P + '_description,' + P + '_sortorder' + '&$expand=' + P + '_project_checklistitem($select=' + P + '_wbsid)' + '&$orderby=' + P + '_sortorder&$top=500',
    activitylog: '$select=' + P + '_occurred,' + P + '_dayof,' + P + '_weekof,' + P + '_action,' + P + '_target,' + P + '_field,' + P + '_oldvalue,' + P + '_newvalue,' + P + '_recordref,' + P + '_actorname,_' + P + '_planchannel_value,_' + P + '_checklistitem_value' + '&$orderby=' + P + '_occurred',
    projecttask: '$select=' + P + '_name,' + P + '_wbsid,' + P + '_subactivity,' + P + '_deliverable,' + P + '_taskstatus,' + P + '_duedate,' + P + '_sequence,' + P + '_baselineflag,_' + P + '_project_value,_' + P + '_responsible_value,_' + P + '_assignee_value,' + P + '_baselinestart,' + P + '_actualstart,' + P + '_actualend,' + P + '_blocker,_' + P + '_dependson_value' + '&$orderby=' + P + '_sequence&$top=2000',
    channelchecklist: '$select=' + P + '_status,' + P + '_percentcomplete,' + P + '_startdate,' + P + '_duedate,' + P + '_actualstart,' + P + '_actualend,' + P + '_dependencystatus,' + P + '_remarks,' + P + '_lastupdate,_' + P + '_planchannel_value,_' + P + '_checklistitem_value,_' + P + '_assignee_value'
  };
  var PLAN_Q = '$select=org_channelname,org_teamname,org_teamobjectid,org_channelobjectid,' + 'org_cluster,org_channeltype,org_targetaction,org_archivestatus,' + 'org_sharepointsiteurl,org_rooturl,org_rootpath,org_roottype,org_plankey' + '';
  function partialBanner() {
    var host = document.querySelector('main') || document.body;
    var id = 'dvPartial', old = document.getElementById(id);
    if (!window.DV_PARTIAL || !window.DV_PARTIAL.length) {
      if (old) old.remove();
      return;
    }
    var el = old || document.createElement('div');
    el.id = id;
    el.className = 'warnbox';
    el.style.margin = '0 0 14px';
    el.innerHTML = '<b>Some data did not load.</b> Everything else on this page is real and ' + 'current; the sections below that depend on the following are empty rather ' + 'than wrong.<br><code style=\'font-size:11px\'>' + window.DV_PARTIAL.map(function(x) {
      return esc(x);
    }).join('<br>') + '</code>';
    if (!old && host.firstChild) host.insertBefore(el, host.firstChild); else if (!old) host.appendChild(el);
  }
  window.dvBoot = function() {
    return boot();
  };
  function boot(opts) {
    var soft = !!(opts && opts.soft), seq0 = WRITE_SEQ;
    var line = document.getElementById('estateLine');
    if (line && !soft) line.textContent = 'Loading from Dataverse…';
    if (!SAME_ORIGIN) {
      fail('wrong origin', 'This page is served from ' + location.origin + ' but the data lives at ' + ORG + '. The browser blocks that.');
      return Promise.resolve();
    }
    var order = [ 'activitylog', 'ownertitle', 'checklistitem', 'rule', 'channelchecklist', 'project', 'projecttask' ];
    var usersQ = 'systemusers?$select=systemuserid,fullname,internalemailaddress,domainname' + '&$filter=isdisabled eq false and applicationid eq null' + '&$orderby=fullname&$top=1000';
    var failed = [];
    var Q_STEP_LEGACY = Q.projecttask.replace(',' + P + '_baselinestart,' + P + '_actualstart,' + P + '_actualend,' + P + '_blocker,_' + P + '_dependson_value', '');
    window.STEP_EXTRA = true;
    var calls = order.map(function(b) {
      var q = query(b, Q[b]);
      if (b === 'projecttask') q = q.catch(function(e) {
        console.warn('[dv] project steps without the new columns', e);
        window.STEP_EXTRA = false;
        return query(b, Q_STEP_LEGACY);
      });
      return q.catch(function(e) {
        failed.push(b + ': ' + String(e.message || e).slice(0, 200));
        console.error('[dv] ' + b + ' failed', e);
        return [];
      });
    });
    calls.push(fetch(API + usersQ, {
      headers: headers(),
      credentials: 'same-origin'
    }).then(function(r) {
      return r.ok ? r.json() : {
        value: []
      };
    }).then(function(j) {
      return j.value || [];
    }).catch(function() {
      return [];
    }));
    calls.push(pageAll(API + PLAN_SET + '?' + PLAN_Q, 'teams and channels plan').catch(function(e) {
      failed.push('teams and channels plan: ' + String(e.message || e).slice(0, 200));
      console.error('[dv] plan failed', e);
      return [];
    }));
    return Promise.all(calls).then(function(res) {
      if (soft) {
        if (failed.length || !(res[order.length + 1] || []).length) return {
          kept: true,
          why: failed.length ? failed.join('; ') : 'the plan came back empty'
        };
        if (DV_PENDING > 0 || WRITE_SEQ !== seq0) return {
          retry: true
        };
      }
      if (failed.length === order.length) {
        fail('query failed', failed.join('<br>'));
        return;
      }
      window.DV_PARTIAL = failed;
      partialBanner();
      USERS.length = 0;
      (res[order.length] || []).forEach(function(u) {
        var label = u.fullname || u.internalemailaddress || u.domainname || u.systemuserid;
        USERS.push({
          id: u.systemuserid,
          name: label,
          email: u.internalemailaddress || u.domainname || ''
        });
      });
      console.log('tracker: ' + USERS.length + ' users loaded for the assignee list');
      if (!USERS.length) console.warn('tracker: no users returned - the assignee dropdown will fall back to text');
      var d = {};
      order.forEach(function(b, i) {
        d[b] = res[i];
      });
      d.plan = res[order.length + 1] || [];
      console.log('tracker: ' + d.plan.length + ' plan rows read');
      map(d, soft);
      window.DATA_GEN = (window.DATA_GEN || 0) + 1;
      LAST_LOAD = Date.now();
      syncLine();
      if (soft) {
        loadSnapshots();
        return {
          ok: true
        };
      }
      loadMe().then(function() {
        return snapshotToday();
      }).catch(function(e) {
        console.warn('post-load tasks skipped', e);
      }).then(function() {
        return loadSnapshots();
      });
    }).catch(function(e) {
      if (soft) return {
        kept: true,
        why: String(e.message || e)
      };
      fail('query failed', e.message);
    });
  }
  function orderAndNumber() {
    if (typeof byWbs !== 'function') return;
    MASTER.sort(byWbs);
    PROJECTS.forEach(function(pr) {
      if (pr.tasks) pr.tasks.sort(typeof byStepDate === 'function' ? byStepDate : byWbs);
    });
    PROJECTS.sort(function(a, b) {
      var x = parseInt(String(a.ws || '999'), 10) || 999;
      var y = parseInt(String(b.ws || '999'), 10) || 999;
      return x - y || String(a.name || '').localeCompare(String(b.name || ''));
    });
    if (typeof assignNumbers === 'function') assignNumbers(MASTER);
    if (typeof numberProjects === 'function') numberProjects(PROJECTS);
  }
  function map(d, soft) {
    var plan = (d.plan || []).filter(function(r) {
      return PLAN_IN_SCOPE[pl(r, 'targetaction')] === 1;
    });
    var nameVotes = {};
    plan.forEach(function(r) {
      var t = pv(r, 'teamobjectid'), n = pv(r, 'teamname') || '';
      if (!t) return;
      (nameVotes[t] = nameVotes[t] || {})[n] = (nameVotes[t][n] || 0) + 1;
    });
    function teamName(tid) {
      var v = nameVotes[tid] || {}, best = '', n = -1;
      Object.keys(v).forEach(function(k) {
        if (v[k] > n) {
          n = v[k];
          best = k;
        }
      });
      return best || '(unnamed team)';
    }
    CLUSTERS.length = 0;
    var seenCl = {};
    plan.forEach(function(r) {
      var c = pl(r, 'cluster') || 'Unassigned';
      if (seenCl[c]) return;
      seenCl[c] = 1;
      CLUSTERS.push({
        id: 'CL:' + c,
        no: CLUSTERS.length + 1,
        name: c,
        full: c,
        axis: ''
      });
    });
    CLUSTERS.sort(function(a, b) {
      if (a.name === 'Unassigned' !== (b.name === 'Unassigned')) return a.name === 'Unassigned' ? 1 : -1;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    CLUSTERS.forEach(function(c, i) {
      c.no = i + 1;
    });
    TEAMS.length = 0;
    var byTeam = {};
    plan.forEach(function(r) {
      var tid = pv(r, 'teamobjectid');
      if (!tid) return;
      (byTeam[tid] = byTeam[tid] || []).push(r);
    });
    Object.keys(byTeam).forEach(function(tid) {
      var rows = byTeam[tid];
      var gen = rows.filter(function(r) {
        return String(pv(r, 'channelname') || '').trim().toLowerCase() === 'general';
      })[0];
      var site = gen ? pv(gen, 'sharepointsiteurl') : null;
      if (!site) {
        rows.map(function(r) {
          return pv(r, 'sharepointsiteurl') || '';
        }).filter(Boolean).sort(function(a, b) {
          return a.length - b.length;
        }).slice(0, 1).forEach(function(u) {
          site = u;
        });
      }
      var votes = {};
      rows.forEach(function(r) {
        var c = pl(r, 'cluster') || 'Unassigned';
        votes[c] = (votes[c] || 0) + 1;
      });
      var cl = 'Unassigned', n = -1;
      Object.keys(votes).forEach(function(k) {
        if (votes[k] > n) {
          n = votes[k];
          cl = k;
        }
      });
      TEAMS.push({
        id: tid,
        name: teamName(tid),
        clusterId: 'CL:' + cl,
        type: '',
        rule: '',
        axis: '',
        siteUrl: site || ''
      });
    });
    TEAMS.sort(function(a, b) {
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    CHANNELS.length = 0;
    plan.forEach(function(r) {
      var name = pv(r, 'channelname') || '(unnamed)';
      var action = pl(r, 'targetaction');
      var link = pv(r, 'rooturl') || pv(r, 'sharepointsiteurl') || '';
      CHANNELS.push({
        id: r['org_teamschannelplanid'],
        name: name,
        teamId: pv(r, 'teamobjectid'),
        clusterId: 'CL:' + (pl(r, 'cluster') || 'Unassigned'),
        type: pl(r, 'channeltype') || 'Standard',
        state: action === 'Add' ? 'In Build' : 'Live',
        action: action,
        wave: 1,
        baselineStart: '',
        siteUrl: link,
        teamSiteUrl: '',
        rootPath: pv(r, 'rootpath') || '',
        rootType: pl(r, 'roottype') || '',
        channelObjectId: pv(r, 'channelobjectid') || '',
        planKey: pv(r, 'plankey') || '',
        archiveStatus: pl(r, 'archivestatus') || '',
        isGeneral: String(name).trim().toLowerCase() === 'general' || name === 'Group Announcement',
        ownSite: true
      });
    });
    var teamSite = {};
    TEAMS.forEach(function(t) {
      teamSite[t.id] = t.siteUrl;
    });
    CHANNELS.forEach(function(c) {
      c.teamSiteUrl = teamSite[c.teamId] || '';
    });
    CHANNELS.sort(function(a, b) {
      if (a.teamId !== b.teamId) return 0;
      if (a.isGeneral !== b.isGeneral) return a.isGeneral ? -1 : 1;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    Object.keys(ROLE_MAP).forEach(function(k) {
      delete ROLE_MAP[k];
    });
    window.OWNER_TITLES = [];
    var OWNER_TITLES = window.OWNER_TITLES;
    var titleById = {};
    d.ownertitle.forEach(function(t) {
      var n = val(t, 'name');
      titleById[t[P + '_ownertitleid']] = n;
      var who = lkName(t, 'defaultassignee');
      ROLE_MAP[n] = who ? [ who ] : [];
      OWNER_TITLES.push({
        id: t[P + '_ownertitleid'],
        name: n
      });
    });
    if (typeof ROLES !== 'undefined') {
      ROLES.length = 0;
      Object.keys(ROLE_MAP).forEach(function(k) {
        ROLES.push(k);
      });
    }
    var itemByGuid = {};
    MASTER.length = 0;
    d.checklistitem.forEach(function(m, i) {
      var o = {
        id: m[P + '_checklistitemid'],
        guid: m[P + '_checklistitemid'],
        seq: val(m, 'sequence') || i + 1,
        wbs: val(m, 'wbsid') || '',
        name: val(m, 'name'),
        code: val(m, 'itemcode') || '',
        desc: val(m, 'description') || '',
        deliverable: val(m, 'deliverable') || '',
        phase: lbl(m, 'workstream') || '',
        role: titleById[lk(m, 'ownertitle')] || '',
        weight: Number(val(m, 'weightpoints') || 0),
        dur: val(m, 'durationdays') === null ? null : Number(val(m, 'durationdays')),
        offset: Number(val(m, 'offsetdays') || 0),
        exec: lbl(m, 'executionway') || 'Manual',
        active: val(m, 'isactive') !== false,
        scope: lbl(m, 'scope') || 'Per channel',
        flag: val(m, 'baselineflag') || '',
        predGuid: lk(m, 'predecessor'),
        pred: '',
        from: ''
      };
      o._savedWeight = o.weight;
      itemByGuid[o.id] = o;
      MASTER.push(o);
    });
    MASTER.forEach(function(m) {
      m.pred = m.predGuid && itemByGuid[m.predGuid] ? itemByGuid[m.predGuid].wbs : '';
    });
    LOG.length = 0;
    (d.activitylog || []).forEach(function(x) {
      LOG.push({
        at: val(x, 'occurred'),
        day: day(val(x, 'dayof')),
        week: val(x, 'weekof') || '',
        action: lbl(x, 'action') || '',
        target: lbl(x, 'target') || '',
        field: val(x, 'field') || '',
        old: val(x, 'oldvalue') || '',
        now: val(x, 'newvalue') || '',
        ref: val(x, 'recordref') || '',
        actor: val(x, 'actorname') || '',
        chId: lk(x, 'channel'),
        itemId: lk(x, 'checklistitem')
      });
    });
    RULES.length = 0;
    d.rule.forEach(function(r) {
      RULES.push({
        id: r[P + '_ruleid'],
        code: val(r, 'name'),
        text: val(r, 'statement') || '',
        why: val(r, 'rationale') || '',
        status: 'Approved',
        owner: val(r, 'owner') || '',
        from: day(val(r, 'effectivefrom')),
        v: val(r, 'version') || 1,
        check: val(r, 'systemchecked') === true,
        items: (r[P + '_rule_checklistitem'] || []).map(function(x) {
          return x[P + '_wbsid'];
        }).filter(function(x) {
          return !!x;
        })
      });
    });
    INSTANCES.length = 0;
    d.channelchecklist.forEach(function(x) {
      INSTANCES.push({
        id: x[P + '_channelchecklistid'],
        chId: lk(x, 'planchannel'),
        itemId: lk(x, 'checklistitem'),
        assignee: lkName(x, 'assignee') || '',
        assigneeId: lk(x, 'assignee') || '',
        statusStored: lbl(x, 'status') || 'Not Started',
        status: effectiveStatus(lbl(x, 'status') || 'Not Started', day(val(x, 'actualstart')), day(val(x, 'actualend')), val(x, 'percentcomplete')),
        pct: Number(val(x, 'percentcomplete') || 0),
        start: day(val(x, 'startdate')),
        due: day(val(x, 'duedate')),
        actualStart: day(val(x, 'actualstart')),
        actualEnd: day(val(x, 'actualend')),
        depStatus: lbl(x, 'dependencystatus') || 'No Dependency',
        remarks: val(x, 'remarks') || '',
        lastUpdate: day(val(x, 'lastupdate')),
        note: ''
      });
    });
    if (typeof PROJECTS !== 'undefined') {
      PROJECTS.length = 0;
      var byProj = {};
      (d.project || []).forEach(function(r) {
        var o = {
          id: r[P + '_projectid'],
          code: val(r, 'projectcode') || '',
          name: val(r, 'name'),
          ws: val(r, 'workstream2') || '',
          owner: val(r, 'owner2') || '',
          desc: val(r, 'description') || '',
          gates: (r[P + '_project_checklistitem'] || []).map(function(g) {
            return g[P + '_wbsid'];
          }).filter(Boolean),
          tasks: []
        };
        byProj[o.id] = o;
        PROJECTS.push(o);
      });
      (d.projecttask || []).forEach(function(r) {
        var pj = byProj[lk(r, 'project')];
        if (!pj) return;
        pj.tasks.push({
          id: r[P + '_projecttaskid'],
          wbs: val(r, 'wbsid') || '',
          name: val(r, 'name'),
          sub: val(r, 'subactivity') || '',
          who: lkName(r, 'responsible') || '',
          whoId: lk(r, 'responsible') || '',
          assignee: lkName(r, 'assignee') || '',
          assigneeId: lk(r, 'assignee') || '',
          deliverable: val(r, 'deliverable') || '',
          due: day(val(r, 'duedate')),
          baseStart: day(val(r, 'baselinestart')),
          actualStart: day(val(r, 'actualstart')),
          actualEnd: day(val(r, 'actualend')),
          blocker: val(r, 'blocker') || '',
          dependsOnId: lk(r, 'dependson') || '',
          statusStored: lbl(r, 'taskstatus') || 'Not Started',
          status: effectiveStatus(lbl(r, 'taskstatus') || 'Not Started', day(val(r, 'actualstart')), day(val(r, 'actualend')), 0),
          flag: val(r, 'baselineflag') || ''
        });
      });
    }
    if (typeof SNAPSHOTS !== 'undefined') {
      SNAPSHOTS.length = 0;
      try {
        var s0 = score(scopedRows());
        SNAPSHOTS.push({
          date: ymd(),
          scope: 'Overall',
          pct: s0.pct,
          earned: s0.earned,
          applicable: s0.applicable,
          channels: scopedChannels().length,
          items: MASTER.filter(function(m) {
            return m.active;
          }).length,
          enablement: 0,
          note: 'live figure - history loading'
        });
      } catch (e) {}
    }
    var box = document.getElementById('dvErr');
    if (box) box.remove();
    var first = CHANNELS.filter(function(c) {
      return IN_SCOPE.indexOf(c.state) >= 0;
    })[0] || CHANNELS[0];
    var keep = soft && CHANNELS.some(function(c) {
      return c.id === selected;
    });
    if (first && !keep) {
      selected = first.id;
      if (typeof revealSelected === 'function') revealSelected();
    }
    orderAndNumber();
    try {
      refresh();
      if (typeof renderEstate === 'function') renderEstate();
    } catch (e) {
      fail('render failed after loading', e.message + '\n' + (e.stack || '').split('\n')[1]);
      return;
    }
    console.log('tracker: loaded', CLUSTERS.length, 'clusters,', TEAMS.length, 'teams,', CHANNELS.length, 'channels,', MASTER.length, 'items,', INSTANCES.length, 'rows');
  }
  var FIELD = {
    start: 'startdate',
    due: 'duedate',
    actualStart: 'actualstart',
    actualEnd: 'actualend',
    pct: 'percentcomplete',
    remarks: 'remarks'
  };
  var LOOKUP = {
    assignee: [ 'assignee', 'systemusers', 'assigneeId' ]
  };
  function flash(inst, cls) {
    var el = document.querySelector('[data-i="' + inst.id + '"]');
    if (!el) return;
    el.classList.remove('saving', 'saved', 'failed');
    if (cls) el.classList.add(cls);
    if (cls === 'saved') setTimeout(function() {
      el.classList.remove('saved');
    }, 1200);
  }
  function effectiveStatus(stored, actualStart, actualEnd, pct) {
    var st = stored || 'Not Started';
    if (st === 'N/A' || st === 'Out of scope' || st === 'Done') return st;
    if (actualEnd || Number(pct || 0) >= 100) return 'Done';
    if (st === 'Blocked') return st;
    if ((actualStart || Number(pct || 0) > 0) && st === 'Not Started') return 'In Progress';
    return st;
  }
  window.effectiveStatus = effectiveStatus;
  function optVal(m, label, what) {
    if (label === undefined || label === null || label === '') return undefined;
    var v = m[label];
    if (v === undefined) v = m['~' + String(label).toLowerCase().replace(/\s+/g, ' ').trim()];
    if (v === undefined && typeof toast === 'function') toast('<b>' + esc(what || 'Status') + ' not saved.</b> Dataverse has no option called “' + esc(label) + '”. The dates were saved; the status was not.');
    return v;
  }
  function reread(inst) {
    return fetch(API + setName('channelchecklist') + '(' + inst.id + ')?' + Q.channelchecklist.replace('', ''), {
      headers: headers(),
      credentials: 'same-origin'
    }).then(function(r) {
      return r.ok ? r.json() : null;
    }).then(function(x) {
      if (!x) return;
      inst.statusStored = lbl(x, 'status') || 'Not Started';
      inst.pct = Number(val(x, 'percentcomplete') || 0);
      inst.start = day(val(x, 'startdate'));
      inst.due = day(val(x, 'duedate'));
      inst.actualStart = day(val(x, 'actualstart'));
      inst.actualEnd = day(val(x, 'actualend'));
      inst.status = effectiveStatus(inst.statusStored, inst.actualStart, inst.actualEnd, inst.pct);
      inst.depStatus = lbl(x, 'dependencystatus') || 'No Dependency';
      inst.remarks = val(x, 'remarks') || '';
      inst.assignee = lkName(x, 'assignee') || '';
      inst.assigneeId = lk(x, 'assignee') || '';
      inst.lastUpdate = day(val(x, 'lastupdate'));
      if (!window.DV_QUIET) refresh();
    }).catch(function(e) {
      console.warn('re-read failed', e);
    });
  }
  window.dvSave = function(inst, field) {
    if (!inst || !inst.id) return;
    inst._saveErr = '';
    flash(inst, 'saving');
    var _was = inst._last ? inst._last[field] : undefined;
    var body = {}, pre = Promise.resolve();
    if (FIELD[field]) {
      body[P + '_' + FIELD[field]] = field === 'pct' ? Number(inst[field] || 0) : inst[field] || null;
    } else if (LOOKUP[field]) {
      var L = LOOKUP[field], id = inst[L[2]];
      if (id) body[P + '_' + L[0] + '@odata.bind'] = '/' + L[1] + '(' + id + ')'; else body[P + '_' + L[0] + '@odata.bind'] = null;
    }
    body[P + '_lastupdate'] = ymd();
    if (field === 'status' || field === 'pct') {
      pre = loadOptions('channelchecklist', 'status').then(function(m) {
        var sv = optVal(m, inst.status, 'Status');
        if (sv !== undefined) body[P + '_status'] = sv;
        body[P + '_percentcomplete'] = Number(inst.pct || 0);
        body[P + '_actualstart'] = inst.actualStart || null;
        body[P + '_actualend'] = inst.actualEnd || null;
      });
    } else if (field === 'depStatus') {
      pre = loadOptions('channelchecklist', 'dependencystatus').then(function(m) {
        if (m[inst.depStatus] !== undefined) body[P + '_dependencystatus'] = m[inst.depStatus];
      });
    }
    pre = tracked(pre, true);
    return pre.then(function() {
      return patch('channelchecklist', inst.id, body);
    }).then(function() {
      if (field === 'status') inst.statusStored = inst.status;
      var m = typeof itOf === 'function' ? itOf(inst.itemId) : null;
      var ch = typeof chOf === 'function' ? chOf(inst.chId) : null;
      logEvent({
        action: 'Updated',
        target: 'Checklist row',
        field: field,
        old: _was,
        now: inst[field],
        ref: inst.id,
        channelId: inst.chId,
        itemId: m && (m.guid || m.id),
        name: (ch ? ch.name : '?') + ' / ' + (m ? m.name : '?') + ' - ' + field
      });
      inst._last = inst._last || {};
      inst._last[field] = inst[field];
      return reread(inst);
    }).then(function() {
      flash(inst, 'saved');
    }).catch(function(e) {
      inst._saveErr = String(e.message || e);
      if (!window.DV_QUIET && window.dvReloadSoon) window.dvReloadSoon(2500);
      flash(inst, 'failed');
      if (typeof toast === 'function') toast('<b>Not saved.</b> ' + String(e.message || e) + '<br>The screen is ahead of the database — reload before trusting the number.');
      console.error('dvSave', e);
    });
  };
  window.dvSaveFields = function(inst, fields, before) {
    if (!inst || !inst.id || !fields || !fields.length) return Promise.resolve();
    inst._saveErr = '';
    flash(inst, 'saving');
    var body = {}, pre = Promise.resolve();
    fields.forEach(function(f) {
      if (f === 'start' || f === 'due' || f === 'remarks') body[P + '_' + FIELD[f]] = inst[f] || null;
    });
    var st = fields.some(function(f) {
      return f === 'status' || f === 'actualStart' || f === 'actualEnd' || f === 'pct';
    });
    if (st) pre = loadOptions('channelchecklist', 'status').then(function(m) {
      var sv = optVal(m, inst.status, 'Status');
      if (sv !== undefined) body[P + '_status'] = sv;
      body[P + '_percentcomplete'] = Number(inst.pct || 0);
      body[P + '_actualstart'] = inst.actualStart || null;
      body[P + '_actualend'] = inst.actualEnd || null;
    });
    body[P + '_lastupdate'] = ymd();
    pre = tracked(pre, true);
    return pre.then(function() {
      return patch('channelchecklist', inst.id, body);
    }).then(function() {
      if (st) inst.statusStored = inst.status;
      var m = typeof itOf === 'function' ? itOf(inst.itemId) : null;
      var ch = typeof chOf === 'function' ? chOf(inst.chId) : null;
      inst._last = inst._last || {};
      fields.forEach(function(f) {
        if (f === 'pct') return;
        logEvent({
          action: 'Updated',
          target: 'Checklist row',
          field: f,
          old: before ? before[f] : undefined,
          now: inst[f],
          ref: inst.id,
          channelId: inst.chId,
          itemId: m && (m.guid || m.id),
          name: (ch ? ch.name : '?') + ' / ' + (m ? m.name : '?') + ' - ' + f + ' (bulk)'
        });
        inst._last[f] = inst[f];
      });
      return reread(inst);
    }).then(function() {
      flash(inst, 'saved');
    }).catch(function(e) {
      inst._saveErr = String(e.message || e);
      flash(inst, 'failed');
      console.error('dvSaveFields', e);
    });
  };
  window.dvCreateRows = function(rows) {
    rows = (rows || []).filter(function(i) {
      var it = itOf(i.itemId);
      return it && isGuid(it.guid || '');
    });
    if (!rows.length) return Promise.resolve();
    return loadOptions('channelchecklist', 'status').then(function(m) {
      var seq = Promise.resolve(), made = 0, failed = 0, notYet = 0;
      rows.forEach(function(i) {
        var ch = chOf(i.chId), it = itOf(i.itemId);
        if (!ch || !it) return;
        if (!isGuid(it.guid) || !isGuid(ch.id)) {
          notYet++;
          return;
        }
        var body = {};
        body[P + '_name'] = (ch.name + ' / ' + it.name).slice(0, 300);
        body[P + '_planchannel@odata.bind'] = '/' + PLAN_SET + '(' + ch.id + ')';
        body[P + '_checklistitem@odata.bind'] = '/' + setName('checklistitem') + '(' + it.guid + ')';
        body[P + '_percentcomplete'] = 0;
        body[P + '_startdate'] = i.start || null;
        body[P + '_duedate'] = i.due || null;
        body[P + '_lastupdate'] = ymd();
        if (m['Not Started'] !== undefined) body[P + '_status'] = m['Not Started'];
        seq = seq.then(function() {
          return create('channelchecklist', body).then(function(id) {
            i.id = id;
            made++;
          }).catch(function(e) {
            failed++;
            console.error('create row', e);
          });
        });
      });
      return seq.then(function() {
        if (notYet && !made && !failed) return;
        if (typeof toast === 'function') toast('<b>' + made + '</b> checklist rows created in Dataverse.' + (failed ? ' <b>' + failed + '</b> failed — see the console.' : '') + (notYet ? ' ' + notYet + ' deferred until the item itself is saved.' : ''));
      });
    });
  };
  function mondayOf(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - (x.getDay() + 6) % 7);
    return ymd(x);
  }
  var ME = null;
  function whoAmI() {
    if (ME) return Promise.resolve(ME);
    return query('__whoami', '').catch(function() {
      return null;
    }).then(function() {
      return ME;
    });
  }
  function loadMe() {
    return fetch(API + 'WhoAmI', {
      credentials: 'same-origin',
      headers: headers()
    }).then(function(r) {
      return r.ok ? r.json() : null;
    }).then(function(j) {
      if (!j || !j.UserId) return null;
      return fetch(API + 'systemusers(' + j.UserId + ')?$select=fullname', {
        credentials: 'same-origin',
        headers: headers()
      }).then(function(r) {
        return r.ok ? r.json() : null;
      }).then(function(u) {
        ME = {
          id: j.UserId,
          name: u && u.fullname || 'Unknown'
        };
        window.DV_ME = ME;
        return ME;
      });
    }).catch(function() {
      return null;
    });
  }
  var logFails = 0;
  function logEvent(e) {
    if (!e || window.DV_LOG_OFF) return Promise.resolve();
    var now = new Date;
    if (typeof LOG !== 'undefined') LOG.push({
      at: now.toISOString(),
      day: ymd(now),
      week: mondayOf(now),
      action: e.action || '',
      target: e.target || '',
      field: e.field || '',
      old: e.old === undefined || e.old === null ? '' : String(e.old).slice(0, 250),
      now: e.now === undefined || e.now === null ? '' : String(e.now).slice(0, 250),
      ref: e.ref || '',
      actor: ME ? ME.name : '',
      chId: e.channelId || null,
      itemId: e.itemId || null
    });
    var body = {};
    body[P + '_name'] = String(e.name || e.action + ' ' + e.target).slice(0, 300);
    body[P + '_occurred'] = now.toISOString();
    body[P + '_dayof'] = ymd(now);
    body[P + '_weekof'] = mondayOf(now);
    body[P + '_field'] = e.field || null;
    body[P + '_oldvalue'] = e.old === undefined || e.old === null ? null : String(e.old).slice(0, 250);
    body[P + '_newvalue'] = e.now === undefined || e.now === null ? null : String(e.now).slice(0, 250);
    body[P + '_recordref'] = e.ref || null;
    body[P + '_detail'] = e.detail || null;
    if (ME) {
      body[P + '_actorname'] = ME.name;
      body[P + '_loggedby@odata.bind'] = '/systemusers(' + ME.id + ')';
    }
    if (isGuid(e.channelId)) body[P + '_planchannel@odata.bind'] = '/' + PLAN_SET + '(' + e.channelId + ')';
    if (isGuid(e.itemId)) body[P + '_checklistitem@odata.bind'] = '/' + setName('checklistitem') + '(' + e.itemId + ')';
    if (isGuid(e.projectId)) body[P + '_project@odata.bind'] = '/' + setName('project') + '(' + e.projectId + ')';
    var pre = Promise.resolve();
    if (e.action || e.target) {
      pre = Promise.all([ e.action ? loadOptions('activitylog', 'action') : Promise.resolve({}), e.target ? loadOptions('activitylog', 'target') : Promise.resolve({}) ]).then(function(m) {
        if (e.action && m[0][e.action] !== undefined) body[P + '_action'] = m[0][e.action];
        if (e.target && m[1][e.target] !== undefined) body[P + '_target'] = m[1][e.target];
      }).catch(function() {});
    }
    return pre.then(function() {
      return fetch(API + setName('activitylog'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: headers({
          'Content-Type': 'application/json'
        }),
        body: JSON.stringify(body)
      });
    }).then(function(r) {
      if (!r.ok && logFails++ === 0) console.warn('activity log write failed - logging continues silently');
    }).catch(function() {
      logFails++;
    });
  }
  window.dvLog = logEvent;
  function loadSnapshots() {
    if (typeof SNAPSHOTS === 'undefined') return Promise.resolve();
    return query('progresssnapshot', '$select=' + P + '_snapshotdate,' + P + '_scoperef,' + P + '_percent,' + P + '_earnedpoints,' + P + '_applicablepoints,' + P + '_channelsinscope,' + P + '_activeitems' + '&$filter=' + P + '_scoperef eq \'PORTFOLIO\' or startswith(' + P + '_scoperef,\'PJ:\')' + '&$orderby=' + P + '_snapshotdate asc').then(function(rows) {
      var byDay = {};
      rows.forEach(function(r) {
        var d = day(r[P + '_snapshotdate']);
        if (!d) return;
        var e = byDay[d] = byDay[d] || {
          date: d,
          pct: null,
          earned: 0,
          applicable: 0,
          channels: 0,
          items: 0,
          pe: 0,
          pa: 0
        };
        if (r[P + '_scoperef'] === 'PORTFOLIO') {
          e.pct = Number(r[P + '_percent'] || 0);
          e.earned = Number(r[P + '_earnedpoints'] || 0);
          e.applicable = Number(r[P + '_applicablepoints'] || 0);
          e.channels = Number(r[P + '_channelsinscope'] || 0);
          e.items = Number(r[P + '_activeitems'] || 0);
        } else {
          e.pe += Number(r[P + '_earnedpoints'] || 0);
          e.pa += Number(r[P + '_applicablepoints'] || 0);
        }
      });
      var days = Object.keys(byDay).sort().map(function(k) {
        return byDay[k];
      }).filter(function(e) {
        return e.pct !== null;
      });
      if (!days.length) return;
      SNAPSHOTS.length = 0;
      days.forEach(function(e) {
        SNAPSHOTS.push({
          date: e.date,
          scope: 'Overall',
          pct: e.pct,
          earned: e.earned,
          applicable: e.applicable,
          channels: e.channels,
          items: e.items,
          enablement: e.pa ? e.pe / e.pa * 100 : 0,
          stored: true,
          note: ''
        });
      });
      window.SNAP_LOADED = true;
      console.info('[dv] ' + days.length + ' days of snapshot history read');
      if (typeof paneShown === 'function' && paneShown('pane-weekly') && typeof renderSnapshots === 'function') renderSnapshots();
    }).catch(function(e) {
      console.warn('[dv] snapshot history not read', e);
    });
  }
  function snapshotToday() {
    if (!CHANNELS.length || !INSTANCES.length) return Promise.resolve();
    var today = ymd();
    var week = mondayOf(new Date);
    var active = MASTER.filter(function(m) {
      return m.active !== false;
    }).length;
    return Promise.all([ query('progresssnapshot', '$select=' + P + '_scoperef&$filter=' + P + '_snapshotdate eq ' + today + '&$top=500').catch(function() {
      return [];
    }), query('progresssnapshot', '$select=' + P + '_scoperef&$filter=startswith(' + P + '_scoperef,\'CH:\')' + '&$orderby=' + P + '_snapshotdate desc&$top=500').catch(function() {
      return [];
    }) ]).then(function(res) {
      var have = {}, haveWeek = {};
      res[0].forEach(function(r) {
        have[r[P + '_scoperef'] || ''] = 1;
      });
      res[1].forEach(function(r) {
        var parts = String(r[P + '_scoperef'] || '').split(':');
        if (parts.length > 2) haveWeek[parts[1]] = 1;
      });
      var want = [];
      var all = typeof scopedRows === 'function' ? scopedRows() : [];
      want.push({
        scope: 'Overall',
        ref: 'PORTFOLIO',
        s: score(all),
        chans: scopedChannels().length,
        note: 'Portfolio, written on first load of the day.'
      });
      CLUSTERS.forEach(function(cl) {
        var chs = scopedChannels().filter(function(c) {
          return c.clusterId === cl.id;
        });
        if (!chs.length) return;
        want.push({
          scope: 'Cluster',
          ref: 'CL:' + cl.name,
          chans: chs.length,
          s: scoreMany(chs.map(function(c) {
            return c.id;
          })),
          note: 'Cluster, daily.'
        });
      });
      TEAMS.forEach(function(t) {
        var chs = scopedChannels().filter(function(c) {
          return c.teamId === t.id;
        });
        if (!chs.length) return;
        want.push({
          scope: 'Team',
          ref: 'TM:' + t.name,
          chans: chs.length,
          s: scoreMany(chs.map(function(c) {
            return c.id;
          })),
          note: 'Team, daily.'
        });
      });
      (window.PROJECTS || []).forEach(function(pr) {
        var sc = projScore(pr);
        want.push({
          scope: 'Project',
          ref: 'PJ:' + (pr.code || pr.name),
          chans: 0,
          s: {
            pct: sc.pct,
            earned: sc.done,
            applicable: sc.total
          },
          note: 'Project steps done / steps live, daily.'
        });
      });
      if (!haveWeek[week]) {
        scopedChannels().forEach(function(c) {
          want.push({
            scope: 'Channel',
            ref: 'CH:' + week + ':' + ((TEAMS.filter(function(t) {
              return t.id === c.teamId;
            })[0] || {}).name || '') + ' / ' + c.name,
            chans: 1,
            s: scoreChannel(c.id),
            note: 'Channel, weekly series for week of ' + week + '.'
          });
        });
      }
      var todo = want.filter(function(w) {
        return !have[w.ref];
      });
      if (!todo.length) return;
      return loadOptions('progresssnapshot', 'scope').then(function(opt) {
        var seq = Promise.resolve(), made = 0, byScope = {};
        todo.forEach(function(w) {
          var b = {};
          b[P + '_name'] = (today + '  ' + w.ref).slice(0, 150);
          b[P + '_snapshotdate'] = today;
          b[P + '_scoperef'] = w.ref;
          if (opt[w.scope] !== undefined) b[P + '_scope'] = opt[w.scope];
          b[P + '_percent'] = Math.round((w.s.pct || 0) * 100) / 100;
          b[P + '_earnedpoints'] = Math.round((w.s.earned || 0) * 100) / 100;
          b[P + '_applicablepoints'] = Math.round((w.s.applicable || 0) * 100) / 100;
          b[P + '_channelsinscope'] = w.chans;
          b[P + '_activeitems'] = active;
          b[P + '_note'] = w.note;
          seq = seq.then(function() {
            return fetch(API + setName('progresssnapshot'), {
              method: 'POST',
              credentials: 'same-origin',
              headers: headers({
                'Content-Type': 'application/json'
              }),
              body: JSON.stringify(b)
            }).then(function(r) {
              if (r.ok) {
                made++;
                byScope[w.scope] = (byScope[w.scope] || 0) + 1;
              }
            }).catch(function() {});
          });
        });
        return seq.then(function() {
          if (!made) return;
          var summary = Object.keys(byScope).map(function(k) {
            return byScope[k] + ' ' + k.toLowerCase();
          }).join(', ');
          console.info('[dv] wrote ' + made + ' snapshot rows for ' + today + ' (' + summary + ')');
          return logEvent({
            action: 'Snapshot',
            target: 'Portfolio',
            name: 'Snapshot ' + today,
            detail: made + ' rows written for ' + today + ': ' + summary
          });
        });
      });
    }).catch(function(e) {
      console.warn('snapshot skipped', e);
    });
  }
  window.dvSnapshotToday = snapshotToday;
  var RFIELD = {
    text: 'statement',
    why: 'rationale',
    owner: 'owner'
  };
  function ruleItemIds(rule) {
    return (rule.items || []).map(function(w) {
      var m = MASTER.filter(function(x) {
        return x.wbs === w || x.id === w;
      })[0];
      return m && (m.guid || m.id);
    }).filter(isGuid);
  }
  function linkRuleItems(ruleId, itemIds) {
    var seq = Promise.resolve();
    itemIds.forEach(function(iid) {
      seq = seq.then(function() {
        return fetch(API + setName('rule') + '(' + ruleId + ')/' + P + '_rule_checklistitem/$ref', {
          method: 'POST',
          credentials: 'same-origin',
          headers: headers({
            'Content-Type': 'application/json'
          }),
          body: JSON.stringify({
            '@odata.id': API + setName('checklistitem') + '(' + iid + ')'
          })
        }).catch(function() {});
      });
    });
    return seq;
  }
  window.dvApproveRule = function(rule) {
    if (!rule || !isGuid(rule.id)) {
      toast('That rule is not saved yet, so it cannot be approved.');
      return Promise.resolve();
    }
    var was = rule.status;
    return loadOptions('rule', 'rulestatus').then(function(m) {
      if (m['Approved'] === undefined) throw new Error('could not resolve the \'Approved\' status value from Dataverse metadata');
      var b = {};
      b[P + '_rulestatus'] = m['Approved'];
      b[P + '_effectivefrom'] = rule.from || ymd();
      b[P + '_version'] = Number(rule.v || 1);
      return patch('rule', rule.id, b);
    }).then(function() {
      if (window.dvLog) window.dvLog({
        action: 'Updated',
        target: 'Rule',
        field: 'status',
        old: was,
        now: 'Approved',
        ref: rule.id,
        name: rule.code + ' approved',
        detail: rule.text || ''
      });
      if (typeof toast === 'function') toast('<b>' + esc(rule.code) + '</b> approved in Dataverse, effective ' + esc(rule.from) + '. It is binding on every linked checklist item across all channels.');
      return boot();
    }).catch(function(e) {
      rule.status = was;
      if (typeof toast === 'function') toast('<b>Not approved.</b> ' + esc(String(e.message || e).slice(0, 200)) + ' The register still shows it as ' + esc(was) + '.');
      console.error('dvApproveRule', e);
      if (typeof refresh === 'function') refresh();
    });
  };
  window.dvCreateRule = function(rule) {
    var items = ruleItemIds(rule);
    return Promise.all([ loadOptions('rule', 'category'), loadOptions('rule', 'severity'), loadOptions('rule', 'rulestatus') ]).then(function(m) {
      var b = {};
      b[P + '_name'] = rule.code;
      b[P + '_statement'] = rule.text || null;
      b[P + '_rationale'] = rule.why || null;
      b[P + '_owner'] = rule.owner || null;
      b[P + '_effectivefrom'] = rule.from || null;
      b[P + '_version'] = Number(rule.v || 1);
      b[P + '_systemchecked'] = rule.check === true;
      if (m[2]['Approved'] !== undefined) b[P + '_rulestatus'] = m[2]['Approved'];
      return create('rule', b);
    }).then(function(id) {
      rule.id = id;
      return linkRuleItems(id, items).then(function() {
        return id;
      });
    }).then(function(id) {
      if (window.dvLog) window.dvLog({
        action: 'Created',
        target: 'Rule',
        ref: id,
        name: rule.code + ' proposed',
        detail: rule.text || ''
      });
      if (typeof toast === 'function') toast('<b>' + esc(rule.code) + '</b> is now in force' + (items.length ? ' and linked to ' + items.length + ' checklist item' + (items.length > 1 ? 's' : '') : '') + '.');
      return boot();
    }).catch(function(e) {
      if (typeof toast === 'function') toast('<b>Rule not saved.</b> ' + esc(String(e.message || e).slice(0, 200)));
      console.error('dvCreateRule', e);
    });
  };
  window.dvDeleteRule = function(rule) {
    if (!rule || !isGuid(rule.id)) {
      if (typeof toast === 'function') toast('That rule is not saved yet, so there is nothing to delete.');
      return Promise.resolve();
    }
    var code = rule.code, txt = rule.text || '';
    return del('rule', rule.id).then(function() {
      if (window.dvLog) window.dvLog({
        action: 'Deleted',
        target: 'Rule',
        ref: rule.id,
        name: code + ' deleted',
        detail: txt
      });
      if (typeof toast === 'function') toast('<b>' + esc(code) + '</b> removed from the register.');
      return boot();
    }).catch(function(e) {
      if (typeof toast === 'function') toast('<b>Not deleted.</b> ' + esc(String(e.message || e).slice(0, 180)));
      console.error('dvDeleteRule', e);
    });
  };
  window.dvSaveRule = function(rule, field) {
    if (!rule || !isGuid(rule.id)) return;
    var b = {}, pre = Promise.resolve();
    if (RFIELD[field]) b[P + '_' + RFIELD[field]] = rule[field] || null; else if (field === 'cat' || field === 'sev') {
      pre = loadOptions('rule', field === 'cat' ? 'category' : 'severity').then(function(m) {
        var col = field === 'cat' ? 'category' : 'severity', v = rule[field];
        if (m[v] !== undefined) b[P + '_' + col] = m[v];
      });
    } else return;
    return pre.then(function() {
      return patch('rule', rule.id, b);
    }).then(function() {
      if (window.dvLog) window.dvLog({
        action: 'Updated',
        target: 'Rule',
        field: field,
        now: rule[field],
        ref: rule.id,
        name: rule.code + ' ' + field
      });
      if (typeof toast === 'function') toast('Rule saved.');
    }).catch(function(e) {
      toast('<b>Rule not saved.</b> ' + esc(String(e.message || e).slice(0, 160)));
    });
  };
  var PFIELD = {
    name: 'name',
    ws: 'workstream2',
    owner: 'owner2',
    desc: 'description'
  };
  var TFIELD = {
    name: 'name',
    sub: 'subactivity',
    deliverable: 'deliverable',
    due: 'duedate',
    wbs: 'wbsid',
    baseStart: 'baselinestart',
    actualStart: 'actualstart',
    actualEnd: 'actualend',
    blocker: 'blocker'
  };
  function titleId(name) {
    var t = (window.OWNER_TITLES || []).filter(function(x) {
      return x.name === name;
    })[0];
    return t ? t.id : null;
  }
  window.dvSaveProject = function(pj, field) {
    pj._last = pj._last || {};
    if (!pj || !pj.id || pj.id === 'new' || !PFIELD[field]) return;
    return patch('project', pj.id, mk(P + '_' + PFIELD[field], pj[field] || null)).then(function() {
      logEvent({
        action: 'Updated',
        target: 'Project',
        field: field,
        old: pj._last && pj._last[field],
        now: pj[field],
        ref: pj.id,
        projectId: pj.id,
        name: pj.name + ' - ' + field
      });
      if (typeof toast === 'function') toast('Project saved.');
    }).catch(function(e) {
      toast('<b>Project not saved.</b> ' + (e.message || e) + '<br>The screen will be put back to what Dataverse holds.');
      if (window.dvReloadSoon) window.dvReloadSoon(2500);
    });
  };
  window.dvCreateProject = function(pj) {
    var body = {};
    body[P + '_name'] = pj.name;
    body[P + '_projectcode'] = pj.code || 'PR' + String(PROJECTS.length).padStart(2, '0');
    body[P + '_workstream2'] = pj.ws || null;
    body[P + '_owner2'] = pj.owner || null;
    body[P + '_description'] = pj.desc || null;
    body[P + '_sortorder'] = PROJECTS.length;
    return create('project', body).then(function(id) {
      pj.id = id;
      pj.code = body[P + '_projectcode'];
      logEvent({
        action: 'Created',
        target: 'Project',
        ref: id,
        projectId: id,
        name: pj.name,
        detail: pj.desc || ''
      });
      if (typeof toast === 'function') toast('<b>' + esc(pj.name) + '</b> created.');
      refresh();
    }).catch(function(e) {
      toast('<b>Not created.</b> ' + (e.message || e));
    });
  };
  window.dvDeleteProject = function(pj) {
    if (!pj || !pj.id || pj.id === 'new') return;
    var _n = pj.name, _i = pj.id;
    return del('project', pj.id).then(function() {
      logEvent({
        action: 'Deleted',
        target: 'Project',
        ref: _i,
        name: _n
      });
      toast('Project deleted.');
    }).catch(function(e) {
      toast('<b>Not deleted.</b> ' + (e.message || e));
    });
  };
  window.dvSaveTask = function(t, field) {
    t._last = t._last || {};
    if (!t || !t.id || t.id === 'new') return;
    var body = {};
    if (TFIELD[field]) body[P + '_' + TFIELD[field]] = t[field] || null;
    var pre = Promise.resolve();
    if (field === 'status') {
      pre = loadOptions('projecttask', 'taskstatus').then(function(m) {
        var sv = optVal(m, t.status, 'Step status');
        if (sv !== undefined) body[P + '_taskstatus'] = sv;
      });
    } else if (field === 'who') {
      var id = titleId(t.who);
      body[P + '_responsible@odata.bind'] = id ? '/' + setName('ownertitle') + '(' + id + ')' : null;
    } else if (field === 'assignee') {
      body[P + '_assignee@odata.bind'] = isGuid(t.assigneeId) ? '/systemusers(' + t.assigneeId + ')' : null;
    } else if (field === 'dependsOnId') {
      body[P + '_dependson@odata.bind'] = isGuid(t.dependsOnId) ? '/' + setName('projecttask') + '(' + t.dependsOnId + ')' : null;
    }
    var _was = t._last ? t._last[field] : undefined;
    pre = tracked(pre, true);
    return pre.then(function() {
      return patch('projecttask', t.id, body);
    }).then(function() {
      if (field === 'status') t.statusStored = t.status;
      logEvent({
        action: 'Updated',
        target: 'Project step',
        field: field,
        old: t._last && t._last[field],
        old: _was,
        now: t[field],
        ref: t.id,
        name: (t.no || t.wbs || '') + ' ' + t.name + ' - ' + field
      });
      t._last = t._last || {};
      t._last[field] = t[field];
      if (typeof toast === 'function') toast('Step saved.');
    }).catch(function(e) {
      toast('<b>Step not saved.</b> ' + (e.message || e) + '<br>The screen will be put back to what Dataverse holds.');
      if (window.dvReloadSoon) window.dvReloadSoon(2500);
    });
  };
  window.dvCreateTask = function(pj, t) {
    return loadOptions('projecttask', 'taskstatus').then(function(m) {
      var body = {};
      body[P + '_name'] = t.name;
      body[P + '_wbsid'] = t.wbs;
      body[P + '_subactivity'] = t.sub || null;
      body[P + '_deliverable'] = t.deliverable || null;
      body[P + '_duedate'] = t.due || null;
      if (t.baseStart && window.STEP_EXTRA !== false) body[P + '_baselinestart'] = t.baseStart;
      body[P + '_sequence'] = pj.tasks.length;
      if (m['Not Started'] !== undefined) body[P + '_taskstatus'] = m['Not Started'];
      body[P + '_project@odata.bind'] = '/' + setName('project') + '(' + pj.id + ')';
      var tid = titleId(t.who);
      if (tid) body[P + '_responsible@odata.bind'] = '/' + setName('ownertitle') + '(' + tid + ')';
      if (isGuid(t.assigneeId)) body[P + '_assignee@odata.bind'] = '/systemusers(' + t.assigneeId + ')';
      return create('projecttask', body);
    }).then(function(id) {
      t.id = id;
      logEvent({
        action: 'Created',
        target: 'Project step',
        ref: id,
        projectId: pj.id,
        name: (t.no || t.wbs || '') + ' ' + t.name,
        detail: 'in ' + pj.name
      });
      if (typeof toast === 'function') toast('Step <b>' + esc(t.no || t.wbs) + '</b> added.');
      refresh();
    }).catch(function(e) {
      toast('<b>Step not added.</b> ' + (e.message || e));
    });
  };
  window.dvDeleteTask = function(t) {
    if (!t || !t.id || t.id === 'new') return;
    var _tn = (t.no || t.wbs || '') + ' ' + t.name, _ti = t.id;
    return del('projecttask', t.id).then(function() {
      logEvent({
        action: 'Deleted',
        target: 'Project step',
        ref: _ti,
        name: _tn
      });
      toast('Step deleted.');
    }).catch(function(e) {
      toast('<b>Not deleted.</b> ' + (e.message || e));
    });
  };
  function nextItemCode() {
    var max = 0;
    MASTER.forEach(function(x) {
      var mm = String(x.code || '').match(/^MI(\d+)$/);
      if (mm) max = Math.max(max, +mm[1]);
    });
    return 'MI' + String(max + 1).padStart(2, '0');
  }
  function itemBody(m) {
    var b = {};
    if (!m.code) m.code = nextItemCode();
    b[P + '_itemcode'] = m.code;
    b[P + '_name'] = m.name;
    b[P + '_wbsid'] = m.wbs;
    b[P + '_description'] = m.desc || null;
    b[P + '_deliverable'] = m.deliverable || null;
    b[P + '_weightpoints'] = Number(m.weight || 0);
    b[P + '_offsetdays'] = Number(m.offset || 0);
    b[P + '_sequence'] = Number(m.seq || MASTER.length);
    b[P + '_isactive'] = m.active !== false;
    b[P + '_durationdays'] = null;
    var t = titleId(m.role);
    if (t) b[P + '_ownertitle@odata.bind'] = '/' + setName('ownertitle') + '(' + t + ')';
    return b;
  }
  window.dvSaveWeights = function(opts) {
    opts = opts || {};
    var live = MASTER.filter(function(m) {
      return isGuid(m.guid || m.id);
    });
    var seq = Promise.resolve(), ok = 0, bad = [];
    live.forEach(function(m) {
      var id = m.guid || m.id;
      if (!opts.force && m._savedWeight === m.weight) return;
      seq = seq.then(function() {
        var _old = m._savedWeight;
        return patch('checklistitem', id, mk(P + '_weightpoints', Number(m.weight || 0))).then(function() {
          logEvent({
            action: 'Reweighted',
            target: 'Master item',
            field: 'weight',
            old: _old,
            now: m.weight,
            ref: id,
            itemId: id,
            name: (m.no || m.wbs) + ' ' + m.name + ' reweighted'
          });
          m._savedWeight = m.weight;
          ok++;
        }).catch(function(e) {
          bad.push((m.no || m.wbs) + ' (' + (e.message || e) + ')');
        });
      });
    });
    return seq.then(function() {
      if (!ok && !bad.length) return;
      return verifyTotal().then(function(serverTotal) {
        if (typeof toast !== 'function') return;
        if (bad.length) {
          toast('<b>' + bad.length + ' weight' + (bad.length > 1 ? 's' : '') + ' did NOT save.</b> ' + esc(bad.slice(0, 3).join('; ')) + '<br>Stored total is now <b>' + f1(serverTotal) + '</b>. The screen and the database ' + 'disagree &mdash; reload before trusting either.');
        } else {
          toast('Saved <b>' + ok + '</b> weight' + (ok > 1 ? 's' : '') + '. Stored total is <b>' + f1(serverTotal) + '</b>' + (Math.abs(serverTotal - 100) < .01 ? ' (balanced).' : ' &mdash; not 100.'));
        }
      });
    });
  };
  function verifyTotal() {
    return query('checklistitem', '$select=' + P + '_weightpoints,' + P + '_isactive&$top=500').then(function(rows) {
      return rows.filter(function(r) {
        return r[P + '_isactive'] !== false;
      }).reduce(function(a, r) {
        return a + Number(r[P + '_weightpoints'] || 0);
      }, 0);
    }).catch(function() {
      return NaN;
    });
  }
  window.dvSaveItemText = function(m, field) {
    var id = m.guid || m.id;
    if (!id) return;
    var col = field === 'desc' ? 'description' : field === 'deliverable' ? 'deliverable' : null;
    if (!col) return;
    logEvent({
      action: 'Updated',
      target: 'Master item',
      field: field,
      now: m[field],
      ref: id,
      itemId: id,
      name: (m.no || m.wbs) + ' ' + m.name + ' - ' + field
    });
    return patch('checklistitem', id, mk(P + '_' + col, m[field] || null)).catch(function(e) {
      toast('<b>Not saved.</b> ' + (e.message || e));
    });
  };
  window.dvSaveItemOwner = function(m, old) {
    var id = m.guid || m.id;
    if (!isGuid(id)) return;
    var t = m.role ? titleId(m.role) : null;
    if (m.role && !t) {
      toast('<b>Owner title not saved.</b> “' + esc(m.role) + '” is not in the owner-title table.');
      return;
    }
    var b = {};
    b[P + '_ownertitle@odata.bind'] = t ? '/' + setName('ownertitle') + '(' + t + ')' : null;
    return patch('checklistitem', id, b).then(function() {
      logEvent({
        action: 'Updated',
        target: 'Master item',
        field: 'owner title',
        old: old || '',
        now: m.role || '',
        ref: id,
        itemId: id,
        name: (m.no || m.wbs) + ' ' + m.name + ' - owner title'
      });
    }).catch(function(e) {
      toast('<b>Owner title not saved.</b> ' + (e.message || e) + '<br>The screen will be put back to what Dataverse holds.');
      if (window.dvReloadSoon) window.dvReloadSoon(2500);
    });
  };
  window.dvSaveActive = function(m) {
    var id = m.guid || m.id;
    if (!id) return;
    logEvent({
      action: m.active !== false ? 'Restored' : 'Retired',
      target: 'Master item',
      field: 'active',
      now: m.active !== false,
      ref: id,
      itemId: id,
      name: m.wbs + ' ' + m.name + (m.active !== false ? ' restored' : ' retired')
    });
    return patch('checklistitem', id, mk(P + '_isactive', m.active !== false)).catch(function(e) {
      toast('<b>Not saved.</b> ' + (e.message || e));
    });
  };
  window.dvDeleteChecklistItem = function(m) {
    var id = m.guid || m.id;
    if (!isGuid(id)) {
      toast('That item is not saved yet, so there is nothing to delete.');
      return;
    }
    if (typeof toast === 'function') toast('Deleting rows…');
    return query('channelchecklist', '$select=' + P + '_channelchecklistid&$filter=_' + P + '_checklistitem_value eq ' + id + '').then(function(rows) {
      var seq = Promise.resolve(), gone = 0, bad = 0;
      rows.forEach(function(r) {
        seq = seq.then(function() {
          return del('channelchecklist', r[P + '_channelchecklistid']).then(function() {
            gone++;
          }).catch(function(e) {
            bad++;
            if (bad === 1) console.error('row delete', e);
          });
        });
      });
      return seq.then(function() {
        return {
          gone: gone,
          bad: bad
        };
      });
    }).then(function(r) {
      if (r.bad) throw new Error(r.bad + ' rows could not be deleted; the item was kept.');
      return del('checklistitem', id).then(function() {
        return r;
      });
    }).then(function(r) {
      logEvent({
        action: 'Deleted',
        target: 'Master item',
        ref: id,
        name: (m.no || m.wbs) + ' ' + m.name + ' deleted',
        detail: r.gone + ' channel rows removed with it'
      });
      if (typeof toast === 'function') toast('<b>' + esc(m.no || m.wbs) + ' ' + esc(m.name) + '</b> deleted, with ' + r.gone + ' channel rows. This cannot be undone.');
      return boot();
    }).catch(function(e) {
      if (typeof toast === 'function') toast('<b>Not deleted.</b> ' + (e.message || e));
      console.error('dvDeleteChecklistItem', e);
    });
  };
  window.dvSyncMaster = function() {
    var seq = Promise.resolve(), bad = 0;
    MASTER.forEach(function(m) {
      var id = m.guid || m.id;
      if (!isGuid(id)) return;
      seq = seq.then(function() {
        var b = {};
        b[P + '_weightpoints'] = Number(m.weight || 0);
        b[P + '_isactive'] = m.active !== false;
        b[P + '_description'] = m.desc || null;
        b[P + '_deliverable'] = m.deliverable || null;
        var ot = m.role ? titleId(m.role) : null;
        if (ot || !m.role) b[P + '_ownertitle@odata.bind'] = ot ? '/' + setName('ownertitle') + '(' + ot + ')' : null;
        return patch('checklistitem', id, b).then(function() {
          m._savedWeight = m.weight;
        }).catch(function(e) {
          bad++;
          if (bad === 1) console.error('sync', m.wbs, e);
        });
      });
    });
    return seq.then(function() {
      if (typeof toast === 'function') toast(bad ? '<b>Revert incomplete.</b> ' + bad + ' items could not be written.' : 'Reverted in Dataverse as well as on screen.');
    });
  };
  window.dvAddChecklistItem = function(m) {
    if (!m) return;
    if (typeof toast === 'function') toast('Writing the new item to Dataverse…');
    var _box = document.getElementById('addResult');
    if (_box) {
      _box.hidden = true;
      _box.innerHTML = '';
    }
    return create('checklistitem', itemBody(m)).then(function(id) {
      m.guid = id;
      m.id = id;
      m._savedWeight = m.weight;
      logEvent({
        action: 'Created',
        target: 'Master item',
        ref: id,
        itemId: id,
        name: (m.no || m.wbs) + ' ' + m.name,
        now: m.weight,
        field: 'weight',
        detail: m.desc || ''
      });
      return window.dvSaveWeights();
    }).then(function() {
      var live = CHANNELS.filter(function(c) {
        return typeof generated === 'function' && generated(c.id) || inScope(c);
      });
      return loadOptions('channelchecklist', 'status').then(function(st) {
        var seq = Promise.resolve(), made = 0, failed = 0;
        live.forEach(function(ch) {
          var body = {};
          body[P + '_name'] = (ch.name + ' / ' + m.name).slice(0, 300);
          body[P + '_planchannel@odata.bind'] = '/' + PLAN_SET + '(' + ch.id + ')';
          body[P + '_checklistitem@odata.bind'] = '/' + setName('checklistitem') + '(' + m.guid + ')';
          body[P + '_percentcomplete'] = 0;
          if (st['Not Started'] !== undefined) body[P + '_status'] = st['Not Started'];
          body[P + '_startdate'] = null;
          body[P + '_duedate'] = null;
          body[P + '_lastupdate'] = ymd();
          seq = seq.then(function() {
            return create('channelchecklist', body).then(function() {
              made++;
            }).catch(function(e) {
              failed++;
              if (failed === 1) console.error('first row failure', ch.name, e);
            });
          });
        });
        return seq.then(function() {
          return query('channelchecklist', '$select=' + P + '_channelchecklistid&$filter=_' + P + '_checklistitem_value eq ' + m.guid + '').then(function(r) {
            return r.length;
          }).catch(function() {
            return -1;
          });
        }).then(function(stored) {
          logEvent({
            action: 'Cascaded',
            target: 'Master item',
            ref: m.guid,
            itemId: m.guid,
            name: (m.no || m.wbs) + ' ' + m.name + ' cascaded',
            now: stored,
            detail: stored < 0 ? 'row count could not be verified' : stored + ' of ' + live.length + ' channel rows stored'
          });
          if (typeof toast === 'function') {
            if (stored < 0) {
              toast('<b>' + esc(m.no || m.wbs) + ' ' + esc(m.name) + '</b> was created, but the ' + 'verification read failed. Reload and check the Checklist master ' + 'before assuming the cascade completed.');
            } else if (stored === live.length && !failed) {
              toast('<b>' + esc(m.no || m.wbs) + ' ' + esc(m.name) + '</b> saved and cascaded. ' + '<b>' + stored + '</b> channel rows confirmed in Dataverse.');
            } else {
              toast('<b>Partial cascade.</b> ' + esc(m.no || m.wbs) + ' ' + esc(m.name) + ' was created, but Dataverse holds <b>' + stored + '</b> rows where ' + live.length + ' were expected' + (failed ? ' (' + failed + ' write' + (failed > 1 ? 's' : '') + ' failed — see the console)' : '') + '. Use <b>Sync checklists</b> to fill the gap.');
            }
          }
          return boot();
        });
      });
    }).catch(function(e) {
      var msg = String(e.message || e);
      if (typeof toast === 'function') toast('<b>Item not saved.</b> ' + esc(msg.slice(0, 160)));
      var box = document.getElementById('addResult');
      if (box) {
        box.hidden = false;
        box.innerHTML = '<b>The item was NOT written to Dataverse.</b><br>' + '<code style="font-size:11.5px;word-break:break-all">' + esc(msg) + '</code>' + '<div class="hint" style="margin-top:8px">The row is on screen only and will vanish on ' + 'refresh. Nothing was cascaded. Copy the line above when reporting it.</div>' + '<pre style="font-size:10.5px;max-height:150px;overflow:auto;margin-top:8px;' + 'white-space:pre-wrap">' + esc(window.dvWriteLogText()) + '</pre>';
      }
      console.error('dvAddChecklistItem', e);
    });
  };
  if (typeof generate === 'function') {
    var _gen = generate;
    window.generate = function(chId, seed) {
      var before = INSTANCES.length;
      var n = _gen(chId, seed);
      if (n > 0) window.dvCreateRows(INSTANCES.slice(before));
      return n;
    };
  }
  var LAST_LOAD = 0, STALE = false, RELOAD_T = 0, RELOADING = false, HIDDEN_AT = 0, WHY = '';
  var BC = null;
  try {
    BC = new BroadcastChannel('trk_tracker_' + location.host);
  } catch (e) {
    BC = null;
  }
  var _ann = 0;
  function announce() {
    if (!BC) return;
    clearTimeout(_ann);
    _ann = setTimeout(function() {
      try {
        BC.postMessage({
          changed: Date.now()
        });
      } catch (e) {}
    }, 400);
  }
  if (BC) BC.onmessage = function() {
    STALE = true;
    WHY = 'another tab';
    if (!document.hidden) scheduleReload(1200);
    syncLine();
  };
  function busyWith() {
    if (DV_PENDING > 0) return 'saving';
    var ov = document.querySelectorAll('#baOv,#cfOv,#ncOv,.ov');
    for (var k = 0; k < ov.length; k++) if (!ov[k].hidden && ov[k].style.display !== 'none') return 'dialog';
    var a = document.activeElement;
    if (a && a !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'radio' && a.type !== 'button') return 'editing';
    return '';
  }
  function hhmm(t) {
    var d = new Date(t), z = function(n) {
      return (n < 10 ? '0' : '') + n;
    };
    return z(d.getHours()) + ':' + z(d.getMinutes());
  }
  function syncLine() {
    var el = document.getElementById('dvSyncAt');
    if (!el) return;
    el.textContent = RELOADING ? 'Refreshing…' : STALE ? 'Newer changes ' + (WHY ? 'from ' + WHY + ' ' : '') + '— refreshing when you finish' : LAST_LOAD ? 'Updated ' + hhmm(LAST_LOAD) : '';
    el.classList.toggle('stale', STALE && !RELOADING);
  }
  function scheduleReload(ms) {
    clearTimeout(RELOAD_T);
    RELOAD_T = setTimeout(function() {
      reload({
        auto: true
      });
    }, ms || 0);
  }
  function reload(opts) {
    opts = opts || {};
    if (RELOADING || !LAST_LOAD) return Promise.resolve();
    var busy = busyWith();
    if (busy && !(opts.manual && busy === 'editing')) {
      STALE = true;
      syncLine();
      scheduleReload(busy === 'saving' ? 800 : 4e3);
      return Promise.resolve();
    }
    RELOADING = true;
    syncLine();
    var was = STALE, why = WHY;
    return boot({
      soft: true
    }).then(function(r) {
      RELOADING = false;
      r = r || {};
      if (r.retry) {
        STALE = true;
        syncLine();
        scheduleReload(800);
        return;
      }
      if (r.kept) {
        syncLine();
        if (opts.manual && typeof toast === 'function') toast('<b>Could not refresh.</b> The data on screen is from ' + hhmm(LAST_LOAD) + ' and has been kept.<br><span style=\'opacity:.8\'>' + esc(String(r.why).slice(0, 200)) + '</span>');
        return;
      }
      STALE = false;
      WHY = '';
      syncLine();
      if (typeof toast === 'function') {
        if (opts.manual) toast('Refreshed from Dataverse.'); else if (was && why) toast('Updated with changes from ' + esc(why) + '.');
      }
    }, function(e) {
      RELOADING = false;
      syncLine();
      console.warn('[dv] refresh failed', e);
    });
  }
  window.dvReload = function(opts) {
    return reload(opts || {
      manual: true
    });
  };
  window.dvReloadSoon = function(ms) {
    STALE = true;
    syncLine();
    scheduleReload(ms || 1500);
  };
  document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
      HIDDEN_AT = Date.now();
      return;
    }
    if (STALE || HIDDEN_AT && Date.now() - HIDDEN_AT > 6e4) scheduleReload(300);
  });
  document.addEventListener('focusout', function() {
    if (STALE) scheduleReload(1500);
  });
  function othersChanged() {
    if (!LAST_LOAD || document.hidden) return Promise.resolve(false);
    var since = new Date(LAST_LOAD - 3e4).toISOString().replace(/\.\d+Z$/, 'Z');
    var f = P + '_occurred gt ' + since + (ME && isGuid(ME.id) ? ' and _' + P + '_loggedby_value ne ' + ME.id : '');
    return query('activitylog', '$select=' + P + '_occurred,' + P + '_actorname&$filter=' + f + '&$top=1').then(function(rows) {
      if (rows && rows.length) {
        WHY = rows[0][P + '_actorname'] || 'someone else';
        return true;
      }
      return false;
    }).catch(function() {
      return false;
    });
  }
  setInterval(function() {
    if (document.hidden || RELOADING) return;
    othersChanged().then(function(yes) {
      if (yes) {
        STALE = true;
        syncLine();
        scheduleReload(0);
      } else if (Date.now() - LAST_LOAD > 15 * 6e4) scheduleReload(0);
    });
  }, 12e4);
  setInterval(syncLine, 3e4);
  document.addEventListener('click', function(e) {
    var b = e.target.closest && e.target.closest('#btnRefresh');
    if (b) reload({
      manual: true
    });
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
