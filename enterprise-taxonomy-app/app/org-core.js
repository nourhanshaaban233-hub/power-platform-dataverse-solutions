/* OrgMaster, part 1: tables, columns, parent rules, review steps and the calls to Dataverse. */
(function(global) {
  'use strict';
  const CONFIG = {
    tables: {
      company: {
        entityName: 'org_company',
        typeLabel: 'Company',
        nameField: null,
        codeField: null,
        isRoot: true
      },
      companyRegion: {
        entityName: 'org_regions',
        typeLabel: 'Region',
        nameField: null,
        codeField: null,
        isRoot: true
      },
      businessUnit: {
        entityName: 'businessunit',
        typeLabel: 'Business Unit',
        nameField: null,
        codeField: null
      },
      sector: {
        entityName: 'hr_departmentsector',
        typeLabel: 'Department Sector',
        nameField: null,
        codeField: null,
        isRoot: true
      },
      department: {
        entityName: 'org_departments',
        typeLabel: 'Department',
        nameField: null,
        codeField: null
      },
      function: {
        entityName: 'hr_function',
        typeLabel: 'Function',
        nameField: 'hr_functionname',
        pickNameField: 'hr_name',
        codeField: null
      },
      functionCategory: {
        entityName: 'hr_functioncategory',
        typeLabel: 'Function Category',
        nameField: null,
        codeField: null,
        isRoot: true
      },
      section: {
        entityName: 'org_sections',
        typeLabel: 'Section',
        nameField: null,
        codeField: null
      },
      subsection: {
        entityName: 'hr_subsection',
        typeLabel: 'Subsection',
        nameField: null,
        codeField: null
      },
      position: {
        entityName: 'org_positions',
        typeLabel: 'Position',
        nameField: null,
        codeField: null
      },
      specialty: {
        entityName: 'svc_specialty',
        typeLabel: 'Specialty',
        nameField: 'crm_title',
        codeField: 'crm_specialtyid',
        isRoot: true
      },
      subspecialty: {
        entityName: 'svc_subspecialty',
        typeLabel: 'Sub-Specialty',
        nameField: 'crm_title',
        codeField: 'crm_subspecialtyid'
      },
      doctor: {
        entityName: 'svc_doctor',
        typeLabel: 'Doctor',
        nameField: 'crm_title',
        codeField: 'crm_doctorkey',
        hideBlankNames: true
      },
      account: {
        entityName: 'crm_account',
        typeLabel: 'Account',
        nameField: 'crm_accountname',
        codeField: 'crm_accountcode',
        isRoot: true
      },
      subAccount: {
        entityName: 'crm_subaccount',
        typeLabel: 'Sub Account',
        nameField: 'crm_subaccountname',
        codeField: 'ext_subaccountkey'
      }
    },
    relationships: {
      businessUnitRegion: {
        child: 'businessUnit',
        parent: 'companyRegion',
        optionalLink: true
      },
      departmentCompany: {
        child: 'department',
        parent: 'company',
        optionalLink: true,
        bindIfSet: true
      },
      departmentSector: {
        child: 'department',
        parent: 'sector',
        optionalLink: true,
        bindIfSet: true
      },
      functionDepartment: {
        child: 'function',
        parent: 'department'
      },
      functionFunctionCategory: {
        child: 'function',
        parent: 'functionCategory',
        optionalLink: true
      },
      sectionDepartment: {
        child: 'section',
        parent: 'department'
      },
      sectionFunction: {
        child: 'section',
        parent: 'function',
        optionalLink: true,
        bindIfSet: true
      },
      subsectionDepartment: {
        child: 'subsection',
        parent: 'department'
      },
      positionDepartment: {
        child: 'position',
        parent: 'department'
      },
      subAccountAccount: {
        child: 'subAccount',
        parent: 'account'
      },
      subspecialtySpecialty: {
        child: 'subspecialty',
        parent: 'specialty',
        lookupField: '_crm_specialty_value',
        lookupAttribute: 'crm_specialty',
        optionalLink: true,
        bindIfSet: true
      },
      doctorSpecialty: {
        child: 'doctor',
        parent: 'specialty',
        lookupField: '_crm_specialty_value',
        lookupAttribute: 'crm_specialty'
      },
      doctorSubspecialty: {
        child: 'doctor',
        parent: 'subspecialty',
        lookupField: '_crm_subspecialty_value',
        lookupAttribute: 'crm_subspecialty',
        optionalLink: true
      }
    },
    governance: {
      requestEntities: [ 'tax_taxonomychangerequest' ],
      requestWriteEntity: 'tax_taxonomychangerequest',
      fields: {
        requestId: 'tax_requestid',
        title: 'tax_requesttitle',
        type: 'tax_requesttype',
        table: 'tax_entitytype',
        reason: 'tax_businessjustification',
        technical: 'tax_description',
        requestedBy: 'tax_requester',
        requestingDepartment: 'tax_requestingdepartment',
        status: 'tax_requeststatus',
        reviewRoute: 'tax_reviewroute',
        reviewerComments: 'tax_reviewercomments',
        implementationStatus: 'tax_implementationstatus',
        supportingDocument: 'tax_supportingdocument',
        targetRecordId: 'tax_targetrecordid',
        modificationType: 'tax_modificationtype',
        effectiveFrom: 'tax_effective_from',
        effectiveTo: 'tax_effective_to',
        entityName: 'tax_entityname',
        entityCode: 'tax_entitycode',
        businessUnitRegion: 'tax_region',
        functionCategory: 'tax_functioncategory',
        functionCategoryParent: 'tax_functioncategory',
        childLinks: 'tax_childlinks',
        accountBusinessUnits: 'tax_accountbusinessunits',
        accountType: 'tax_accounttype',
        accountClassification: 'tax_accountclassification',
        accountGeographical: 'tax_geographical',
        doctorExclusiveness: 'tax_doctorexclusiveness',
        positionJobType: 'tax_jobtype',
        arabicName: 'tax_arabicname',
        specialtyRegion: 'tax_specialtyregion',
        specialtyBusinessUnits: 'tax_accountbusinessunits',
        doctorHrCode: 'tax_doctorhrcode',
        doctorEmail: 'tax_doctoremail',
        doctorBusinessUnit: 'tax_doctorbu',
        doctorSection: 'tax_doctorsection',
        doctorSubsection: 'tax_doctorsubsection',
        batchId: ''
      },
      labels: {
        requestType: {
          add: 'Add',
          modify: 'Modify'
        },
        requestStatus: {
          pendingEA: 'Pending EA Review',
          pendingBtHr: 'Pending BT & HR Review',
          pendingFinalReview: 'Pending Final Review',
          pendingClinicalGov: 'Pending Clinical Governance Review',
          approved: 'Approved',
          rejected: 'Rejected'
        },
        implementationStatus: {
          notImplemented: 'Not Implemented',
          implemented: 'Implemented'
        },
        reviewRoute: {
          btHr: 'BT & HR',
          clinicalGovernance: 'Clinical Governance'
        }
      },
      choiceValues: {
        requestStatus: {
          approved: 100000003
        }
      },
      implementationAllowedEmails: [],
      eaReviewerEmails: [],
      finalReviewerEmails: [],
      stakeholderReviewerEmails: {
        btHr: [],
        clinicalGovernance: []
      },
      autoImplement: {
        enabled: true,
        pollSeconds: 45
      }
    }
  };
  const SUBACCOUNT_ACCOUNT_TYPE_FIELD = 'crm_accounttype';
  const ACCOUNT_CLASSIFICATION_TABLE = {
    entityName: 'crm_accounttype',
    idField: 'crm_accounttypeid',
    nameField: 'crm_newcolumn'
  };
  const ACCOUNT_GEOGRAPHICAL_FIELD = 'ext_geographical';
  const GOVERNANCE_ENTITY_TYPES = [ 'company', 'companyRegion', 'businessUnit', 'sector', 'department', 'function', 'functionCategory', 'section', 'subsection', 'position', 'specialty', 'subspecialty', 'doctor', 'account', 'subAccount' ];
  const GOV_ENTITY_HIERARCHY = function() {
    const org = [ {
      key: 'company',
      label: 'Company',
      source: 'live'
    }, {
      key: 'companyRegion',
      label: 'Region',
      field: 'tax_company',
      parentLabel: 'Company',
      flatKey: 'company',
      source: 'live'
    }, {
      key: 'businessUnit',
      label: 'Business Unit',
      requireAll: true,
      parentOptions: [ {
        typeKey: 'company',
        field: 'tax_company',
        label: 'Company',
        source: 'live',
        flatKey: 'company'
      }, {
        typeKey: 'businessUnit',
        field: 'tax_businessunit',
        label: 'Business Unit',
        source: 'live',
        flatKey: 'businessUnit',
        optional: true,
        noChildLink: true,
        noMove: true
      } ]
    }, {
      key: 'sector',
      label: 'Sector'
    }, {
      key: 'department',
      label: 'Department',
      requireAll: true,
      parentOptions: [ {
        typeKey: 'company',
        field: 'tax_company',
        label: 'Company',
        source: 'live',
        flatKey: 'company',
        optional: true
      }, {
        typeKey: 'sector',
        field: 'tax_sector',
        label: 'Sector',
        source: 'live',
        flatKey: 'sector',
        optional: true
      } ]
    }, {
      key: 'function',
      label: 'Function',
      parentOptions: [ {
        typeKey: 'department',
        field: 'tax_department',
        label: 'Department',
        source: 'live',
        flatKey: 'department'
      } ]
    }, {
      key: 'functionCategory',
      label: 'Function Category'
    }, {
      key: 'section',
      label: 'Section',
      requireAll: true,
      parentOptions: [ {
        typeKey: 'department',
        field: 'tax_department',
        label: 'Department',
        source: 'live',
        flatKey: 'department'
      }, {
        typeKey: 'function',
        field: 'tax_function',
        label: 'Function',
        source: 'live',
        flatKey: 'function',
        optional: true
      } ]
    }, {
      key: 'subsection',
      label: 'Sub-section',
      requireAll: true,
      parentOptions: [ {
        typeKey: 'department',
        field: 'tax_department',
        label: 'Department',
        source: 'live',
        flatKey: 'department'
      }, {
        typeKey: 'section',
        field: 'tax_section',
        label: 'Section',
        source: 'live',
        flatKey: 'section',
        optional: true,
        noMove: true
      } ]
    }, {
      key: 'position',
      label: 'Position',
      parentOptional: true,
      requireAll: true,
      parentOptions: [ {
        typeKey: 'section',
        field: 'tax_section',
        label: 'Section',
        source: 'live',
        flatKey: 'section',
        optional: true,
        hideInForm: true
      }, {
        typeKey: 'subsection',
        field: 'tax_subsection',
        label: 'Sub-section',
        source: 'live',
        flatKey: 'subsection',
        hideInForm: true
      }, {
        typeKey: 'function',
        field: 'tax_function',
        label: 'Function',
        source: 'live',
        flatKey: 'function',
        nameField: 'hr_name',
        optional: true,
        hideInForm: true,
        cascadeFrom: {
          typeKey: 'department',
          entity: 'hr_function',
          idAttr: 'hr_functionid',
          lookup: '_hr_department_value'
        }
      } ],
      extraParent: {
        typeKey: 'department',
        field: 'tax_department',
        label: 'Department',
        source: 'live',
        flatKey: 'department'
      }
    } ];
    const clinical = [ {
      key: 'specialty',
      label: 'Specialty'
    }, {
      key: 'subspecialty',
      label: 'Sub-specialty',
      field: 'tax_specialty',
      parentLabel: 'Specialty',
      flatKey: 'specialty',
      source: 'live',
      optional: true
    }, {
      key: 'doctor',
      label: 'Doctor',
      parentOptions: [ {
        typeKey: 'specialty',
        field: 'tax_specialty',
        label: 'Specialty',
        source: 'live',
        flatKey: 'specialty'
      } ]
    } ];
    const commercial = [ {
      key: 'account',
      label: 'Account',
      field: 'tax_accountbusinessunits',
      parentLabel: 'Business Unit',
      flatKey: 'businessUnit',
      source: 'flat',
      optional: true
    }, {
      key: 'subAccount',
      label: 'Sub Account',
      field: 'tax_account',
      parentLabel: 'Account',
      flatKey: 'account',
      source: 'live'
    } ];
    const list = org.concat(clinical).concat(commercial);
    return list.map(e => {
      if (e.parentOptions) return e;
      if (!e.field) return {
        key: e.key,
        label: e.label,
        parentOptions: [],
        optional: !!e.optional
      };
      return {
        key: e.key,
        label: e.label,
        optional: !!e.optional,
        parentOptions: [ {
          typeKey: e.flatKey || e.key,
          field: e.field,
          label: e.parentLabel,
          source: e.source || 'flat',
          flatKey: e.flatKey
        } ]
      };
    });
  }();
  const GOV_LABELS = {};
  GOV_ENTITY_HIERARCHY.forEach(e => {
    GOV_LABELS[e.key] = e.label;
  });
  const GOV_TARGET_RECORD_LOOKUP_FIELDS = {
    doctor: 'tax_doctor'
  };
  const GOV_MOD_TYPE_LABELS = {
    nameChange: 'Name Change',
    accountTypeChange: 'Account Type Change',
    accountClassificationChange: 'Account Classification Change',
    geographicalChange: 'Geographical Change',
    accountCodeChange: 'Account Code Change',
    arabicNameChange: 'Arabic Name Change',
    regionChange: 'Region Change',
    businessUnitChange: 'Business Unit Change',
    parentHierarchyChange: 'Parent Hierarchy Change',
    scopeChange: 'Scope Change (Move)',
    specializationChange: 'Specialization Change (Move)',
    effectiveDateChange: 'Effective Date Change',
    others: 'Others'
  };
  const LABELS = {
    company: 'Company',
    companyRegion: 'Region',
    businessUnit: 'Business Unit',
    sector: 'Department Sector',
    department: 'Department',
    function: 'Function',
    section: 'Section',
    subsection: 'Sub-section',
    position: 'Position',
    specialty: 'Specialty',
    subspecialty: 'Sub-Specialty',
    doctor: 'Doctor',
    functionCategory: 'Function Category',
    account: 'Account',
    subAccount: 'Sub Account'
  };
  const emc = {}, rmc = {};
  const BU_TAG_FIELD = 'org_tag';
  const DEPT_TAG_FIELD = 'org_systemtag';
  const HR_TAG_VALUE = 'HR';
  const HR_TAG_FIELDS = {};
  HR_TAG_FIELDS[CONFIG.tables.businessUnit.entityName] = BU_TAG_FIELD;
  HR_TAG_FIELDS[CONFIG.tables.department.entityName] = DEPT_TAG_FIELD;
  function hasHrTag(row, field) {
    row = row || {};
    const label = row[field + '@OData.Community.Display.V1.FormattedValue'];
    const val = label !== undefined && label !== null && label !== '' ? label : row[field];
    if (val === undefined || val === null) return false;
    return String(val).split(/[;,]/).some(v => v.trim().toUpperCase() === HR_TAG_VALUE);
  }
  function isActiveBusinessUnit(node) {
    return hasHrTag(node && node.raw, BU_TAG_FIELD);
  }
  function isActiveDepartment(node) {
    return hasHrTag(node && node.raw, DEPT_TAG_FIELD);
  }
  async function getEntityMeta(entityName) {
    if (emc[entityName]) return emc[entityName];
    const url = clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + entityName + '\')?$select=LogicalName,PrimaryIdAttribute,PrimaryNameAttribute,EntitySetName';
    const r = await fetchMeta(url);
    emc[entityName] = r;
    return r;
  }
  async function retrieveMultiple(entityName, query, onPage) {
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.retrieveMultipleRecords) throw new Error('Xrm.WebApi not available');
    query = rmDropBigTop(query);
    let result = await retrieveWithRetry(xrm, entityName, query);
    let allEntities = (result.entities || []).slice();
    if (onPage) onPage(allEntities.length);
    if (result.nextLink && rmCanSplit(query)) {
      try {
        return await rmReadSplit(xrm, entityName, query, onPage);
      } catch (e) {
        if (window.console) console.warn('Split read of ' + entityName + ' failed, reading page by page:', e && e.message || e);
      }
    }
    while (result.nextLink) {
      await new Promise(r => setTimeout(r, 0));
      const qIndex = result.nextLink.indexOf('?');
      const nextQuery = qIndex !== -1 ? result.nextLink.substring(qIndex) : result.nextLink;
      result = await retrieveWithRetry(xrm, entityName, nextQuery);
      allEntities = allEntities.concat(result.entities || []);
      if (onPage) onPage(allEntities.length);
    }
    return {
      entities: allEntities
    };
  }
  const RM_CUTS = [ '10', '20', '40', '60', '80', 'a0', 'c0', 'e0' ].map(h => '00000000-0000-0000-0000-' + h + '0000000000');
  const RM_SPLIT_LIMIT = 5;
  function rmParams(query) {
    return String(query || '').replace(/^\?/, '').split('&').filter(Boolean).map(p => {
      const i = p.indexOf('=');
      return i < 0 ? [ p, '' ] : [ p.slice(0, i), p.slice(i + 1) ];
    });
  }
  function rmDropBigTop(query) {
    const raw = String(query || '').replace(/^\?/, '').split('&').filter(Boolean);
    const kept = raw.filter(p => {
      const m = /^\$top=(\d+)$/.exec(p);
      return !(m && Number(m[1]) >= 5e3);
    });
    return kept.length === raw.length ? query : '?' + kept.join('&');
  }
  function rmCanSplit(query) {
    return rmParams(query).every(p => [ '$select', '$filter', '$orderby' ].indexOf(p[0]) > -1);
  }
  async function rmReadSplit(xrm, entityName, query, onPage) {
    const meta = await getEntityMeta(entityName);
    const pk = meta && meta.PrimaryIdAttribute;
    if (!pk) throw new Error('no primary key');
    const ps = rmParams(query), get = k => {
      const p = ps.find(x => x[0] === k);
      return p ? p[1] : '';
    };
    const sel = get('$select'), filt = get('$filter'), order = get('$orderby');
    const ranges = [ [ null, RM_CUTS[0] ] ].concat(RM_CUTS.map((c, i) => [ c, RM_CUTS[i + 1] || null ]));
    const counts = new Array(ranges.length).fill(0), parts = new Array(ranges.length);
    const report = () => {
      if (onPage) onPage(counts.reduce((a, b) => a + b, 0));
    };
    let next = 0;
    async function worker() {
      while (next < ranges.length) {
        const i = next++, r = ranges[i], f = [];
        if (filt) f.push('(' + filt + ')');
        if (r[0]) f.push(pk + ' ge ' + r[0]);
        if (r[1]) f.push(pk + ' lt ' + r[1]);
        let q = '?' + (sel ? '$select=' + sel + '&' : '') + '$filter=' + f.join(' and ');
        let res = await retrieveWithRetry(xrm, entityName, q);
        const rows = (res.entities || []).slice();
        counts[i] = rows.length;
        report();
        while (res.nextLink) {
          await new Promise(z => setTimeout(z, 0));
          const qi = res.nextLink.indexOf('?');
          res = await retrieveWithRetry(xrm, entityName, qi !== -1 ? res.nextLink.substring(qi) : res.nextLink);
          Array.prototype.push.apply(rows, res.entities || []);
          counts[i] = rows.length;
          report();
        }
        parts[i] = rows;
      }
    }
    await Promise.all(Array.from({
      length: Math.min(RM_SPLIT_LIMIT, ranges.length)
    }, worker));
    const seen = new Set, out = [];
    parts.forEach(rows => rows.forEach(row => {
      const id = row[pk];
      if (id == null || !seen.has(id)) {
        if (id != null) seen.add(id);
        out.push(row);
      }
    }));
    if (order) rmSort(out, order);
    return {
      entities: out
    };
  }
  function rmSort(rows, order) {
    const keys = order.split(',').map(s => s.trim().split(/\s+/)).filter(k => k[0]).map(k => ({
      f: k[0],
      d: /^desc$/i.test(k[1] || '') ? -1 : 1
    }));
    const col = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator(undefined, {
      sensitivity: 'base',
      numeric: true
    }) : null;
    rows.sort((a, b) => {
      for (const k of keys) {
        const x = a[k.f], y = b[k.f];
        if (x == null || x === '') {
          if (y == null || y === '') continue;
          return -k.d;
        }
        if (y == null || y === '') return k.d;
        const c = typeof x === 'string' && typeof y === 'string' ? col ? col.compare(x, y) : x < y ? -1 : x > y ? 1 : 0 : x < y ? -1 : x > y ? 1 : 0;
        if (c) return c * k.d;
      }
      return 0;
    });
  }
  const REQ_TIMEOUT_MS = 45e3, REQ_ATTEMPTS = 3;
  const reqSleep = ms => new Promise(r => setTimeout(r, ms));
  function reqBackoff(attempt, err) {
    const ra = err && err.retryAfter ? Number(err.retryAfter) : 0;
    if (ra > 0) return Math.min(ra, 10) * 1e3;
    return Math.round(400 * Math.pow(2, attempt - 1) + Math.random() * 250);
  }
  function isTransientError(e) {
    if (!e) return false;
    if (e.timedOut) return true;
    const st = Number(e.status || e.statusCode || 0);
    if (st) return st === 429 || st === 502 || st === 503 || st === 504;
    const m = String(e.message || e);
    if (/exceeded the limit/i.test(m) && !/concurrent/i.test(m)) return false;
    return /\b(429|502|503|504)\b|too many requests|concurrent requests|server (is )?busy|service unavailable|bad gateway|gateway time|timed? ?out|failed to fetch|networkerror|network error|load failed/i.test(m);
  }
  async function fetchJson(url) {
    for (let attempt = 1; ;attempt++) {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController : null;
      const timer = ctl ? setTimeout(() => ctl.abort(), REQ_TIMEOUT_MS) : null;
      try {
        const r = await fetch(url, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'OData-MaxVersion': '4.0',
            'OData-Version': '4.0'
          },
          signal: ctl ? ctl.signal : undefined
        });
        if (!r.ok) {
          const err = new Error('Request failed (' + r.status + ')');
          err.status = r.status;
          err.retryAfter = r.headers && r.headers.get ? r.headers.get('Retry-After') : null;
          throw err;
        }
        return await r.json();
      } catch (e) {
        if (e && e.name === 'AbortError') {
          const te = new Error('Request timed out');
          te.timedOut = true;
          e = te;
        }
        if (attempt >= REQ_ATTEMPTS || !isTransientError(e)) throw e;
        await reqSleep(reqBackoff(attempt, e));
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  }
  const _metaReq = new Map;
  function fetchMeta(url) {
    let p = _metaReq.get(url);
    if (!p) {
      p = fetchJson(url);
      _metaReq.set(url, p);
      p.catch(() => {
        if (_metaReq.get(url) === p) _metaReq.delete(url);
      });
    }
    return p;
  }
  async function retrieveWithRetry(xrm, entityName, query) {
    for (let attempt = 1; ;attempt++) {
      try {
        return await xrm.WebApi.retrieveMultipleRecords(entityName, query);
      } catch (e) {
        if (attempt >= REQ_ATTEMPTS || !isTransientError(e)) throw e;
        await reqSleep(reqBackoff(attempt, e));
      }
    }
  }
  function clientUrl() {
    const xrm = getXrm();
    if (!xrm || !xrm.Utility || !xrm.Utility.getGlobalContext) throw new Error('Xrm not available');
    return xrm.Utility.getGlobalContext().getClientUrl();
  }
  function getXrm() {
    var w = window;
    for (var i = 0; i < 8 && w; i++) {
      try {
        if (w.Xrm) return w.Xrm;
      } catch (e) {}
      try {
        if (w.parent === w) break;
        w = w.parent;
      } catch (e) {
        break;
      }
    }
    return null;
  }
  function nid(id) {
    return (id || '').toString().replace(/[{}]/g, '').toLowerCase();
  }
  function esc(v) {
    const d = document.createElement('div');
    d.textContent = v == null ? '' : String(v);
    return d.innerHTML;
  }
  function govCurrentUser() {
    const n = (document.getElementById('currentUserName') || {}).textContent;
    if (!n || n === 'Loading…' || n === 'XRM Not Available') return 'Current User';
    return n;
  }
  function govDisplay(row, field) {
    if (!row || !field) return '';
    const formatted = row[field + '@OData.Community.Display.V1.FormattedValue'];
    const raw = row[field];
    return formatted != null ? formatted : raw != null ? raw : '';
  }
  let GOV_CODE_SEQ = 1;
  function govGenerateEntityCode(name) {
    const base = String(name || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 6) || 'ENT';
    const seq = String(GOV_CODE_SEQ++).padStart(3, '0');
    return base + '-' + seq;
  }
  function govFirst(row, fields, def) {
    for (const f of fields) {
      const v = govDisplay(row, f);
      if (v !== '' && v != null) return v;
    }
    return def || '';
  }
  const govMetaCache = {
    choice: {},
    choiceOptions: {},
    lookup: {}
  };
  async function govFetchChoiceMeta(entityName, attribute) {
    if (!attribute) throw new Error('Choice attribute is not configured.');
    const key = entityName + '|' + attribute;
    if (!govMetaCache.choice[key]) {
      const url = clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + entityName + '\')/Attributes(LogicalName=\'' + attribute + '\')/Microsoft.Dynamics.CRM.PicklistAttributeMetadata?$select=LogicalName&$expand=OptionSet($select=Options)';
      const data = await fetchJson(url);
      const rawOptions = data.OptionSet && data.OptionSet.Options || [];
      const map = {}, options = [];
      rawOptions.forEach(o => {
        const ls = o.Label && o.Label.LocalizedLabels || [];
        ls.forEach(l => {
          if (l.Label) map[l.Label.trim().toLowerCase()] = o.Value;
        });
        const ul = o.Label && o.Label.UserLocalizedLabel;
        if (ul && ul.Label) map[ul.Label.trim().toLowerCase()] = o.Value;
        const label = ul && ul.Label || ls[0] && ls[0].Label || String(o.Value);
        options.push({
          value: o.Value,
          label: label
        });
      });
      govMetaCache.choice[key] = map;
      govMetaCache.choiceOptions[key] = options;
    }
    return {
      map: govMetaCache.choice[key],
      options: govMetaCache.choiceOptions[key]
    };
  }
  async function govChoiceValue(entityName, attribute, label) {
    const meta = await govFetchChoiceMeta(entityName, attribute);
    const value = meta.map[String(label).trim().toLowerCase()];
    if (value === undefined) throw new Error('Choice label \'' + label + '\' was not found for ' + attribute + '.');
    return value;
  }
  async function govLoadChoiceOptions(entityName, attribute) {
    const meta = await govFetchChoiceMeta(entityName, attribute);
    return meta.options.slice().sort((a, b) => a.label.localeCompare(b.label));
  }
  async function govLookupInfo(entityName, attribute) {
    const key = entityName + '|' + attribute;
    if (govMetaCache.lookup[key]) return govMetaCache.lookup[key];
    const url = clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + entityName + '\')?$select=LogicalName&$expand=ManyToOneRelationships($select=ReferencingAttribute,ReferencedEntity,ReferencingEntityNavigationPropertyName)';
    const data = await fetchJson(url);
    const rel = (data.ManyToOneRelationships || []).find(r => (r.ReferencingAttribute || '').toLowerCase() === attribute.toLowerCase());
    if (!rel) throw new Error('Lookup relationship was not found for ' + attribute + '.');
    const targetMeta = await getEntityMeta(rel.ReferencedEntity);
    const info = {
      navigation: rel.ReferencingEntityNavigationPropertyName,
      targetEntity: rel.ReferencedEntity,
      targetSet: targetMeta.EntitySetName
    };
    govMetaCache.lookup[key] = info;
    return info;
  }
  function govCurrentUserId() {
    const xrm = getXrm();
    return xrm && xrm.Utility ? String(xrm.Utility.getGlobalContext().userSettings.userId || '').replace(/[{}]/g, '') : '';
  }
  async function govCurrentUserDepartmentBinding() {
    try {
      const cfg = CONFIG.governance, f = cfg.fields;
      const userId = govCurrentUserId();
      if (!userId || !f.requestingDepartment) return null;
      const requestDeptInfo = await govLookupInfo(cfg.requestWriteEntity, f.requestingDepartment);
      const targetEntity = (requestDeptInfo.targetEntity || '').toLowerCase();
      if (!targetEntity) return null;
      const metaUrl = clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'systemuser\')?$select=LogicalName&$expand=ManyToOneRelationships($select=ReferencingAttribute,ReferencedEntity)';
      const userMeta = await fetchJson(metaUrl);
      const rel = (userMeta.ManyToOneRelationships || []).find(r => String(r.ReferencedEntity || '').toLowerCase() === targetEntity);
      if (!rel || !rel.ReferencingAttribute) return null;
      const lookupField = '_' + rel.ReferencingAttribute + '_value';
      const user = await getXrm().WebApi.retrieveRecord('systemuser', userId, '?$select=' + lookupField);
      const departmentId = user && user[lookupField];
      if (!departmentId) return null;
      return {
        navigation: requestDeptInfo.navigation,
        targetSet: requestDeptInfo.targetSet,
        id: String(departmentId).replace(/[{}]/g, '')
      };
    } catch (e) {
      console.info('Requesting Department was not available from the logged-in user; field skipped.', e);
      return null;
    }
  }
  function govCanEditRequest(r) {
    if (!r) return false;
    const labels = CONFIG.governance.labels.requestStatus;
    return r.status === labels.pendingEA && r.requestedBy === govCurrentUser();
  }
  function govResolveTypeKey(tableLabel) {
    const normalize = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
    const wanted = normalize(tableLabel);
    return Object.keys(CONFIG.tables).find(key => normalize(key) === wanted || normalize(LABELS[key]) === wanted || normalize(GOV_LABELS[key]) === wanted) || null;
  }
  function govParentIdFromRequest(raw, parentType) {
    const entry = GOV_ENTITY_HIERARCHY.find(e => e.key === parentType);
    const opt = entry && entry.parentOptions && entry.parentOptions[0];
    for (const e of GOV_ENTITY_HIERARCHY) {
      const o = (e.parentOptions || []).find(p => (p.flatKey || p.typeKey) === parentType);
      if (o && o.field) {
        const v = raw['_' + o.field + '_value'];
        if (v) return String(v).replace(/[{}]/g, '');
      }
    }
    return null;
  }
  function govSelectedParentFromRequest(type, raw) {
    const entry = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
    for (const opt of entry && entry.parentOptions || []) {
      const id = raw['_' + opt.field + '_value'];
      if (id) return {
        type: opt.typeKey,
        id: String(id).replace(/[{}]/g, '')
      };
    }
    return null;
  }
  function govRequestParentInfo(type, raw) {
    const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
    if (!def || !def.parentOptions || !def.parentOptions.length) return null;
    if (def.requireAll) {
      const found = def.parentOptions.concat(def.extraParent ? [ def.extraParent ] : []).map(opt => ({
        label: opt.label,
        name: govFirst(raw, [ '_' + opt.field + '_value@OData.Community.Display.V1.FormattedValue' ], '')
      })).filter(x => x.name);
      if (found.length > 1) return {
        label: found.map(x => x.label).join(' & '),
        name: found.map(x => x.name).join(' / ')
      };
      if (found.length) return found[0];
      return null;
    }
    for (const opt of def.parentOptions) {
      const name = govFirst(raw, [ '_' + opt.field + '_value@OData.Community.Display.V1.FormattedValue' ], '');
      if (name) return {
        label: opt.label,
        name: name
      };
    }
    return null;
  }
  const GOV_HIDDEN_TOP_LEVEL_TYPES = [ 'companyArea', 'account', 'subAccount' ];
  const govParentOptionsCache = {};
  async function govLoadLiveParentOptions(fieldLogicalName, nameOverride) {
    const cacheKey = fieldLogicalName + (nameOverride ? '|' + nameOverride : '');
    if (govParentOptionsCache[cacheKey]) return govParentOptionsCache[cacheKey];
    const cfg = CONFIG.governance;
    const info = await govLookupInfo(cfg.requestWriteEntity, fieldLogicalName);
    const meta = await getEntityMeta(info.targetEntity);
    const tableCfg = Object.values(CONFIG.tables || {}).find(t => t.entityName === info.targetEntity);
    const idAttr = meta.PrimaryIdAttribute, nameAttr = nameOverride || tableCfg && (tableCfg.pickNameField || tableCfg.nameField) || meta.PrimaryNameAttribute;
    const fallbackAttr = tableCfg && tableCfg.nameField && tableCfg.nameField !== nameAttr ? tableCfg.nameField : '';
    const isAccountTarget = info.targetEntity === CONFIG.tables.account.entityName;
    const extraSelect = isAccountTarget ? ',crm_accounttype' : '';
    const tagField = HR_TAG_FIELDS[info.targetEntity] || '';
    const res = await retrieveMultiple(info.targetEntity, '?$select=' + idAttr + ',' + nameAttr + (fallbackAttr ? ',' + fallbackAttr : '') + extraSelect + (tagField ? ',' + tagField : '') + '&$orderby=' + nameAttr + '&$top=50000');
    if (fallbackAttr) (res.entities || []).forEach(r => {
      if (!(r[nameAttr] && String(r[nameAttr]).trim())) r[nameAttr] = r[fallbackAttr];
    });
    if (tagField) res.entities = (res.entities || []).filter(r => hasHrTag(r, tagField));
    const options = (res.entities || []).map(r => ({
      id: r[idAttr],
      name: r[nameAttr] && String(r[nameAttr]).trim() ? r[nameAttr] : '(blank)',
      accountTypeValue: isAccountTarget ? r['crm_accounttype'] : undefined
    }));
    const data = {
      options: options,
      info: info,
      idAttr: idAttr,
      nameAttr: nameAttr
    };
    govParentOptionsCache[cacheKey] = data;
    return data;
  }
  const DOCTOR_EXCLUSIVENESS_FIELD = 'ext_exclusiveness';
  const HR_EMPLOYEE_ENTITY = 'hr_employee';
  const HR_EMPLOYEE_CODE_FIELD = 'hr_id';
  const HR_EMPLOYEE_EMAIL_FIELD = 'hr_useremail';
  async function loadFlatLite(types) {
    const flat = {};
    await Promise.all(types.map(async type => {
      const table = CONFIG.tables[type];
      if (!table) {
        flat[type] = [];
        return;
      }
      try {
        const meta = await getEntityMeta(table.entityName);
        const idCol = meta.PrimaryIdAttribute;
        const nameField = table.nameField || meta.PrimaryNameAttribute;
        const cols = [ idCol ];
        if (nameField) cols.push(nameField);
        const pickField = table.pickNameField && table.pickNameField !== nameField ? table.pickNameField : '';
        if (pickField) cols.push(pickField);
        if (type === 'businessUnit') cols.push(BU_TAG_FIELD);
        if (type === 'department') cols.push(DEPT_TAG_FIELD);
        const res = await retrieveMultiple(table.entityName, '?$select=' + cols.join(',') + '&$top=50000');
        let rows = (res.entities || []).map(row => {
          const n = {
            id: nid(row[idCol]),
            name: nameField && row[nameField] ? String(row[nameField]) : '(blank)',
            type: type,
            typeLabel: table.typeLabel,
            raw: row
          };
          if (pickField && row[pickField] && String(row[pickField]).trim()) n.pickName = String(row[pickField]);
          return n;
        });
        if (table.hideBlankNames) rows = rows.filter(n => n.name.trim() && n.name !== '(blank)');
        if (type === 'businessUnit') rows = rows.filter(isActiveBusinessUnit);
        if (type === 'department') rows = rows.filter(isActiveDepartment);
        flat[type] = rows;
      } catch (e) {
        console.info('loadFlatLite: ' + type + ' unavailable:', e.message || e);
        flat[type] = [];
      }
    }));
    return flat;
  }
  const ADMINS_ENTITY_SET = 'tax_adminses';
  const ADMIN_ROLE = {
    ea: 1e8,
    btHr: 100000001,
    clinicalGovernance: 100000002,
    finalReview: 100000003
  };
  let adminsPromise = null;
  function setAdminLists(L) {
    const g = CONFIG.governance;
    g.eaReviewerEmails = L.ea;
    g.stakeholderReviewerEmails = {
      btHr: L.btHr,
      clinicalGovernance: L.clinicalGovernance
    };
    g.finalReviewerEmails = L.finalReview;
    g.implementationAllowedEmails = L.finalReview.slice();
  }
  function loadAdmins(force) {
    if (adminsPromise && !force) return adminsPromise;
    let base;
    try {
      base = clientUrl();
    } catch (e) {
      base = location.origin;
    }
    adminsPromise = (async () => {
      const L = {
        ea: [],
        btHr: [],
        clinicalGovernance: [],
        finalReview: []
      };
      const read = async sel => {
        let url = base + '/api/data/v9.2/' + ADMINS_ENTITY_SET + '?$select=' + sel + '&$filter=statecode eq 0';
        const rows = [];
        while (url) {
          const j = await fetchJson(url);
          Array.prototype.push.apply(rows, j.value || []);
          url = j['@odata.nextLink'] || null;
        }
        return rows;
      };
      let rows;
      try {
        rows = await read('tax_email,tax_accessrole');
      } catch (e) {
        if (Number(e && e.status) !== 400) throw e;
        rows = await read('tax_email');
      }
      rows.forEach(r => {
        const e = String(r.tax_email || '').trim().toLowerCase();
        if (!e) return;
        const roles = String(r.tax_accessrole == null ? '' : r.tax_accessrole).split(',').map(x => Number(x)).filter(Boolean);
        const add = k => {
          if (L[k].indexOf(e) < 0) L[k].push(e);
        };
        if (!roles.length) add('ea');
        Object.keys(ADMIN_ROLE).forEach(k => {
          if (roles.indexOf(ADMIN_ROLE[k]) > -1) add(k);
        });
      });
      setAdminLists(L);
      return L.ea;
    })().catch(e => {
      adminsPromise = null;
      setAdminLists({
        ea: [],
        btHr: [],
        clinicalGovernance: [],
        finalReview: []
      });
      console.warn('Admins (tax_admins) could not be read — no one has reviewer access until it can be:', e && e.message || e);
      throw e;
    });
    return adminsPromise;
  }
  global.OrgCore = {
    loadAdmins: loadAdmins,
    isActiveDepartment: isActiveDepartment,
    DEPT_TAG_FIELD: DEPT_TAG_FIELD,
    hasHrTag: hasHrTag,
    HR_TAG_VALUE: HR_TAG_VALUE,
    isActiveBusinessUnit: isActiveBusinessUnit,
    BU_TAG_FIELD: BU_TAG_FIELD,
    HR_TAG_FIELDS: HR_TAG_FIELDS,
    HR_EMPLOYEE_EMAIL_FIELD: HR_EMPLOYEE_EMAIL_FIELD,
    HR_EMPLOYEE_CODE_FIELD: HR_EMPLOYEE_CODE_FIELD,
    HR_EMPLOYEE_ENTITY: HR_EMPLOYEE_ENTITY,
    getEntityMeta: getEntityMeta,
    fetchMeta: fetchMeta,
    fetchJson: fetchJson,
    reqBackoff: reqBackoff,
    reqSleep: reqSleep,
    isTransientError: isTransientError,
    REQ_ATTEMPTS: REQ_ATTEMPTS,
    REQ_TIMEOUT_MS: REQ_TIMEOUT_MS,
    _metaReq: _metaReq,
    clientUrl: clientUrl,
    getXrm: getXrm,
    emc: emc,
    rmc: rmc,
    retrieveMultiple: retrieveMultiple,
    retrieveWithRetry: retrieveWithRetry,
    ACCOUNT_CLASSIFICATION_TABLE: ACCOUNT_CLASSIFICATION_TABLE,
    govSelectedParentFromRequest: govSelectedParentFromRequest,
    GOV_ENTITY_HIERARCHY: GOV_ENTITY_HIERARCHY,
    govRequestParentInfo: govRequestParentInfo,
    govFirst: govFirst,
    govDisplay: govDisplay,
    govParentIdFromRequest: govParentIdFromRequest,
    govResolveTypeKey: govResolveTypeKey,
    GOV_LABELS: GOV_LABELS,
    LABELS: LABELS,
    CONFIG: CONFIG,
    govCanEditRequest: govCanEditRequest,
    govCurrentUser: govCurrentUser,
    nid: nid,
    DOCTOR_EXCLUSIVENESS_FIELD: DOCTOR_EXCLUSIVENESS_FIELD,
    govLoadLiveParentOptions: govLoadLiveParentOptions,
    govLookupInfo: govLookupInfo,
    govMetaCache: govMetaCache,
    govParentOptionsCache: govParentOptionsCache,
    SUBACCOUNT_ACCOUNT_TYPE_FIELD: SUBACCOUNT_ACCOUNT_TYPE_FIELD,
    ACCOUNT_GEOGRAPHICAL_FIELD: ACCOUNT_GEOGRAPHICAL_FIELD,
    govLoadChoiceOptions: govLoadChoiceOptions,
    govFetchChoiceMeta: govFetchChoiceMeta,
    GOV_HIDDEN_TOP_LEVEL_TYPES: GOV_HIDDEN_TOP_LEVEL_TYPES,
    GOVERNANCE_ENTITY_TYPES: GOVERNANCE_ENTITY_TYPES,
    govCurrentUserDepartmentBinding: govCurrentUserDepartmentBinding,
    govCurrentUserId: govCurrentUserId,
    GOV_MOD_TYPE_LABELS: GOV_MOD_TYPE_LABELS,
    GOV_TARGET_RECORD_LOOKUP_FIELDS: GOV_TARGET_RECORD_LOOKUP_FIELDS,
    govGenerateEntityCode: govGenerateEntityCode,
    GOV_CODE_SEQ: GOV_CODE_SEQ,
    govChoiceValue: govChoiceValue,
    esc: esc,
    loadFlatLite: loadFlatLite
  };
})(window);
