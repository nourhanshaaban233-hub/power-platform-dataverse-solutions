/* OrgMaster, part 3: relationship guide, trees, entity diagram, reviews, bulk upload and writing an approved request to the tables. */
(function() {
  'use strict';
  const {ACCOUNT_CLASSIFICATION_TABLE: ACCOUNT_CLASSIFICATION_TABLE, ACCOUNT_GEOGRAPHICAL_FIELD: ACCOUNT_GEOGRAPHICAL_FIELD, BU_TAG_FIELD: BU_TAG_FIELD, CONFIG: CONFIG, DEPT_TAG_FIELD: DEPT_TAG_FIELD, DOCTOR_EXCLUSIVENESS_FIELD: DOCTOR_EXCLUSIVENESS_FIELD, GOVERNANCE_ENTITY_TYPES: GOVERNANCE_ENTITY_TYPES, GOV_ENTITY_HIERARCHY: GOV_ENTITY_HIERARCHY, GOV_HIDDEN_TOP_LEVEL_TYPES: GOV_HIDDEN_TOP_LEVEL_TYPES, GOV_LABELS: GOV_LABELS, GOV_MOD_TYPE_LABELS: GOV_MOD_TYPE_LABELS, GOV_TARGET_RECORD_LOOKUP_FIELDS: GOV_TARGET_RECORD_LOOKUP_FIELDS, HR_EMPLOYEE_CODE_FIELD: HR_EMPLOYEE_CODE_FIELD, HR_EMPLOYEE_EMAIL_FIELD: HR_EMPLOYEE_EMAIL_FIELD, HR_EMPLOYEE_ENTITY: HR_EMPLOYEE_ENTITY, LABELS: LABELS, SUBACCOUNT_ACCOUNT_TYPE_FIELD: SUBACCOUNT_ACCOUNT_TYPE_FIELD, clientUrl: clientUrl, esc: esc, fetchJson: fetchJson, fetchMeta: fetchMeta, getEntityMeta: getEntityMeta, getXrm: getXrm, govCanEditRequest: govCanEditRequest, govChoiceValue: govChoiceValue, govCurrentUser: govCurrentUser, govCurrentUserDepartmentBinding: govCurrentUserDepartmentBinding, govCurrentUserId: govCurrentUserId, govFirst: govFirst, govGenerateEntityCode: govGenerateEntityCode, govLoadChoiceOptions: govLoadChoiceOptions, govLoadLiveParentOptions: govLoadLiveParentOptions, govLookupInfo: govLookupInfo, govParentIdFromRequest: govParentIdFromRequest, govParentOptionsCache: govParentOptionsCache, govRequestParentInfo: govRequestParentInfo, govResolveTypeKey: govResolveTypeKey, govSelectedParentFromRequest: govSelectedParentFromRequest, isActiveBusinessUnit: isActiveBusinessUnit, isActiveDepartment: isActiveDepartment, nid: nid, retrieveMultiple: retrieveMultiple, rmc: rmc} = window.OrgCore;
  let form = null;
  function govPopulateFunctionCategoryOptions(...a) {
    return form.govPopulateFunctionCategoryOptions(...a);
  }
  function govStartEditRequest(...a) {
    return form.govStartEditRequest(...a);
  }
  function openGovModal(...a) {
    return form.openGovModal(...a);
  }
  function closeGovModal(...a) {
    return form.closeGovModal(...a);
  }
  const SD = {};
  const TYPES = [ 'company', 'companyRegion', 'businessUnit', 'sector', 'department', 'function', 'functionCategory', 'section', 'subsection', 'position', 'specialty', 'subspecialty', 'doctor', 'account', 'subAccount' ];
  const CLINICAL_TYPES = [ 'specialty', 'subspecialty', 'doctor' ];
  const COMMERCIAL_TYPES = [ 'account', 'subAccount' ];
  const ACCOUNT_CLASSIFICATION_LOOKUP_FIELD = {
    account: 'crm_accountclassification',
    subAccount: 'crm_subaccountclassification'
  };
  const ORG_TREE_FILTER_KEYS = [ 'company', 'companyRegion', 'businessUnit', 'sector', 'department', 'function', 'section' ];
  const CLINICAL_TREE_FILTER_KEYS = [ 'specialty', 'subspecialty' ];
  const COMMERCIAL_TREE_FILTER_KEYS = [ 'account' ];
  const ORG_TREE_FILTER_IDS = [ 'tfCompany', 'tfRegion', 'tfBU', 'tfSector', 'tfDept', 'tfFn', 'tfSection' ];
  const CLINICAL_TREE_FILTER_IDS = [ 'tfSpecialty', 'tfSubspecialty' ];
  const COMMERCIAL_TREE_FILTER_IDS = [ 'tfAccount' ];
  const GOV_MULTI_CLINICAL_PARENT_TYPES = [];
  const ICONS = {
    company: '🏢',
    companyRegion: '🌍',
    businessUnit: '🏬',
    sector: '▦',
    department: '◈',
    function: '⚙',
    section: '📁',
    subsection: '📄',
    position: '👤',
    specialty: '🩺',
    subspecialty: '🔬',
    doctor: '🧑‍⚕️',
    account: '🏦',
    subAccount: '🏷'
  };
  const COLORS = {
    company: '#7b4f2d',
    companyRegion: '#2980b9',
    businessUnit: '#b8860b',
    sector: '#4a7c59',
    department: '#c0392b',
    function: '#7b2d8b',
    section: '#d4854a',
    subsection: '#6a9e68',
    position: '#888',
    specialty: '#2980b9',
    subspecialty: '#8e44ad',
    doctor: '#16a085',
    account: '#1f6f8b',
    subAccount: '#5aa0b8'
  };
  const COL_HEADERS = {
    company: 'Company',
    companyRegion: 'Region',
    businessUnit: 'Business Unit',
    sector: 'Department Sector',
    department: 'Department',
    function: 'Function',
    section: 'Section',
    subsection: 'Sub-Section',
    position: 'Position',
    specialty: 'Specialty',
    subspecialty: 'Sub-Specialty',
    doctor: 'Doctor',
    account: 'Account',
    subAccount: 'Sub Account'
  };
  Object.assign(ICONS, {
    functionCategory: '🏷'
  });
  Object.assign(COLORS, {
    functionCategory: '#e67e22'
  });
  Object.assign(COL_HEADERS, {
    functionCategory: 'Function Category'
  });
  const S = {
    flat: {},
    lookupFields: {},
    edges: [],
    connectionStatus: {},
    edgeIndex: null,
    traceCache: null,
    expanded: new Set,
    viewMode: 'guide',
    treeScope: 'org',
    selected: null,
    search: '',
    showExpiredRelationships: false,
    filters: {
      company: '',
      region: '',
      businessUnit: '',
      department: ''
    },
    legendType: '',
    treeFilter: {
      company: '',
      companyRegion: '',
      businessUnit: '',
      sector: '',
      department: '',
      function: '',
      section: '',
      specialty: '',
      subspecialty: '',
      account: ''
    }
  };
  const tip = document.getElementById('tooltip');
  function govGetDeepLinkRequestId() {
    try {
      const pick = q => {
        const p = new URLSearchParams(q || '');
        let v = p.get('requestId') || p.get('govRequestId');
        if (!v && p.get('data')) {
          const d = new URLSearchParams(p.get('data'));
          v = d.get('requestId') || d.get('govRequestId');
        }
        return v || null;
      };
      let v = pick(window.location.search);
      if (!v) {
        try {
          v = pick(window.parent.location.search);
        } catch (e) {}
      }
      return v;
    } catch (e) {
      return null;
    }
  }
  function govOpenDeepLinkedRequest() {
    const wanted = govGetDeepLinkRequestId();
    if (!wanted) return;
    const r = GS.requests.find(x => x.id === wanted || x.dvId === wanted);
    if (!r) {
      console.warn('Deep-linked governance request not found:', wanted);
      return;
    }
    activateTab('governance');
    openGovDrawer(r.id);
  }
  document.addEventListener('DOMContentLoaded', function() {
    form = OrgRequestForm.create({
      GS: GS,
      S: S,
      govToast: govToast,
      openGovDrawer: openGovDrawer,
      closeGovDrawer: closeGovDrawer,
      govRequestTargetInfo: govRequestTargetInfo,
      loadGovernanceData: loadGovernanceData,
      renderGovernance: renderGovernance,
      hasBulkUpload: true
    });
    loadUser();
    window.OrgCore.loadAdmins().then(() => {
      if (S.viewMode === 'governance') renderGovernance(); else if (S.viewMode === 'knowledge' && DICT.state === 'ready') window.OrgDictionary.renderKnowledge();
    }).catch(() => {});
    bindEvents();
    initGovernanceFlowControls();
    bindGovernanceEvents();
    switchView(S.viewMode);
    loadData().then(govOpenDeepLinkedRequest);
  });
  function activateTab(view) {
    document.querySelectorAll('.vbtn').forEach(b => {
      const isActive = b.dataset.view === view;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', isActive ? 'true' : 'false');
      b.setAttribute('tabindex', isActive ? '0' : '-1');
    });
    S.viewMode = view;
    switchView(S.viewMode);
  }
  function bindEvents() {
    document.getElementById('refreshBtn').addEventListener('click', loadData);
    document.querySelectorAll('.vbtn').forEach(btn => {
      btn.addEventListener('click', function() {
        activateTab(this.dataset.view);
      });
    });
    const tablist = document.querySelector('.taxonomy-tabs[role="tablist"]');
    if (tablist) {
      tablist.addEventListener('keydown', function(e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
        const tabs = Array.from(tablist.querySelectorAll('.vbtn'));
        const curIndex = tabs.indexOf(document.activeElement);
        if (curIndex === -1) return;
        let newIndex = curIndex;
        if (e.key === 'ArrowRight') newIndex = (curIndex + 1) % tabs.length; else if (e.key === 'ArrowLeft') newIndex = (curIndex - 1 + tabs.length) % tabs.length; else if (e.key === 'Home') newIndex = 0; else if (e.key === 'End') newIndex = tabs.length - 1;
        e.preventDefault();
        tabs[newIndex].focus();
        activateTab(tabs[newIndex].dataset.view);
      });
    }
    let globalSearchTimer = null;
    document.getElementById('globalSearch').addEventListener('input', function(e) {
      S.search = (e.target.value || '').trim().toLowerCase();
      clearTimeout(globalSearchTimer);
      globalSearchTimer = setTimeout(function() {
        if (S.viewMode === 'orgTree' || S.viewMode === 'clinicalTree' || S.viewMode === 'commercialTree') renderTree(); else if (S.viewMode === 'newErd') initNewERD(); else if (S.viewMode === 'guide') renderGuide(); else if (S.viewMode === 'governance') renderGovernance(); else renderNodeList();
      }, 200);
    });
    document.getElementById('expandAllBtn').addEventListener('click', function() {
      TYPES.forEach(t => (S.flat[t] || []).forEach(n => S.expanded.add(nk(n.type, n.id))));
      renderNodeList();
    });
    document.getElementById('collapseAllBtn').addEventListener('click', function() {
      S.expanded.clear();
      renderNodeList();
    });
    document.getElementById('clearFilters').addEventListener('click', function() {
      [ 'fCompany', 'fBU' ].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      S.filters = {
        company: '',
        region: '',
        businessUnit: '',
        department: ''
      };
      S.legendType = '';
      document.querySelectorAll('.legend-row[data-legend-type]').forEach(r => r.classList.remove('active'));
      S.expanded = new Set;
      renderNodeList();
    });
    [ 'fCompany', 'fBU' ].forEach(id => {
      const _fel = document.getElementById(id);
      if (!_fel) return;
      _fel.addEventListener('change', function() {
        S.filters.company = document.getElementById('fCompany').value;
        S.filters.businessUnit = document.getElementById('fBU').value;
        S.expanded.clear();
        autoExpandFilter();
        renderNodeList();
      });
    });
    document.getElementById('ddClose').addEventListener('click', closeDrawer);
    [ 'tfShowExpired', 'fShowExpired' ].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', function() {
        S.showExpiredRelationships = this.checked;
        [ 'tfShowExpired', 'fShowExpired' ].forEach(otherId => {
          const other = document.getElementById(otherId);
          if (other && other !== this) other.checked = this.checked;
        });
        renderTree();
        renderNodeList();
      });
    });
    [ ...ORG_TREE_FILTER_IDS, ...CLINICAL_TREE_FILTER_IDS, ...COMMERCIAL_TREE_FILTER_IDS ].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', function() {
        S.treeFilter.company = document.getElementById('tfCompany').value;
        S.treeFilter.companyRegion = document.getElementById('tfRegion').value;
        S.treeFilter.businessUnit = document.getElementById('tfBU').value;
        S.treeFilter.sector = document.getElementById('tfSector').value;
        S.treeFilter.department = document.getElementById('tfDept').value;
        S.treeFilter.function = document.getElementById('tfFn').value;
        S.treeFilter.section = document.getElementById('tfSection').value;
        S.treeFilter.specialty = document.getElementById('tfSpecialty').value;
        S.treeFilter.subspecialty = document.getElementById('tfSubspecialty').value;
        S.treeFilter.account = document.getElementById('tfAccount').value;
        renderTree();
      });
    });
    document.getElementById('treeClearBtn').addEventListener('click', function() {
      const ids = S.treeScope === 'clinical' ? CLINICAL_TREE_FILTER_IDS : S.treeScope === 'commercial' ? COMMERCIAL_TREE_FILTER_IDS : ORG_TREE_FILTER_IDS;
      const keys = S.treeScope === 'clinical' ? CLINICAL_TREE_FILTER_KEYS : S.treeScope === 'commercial' ? COMMERCIAL_TREE_FILTER_KEYS : ORG_TREE_FILTER_KEYS;
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      keys.forEach(k => {
        S.treeFilter[k] = '';
      });
      renderTree();
    });
    document.querySelectorAll('.legend-row[data-legend-type]').forEach(row => {
      row.addEventListener('click', function() {
        const type = this.dataset.legendType;
        S.legendType = S.legendType === type ? '' : type;
        document.querySelectorAll('.legend-row[data-legend-type]').forEach(r => {
          r.classList.toggle('active', S.legendType && r.dataset.legendType === S.legendType);
        });
        renderNodeList();
      });
    });
  }
  function autoExpandFilter() {
    const f = S.filters;
    if (f.department) {
      const n = (S.flat.department || []).find(x => x.id === f.department);
      if (n) S.expanded.add(nk(n.type, n.id));
    } else if (f.businessUnit) {
      const n = (S.flat.businessUnit || []).find(x => x.id === f.businessUnit);
      if (n) S.expanded.add(nk(n.type, n.id));
    } else if (f.region) {
      const n = (S.flat.region || []).find(x => x.id === f.region);
      if (n) S.expanded.add(nk(n.type, n.id));
    } else if (f.company) {
      const n = (S.flat.company || []).find(x => x.id === f.company);
      if (n) S.expanded.add(nk(n.type, n.id));
    }
  }
  function syncConnectionStatusVisibility() {
    const el = document.getElementById('connectionStatus');
    if (!el) return;
    const allowedViews = new Set([ 'orgTree', 'clinicalTree', 'commercialTree' ]);
    const hasContent = (el.textContent || '').trim().length > 0;
    el.classList.toggle('vis', allowedViews.has(S.viewMode) && hasContent);
    const searchBar = document.querySelector('.search-bar');
    if (searchBar) {
      searchBar.style.display = allowedViews.has(S.viewMode) ? 'flex' : 'none';
    }
  }
  function switchView(mode) {
    document.querySelectorAll('.view-container').forEach(v => v.classList.remove('active'));
    const isTree = mode === 'orgTree' || mode === 'clinicalTree' || mode === 'commercialTree';
    const viewId = isTree ? 'treeViewContainer' : mode === 'acctRecords' ? 'acctRecordsView' : mode === 'newErd' ? 'newErdView' : mode === 'guide' ? 'guideView' : mode === 'governance' ? 'governanceView' : mode === 'knowledge' ? 'knowledgeView' : 'guideView';
    document.getElementById(viewId).classList.add('active');
    if (isTree) {
      S.treeScope = mode === 'clinicalTree' ? 'clinical' : mode === 'commercialTree' ? 'commercial' : 'org';
      const tfp = document.getElementById('treeFilterPanel');
      if (tfp) {
        tfp.classList.toggle('scope-org', S.treeScope === 'org');
        tfp.classList.toggle('scope-clinical', S.treeScope === 'clinical');
        tfp.classList.toggle('scope-commercial', S.treeScope === 'commercial');
      }
      populateTreeFilters();
      renderTree();
    } else if (mode === 'newErd') initNewERD(); else if (mode === 'guide') renderGuide(); else if (mode === 'governance') renderGovernance(); else if (mode === 'knowledge') renderKnowledge(); else if (mode === 'acctRecords') renderAcctRecords(); else {
      populateFilters();
      renderNodeList();
    }
    syncConnectionStatusVisibility();
  }
  const DICT_NAMES = [ 'tax_BusinessSolutionDictionary', 'tax_BusinessSolutionDictionary.html', 'BusinessSolutionDictionary.html', 'Business_Solution_Dictionary.html' ];
  const DICT = {
    state: 'idle',
    promise: null,
    error: ''
  };
  function dictHost() {
    return {
      live: true,
      esc: esc,
      S: S,
      CONFIG: CONFIG,
      LABELS: LABELS,
      RG_DESC: RG_DESC,
      clientUrl: clientUrl,
      getEntityMeta: getEntityMeta,
      fetchJson: fetchJson,
      retrieveMultiple: retrieveMultiple,
      activateTab: activateTab,
      switchView: switchView,
      rgCount: rgCount,
      rgExamples: rgExamples,
      isEAReviewer: govIsEAReviewer,
      loadExcelJS: loadExcelJS
    };
  }
  function dictFetchText(name) {
    return new Promise(function(resolve, reject) {
      try {
        const x = new XMLHttpRequest;
        x.open('GET', name, true);
        x.onload = function() {
          if ((x.status === 200 || x.status === 0) && x.responseText.indexOf('data-dictionary-module') !== -1) resolve(x.responseText); else reject(new Error(name + ' -> HTTP ' + x.status));
        };
        x.onerror = function() {
          reject(new Error(name + ' -> network error'));
        };
        x.send();
      } catch (e) {
        reject(new Error(name + ' -> ' + e.message));
      }
    });
  }
  function dictLoad() {
    if (DICT.state === 'ready') return Promise.resolve();
    if (DICT.promise) return DICT.promise;
    DICT.state = 'loading';
    DICT.error = '';
    DICT.promise = async function() {
      let text = null;
      const tried = [];
      for (const n of DICT_NAMES) {
        try {
          text = await dictFetchText(n);
          break;
        } catch (e) {
          tried.push(e.message);
        }
      }
      if (text === null) throw new Error('The dictionary web resource (tax_BusinessSolutionDictionary) could not be loaded (' + tried.join('; ') + ').');
      const doc = (new DOMParser).parseFromString(text, 'text/html');
      if (!document.getElementById('dictStyles')) {
        const css = [].map.call(doc.querySelectorAll('style[data-dictionary]'), function(s) {
          return s.textContent;
        }).join('\n');
        const st = document.createElement('style');
        st.id = 'dictStyles';
        st.textContent = css;
        document.head.appendChild(st);
      }
      doc.querySelectorAll('script[data-dictionary-module]').forEach(function(s) {
        const el = document.createElement('script');
        el.text = s.textContent;
        document.head.appendChild(el);
      });
      if (!window.OrgDictionary) throw new Error('tax_BusinessSolutionDictionary did not provide the dictionary module.');
      window.OrgDictionary.init(dictHost());
      DICT.state = 'ready';
    }().catch(function(e) {
      DICT.state = 'error';
      DICT.error = e && e.message || String(e);
      DICT.promise = null;
      throw e;
    });
    return DICT.promise;
  }
  function dictShow(rootId, state, retry) {
    const root = document.getElementById(rootId);
    if (!root) return;
    if (state === 'loading') {
      root.innerHTML = '<div class="dict-status"><div class="dict-spin"></div><b>Loading the Business &amp; Solution Dictionary…</b></div>';
      return;
    }
    root.innerHTML = '<div class="dict-status err"><b>The Business &amp; Solution Dictionary could not be loaded.</b>' + '<p>' + esc(DICT.error) + '</p>' + '<p>Upload / publish the web resource <code>tax_BusinessSolutionDictionary</code> in the same folder as this app, then try again.</p>' + '<button class="btn btn-primary" type="button" id="dictRetry">Retry</button></div>';
    const b = document.getElementById('dictRetry');
    if (b) b.addEventListener('click', retry);
  }
  function renderKnowledge() {
    if (DICT.state === 'ready') {
      window.OrgDictionary.renderKnowledge();
      return;
    }
    dictShow('kbMain', 'loading');
    dictLoad().then(function() {
      if (S.viewMode === 'knowledge') window.OrgDictionary.renderKnowledge();
    }, function() {
      if (S.viewMode === 'knowledge') dictShow('kbMain', 'error', renderKnowledge);
    });
  }
  function renderAcctRecords() {
    if (DICT.state === 'ready') {
      window.OrgDictionary.renderAcctRecords();
      return;
    }
    dictShow('arRoot', 'loading');
    dictLoad().then(function() {
      if (S.viewMode === 'acctRecords') window.OrgDictionary.renderAcctRecords();
    }, function() {
      if (S.viewMode === 'acctRecords') dictShow('arRoot', 'error', renderAcctRecords);
    });
  }
  function initGovernanceFlowControls() {
    const flowModal = document.getElementById('govFlowModal');
    const flowBtn = document.getElementById('govViewApprovalFlow');
    const flowClose = document.getElementById('govFlowClose');
    const flowCloseFooter = document.getElementById('govFlowCloseFooter');
    if (flowBtn && flowModal && !flowBtn.dataset.bound) {
      flowBtn.dataset.bound = '1';
      flowBtn.addEventListener('click', () => flowModal.classList.add('open'));
    }
    [ flowClose, flowCloseFooter ].forEach(btn => {
      if (btn && flowModal && !btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => flowModal.classList.remove('open'));
      }
    });
    if (flowModal && !flowModal.dataset.bound) {
      flowModal.dataset.bound = '1';
      flowModal.addEventListener('click', e => {
        if (e.target === flowModal) flowModal.classList.remove('open');
      });
    }
    govPopulateExportEntityOptions();
    const entityTypeSel = document.getElementById('govExportEntityType');
    if (entityTypeSel && !entityTypeSel.dataset.bound) {
      entityTypeSel.dataset.bound = '1';
      entityTypeSel.addEventListener('change', renderGovernance);
    }
    const exportBtn = document.getElementById('govExportBtn');
    if (exportBtn && !exportBtn.dataset.bound) {
      exportBtn.dataset.bound = '1';
      exportBtn.addEventListener('click', govExportApprovedRequests);
    }
  }
  function govPopulateExportEntityOptions() {
    const sel = document.getElementById('govExportEntityType');
    if (!sel || sel.dataset.populated) return;
    sel.dataset.populated = '1';
    const seen = new Set;
    const opts = [ '<option value="">All entities</option>' ];
    GOVERNANCE_ENTITY_TYPES.filter(t => !GOV_HIDDEN_TOP_LEVEL_TYPES.includes(t)).forEach(type => {
      const label = LABELS[type] || type;
      if (seen.has(label)) return;
      seen.add(label);
      opts.push('<option value="' + esc(label) + '">' + esc(label) + '</option>');
    });
    [ 'Account', 'Sub Account', 'Branch' ].forEach(label => {
      if (seen.has(label)) return;
      seen.add(label);
      opts.push('<option value="' + esc(label) + '">' + esc(label) + '</option>');
    });
    sel.innerHTML = opts.join('');
  }
  function govCsvCell(val) {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function govExportApprovedRequests() {
    try {
      const sel = document.getElementById('govExportEntityType');
      const entityLabel = sel && sel.value || '';
      const rows = (GS.requests || []).filter(r => govRequestIsApproved(r) && (!entityLabel || r.table === entityLabel));
      if (!rows.length) {
        govToast(entityLabel ? 'No approved requests found for ' + entityLabel + '.' : 'No approved requests found.');
        return;
      }
      const headers = [ 'Request ID', 'Request Type', 'Entity', 'Title', 'Requested By', 'Status', 'Approver / Reviewer', 'Submitted Date', 'Description / Change Needed', 'Business Justification', 'Reviewer Comments' ];
      const lines = [ headers.map(govCsvCell).join(',') ];
      rows.slice().sort(govNewestFirst).forEach(r => {
        lines.push([ r.id, r.type, r.table, r.title, r.requestedBy, r.status, r.approver || '', govFmtDate(r.submittedDate), r.technical || '', r.reason || '', r.reviewerComments || '' ].map(govCsvCell).join(','));
      });
      const csv = '\ufeff' + lines.join('\r\n');
      const blob = new Blob([ csv ], {
        type: 'text/csv;charset=utf-8;'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = (new Date).toISOString().slice(0, 10);
      const safeLabel = (entityLabel || 'All_Entities').replace(/[^a-z0-9]+/gi, '_');
      a.href = url;
      a.download = 'Approved_Requests_' + safeLabel + '_' + stamp + '.csv';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 4e3);
      govToast('Exported ' + rows.length + ' approved request' + (rows.length === 1 ? '' : 's') + (entityLabel ? ' for ' + entityLabel : '') + '.');
    } catch (e) {
      console.error('Export Approved Requests failed', e);
      govToast('Export failed (“' + (e && e.message || String(e)) + '”).');
    }
  }
  async function loadOrgTaxonomyData() {
    S.flat = {};
    S.lookupFields = {};
    S.edges = [];
    S.connectionStatus = {};
    S.edgeIndex = null;
    S.traceCache = null;
    S.expanded = new Set;
    S.edgeKeySet = null;
    S.fastByFrom = null;
    S.fastByTo = null;
    S.fastNode = null;
    function progressReporter(label) {
      return count => {
        if (S.viewMode !== 'guide') showMsg('Loading ' + label + '… ' + count.toLocaleString() + ' record' + (count === 1 ? '' : 's') + ' so far', 'info', true);
      };
    }
    try {
      await resolveLookupFields();
      const L = S.lookupFields;
      const R = await runLimited([ [ 'subAccount', () => readTable('subAccount', [ L.subAccountAccount ], null, progressReporter('Sub Accounts')) ], [ 'position', () => readTable('position', [ L.positionDepartment ]) ], [ 'doctor', () => readTable('doctor', [ L.doctorSpecialty, L.doctorSubspecialty ]) ], [ 'section', () => readTable('section', [ L.sectionDepartment, L.sectionFunction ]) ], [ 'subsection', () => readTable('subsection', [ L.subsectionDepartment ]) ], [ 'function', () => readTable('function', [ L.functionDepartment, L.functionFunctionCategory ]) ], [ 'account', () => readTable('account', null, null, progressReporter('Accounts')) ], [ 'department', () => readTable('department', [ L.departmentCompany, L.departmentSector ], [ DEPT_TAG_FIELD ]) ], [ 'subspecialty', () => readTable('subspecialty', [ L.subspecialtySpecialty ]) ], [ 'businessUnit', () => readTable('businessUnit', [ L.businessUnitRegion ], [ BU_TAG_FIELD ]) ], [ 'company', () => readTable('company') ], [ 'companyRegion', () => readTable('companyRegion') ], [ 'sector', () => readTable('sector') ], [ 'functionCategory', () => readTable('functionCategory') ], [ 'specialty', () => readTable('specialty') ] ], 6);
      S.flat.company = R.company;
      S.flat.companyRegion = R.companyRegion;
      S.flat.businessUnit = R.businessUnit.filter(isActiveBusinessUnit);
      if (S.connectionStatus.businessUnit) S.connectionStatus.businessUnit.count = S.flat.businessUnit.length;
      S.flat.sector = R.sector;
      S.flat.department = R.department.filter(isActiveDepartment);
      if (S.connectionStatus.department) S.connectionStatus.department.count = S.flat.department.length;
      S.flat.function = R.function;
      S.flat.functionCategory = R.functionCategory;
      S.flat.section = R.section;
      S.flat.subsection = R.subsection;
      S.flat.position = R.position;
      S.flat.specialty = R.specialty;
      S.flat.subspecialty = R.subspecialty;
      S.flat.doctor = R.doctor;
      S.flat.account = R.account;
      S.flat.subAccount = R.subAccount;
    } catch (e) {
      console.info('Dataverse unavailable:', e.message || e);
    }
    govPopulateFunctionCategoryOptions();
    buildEdges();
    addOrgDirectLookupEdges();
    const bridgeCounts = await loadBridgeEdges();
    rebuildFastIndex();
    const liveDeepConnections = addLiveDeepEdges();
    markDeepHierarchyDevelopmentStatus();
    S.expanded.clear();
    (S.flat.specialty || []).forEach(n => S.expanded.add(nk('specialty', n.id)));
    (S.flat.subspecialty || []).forEach(n => S.expanded.add(nk('subspecialty', n.id)));
    buildEdgeIndex();
    clearTraceCache();
    updateConnectionStatus(liveDeepConnections, bridgeCounts, 0, 0);
  }
  function govDispatchCurrentView() {
    if (S.viewMode === 'acctRecords') {
      if (DICT.state === 'ready') window.OrgDictionary.retryAcctRecords(); else renderAcctRecords();
      return;
    }
    if (S.viewMode === 'orgTree' || S.viewMode === 'clinicalTree' || S.viewMode === 'commercialTree') {
      populateTreeFilters();
      renderTree();
    } else if (S.viewMode === 'newErd') {
      initNewERD();
    } else if (S.viewMode === 'guide') {
      renderGuide();
    } else if (S.viewMode === 'governance') {
      renderGovernance();
    } else {
      populateFilters();
      renderNodeList();
    }
  }
  let _loadDataRun = null;
  function loadData() {
    if (_loadDataRun) return _loadDataRun;
    const btn = document.getElementById('refreshBtn');
    const label = btn && Array.from(btn.childNodes).reverse().find(n => n.nodeType === 3 && n.textContent.trim());
    if (btn) {
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      if (label) label.textContent = ' Refreshing…';
    }
    _loadDataRun = (async () => {
      if (S.viewMode !== 'guide') showMsg('Loading Organization Taxonomy…', 'info', true);
      try {
        await loadOrgTaxonomyData();
        await loadGovernanceData();
        hideMsg();
        govDispatchCurrentView();
      } catch (err) {
        console.error(err);
        showMsg('Error: ' + (err.message || err), 'error');
      }
    })().finally(() => {
      _loadDataRun = null;
      if (btn) {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        if (label) label.textContent = ' Refresh';
      }
    });
    return _loadDataRun;
  }
  function populateTreeFilters() {
    function fill(selId, type, pluralLabel) {
      const sel = document.getElementById(selId);
      if (!sel) return;
      const cur = sel.value;
      sel.innerHTML = '<option value="">All ' + pluralLabel + '</option>';
      const nodes = (S.flat[type] || []).slice().sort((a, b) => (a.pickName || a.name || '').localeCompare(b.pickName || b.name || ''));
      nodes.forEach(n => {
        const o = document.createElement('option');
        o.value = n.id;
        o.textContent = n.pickName || n.name || n.id;
        if (n.id === cur) o.selected = true;
        sel.appendChild(o);
      });
    }
    fill('tfCompany', 'company', 'companies');
    fill('tfRegion', 'companyRegion', 'regions');
    fill('tfBU', 'businessUnit', 'business units');
    fill('tfSector', 'sector', 'sectors');
    fill('tfDept', 'department', 'departments');
    fill('tfFn', 'function', 'functions');
    fill('tfSection', 'section', 'sections');
    fill('tfSpecialty', 'specialty', 'specialties');
    fill('tfSubspecialty', 'subspecialty', 'sub-specialties');
    fill('tfAccount', 'account', 'accounts');
  }
  function renderTree() {
    const currentTrace = S.selected ? getTraceKeys() : null;
    const content = document.getElementById('treeContent');
    content.innerHTML = '';
    const tf = S.treeFilter || {};
    const isClinicalScope = S.treeScope === 'clinical';
    const isCommercialScope = S.treeScope === 'commercial';
    const filterMap = isClinicalScope ? {
      specialty: tf.specialty,
      subspecialty: tf.subspecialty
    } : isCommercialScope ? {
      account: tf.account
    } : {
      company: tf.company,
      companyRegion: tf.companyRegion,
      businessUnit: tf.businessUnit,
      sector: tf.sector,
      department: tf.department,
      function: tf.function,
      section: tf.section
    };
    const filterActive = Object.keys(filterMap).some(k => filterMap[k]);
    let allowedKeys = null;
    let filterConflict = null;
    if (filterActive) {
      allowedKeys = new Set;
      let seedNodes = [];
      const seedOrder = isClinicalScope ? [ 'subspecialty', 'specialty' ] : isCommercialScope ? [ 'account' ] : [ 'section', 'function', 'department', 'sector', 'businessUnit', 'companyRegion', 'company' ];
      seedOrder.forEach(type => {
        if (filterMap[type] && !seedNodes.length) {
          const n = (S.flat[type] || []).find(x => x.id === filterMap[type]);
          if (n) seedNodes.push(n);
        }
      });
      function addDescendants(node) {
        const ch = childEdgesOf(node);
        ch.forEach(e => {
          const c = findByKey(e.toType, e.toId);
          if (!c) return;
          const cf = filterMap[e.toType];
          if (cf && c.id !== cf) return;
          allowedKeys.add(nk(c.type, c.id));
          addDescendants(c);
        });
      }
      seedNodes.forEach(seed => {
        const chain = [ seed ];
        let cur = seed;
        const vis = new Set;
        while (true) {
          const k = nk(cur.type, cur.id);
          if (vis.has(k)) break;
          vis.add(k);
          const pe = parentEdgeOf(cur);
          if (!pe) break;
          const parentNode = findByKey(pe.fromType, pe.fromId);
          if (!parentNode) break;
          const pf = filterMap[pe.fromType];
          if (pf && parentNode.id !== pf) {
            filterConflict = {
              seedType: seed.type,
              mismatchType: pe.fromType
            };
            break;
          }
          chain.push(parentNode);
          cur = parentNode;
        }
        if (!filterConflict) {
          chain.forEach(n => allowedKeys.add(nk(n.type, n.id)));
          addDescendants(seed);
        }
      });
    }
    const conflictEl = document.getElementById('tfConflict');
    if (conflictEl) {
      if (filterConflict) {
        conflictEl.textContent = 'No matches — the selected ' + (LABELS[filterConflict.seedType] || filterConflict.seedType) + ' isn\'t under the selected ' + (LABELS[filterConflict.mismatchType] || filterConflict.mismatchType) + '.';
        conflictEl.classList.add('vis');
      } else {
        conflictEl.textContent = '';
        conflictEl.classList.remove('vis');
      }
    }
    const nodesByType = {};
    const expiredHidden = govComputeExpiredHiddenIds();
    const SUBACCOUNT_RENDER_CAP = 500;
    let subAccountCapInfo = null;
    TYPES.forEach(t => {
      let nodes = S.flat[t] || [];
      const isClinicalType = CLINICAL_TYPES.includes(t);
      const isCommercialType = COMMERCIAL_TYPES.includes(t);
      if (S.treeScope === 'clinical') {
        if (!isClinicalType) nodes = [];
      } else if (S.treeScope === 'commercial') {
        if (!isCommercialType) nodes = [];
      } else {
        if (isClinicalType || isCommercialType) nodes = [];
      }
      if (S.search) nodes = nodes.filter(n => (n.name || '').toLowerCase().includes(S.search));
      if (allowedKeys) nodes = nodes.filter(n => allowedKeys.has(nk(n.type, n.id)));
      if (expiredHidden.size) nodes = nodes.filter(n => !expiredHidden.has(nk(t, n.id)));
      if (t === 'subAccount' && nodes.length > SUBACCOUNT_RENDER_CAP) {
        const hasNarrowed = !!(tf.account || S.search);
        subAccountCapInfo = {
          total: nodes.length,
          narrowed: hasNarrowed
        };
        nodes = hasNarrowed ? nodes.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '')).slice(0, SUBACCOUNT_RENDER_CAP) : [];
      }
      nodesByType[t] = nodes;
    });
    const statsEl = document.getElementById('tfStats');
    if (statsEl) {
      const total = TYPES.reduce((a, t) => a + (nodesByType[t] || []).length, 0);
      const allTotal = TYPES.reduce((a, t) => a + (S.flat[t] || []).length, 0);
      statsEl.innerHTML = filterActive || S.search ? '<strong>' + total + '</strong> of <strong>' + allTotal + '</strong> nodes shown' : '<strong>' + allTotal + '</strong> nodes total';
    }
    const visibleIdsByType = {};
    Object.keys(nodesByType).forEach(ty => {
      visibleIdsByType[ty] = new Set(nodesByType[ty].map(n => n.id));
    });
    const childrenOf = {};
    S.edges.forEach(e => {
      const pk = nk(e.fromType, e.fromId);
      if (!childrenOf[pk]) childrenOf[pk] = [];
      const child = findByKey(e.toType, e.toId);
      if (child && visibleIdsByType[e.toType] && visibleIdsByType[e.toType].has(child.id)) childrenOf[pk].push(child);
    });
    const orderedByType = {};
    TYPES.forEach((type, ti) => {
      const allOfType = nodesByType[type] || [];
      if (ti === 0) {
        orderedByType[type] = allOfType.slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        return;
      }
      const parentTypeSet = new Set;
      S.edges.forEach(e => {
        if (e.toType === type && orderedByType[e.fromType]) parentTypeSet.add(e.fromType);
      });
      let parentTypes = Array.from(parentTypeSet);
      if (!parentTypes.length) {
        const prevType = TYPES[ti - 1];
        if (orderedByType[prevType]) parentTypes = [ prevType ];
      }
      parentTypes.sort((a, b) => TYPES.indexOf(a) - TYPES.indexOf(b));
      const seen = new Set;
      const ordered = [];
      parentTypes.forEach(pt => {
        (orderedByType[pt] || []).forEach(parent => {
          const pk = nk(parent.type, parent.id);
          const kids = (childrenOf[pk] || []).filter(c => c.type === type).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          kids.forEach(k => {
            if (!seen.has(k.id)) {
              seen.add(k.id);
              ordered.push(k);
            }
          });
        });
      });
      allOfType.forEach(n => {
        if (!seen.has(n.id)) {
          seen.add(n.id);
          ordered.push(n);
        }
      });
      orderedByType[type] = ordered;
    });
    const rootCol = document.createElement('div');
    rootCol.className = 'tree-root-col';
    const rootLabel = document.createElement('div');
    rootLabel.className = 'tree-root-label';
    rootLabel.textContent = 'Root';
    rootCol.appendChild(rootLabel);
    content.appendChild(rootCol);
    const colEls = {};
    const nodeEls = {};
    TYPES.forEach(type => {
      const col = document.createElement('div');
      col.className = 'tree-level-col';
      col.id = 'tcol-' + type;
      const hdr = document.createElement('div');
      hdr.className = 'tree-col-header';
      hdr.textContent = COL_HEADERS[type] || type;
      col.appendChild(hdr);
      if (type === 'subAccount' && subAccountCapInfo) {
        const note = document.createElement('div');
        note.className = 'tree-cap-notice';
        note.style.cssText = 'padding:10px 12px;margin:6px 4px;font-size:12.5px;line-height:1.5;color:#7a5b00;background:#fff8e1;border:1px solid #ffe08a;border-radius:6px;';
        note.textContent = subAccountCapInfo.narrowed ? 'Showing the first ' + SUBACCOUNT_RENDER_CAP.toLocaleString() + ' of ' + subAccountCapInfo.total.toLocaleString() + ' matching Sub Accounts — narrow your search or Account filter further to see the rest.' : 'This filter would show ' + subAccountCapInfo.total.toLocaleString() + ' Sub Accounts — too many to display at once. Pick an Account from the filter above, or search by name, to see them here.';
        col.appendChild(note);
      }
      colEls[type] = col;
      content.appendChild(col);
    });
    const childCount = new Map;
    S.edges.forEach(e => {
      const k = e.fromType + '|' + e.fromId;
      childCount.set(k, (childCount.get(k) || 0) + 1);
    });
    TYPES.forEach(type => {
      const col = colEls[type];
      const nodes = orderedByType[type] || [];
      nodes.forEach(node => {
        const card = document.createElement('div');
        card.className = 'tn';
        if (type === 'department') card.classList.add('level-dept'); else if (type === 'position' || type === 'subsection') card.classList.add('italic-text');
        if (node.underDev) card.classList.add('under-dev');
        const nameSpan = document.createElement('span');
        nameSpan.innerHTML = hlSearch(node.name || '(blank)');
        card.appendChild(nameSpan);
        const chN = childCount.get(node.type + '|' + node.id) || 0;
        if (chN > 0 && type !== 'position') {
          const sub = document.createElement('div');
          sub.className = 'tn-sub';
          sub.textContent = chN + ' child' + (chN > 1 ? 'ren' : '');
          card.appendChild(sub);
        }
        card.addEventListener('click', () => openDrawer(node));
        card.addEventListener('mouseenter', function() {
          tip.textContent = (LABELS[type] || type) + ': ' + (node.name || '');
          tip.classList.add('vis');
          const r = card.getBoundingClientRect();
          tip.style.top = r.top - 30 + 'px';
          tip.style.left = r.left + r.width / 2 - 80 + 'px';
        });
        card.addEventListener('mouseleave', () => tip.classList.remove('vis'));
        const nodeKey = nk(node.type, node.id);
        card.dataset.nodeKey = nodeKey;
        card.id = 'tn-' + nodeKey.replace(/[^a-z0-9]/g, '_');
        if (S.selected && nodeKey === nk(S.selected.type, S.selected.id)) card.classList.add('sel');
        applyTraceClass(card, node, currentTrace);
        nodeEls[nodeKey] = card;
        col.appendChild(card);
      });
      if (nodes.length === 0) col.classList.add('hidden'); else col.classList.remove('hidden');
    });
    window.__lastTreeNodeEls = nodeEls;
    requestAnimationFrame(() => drawTreeConnectors(nodeEls));
  }
  function drawTreeConnectors(nodeEls) {
    const currentTrace = S.selected ? getTraceKeys() : null;
    const svg = document.getElementById('treeSvg');
    const content = document.getElementById('treeContent');
    svg.innerHTML = '';
    const cw = content.scrollWidth;
    const ch = content.scrollHeight;
    svg.setAttribute('width', cw);
    svg.setAttribute('height', ch);
    document.getElementById('treeSvgWrap').style.width = cw + 'px';
    document.getElementById('treeSvgWrap').style.height = ch + 'px';
    const wRect = content.getBoundingClientRect();
    const pathSink = document.createDocumentFragment();
    function mkPath(d, cls) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', cls);
      pathSink.appendChild(p);
    }
    const byParent = {};
    S.edges.forEach(e => {
      const pk = nk(e.fromType, e.fromId);
      if (!byParent[pk]) byParent[pk] = [];
      byParent[pk].push(e);
    });
    Object.values(byParent).forEach(edges => {
      const parentEl = nodeEls[nk(edges[0].fromType, edges[0].fromId)];
      if (!parentEl) return;
      const childEls = edges.map(e => nodeEls[nk(e.toType, e.toId)]).filter(Boolean);
      if (!childEls.length) return;
      const isSel = S.selected && nk(edges[0].fromType, edges[0].fromId) === nk(S.selected.type, S.selected.id);
      const pr = parentEl.getBoundingClientRect();
      const x1 = pr.right - wRect.left;
      const py = pr.top + pr.height / 2 - wRect.top;
      const firstChildRect = childEls[0].getBoundingClientRect();
      const stemX = x1 + (firstChildRect.left - wRect.left - x1) * .5;
      const childYs = childEls.map(el => {
        const cr = el.getBoundingClientRect();
        return cr.top + cr.height / 2 - wRect.top;
      });
      const minY = Math.min(...childYs);
      const maxY = Math.max(...childYs);
      const cls = 'tree-connector' + (isSel ? ' sel' : '') + (edges[0].underDev ? ' under-dev-edge' : '') + edgeTraceClass(edges[0], currentTrace);
      mkPath('M ' + x1 + ' ' + py + ' H ' + stemX, cls);
      if (childYs.length > 1) {
        mkPath('M ' + stemX + ' ' + minY + ' V ' + maxY, cls);
      }
      childEls.forEach((el, i) => {
        const cr = el.getBoundingClientRect();
        const x2 = cr.left - wRect.left;
        const cy = childYs[i];
        const selChild = S.selected && nk(edges[i].toType, edges[i].toId) === nk(S.selected.type, S.selected.id);
        const cc = 'tree-connector' + (isSel || selChild ? ' sel' : '') + (edges[i].underDev ? ' under-dev-edge' : '') + edgeTraceClass(edges[i], currentTrace);
        mkPath('M ' + stemX + ' ' + cy + ' H ' + x2, cc);
      });
    });
    const rootEl = document.querySelector('.tree-root-label');
    if (rootEl) {
      const hasParent = new Set(S.edges.map(e => nk(e.toType, e.toId)));
      const rootNodes = [];
      TYPES.forEach(type => {
        (S.flat[type] || []).forEach(node => {
          const k = nk(node.type, node.id);
          const el = nodeEls[k];
          if (!el) return;
          if (hasParent.has(k)) return;
          const hasVisibleChild = (byParent[k] || []).some(e => nodeEls[nk(e.toType, e.toId)]);
          if (hasVisibleChild) rootNodes.push({
            node: node,
            el: el
          });
        });
      });
      if (!rootNodes.length) {
        svg.appendChild(pathSink);
        return;
      }
      const rr = rootEl.getBoundingClientRect();
      const x1 = rr.right - wRect.left;
      const py = rr.top + rr.height / 2 - wRect.top;
      const firstR = rootNodes[0].el.getBoundingClientRect();
      const stemX = x1 + (firstR.left - wRect.left - x1) * .5;
      const childYs = rootNodes.map(({el: el}) => {
        const cr = el.getBoundingClientRect();
        return cr.top + cr.height / 2 - wRect.top;
      });
      const minY = Math.min(...childYs), maxY = Math.max(...childYs);
      mkPath('M ' + x1 + ' ' + py + ' H ' + stemX, 'tree-connector');
      if (rootNodes.length > 1) mkPath('M ' + stemX + ' ' + minY + ' V ' + maxY, 'tree-connector');
      rootNodes.forEach(({el: el}, i) => {
        const cr = el.getBoundingClientRect();
        mkPath('M ' + stemX + ' ' + childYs[i] + ' H ' + (cr.left - wRect.left), 'tree-connector');
      });
    }
    svg.appendChild(pathSink);
  }
  function populateFilters() {
    function fill(selId, type) {
      const sel = document.getElementById(selId);
      const cur = sel.value;
      sel.innerHTML = '<option value="">All ' + (type === 'businessUnit' ? 'business units' : type + 's') + '</option>';
      (S.flat[type] || []).slice().sort((a, b) => (a.name || '').localeCompare(b.name || '')).forEach(n => {
        const o = document.createElement('option');
        o.value = n.id;
        o.textContent = n.name || n.id;
        if (n.id === cur) o.selected = true;
        sel.appendChild(o);
      });
    }
    fill('fCompany', 'company');
    fill('fBU', 'businessUnit');
  }
  function renderNodeList() {
    const container = document.getElementById('nlScroll');
    container.innerHTML = '';
    rebuildFastIndex();
    const hasParent = new Set(S.fastByTo ? Array.from(S.fastByTo.keys()) : S.edges.map(e => nk(e.toType, e.toId)));
    let renderRoots = [];
    if (S.filters.department) {
      const dept = (S.flat.department || []).find(n => n.id === S.filters.department);
      if (dept) renderRoots = [ dept ];
    } else if (S.filters.businessUnit) {
      let bus = (S.flat.businessUnit || []).filter(n => n.id === S.filters.businessUnit);
      if (S.filters.company) {
        bus = bus.filter(n => ancestorIds(n).has(nk('company', S.filters.company)));
      }
      if (S.filters.region) {
        bus = bus.filter(n => ancestorIds(n).has(nk('region', S.filters.region)));
      }
      renderRoots = bus;
    } else if (S.filters.region) {
      let regions = (S.flat.region || []).filter(n => n.id === S.filters.region);
      if (S.filters.company) {
        regions = regions.filter(n => ancestorIds(n).has(nk('company', S.filters.company)));
      }
      renderRoots = regions;
    } else if (S.filters.company) {
      const co = (S.flat.company || []).find(n => n.id === S.filters.company);
      if (co) renderRoots = [ co ]; else {
        TYPES.forEach(type => {
          (S.flat[type] || []).forEach(node => {
            if (!hasParent.has(nk(node.type, node.id)) && node.type === 'company' && node.id === S.filters.company) renderRoots.push(node);
          });
        });
      }
    } else {
      TYPES.forEach(type => {
        (S.flat[type] || []).forEach(node => {
          const key = nk(node.type, node.id);
          const isDeepUnderDev = node.underDev && (node.type === 'section' || node.type === 'subsection' || node.type === 'position');
          if (!hasParent.has(key) && !isDeepUnderDev) renderRoots.push(node);
        });
      });
      addExcelHierarchyRoots(renderRoots);
    }
    renderRoots = removeDuplicateDeepFallbackRoots(uniqueNodes(renderRoots));
    if (renderRoots.length === 0 && !S.filters.department && !S.filters.businessUnit && !S.filters.region && !S.filters.company) {
      addExcelHierarchyRoots(renderRoots);
      renderRoots = removeDuplicateDeepFallbackRoots(uniqueNodes(renderRoots));
    }
    renderRoots.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    renderRoots.forEach(root => renderNodeRow(container, root, 0));
    const allRows = container.querySelectorAll('.nr');
    document.getElementById('searchCount').textContent = S.search || S.legendType ? allRows.length + ' visible / filtered results' : '';
  }
  function removeDuplicateDeepFallbackRoots(renderRoots) {
    const deepTypes = new Set([ 'section', 'subsection', 'position' ]);
    return (renderRoots || []).filter(n => {
      if (!n) return false;
      if (deepTypes.has(n.type)) return false;
      return true;
    });
  }
  function uniqueNodes(nodes) {
    const seen = new Set;
    return (nodes || []).filter(n => {
      const k = nk(n.type, n.id);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  function addExcelHierarchyRoots(renderRoots) {
    const already = new Set(renderRoots.map(n => nk(n.type, n.id)));
    const add = n => {
      if (!n) return;
      const k = nk(n.type, n.id);
      if (!already.has(k)) {
        already.add(k);
        renderRoots.push(n);
      }
    };
    (SD.sectorDepartment || []).forEach(r => {
      const sector = findByName('sector', r.sector);
      if (sector && !hasAncestorType(sector, 'company') && !hasAncestorType(sector, 'businessUnit')) {
        add(sector);
      }
    });
    (SD.departmentFunctionCategory || []).forEach(r => {
      const dept = findByName('department', r.department);
      if (dept && !hasAncestorType(dept, 'sector') && !hasAncestorType(dept, 'businessUnit') && !hasAncestorType(dept, 'company')) {
        add(dept);
      }
    });
    (SD.functionCategorySection || []).forEach(r => {
      const fn = findByName('function', r.function);
      if (fn && !hasAncestorType(fn, 'department') && !hasAncestorType(fn, 'sector')) {
        add(fn);
      }
    });
    (SD.subsectionPosition || []).forEach(r => {
      const sub = findByName('subsection', r.subsection);
      if (sub && !hasAncestorType(sub, 'section')) {
        add(sub);
      }
    });
  }
  function hasAncestorType(node, type) {
    const queue = [ node ], seen = new Set;
    while (queue.length) {
      const cur = queue.shift(), k = nk(cur.type, cur.id);
      if (seen.has(k)) continue;
      seen.add(k);
      parentEdgesOfKey(k).forEach(pe => {
        if (pe.fromType !== type) {
          const parent = findByKey(pe.fromType, pe.fromId);
          if (parent) queue.push(parent);
        }
      });
      if (parentEdgesOfKey(k).some(pe => pe.fromType === type)) return true;
    }
    return false;
  }
  function ancestorIds(node) {
    const ids = new Set;
    const queue = [ node ], vis = new Set;
    while (queue.length) {
      const cur = queue.shift(), k = nk(cur.type, cur.id);
      if (vis.has(k)) continue;
      vis.add(k);
      parentEdgesOfKey(k).forEach(pe => {
        ids.add(nk(pe.fromType, pe.fromId));
        const parent = findByKey(pe.fromType, pe.fromId);
        if (parent) queue.push(parent);
      });
    }
    return ids;
  }
  function passesSearch(node) {
    if (!S.search) return true;
    return (node.name || '').toLowerCase().includes(S.search);
  }
  function subtreePassesSearch(node) {
    if (passesSearch(node)) return true;
    const children = childEdgesOf(node).filter(e => !shouldSkipHierarchyChild(e));
    return children.some(e => {
      const c = findByKey(e.toType, e.toId);
      return c && subtreePassesSearch(c);
    });
  }
  function hasDescendantType(node, type) {
    const queue = [ node ];
    const seen = new Set([ nk(node.type, node.id) ]);
    while (queue.length) {
      const cur = queue.shift();
      const children = childEdgesOf(cur);
      for (const e of children) {
        if (e.toType === type) return true;
        const k = nk(e.toType, e.toId);
        if (!seen.has(k)) {
          seen.add(k);
          const child = findByKey(e.toType, e.toId);
          if (child) queue.push(child);
        }
      }
    }
    return false;
  }
  function shouldSkipHierarchyChild(edge) {
    if (!edge) return false;
    if (!S.showExpiredRelationships && (edge.effectiveTo || edge.effectiveFrom)) {
      const today = new Date;
      today.setHours(0, 0, 0, 0);
      if (edge.effectiveTo) {
        const d = new Date(edge.effectiveTo + 'T00:00:00');
        if (!isNaN(d) && d < today) return true;
      }
      if (edge.effectiveFrom) {
        const d = new Date(edge.effectiveFrom + 'T00:00:00');
        if (!isNaN(d) && d > today) return true;
      }
    }
    if (edge.toType === 'position' && edge.fromType === 'section') {
      return parentEdgesOfKey(nk('position', edge.toId)).some(e => e.fromType === 'subsection');
    }
    if (edge.toType === 'doctor' && edge.fromType === 'specialty') {
      const today = new Date;
      today.setHours(0, 0, 0, 0);
      return parentEdgesOfKey(nk('doctor', edge.toId)).some(e => {
        if (e.fromType !== 'subspecialty') return false;
        if (S.showExpiredRelationships || !e.effectiveTo && !e.effectiveFrom) return true;
        if (e.effectiveTo) {
          const d = new Date(e.effectiveTo + 'T00:00:00');
          if (!isNaN(d) && d < today) return false;
        }
        if (e.effectiveFrom) {
          const d = new Date(e.effectiveFrom + 'T00:00:00');
          if (!isNaN(d) && d > today) return false;
        }
        return true;
      });
    }
    return false;
  }
  function renderNodeRow(container, node, depth) {
    if (S.search && !subtreePassesSearch(node)) return;
    let children = childEdgesOf(node).filter(e => !shouldSkipHierarchyChild(e));
    children = uniqueEdges(children);
    const hasChildren = children.length > 0;
    const key = nk(node.type, node.id);
    const isExpanded = S.expanded.has(key);
    const row = document.createElement('div');
    row.className = 'nr' + (S.selected && nk(S.selected.type, S.selected.id) === key ? ' sel' : '') + (node.underDev ? ' under-dev' : '');
    applyTraceClass(row, node);
    row.dataset.key = key;
    row.dataset.type = node.type;
    if (S.legendType && node.type !== S.legendType && !hasAncestorType(node, S.legendType) && !hasDescendantType(node, S.legendType)) row.classList.add('filtered-out');
    const indent = document.createElement('div');
    indent.className = 'nr-indent';
    for (let i = 0; i < depth; i++) {
      const seg = document.createElement('div');
      seg.className = 'nr-indent-seg' + (i === depth - 1 ? ' last' : '');
      indent.appendChild(seg);
    }
    row.appendChild(indent);
    const toggle = document.createElement('div');
    toggle.className = 'nr-toggle' + (hasChildren ? ' has-children' : '');
    if (hasChildren) {
      toggle.textContent = isExpanded ? '−' : '+';
      toggle.addEventListener('click', function(e) {
        e.stopPropagation();
        if (S.expanded.has(key)) S.expanded.delete(key); else S.expanded.add(key);
        renderNodeList();
      });
    } else {
      toggle.textContent = '';
    }
    row.appendChild(toggle);
    const ico = document.createElement('div');
    ico.className = 'nr-icon';
    ico.style.color = COLORS[node.type] || '#888';
    ico.style.background = hexToRgba(COLORS[node.type] || '#888', .12);
    ico.textContent = ICONS[node.type] || '◉';
    row.appendChild(ico);
    const text = document.createElement('div');
    text.className = 'nr-text';
    const name = document.createElement('div');
    name.className = 'nr-name';
    name.innerHTML = hlSearch(node.name || '(blank)');
    text.appendChild(name);
    const typeEl = document.createElement('div');
    typeEl.className = 'nr-type';
    typeEl.textContent = (LABELS[node.type] || node.type) + (node.underDev ? ' · UNDER DEVELOPMENT' : '');
    text.appendChild(typeEl);
    row.appendChild(text);
    const badge = document.createElement('div');
    if (hasChildren) {
      badge.className = 'nr-badge children';
      badge.textContent = node.underDev ? 'under development' : children.length + ' children';
    } else {
      badge.className = 'nr-badge leaf';
      badge.textContent = node.underDev ? 'under development' : 'leaf';
    }
    row.appendChild(badge);
    row.addEventListener('click', function(e) {
      if (e.target.closest('.nr-toggle')) return;
      openDrawer(node);
    });
    container.appendChild(row);
    if (isExpanded && hasChildren) {
      const sorted = uniqueEdges(children).map(e => findByKey(e.toType, e.toId)).filter(Boolean).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      sorted.forEach(c => renderNodeRow(container, c, depth + 1));
    }
  }
  function hexToRgba(hex, alpha) {
    let r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }
  function openDrawer(node) {
    S.selected = node;
    setText('ddType', LABELS[node.type] || node.type);
    setText('ddName', node.name || '(blank)');
    const path = buildPath(node);
    const pe = document.getElementById('ddPath');
    pe.innerHTML = '';
    path.forEach((p, i) => {
      if (i > 0) {
        const s = document.createElement('span');
        s.className = 'sep';
        s.textContent = ' › ';
        pe.appendChild(s);
      }
      const s = document.createElement('span');
      s.className = 'ps';
      s.textContent = p.name || p.id;
      s.addEventListener('click', () => openDrawer(p));
      pe.appendChild(s);
    });
    if (!path.length) pe.textContent = 'Root level';
    const de = document.getElementById('ddDetails');
    de.innerHTML = '';
    [ [ 'Type', LABELS[node.type] || node.type ], [ 'ID', node.id || '–' ], [ 'Source', node.raw && node.raw.source || 'Dataverse' ] ].forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'dd-row';
      row.innerHTML = '<span class="k">' + k + '</span><span>' + esc(v) + '</span>';
      de.appendChild(row);
    });
    if (node.underDev) {
      const row = document.createElement('div');
      row.className = 'dd-row';
      row.innerHTML = '<span class="k">Status</span><span><span class="source-chip dev">Under development</span></span>';
      de.appendChild(row);
      if (node.connectionStatus) {
        const row2 = document.createElement('div');
        row2.className = 'dd-row';
        row2.innerHTML = '<span class="k">Connection</span><span>' + esc(node.connectionStatus) + '</span>';
        de.appendChild(row2);
      }
    } else if (node.raw && node.raw.source === 'Dataverse') {
      const row = document.createElement('div');
      row.className = 'dd-row';
      row.innerHTML = '<span class="k">Status</span><span><span class="source-chip live">Live Dataverse</span></span>';
      de.appendChild(row);
    }
    if (node.type === 'doctor') govLoadDoctorHrDetails(node, de);
    const ch = S.edges.filter(e => e.fromType === node.type && e.fromId === node.id);
    setText('ddChildCt', ch.length);
    const dch = document.getElementById('ddChildren');
    dch.innerHTML = '';
    if (!ch.length) {
      dch.innerHTML = '<div class="dd-empty">No children found</div>';
    } else {
      ch.slice(0, 25).forEach(e => {
        const c = findByKey(e.toType, e.toId);
        if (!c) return;
        const item = document.createElement('div');
        item.className = 'dd-child';
        item.innerHTML = '<span class="di">' + esc(ICONS[c.type] || '◉') + '</span><span class="dname">' + esc(c.name) + '</span><span class="dtype">' + esc(LABELS[c.type] || c.type) + '</span>';
        item.addEventListener('click', () => openDrawer(c));
        dch.appendChild(item);
      });
      if (ch.length > 25) {
        const m = document.createElement('div');
        m.className = 'dd-empty';
        m.textContent = '…and ' + (ch.length - 25) + ' more';
        dch.appendChild(m);
      }
    }
    document.getElementById('drawer').classList.add('open');
    clearTraceCache();
    if (S.viewMode === 'node') renderNodeList(); else if (S.viewMode === 'orgTree' || S.viewMode === 'clinicalTree' || S.viewMode === 'commercialTree') applyTreeTraceFast();
  }
  async function govLoadDoctorHrDetails(node, de) {
    const mk = k => {
      const row = document.createElement('div');
      row.className = 'dd-row';
      row.innerHTML = '<span class="k">' + k + '</span><span>Loading…</span>';
      de.appendChild(row);
      return row.lastChild;
    };
    const exEl = mk('Exclusiveness'), hrEl = mk('HR Code');
    const live = () => S.selected === node;
    try {
      const xrm = getXrm();
      const ent = CONFIG.tables.doctor.entityName;
      const rec = await xrm.WebApi.retrieveRecord(ent, node.id, '?$select=' + DOCTOR_EXCLUSIVENESS_FIELD + ',_' + DOCTOR_HR_LOOKUP_FIELD + '_value');
      if (!live()) return;
      const exRaw = rec[DOCTOR_EXCLUSIVENESS_FIELD];
      let exLabel = rec[DOCTOR_EXCLUSIVENESS_FIELD + '@OData.Community.Display.V1.FormattedValue'] || '';
      if (!exLabel && exRaw !== null && exRaw !== undefined) {
        try {
          const opts = await govLoadChoiceOptions(ent, DOCTOR_EXCLUSIVENESS_FIELD);
          const m = opts.find(o => String(o.value) === String(exRaw));
          exLabel = m ? m.label : '';
        } catch (e) {}
      }
      if (!live()) return;
      exEl.textContent = exLabel || '—';
      const hrId = rec['_' + DOCTOR_HR_LOOKUP_FIELD + '_value'];
      if (!hrId) {
        hrEl.textContent = '—';
        return;
      }
      const hr = await xrm.WebApi.retrieveRecord(HR_EMPLOYEE_ENTITY, String(hrId).replace(/[{}]/g, ''), '?$select=' + HR_EMPLOYEE_CODE_FIELD);
      if (!live()) return;
      hrEl.textContent = hr[HR_EMPLOYEE_CODE_FIELD] || '—';
    } catch (e) {
      console.info('Doctor Exclusiveness / HR Code could not be loaded:', e.message || e);
      if (live()) {
        exEl.textContent = exEl.textContent === 'Loading…' ? '—' : exEl.textContent;
        hrEl.textContent = '—';
      }
    }
  }
  function closeDrawer() {
    S.selected = null;
    clearTraceCache();
    document.getElementById('drawer').classList.remove('open');
    if (S.viewMode === 'orgTree' || S.viewMode === 'clinicalTree' || S.viewMode === 'commercialTree') applyTreeTraceFast(); else renderNodeList();
  }
  function buildPath(node) {
    const path = [ node ];
    let cur = node;
    const vis = new Set;
    while (true) {
      const k = nk(cur.type, cur.id);
      if (vis.has(k)) break;
      vis.add(k);
      const pe = parentEdgeOf(cur);
      if (!pe) break;
      const p = findByKey(pe.fromType, pe.fromId);
      if (!p) break;
      path.unshift(p);
      cur = p;
    }
    return path;
  }
  function buildEdgeIndex() {
    const children = new Map;
    const parents = new Map;
    (S.edges || []).forEach(e => {
      const from = nk(e.fromType, e.fromId);
      const to = nk(e.toType, e.toId);
      if (!children.has(from)) children.set(from, []);
      children.get(from).push(to);
      if (!parents.has(to)) parents.set(to, []);
      parents.get(to).push(from);
    });
    S.edgeIndex = {
      children: children,
      parents: parents
    };
    return S.edgeIndex;
  }
  function getEdgeIndex() {
    return S.edgeIndex || buildEdgeIndex();
  }
  function clearTraceCache() {
    S.traceCache = null;
  }
  function getTraceKeys() {
    if (!S.selected) return {
      selected: null,
      ancestors: new Set,
      descendants: new Set,
      active: new Set
    };
    const selected = nk(S.selected.type, S.selected.id);
    if (S.traceCache && S.traceCache.selected === selected) return S.traceCache;
    const idx = getEdgeIndex();
    const ancestors = new Set;
    const descendants = new Set;
    const down = [ selected ];
    const seenDown = new Set([ selected ]);
    while (down.length) {
      const cur = down.shift();
      (idx.children.get(cur) || []).forEach(k => {
        if (!seenDown.has(k)) {
          seenDown.add(k);
          descendants.add(k);
          down.push(k);
        }
      });
    }
    const up = [ selected ];
    const seenUp = new Set([ selected ]);
    while (up.length) {
      const cur = up.shift();
      (idx.parents.get(cur) || []).forEach(k => {
        if (!seenUp.has(k)) {
          seenUp.add(k);
          ancestors.add(k);
          up.push(k);
        }
      });
    }
    const active = new Set([ selected ]);
    ancestors.forEach(k => active.add(k));
    descendants.forEach(k => active.add(k));
    S.traceCache = {
      selected: selected,
      ancestors: ancestors,
      descendants: descendants,
      active: active
    };
    return S.traceCache;
  }
  function applyTraceClass(el, node, trace) {
    if (!S.selected || !el || !node) return;
    trace = trace || getTraceKeys();
    const key = nk(node.type, node.id);
    if (key === trace.selected) el.classList.add('trace-selected'); else if (trace.descendants.has(key)) el.classList.add('trace-descendant'); else if (trace.ancestors.has(key)) el.classList.add('trace-ancestor'); else el.classList.add('trace-faded');
  }
  function edgeTraceClass(edge, trace) {
    if (!S.selected) return '';
    trace = trace || getTraceKeys();
    const from = nk(edge.fromType, edge.fromId);
    const to = nk(edge.toType, edge.toId);
    if (from === trace.selected && trace.descendants.has(to)) return ' trace-active';
    if (trace.descendants.has(from) && trace.descendants.has(to)) return ' trace-active';
    if (trace.ancestors.has(from) && (to === trace.selected || trace.ancestors.has(to))) return ' trace-ancestor';
    return ' trace-faded';
  }
  function applyTreeTraceFast() {
    const content = document.getElementById('treeContent');
    if (!content) return;
    content.classList.toggle('trace-mode', !!S.selected);
    const trace = S.selected ? getTraceKeys() : null;
    document.querySelectorAll('#treeContent .tn').forEach(el => {
      el.classList.remove('trace-selected', 'trace-descendant', 'trace-ancestor', 'trace-faded', 'sel');
      if (!trace) return;
      const key = el.dataset.nodeKey;
      if (key === trace.selected) el.classList.add('trace-selected', 'sel'); else if (trace.descendants.has(key)) el.classList.add('trace-descendant'); else if (trace.ancestors.has(key)) el.classList.add('trace-ancestor'); else el.classList.add('trace-faded');
    });
    if (typeof window.__lastTreeNodeEls === 'object' && window.__lastTreeNodeEls) {
      requestAnimationFrame(() => drawTreeConnectors(window.__lastTreeNodeEls));
    }
  }
  function ntxt(v) {
    return (v || '').toString().trim().toLowerCase();
  }
  function findByName(type, name) {
    const k = ntxt(name);
    return (S.flat[type] || []).find(n => ntxt(n.name) === k) || null;
  }
  function addE(ft, fid, tt, tid, source, effectiveTo, effectiveFrom) {
    const k = ft + ':' + fid + '>' + tt + ':' + tid;
    if (!S.edgeKeySet) S.edgeKeySet = new Set(S.edges.map(e => e.key));
    if (!S.edgeKeySet.has(k)) {
      S.edgeKeySet.add(k);
      S.edges.push({
        key: k,
        fromType: ft,
        fromId: fid,
        toType: tt,
        toId: tid,
        source: source || 'live',
        underDev: source === 'fallback',
        effectiveTo: effectiveTo || null,
        effectiveFrom: effectiveFrom || null
      });
    }
  }
  function govComputeExpiredHiddenIds() {
    const hidden = new Set;
    if (S.showExpiredRelationships) return hidden;
    const today = new Date;
    today.setHours(0, 0, 0, 0);
    const hasActive = new Set, hasInactive = new Set;
    S.edges.forEach(e => {
      const toKey = nk(e.toType, e.toId);
      let inactive = false;
      if (e.effectiveTo) {
        const d = new Date(e.effectiveTo + 'T00:00:00');
        if (!isNaN(d) && d < today) inactive = true;
      }
      if (!inactive && e.effectiveFrom) {
        const d = new Date(e.effectiveFrom + 'T00:00:00');
        if (!isNaN(d) && d > today) inactive = true;
      }
      if (inactive) {
        hasInactive.add(toKey);
        return;
      }
      hasActive.add(toKey);
    });
    hasInactive.forEach(k => {
      if (!hasActive.has(k)) hidden.add(k);
    });
    let changed = true;
    while (changed) {
      changed = false;
      S.edges.forEach(e => {
        const fromKey = nk(e.fromType, e.fromId), toKey = nk(e.toType, e.toId);
        if (hidden.has(fromKey) && !hidden.has(toKey)) {
          hidden.add(toKey);
          changed = true;
        }
      });
    }
    return hidden;
  }
  function buildEdges() {
    S.edges = [];
  }
  function addOrgDirectLookupEdges() {
    const counts = {};
    const idSets = {};
    const hasNode = (type, id) => {
      let s = idSets[type];
      if (!s) s = idSets[type] = new Set((S.flat[type] || []).map(n => n.id));
      return s.has(nid(id));
    };
    Object.keys(CONFIG.relationships).forEach(key => {
      const rel = CONFIG.relationships[key];
      if (rel.bridgeEntity) return;
      counts[key] = 0;
      const field = S.lookupFields[key];
      if (!field) return;
      (S.flat[rel.child] || []).forEach(node => {
        const parentId = node[field];
        if (parentId && hasNode(rel.parent, parentId)) {
          addE(rel.parent, parentId, rel.child, node.id, 'live');
          counts[key]++;
        }
      });
      S.connectionStatus[CONFIG.tables[rel.child].entityName + '_' + key] = {
        table: CONFIG.tables[rel.child].entityName,
        loaded: true,
        count: counts[key],
        live: true
      };
    });
    return counts;
  }
  async function loadBridgeEdges() {
    const counts = {};
    for (const key of Object.keys(CONFIG.relationships)) {
      const rel = CONFIG.relationships[key];
      if (!rel.bridgeEntity || rel.manual) continue;
      counts[key] = 0;
      try {
        const childIds = new Set((S.flat[rel.child] || []).map(n => n.id));
        const parentIds = new Set((S.flat[rel.parent] || []).map(n => n.id));
        const parentField = '_' + rel.parentAttribute + '_value';
        const childField = '_' + rel.childAttribute + '_value';
        const cols = [ parentField, childField ];
        if (rel.hasEffectiveDates) cols.push('tax_effective_to', 'tax_effective_from');
        const result = await retrieveMultiple(rel.bridgeEntity, '?$select=' + cols.join(',') + '&$top=5000');
        (result.entities || []).forEach(row => {
          const pid = nid(row[parentField]), cid = nid(row[childField]);
          if (pid && cid && parentIds.has(pid) && childIds.has(cid)) {
            addE(rel.parent, pid, rel.child, cid, 'live', rel.hasEffectiveDates ? row.tax_effective_to : null, rel.hasEffectiveDates ? row.tax_effective_from : null);
            counts[key]++;
          }
        });
        S.connectionStatus[rel.bridgeEntity] = {
          table: rel.bridgeEntity,
          loaded: true,
          count: (result.entities || []).length,
          live: true
        };
      } catch (e) {
        console.info('Dataverse bridge table unavailable for ' + key + ' (' + rel.bridgeEntity + '):', e.message || e);
        S.connectionStatus[rel.bridgeEntity] = {
          table: rel.bridgeEntity,
          loaded: false,
          count: 0,
          live: false,
          error: e.message || String(e)
        };
      }
    }
    return counts;
  }
  async function loadSectionFunctionEdges() {
    const rel = CONFIG.relationships.sectionFunction;
    let count = 0;
    try {
      const functionField = '_' + rel.parentAttribute + '_value';
      const sectionField = '_' + rel.childAttribute + '_value';
      const catField = '_' + rel.functionCategoryAttribute + '_value';
      const cols = [ functionField, sectionField, catField ];
      if (rel.hasEffectiveDates) cols.push('tax_effective_to', 'tax_effective_from');
      const result = await retrieveMultiple(rel.bridgeEntity, '?$select=' + cols.join(',') + '&$top=5000');
      (result.entities || []).forEach(row => {
        const fnId = nid(row[functionField]), sectionId = nid(row[sectionField]), catId = nid(row[catField]);
        if (!sectionId || !findByKey('section', sectionId)) return;
        const to = rel.hasEffectiveDates ? row.tax_effective_to : null, from = rel.hasEffectiveDates ? row.tax_effective_from : null;
        if (catId && findByKey('functionCategory', catId)) {
          addE('functionCategory', catId, 'section', sectionId, 'live', to, from);
          count++;
        } else if (fnId && findByKey('function', fnId)) {
          addE('function', fnId, 'section', sectionId, 'live', to, from);
          count++;
        }
      });
      S.connectionStatus[rel.bridgeEntity] = {
        table: rel.bridgeEntity,
        loaded: true,
        count: (result.entities || []).length,
        live: true
      };
    } catch (e) {
      console.info('Dataverse bridge table unavailable for sectionFunction (' + rel.bridgeEntity + '):', e.message || e);
      S.connectionStatus[rel.bridgeEntity] = {
        table: rel.bridgeEntity,
        loaded: false,
        count: 0,
        live: false,
        error: e.message || String(e)
      };
    }
    return count;
  }
  async function loadFunctionCategoryShortcutEdges() {
    let count = 0;
    const rel = CONFIG.relationships.subsectionSection;
    if (!rel || !rel.functionCategoryAttribute) return count;
    const entity = rel.bridgeEntity;
    const childField = '_' + rel.childAttribute + '_value';
    const catField = '_' + rel.functionCategoryAttribute + '_value';
    try {
      const meta = await getEntityMeta(entity);
      const cols = [ meta.PrimaryIdAttribute, childField, catField ];
      const result = await retrieveMultiple(entity, '?$select=' + cols.join(',') + '&$top=5000');
      (result.entities || []).forEach(row => {
        const childId = nid(row[childField]);
        const catId = nid(row[catField]);
        if (childId && catId && findByKey('subsection', childId) && findByKey('functionCategory', catId)) {
          addE('functionCategory', catId, 'subsection', childId, 'live');
          count++;
        }
      });
      S.connectionStatus[entity + '_functioncategory'] = {
        table: entity,
        loaded: true,
        count: (result.entities || []).length,
        live: true
      };
    } catch (e) {
      console.info('Function Category shortcut on ' + entity + ' unavailable:', e.message || e);
      S.connectionStatus[entity + '_functioncategory'] = {
        table: entity,
        loaded: false,
        count: 0,
        live: false,
        error: e.message || String(e)
      };
    }
    return count;
  }
  function addLiveDeepEdges() {
    return {
      positionFunction: 0,
      positionSection: 0,
      positionSubsection: 0
    };
  }
  function markDeepHierarchyDevelopmentStatus() {
    [ 'sector', 'function', 'section', 'subsection', 'specialty', 'subspecialty', 'doctor' ].forEach(type => {
      (S.flat[type] || []).forEach(n => {
        n.underDev = false;
        n.raw = n.raw || {};
        if (!n.raw.source) n.raw.source = 'Dataverse';
        n.connectionStatus = 'Live relationship';
      });
    });
  }
  function updateConnectionStatus(liveCounts, bridgeCounts, organizationPositionCount, entitySpecializationCount) {
    const el = document.getElementById('connectionStatus');
    if (!el) return;
    el.innerHTML = '';
    el.classList.remove('vis');
  }
  function addFallbackEdgeByName(parentType, parentName, childType, childName) {
    const parent = findByName(parentType, parentName);
    const child = markFallbackNode(childType, childName);
    if (parent && child) addE(parentType, parent.id, childType, child.id, 'fallback');
  }
  function addDeepFallbackEdgesByName() {
    (SD.functionCategorySection || []).forEach(r => {
      addFallbackEdgeByName('function', r.function, 'section', r.section);
    });
    (SD.sectionSubsection || []).forEach(r => {
      addFallbackEdgeByName('section', r.section, 'subsection', r.subsection);
    });
    (SD.sectionPosition || []).forEach(r => {
      addFallbackEdgeByName('section', r.section, 'position', r.position);
    });
    (SD.subsectionPosition || []).forEach(r => {
      addFallbackEdgeByName('subsection', r.subsection, 'position', r.position);
    });
  }
  function uniqueEdges(edges) {
    const seen = new Set;
    return (edges || []).filter(e => {
      const k = e.fromType + ':' + e.fromId + '>' + e.toType + ':' + e.toId;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  function findByKey(type, id) {
    const k = nk(type, id);
    if (S.fastNode) {
      const n = S.fastNode.get(k);
      if (n !== undefined) return n;
    }
    return (S.flat[type] || []).find(n => n.id === id) || null;
  }
  function rebuildFastIndex() {
    const byFrom = new Map, byTo = new Map, nodeMap = new Map;
    (S.edges || []).forEach(e => {
      const fk = nk(e.fromType, e.fromId), tk = nk(e.toType, e.toId);
      if (!byFrom.has(fk)) byFrom.set(fk, []);
      byFrom.get(fk).push(e);
      if (!byTo.has(tk)) byTo.set(tk, []);
      byTo.get(tk).push(e);
    });
    TYPES.forEach(type => {
      (S.flat[type] || []).forEach(n => {
        nodeMap.set(nk(n.type, n.id), n);
      });
    });
    S.fastByFrom = byFrom;
    S.fastByTo = byTo;
    S.fastNode = nodeMap;
  }
  function childEdgesOf(node) {
    return S.fastByFrom && S.fastByFrom.get(nk(node.type, node.id)) || S.edges.filter(e => e.fromType === node.type && e.fromId === node.id);
  }
  function parentEdgeOf(node) {
    if (S.fastByTo) {
      const arr = S.fastByTo.get(nk(node.type, node.id));
      return arr && arr[0];
    }
    return S.edges.find(e => e.toType === node.type && e.toId === node.id);
  }
  function parentEdgesOfKey(key) {
    return S.fastByTo && S.fastByTo.get(key) || S.edges.filter(e => nk(e.toType, e.toId) === key);
  }
  async function resolveLookupFields() {
    const keys = Object.keys(CONFIG.relationships).filter(k => !CONFIG.relationships[k].bridgeEntity);
    const vals = await Promise.all(keys.map(key => {
      const rel = CONFIG.relationships[key];
      return rel.lookupField || getLookupField(CONFIG.tables[rel.child].entityName, CONFIG.tables[rel.parent].entityName, rel.preferSchema);
    }));
    keys.forEach((key, i) => {
      S.lookupFields[key] = vals[i];
    });
  }
  function rtLean(row) {
    const out = {};
    for (const k in row) {
      if (k.indexOf('@Microsoft.Dynamics.CRM.') === -1) out[k] = row[k];
    }
    return out;
  }
  async function readTable(type, lookupFields, plainFields, onProgress) {
    const table = CONFIG.tables[type];
    try {
      const meta = await getEntityMeta(table.entityName);
      const idCol = meta.PrimaryIdAttribute;
      const nameField = table.nameField || meta.PrimaryNameAttribute;
      const lookups = (lookupFields || []).filter(Boolean);
      const plains = (plainFields || []).filter(Boolean);
      let cols = [ idCol ];
      if (nameField) cols.push(nameField);
      const pickField = table.pickNameField && table.pickNameField !== nameField ? table.pickNameField : '';
      if (pickField) cols.push(pickField);
      lookups.forEach(f => {
        if (cols.indexOf(f) === -1) cols.push(f);
      });
      plains.forEach(f => {
        if (cols.indexOf(f) === -1) cols.push(f);
      });
      let result;
      try {
        result = await retrieveMultiple(table.entityName, '?$select=' + cols.join(',') + '&$top=50000', onProgress);
      } catch (e) {
        cols = [ idCol ];
        lookups.forEach(f => {
          if (cols.indexOf(f) === -1) cols.push(f);
        });
        plains.forEach(f => {
          if (cols.indexOf(f) === -1) cols.push(f);
        });
        result = await retrieveMultiple(table.entityName, '?$select=' + cols.join(',') + '&$top=50000', onProgress);
      }
      const rows = (result.entities || []).map(row => {
        let name = '(blank)';
        if (nameField && row[nameField] && row[nameField].trim()) {
          name = row[nameField];
        } else if (table.nameField && row[table.nameField] && row[table.nameField].trim()) {
          name = row[table.nameField];
        } else if (row[nameField]) {
          name = String(row[nameField]);
        } else if (meta.PrimaryNameAttribute && row[meta.PrimaryNameAttribute]) {
          name = row[meta.PrimaryNameAttribute];
        }
        const node = {
          id: nid(row[idCol]),
          name: name,
          type: type,
          typeLabel: table.typeLabel,
          raw: rtLean(row)
        };
        lookups.forEach(f => {
          node[f] = nid(row[f]);
        });
        if (pickField && row[pickField] && String(row[pickField]).trim()) node.pickName = String(row[pickField]);
        node.raw.source = 'Dataverse';
        return node;
      });
      const visible = table.hideBlankNames ? rows.filter(n => n.name.trim() && n.name !== '(blank)') : rows;
      if (visible.length !== rows.length) console.info(table.typeLabel + ': ' + (rows.length - visible.length) + ' of ' + rows.length + ' record(s) have no value in "' + nameField + '" and are hidden from lists and trees.');
      S.connectionStatus[type] = {
        table: table.entityName,
        loaded: true,
        count: visible.length,
        live: true
      };
      return visible;
    } catch (e) {
      console.info('Dataverse table unavailable for ' + type + ' (' + table.entityName + '):', e.message || e);
      S.connectionStatus[type] = {
        table: table.entityName,
        loaded: false,
        count: 0,
        live: false,
        error: e.message || String(e)
      };
      return [];
    }
  }
  async function getLookupField(childEntity, parentEntity, preferSchema) {
    const ck = childEntity + '|' + parentEntity + '|' + (preferSchema || '');
    if (rmc[ck] !== undefined) return rmc[ck];
    try {
      const url = clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + childEntity + '\')?$select=LogicalName&$expand=ManyToOneRelationships($select=ReferencingAttribute,ReferencedEntity,SchemaName)';
      const r = await fetchMeta(url);
      let rels = (r.ManyToOneRelationships || []).filter(rel => (rel.ReferencedEntity || '').toLowerCase() === parentEntity.toLowerCase());
      if (!rels.length) {
        rmc[ck] = null;
        return null;
      }
      if (preferSchema) {
        const p = rels.find(rel => (rel.SchemaName || '').toLowerCase() === preferSchema.toLowerCase());
        if (p) rels = [ p ];
      }
      const field = '_' + rels[0].ReferencingAttribute + '_value';
      rmc[ck] = field;
      return field;
    } catch (e) {
      rmc[ck] = null;
      return null;
    }
  }
  const nmc = {};
  async function getLookupNavigation(childEntity, parentEntity, preferSchema) {
    const ck = childEntity + '|' + parentEntity + '|' + (preferSchema || '');
    if (nmc[ck] !== undefined) return nmc[ck];
    try {
      const url = clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + childEntity + '\')?$select=LogicalName&$expand=ManyToOneRelationships($select=ReferencingAttribute,ReferencedEntity,SchemaName,ReferencingEntityNavigationPropertyName)';
      const r = await fetchMeta(url);
      let rels = (r.ManyToOneRelationships || []).filter(rel => (rel.ReferencedEntity || '').toLowerCase() === parentEntity.toLowerCase());
      if (!rels.length) {
        nmc[ck] = null;
        return null;
      }
      if (preferSchema) {
        const p = rels.find(rel => (rel.SchemaName || '').toLowerCase() === preferSchema.toLowerCase());
        if (p) rels = [ p ];
      }
      const targetMeta = await getEntityMeta(parentEntity);
      const info = {
        navigation: rels[0].ReferencingEntityNavigationPropertyName,
        targetSet: targetMeta.EntitySetName,
        attribute: rels[0].ReferencingAttribute
      };
      nmc[ck] = info;
      return info;
    } catch (e) {
      nmc[ck] = null;
      return null;
    }
  }
  async function getLookupNavigationByAttribute(childEntity, attribute) {
    if (!attribute) return null;
    try {
      const info = await govLookupInfo(childEntity, attribute);
      return {
        navigation: info.navigation,
        targetSet: info.targetSet,
        attribute: attribute
      };
    } catch (e) {
      return null;
    }
  }
  async function runLimited(jobs, limit) {
    const out = {};
    let next = 0;
    async function worker() {
      while (next < jobs.length) {
        const j = jobs[next++];
        out[j[0]] = await j[1]();
      }
    }
    await Promise.all(Array.from({
      length: Math.min(limit, jobs.length)
    }, worker));
    return out;
  }
  async function loadUser() {
    try {
      const xrm = getXrm();
      if (!xrm) {
        setText('currentUserName', 'XRM Not Available');
        return;
      }
      const ctx = xrm.Utility.getGlobalContext();
      const uid = nid(ctx.userSettings.userId);
      const u = await xrm.WebApi.retrieveRecord('systemuser', uid, '?$select=fullname,internalemailaddress,domainname,title,jobtitle&$expand=businessunitid($select=name)');
      GS.currentUserEmail = String(u.internalemailaddress || '').trim().toLowerCase();
      const name = u.fullname || ctx.userSettings.userName || 'User';
      const jt = u.jobtitle || u.title || '–';
      setText('currentUserName', name);
      setText('userAvatar', initials(name));
      setText('currentUserRole', jt);
      setText('detailFullName', name);
      if (S.viewMode === 'governance') renderGovernance();
      setText('detailJobTitle', jt);
      setText('detailEmail', u.internalemailaddress || '–');
      setText('detailDomain', u.domainname || '–');
      setText('detailBusinessUnit', u.businessunitid && u.businessunitid.name || '–');
    } catch (e) {
      try {
        const xrm = getXrm();
        const ctx = xrm.Utility.getGlobalContext();
        const name = ctx.userSettings.userName || 'User';
        setText('currentUserName', name);
        setText('userAvatar', initials(name));
      } catch (_) {}
    }
  }
  function showMsg(text, type, spin) {
    const p = document.getElementById('msgPanel');
    p.innerHTML = (spin ? '<div class="spin"></div>' : '') + '<span>' + esc(text) + '</span>';
    p.className = 'msg vis ' + (type || 'info');
  }
  function hideMsg() {
    document.getElementById('msgPanel').className = 'msg';
  }
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '–';
  }
  function nk(type, id) {
    return type + ':' + nid(id);
  }
  function initials(name) {
    return (name || 'User').split(/\s+/).filter(Boolean).map(p => p.charAt(0)).join('').substring(0, 2).toUpperCase();
  }
  function hlSearch(text) {
    const safe = esc(text);
    if (!S.search) return safe;
    const e = S.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp('(' + e + ')', 'ig'), '<mark>$1</mark>');
  }
  window.addEventListener('resize', function() {
    if (S.viewMode === 'orgTree' || S.viewMode === 'clinicalTree' || S.viewMode === 'commercialTree') requestAnimationFrame(() => {
      const nodeEls = {};
      renderTree();
    });
  });
  const GS = {
    filter: 'all',
    selectedId: null,
    seq: 6,
    pendingFiles: [],
    live: false,
    entityName: null,
    liveError: '',
    formMode: null,
    currentUserEmail: '',
    requests: [],
    editingRequestId: null
  };
  function govNewestFirst(a, b) {
    return (b.submittedAt || b.submittedDate || '').localeCompare(a.submittedAt || a.submittedDate || '');
  }
  function govDateValue(row, fields) {
    const v = govFirst(row, fields, '');
    return v ? String(v).slice(0, 10) : '';
  }
  function govDefaultHistory(r) {
    const h = [];
    if (r.submittedDate) h.push({
      label: 'Submitted by Requester',
      by: r.requestedBy || 'Requester',
      date: r.submittedDate,
      note: 'Loaded from Dataverse.'
    });
    if (r.status && r.status.indexOf('Pending') === 0) h.push({
      label: r.status,
      by: 'System',
      date: r.submittedDate || (new Date).toISOString().slice(0, 10),
      note: 'Awaiting approval.'
    }); else if (r.status) h.push({
      label: r.status,
      by: r.approver || 'Governance Team',
      date: r.submittedDate || (new Date).toISOString().slice(0, 10),
      note: ''
    });
    return h;
  }
  async function discoverGovernanceRequestEntity() {
    const candidates = CONFIG.governance && CONFIG.governance.requestEntities || [];
    for (const entityName of candidates) {
      try {
        const meta = await getEntityMeta(entityName);
        return {
          entityName: entityName,
          meta: meta
        };
      } catch (e) {}
    }
    return null;
  }
  function govFormatted(row, field) {
    return row[field + '@OData.Community.Display.V1.FormattedValue'];
  }
  function mapGovernanceRow(row, entityName, meta) {
    const f = CONFIG.governance && CONFIG.governance.fields || {};
    const idCol = meta && meta.PrimaryIdAttribute;
    const nameCol = meta && meta.PrimaryNameAttribute;
    const primaryId = idCol ? row[idCol] : '';
    const title = govFirst(row, [ f.title, nameCol ], 'Untitled request');
    const status = govFormatted(row, f.status) || govFirst(row, [ f.status ], 'Pending EA Review');
    const implementationStatus = govFormatted(row, f.implementationStatus) || govFirst(row, [ f.implementationStatus ], 'Not Implemented');
    const requestId = govFirst(row, [ f.requestId, nameCol ], primaryId ? 'TCR-' + String(primaryId).slice(0, 6).toUpperCase() : 'TCR-LIVE');
    const submitted = govDateValue(row, [ 'createdon' ]);
    const req = {
      id: requestId,
      dvId: primaryId,
      dvEntity: entityName,
      live: true,
      type: govFormatted(row, f.type) || govFirst(row, [ f.type ], 'Change Request'),
      module: '',
      table: govFormatted(row, f.table) || govFirst(row, [ f.table ], '–'),
      title: title,
      reason: govFirst(row, [ f.reason ], '–'),
      technical: govFirst(row, [ f.technical ], '–'),
      impact: '',
      priority: '',
      requestedBy: govFirst(row, [ '_' + f.requestedBy + '_value@OData.Community.Display.V1.FormattedValue', '_createdby_value@OData.Community.Display.V1.FormattedValue' ], '–'),
      requestingDepartment: govFirst(row, [ '_' + f.requestingDepartment + '_value@OData.Community.Display.V1.FormattedValue' ], '–'),
      reviewRoute: govFormatted(row, f.reviewRoute) || govFirst(row, [ f.reviewRoute ], ''),
      approver: govFormatted(row, f.reviewRoute) || govFirst(row, [ f.reviewRoute ], 'Enterprise Architecture'),
      status: status,
      implementationStatus: implementationStatus,
      reviewerComments: govFirst(row, [ f.reviewerComments ], ''),
      submittedDate: submitted,
      submittedAt: String(govFirst(row, [ 'createdon' ], '') || ''),
      expectedDate: '',
      history: [],
      comments: [],
      raw: row
    };
    if (req.reviewerComments) req.comments.push({
      by: 'Reviewer',
      date: submitted,
      text: req.reviewerComments
    });
    req.history = govDefaultHistory(req);
    return req;
  }
  async function loadGovernanceData() {
    GS.live = false;
    GS.liveError = '';
    GS.entityName = null;
    const found = await discoverGovernanceRequestEntity();
    if (!found) {
      GS.liveError = 'Governance request Dataverse table was not found; showing proposal sample data.';
      return false;
    }
    try {
      let res;
      try {
        res = await retrieveMultiple(found.entityName, '?$top=5000&$orderby=createdon desc');
      } catch (e) {
        res = await retrieveMultiple(found.entityName, '?$top=5000');
      }
      GS.requests = (res.entities || []).map(r => mapGovernanceRow(r, found.entityName, found.meta));
      GS.live = true;
      GS.entityName = found.entityName;
      GS.seq = GS.requests.length + 1;
      govRunAutoImplementation();
      govStartAutoImplementPolling();
      return true;
    } catch (e) {
      GS.liveError = e.message || String(e);
      return false;
    }
  }
  async function govFetchSupportingDocumentBlob(entityName, rowId) {
    const cfg = CONFIG.governance, f = cfg.fields;
    if (!f.supportingDocument) throw new Error('No supporting document field is configured.');
    const meta = await getEntityMeta(entityName);
    const url = clientUrl() + '/api/data/v9.2/' + meta.EntitySetName + '(' + rowId + ')/' + f.supportingDocument + '/$value';
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/octet-stream',
        'OData-MaxVersion': '4.0',
        'OData-Version': '4.0'
      }
    });
    if (response.status === 404) throw new Error('No supporting document is stored on this record.');
    if (!response.ok) throw new Error('Supporting document download failed (' + response.status + ').');
    const fileName = decodeURIComponent(response.headers.get('x-ms-file-name') || 'supporting-document');
    const blob = await response.blob();
    return {
      blob: blob,
      fileName: fileName
    };
  }
  async function govDownloadSupportingDocument(entityName, rowId, btn) {
    const originalLabel = btn ? btn.textContent : '';
    try {
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Downloading…';
      }
      const {blob: blob, fileName: fileName} = await govFetchSupportingDocumentBlob(entityName, rowId);
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1e4);
    } catch (e) {
      console.warn('Supporting document download failed', e);
      govToast('Couldn\'t download the attachment (“' + (e && e.message || String(e)) + '”).');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = originalLabel || 'Download';
      }
    }
  }
  const govMaxLenCache = {};
  async function govColumnMaxLength(entity, attribute) {
    const key = entity + '|' + attribute;
    if (govMaxLenCache[key]) return govMaxLenCache[key];
    for (const kind of [ 'StringAttributeMetadata', 'MemoAttributeMetadata' ]) {
      try {
        const d = await fetchJson(clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + entity + '\')/Attributes(LogicalName=\'' + attribute + '\')/Microsoft.Dynamics.CRM.' + kind + '?$select=MaxLength');
        if (d && d.MaxLength > 0) {
          govMaxLenCache[key] = d.MaxLength;
          return d.MaxLength;
        }
      } catch (e) {}
    }
    return null;
  }
  function govFitToLength(text, max) {
    if (!max || text.length <= max) return text;
    const lines = text.split('\n');
    while (lines.length > 1 && lines.join('\n').length > max) lines.shift();
    let out = lines.join('\n');
    if (out.length > max) out = out.slice(0, max - 1) + '…';
    return out;
  }
  async function govFitReviewerComments(entity, merged) {
    const max = await govColumnMaxLength(entity, CONFIG.governance.fields.reviewerComments);
    const fitted = govFitToLength(merged, max);
    if (fitted !== merged) console.warn('tax_reviewercomments allows only ' + max + ' characters, so older review notes were trimmed. Increase the column\'s maximum length in Dataverse to keep the full trail.');
    return fitted;
  }
  async function govUpdateLiveStatus(r, status, implementationStatus, reviewRouteLabel, reviewerCommentNote) {
    if (!r.live || !r.dvEntity || !r.dvId) return false;
    const cfg = CONFIG.governance, f = cfg.fields;
    const payload = {};
    if (status) payload[f.status] = await govChoiceValue(r.dvEntity, f.status, status);
    if (implementationStatus) payload[f.implementationStatus] = await govChoiceValue(r.dvEntity, f.implementationStatus, implementationStatus);
    if (reviewRouteLabel) payload[f.reviewRoute] = await govChoiceValue(r.dvEntity, f.reviewRoute, reviewRouteLabel);
    let mergedComments = null;
    if (reviewerCommentNote) {
      mergedComments = await govFitReviewerComments(r.dvEntity, r.reviewerComments ? r.reviewerComments + '\n' + reviewerCommentNote : reviewerCommentNote);
      payload[f.reviewerComments] = mergedComments;
    }
    if (!Object.keys(payload).length) return false;
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    await xrm.WebApi.updateRecord(r.dvEntity, r.dvId, payload);
    if (mergedComments !== null) r.reviewerComments = mergedComments;
    return true;
  }
  function govCanImplementRequest(r) {
    const k = r && govResolveTypeKey(r.table);
    if (k === 'account' || k === 'subAccount' || r && r.table === 'Branch') return govIsEAReviewer();
    const allowed = (CONFIG.governance && CONFIG.governance.implementationAllowedEmails || []).map(e => String(e).toLowerCase());
    return !!GS.currentUserEmail && allowed.includes(GS.currentUserEmail);
  }
  function govCanMarkImplemented(r) {
    return !!(r && r.live && r.dvEntity && r.dvId && r.status === 'Approved' && r.implementationStatus === 'Not Implemented' && govCanImplementRequest(r));
  }
  function govUserInEmailList(list) {
    const allowed = (list || []).map(e => String(e).toLowerCase());
    return !!GS.currentUserEmail && allowed.includes(GS.currentUserEmail);
  }
  function govIsEAReviewer() {
    return govUserInEmailList(CONFIG.governance && CONFIG.governance.eaReviewerEmails);
  }
  function govIsFinalReviewer() {
    const list = CONFIG.governance && CONFIG.governance.finalReviewerEmails;
    return list && list.length ? govUserInEmailList(list) : govIsEAReviewer();
  }
  function govIsStakeholderReviewer(routeLabel) {
    const lists = CONFIG.governance && CONFIG.governance.stakeholderReviewerEmails || {};
    const L = CONFIG.governance.labels.reviewRoute;
    let list = null;
    if (routeLabel === L.btHr) list = lists.btHr; else if (routeLabel === L.clinicalGovernance) list = lists.clinicalGovernance;
    return govUserInEmailList(list);
  }
  function govCanActOnRequest(r) {
    if (!r || !r.live || !r.dvEntity || !r.dvId) return {
      can: false
    };
    const labels = CONFIG.governance.labels.requestStatus;
    if (r.status === labels.pendingEA && govIsEAReviewer()) return {
      can: true,
      role: 'ea',
      stage: 'pendingEA'
    };
    if (r.status === labels.pendingFinalReview && govIsFinalReviewer()) return {
      can: true,
      role: 'final',
      stage: 'pendingFinalReview'
    };
    if (r.status === labels.pendingBtHr || r.status === labels.pendingClinicalGov) {
      const L = CONFIG.governance.labels.reviewRoute;
      const route = r.status === labels.pendingBtHr ? L.btHr : L.clinicalGovernance;
      if (govIsEAReviewer()) return {
        can: true,
        role: 'ea',
        stage: 'pendingStakeholder',
        route: route
      };
      if (govIsStakeholderReviewer(route)) return {
        can: true,
        role: 'stakeholder',
        stage: 'pendingStakeholder',
        route: route
      };
    }
    return {
      can: false
    };
  }
  function govPromptCommentDialog(promptText, required) {
    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.className = 'gov-modal-overlay open';
      overlay.style.zIndex = '300';
      overlay.innerHTML = '<div class="gov-modal" style="width:420px">' + '<div class="gov-modal-head"><h3>' + esc(promptText) + '</h3><button class="gm-close" type="button">×</button></div>' + '<div class="gov-modal-body"><textarea id="govPromptTextarea" style="width:100%;min-height:80px;border:1px solid var(--border);border-radius:var(--r-sm);padding:8px;font-family:inherit;font-size:12px;outline:none;" placeholder="' + (required ? 'Required — enter a comment' : 'Optional comment') + '"></textarea></div>' + '<div class="gov-modal-foot"><button class="btn" id="govPromptCancel" type="button">Cancel</button><button class="btn btn-primary" id="govPromptOk" type="button">OK</button></div>' + '</div>';
      document.body.appendChild(overlay);
      const ta = overlay.querySelector('#govPromptTextarea');
      ta.focus();
      const cleanup = result => {
        overlay.remove();
        resolve(result);
      };
      overlay.querySelector('.gm-close').addEventListener('click', () => cleanup(null));
      overlay.querySelector('#govPromptCancel').addEventListener('click', () => cleanup(null));
      overlay.addEventListener('click', e => {
        if (e.target === overlay) cleanup(null);
      });
      overlay.querySelector('#govPromptOk').addEventListener('click', () => {
        const text = (ta.value || '').trim();
        if (required && !text) {
          govToast('A comment is required for this action.');
          return;
        }
        cleanup(text);
      });
      overlay.addEventListener('keydown', e => {
        if (e.key === 'Escape') cleanup(null);
      });
    });
  }
  async function govPromptComment(promptText, required) {
    const text = await govPromptCommentDialog(promptText, required);
    if (text === null) return null;
    if (required && !text) return undefined;
    return text;
  }
  async function govAppendReviewerComment(r, note) {
    if (!r.live || !r.dvEntity || !r.dvId) return false;
    const f = CONFIG.governance.fields;
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    const merged = await govFitReviewerComments(r.dvEntity, r.reviewerComments ? r.reviewerComments + '\n' + note : note);
    const payload = {};
    payload[f.reviewerComments] = merged;
    await xrm.WebApi.updateRecord(r.dvEntity, r.dvId, payload);
    r.reviewerComments = merged;
    return true;
  }
  async function govConfirmImplementation() {
    const message = 'Are you sure this taxonomy request has been fully implemented?\n\nThis action will notify the technical teams.';
    const xrm = getXrm();
    if (xrm && xrm.Navigation && xrm.Navigation.openConfirmDialog) {
      const result = await xrm.Navigation.openConfirmDialog({
        text: message,
        title: 'Mark as Implemented',
        confirmButtonLabel: 'Yes',
        cancelButtonLabel: 'Cancel'
      });
      return result.confirmed;
    }
    return window.confirm(message);
  }
  async function govMarkImplemented(id) {
    const r = GS.requests.find(x => x.id === id);
    if (!govCanMarkImplemented(r)) {
      govToast('You do not have permission to mark this request as implemented.');
      return;
    }
    if (!await govConfirmImplementation()) return;
    try {
      await govUpdateLiveStatus(r, null, CONFIG.governance.labels.implementationStatus.implemented);
      await loadGovernanceData();
      try {
        await loadOrgTaxonomyData();
        if (S.viewMode === 'orgTree' || S.viewMode === 'clinicalTree' || S.viewMode === 'commercialTree' || S.viewMode === 'newErd') govDispatchCurrentView();
      } catch (e) {
        console.warn('Post-implementation taxonomy refresh failed', e);
      }
      openGovDrawer(id);
      govToast('Request marked as Implemented successfully. Technical notification workflow will start automatically.');
    } catch (e) {
      console.error('Unable to mark taxonomy request as implemented', e);
      govToast('Unable to mark the request as implemented. Please try again.');
    }
  }
  const GOV_AUTO = {
    running: new Set,
    done: new Set,
    pollTimer: null,
    polling: false,
    runPromise: null
  };
  const AUTO_TAG = {
    claim: 'AUTO-IMPLEMENTING',
    fail: 'AUTO-IMPLEMENTATION FAILED',
    skip: 'AUTO-IMPLEMENTATION SKIPPED',
    reset: 'AUTO-IMPLEMENTATION RESET'
  };
  function govAutoMarker(comments) {
    const c = String(comments || '');
    let last = '', at = -1;
    Object.keys(AUTO_TAG).forEach(k => {
      const i = c.lastIndexOf(AUTO_TAG[k]);
      if (i > at) {
        at = i;
        last = k;
      }
    });
    return last;
  }
  const govAutoBlocked = comments => [ 'claim', 'fail', 'skip' ].indexOf(govAutoMarker(comments)) > -1;
  function govCanRunAutoImplementation() {
    const allowed = (CONFIG.governance && CONFIG.governance.implementationAllowedEmails || []).map(e => String(e).toLowerCase());
    return govIsEAReviewer() || !!GS.currentUserEmail && allowed.includes(GS.currentUserEmail);
  }
  async function govRequestUrl(r) {
    const meta = await getEntityMeta(r.dvEntity);
    return clientUrl() + '/api/data/v9.2/' + meta.EntitySetName + '(' + String(r.dvId).replace(/[{}]/g, '') + ')';
  }
  const GOV_JSON_HDR = {
    Accept: 'application/json',
    'OData-Version': '4.0',
    'OData-MaxVersion': '4.0'
  };
  async function govClaimForAutoImplementation(r) {
    const f = CONFIG.governance.fields, url = await govRequestUrl(r);
    const cur = await fetch(url + '?$select=' + [ f.status, f.implementationStatus, f.reviewerComments ].join(','), {
      credentials: 'same-origin',
      headers: GOV_JSON_HDR
    });
    if (!cur.ok) throw new Error('Could not re-read the request before implementing it (HTTP ' + cur.status + ').');
    const row = await cur.json(), comments = row[f.reviewerComments] || '';
    const notImpl = await govChoiceValue(r.dvEntity, f.implementationStatus, CONFIG.governance.labels.implementationStatus.notImplemented);
    if (Number(row[f.status]) !== Number(CONFIG.governance.choiceValues.requestStatus.approved)) return false;
    if (row[f.implementationStatus] != null && Number(row[f.implementationStatus]) !== Number(notImpl)) return false;
    if (govAutoBlocked(comments)) {
      r.reviewerComments = comments;
      return false;
    }
    const note = AUTO_TAG.claim + ' — started by ' + govCurrentUser() + ' at ' + (new Date).toISOString() + ' (by System)';
    const merged = await govFitReviewerComments(r.dvEntity, comments ? comments + '\n' + note : note);
    const body = {};
    body[f.reviewerComments] = merged;
    const p = await fetch(url, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: Object.assign({
        'Content-Type': 'application/json',
        'If-Match': row['@odata.etag']
      }, GOV_JSON_HDR),
      body: JSON.stringify(body)
    });
    if (p.status === 412) return false;
    if (!p.ok) throw new Error('Could not claim the request for auto-implementation (HTTP ' + p.status + ').');
    r.reviewerComments = merged;
    return true;
  }
  function govRequiredParentRelationships(type) {
    return Object.keys(CONFIG.relationships).map(k => CONFIG.relationships[k]).filter(rel => rel.child === type && !rel.optionalLink);
  }
  function govParentRelationshipsToBind(type) {
    return Object.keys(CONFIG.relationships).map(k => CONFIG.relationships[k]).filter(rel => rel.child === type && (!rel.optionalLink || rel.bindIfSet));
  }
  async function govBuildAutoCreatePayload(type, r) {
    const table = CONFIG.tables[type];
    if (!table) return {
      error: 'Entity type "' + type + '" is not a Dataverse-backed org table; skipping auto-create.'
    };
    const cfg = CONFIG.governance, f = cfg.fields, raw = r.raw || {};
    const meta = await getEntityMeta(table.entityName);
    const nameField = table.nameField || meta.PrimaryNameAttribute;
    const storedName = f.entityName ? govFirst(raw, [ f.entityName ], '') : '';
    const title = govFirst(raw, [ f.title ], r.title || '');
    const titleMatch = String(title).match(/^Add\s+[^:]+:\s*(.+)$/i);
    const entityNameVal = storedName || titleMatch && titleMatch[1].trim() || '';
    if (!nameField || !entityNameVal) return {
      error: 'No name value/field available for the new ' + LABELS[type] + ' record.'
    };
    const payload = {};
    payload[nameField] = entityNameVal;
    if (type === 'specialty') {
      const ids = await retrieveMultiple(table.entityName, '?$select=' + table.codeField + '&$filter=' + table.codeField + ' ne null&$top=5000');
      const max = (ids.entities || []).reduce((m, x) => {
        const n = parseInt(String(x[table.codeField] || '').trim(), 10);
        return isNaN(n) ? m : Math.max(m, n);
      }, 0);
      payload[table.codeField] = String(max + 1);
    } else if (table.codeField && type !== 'subspecialty') {
      const storedCode = govFirst(raw, [ f.entityCode ], '').trim();
      const codeVal = storedCode || (type === 'account' || type === 'subAccount' ? '' : govGenerateEntityCode(entityNameVal));
      if (codeVal) payload[table.codeField] = codeVal;
    }
    const required = govParentRelationshipsToBind(type);
    const missing = [], bridges = [];
    const isMultiClinicalParent = GOV_MULTI_CLINICAL_PARENT_TYPES.includes(type);
    const selectedClinicalParent = isMultiClinicalParent ? govSelectedParentFromRequest(type, raw) : null;
    if (isMultiClinicalParent && selectedClinicalParent) {
      const parentTable = CONFIG.tables[selectedClinicalParent.type];
      if (parentTable) await govAssertLookupTarget({
        targetEntity: parentTable.entityName
      }, selectedClinicalParent.id, 'selected ' + (LABELS[selectedClinicalParent.type] || selectedClinicalParent.type));
    }
    let sectionCategoryIdFromParentOption = null;
    if (type === 'section') {
      const catParentId = govParentIdFromRequest(raw, 'functionCategory');
      if (catParentId) {
        const fnEdge = (S.edges || []).find(e => e.fromType === 'function' && e.toType === 'functionCategory' && e.toId === nid(catParentId));
        if (fnEdge) {
          sectionCategoryIdFromParentOption = nid(catParentId);
        }
      }
    }
    let subsectionSectionIdFromParentOption = null;
    if (type === 'subsection') {
      const fnParentId = govParentIdFromRequest(raw, 'function');
      const catParentId = govParentIdFromRequest(raw, 'functionCategory');
      if (catParentId) {
        const secEdge = (S.edges || []).find(e => e.fromType === 'functionCategory' && e.toType === 'section' && e.fromId === nid(catParentId));
        if (secEdge) subsectionSectionIdFromParentOption = secEdge.toId;
      }
      if (!subsectionSectionIdFromParentOption && fnParentId) {
        const secEdge = (S.edges || []).find(e => e.fromType === 'function' && e.toType === 'section' && e.fromId === nid(fnParentId));
        if (secEdge) subsectionSectionIdFromParentOption = secEdge.toId;
      }
    }
    const selectedPositionParent = type === 'position' ? govSelectedParentFromRequest(type, raw) : null;
    const derivedPositionDepartment = selectedPositionParent ? govFindAncestorId(findByKey(selectedPositionParent.type, nid(selectedPositionParent.id)), 'department') : null;
    for (const rel of required) {
      let parentId = isMultiClinicalParent ? selectedClinicalParent && selectedClinicalParent.type === rel.parent ? selectedClinicalParent.id : null : govParentIdFromRequest(raw, rel.parent);
      if (!parentId && type === 'section' && rel.parent === 'function' && sectionCategoryIdFromParentOption) {
        const fnEdge = (S.edges || []).find(e => e.fromType === 'function' && e.toType === 'functionCategory' && e.toId === sectionCategoryIdFromParentOption);
        if (fnEdge) parentId = fnEdge.fromId;
      }
      if (!parentId && type === 'subsection' && rel.parent === 'section' && subsectionSectionIdFromParentOption) {
        parentId = subsectionSectionIdFromParentOption;
      }
      if (!parentId && type === 'position' && rel.parent === 'department' && derivedPositionDepartment) {
        parentId = derivedPositionDepartment;
      }
      if (!parentId && rel.optionalLink) continue;
      if (!parentId) {
        if (!isMultiClinicalParent) {
          if (type === 'section' && rel.parent === 'function' && govParentIdFromRequest(raw, 'functionCategory')) {
            missing.push('Function (the selected Function Category isn\'t linked to a Function yet)');
          } else if (type === 'subsection' && rel.parent === 'section' && (govParentIdFromRequest(raw, 'function') || govParentIdFromRequest(raw, 'functionCategory'))) {
            missing.push('Section (the selected Function/Function Category isn\'t linked to a Section yet)');
          } else {
            missing.push(LABELS[rel.parent] || rel.parent);
          }
        }
        continue;
      }
      if (rel.bridgeEntity) {
        const bridgeEntry = {
          definition: rel,
          parentId: parentId
        };
        if (type === 'section' && rel.functionCategoryAttribute) {
          let catId = sectionCategoryIdFromParentOption;
          if (!catId) {
            const categoryVal = govFirst(raw, [ f.functionCategory ], '').trim();
            if (categoryVal) {
              const catMatch = (S.flat.functionCategory || []).find(fc => (fc.name || '').trim().toLowerCase() === categoryVal.toLowerCase());
              if (catMatch) catId = catMatch.id;
            }
          }
          if (catId) bridgeEntry.extraLookups = [ {
            attribute: rel.functionCategoryAttribute,
            targetType: 'functionCategory',
            id: catId
          } ];
        }
        if (type === 'subsection' && rel.functionCategoryAttribute) {
          const extra = [];
          const fnEdge = (S.edges || []).find(e => e.fromType === 'function' && e.toType === 'section' && e.toId === parentId);
          if (fnEdge) extra.push({
            attribute: 'tax_function_id',
            targetType: 'function',
            id: fnEdge.fromId
          });
          const catEdge = (S.edges || []).find(e => e.fromType === 'functionCategory' && e.toType === 'section' && e.toId === parentId);
          if (catEdge) extra.push({
            attribute: rel.functionCategoryAttribute,
            targetType: 'functionCategory',
            id: catEdge.fromId
          });
          if (extra.length) bridgeEntry.extraLookups = extra;
        }
        if (type === 'businessUnit') {
          const extra = [];
          const regionId = raw['_' + f.businessUnitRegion + '_value'];
          if (regionId) extra.push({
            attribute: 'tax_companyregion',
            targetType: 'companyRegion',
            id: String(regionId).replace(/[{}]/g, '')
          });
          if (extra.length) bridgeEntry.extraLookups = extra;
        }
        bridges.push(bridgeEntry);
        continue;
      }
      const nav = rel.lookupAttribute ? await getLookupNavigationByAttribute(table.entityName, rel.lookupAttribute) : await getLookupNavigation(table.entityName, CONFIG.tables[rel.parent].entityName, rel.preferSchema);
      if (!nav || !nav.navigation) {
        missing.push(LABELS[rel.parent] || rel.parent);
        continue;
      }
      payload[nav.navigation + '@odata.bind'] = '/' + nav.targetSet + '(' + parentId + ')';
    }
    if (type === 'businessUnit') {
      const parentBuId = raw._tax_businessunit_value;
      if (parentBuId) {
        const info = await govLookupInfo(table.entityName, 'parentbusinessunitid');
        await govAssertLookupTarget(info, parentBuId, 'selected Parent Business Unit');
        payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(parentBuId).replace(/[{}]/g, '') + ')';
      }
    }
    if (type === 'specialty' || type === 'subspecialty') {
      const arabicVal = f.arabicName ? govFirst(raw, [ f.arabicName ], '').trim() : '';
      if (arabicVal) payload[type === 'specialty' ? 'crm_arabicname' : 'crm_arabicsubspecialty'] = arabicVal;
    }
    if (type === 'specialty') {
      const regionVal = f.specialtyRegion ? govFirst(raw, [ f.specialtyRegion ], '').trim() : '';
      if (regionVal) {
        try {
          payload.ext_region = await govChoiceValue(table.entityName, 'ext_region', regionVal);
        } catch (e) {
          console.warn('Auto-Implementation: Region "' + regionVal + '" is no longer a valid choice - Specialty will be created without it. ' + e.message);
        }
      }
      const buNames = (f.specialtyBusinessUnits ? govFirst(raw, [ f.specialtyBusinessUnits ], '') : '').split(',').map(s => s.trim()).filter(Boolean);
      if (buNames.length) {
        payload.svc_butxt = buNames.join(', ');
        if (buNames.length === 1) {
          const bu = (S.flat.businessUnit || []).find(b => (b.name || '').trim().toLowerCase() === buNames[0].toLowerCase());
          if (bu) {
            try {
              const info = await govLookupInfo(table.entityName, 'crm_businessunit');
              payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(bu.id).replace(/[{}]/g, '') + ')';
            } catch (e) {
              console.warn('Auto-Implementation: could not set the Specialty\'s Business Unit - ' + e.message);
            }
          } else console.warn('Auto-Implementation: Business Unit "' + buNames[0] + '" was not found - only BUtxt is set.');
        }
      }
    }
    if (type === 'specialization') {
      const selectedParent = govSelectedParentFromRequest(type, raw);
      if (selectedParent) bridges.push({
        kind: 'entitySpecialization',
        parentType: selectedParent.type,
        parentId: selectedParent.id
      });
    }
    if (type === 'function') {
      const categoryId = raw['_' + f.functionCategory + '_value'];
      if (categoryId) {
        const info = await govLookupInfo(table.entityName, 'hr_functioncategoryid');
        await govAssertLookupTarget(info, categoryId, 'selected Function Category');
        payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(categoryId).replace(/[{}]/g, '') + ')';
      }
    }
    if (type === 'position' && f.positionJobType) {
      const jobTypeVal = govFirst(raw, [ f.positionJobType ], '').trim();
      if (jobTypeVal) {
        try {
          payload.hr_jobtype = await govChoiceValue(table.entityName, 'hr_jobtype', jobTypeVal);
        } catch (choiceErr) {
          try {
            const jtInfo = await govLookupInfo(table.entityName, 'hr_jobtype');
            const jtMeta = await getEntityMeta(jtInfo.targetEntity);
            const jtRes = await retrieveMultiple(jtInfo.targetEntity, '?$select=' + jtMeta.PrimaryIdAttribute + ',' + jtMeta.PrimaryNameAttribute + '&$top=5000');
            const jtHit = (jtRes.entities || []).find(x => String(x[jtMeta.PrimaryNameAttribute] || '').trim().toLowerCase() === jobTypeVal.toLowerCase());
            if (jtHit) payload[jtInfo.navigation + '@odata.bind'] = '/' + jtInfo.targetSet + '(' + String(jtHit[jtMeta.PrimaryIdAttribute]).replace(/[{}]/g, '') + ')'; else console.warn('Auto-Implementation: Job Type "' + jobTypeVal + '" was not found - Position will be created without it.');
          } catch (lookupErr) {
            console.warn('Auto-Implementation: Job Type "' + jobTypeVal + '" could not be resolved - Position will be created without it. ' + (lookupErr.message || lookupErr));
          }
        }
      }
    }
    if (type === 'doctor') {
      payload[DOCTOR_NAME_FIELD] = entityNameVal;
      const exVal = f.doctorExclusiveness ? govFirst(raw, [ f.doctorExclusiveness ], '').trim() : '';
      const hrVal = f.doctorHrCode ? govFirst(raw, [ f.doctorHrCode ], '').trim() : '';
      let emailVal = f.doctorEmail ? govFirst(raw, [ f.doctorEmail ], '').trim() : '';
      if (exVal) {
        try {
          payload[DOCTOR_EXCLUSIVENESS_FIELD] = await govChoiceValue(table.entityName, DOCTOR_EXCLUSIVENESS_FIELD, exVal);
        } catch (e) {
          console.warn('Auto-Implementation: Exclusiveness "' + exVal + '" is no longer a valid choice - Doctor will be created without it. ' + e.message);
        }
      }
      if (hrVal) {
        try {
          const hr = await govHrEmployeeByCode(hrVal);
          if (hr) {
            const info = await govLookupInfo(table.entityName, DOCTOR_HR_LOOKUP_FIELD);
            payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + hr.id + ')';
            if (!emailVal) emailVal = hr.email;
          } else {
            console.warn('Auto-Implementation: HR code "' + hrVal + '" was not found in ' + HR_EMPLOYEE_ENTITY + ' - Doctor will be created without the HR lookup.');
          }
        } catch (e) {
          console.warn('Auto-Implementation: could not resolve HR code "' + hrVal + '" - ' + e.message);
        }
      }
      const buName = f.doctorBusinessUnit ? govFirst(raw, [ f.doctorBusinessUnit ], '').trim() : '';
      if (!buName) throw new Error('This Doctor request has no Business Unit, which is mandatory. Ask the requester to resubmit it with a Business Unit selected.');
      const buId = govResolveBusinessUnitId(buName);
      const buInfo = await govLookupInfo(table.entityName, DOCTOR_BU_FIELD);
      await govAssertLookupTarget(buInfo, buId, 'selected Business Unit');
      payload[buInfo.navigation + '@odata.bind'] = '/' + buInfo.targetSet + '(' + buId + ')';
      if (emailVal) payload[nameField] = emailVal; else console.warn('Auto-Implementation: no email available for this doctor - crm_title keeps the doctor\'s name instead of an email.');
    }
    if (type === 'account') {
      const accountTypeVal = f.accountType ? govFirst(raw, [ f.accountType ], '').trim() : '';
      if (accountTypeVal) {
        try {
          payload['crm_accounttype'] = await govChoiceValue(table.entityName, 'crm_accounttype', accountTypeVal);
        } catch (e) {
          console.warn('Auto-Implementation: Account Type "' + accountTypeVal + '" is no longer a valid choice — ' + LABELS[type] + ' record will be created without it. ' + e.message);
        }
      }
    }
    if (type === 'account') {
      const geographicalVal = f.accountGeographical ? govFirst(raw, [ f.accountGeographical ], '').trim() : '';
      if (geographicalVal) {
        try {
          payload[ACCOUNT_GEOGRAPHICAL_FIELD] = await govChoiceValue(table.entityName, ACCOUNT_GEOGRAPHICAL_FIELD, geographicalVal);
        } catch (e) {
          console.warn('Auto-Implementation: Geographical "' + geographicalVal + '" is no longer a valid choice — ' + LABELS[type] + ' record will be created without it. ' + e.message);
        }
      }
    }
    if (type === 'subAccount') {
      const subAccountTypeVal = f.accountType ? govFirst(raw, [ f.accountType ], '').trim() : '';
      if (subAccountTypeVal) {
        try {
          payload[SUBACCOUNT_ACCOUNT_TYPE_FIELD] = await govChoiceValue(table.entityName, SUBACCOUNT_ACCOUNT_TYPE_FIELD, subAccountTypeVal);
        } catch (e) {
          console.warn('Auto-Implementation: Account Type "' + subAccountTypeVal + '" is no longer a valid choice — ' + LABELS[type] + ' record will be created without it. ' + e.message);
        }
      }
    }
    if (type === 'account' || type === 'subAccount') {
      const classificationVal = f.accountClassification ? govFirst(raw, [ f.accountClassification ], '').trim() : '';
      if (classificationVal) {
        try {
          const classificationId = await govAccountClassificationId(classificationVal);
          const lookupAttr = ACCOUNT_CLASSIFICATION_LOOKUP_FIELD[type];
          if (classificationId && lookupAttr) {
            const info = await govLookupInfo(table.entityName, lookupAttr);
            payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(classificationId).replace(/[{}]/g, '') + ')';
          } else {
            console.warn('Auto-Implementation: Account Classification "' + classificationVal + '" was not found in crm_accounttype — ' + LABELS[type] + ' record will be created without it.');
          }
        } catch (e) {
          console.warn('Auto-Implementation: could not resolve Account Classification "' + classificationVal + '" — ' + e.message);
        }
      }
    }
    if (missing.length) return {
      error: 'Missing ' + missing.join(', ') + ' link' + (missing.length > 1 ? 's' : '') + ' on the request — cannot safely auto-create the ' + LABELS[type] + ' record.'
    };
    return {
      payload: payload,
      targetEntity: table.entityName,
      bridges: bridges
    };
  }
  async function govCreateBridgeRecord(definition, parentId, childId, extraLookups) {
    const bridgeMeta = await getEntityMeta(definition.bridgeEntity);
    const parentInfo = await govLookupInfo(definition.bridgeEntity, definition.parentAttribute);
    const childInfo = await govLookupInfo(definition.bridgeEntity, definition.childAttribute);
    await govAssertLookupTarget(parentInfo, parentId, 'selected ' + (LABELS[definition.parent] || definition.parent));
    await govAssertLookupTarget(childInfo, childId, 'new ' + (LABELS[definition.child] || definition.child));
    const payload = {};
    if (bridgeMeta.PrimaryNameAttribute) payload[bridgeMeta.PrimaryNameAttribute] = String(parentId) + '-' + String(childId);
    payload[parentInfo.navigation + '@odata.bind'] = '/' + parentInfo.targetSet + '(' + String(parentId).replace(/[{}]/g, '') + ')';
    payload[childInfo.navigation + '@odata.bind'] = '/' + childInfo.targetSet + '(' + String(childId).replace(/[{}]/g, '') + ')';
    for (const extra of extraLookups || []) {
      try {
        const info = await govLookupInfo(definition.bridgeEntity, extra.attribute);
        payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(extra.id).replace(/[{}]/g, '') + ')';
      } catch (e) {
        console.warn('Skipping shortcut lookup ' + extra.attribute + ' on ' + definition.bridgeEntity + ':', e.message || e);
      }
    }
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) throw new Error('Xrm.WebApi.createRecord is not available.');
    return xrm.WebApi.createRecord(definition.bridgeEntity, payload);
  }
  async function govAssertLookupTarget(info, id, label) {
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.retrieveRecord) return;
    try {
      await xrm.WebApi.retrieveRecord(info.targetEntity, String(id).replace(/[{}]/g, ''), '?$select=' + (await getEntityMeta(info.targetEntity)).PrimaryIdAttribute);
    } catch (e) {
      throw new Error('The ' + label + ' record (' + id + ') is unavailable. Re-select an active record and approve the request again.');
    }
  }
  async function govCreateEntitySpecializationRecord(parentType, parentId, specializationId) {
    const parentAttribute = {
      sector: 'tax_sector_id',
      department: 'tax_department_id',
      function: 'tax_function_id'
    }[parentType];
    if (!parentAttribute) throw new Error('Unsupported Entity Specialization parent type: ' + parentType);
    const bridgeEntity = 'tax_entityspecialization';
    const bridgeMeta = await getEntityMeta(bridgeEntity);
    const specializationInfo = await govLookupInfo(bridgeEntity, 'tax_specialization_id');
    const parentInfo = await govLookupInfo(bridgeEntity, parentAttribute);
    const payload = {};
    if (bridgeMeta.PrimaryNameAttribute) payload[bridgeMeta.PrimaryNameAttribute] = String(parentId) + '-' + String(specializationId);
    payload[specializationInfo.navigation + '@odata.bind'] = '/' + specializationInfo.targetSet + '(' + String(specializationId).replace(/[{}]/g, '') + ')';
    payload[parentInfo.navigation + '@odata.bind'] = '/' + parentInfo.targetSet + '(' + String(parentId).replace(/[{}]/g, '') + ')';
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) throw new Error('Xrm.WebApi.createRecord is not available.');
    return xrm.WebApi.createRecord(bridgeEntity, payload);
  }
  function govFindAncestorId(startNode, targetType) {
    const queue = [ startNode ], seen = new Set;
    while (queue.length) {
      const node = queue.shift();
      if (!node) continue;
      const key = nk(node.type, node.id);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const edge of parentEdgesOfKey(key)) {
        if (edge.fromType === targetType) return edge.fromId;
        const parent = findByKey(edge.fromType, edge.fromId);
        if (parent) queue.push(parent);
      }
    }
    return null;
  }
  async function govCreateOrganizationStructureRow(parents, positionId, departmentOverrideId) {
    const attrFor = {
      function: 'hr_function',
      section: 'hr_sectionlookup',
      subsection: 'hr_subsection'
    };
    for (const pr of parents) if (!attrFor[pr.type]) throw new Error('Unsupported Position parent type: ' + pr.type);
    const entity = CONFIG.tables.organizationStructure.entityName;
    const meta = await getEntityMeta(entity);
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) throw new Error('Xrm.WebApi.createRecord is not available.');
    const payload = {};
    if (meta.PrimaryNameAttribute) payload[meta.PrimaryNameAttribute] = 'Position ' + String(positionId) + parents.map(pr => ' / ' + pr.type + ' / ' + String(pr.id)).join('');
    const bind = async (attribute, id, label) => {
      if (!id) return;
      const info = await govLookupInfo(entity, attribute);
      await govAssertLookupTarget(info, id, label);
      payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(id).replace(/[{}]/g, '') + ')';
    };
    await bind('hr_position', positionId, 'new Position');
    for (const pr of parents) await bind(attrFor[pr.type], pr.id, 'selected ' + (LABELS[pr.type] || pr.type));
    let departmentId = departmentOverrideId || null;
    if (!departmentId) {
      for (const pr of parents) {
        departmentId = govFindAncestorId(findByKey(pr.type, nid(pr.id)), 'department');
        if (departmentId) break;
      }
    }
    if (departmentId) await bind('org_department', departmentId, departmentOverrideId ? 'selected Department' : 'derived Department');
    await xrm.WebApi.createRecord(entity, payload);
  }
  async function govCreateOrganizationStructureRecord(parentType, parentId, positionId, departmentOverrideId) {
    return govCreateOrganizationStructureRow([ {
      type: parentType,
      id: parentId
    } ], positionId, departmentOverrideId);
  }
  function govRequestIsApproved(r) {
    const cfg = CONFIG.governance;
    const rawValue = r && r.raw && r.raw[cfg.fields.status];
    return !!(r && (r.status === cfg.labels.requestStatus.approved || Number(rawValue) === cfg.choiceValues.requestStatus.approved));
  }
  function govChildLinkDescriptor(parentType, childType) {
    if (childType === 'specialization' && [ 'sector', 'department', 'function' ].indexOf(parentType) !== -1) {
      return {
        kind: 'entitySpecialization'
      };
    }
    if (childType === 'position' && [ 'section', 'subsection', 'function' ].indexOf(parentType) !== -1) {
      return {
        kind: 'organizationPosition'
      };
    }
    if (childType === 'companyArea' && parentType === 'company') {
      return {
        kind: 'companyAreaViaRegion'
      };
    }
    if (parentType === 'function' && childType === 'functionCategory') {
      return {
        kind: 'functionOwnCategoryLookup'
      };
    }
    if (parentType === 'functionCategory' && (childType === 'section' || childType === 'subsection')) {
      return {
        kind: 'functionCategoryShortcut',
        childType: childType
      };
    }
    const rel = Object.keys(CONFIG.relationships).map(k => CONFIG.relationships[k]).find(r => r.parent === parentType && r.child === childType);
    if (rel && rel.bridgeEntity) return {
      kind: 'bridge',
      definition: rel
    };
    if (rel) return {
      kind: 'directLookup',
      relationship: rel
    };
    return null;
  }
  const govAttrCache = {};
  async function govGetCloneableAttributes(entityName) {
    if (govAttrCache[entityName]) return govAttrCache[entityName];
    const meta = await getEntityMeta(entityName);
    const url = clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + entityName + '\')/Attributes?$select=LogicalName,AttributeType,IsValidForCreate,AttributeOf';
    const data = await fetchJson(url);
    const skipTypes = new Set([ 'Uniqueidentifier', 'Virtual', 'EntityName', 'ManagedProperty', 'PartyList', 'File', 'Image', 'CalendarRules' ]);
    const skipNames = new Set([ 'createdon', 'createdby', 'createdonbehalfby', 'modifiedon', 'modifiedby', 'modifiedonbehalfby', 'ownerid', 'owninguser', 'owningteam', 'owningbusinessunit', 'statecode', 'statuscode', 'versionnumber', 'timezoneruleversionnumber', 'importsequencenumber', 'utcconversiontimezonecode', 'overriddencreatedon' ]);
    const attrs = (data.value || []).filter(a => a.IsValidForCreate && !a.AttributeOf && a.LogicalName !== meta.PrimaryIdAttribute && !skipTypes.has(a.AttributeType) && !skipNames.has((a.LogicalName || '').toLowerCase()));
    govAttrCache[entityName] = attrs;
    return attrs;
  }
  async function govCloneChildRecordUnderNewParent(childType, childId, parentNav, parentTargetSet, parentId) {
    const childTable = CONFIG.tables[childType];
    const meta = await getEntityMeta(childTable.entityName);
    const attrs = await govGetCloneableAttributes(childTable.entityName);
    const lookupAttrs = attrs.filter(a => a.AttributeType === 'Lookup' || a.AttributeType === 'Customer' || a.AttributeType === 'Owner');
    const plainAttrs = attrs.filter(a => !(a.AttributeType === 'Lookup' || a.AttributeType === 'Customer' || a.AttributeType === 'Owner'));
    const selectCols = plainAttrs.map(a => a.LogicalName).concat(lookupAttrs.map(a => '_' + a.LogicalName + '_value'));
    if (!selectCols.length) selectCols.push(meta.PrimaryIdAttribute);
    const res = await retrieveMultiple(childTable.entityName, '?$select=' + selectCols.join(',') + '&$filter=' + meta.PrimaryIdAttribute + ' eq ' + String(childId).replace(/[{}]/g, '') + '&$top=1');
    const row = (res.entities || [])[0];
    if (!row) throw new Error('Could not read the existing ' + (LABELS[childType] || childType) + ' record to duplicate it.');
    const payload = {};
    plainAttrs.forEach(a => {
      const v = row[a.LogicalName];
      if (v !== undefined && v !== null) payload[a.LogicalName] = v;
    });
    for (const a of lookupAttrs) {
      const rawVal = row['_' + a.LogicalName + '_value'];
      if (!rawVal) continue;
      try {
        const info = await govLookupInfo(childTable.entityName, a.LogicalName);
        payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(rawVal).replace(/[{}]/g, '') + ')';
      } catch (e) {}
    }
    payload[parentNav + '@odata.bind'] = '/' + parentTargetSet + '(' + String(parentId).replace(/[{}]/g, '') + ')';
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) throw new Error('Xrm.WebApi.createRecord is not available.');
    return xrm.WebApi.createRecord(childTable.entityName, payload);
  }
  async function govLinkExistingChild(parentType, parentId, childType, childId) {
    const desc = govChildLinkDescriptor(parentType, childType);
    if (!desc) throw new Error('No supported link between ' + (LABELS[parentType] || parentType) + ' and ' + (LABELS[childType] || childType) + '.');
    if (desc.kind === 'entitySpecialization') {
      await govCreateEntitySpecializationRecord(parentType, parentId, childId);
    } else if (desc.kind === 'organizationPosition') {
      await govCreateOrganizationStructureRecord(parentType, parentId, childId);
    } else if (desc.kind === 'bridge') {
      await govCreateBridgeRecord(desc.definition, parentId, childId);
    } else if (desc.kind === 'companyAreaViaRegion') {
      const cid = nid(childId);
      const regionEdge = (S.edges || []).find(e => e.fromType === 'companyRegion' && e.toType === 'companyArea' && e.toId === cid);
      if (!regionEdge) throw new Error('Could not find the Region this Area belongs to.');
      const regionId = regionEdge.fromId;
      const alreadyLinked = (S.edges || []).some(e => e.fromType === 'company' && e.fromId === nid(parentId) && e.toType === 'companyRegion' && e.toId === regionId);
      if (!alreadyLinked) {
        await govCreateBridgeRecord(CONFIG.relationships.companyRegionCompany, parentId, regionId);
        addE('company', parentId, 'companyRegion', regionId, 'live');
      }
    } else if (desc.kind === 'functionOwnCategoryLookup') {
      const table = CONFIG.tables[parentType];
      const info = await govLookupInfo(table.entityName, 'hr_functioncategoryid');
      await govAssertLookupTarget(info, childId, 'selected Function Category');
      const xrm = getXrm();
      if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
      await xrm.WebApi.updateRecord(table.entityName, parentId, {
        [info.navigation + '@odata.bind']: '/' + info.targetSet + '(' + String(childId).replace(/[{}]/g, '') + ')'
      });
    } else if (desc.kind === 'functionCategoryShortcut') {
      const rel = Object.keys(CONFIG.relationships).map(k => CONFIG.relationships[k]).find(r => r.child === desc.childType && r.functionCategoryAttribute);
      if (!rel) throw new Error('No Function Category shortcut is configured for ' + (LABELS[desc.childType] || desc.childType) + '.');
      const parentField = '_' + rel.parentAttribute + '_value';
      const fnShortcutField = desc.childType === 'subsection' ? '_tax_function_id_value' : null;
      const selectAttrs = fnShortcutField ? [ parentField, fnShortcutField ] : [ parentField ];
      const {rows: rows} = await govFindBridgeRowsForChild(rel.bridgeEntity, rel.childAttribute, childId, selectAttrs);
      if (!rows.length) throw new Error('No existing ' + (LABELS[desc.childType] || desc.childType) + ' link record was found to derive its ' + (LABELS[rel.parent] || rel.parent) + ' from.');
      const realParentId = nid(rows[0][parentField]);
      if (!realParentId) throw new Error('The existing ' + (LABELS[desc.childType] || desc.childType) + ' link record has no ' + (LABELS[rel.parent] || rel.parent) + ' set.');
      const extraLookups = [ {
        attribute: rel.functionCategoryAttribute,
        targetType: 'functionCategory',
        id: parentId
      } ];
      if (fnShortcutField) {
        const existingFnId = nid(rows[0][fnShortcutField]);
        if (existingFnId) extraLookups.push({
          attribute: 'tax_function_id',
          targetType: 'function',
          id: existingFnId
        });
      }
      await govCreateBridgeRecord(rel, realParentId, childId, extraLookups);
    } else if (desc.kind === 'directLookup') {
      const childTable = CONFIG.tables[childType], parentTable = CONFIG.tables[parentType];
      const nav = await getLookupNavigation(childTable.entityName, parentTable.entityName, desc.relationship.preferSchema);
      if (!nav || !nav.navigation) throw new Error('Lookup metadata unavailable for ' + (LABELS[childType] || childType) + ' → ' + (LABELS[parentType] || parentType) + '.');
      await govCloneChildRecordUnderNewParent(childType, childId, nav.navigation, nav.targetSet, parentId);
    }
  }
  async function govLinkRequestedChildren(type, parentId, r) {
    const cfg = CONFIG.governance, f = cfg.fields;
    if (!f.childLinks) return;
    const raw = r && r.raw || {};
    const text = raw[f.childLinks];
    if (!text) return;
    let links = [];
    try {
      links = JSON.parse(text) || [];
    } catch (e) {
      console.warn('Auto-Implementation: could not parse child links for ' + (r && r.id), e);
      return;
    }
    let functionCategoryApplied = false;
    for (const link of links) {
      if (!link || !link.type || !link.id) continue;
      if (type === 'function' && link.type === 'functionCategory') {
        if (functionCategoryApplied) {
          console.warn('Auto-Implementation: request ' + (r && r.id) + ' checked more than one Function Category — only the first is applied; "' + (link.name || link.id) + '" was skipped.');
          continue;
        }
        functionCategoryApplied = true;
      }
      try {
        await govLinkExistingChild(type, parentId, link.type, link.id);
      } catch (e) {
        console.warn('Auto-Implementation: failed to link ' + (LABELS[link.type] || link.type) + ' "' + (link.name || link.id) + '" under the new ' + (LABELS[type] || type) + ' (' + (r && r.id) + '):', e.message || e);
      }
    }
  }
  async function govFindBridgeRowsForChild(bridgeEntity, childAttribute, childId, extraSelectAttrs) {
    const bridgeMeta = await getEntityMeta(bridgeEntity);
    const selectCols = [ bridgeMeta.PrimaryIdAttribute ];
    (extraSelectAttrs || []).forEach(a => {
      if (selectCols.indexOf(a) === -1) selectCols.push(a);
    });
    const rows = await retrieveMultiple(bridgeEntity, '?$select=' + selectCols.join(',') + '&$filter=_' + childAttribute + '_value eq ' + childId + '&$top=5000');
    return {
      meta: bridgeMeta,
      rows: rows.entities || []
    };
  }
  async function govFindAssignmentRowsForType(type, childId) {
    if (type === 'position') {
      const found = await govFindBridgeRowsForChild(CONFIG.tables.organizationStructure.entityName, 'hr_position', childId);
      return {
        bridgeEntity: CONFIG.tables.organizationStructure.entityName,
        meta: found.meta,
        rows: found.rows
      };
    }
    const rel = Object.keys(CONFIG.relationships).map(k => CONFIG.relationships[k]).find(r => r.child === type && r.bridgeEntity);
    if (!rel) throw new Error('No assignment/bridge record type is known for ' + (LABELS[type] || type) + '.');
    const found = await govFindBridgeRowsForChild(rel.bridgeEntity, rel.childAttribute, childId);
    return {
      bridgeEntity: rel.bridgeEntity,
      meta: found.meta,
      rows: found.rows
    };
  }
  async function govApplyNameChange(type, targetId, raw) {
    const cfg = CONFIG.governance, f = cfg.fields;
    const table = CONFIG.tables[type];
    const meta = await getEntityMeta(table.entityName);
    const nameField = table.nameField || meta.PrimaryNameAttribute;
    const newName = (f.entityName ? raw[f.entityName] : '') || '';
    const newNameTrimmed = String(newName).trim();
    if (!nameField || !newNameTrimmed) throw new Error('No new name value captured on the request.');
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    await xrm.WebApi.updateRecord(table.entityName, targetId, {
      [nameField]: newNameTrimmed
    });
    return 'Renamed ' + LABELS[type] + ' record ' + targetId + ' to "' + newNameTrimmed + '" automatically from the approved request.';
  }
  async function govApplyAccountTypeChange(type, targetId, raw) {
    const cfg = CONFIG.governance, f = cfg.fields;
    const table = CONFIG.tables[type];
    const newLabel = (f.accountType ? raw[f.accountType] : '') || '';
    const newLabelTrimmed = String(newLabel).trim();
    if (!newLabelTrimmed) throw new Error('No new Account Type value captured on the request.');
    const value = await govChoiceValue(table.entityName, 'crm_accounttype', newLabelTrimmed);
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    await xrm.WebApi.updateRecord(table.entityName, targetId, {
      crm_accounttype: value
    });
    return 'Changed Account Type on ' + LABELS[type] + ' record ' + targetId + ' to "' + newLabelTrimmed + '" automatically from the approved request.';
  }
  async function govApplyGeographicalChange(type, targetId, raw) {
    const cfg = CONFIG.governance, f = cfg.fields;
    const table = CONFIG.tables[type];
    const newLabel = (f.accountGeographical ? raw[f.accountGeographical] : '') || '';
    const newLabelTrimmed = String(newLabel).trim();
    if (!newLabelTrimmed) throw new Error('No new Geographical value captured on the request.');
    const value = await govChoiceValue(table.entityName, ACCOUNT_GEOGRAPHICAL_FIELD, newLabelTrimmed);
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    await xrm.WebApi.updateRecord(table.entityName, targetId, {
      [ACCOUNT_GEOGRAPHICAL_FIELD]: value
    });
    return 'Changed Geographical on ' + LABELS[type] + ' record ' + targetId + ' to "' + newLabelTrimmed + '" automatically from the approved request.';
  }
  async function govApplyClinicalFieldChange(type, targetId, modKey, raw) {
    const f = CONFIG.governance.fields, table = CONFIG.tables[type];
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    if (modKey === 'arabicNameChange') {
      if (type !== 'specialty' && type !== 'subspecialty') throw new Error('Arabic Name Change applies to Specialty and Sub-specialty only.');
      const v = String((f.arabicName ? govFirst(raw, [ f.arabicName ], '') : '') || '').trim();
      if (!v) throw new Error('No new Arabic name captured on the request.');
      await xrm.WebApi.updateRecord(table.entityName, targetId, {
        [type === 'specialty' ? 'crm_arabicname' : 'crm_arabicsubspecialty']: v
      });
      return 'Changed the Arabic name on ' + LABELS[type] + ' record ' + targetId + ' to "' + v + '" automatically from the approved request.';
    }
    if (type !== 'specialty') throw new Error(GOV_MOD_TYPE_LABELS[modKey] + ' applies to Specialty only.');
    if (modKey === 'regionChange') {
      const v = String((f.specialtyRegion ? govFirst(raw, [ f.specialtyRegion ], '') : '') || '').trim();
      if (!v) throw new Error('No new Region captured on the request.');
      const value = await govChoiceValue(table.entityName, 'ext_region', v);
      await xrm.WebApi.updateRecord(table.entityName, targetId, {
        ext_region: value
      });
      return 'Changed the Region on Specialty record ' + targetId + ' to "' + v + '" automatically from the approved request.';
    }
    const names = String((f.specialtyBusinessUnits ? govFirst(raw, [ f.specialtyBusinessUnits ], '') : '') || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!names.length) throw new Error('No new Business Unit(s) captured on the request.');
    const patch = {
      svc_butxt: names.join(', ')
    };
    if (names.length === 1) {
      const bu = (S.flat.businessUnit || []).find(b => (b.name || '').trim().toLowerCase() === names[0].toLowerCase());
      if (!bu) throw new Error('Business Unit "' + names[0] + '" was not found.');
      const info = await govLookupInfo(table.entityName, 'crm_businessunit');
      patch[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(bu.id).replace(/[{}]/g, '') + ')';
    }
    await xrm.WebApi.updateRecord(table.entityName, targetId, patch);
    return 'Changed the Business Unit(s) on Specialty record ' + targetId + ' to "' + patch.svc_butxt + '" automatically from the approved request.';
  }
  async function govApplyAccountClassificationChange(type, targetId, raw) {
    const cfg = CONFIG.governance, f = cfg.fields;
    const table = CONFIG.tables[type];
    const newLabel = (f.accountClassification ? raw[f.accountClassification] : '') || '';
    const newLabelTrimmed = String(newLabel).trim();
    if (!newLabelTrimmed) throw new Error('No new Account Classification value captured on the request.');
    const classificationId = await govAccountClassificationId(newLabelTrimmed);
    const lookupAttr = ACCOUNT_CLASSIFICATION_LOOKUP_FIELD[type];
    if (!classificationId || !lookupAttr) throw new Error('Account Classification "' + newLabelTrimmed + '" was not found in crm_accounttype.');
    const info = await govLookupInfo(table.entityName, lookupAttr);
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    await xrm.WebApi.updateRecord(table.entityName, targetId, {
      [info.navigation + '@odata.bind']: '/' + info.targetSet + '(' + String(classificationId).replace(/[{}]/g, '') + ')'
    });
    return 'Changed Account Classification on ' + LABELS[type] + ' record ' + targetId + ' to "' + newLabelTrimmed + '" automatically from the approved request.';
  }
  async function govApplyAccountCodeChange(type, targetId, raw) {
    const cfg = CONFIG.governance, f = cfg.fields;
    const table = CONFIG.tables[type];
    const newCode = (f.entityCode ? raw[f.entityCode] : '') || '';
    const newCodeTrimmed = String(newCode).trim();
    if (!newCodeTrimmed) throw new Error('No new Account Code value captured on the request.');
    if (!table.codeField) throw new Error('No Account Code field is configured for ' + (LABELS[type] || type) + '.');
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    await xrm.WebApi.updateRecord(table.entityName, targetId, {
      [table.codeField]: newCodeTrimmed
    });
    return 'Changed Account Code on ' + LABELS[type] + ' record ' + targetId + ' to "' + newCodeTrimmed + '" automatically from the approved request.';
  }
  async function govMoveBridgeChild(definition, childId, newParentId, childType, parentType, extraLookups) {
    const {meta: meta, rows: rows} = await govFindBridgeRowsForChild(definition.bridgeEntity, definition.childAttribute, childId);
    const parentInfo = await govLookupInfo(definition.bridgeEntity, definition.parentAttribute);
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    if (rows.length) {
      const payload = {
        [parentInfo.navigation + '@odata.bind']: '/' + parentInfo.targetSet + '(' + newParentId + ')'
      };
      for (const extra of extraLookups || []) {
        try {
          const info = await govLookupInfo(definition.bridgeEntity, extra.attribute);
          payload[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(extra.id).replace(/[{}]/g, '') + ')';
        } catch (e) {
          console.warn('Skipping shortcut lookup ' + extra.attribute + ' on ' + definition.bridgeEntity + ':', e.message || e);
        }
      }
      for (const row of rows) {
        const bridgeId = String(row[meta.PrimaryIdAttribute]).replace(/[{}]/g, '');
        await xrm.WebApi.updateRecord(definition.bridgeEntity, bridgeId, payload);
      }
      return 'Re-pointed ' + LABELS[childType] + ' record ' + childId + '\'s existing ' + (LABELS[parentType] || parentType) + ' link automatically from the approved request.';
    }
    await govCreateBridgeRecord(definition, newParentId, childId, extraLookups);
    return 'Created a new ' + (LABELS[parentType] || parentType) + ' link for ' + LABELS[childType] + ' record ' + childId + ' automatically from the approved request.';
  }
  async function govMoveEntitySpecialization(specializationId, newParentType, newParentId) {
    const bridgeEntity = 'tax_entityspecialization';
    const specInfo = await govLookupInfo(bridgeEntity, 'tax_specialization_id');
    const {meta: meta, rows: rows} = await govFindBridgeRowsForChild(bridgeEntity, specInfo.attribute, specializationId);
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.deleteRecord) throw new Error('Xrm.WebApi is not available.');
    for (const row of rows) {
      const bridgeId = String(row[meta.PrimaryIdAttribute]).replace(/[{}]/g, '');
      await xrm.WebApi.deleteRecord(bridgeEntity, bridgeId);
    }
    await govCreateEntitySpecializationRecord(newParentType, newParentId, specializationId);
    return 'Moved Specialization record ' + specializationId + ' to a new ' + (LABELS[newParentType] || newParentType) + ' parent automatically from the approved request' + (rows.length ? ' (previous link replaced)' : '') + '.';
  }
  async function govApplyParentMove(type, targetId, raw) {
    const selected = govSelectedParentFromRequest(type, raw);
    if (!selected) throw new Error('No new parent captured on the request.');
    await govAssertLookupTarget({
      targetEntity: CONFIG.tables[selected.type].entityName
    }, selected.id, 'new ' + (LABELS[selected.type] || selected.type));
    if (type === 'position') {
      const parentAttribute = {
        function: 'hr_function',
        section: 'hr_sectionlookup',
        subsection: 'hr_subsection'
      }[selected.type];
      if (!parentAttribute) throw new Error('A Position must be moved under Function, Section, or Sub-section.');
      const found = await govFindAssignmentRowsForType('position', targetId);
      const info = await govLookupInfo(found.bridgeEntity, parentAttribute);
      const xrm = getXrm();
      if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
      for (const row of found.rows) {
        await xrm.WebApi.updateRecord(found.bridgeEntity, String(row[found.meta.PrimaryIdAttribute]).replace(/[{}]/g, ''), {
          [info.navigation + '@odata.bind']: '/' + info.targetSet + '(' + selected.id + ')'
        });
      }
      const departmentId = govFindAncestorId(findByKey(selected.type, nid(selected.id)), 'department');
      if (departmentId) {
        const positionInfo = await govLookupInfo(CONFIG.tables.position.entityName, 'org_departmentid');
        await xrm.WebApi.updateRecord(CONFIG.tables.position.entityName, targetId, {
          [positionInfo.navigation + '@odata.bind']: '/' + positionInfo.targetSet + '(' + departmentId + ')'
        });
      }
      return 'Moved Position ' + targetId + ' and updated its real Organization Structure assignment.';
    }
    const desc = govChildLinkDescriptor(selected.type, type);
    if (!desc) throw new Error('No supported link between ' + (LABELS[selected.type] || selected.type) + ' and ' + (LABELS[type] || type) + '.');
    if (desc.kind === 'directLookup') {
      const xrm = getXrm();
      if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
      const childTable = CONFIG.tables[type], parentTable = CONFIG.tables[selected.type];
      const nav = desc.relationship.lookupAttribute ? await getLookupNavigationByAttribute(childTable.entityName, desc.relationship.lookupAttribute) : await getLookupNavigation(childTable.entityName, parentTable.entityName, desc.relationship.preferSchema);
      if (!nav || !nav.navigation) throw new Error('Lookup metadata unavailable for ' + (LABELS[type] || type) + ' → ' + (LABELS[selected.type] || selected.type) + '.');
      await xrm.WebApi.updateRecord(childTable.entityName, targetId, {
        [nav.navigation + '@odata.bind']: '/' + nav.targetSet + '(' + selected.id + ')'
      });
      let typeSyncNote = '';
      if (type === 'subAccount') {
        try {
          const parentRec = await xrm.WebApi.retrieveRecord(parentTable.entityName, String(selected.id).replace(/[{}]/g, ''), '?$select=crm_accounttype');
          const childRec = await xrm.WebApi.retrieveRecord(childTable.entityName, targetId, '?$select=crm_accounttype');
          const newTypeVal = parentRec && parentRec.crm_accounttype != null ? parentRec.crm_accounttype : null;
          const curTypeVal = childRec && childRec.crm_accounttype != null ? childRec.crm_accounttype : null;
          if (newTypeVal !== curTypeVal) {
            await xrm.WebApi.updateRecord(childTable.entityName, targetId, {
              crm_accounttype: newTypeVal
            });
            typeSyncNote = ' and updated its Account Type to match the new parent Account\'s';
          }
        } catch (e) {
          console.warn('Moved Sub Account ' + targetId + ' but couldn\'t sync its Account Type to the new parent Account\'s:', e.message || e);
          typeSyncNote = ' (its Account Type may need manual review — automatic sync failed)';
        }
      }
      return 'Moved ' + LABELS[type] + ' record ' + targetId + ' to a new ' + (LABELS[selected.type] || selected.type) + ' parent' + typeSyncNote + ' automatically from the approved request.';
    }
    if (desc.kind === 'bridge') {
      let extraLookups;
      if (type === 'businessUnit') {
        const cfg = CONFIG.governance, f = cfg.fields;
        extraLookups = [];
        const regionId = raw['_' + f.businessUnitRegion + '_value'];
        if (regionId) extraLookups.push({
          attribute: 'tax_companyregion',
          id: String(regionId).replace(/[{}]/g, '')
        });
      }
      return govMoveBridgeChild(desc.definition, targetId, selected.id, type, selected.type, extraLookups);
    }
    if (desc.kind === 'entitySpecialization') return govMoveEntitySpecialization(targetId, selected.type, selected.id);
    if (desc.kind === 'organizationPosition') throw new Error('Position hierarchy moves touch multiple assignment records and must be reviewed manually.');
    if (desc.kind === 'functionCategoryShortcut') return govApplyFunctionCategoryShortcutMove(desc.childType, targetId, selected.id);
    throw new Error('Unsupported move for ' + (LABELS[type] || type) + '.');
  }
  async function govApplyFunctionCategoryShortcutMove(childType, targetId, newCategoryId) {
    const rel = Object.keys(CONFIG.relationships).map(k => CONFIG.relationships[k]).find(r => r.child === childType && r.functionCategoryAttribute);
    if (!rel) throw new Error('No Function Category shortcut is configured for ' + (LABELS[childType] || childType) + '.');
    const {meta: meta, rows: rows} = await govFindBridgeRowsForChild(rel.bridgeEntity, rel.childAttribute, targetId);
    if (!rows.length) throw new Error('No existing ' + (LABELS[childType] || childType) + ' link record was found to update its Function Category on.');
    const catInfo = await govLookupInfo(rel.bridgeEntity, rel.functionCategoryAttribute);
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    for (const row of rows) {
      const rowId = String(row[meta.PrimaryIdAttribute]).replace(/[{}]/g, '');
      await xrm.WebApi.updateRecord(rel.bridgeEntity, rowId, {
        [catInfo.navigation + '@odata.bind']: '/' + catInfo.targetSet + '(' + String(newCategoryId).replace(/[{}]/g, '') + ')'
      });
    }
    return 'Updated ' + LABELS[childType] + ' record ' + targetId + '\'s Function Category to the newly selected record automatically from the approved request.';
  }
  async function govApplyEffectiveDateChange(type, targetId, modLabelRaw, raw) {
    const cfg = CONFIG.governance, f = cfg.fields;
    const fromVal = (f.effectiveFrom ? raw[f.effectiveFrom] : '') || '';
    const toVal = (f.effectiveTo ? raw[f.effectiveTo] : '') || '';
    const fromTrimmed = String(fromVal).trim(), toTrimmed = String(toVal).trim();
    if (!fromTrimmed && !toTrimmed) throw new Error('No effective date values captured on the request.');
    const payload = {};
    if (fromTrimmed && f.effectiveFrom) payload[f.effectiveFrom] = fromTrimmed;
    if (toTrimmed && f.effectiveTo) payload[f.effectiveTo] = toTrimmed;
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
    const {bridgeEntity: bridgeEntity, rows: rows} = await govFindAssignmentRowsForType(type, targetId);
    if (!rows.length) throw new Error('No connecting bridge/assignment record was found for this ' + (LABELS[type] || type) + '.');
    const meta = await getEntityMeta(bridgeEntity);
    for (const row of rows) {
      const rowId = String(row[meta.PrimaryIdAttribute]).replace(/[{}]/g, '');
      await xrm.WebApi.updateRecord(bridgeEntity, rowId, payload);
    }
    return 'Updated the effective dates on ' + LABELS[type] + ' record ' + targetId + '\'s connecting relationship record' + (rows.length > 1 ? 's' : '') + ' automatically from the approved request.';
  }
  const GOV_LOC_MOD = {
    'Country Change': 'country',
    'Geographical Change': 'geographical',
    'District Change': 'district',
    'Detailed Address Change': 'address',
    'Agent Change': 'agent'
  };
  const govModIs = (label, x) => {
    const l = String(label || '').trim();
    return l === x || l.indexOf(x + ' -') === 0;
  };
  const govLocModKey = label => {
    const k = Object.keys(GOV_LOC_MOD).find(x => govModIs(label, x));
    return k ? GOV_LOC_MOD[k] : '';
  };
  const GOV_ORG_MOD = {
    'Region Change': 'region',
    'Organization Type Change': 'orgType',
    'Sector Change': 'sector',
    'Main Phone Change': 'phone',
    'Relationship Stage Change': 'relationship',
    'Preferred Channel Change': 'channel'
  };
  const govOrgModKey = label => {
    const k = Object.keys(GOV_ORG_MOD).find(x => govModIs(label, x));
    return k ? GOV_ORG_MOD[k] : '';
  };
  const GOV_ORG_KEYS = [ 'region', 'orgType', 'sector', 'phone', 'relationship', 'channel' ];
  const GOV_REGION_TAGS = [ [ 'africa', 2e8 ], [ 'asia', 200000001 ] ];
  const govRegionCodes = label => {
    const l = String(label || '').toLowerCase();
    return GOV_REGION_TAGS.filter(t => l.indexOf(t[0]) > -1).map(t => t[1]);
  };
  const GOV_FIELD_FROM = {
    country: [ 'tax_country' ],
    geographical: [ 'tax_geographical' ],
    district: [ 'tax_district' ],
    address: [ 'tax_detailedaddress' ],
    name: [ 'tax_entityname' ],
    accountType: [ 'tax_accounttype' ],
    classification: [ 'tax_accountclassification' ],
    region: [ 'tax_orgregion' ],
    orgType: [ 'tax_organizationtype' ],
    sector: [ 'tax_orgsector' ],
    phone: [ 'tax_mainphone' ],
    relationship: [ 'tax_relationshipstage' ],
    channel: [ 'tax_preferredchannel' ]
  };
  const GOV_FIELD_LABEL = {
    country: 'Country',
    geographical: 'Geographical',
    district: 'District',
    address: 'Detailed address',
    agent: 'Agent',
    name: 'Name',
    accountType: 'Account Type',
    classification: 'Classification',
    region: 'Region',
    orgType: 'Organization Type',
    sector: 'Sector',
    phone: 'Main Phone',
    relationship: 'Relationship Stage',
    channel: 'Preferred Channel'
  };
  const GOV_FIELD_SPECS = {
    account: {
      country: [ 'aamd_country', 'lookup', null, 'crm_country' ],
      geographical: [ 'ext_geographical', 'choice' ],
      district: [ 'ms_district', 'lookup', 'crm_district' ],
      address: [ 'ms_detailedaddress', 'text' ],
      agent: [ 'ms_agentname', 'lookup' ],
      agentFrom: [ 'tax_accountagentname' ],
      region: [ 'aamd_tag', 'tags' ],
      orgType: [ 'ats_buyertype', 'choice' ],
      sector: [ 'ats_ownershiptype', 'choice' ],
      phone: [ 'crm_maincontactnumber', 'text' ],
      relationship: [ 'ms_relationshipstatus', 'choice' ],
      channel: [ 'ms_preferredcommunicationchannel', 'choice' ]
    },
    subAccount: {
      country: [ 'ms_country', 'choice' ],
      geographical: [ 'ms_geographical', 'choice' ],
      district: [ 'ms_district', 'lookup' ],
      address: [ 'ms_detailedaddress', 'text' ],
      agent: [ 'ms_agentname', 'lookup' ],
      agentFrom: [ 'tax_subaccountagentname' ],
      phone: [ 'ext_phonenumber', 'text' ],
      relationship: [ 'ms_relationshipstatus', 'choice' ],
      channel: [ 'ms_preferredcommunicationchannel', 'choice' ]
    },
    branch: {
      name: [ [ 'ms_name', 'ms_branchname' ], 'text' ],
      accountType: [ 'ms_accounttype', 'choice' ],
      classification: [ 'ms_branchclass', 'choice' ],
      country: [ 'ms_country', 'choice' ],
      geographical: [ 'ms_geographical', 'choice' ],
      district: [ 'ms_district', 'lookup' ],
      address: [ 'ms_location', 'text' ],
      agent: [ 'ms_agentname', 'lookup' ],
      agentFrom: [ 'tax_branchagentname', 'tax_subaccountagentname', 'tax_accountagentname' ],
      phone: [ 'org_phoneno', 'text' ],
      relationship: [ 'ms_relationshipstatus', 'choice' ],
      channel: [ 'org_preferredchannel', 'choice' ]
    }
  };
  const govTypeLabel = type => type === 'branch' ? 'Branch' : LABELS[type] || type;
  const govEntName = type => type === 'branch' ? GOV_BRANCH.entity : CONFIG.tables[type].entityName;
  const govMetaFullCache = {};
  function govMetaFull(ent) {
    return govMetaFullCache[ent] = govMetaFullCache[ent] || fetchJson(clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + ent + '\')?$select=EntitySetName&$expand=Attributes($select=LogicalName),ManyToOneRelationships($select=ReferencingAttribute,ReferencingEntityNavigationPropertyName,ReferencedEntity)').catch(e => {
      delete govMetaFullCache[ent];
      throw e;
    });
  }
  async function govFindLookupRow(n, v) {
    const api = clientUrl() + '/api/data/v9.2/', tm = await getEntityMeta(n.ReferencedEntity), id = String(v).replace(/[{}]/g, '');
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      const x = await fetch(api + tm.EntitySetName + '(' + id + ')?$select=' + tm.PrimaryIdAttribute, {
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json'
        }
      });
      return x.ok ? {
        set: tm.EntitySetName,
        id: id
      } : null;
    }
    const q = encodeURIComponent('\'' + String(v).replace(/'/g, '\'\'') + '\'');
    const j = await fetchJson(api + tm.EntitySetName + '?$select=' + tm.PrimaryIdAttribute + '&$filter=' + tm.PrimaryNameAttribute + ' eq ' + q + (n.ReferencedEntity === 'crm_agent' ? ' or crm_Agent/fullname eq ' + q : '') + '&$top=1');
    return j.value && j.value.length ? {
      set: tm.EntitySetName,
      id: j.value[0][tm.PrimaryIdAttribute]
    } : null;
  }
  async function govApplyFieldChange(type, targetId, field, raw) {
    const spec = GOV_FIELD_SPECS[type] && GOV_FIELD_SPECS[type][field], what = GOV_FIELD_LABEL[field] || field;
    if (!spec) throw new Error(what + ' changes are not supported for ' + govTypeLabel(type) + '.');
    const ent = govEntName(type), meta = await govMetaFull(ent), has = new Set((meta.Attributes || []).map(a => a.LogicalName));
    const from = field === 'agent' ? GOV_FIELD_SPECS[type].agentFrom : GOV_FIELD_FROM[field];
    const value = from.map(k => String(raw[k] || '').trim()).find(Boolean) || '';
    if (!value) throw new Error('No new ' + what + ' value captured on the request.');
    const cols = Array.isArray(spec[0]) ? spec[0] : [ spec[0] ], kind = spec[1], extra = spec[2], extraChoice = spec[3], payload = {};
    if (!cols.some(c => has.has(c))) throw new Error('The ' + what + ' column (' + cols.join(', ') + ') does not exist on ' + ent + ' in this environment.');
    if (kind === 'text') cols.forEach(c => {
      if (has.has(c)) payload[c] = value;
    }); else if (kind === 'choice') payload[cols[0]] = await govChoiceValue(ent, cols[0], value); else if (kind === 'tags') {
      const codes = govRegionCodes(value);
      if (!codes.length) throw new Error(what + ' "' + value + '" is not ' + GOV_REGION_TAGS.map(t => t[0].charAt(0).toUpperCase() + t[0].slice(1)).join(' or ') + '.');
      const cur = await fetchJson(clientUrl() + '/api/data/v9.2/' + meta.EntitySetName + '(' + targetId + ')?$select=' + cols[0]);
      const own = GOV_REGION_TAGS.map(t => String(t[1]));
      const keep = String(cur[cols[0]] == null ? '' : cur[cols[0]]).split(',').map(s => s.trim()).filter(s => s && own.indexOf(s) < 0);
      payload[cols[0]] = keep.concat(codes.map(String).filter(c => keep.indexOf(c) < 0)).join(',');
    } else {
      const n = (meta.ManyToOneRelationships || []).find(x => x.ReferencingAttribute === cols[0]);
      const row = n && await govFindLookupRow(n, value);
      if (!row) throw new Error(what + ' "' + value + '" was not found' + (field === 'district' ? ' in the District table' : field === 'country' ? ' in the Country table' : '') + '.');
      payload[n.ReferencingEntityNavigationPropertyName + '@odata.bind'] = '/' + row.set + '(' + row.id + ')';
      if (extra && has.has(extra)) payload[extra] = value;
      if (extraChoice && has.has(extraChoice)) {
        try {
          payload[extraChoice] = await govChoiceValue(ent, extraChoice, value);
        } catch (e) {}
      }
    }
    await getXrm().WebApi.updateRecord(ent, targetId, payload);
    return 'Changed ' + what + ' on ' + govTypeLabel(type) + ' record ' + targetId + ' to "' + value + '" automatically from the approved request.';
  }
  async function govApplyBranchMove(targetId, raw) {
    const api = clientUrl() + '/api/data/v9.2/', B = GOV_BRANCH, meta = await govMetaFull(B.entity);
    const nav = a => ((meta.ManyToOneRelationships || []).find(x => x.ReferencingAttribute === a) || {}).ReferencingEntityNavigationPropertyName;
    const accEnt = CONFIG.tables.account.entityName, subEnt = CONFIG.tables.subAccount.entityName;
    const accSet = (await getEntityMeta(accEnt)).EntitySetName, subSet = (await getEntityMeta(subEnt)).EntitySetName;
    const sm = await govMetaFull(subEnt), pr = (sm.ManyToOneRelationships || []).find(x => x.ReferencedEntity === accEnt);
    const parentOf = async sid => {
      if (!pr) return '';
      const sr = await fetchJson(api + subSet + '(' + sid + ')?$select=_' + pr.ReferencingAttribute + '_value');
      return String(sr['_' + pr.ReferencingAttribute + '_value'] || '').toLowerCase();
    };
    const subId = String(raw._tax_subaccount_value || '').replace(/[{}]/g, '').toLowerCase();
    let accId = String(raw._tax_account_value || '').replace(/[{}]/g, '').toLowerCase();
    if (subId) {
      const sp = await parentOf(subId);
      if (accId && sp && accId !== sp) throw new Error('The Sub Account on the request belongs to a different Account than the one named.');
      if (!accId) accId = sp;
    }
    if (!accId) throw new Error('No new parent Account or Sub Account captured on the request.');
    const payload = {};
    payload[nav(B.account) + '@odata.bind'] = '/' + accSet + '(' + accId + ')';
    if (subId) payload[nav(B.subAccount) + '@odata.bind'] = '/' + subSet + '(' + subId + ')'; else {
      const cur = await fetchJson(api + meta.EntitySetName + '(' + targetId + ')?$select=_' + B.subAccount + '_value');
      const curSub = String(cur['_' + B.subAccount + '_value'] || '');
      if (curSub && await parentOf(curSub) !== accId) throw new Error('The Branch is linked to a Sub Account of another Account and the request names no new Sub Account. Change or clear the Sub Account manually.');
    }
    await getXrm().WebApi.updateRecord(B.entity, targetId, payload);
    return 'Moved Branch record ' + targetId + ' to ' + (subId ? 'Sub Account ' + subId + ' (Account ' + accId + ')' : 'Account ' + accId) + ' automatically from the approved request.';
  }
  async function govApplyBranchModify(r) {
    const raw = r.raw || {}, val = k => String(raw[k] || '').trim();
    const targetId = (val('tax_targetrecordid') || String(raw._tax_branch_value || '')).replace(/[{}]/g, '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) throw new Error('No target Branch captured on the request; cannot safely auto-modify.');
    const label = val('tax_modificationtype');
    if (!label) throw new Error('No modification type captured on the request.');
    const loc = govLocModKey(label) || govOrgModKey(label);
    if (loc) return govApplyFieldChange('branch', targetId, loc, raw);
    if (govModIs(label, 'Name Change')) return govApplyFieldChange('branch', targetId, 'name', raw);
    if (govModIs(label, 'Account Type Change')) return govApplyFieldChange('branch', targetId, 'accountType', raw);
    if (govModIs(label, 'Account Classification Change')) return govApplyFieldChange('branch', targetId, 'classification', raw);
    if (govModIs(label, 'Parent Hierarchy Change')) return govApplyBranchMove(targetId, raw);
    if (govModIs(label, 'Others')) return null;
    throw new Error('No auto-implementation handler for Branch modification type "' + label + '".');
  }
  async function govApplyModifyRequest(type, r) {
    const cfg = CONFIG.governance, f = cfg.fields, raw = r.raw || {};
    const table = CONFIG.tables[type];
    const targetId = String((f.targetRecordId ? raw[f.targetRecordId] : '') || '').trim().replace(/[{}]/g, '');
    if (!targetId) throw new Error('No target record captured on the request; cannot safely auto-modify.');
    await govAssertLookupTarget({
      targetEntity: table.entityName
    }, targetId, 'target ' + (LABELS[type] || type));
    const modLabelRaw = String((f.modificationType ? raw[f.modificationType] : '') || '').trim();
    if (!modLabelRaw) throw new Error('No modification type captured on the request.');
    const locKey = govLocModKey(modLabelRaw);
    if (locKey && (type === 'account' || type === 'subAccount')) return govApplyFieldChange(type, targetId, locKey, raw);
    const orgKey = govOrgModKey(modLabelRaw);
    if (orgKey && (type === 'account' || type === 'subAccount')) return govApplyFieldChange(type, targetId, orgKey, raw);
    const modKey = Object.keys(GOV_MOD_TYPE_LABELS).find(k => modLabelRaw === GOV_MOD_TYPE_LABELS[k] || modLabelRaw.indexOf(GOV_MOD_TYPE_LABELS[k] + ' -') === 0);
    if (!modKey) throw new Error('Unrecognized modification type "' + modLabelRaw + '".');
    if (modKey === 'nameChange') return govApplyNameChange(type, targetId, raw);
    if (modKey === 'accountTypeChange') return govApplyAccountTypeChange(type, targetId, raw);
    if (modKey === 'accountClassificationChange') return govApplyAccountClassificationChange(type, targetId, raw);
    if (modKey === 'geographicalChange') return govApplyGeographicalChange(type, targetId, raw);
    if (modKey === 'accountCodeChange') return govApplyAccountCodeChange(type, targetId, raw);
    if (modKey === 'arabicNameChange' || modKey === 'regionChange' || modKey === 'businessUnitChange') return govApplyClinicalFieldChange(type, targetId, modKey, raw);
    if (modKey === 'parentHierarchyChange' || modKey === 'scopeChange' || modKey === 'specializationChange') return govApplyParentMove(type, targetId, raw);
    if (modKey === 'effectiveDateChange') return govApplyEffectiveDateChange(type, targetId, modLabelRaw, raw);
    if (modKey === 'others') {
      console.info('Auto-Implementation: ' + r.id + ' is modification type "Others" — always left for manual review/implementation.');
      return null;
    }
    throw new Error('No auto-implementation handler for modification type "' + modLabelRaw + '".');
  }
  const GOV_ACCT_LOCATION = {
    account: {
      country: 'crm_country',
      countryLookup: 'aamd_country',
      district: 'ms_district',
      districtText: 'crm_district',
      address: 'ms_detailedaddress',
      agent: 'ms_agentname',
      agentField: 'tax_accountagentname',
      org: true
    },
    subAccount: {
      country: 'ms_country',
      geographical: 'ms_geographical',
      district: 'ms_district',
      address: 'ms_detailedaddress',
      agent: 'ms_agentname',
      agentField: 'tax_subaccountagentname',
      org: true
    }
  };
  async function govApplyOrgDetails(type, ent, has, raw, payload, notes) {
    const specs = GOV_FIELD_SPECS[type] || {}, val = k => String(raw && raw[k] || '').trim(), skipped = [];
    for (const key of GOV_ORG_KEYS) {
      const v = val(GOV_FIELD_FROM[key][0]), what = GOV_FIELD_LABEL[key], spec = specs[key];
      if (!v) continue;
      if (!spec || !has.has(spec[0])) {
        skipped.push(what);
        continue;
      }
      if (spec[1] === 'text') payload[spec[0]] = v; else if (spec[1] === 'tags') {
        const codes = govRegionCodes(v);
        if (codes.length) payload[spec[0]] = codes.join(','); else notes.push(what + ' "' + v + '" is not ' + GOV_REGION_TAGS.map(t => t[0].charAt(0).toUpperCase() + t[0].slice(1)).join(' or ') + ', so it was not set');
      } else {
        try {
          payload[spec[0]] = await govChoiceValue(ent, spec[0], v);
        } catch (e) {
          notes.push(what + ' "' + v + '" is not a choice on ' + govTypeLabel(type) + ', so it was not set');
        }
      }
    }
    if (skipped.length) notes.push(skipped.join(', ') + ' kept on the request only (not written to a ' + govTypeLabel(type) + ')');
  }
  async function govApplyAccountLocation(type, recordId, raw) {
    const m = GOV_ACCT_LOCATION[type];
    if (!m) return '';
    const ent = CONFIG.tables[type].entityName, api = clientUrl() + '/api/data/v9.2/';
    const meta = await fetchJson(api + 'EntityDefinitions(LogicalName=\'' + ent + '\')?$select=LogicalName&$expand=Attributes($select=LogicalName),ManyToOneRelationships($select=ReferencingAttribute,ReferencingEntityNavigationPropertyName,ReferencedEntity)');
    const has = new Set((meta.Attributes || []).map(a => a.LogicalName));
    const rel = a => (meta.ManyToOneRelationships || []).find(x => x.ReferencingAttribute === a) || null;
    const val = k => String(raw && raw[k] || '').trim();
    const q = v => encodeURIComponent('\'' + String(v).replace(/'/g, '\'\'') + '\'');
    const findRow = async (n, v) => {
      const tm = await getEntityMeta(n.ReferencedEntity), id = v.replace(/[{}]/g, '');
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        const r = await fetch(api + tm.EntitySetName + '(' + id + ')?$select=' + tm.PrimaryIdAttribute, {
          credentials: 'same-origin',
          headers: {
            Accept: 'application/json'
          }
        });
        return r.ok ? {
          set: tm.EntitySetName,
          id: id
        } : null;
      }
      const j = await fetchJson(api + tm.EntitySetName + '?$select=' + tm.PrimaryIdAttribute + '&$filter=' + tm.PrimaryNameAttribute + ' eq ' + q(v) + (n.ReferencedEntity === 'crm_agent' ? ' or crm_Agent/fullname eq ' + q(v) : '') + '&$top=1');
      return j.value && j.value.length ? {
        set: tm.EntitySetName,
        id: j.value[0][tm.PrimaryIdAttribute]
      } : null;
    };
    const payload = {}, notes = [];
    const country = val('tax_country'), district = val('tax_district'), address = val('tax_detailedaddress'), agent = val(m.agentField);
    if (country && m.countryLookup && rel(m.countryLookup)) {
      const n = rel(m.countryLookup), row = await findRow(n, country);
      if (row) payload[n.ReferencingEntityNavigationPropertyName + '@odata.bind'] = '/' + row.set + '(' + row.id + ')'; else notes.push('Country "' + country + '" was not found in the Country table, so it was not linked');
      if (has.has(m.country)) {
        try {
          payload[m.country] = await govChoiceValue(ent, m.country, country);
        } catch (e) {}
      }
    } else if (country && has.has(m.country)) {
      try {
        payload[m.country] = await govChoiceValue(ent, m.country, country);
      } catch (e) {
        notes.push('Country "' + country + '" is not a choice on ' + LABELS[type] + ', so it was not set');
      }
    }
    if (m.org) await govApplyOrgDetails(type, ent, has, raw, payload, notes);
    const geographical = val('tax_geographical');
    if (geographical && m.geographical && has.has(m.geographical)) {
      try {
        payload[m.geographical] = await govChoiceValue(ent, m.geographical, geographical);
      } catch (e) {
        notes.push('Geographical "' + geographical + '" is not a choice on ' + LABELS[type] + ', so it was not set');
      }
    }
    if (address && has.has(m.address)) payload[m.address] = address;
    if (district) {
      if (m.districtText && has.has(m.districtText)) payload[m.districtText] = district;
      const n = rel(m.district);
      if (n) {
        const row = await findRow(n, district);
        if (row) payload[n.ReferencingEntityNavigationPropertyName + '@odata.bind'] = '/' + row.set + '(' + row.id + ')'; else notes.push('District "' + district + '" was not found in the District table, so it was not linked');
      }
    }
    if (agent) {
      const n = rel(m.agent);
      if (n) {
        const row = await findRow(n, agent);
        if (row) payload[n.ReferencingEntityNavigationPropertyName + '@odata.bind'] = '/' + row.set + '(' + row.id + ')'; else notes.push('Agent "' + agent + '" was not found, so it was not linked');
      }
    }
    if (Object.keys(payload).length) await getXrm().WebApi.updateRecord(ent, recordId, payload);
    return notes.length ? ' ' + notes.join('; ') + '.' : '';
  }
  const GOV_BRANCH = {
    entity: 'ms_branchprofile',
    name: [ 'ms_name', 'ms_branchname' ],
    accountType: 'ms_accounttype',
    classification: 'ms_branchclass',
    country: 'ms_country',
    geographical: 'ms_geographical',
    district: 'ms_district',
    address: 'ms_location',
    agent: 'ms_agentname',
    account: 'ms_account',
    subAccount: 'ms_subaccount',
    agentField: 'tax_branchagentname'
  };
  async function govAutoImplementBranch(r) {
    const B = GOV_BRANCH, raw = r.raw || {}, api = clientUrl() + '/api/data/v9.2/', val = k => String(raw[k] || '').trim();
    if (r.type !== 'Add') {
      const note = await govApplyBranchModify(r);
      return note ? {
        note: note,
        toast: 'Request ' + r.id + ' auto-implemented — Branch record updated.'
      } : {
        skip: 'this change can\'t be applied automatically (see the modification type)'
      };
    }
    let meta;
    try {
      meta = await fetchJson(api + 'EntityDefinitions(LogicalName=\'' + B.entity + '\')?$select=EntitySetName&$expand=Attributes($select=LogicalName),ManyToOneRelationships($select=ReferencingAttribute,ReferencingEntityNavigationPropertyName,ReferencedEntity)');
    } catch (e) {
      return {
        skip: 'this environment has no Branch Profile table (' + B.entity + ')'
      };
    }
    const has = new Set((meta.Attributes || []).map(a => a.LogicalName));
    const rel = a => (meta.ManyToOneRelationships || []).find(x => x.ReferencingAttribute === a) || null;
    const q = v => encodeURIComponent('\'' + String(v).replace(/'/g, '\'\'') + '\'');
    const findRow = async (n, v) => {
      const tm = await getEntityMeta(n.ReferencedEntity), id = String(v).replace(/[{}]/g, '');
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        const x = await fetch(api + tm.EntitySetName + '(' + id + ')?$select=' + tm.PrimaryIdAttribute, {
          credentials: 'same-origin',
          headers: {
            Accept: 'application/json'
          }
        });
        return x.ok ? {
          set: tm.EntitySetName,
          id: id
        } : null;
      }
      const j = await fetchJson(api + tm.EntitySetName + '?$select=' + tm.PrimaryIdAttribute + '&$filter=' + tm.PrimaryNameAttribute + ' eq ' + q(v) + (n.ReferencedEntity === 'crm_agent' ? ' or crm_Agent/fullname eq ' + q(v) : '') + '&$top=1');
      return j.value && j.value.length ? {
        set: tm.EntitySetName,
        id: j.value[0][tm.PrimaryIdAttribute]
      } : null;
    };
    const bind = (col, row) => {
      const n = rel(col);
      if (n && row) payload[n.ReferencingEntityNavigationPropertyName + '@odata.bind'] = '/' + row.set + '(' + row.id + ')';
    };
    const choice = async (col, label, what) => {
      if (!label || !has.has(col)) return;
      try {
        payload[col] = await govChoiceValue(B.entity, col, label);
      } catch (e) {
        notes.push(what + ' "' + label + '" is not a choice on Branch, so it was not set');
      }
    };
    const payload = {}, notes = [];
    const name = val('tax_entityname');
    if (!name) return {
      skip: 'the request has no Branch name'
    };
    B.name.forEach(c => {
      if (has.has(c)) payload[c] = name;
    });
    const subId = String(raw._tax_subaccount_value || '').replace(/[{}]/g, '');
    let accId = String(raw._tax_account_value || '').replace(/[{}]/g, '');
    if (!accId && subId) {
      const sm = await fetchJson(api + 'EntityDefinitions(LogicalName=\'' + CONFIG.tables.subAccount.entityName + '\')/ManyToOneRelationships?$select=ReferencingAttribute,ReferencedEntity');
      const pr = (sm.value || []).find(x => x.ReferencedEntity === CONFIG.tables.account.entityName);
      if (pr) {
        const st = await getEntityMeta(CONFIG.tables.subAccount.entityName);
        const sr = await fetchJson(api + st.EntitySetName + '(' + subId + ')?$select=_' + pr.ReferencingAttribute + '_value');
        accId = String(sr['_' + pr.ReferencingAttribute + '_value'] || '');
      }
    }
    if (!accId) return {
      skip: 'the request names no Account for the Branch (and its Sub Account has no Account)'
    };
    bind(B.account, {
      set: (await getEntityMeta(CONFIG.tables.account.entityName)).EntitySetName,
      id: accId
    });
    if (subId) bind(B.subAccount, {
      set: (await getEntityMeta(CONFIG.tables.subAccount.entityName)).EntitySetName,
      id: subId
    });
    await choice(B.accountType, val('tax_accounttype'), 'Account Type');
    await choice(B.classification, val('tax_accountclassification'), 'Classification');
    await choice(B.country, val('tax_country'), 'Country');
    await choice(B.geographical, val('tax_geographical'), 'Geographical');
    const address = val('tax_detailedaddress');
    if (address && has.has(B.address)) payload[B.address] = address;
    await govApplyOrgDetails('branch', B.entity, has, raw, payload, notes);
    const district = val('tax_district');
    if (district && rel(B.district)) {
      const row = await findRow(rel(B.district), district);
      if (row) bind(B.district, row); else notes.push('District "' + district + '" was not found in the District table, so it was not linked');
    }
    const agent = val(B.agentField) || val('tax_subaccountagentname') || val('tax_accountagentname');
    if (agent && rel(B.agent)) {
      const row = await findRow(rel(B.agent), agent);
      if (row) bind(B.agent, row); else notes.push('Agent "' + agent + '" was not found, so it was not linked');
    }
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) throw new Error('Xrm.WebApi.createRecord is not available.');
    const created = await xrm.WebApi.createRecord(B.entity, payload);
    return {
      note: 'Created Branch record ' + created.id + ' ("' + name + '") automatically from the approved request.' + (notes.length ? ' ' + notes.join('; ') + '.' : ''),
      toast: 'Request ' + r.id + ' auto-implemented — new Branch record created.'
    };
  }
  async function govAutoImplementAdd(r, type) {
    const built = await govBuildAutoCreatePayload(type, r);
    if (built.error) {
      console.warn('Auto-Implementation skipped for ' + r.id + ': ' + built.error);
      return {
        skip: built.error
      };
    }
    const xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) throw new Error('Xrm.WebApi.createRecord is not available.');
    const created = await xrm.WebApi.createRecord(built.targetEntity, built.payload);
    for (const bridge of built.bridges || []) {
      if (bridge.kind === 'entitySpecialization') await govCreateEntitySpecializationRecord(bridge.parentType, bridge.parentId, created.id); else await govCreateBridgeRecord(bridge.definition, bridge.parentId, created.id, bridge.extraLookups);
    }
    if (type === 'position') {
      const posRaw = r.raw || {};
      const posEntry = GOV_ENTITY_HIERARCHY.find(e => e.key === 'position');
      const posDeptId = govParentIdFromRequest(posRaw, 'department');
      const posParents = [];
      for (const opt of posEntry && posEntry.parentOptions || []) {
        const parentRowId = posRaw['_' + opt.field + '_value'];
        if (parentRowId) posParents.push({
          type: opt.typeKey,
          id: String(parentRowId).replace(/[{}]/g, '')
        });
      }
      if (posParents.length) await govCreateOrganizationStructureRow(posParents, created.id, posDeptId); else console.info('Auto-Implementation: Position request ' + r.id + ' has no Section or Function; created with Department only.');
    }
    await govLinkRequestedChildren(type, created.id, r);
    let locNote = '';
    if (type === 'account' || type === 'subAccount') {
      try {
        locNote = await govApplyAccountLocation(type, created.id, r.raw || {});
      } catch (e) {
        locNote = ' Its location details (country, district, address, agent) could not be saved: ' + (e && e.message || e) + '.';
      }
    }
    return {
      note: 'Created ' + LABELS[type] + ' record ' + created.id + ' automatically from the approved request.' + locNote,
      toast: 'Request ' + r.id + ' auto-implemented — new ' + LABELS[type] + ' record created.'
    };
  }
  async function govAutoImplementModify(r, type) {
    const note = await govApplyModifyRequest(type, r);
    if (!note) return {
      skip: 'this change can\'t be applied automatically (see the modification type)'
    };
    return {
      note: note,
      toast: 'Request ' + r.id + ' auto-implemented — ' + LABELS[type] + ' record updated.'
    };
  }
  async function govAutoImplementOne(r) {
    if (GOV_AUTO.running.has(r.id) || GOV_AUTO.done.has(r.id)) return false;
    GOV_AUTO.running.add(r.id);
    let claimed = false;
    try {
      if (!govRequestIsApproved(r) || r.implementationStatus !== CONFIG.governance.labels.implementationStatus.notImplemented) return false;
      if (r.type !== 'Add' && r.type !== 'Modify') {
        GOV_AUTO.done.add(r.id);
        console.info('Auto-Implementation: ' + r.id + ' has request type "' + r.type + '"; skipped (manual only).');
        return false;
      }
      const isBranch = r.table === 'Branch';
      const type = isBranch ? 'branch' : govResolveTypeKey(r.table);
      if (!type) {
        GOV_AUTO.done.add(r.id);
        console.info('Auto-Implementation: ' + r.id + ' targets "' + r.table + '", which isn\'t an auto-implementable org table.');
        return false;
      }
      if (govAutoBlocked(r.reviewerComments)) {
        GOV_AUTO.done.add(r.id);
        return false;
      }
      claimed = await govClaimForAutoImplementation(r);
      if (!claimed) {
        GOV_AUTO.done.add(r.id);
        return false;
      }
      GOV_AUTO.done.add(r.id);
      const result = isBranch ? await govAutoImplementBranch(r) : r.type === 'Add' ? await govAutoImplementAdd(r, type) : await govAutoImplementModify(r, type);
      if (!result || result.skip) {
        await govUpdateLiveStatus(r, null, null, null, AUTO_TAG.skip + ' — left for manual implementation: ' + (result && result.skip || 'nothing to apply') + ' (by System)');
        return false;
      }
      await govUpdateLiveStatus(r, null, CONFIG.governance.labels.implementationStatus.implemented, null, 'Auto-implemented — ' + result.note + ' (by System)');
      r.implementationStatus = CONFIG.governance.labels.implementationStatus.implemented;
      r.history.push({
        label: 'Implemented',
        by: 'System (Auto-Implementation)',
        date: (new Date).toISOString().slice(0, 10),
        note: result.note
      });
      govToast(result.toast);
      if (S.viewMode === 'governance') {
        renderGovernance();
        if (GS.selectedId === r.id) openGovDrawer(r.id);
      }
      return true;
    } catch (e) {
      console.error('Auto-Implementation failed for ' + r.id, e);
      if (claimed) {
        try {
          await govUpdateLiveStatus(r, null, null, null, AUTO_TAG.fail + ' — ' + (e && e.message || e) + '. Check whether the record was already created before retrying (by System)');
        } catch (e2) {
          console.warn('Could not record the auto-implementation failure on ' + r.id, e2);
        }
      }
      GOV_AUTO.warned = GOV_AUTO.warned || new Set;
      if (!GOV_AUTO.warned.has(r.id)) {
        GOV_AUTO.warned.add(r.id);
        const msg = e && e.message || String(e);
        govToast(/\b401\b/.test(msg) ? 'Auto-implementation could not run — your Dataverse session has expired. Reload this page and sign in again.' : 'Auto-implementation of ' + r.id + ' failed: ' + msg, 9e3);
      }
      return false;
    } finally {
      GOV_AUTO.running.delete(r.id);
    }
  }
  function govRunAutoImplementation() {
    if (!GOV_AUTO.runPromise) GOV_AUTO.runPromise = govRunAutoImplementationOnce().finally(() => {
      GOV_AUTO.runPromise = null;
    });
    return GOV_AUTO.runPromise;
  }
  async function govRunAutoImplementationOnce() {
    const cfg = CONFIG.governance && CONFIG.governance.autoImplement || {};
    if (!cfg.enabled || !govCanRunAutoImplementation()) return;
    const candidates = GS.requests.filter(r => r.live && r.dvEntity && r.dvId && govRequestIsApproved(r) && r.implementationStatus === 'Not Implemented' && !GOV_AUTO.running.has(r.id) && !GOV_AUTO.done.has(r.id) && govCanImplementRequest(r));
    let anyImplemented = false;
    for (const r of candidates) {
      if (await govAutoImplementOne(r)) anyImplemented = true;
    }
    if (anyImplemented) {
      Object.keys(govParentOptionsCache).forEach(k => delete govParentOptionsCache[k]);
      try {
        await loadOrgTaxonomyData();
        if (S.viewMode === 'orgTree' || S.viewMode === 'clinicalTree' || S.viewMode === 'commercialTree' || S.viewMode === 'newErd') govDispatchCurrentView();
      } catch (e) {
        console.warn('Post-implementation taxonomy refresh failed', e);
      }
    }
  }
  function govStartAutoImplementPolling() {
    const cfg = CONFIG.governance && CONFIG.governance.autoImplement || {};
    if (!cfg.enabled || GOV_AUTO.pollTimer) return;
    const ms = Math.max(15, cfg.pollSeconds || 45) * 1e3;
    GOV_AUTO.pollTimer = setInterval(async () => {
      if (GOV_AUTO.polling) return;
      GOV_AUTO.polling = true;
      try {
        await loadGovernanceData();
        await govRunAutoImplementation();
        if (S.viewMode === 'governance') {
          renderGovernance();
          if (GS.selectedId) openGovDrawer(GS.selectedId);
        }
      } catch (e) {
        console.warn('Auto-Implementation poll failed', e);
      } finally {
        GOV_AUTO.polling = false;
      }
    }, ms);
  }
  function govStatusClass(status) {
    if (status === 'Draft') return 'st-draft';
    if (status === 'Submitted') return 'st-submitted';
    if (status.indexOf('Pending') === 0) return 'st-pending';
    if (status === 'Approved') return 'st-accepted';
    if (status === 'Rejected') return 'st-rejected';
    return 'st-draft';
  }
  function govFmtDate(d) {
    if (!d) return '–';
    const dt = new Date(d + 'T00:00:00');
    if (isNaN(dt)) return d;
    return dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short'
    });
  }
  function govMatchesFilter(r, f) {
    const me = govCurrentUser();
    if (f === 'all') return true;
    if (f === 'mine') return r.requestedBy === me;
    if (f === 'pending') return r.status.indexOf('Pending') === 0 || r.status === 'Submitted' || r.status === 'Draft';
    if (f === 'approved') return r.status === 'Approved';
    if (f === 'rejected') return r.status === 'Rejected';
    return true;
  }
  function renderGovernance() {
    initGovernanceFlowControls();
    hideMsg();
    const me = govCurrentUser();
    const entitySel = document.getElementById('govExportEntityType');
    const entityLabel = entitySel && entitySel.value || '';
    const pool = entityLabel ? GS.requests.filter(r => r.table === entityLabel) : GS.requests;
    const pendingCt = pool.filter(r => govMatchesFilter(r, 'pending')).length;
    const acceptedCt = pool.filter(r => govMatchesFilter(r, 'approved')).length;
    const rejectedCt = pool.filter(r => govMatchesFilter(r, 'rejected')).length;
    const mineCt = pool.filter(r => r.requestedBy === me).length;
    setText('govCardPending', pendingCt);
    setText('govCardAccepted', acceptedCt);
    setText('govCardRejected', rejectedCt);
    setText('govCardMine', mineCt);
    document.querySelectorAll('.gov-card').forEach(c => c.classList.toggle('active', c.dataset.govFilter === GS.filter));
    document.querySelectorAll('.gov-chip').forEach(c => c.classList.toggle('active', c.dataset.govFilter === GS.filter));
    const rows = pool.filter(r => govMatchesFilter(r, GS.filter)).sort(govNewestFirst);
    const tbody = document.getElementById('govTableBody');
    if (!rows.length) {
      const emptyMsg = GS.filter === 'all' && !entityLabel ? 'No change requests yet.' : 'No change requests match this filter.';
      tbody.innerHTML = '<tr><td colspan="8"><div class="gov-empty">' + emptyMsg + '</div></td></tr>';
    } else {
      tbody.innerHTML = rows.map(r => '<tr class="' + (r.id === GS.selectedId ? 'sel' : '') + '" data-gov-row="' + r.id + '">' + '<td class="gov-id">' + esc(r.id) + '</td>' + '<td>' + esc(r.type) + '</td>' + '<td>' + esc(r.table) + '</td>' + '<td>' + esc(r.title) + '</td>' + '<td>' + esc(r.requestedBy) + '</td>' + '<td><span class="gov-badge ' + govStatusClass(r.status) + '">' + esc(r.status) + '</span></td>' + '<td>' + esc(r.approver || '–') + '</td>' + '<td>' + govFmtDate(r.submittedDate) + '</td>' + '</tr>').join('');
      tbody.querySelectorAll('tr[data-gov-row]').forEach(tr => {
        tr.addEventListener('click', () => openGovDrawer(tr.dataset.govRow));
      });
    }
  }
  function govRequestTargetInfo(type, r) {
    const raw = r.raw || {}, f = CONFIG.governance.fields;
    const mirrorField = GOV_TARGET_RECORD_LOOKUP_FIELDS[type];
    if (mirrorField) {
      const name = govFirst(raw, [ '_' + mirrorField + '_value@OData.Community.Display.V1.FormattedValue' ], '');
      if (name) return name;
    }
    const targetId = f.targetRecordId ? govFirst(raw, [ f.targetRecordId ], '') : '';
    if (targetId) {
      const node = findByKey(type, nid(targetId));
      if (node && node.name) return node.name;
      return targetId;
    }
    return r.record || '';
  }
  function govRequestChildLinks(r) {
    const f = CONFIG.governance.fields, raw = r.raw || {};
    const text = f.childLinks ? govFirst(raw, [ f.childLinks ], '') : '';
    if (!text) return [];
    let links = [];
    try {
      links = JSON.parse(text) || [];
    } catch (e) {
      return [];
    }
    return links.filter(l => l && l.type && l.id).map(l => {
      const node = findByKey(l.type, nid(l.id));
      return {
        type: l.type,
        label: LABELS[l.type] || GOV_LABELS[l.type] || l.type,
        name: node && node.name || l.name || l.id
      };
    });
  }
  function govRequestHasSupportingDocument(raw, field) {
    if (!field) return false;
    const candidates = [ field, field + '_name', field + '@odata.mediaContentType', field + '@odata.mediaEditLink' ];
    return candidates.some(k => {
      const v = raw[k];
      return v !== undefined && v !== null && v !== '';
    });
  }
  function openGovDrawer(id) {
    const r = GS.requests.find(x => x.id === id);
    if (!r) return;
    GS.selectedId = id;
    renderGovernance();
    const raw = r.raw || {};
    const type = govResolveTypeKey(r.table);
    const isModify = /modify/i.test(r.type || '');
    const isAdd = /add/i.test(r.type || '');
    const isBranchReq = /^branch$/i.test(String(r.table || '').trim());
    const fv = k => String(raw[k + '@OData.Community.Display.V1.FormattedValue'] || '').trim();
    let parentInfo = type ? govRequestParentInfo(type, raw) : null;
    if (!parentInfo && isBranchReq) {
      const acc = fv('_tax_account_value'), sub = fv('_tax_subaccount_value');
      if (acc && sub) parentInfo = {
        label: 'Account & Sub Account',
        name: acc + ' / ' + sub
      }; else if (acc || sub) parentInfo = {
        label: acc ? 'Account' : 'Sub Account',
        name: acc || sub
      };
    }
    let targetName = isModify && type ? govRequestTargetInfo(type, r) : r.record || '';
    if (isModify && isBranchReq) targetName = fv('_tax_branch_value') || String(raw.tax_branch || '').trim() || String(raw.tax_targetrecordid || '').trim() || targetName;
    const cfgF = CONFIG.governance.fields;
    const modTypeRaw = cfgF.modificationType ? govFirst(raw, [ cfgF.modificationType ], '') : '';
    const modTypeKey = Object.keys(GOV_MOD_TYPE_LABELS).find(k => modTypeRaw === GOV_MOD_TYPE_LABELS[k]);
    const modTypeLabel = modTypeKey ? GOV_MOD_TYPE_LABELS[modTypeKey] : modTypeRaw;
    const newNameVal = cfgF.entityName ? govFirst(raw, [ cfgF.entityName ], '') : '';
    const entityCodeVal = cfgF.entityCode ? govFirst(raw, [ cfgF.entityCode ], '') : '';
    const accountTypeVal = cfgF.accountType ? govFirst(raw, [ cfgF.accountType ], '') : '';
    const accountClassificationVal = cfgF.accountClassification ? govFirst(raw, [ cfgF.accountClassification ], '') : '';
    const accountGeographicalVal = cfgF.accountGeographical ? govFirst(raw, [ cfgF.accountGeographical ], '') : '';
    const doctorExclusivenessVal = type === 'doctor' && cfgF.doctorExclusiveness ? govFirst(raw, [ cfgF.doctorExclusiveness ], '') : '';
    const positionJobTypeVal = type === 'position' && cfgF.positionJobType ? govFirst(raw, [ cfgF.positionJobType ], '') : '';
    const doctorHrCodeVal = type === 'doctor' && cfgF.doctorHrCode ? govFirst(raw, [ cfgF.doctorHrCode ], '') : '';
    const doctorEmailVal = type === 'doctor' && cfgF.doctorEmail ? govFirst(raw, [ cfgF.doctorEmail ], '') : '';
    const doctorBusinessUnitVal = type === 'doctor' && cfgF.doctorBusinessUnit ? govFirst(raw, [ cfgF.doctorBusinessUnit ], '') : '';
    const doctorSectionVal = type === 'doctor' && cfgF.doctorSection ? govFirst(raw, [ cfgF.doctorSection ], '') : '';
    const doctorSubsectionVal = type === 'doctor' && cfgF.doctorSubsection ? govFirst(raw, [ cfgF.doctorSubsection ], '') : '';
    const businessUnitsVal = (type === 'account' || type === 'subAccount') && cfgF.accountBusinessUnits ? govFirst(raw, [ cfgF.accountBusinessUnits ], '') : type === 'specialty' && cfgF.specialtyBusinessUnits ? govFirst(raw, [ cfgF.specialtyBusinessUnits ], '') : '';
    const arabicNameVal = (type === 'specialty' || type === 'subspecialty') && cfgF.arabicName ? govFirst(raw, [ cfgF.arabicName ], '') : '';
    const specialtyRegionVal = type === 'specialty' && cfgF.specialtyRegion ? govFirst(raw, [ cfgF.specialtyRegion ], '') : '';
    const effFromVal = cfgF.effectiveFrom ? govFirst(raw, [ cfgF.effectiveFrom ], '') : '';
    const effToVal = cfgF.effectiveTo ? govFirst(raw, [ cfgF.effectiveTo ], '') : '';
    const childLinks = govRequestChildLinks(r);
    const hasSupportingDoc = govRequestHasSupportingDocument(raw, cfgF.supportingDocument);
    const orgModKey = isModify ? govOrgModKey(modTypeRaw) : '';
    const orgField = (key, prefix) => {
      const v = String(raw[GOV_FIELD_FROM[key][0]] || '').trim();
      return v ? '<div class="gov-field"><div class="gf-label">' + prefix + esc(GOV_FIELD_LABEL[key]) + '</div><div class="gf-val">' + esc(v) + '</div></div>' : '';
    };
    const orgDetailsHtml = isModify ? orgModKey ? orgField(orgModKey, 'New ') : '' : GOV_ORG_KEYS.map(k => orgField(k, '')).join('');
    const locRaw = k => String(raw[k] || '').trim();
    const agentCols = type === 'account' ? [ 'tax_accountagentname' ] : type === 'subAccount' ? [ 'tax_subaccountagentname' ] : isBranchReq ? [ 'tax_branchagentname', 'tax_subaccountagentname', 'tax_accountagentname' ] : [];
    const locVal = key => key === 'agent' ? agentCols.map(locRaw).find(Boolean) || '' : locRaw(GOV_FIELD_FROM[key][0]);
    const locField = (key, prefix) => {
      const v = locVal(key);
      return v ? '<div class="gov-field"><div class="gf-label">' + prefix + esc(GOV_FIELD_LABEL[key]) + '</div><div class="gf-val">' + esc(v) + '</div></div>' : '';
    };
    const locModKey = isModify ? govLocModKey(modTypeRaw) : '';
    const locDetailsHtml = isModify ? locModKey && locModKey !== 'geographical' ? locField(locModKey, 'New ') : '' : [ 'country', 'district', 'address', 'agent' ].map(k => locField(k, '')).join('');
    setText('govDrawerId', r.type + ' · ' + r.table + (targetName ? ' / ' + targetName : ''));
    setText('govDrawerTitle', r.title);
    const timelineHtml = r.history.map(h => '<div class="gov-tl-item done">' + '<div class="gov-tl-label">' + esc(h.label) + '</div>' + '<div class="gov-tl-meta">' + esc(h.by) + ' · ' + govFmtDate(h.date) + '</div>' + (h.note ? '<div class="gov-tl-note">' + esc(h.note) + '</div>' : '') + '</div>').join('');
    const canSubmit = r.status === 'Draft';
    const canImplement = govCanMarkImplemented(r);
    const canEdit = govCanEditRequest(r);
    const actInfo = govCanActOnRequest(r);
    let actions = '';
    if (canEdit) actions += '<button type="button" class="ga-submit" id="govEditRequestBtn">✎ Edit Request</button>';
    if (canSubmit) actions += '<button class="ga-submit" data-gov-action="submit">Submit for Review</button>';
    if (actInfo.can) {
      const toFinal = r.status === CONFIG.governance.labels.requestStatus.pendingBtHr;
      if (actInfo.role === 'stakeholder') {
        actions += '<div class="gov-actions-row">' + '<button class="ga-approve" data-gov-action="recommend-approve">👍 Approve</button>' + '<button class="ga-reject" data-gov-action="recommend-reject">👎 Reject</button>' + '</div>';
        if (toFinal) actions += '<div class="gov-actions-hint">When the BT &amp; HR review is complete:</div><div class="gov-actions-row"><button class="ga-approve" data-gov-action="to-final-review">➡️ Send to Final Review</button></div>';
      } else if (actInfo.stage === 'pendingEA') {
        if (type === 'account' || type === 'subAccount') {
          actions += '<div class="gov-actions-row">' + '<button class="ga-approve" data-gov-action="approve">✅ Approve</button>' + '<button class="ga-reject" data-gov-action="reject">✕ Reject</button>' + '</div>' + '<div class="gov-actions-hint">Or send it for the final decision:</div>' + '<div class="gov-actions-row"><button class="ga-approve" data-gov-action="to-final-review">➡️ Send to Final Review</button></div>';
        } else {
          actions += '<div class="gov-actions-row">' + '<button class="ga-approve" data-gov-action="approve">✅ Approve</button>' + '<button class="ga-reject" data-gov-action="reject">✕ Reject</button>' + '</div>' + '<div class="gov-actions-hint">Or approve &amp; route for stakeholder review:</div>' + '<div class="gov-actions-row">' + '<button class="ga-approve" data-gov-action="approve-bthr">✅ BT &amp; HR</button>' + '<button class="ga-approve" data-gov-action="approve-clinicalgov">✅ Clinical Governance</button>' + '</div>' + '<div class="gov-actions-hint">Or send it straight to Final Review (no BT &amp; HR / Clinical Governance review):</div>' + '<div class="gov-actions-row"><button class="ga-approve" data-gov-action="to-final-review">➡️ Send to Final Review</button></div>';
        }
      } else if (toFinal) {
        actions += '<div class="gov-actions-row">' + '<button class="ga-approve" data-gov-action="to-final-review">➡️ Send to Final Review</button>' + '<button class="ga-reject" data-gov-action="reject">✕ Reject</button>' + '</div>';
      } else {
        actions += '<div class="gov-actions-row">' + '<button class="ga-approve" data-gov-action="approve">✅ Final Approve</button>' + '<button class="ga-reject" data-gov-action="reject">✕ Reject</button>' + '</div>';
      }
    }
    if (canImplement) actions += '<button class="ga-implement" data-gov-action="implement">Mark as Implemented</button>';
    const autoMk = r.live && govRequestIsApproved(r) && r.implementationStatus === CONFIG.governance.labels.implementationStatus.notImplemented ? govAutoMarker(r.reviewerComments) : '';
    if ([ 'claim', 'fail', 'skip' ].indexOf(autoMk) > -1) {
      actions += '<div class="gov-actions-hint">' + (autoMk === 'claim' ? 'Auto-implementation started but did not finish' : autoMk === 'fail' ? 'Auto-implementation failed' : 'Auto-implementation skipped this request') + ' — see Reviewer Comments. Check the target table first: a record may already exist.</div>';
      if (govCanImplementRequest(r)) actions += '<div class="gov-actions-row"><button class="ga-approve" data-gov-action="auto-retry">↻ Retry auto-implementation</button></div>';
    }
    if (!actions) actions = '<div class="gf-hint" style="padding:4px 0">No further action available — this request is ' + r.status.toLowerCase() + '.</div>';
    let changeDetailsHtml = '';
    if (isModify) {
      changeDetailsHtml = '<div class="gov-field-grid">' + (targetName ? '<div class="gov-field"><div class="gf-label">Record Being Modified</div><div class="gf-val">' + esc(targetName) + '</div></div>' : '') + (modTypeLabel ? '<div class="gov-field"><div class="gf-label">Modification Type</div><div class="gf-val">' + esc(modTypeLabel) + '</div></div>' : '') + (modTypeKey === 'nameChange' && newNameVal ? '<div class="gov-field"><div class="gf-label">Name</div><div class="gf-val">' + esc(newNameVal) + '</div></div>' : '') + (modTypeKey === 'accountTypeChange' && accountTypeVal ? '<div class="gov-field"><div class="gf-label">New Account Type</div><div class="gf-val">' + esc(accountTypeVal) + '</div></div>' : '') + (modTypeKey === 'accountClassificationChange' && accountClassificationVal ? '<div class="gov-field"><div class="gf-label">New Account Classification</div><div class="gf-val">' + esc(accountClassificationVal) + '</div></div>' : '') + (modTypeKey === 'geographicalChange' && accountGeographicalVal ? '<div class="gov-field"><div class="gf-label">New Geographical</div><div class="gf-val">' + esc(accountGeographicalVal) + '</div></div>' : '') + (modTypeKey === 'accountCodeChange' && entityCodeVal ? '<div class="gov-field"><div class="gf-label">New ' + (type === 'subAccount' ? 'Sub Account Code' : 'Account Code') + '</div><div class="gf-val">' + esc(entityCodeVal) + '</div></div>' : '') + (modTypeKey === 'arabicNameChange' && arabicNameVal ? '<div class="gov-field"><div class="gf-label">New Arabic Name</div><div class="gf-val" dir="rtl">' + esc(arabicNameVal) + '</div></div>' : '') + (modTypeKey === 'regionChange' && specialtyRegionVal ? '<div class="gov-field"><div class="gf-label">New Region</div><div class="gf-val">' + esc(specialtyRegionVal) + '</div></div>' : '') + (modTypeKey === 'businessUnitChange' && businessUnitsVal ? '<div class="gov-field"><div class="gf-label">New Business Unit(s)</div><div class="gf-val">' + esc(businessUnitsVal) + '</div></div>' : '') + (locModKey === 'geographical' && !(modTypeKey === 'geographicalChange') && accountGeographicalVal ? '<div class="gov-field"><div class="gf-label">New Geographical</div><div class="gf-val">' + esc(accountGeographicalVal) + '</div></div>' : '') + locDetailsHtml + orgDetailsHtml + (parentInfo ? '<div class="gov-field"><div class="gf-label">New ' + esc(parentInfo.label) + '</div><div class="gf-val">' + esc(parentInfo.name) + '</div></div>' : '') + (effFromVal ? '<div class="gov-field"><div class="gf-label">Effective From</div><div class="gf-val">' + govFmtDate(effFromVal) + '</div></div>' : '') + (effToVal ? '<div class="gov-field"><div class="gf-label">Effective To</div><div class="gf-val">' + govFmtDate(effToVal) + '</div></div>' : '') + '</div>';
    } else if (isAdd) {
      changeDetailsHtml = '<div class="gov-field-grid">' + (newNameVal ? '<div class="gov-field"><div class="gf-label">New Name</div><div class="gf-val">' + esc(newNameVal) + '</div></div>' : '') + (entityCodeVal ? '<div class="gov-field"><div class="gf-label">Entity Code</div><div class="gf-val">' + esc(entityCodeVal) + '</div></div>' : '') + (parentInfo ? '<div class="gov-field"><div class="gf-label">' + esc(parentInfo.label) + ' (Parent)</div><div class="gf-val">' + esc(parentInfo.name) + '</div></div>' : '') + (accountTypeVal ? '<div class="gov-field"><div class="gf-label">Account Type</div><div class="gf-val">' + esc(accountTypeVal) + '</div></div>' : '') + (accountClassificationVal ? '<div class="gov-field"><div class="gf-label">Account Classification</div><div class="gf-val">' + esc(accountClassificationVal) + '</div></div>' : '') + (accountGeographicalVal ? '<div class="gov-field"><div class="gf-label">Geographical</div><div class="gf-val">' + esc(accountGeographicalVal) + '</div></div>' : '') + (doctorExclusivenessVal ? '<div class="gov-field"><div class="gf-label">Exclusiveness</div><div class="gf-val">' + esc(doctorExclusivenessVal) + '</div></div>' : '') + (positionJobTypeVal ? '<div class="gov-field"><div class="gf-label">Job Type</div><div class="gf-val">' + esc(positionJobTypeVal) + '</div></div>' : '') + (doctorHrCodeVal ? '<div class="gov-field"><div class="gf-label">HR Code</div><div class="gf-val">' + esc(doctorHrCodeVal) + '</div></div>' : '') + (doctorEmailVal ? '<div class="gov-field"><div class="gf-label">Email</div><div class="gf-val">' + esc(doctorEmailVal) + '</div></div>' : '') + (doctorBusinessUnitVal ? '<div class="gov-field"><div class="gf-label">Business Unit</div><div class="gf-val">' + esc(doctorBusinessUnitVal) + '</div></div>' : '') + (doctorSectionVal ? '<div class="gov-field"><div class="gf-label">Section</div><div class="gf-val">' + esc(doctorSectionVal) + '</div></div>' : '') + (doctorSubsectionVal ? '<div class="gov-field"><div class="gf-label">Sub-Section</div><div class="gf-val">' + esc(doctorSubsectionVal) + '</div></div>' : '') + (businessUnitsVal ? '<div class="gov-field"><div class="gf-label">Business Unit</div><div class="gf-val">' + esc(businessUnitsVal) + '</div></div>' : '') + (arabicNameVal ? '<div class="gov-field"><div class="gf-label">Arabic Name</div><div class="gf-val" dir="rtl">' + esc(arabicNameVal) + '</div></div>' : '') + (specialtyRegionVal ? '<div class="gov-field"><div class="gf-label">Region</div><div class="gf-val">' + esc(specialtyRegionVal) + '</div></div>' : '') + locDetailsHtml + orgDetailsHtml + '</div>';
    }
    if (!changeDetailsHtml) changeDetailsHtml = '<div class="gov-empty-note">No additional change details were captured on this request.</div>';
    const childrenHtml = childLinks.length ? childLinks.map(c => '<span class="gov-rel-chip"><span class="grc-type">' + esc(c.label) + '</span>' + esc(c.name) + '</span>').join('') : '<div class="gov-empty-note">No existing records were linked as children on this request.</div>';
    let attachHtml = '';
    if (r.attachments && r.attachments.length) attachHtml += r.attachments.map(a => '<div class="gov-attach-item"><span class="ga-icon">📎</span><span>' + esc(a.name) + '</span></div>').join('');
    if (hasSupportingDoc) {
      const canDownload = r.live && r.dvEntity && r.dvId && !!getXrm();
      attachHtml += '<div class="gov-attach-item"><span class="ga-icon">📎</span><span>Supporting document</span>' + (canDownload ? '<button type="button" class="btn" style="height:24px;padding:0 8px;font-size:10.5px;margin-left:auto" id="govDownloadAttachmentBtn">Download</button>' : '<span class="gf-hint" style="margin-left:auto" title="' + (getXrm() ? 'This request was loaded from sample data, not a live Dataverse record.' : 'No live Dataverse connection (Xrm is not available) — this looks like a standalone preview, not the embedded app.') + '">⚠ Not connected — open in Dataverse to view/download</span>') + '</div>';
    }
    if (!attachHtml) attachHtml = '<div class="gov-empty-note">No attachments on this request.</div>';
    const body = '<div class="gov-section-title">Overview</div>' + '<div class="gov-field-grid">' + '<div class="gov-field"><div class="gf-label">Entity</div><div class="gf-val">' + esc(r.table || '–') + '</div></div>' + '<div class="gov-field"><div class="gf-label">Request Type</div><div class="gf-val">' + esc(r.type || '–') + '</div></div>' + '<div class="gov-field"><div class="gf-label">Current Status</div><div class="gf-val"><span class="gov-badge ' + govStatusClass(r.status) + '">' + esc(r.status) + '</span> · Reviewer: ' + esc(r.approver || '–') + '</div></div>' + '<div class="gov-field"><div class="gf-label">Implementation Status</div><div class="gf-val">' + esc(r.implementationStatus || 'Not Implemented') + '</div></div>' + '<div class="gov-field"><div class="gf-label">Requested By / Submitted</div><div class="gf-val">' + esc(r.requestedBy) + ' · ' + govFmtDate(r.submittedDate) + '</div></div>' + '<div class="gov-field"><div class="gf-label">Requesting Department</div><div class="gf-val">' + esc(r.requestingDepartment || '–') + '</div></div>' + (r.expectedDate ? '<div class="gov-field"><div class="gf-label">Expected Date</div><div class="gf-val">' + govFmtDate(r.expectedDate) + '</div></div>' : '') + (r.live ? '<div class="gov-field"><div class="gf-label">Data Source</div><div class="gf-val">Live Dataverse · ' + esc(r.dvEntity || '') + '</div></div>' : '') + '</div>' + '<div class="gov-section-title">Change Details</div>' + changeDetailsHtml + '<div class="gov-section-title">Related Records</div>' + (parentInfo ? '<div class="gov-field" style="margin-bottom:8px"><div class="gf-label">Parent</div><div style="margin-top:3px"><span class="gov-rel-chip"><span class="grc-type">' + esc(parentInfo.label) + '</span>' + esc(parentInfo.name) + '</span></div></div>' : '') + '<div class="gov-field"><div class="gf-label">Children Linked</div><div style="margin-top:3px">' + childrenHtml + '</div></div>' + '<div class="gov-section-title">' + (isAdd && !r.reason ? 'Description' : 'Justification') + '</div>' + (isAdd && !r.reason ? '' : '<div class="gov-field"><div class="gf-label">Business Justification</div><div class="gf-val">' + esc(r.reason || '–') + '</div></div>') + '<div class="gov-field"><div class="gf-label">Description</div><div class="gf-val">' + esc(r.technical || '–') + '</div></div>' + '<div class="gov-section-title">Attachments</div>' + '<div class="gov-attach-list">' + attachHtml + '</div>' + '<div class="gov-section-title">Approval Timeline</div>' + '<div class="gov-timeline">' + timelineHtml + '</div>' + '<div class="gov-section-title">Comments</div>' + (r.comments.length ? r.comments.map(c => '<div class="gov-comment"><div class="gc-meta">' + esc(c.by) + ' · ' + govFmtDate(c.date) + '</div><div class="gc-text">' + esc(c.text) + '</div></div>').join('') : '<div class="gf-hint">No comments yet.</div>') + '<div class="gov-comment-input"><textarea id="govCommentInput" placeholder="Add a comment…"></textarea><button id="govCommentAdd">Post</button></div>' + '<div class="gov-section-title">Actions</div>' + '<div class="gov-actions">' + actions + '</div>';
    document.getElementById('govDrawerBody').innerHTML = body;
    document.getElementById('govDrawer').classList.add('open');
    document.getElementById('govDrawerBody').querySelectorAll('[data-gov-action]').forEach(btn => {
      btn.addEventListener('click', () => govDoAction(r.id, btn.dataset.govAction));
    });
    const addBtn = document.getElementById('govCommentAdd');
    if (addBtn) addBtn.addEventListener('click', () => govAddComment(r.id));
    const downloadBtn = document.getElementById('govDownloadAttachmentBtn');
    if (downloadBtn) downloadBtn.addEventListener('click', () => govDownloadSupportingDocument(r.dvEntity, r.dvId, downloadBtn));
    const editBtn = document.getElementById('govEditRequestBtn');
    if (editBtn) editBtn.addEventListener('click', () => govStartEditRequest(r.id));
  }
  function closeGovDrawer() {
    GS.selectedId = null;
    document.getElementById('govDrawer').classList.remove('open');
    renderGovernance();
  }
  function govAddComment(id) {
    const r = GS.requests.find(x => x.id === id);
    if (!r) return;
    const ta = document.getElementById('govCommentInput');
    const text = (ta.value || '').trim();
    if (!text) return;
    r.comments.push({
      by: govCurrentUser(),
      date: (new Date).toISOString().slice(0, 10),
      text: text
    });
    openGovDrawer(id);
  }
  async function govDoAction(id, action) {
    try {
      const r = GS.requests.find(x => x.id === id);
      if (!r) return;
      if (action === 'implement') {
        await govMarkImplemented(id);
        return;
      }
      if (action === 'auto-retry') {
        if (!govCanImplementRequest(r)) {
          govToast('You do not have permission to implement this request.');
          return;
        }
        const ok = await govPromptComment('Retry only after checking the target table: if the record already exists, use Mark as Implemented instead. Optional note:', false);
        if (ok === undefined || ok === null) {
          govToast('Retry cancelled.');
          return;
        }
        await govUpdateLiveStatus(r, null, null, null, AUTO_TAG.reset + ' — retry requested by ' + govCurrentUser() + (ok ? ' — ' + ok : '') + ' (by ' + govCurrentUser() + ')');
        GOV_AUTO.done.delete(r.id);
        GOV_AUTO.warned && GOV_AUTO.warned.delete(r.id);
        govToast('Retrying auto-implementation of ' + r.id + '…');
        await govRunAutoImplementation();
        openGovDrawer(id);
        return;
      }
      const today = (new Date).toISOString().slice(0, 10);
      const me = govCurrentUser();
      const isReviewAction = action === 'approve' || action === 'to-final-review' || action === 'approve-bthr' || action === 'approve-clinicalgov' || action === 'reject' || action === 'recommend-approve' || action === 'recommend-reject';
      const actInfo = isReviewAction ? govCanActOnRequest(r) : null;
      if (isReviewAction && !actInfo.can) {
        govToast('You do not have permission to act on this request.');
        return;
      }
      if (action === 'approve' && r.status === CONFIG.governance.labels.requestStatus.pendingBtHr) {
        govToast('This request must go through Final Review before it can be approved.');
        return;
      }
      const toFinalOk = r.status === CONFIG.governance.labels.requestStatus.pendingBtHr && actInfo.role !== 'final' || r.status === CONFIG.governance.labels.requestStatus.pendingEA && actInfo.role === 'ea';
      if (action === 'to-final-review' && !toFinalOk) {
        govToast('Only a request in EA review or BT & HR review can be sent to Final Review.');
        return;
      }
      if (action === 'recommend-approve' || action === 'recommend-reject') {
        const decision = action === 'recommend-approve' ? 'Approve' : 'Reject';
        const comment = await govPromptComment('Optional note with your ' + decision.toLowerCase() + ' recommendation:', false);
        if (comment === undefined) return;
        if (comment === null) {
          govToast('Recommendation cancelled.');
          return;
        }
        const note = 'Stakeholder recommendation: ' + decision + (comment ? ' — ' + comment : '') + ' (by ' + me + ')';
        r.comments.push({
          by: me,
          date: today,
          text: note
        });
        r.history.push({
          label: 'Stakeholder recommended ' + decision,
          by: me,
          date: today,
          note: comment
        });
        try {
          if (r.live) await govAppendReviewerComment(r, note);
        } catch (e) {
          console.warn('Failed to persist stakeholder recommendation', e);
          govToast('Recommendation saved locally, but Dataverse update failed.');
        }
        govToast('Your recommendation was recorded. Enterprise Architecture will make the final decision.');
        openGovDrawer(id);
        return;
      }
      let newStatus = null, newImplementation = null, newReviewRoute = null, newReviewerCommentNote = null;
      const snap = {
        status: r.status,
        approver: r.approver,
        reviewRoute: r.reviewRoute,
        history: r.history.length,
        comments: r.comments.length
      };
      if (action === 'submit') {
        newStatus = 'Pending EA Review';
        r.status = newStatus;
        r.approver = 'Enterprise Architecture';
        r.history.push({
          label: newStatus,
          by: 'System',
          date: today,
          note: 'Routed to Enterprise Architecture for initial review.'
        });
        govToast('Request ' + r.id + ' submitted for EA review.');
      } else if (action === 'to-final-review') {
        const S2 = CONFIG.governance.labels.requestStatus;
        const comment = await govPromptComment('Optional note when sending this request to Final Review:', false);
        if (comment === undefined) return;
        if (comment === null) {
          govToast('Action cancelled.');
          return;
        }
        newStatus = S2.pendingFinalReview;
        const direct = snap.status === S2.pendingEA;
        newReviewerCommentNote = (direct ? 'EA sent directly to Final Review (no stakeholder review)' : 'BT & HR review completed — sent to Final Review') + (comment ? ' — ' + comment : '') + ' (by ' + me + ')';
        r.status = newStatus;
        r.approver = 'Final Review';
        r.history.push({
          label: newStatus,
          by: me,
          date: today,
          note: (comment ? comment + ' — ' : '') + (direct ? 'Sent directly to Final Review by Enterprise Architecture — stakeholder review skipped.' : 'BT & HR review completed; sent to Final Review.')
        });
        if (comment) r.comments.push({
          by: me,
          date: today,
          text: comment
        });
        govToast('Request ' + r.id + ' sent to Final Review.');
      } else if (action === 'approve-bthr' || action === 'approve-clinicalgov') {
        const L = CONFIG.governance.labels.reviewRoute;
        const S2 = CONFIG.governance.labels.requestStatus;
        const routeLabel = action === 'approve-bthr' ? L.btHr : L.clinicalGovernance;
        const comment = await govPromptComment('Optional note when routing this request to ' + routeLabel + ':', false);
        if (comment === undefined) return;
        if (comment === null) {
          govToast('Action cancelled.');
          return;
        }
        newStatus = action === 'approve-bthr' ? S2.pendingBtHr : S2.pendingClinicalGov;
        newReviewRoute = routeLabel;
        newReviewerCommentNote = 'EA routed to ' + routeLabel + (comment ? ' — ' + comment : '') + ' (by ' + me + ')';
        r.status = newStatus;
        r.reviewRoute = routeLabel;
        r.approver = routeLabel;
        r.history.push({
          label: newStatus,
          by: me,
          date: today,
          note: (comment ? comment + ' — ' : '') + 'Routed to ' + routeLabel + ' for review.'
        });
        if (comment) r.comments.push({
          by: me,
          date: today,
          text: comment
        });
        govToast('Request ' + r.id + ' approved by EA and routed to ' + routeLabel + '.');
      } else if (action === 'approve') {
        const skipsReviewByDesign = function() {
          const k = govResolveTypeKey(r.table);
          return k === 'account' || k === 'subAccount';
        }();
        const direct = r.status === CONFIG.governance.labels.requestStatus.pendingEA && !skipsReviewByDesign;
        const comment = await govPromptComment('Optional note for the final approval:', false);
        if (comment === undefined) return;
        if (comment === null) {
          govToast('Action cancelled.');
          return;
        }
        newStatus = 'Approved';
        const atFinal = snap.status === CONFIG.governance.labels.requestStatus.pendingFinalReview;
        newReviewerCommentNote = (atFinal ? 'Approved at Final Review' : 'Approved by Enterprise Architecture') + (direct ? ' (direct approval, no stakeholder review)' : '') + (comment ? ' — ' + comment : '') + ' (by ' + me + ')';
        r.status = newStatus;
        r.approver = atFinal ? 'Final Review' : 'Enterprise Architecture';
        r.history.push({
          label: newStatus,
          by: me,
          date: today,
          note: comment || (atFinal ? 'Final Review approved.' : direct ? 'Approved directly by Enterprise Architecture — stakeholder review skipped.' : 'Final approval recorded by Enterprise Architecture.')
        });
        if (comment) r.comments.push({
          by: me,
          date: today,
          text: comment
        });
        govToast('Request ' + r.id + ' approved.');
      } else if (action === 'reject') {
        const comment = await govPromptComment('Please enter a reason for rejecting this request:', true);
        if (comment === undefined || comment === null) {
          govToast('Rejection cancelled — a reason is required.');
          return;
        }
        newStatus = 'Rejected';
        const rejAtFinal = snap.status === CONFIG.governance.labels.requestStatus.pendingFinalReview;
        newReviewerCommentNote = (rejAtFinal ? 'Rejected at Final Review — ' : 'Rejected by Enterprise Architecture — ') + comment + ' (by ' + me + ')';
        r.status = newStatus;
        r.approver = rejAtFinal ? 'Final Review' : 'Enterprise Architecture';
        r.history.push({
          label: newStatus,
          by: me,
          date: today,
          note: comment
        });
        r.comments.push({
          by: me,
          date: today,
          text: comment
        });
        govToast('Request ' + r.id + ' rejected.');
      }
      try {
        if (r.live) await govUpdateLiveStatus(r, newStatus, newImplementation, newReviewRoute, newReviewerCommentNote);
      } catch (e) {
        const detail = e && e.message || String(e);
        console.warn('Dataverse status update failed', e);
        r.status = snap.status;
        r.approver = snap.approver;
        r.reviewRoute = snap.reviewRoute;
        r.history.length = snap.history;
        r.comments.length = snap.comments;
        govToast(/\b401\b/.test(detail) ? 'Not saved — your Dataverse session has expired. Reload this page (sign in again if asked) and repeat the action.' : 'Not saved — the Dataverse update failed (“' + detail + '”). The request was left unchanged; please try again.', 9e3);
      }
      openGovDrawer(id);
      if (r.status === 'Approved') setTimeout(async () => {
        await loadGovernanceData();
        await govRunAutoImplementation();
        if (S.viewMode === 'governance') {
          renderGovernance();
          if (GS.selectedId) openGovDrawer(GS.selectedId);
        }
      }, 700);
    } catch (e) {
      console.error('Governance action failed', e);
      govToast('Action failed: ' + (e && e.message || e));
    }
  }
  function govToast(msg, ms) {
    const el = document.getElementById('govToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('vis');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('vis'), ms || 2600);
  }
  async function govAccountClassificationId(label) {
    if (!label) return null;
    const t = ACCOUNT_CLASSIFICATION_TABLE;
    const safe = String(label).replace(/'/g, '\'\'');
    const res = await retrieveMultiple(t.entityName, '?$select=' + t.idField + ',' + t.nameField + '&$filter=' + t.nameField + ' eq \'' + safe + '\'&$top=1');
    const rec = (res.entities || [])[0];
    return rec ? rec[t.idField] : null;
  }
  const DOCTOR_HR_LOOKUP_FIELD = 'tax_hrcode';
  const DOCTOR_NAME_FIELD = 'svc_doctornameen';
  const DOCTOR_BU_FIELD = 'ext_bu';
  function govResolveBusinessUnitId(name) {
    const key = String(name || '').trim().toLowerCase();
    const hits = (S.flat.businessUnit || []).filter(n => n && String(n.name || '').trim().toLowerCase() === key);
    if (!hits.length) throw new Error('Business Unit "' + name + '" was not found. Ask the requester to resubmit with a valid Business Unit.');
    if (hits.length > 1) throw new Error('More than one Business Unit is named "' + name + '" - the Doctor\'s Business Unit cannot be resolved unambiguously.');
    return String(hits[0].id).replace(/[{}]/g, '');
  }
  async function govHrEmployeeByCode(code) {
    if (!code) return null;
    const meta = await getEntityMeta(HR_EMPLOYEE_ENTITY);
    const idAttr = meta.PrimaryIdAttribute;
    const run = async (lit, cols) => {
      const res = await retrieveMultiple(HR_EMPLOYEE_ENTITY, '?$select=' + cols + '&$filter=' + HR_EMPLOYEE_CODE_FIELD + ' eq ' + lit + '&$top=1');
      return (res.entities || [])[0] || null;
    };
    const find = async cols => {
      try {
        return await run('\'' + String(code).replace(/'/g, '\'\'') + '\'', cols);
      } catch (e) {
        if (/^\d+$/.test(String(code))) return await run(String(code), cols);
        throw e;
      }
    };
    let rec;
    try {
      rec = await find(idAttr + ',' + HR_EMPLOYEE_EMAIL_FIELD);
    } catch (e) {
      console.warn('Auto-Implementation: could not read ' + HR_EMPLOYEE_EMAIL_FIELD + ' from ' + HR_EMPLOYEE_ENTITY + ' - ' + e.message);
      rec = await find(idAttr);
    }
    if (!rec) return null;
    const em = rec[HR_EMPLOYEE_EMAIL_FIELD];
    return {
      id: String(rec[idAttr]).replace(/[{}]/g, ''),
      email: em === null || em === undefined ? '' : String(em).trim()
    };
  }
  const BULK_MAX_ROWS = 500;
  const BULK_LIST_CAP = 5e3;
  const BK = {
    rows: [],
    spec: null,
    L: null,
    R: null,
    busy: false,
    file: '',
    batch: ''
  };
  const govBulkEl = id => document.getElementById(id);
  function govBulkStatus(msg, isErr) {
    const el = govBulkEl('govBulkStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.style.color = isErr ? '#b3261e' : '';
  }
  function govBulkTypes() {
    return GOV_ENTITY_HIERARCHY.map(e => e.key).filter(t => !GOV_HIDDEN_TOP_LEVEL_TYPES.includes(t));
  }
  function govBulkSpec(type) {
    const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
    if (!def) throw new Error('Unknown entity type.');
    const label = GOV_LABELS[type], isAcct = type === 'account' || type === 'subAccount';
    const cols = [ {
      key: 'name',
      header: 'Name',
      req: true
    } ];
    if (isAcct) cols.push({
      key: 'code',
      header: label + ' Code'
    });
    const parents = type === 'account' ? [] : (def.extraParent ? [ def.extraParent ] : []).concat(def.parentOptions.filter(o => !o.hideInForm));
    const single = (parents.length === 1 || !!def.requireAll) && !def.optional;
    parents.forEach(o => cols.push({
      key: 'parent:' + o.typeKey,
      header: 'Parent ' + o.label,
      req: single && !o.optional,
      kind: 'parent',
      opt: o,
      list: 'parent:' + o.typeKey
    }));
    if (type === 'businessUnit') cols.push({
      key: 'region',
      header: 'Region',
      kind: 'region',
      list: 'region'
    });
    if (type === 'position') cols.push({
      key: 'jobType',
      header: 'Job Type',
      req: true,
      kind: 'list',
      list: 'jobType'
    });
    if (type === 'specialty' || type === 'subspecialty') cols.push({
      key: 'arabic',
      header: type === 'specialty' ? 'Arabic Name' : 'Arabic Sub-specialty Name'
    });
    if (type === 'specialty') cols.push({
      key: 'specRegion',
      header: 'Region',
      kind: 'list',
      list: 'specRegion'
    }, {
      key: 'bus',
      header: 'Business Unit(s)',
      kind: 'bus',
      list: 'bus'
    });
    if (isAcct) {
      cols.push({
        key: 'acctType',
        header: 'Account Type',
        kind: 'list',
        list: 'acctType'
      }, {
        key: 'classification',
        header: 'Account Classification',
        kind: 'list',
        list: 'classification'
      });
      if (type === 'account') cols.push({
        key: 'geo',
        header: 'Geographical',
        kind: 'list',
        list: 'geo'
      });
      cols.push({
        key: 'bus',
        header: 'Business Unit(s)',
        kind: 'bus',
        list: 'bus'
      });
    }
    return {
      type: type,
      label: label,
      def: def,
      cols: cols,
      parents: parents,
      isAcct: isAcct,
      needParent: parents.length > 0 && !def.optional
    };
  }
  async function govBulkLoadLists(spec) {
    const L = {}, R = {}, tbl = CONFIG.tables[spec.type];
    const names = arr => Array.from(new Set((arr || []).map(n => String(n.name || '').trim()).filter(n => n && n !== '(blank)'))).sort((a, b) => a.localeCompare(b));
    for (const c of spec.cols) {
      if (!c.list || c.list in L) continue;
      if (c.list === 'bus') L.bus = names(S.flat.businessUnit); else if (c.list === 'region') L.region = names(S.flat.companyRegion); else if (c.list === 'acctType') L.acctType = (await govLoadChoiceOptions(tbl.entityName, 'crm_accounttype')).map(o => o.label); else if (c.list === 'geo') L.geo = (await govLoadChoiceOptions(tbl.entityName, ACCOUNT_GEOGRAPHICAL_FIELD)).map(o => o.label); else if (c.list === 'specRegion') L.specRegion = (await govLoadChoiceOptions(tbl.entityName, 'ext_region')).map(o => o.label); else if (c.list === 'jobType') {
        let opts = [];
        try {
          opts = (await govLoadChoiceOptions(tbl.entityName, 'hr_jobtype')).map(o => o.label);
        } catch (e) {}
        if (!opts.length) {
          const info = await govLookupInfo(tbl.entityName, 'hr_jobtype'), jm = await getEntityMeta(info.targetEntity);
          const res = await retrieveMultiple(info.targetEntity, '?$select=' + jm.PrimaryNameAttribute);
          opts = (res.entities || []).map(x => String(x[jm.PrimaryNameAttribute] || '').trim()).filter(Boolean);
        }
        L.jobType = Array.from(new Set(opts)).sort((a, b) => a.localeCompare(b));
      } else if (c.list === 'classification') {
        const t = ACCOUNT_CLASSIFICATION_TABLE;
        const res = await retrieveMultiple(t.entityName, '?$select=' + t.idField + ',' + t.nameField + '&$orderby=' + t.nameField + '&$top=2000');
        L.classification = (res.entities || []).map(r => r[t.nameField]).filter(Boolean).map(String);
      } else if (c.kind === 'parent') {
        const o = c.opt;
        const nodes = o.source === 'live' ? (await govLoadLiveParentOptions(o.field, o.nameField)).options : S.flat[o.flatKey] || [];
        const m = new Map;
        nodes.forEach(n => {
          const nm = String(n.pickName || n.name || '').trim();
          if (!nm || nm === '(blank)') return;
          const k = nm.toLowerCase();
          if (!m.has(k)) m.set(k, []);
          m.get(k).push({
            id: n.id,
            name: nm
          });
        });
        R[c.list] = m;
        L[c.list] = Array.from(m.values()).map(a => a[0].name).sort((a, b) => a.localeCompare(b));
      }
    }
    return {
      L: L,
      R: R
    };
  }
  function govBulkDownload(blob, name) {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  }
  function govBulkSheetName(spec) {
    return spec.label.replace(/[\\\/\?\*\[\]:]/g, '').slice(0, 31) || 'Data';
  }
  let _excelJsPromise = null;
  function loadExcelJS() {
    if (typeof ExcelJS !== 'undefined') return Promise.resolve();
    if (!_excelJsPromise) _excelJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
      s.onload = () => resolve();
      s.onerror = () => {
        _excelJsPromise = null;
        reject(new Error('The Excel library did not load.'));
      };
      document.head.appendChild(s);
    });
    return _excelJsPromise;
  }
  async function govBulkBuildTemplate(spec, L) {
    await loadExcelJS();
    const wb = new ExcelJS.Workbook, sheet = govBulkSheetName(spec);
    wb.keywords = 'taxonomy-bulk:' + spec.type;
    const ws = wb.addWorksheet(sheet, {
      views: [ {
        state: 'frozen',
        ySplit: 1
      } ]
    });
    ws.columns = spec.cols.map(c => ({
      header: c.header + (c.req ? ' *' : ''),
      key: c.key,
      width: c.key === 'name' ? 40 : 28
    }));
    const hdr = ws.getRow(1);
    hdr.font = {
      bold: true,
      color: {
        argb: 'FFFFFFFF'
      }
    };
    hdr.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: {
        argb: 'FF1F4E79'
      }
    };
    [ 'name', 'code' ].forEach(k => {
      if (spec.cols.some(c => c.key === k)) ws.getColumn(k).numFmt = '@';
    });
    const listed = c => c.list && L[c.list] && L[c.list].length && L[c.list].length <= BULK_LIST_CAP;
    const pHdrs = spec.cols.filter(c => c.kind === 'parent').map(c => c.header);
    const lines = [ 'How to use this template — ' + spec.label, '• Fill in one ' + spec.label + ' per row on the "' + sheet + '" sheet, starting at row 2. Do not rename, move or delete the header row.', '• Columns marked * are required; the rest are optional.' ];
    if (pHdrs.length > 1) lines.push('• Parent: fill in exactly ONE of ' + pHdrs.join(' / ') + ' per row, using the exact name of an existing record.'); else if (pHdrs.length === 1) lines.push('• ' + pHdrs[0] + ': the exact name of an existing record' + (spec.cols.find(c => c.kind === 'parent') && listed(spec.cols.find(c => c.kind === 'parent')) ? ' (pick it from the dropdown).' : ' (this list is too long to include — type the name exactly; the upload checks it).'));
    if (spec.cols.some(c => c.kind === 'list' && listed(c))) lines.push('• Dropdown columns take one value from the list; the full lists are on the "Valid Values" sheet.');
    if (spec.cols.some(c => c.kind === 'bus')) lines.push('• Business Unit(s): one or more names as listed on "Valid Values", separated by semicolons (;).');
    if (spec.type === 'businessUnit') lines.push('• Region is optional. Any existing Region can be used with any Company.');
    lines.push('• Maximum ' + BULK_MAX_ROWS + ' rows per upload. Each valid row becomes one request sent to Enterprise Architecture for review; rows with problems are highlighted on upload and skipped until fixed.');
    const ins = wb.addWorksheet('Instructions');
    ins.getColumn(1).width = 110;
    lines.forEach((t, i) => {
      const c = ins.getCell(i + 1, 1);
      c.value = t;
      c.alignment = {
        wrapText: true,
        vertical: 'top'
      };
      if (!i) c.font = {
        bold: true,
        size: 13
      };
    });
    const vv = wb.addWorksheet('Valid Values');
    let vi = 0;
    spec.cols.forEach((c, ci) => {
      if (!listed(c)) return;
      vi++;
      vv.getColumn(vi).width = 34;
      const hc = vv.getCell(1, vi);
      hc.value = c.header;
      hc.font = {
        bold: true
      };
      L[c.list].forEach((v, r) => {
        vv.getCell(r + 2, vi).value = v;
      });
      if (c.kind !== 'bus') {
        const vl = String.fromCharCode(64 + vi), wl = String.fromCharCode(65 + ci);
        ws.dataValidations.add(wl + '2:' + wl + (BULK_MAX_ROWS + 1), {
          type: 'list',
          allowBlank: true,
          showErrorMessage: true,
          errorTitle: 'Not a valid option',
          error: 'Please pick a value from the dropdown.',
          formulae: [ '\'Valid Values\'!$' + vl + '$2:$' + vl + '$' + (L[c.list].length + 1) ]
        });
      }
    });
    return wb.xlsx.writeBuffer();
  }
  async function govBulkDownloadTemplate() {
    if (BK.busy) return;
    try {
      const type = govBulkEl('govBulkType').value;
      if (!type) throw new Error('Choose what you\'re adding first.');
      await loadExcelJS();
      govBulkStatus('Preparing template…');
      const spec = govBulkSpec(type), {L: L} = await govBulkLoadLists(spec);
      const buf = await govBulkBuildTemplate(spec, L);
      govBulkDownload(new Blob([ buf ], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }), spec.label.replace(/[^a-z0-9]+/gi, '_') + '_Bulk_Request_Template.xlsx');
      govBulkStatus('Template downloaded.');
    } catch (e) {
      console.warn('Bulk template failed:', e);
      govBulkStatus('Could not build the template: ' + (e && e.message || e), true);
    }
  }
  async function govBulkReadFile(file, spec) {
    await loadExcelJS();
    const wb = new ExcelJS.Workbook;
    await wb.xlsx.load(await file.arrayBuffer());
    const tag = String(wb.keywords || '').match(/taxonomy-bulk:(\w+)/);
    if (tag && tag[1] !== spec.type) throw new Error('This file is the ' + (GOV_LABELS[tag[1]] || tag[1]) + ' template, but ' + spec.label + ' is selected. Pick the matching entity, or download the ' + spec.label + ' template.');
    const ws = wb.getWorksheet(govBulkSheetName(spec)) || wb.worksheets[0];
    if (!ws) throw new Error('The workbook has no sheets.');
    const norm = s => String(s || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const idx = {};
    ws.getRow(1).eachCell({
      includeEmpty: false
    }, (cell, ci) => {
      const c = spec.cols.find(c => norm(c.header) === norm(cell.text));
      if (c) idx[c.key] = ci;
    });
    const missing = spec.cols.filter(c => c.req && !idx[c.key]).map(c => c.header);
    if (!(spec.def && spec.def.requireAll) && spec.parents.length > 1 && !spec.cols.some(c => c.kind === 'parent' && idx[c.key])) missing.push('Parent …');
    if (missing.length) throw new Error('Couldn\'t find the ' + missing.map(m => '"' + m + '"').join(', ') + ' column(s) in row 1 — please use the downloaded ' + spec.label + ' template.');
    const rows = [];
    ws.eachRow({
      includeEmpty: false
    }, (row, rn) => {
      if (rn === 1) return;
      const r = {
        rowNum: rn
      };
      let any = false;
      spec.cols.forEach(c => {
        const v = idx[c.key] ? String(row.getCell(idx[c.key]).text || '').trim() : '';
        r[c.key] = v;
        if (v) any = true;
      });
      if (any) rows.push(r);
    });
    return rows;
  }
  function govBulkPendingNames(type) {
    const cf = CONFIG.governance.fields, rejected = CONFIG.governance.labels.requestStatus.rejected, m = new Map;
    (GS.requests || []).forEach(r => {
      if (r.type !== 'Add' || r.status === rejected || govResolveTypeKey(r.table) !== type) return;
      const stored = cf.entityName ? govFirst(r.raw || {}, [ cf.entityName ], '') : '';
      const t = String(r.title || '').match(/^Add\s+[^:]+:\s*(.+)$/i);
      const nm = (stored || t && t[1].trim() || '').trim().toLowerCase();
      if (nm) m.set(nm, r.id);
    });
    return m;
  }
  function govBulkValidate(rows, spec, L, R) {
    const type = spec.type, tbl = CONFIG.tables[type], flat = S.flat[type] || [], edges = S.edges || [];
    const ci = (list, v) => (list || []).find(x => x.toLowerCase() === String(v).toLowerCase());
    const lc = v => String(v || '').trim().toLowerCase();
    const existing = new Set(flat.map(n => lc(n.name)));
    const usedCodes = new Set(spec.isAcct && tbl && tbl.codeField ? flat.map(n => lc(n.raw && n.raw[tbl.codeField])).filter(Boolean) : []);
    const pending = govBulkPendingNames(type), seenN = new Map, seenC = new Map;
    const pCols = spec.cols.filter(c => c.kind === 'parent');
    rows.forEach(r => {
      r.errors = [];
      r._parent = null;
      r._parents = null;
      r._region = null;
      const nk = lc(r.name);
      if (!r.name) r.errors.push('Name is required'); else {
        if (existing.has(nk)) r.errors.push('A ' + spec.label + ' with this name already exists');
        if (pending.has(nk)) r.errors.push('Already requested (' + pending.get(nk) + ')');
        if (seenN.has(nk)) r.errors.push('Duplicate of row ' + seenN.get(nk)); else seenN.set(nk, r.rowNum);
      }
      if (spec.isAcct && r.code) {
        const ck = lc(r.code);
        if (usedCodes.has(ck)) r.errors.push(spec.label + ' Code already in use');
        if (seenC.has(ck)) r.errors.push('Duplicate ' + spec.label + ' Code (row ' + seenC.get(ck) + ')'); else seenC.set(ck, r.rowNum);
      }
      spec.cols.forEach(c => {
        if (c.kind !== 'list') return;
        if (!r[c.key]) {
          if (c.req) r.errors.push(c.header + ' is required');
          return;
        }
        const m = ci(L[c.list], r[c.key]);
        if (m) r[c.key] = m; else r.errors.push(c.header + ' "' + r[c.key] + '" is not a valid option');
      });
      if (pCols.length) {
        const filled = pCols.filter(c => r[c.key]);
        if (spec.def && spec.def.requireAll) {
          r._parents = [];
          pCols.forEach(c => {
            if (!r[c.key]) {
              if (!(c.opt && c.opt.optional)) r.errors.push(c.header + ' is required');
              return;
            }
            const hits = R[c.list] && R[c.list].get(lc(r[c.key])) || [];
            if (!hits.length) r.errors.push(c.header + ' "' + r[c.key] + '" was not found'); else if (hits.length > 1) r.errors.push(c.header + ' "' + r[c.key] + '" is ambiguous — ' + hits.length + ' records share that name (use the form for this one)'); else {
              r._parents.push({
                opt: c.opt,
                id: hits[0].id
              });
              r[c.key] = hits[0].name;
            }
          });
          r._parent = r._parents[0] || null;
        } else if (!filled.length) {
          if (spec.needParent) r.errors.push(pCols.length > 1 ? 'A parent is required — fill in one of: ' + pCols.map(c => c.header).join(' / ') : pCols[0].header + ' is required');
        } else if (filled.length > 1) r.errors.push('Fill in only one parent (' + filled.map(c => c.header).join(' / ') + ')'); else {
          const c = filled[0], hits = R[c.list] && R[c.list].get(lc(r[c.key])) || [];
          if (!hits.length) r.errors.push(c.header + ' "' + r[c.key] + '" was not found'); else if (hits.length > 1) r.errors.push(c.header + ' "' + r[c.key] + '" is ambiguous — ' + hits.length + ' records share that name (use the form for this one)'); else {
            r._parent = {
              opt: c.opt,
              id: hits[0].id
            };
            r[c.key] = hits[0].name;
          }
        }
      }
      if (type === 'businessUnit' && r.region && r._parent) {
        const companyId = nid(r._parent.id);
        const pick = (nodes, name, linked) => nodes.filter(n => lc(n.name) === lc(name) && linked(n));
        {
          const regs = pick(S.flat.companyRegion || [], r.region, () => true);
          if (regs.length !== 1) r.errors.push(regs.length ? 'Region "' + r.region + '" is ambiguous' : 'Region "' + r.region + '" was not found'); else {
            r._region = regs[0].id;
            r.region = regs[0].name;
          }
        }
      }
      if (r.arabic && r.arabic.length > 200) r.errors.push('Arabic name is longer than 200 characters');
      if (r.bus) {
        const whole = ci(L.bus, r.bus), ok = [], bad = [];
        (whole ? [ whole ] : r.bus.split(/[;\n]/.test(r.bus) ? /[;\n]/ : /,/).map(x => x.trim()).filter(Boolean)).forEach(p => {
          const m = ci(L.bus, p);
          if (m) ok.push(m); else bad.push(p);
        });
        if (bad.length) r.errors.push('Unknown Business Unit: ' + bad.join(', '));
        r.bus = ok.filter((v, i) => ok.indexOf(v) === i).join(', ');
      }
      r.status = r.errors.length ? 'error' : 'ready';
    });
  }
  function govBulkStatusHtml(r) {
    if (r.status === 'ready') return '<span class="gov-bulk-ok">✓ Ready</span>';
    if (r.status === 'sending') return 'Submitting…';
    if (r.status === 'done') return '<span class="gov-bulk-ok">✓ Submitted</span>';
    return '<span class="gov-bulk-err">' + esc(r.errors.join('; ')) + '</span>';
  }
  function govBulkSummary() {
    const c = s => BK.rows.filter(r => r.status === s).length, ready = c('ready'), failed = c('failed'), done = c('done'), err = c('error'), n = ready + failed;
    govBulkEl('govBulkSummary').textContent = BK.rows.length ? BK.rows.length + ' row(s) in ' + BK.file + ' — ' + (done ? done + ' submitted, ' : '') + ready + ' ready, ' + (failed ? failed + ' failed, ' : '') + err + ' with errors (skipped).' : '';
    const btn = govBulkEl('govBulkSubmit');
    btn.disabled = BK.busy || !n;
    btn.textContent = failed && !ready ? 'Retry ' + n + ' failed' : 'Submit ' + n + ' request' + (n === 1 ? '' : 's');
  }
  function govBulkRender() {
    const spec = BK.spec;
    govBulkEl('govBulkPreviewStep').style.display = BK.rows.length && spec ? '' : 'none';
    govBulkEl('govBulkHead').innerHTML = spec ? '<tr><th>Row</th>' + spec.cols.map(c => '<th>' + esc(c.header) + '</th>').join('') + '<th>Status</th></tr>' : '';
    govBulkEl('govBulkBody').innerHTML = spec ? BK.rows.map((r, i) => '<tr data-i="' + i + '"' + (r.status === 'error' || r.status === 'failed' ? ' class="bad"' : '') + '><td>' + r.rowNum + '</td>' + spec.cols.map(c => '<td>' + esc(r[c.key]) + '</td>').join('') + '<td class="gov-bulk-st">' + govBulkStatusHtml(r) + '</td></tr>').join('') : '';
    govBulkSummary();
  }
  function govBulkUpdateRow(i) {
    const tr = govBulkEl('govBulkBody').querySelector('tr[data-i="' + i + '"]'), r = BK.rows[i];
    if (!tr) return;
    tr.className = r.status === 'error' || r.status === 'failed' ? 'bad' : '';
    tr.querySelector('.gov-bulk-st').innerHTML = govBulkStatusHtml(r);
  }
  async function govBulkOnFile(e) {
    const input = e.target, file = input.files && input.files[0];
    if (!file || BK.busy) return;
    try {
      const type = govBulkEl('govBulkType').value;
      if (!type) throw new Error('Choose what you\'re adding first (step 1).');
      await loadExcelJS();
      if (!/\.xlsx$/i.test(file.name)) throw new Error('Please upload the .xlsx template (not .xls or .csv).');
      govBulkStatus('Reading ' + file.name + '…');
      const spec = govBulkSpec(type), rows = await govBulkReadFile(file, spec);
      if (!rows.length) throw new Error('No data rows found — fill in the template starting from row 2.');
      if (rows.length > BULK_MAX_ROWS) throw new Error('Too many rows (' + rows.length + '). The maximum is ' + BULK_MAX_ROWS + ' per upload.');
      const {L: L, R: R} = await govBulkLoadLists(spec);
      BK.spec = spec;
      BK.L = L;
      BK.R = R;
      BK.rows = rows;
      BK.file = file.name;
      BK.batch = 'BULK-' + (new Date).toISOString().replace(/[-:T]/g, '').slice(0, 14);
      govBulkEl('govBulkBarWrap').style.display = 'none';
      govBulkValidate(rows, spec, L, R);
      govBulkRender();
      govBulkStatus('');
    } catch (err) {
      console.warn('Bulk upload read failed:', err);
      BK.rows = [];
      govBulkRender();
      govBulkStatus(err && err.message || String(err), true);
    }
    input.value = '';
  }
  async function govBulkPrepare(spec) {
    const cfg = CONFIG.governance, f = cfg.fields, labels = cfg.labels, ent = cfg.requestWriteEntity, base = {}, lk = {};
    base[f.type] = await govChoiceValue(ent, f.type, labels.requestType.add);
    base[f.table] = await govChoiceValue(ent, f.table, spec.label);
    base[f.status] = await govChoiceValue(ent, f.status, labels.requestStatus.pendingEA);
    base[f.implementationStatus] = await govChoiceValue(ent, f.implementationStatus, labels.implementationStatus.notImplemented);
    const userId = govCurrentUserId();
    if (userId) {
      const ri = await govLookupInfo(ent, f.requestedBy);
      base[ri.navigation + '@odata.bind'] = '/' + ri.targetSet + '(' + userId + ')';
    }
    const dep = await govCurrentUserDepartmentBinding();
    if (dep) base[dep.navigation + '@odata.bind'] = '/' + dep.targetSet + '(' + dep.id + ')';
    for (const c of spec.cols) {
      if (c.kind === 'parent') lk[c.opt.field] = await govLookupInfo(ent, c.opt.field);
      if (c.kind === 'region' && f.businessUnitRegion) lk.region = await govLookupInfo(ent, f.businessUnitRegion);
    }
    return {
      base: base,
      lk: lk
    };
  }
  function govBulkBind1(p, info, id) {
    p[info.navigation + '@odata.bind'] = '/' + info.targetSet + '(' + String(id).replace(/[{}]/g, '') + ')';
  }
  function govBulkRowPayload(prep, r, spec) {
    const f = CONFIG.governance.fields, p = Object.assign({}, prep.base);
    p[f.title] = 'Add ' + spec.label + ': ' + r.name;
    p[f.entityName] = r.name;
    const code = spec.isAcct ? r.code || '' : spec.type === 'specialty' || spec.type === 'subspecialty' ? '' : govGenerateEntityCode(r.name);
    if (code && f.entityCode) p[f.entityCode] = code;
    p[f.technical] = 'Bulk upload ' + BK.batch + ' — row ' + r.rowNum + ' of ' + BK.file;
    if (r._parents && r._parents.length) r._parents.forEach(x => govBulkBind1(p, prep.lk[x.opt.field], x.id)); else if (r._parent) govBulkBind1(p, prep.lk[r._parent.opt.field], r._parent.id);
    if (r._region && prep.lk.region) govBulkBind1(p, prep.lk.region, r._region);
    if (r.arabic && f.arabicName) p[f.arabicName] = r.arabic;
    if (spec.type === 'position' && r.jobType && f.positionJobType) p[f.positionJobType] = r.jobType;
    if (spec.type === 'specialty') {
      if (r.specRegion && f.specialtyRegion) p[f.specialtyRegion] = r.specRegion;
      if (r.bus && f.specialtyBusinessUnits) p[f.specialtyBusinessUnits] = r.bus;
    }
    if (spec.isAcct) {
      if (r.bus && f.accountBusinessUnits) p[f.accountBusinessUnits] = r.bus;
      if (r.acctType && f.accountType) p[f.accountType] = r.acctType;
      if (r.classification && f.accountClassification) p[f.accountClassification] = r.classification;
      if (r.geo && f.accountGeographical) p[f.accountGeographical] = r.geo;
    }
    if (f.batchId) p[f.batchId] = BK.batch;
    return p;
  }
  async function govBulkSubmit() {
    if (BK.busy || !BK.spec) return;
    const spec = BK.spec, cfg = CONFIG.governance, entity = GS.entityName || cfg.requestWriteEntity, xrm = getXrm();
    if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) {
      govBulkStatus('Bulk upload needs a live Dataverse connection (Xrm.WebApi.createRecord is not available).', true);
      return;
    }
    const todo = BK.rows.map((r, i) => ({
      r: r,
      i: i
    })).filter(x => x.r.status === 'ready' || x.r.status === 'failed');
    if (!todo.length) return;
    BK.busy = true;
    govBulkSummary();
    const pending = govBulkPendingNames(spec.type), bar = govBulkEl('govBulkBar');
    govBulkEl('govBulkBarWrap').style.display = '';
    bar.style.width = '0';
    let ok = 0, fail = 0, n = 0;
    try {
      const prep = await govBulkPrepare(spec);
      for (const {r: r, i: i} of todo) {
        if (r.status === 'failed' && pending.has(String(r.name).toLowerCase())) {
          r.status = 'done';
          ok++;
        } else {
          r.status = 'sending';
          govBulkUpdateRow(i);
          govBulkStatus('Submitting ' + (n + 1) + ' of ' + todo.length + '…');
          try {
            await xrm.WebApi.createRecord(entity, govBulkRowPayload(prep, r, spec));
            r.status = 'done';
            ok++;
          } catch (e) {
            r.status = 'failed';
            r.errors = [ e && e.message || String(e) ];
            fail++;
          }
        }
        n++;
        bar.style.width = Math.round(n / todo.length * 100) + '%';
        govBulkUpdateRow(i);
      }
    } catch (e) {
      console.warn('Bulk upload could not start:', e);
      govBulkStatus('Could not start the upload: ' + (e && e.message || e), true);
      BK.busy = false;
      govBulkSummary();
      return;
    }
    BK.busy = false;
    try {
      await loadGovernanceData();
      renderGovernance();
    } catch (e) {
      console.warn('Refresh after bulk upload failed:', e);
    }
    govBulkSummary();
    const msg = ok + ' ' + spec.label + ' request' + (ok === 1 ? '' : 's') + ' submitted' + (fail ? ', ' + fail + ' failed — fix and retry' : '') + ' (batch ' + BK.batch + ').';
    govBulkStatus(msg, !!fail);
    govToast(msg);
  }
  function govBulkOnType() {
    if (BK.busy) return;
    const type = govBulkEl('govBulkType').value, hint = govBulkEl('govBulkTypeHint');
    BK.rows = [];
    BK.spec = null;
    BK.file = '';
    govBulkEl('govBulkFile').value = '';
    govBulkEl('govBulkBarWrap').style.display = 'none';
    govBulkStatus('');
    govBulkEl('govBulkTemplate').disabled = !type;
    if (type) {
      const spec = govBulkSpec(type);
      hint.textContent = 'Template columns: ' + spec.cols.map(c => c.header + (c.req ? ' *' : '')).join(', ') + (spec.parents.length > 1 ? ' — fill in exactly one parent column per row.' : '.');
    } else {
      hint.textContent = 'Each entity has its own template with its own columns.';
    }
    govBulkRender();
  }
  function govBulkReset() {
    BK.rows = [];
    BK.spec = null;
    BK.file = '';
    BK.batch = '';
    govBulkEl('govBulkFile').value = '';
    govBulkEl('govBulkBarWrap').style.display = 'none';
    govBulkEl('govBulkBar').style.width = '0';
    const sel = govBulkEl('govBulkType');
    if (sel.options.length < 2) sel.innerHTML = '<option value="">Select an entity…</option>' + govBulkTypes().map(t => '<option value="' + t + '">' + esc(GOV_LABELS[t]) + '</option>').join('');
    const cur = (govBulkEl('govFEntityType') || {}).value || '';
    sel.value = govBulkTypes().includes(cur) ? cur : '';
    govBulkOnType();
  }
  function govBulkOpen(e) {
    if (e && e.preventDefault) e.preventDefault();
    govBulkReset();
    govBulkEl('govBulkOverlay').classList.add('open');
  }
  function govBulkClose() {
    if (BK.busy) {
      govBulkStatus('Please wait — submission is still in progress.', true);
      return;
    }
    govBulkEl('govBulkOverlay').classList.remove('open');
  }
  function govBulkBind() {
    [ 'govBulkOpenBtn', 'govBulkOpenLink' ].forEach(id => {
      const el = govBulkEl(id);
      if (el) el.addEventListener('click', govBulkOpen);
    });
    govBulkEl('govBulkClose').addEventListener('click', govBulkClose);
    govBulkEl('govBulkCancel').addEventListener('click', govBulkClose);
    govBulkEl('govBulkType').addEventListener('change', govBulkOnType);
    govBulkEl('govBulkTemplate').addEventListener('click', govBulkDownloadTemplate);
    govBulkEl('govBulkFile').addEventListener('change', govBulkOnFile);
    govBulkEl('govBulkSubmit').addEventListener('click', govBulkSubmit);
  }
  function bindGovernanceEvents() {
    form.bind();
    document.getElementById('govNewBtn').addEventListener('click', openGovModal);
    govBulkBind();
    document.getElementById('govDrawerClose').addEventListener('click', closeGovDrawer);
    document.getElementById('govDrawer').addEventListener('click', function(e) {
      if (e.target === this) closeGovDrawer();
    });
    document.querySelectorAll('.gov-card').forEach(c => {
      c.addEventListener('click', () => {
        GS.filter = c.dataset.govFilter;
        renderGovernance();
      });
    });
    document.querySelectorAll('.gov-chip[data-gov-filter]').forEach(c => {
      c.addEventListener('click', () => {
        GS.filter = c.dataset.govFilter;
        renderGovernance();
      });
    });
  }
  const ERP_DATA = {
    root: '',
    functions: [],
    categories: [],
    departments: [],
    uniqueNames: [],
    fnToCategory: [],
    catToDept: [],
    deptToUnique: []
  };
  function renderERP() {
    const wrap = document.getElementById('erpWrap');
    const svg = document.getElementById('erpSvg');
    if (!wrap || !svg) return;
    Array.from(wrap.children).forEach(ch => {
      if (ch !== svg) ch.remove();
    });
    svg.innerHTML = '';
    const rectW = wrap.getBoundingClientRect().width;
    const W = Math.max(rectW || 1200, 1180);
    const NODE_W = 130;
    const NODE_H = 44;
    const ROOT_W = 190;
    const totalH = 610;
    wrap.style.height = totalH + 'px';
    wrap.style.minHeight = totalH + 'px';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + totalH);
    svg.setAttribute('width', W);
    svg.setAttribute('height', totalH);
    svg.style.width = W + 'px';
    svg.style.height = totalH + 'px';
    const rowY = {
      root: 44,
      fn: 165,
      cat: 285,
      dept: 410,
      unique: 535
    };
    function xPct(p) {
      return W * p;
    }
    function createBand(y, h) {
      const band = document.createElement('div');
      band.style.cssText = `position:absolute;left:18px;right:18px;top:${y}px;height:${h}px;background:#f7faf6;border-radius:0;z-index:0;pointer-events:none;`;
      wrap.appendChild(band);
    }
    createBand(18, 56);
    createBand(rowY.cat - 28, 56);
    createBand(rowY.unique - 28, 56);
    function placeManual(items, y, positions, nodeW) {
      return items.map((item, i) => {
        const w = nodeW || NODE_W;
        const cx = xPct(positions[i]);
        return {
          ...item,
          x: cx - w / 2,
          y: y - NODE_H / 2,
          cx: cx,
          cy: y,
          w: w,
          h: NODE_H
        };
      });
    }
    const rootNode = {
      id: 'root',
      name: ERP_DATA.root,
      x: (W - ROOT_W) / 2,
      y: rowY.root - NODE_H / 2,
      cx: W / 2,
      cy: rowY.root,
      w: ROOT_W,
      h: NODE_H + 4
    };
    const fnNodes = placeManual(ERP_DATA.functions, rowY.fn, [ .085, .205, .315, .425, .515, .625, .735, .845, .955 ], NODE_W);
    const catNodes = placeManual(ERP_DATA.categories, rowY.cat, [ .075, .415, .535, .865 ], 140);
    const deptNodes = placeManual(ERP_DATA.departments, rowY.dept, [ .245, .365, .615, .725, .845 ], 140);
    const uNodes = placeManual(ERP_DATA.uniqueNames, rowY.unique, [ .075, .205, .315, .425, .525, .625, .735, .845, .955 ], 130);
    const nodeMap = {
      root: rootNode
    };
    [ ...fnNodes, ...catNodes, ...deptNodes, ...uNodes ].forEach(n => {
      nodeMap[n.id] = n;
    });
    function makeNode(item, cls, extraStyle) {
      const div = document.createElement('div');
      div.className = 'erp-node ' + cls;
      div.id = 'erp-' + item.id;
      div.textContent = item.name;
      div.style.left = item.x + 'px';
      div.style.top = item.y + 'px';
      div.style.width = item.w + 'px';
      div.style.minHeight = item.h + 'px';
      div.style.zIndex = 3;
      if (extraStyle) div.style.cssText += extraStyle;
      div.addEventListener('click', () => erpSelect(item));
      div.title = item.name.replace(/\n/g, ' ');
      wrap.appendChild(div);
      return div;
    }
    function edgePoint(n, side) {
      if (side === 'bottom') return {
        x: n.cx,
        y: n.y + n.h
      };
      if (side === 'top') return {
        x: n.cx,
        y: n.y
      };
      if (side === 'left') return {
        x: n.x,
        y: n.cy
      };
      if (side === 'right') return {
        x: n.x + n.w,
        y: n.cy
      };
      return {
        x: n.cx,
        y: n.cy
      };
    }
    function drawPath(x1, y1, x2, y2, opt) {
      const o = opt || {};
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const midY = y1 + (y2 - y1) * .52;
      path.setAttribute('d', `M${x1},${y1} C${x1},${midY} ${x2},${midY} ${x2},${y2}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', o.color || '#a9c4a7');
      path.setAttribute('stroke-width', o.width || '1.05');
      path.setAttribute('opacity', o.opacity || '.72');
      if (o.dashed) path.setAttribute('stroke-dasharray', '5 5');
      path.setAttribute('stroke-linecap', 'round');
      svg.appendChild(path);
      if (o.arrow !== false) {
        const angle = Math.atan2(y2 - midY, x2 - x2);
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        const size = 5.5;
        const pts = [ [ x2, y2 ], [ x2 - size, y2 - size - 1 ], [ x2 + size, y2 - size - 1 ] ].map(p => p.join(',')).join(' ');
        marker.setAttribute('points', pts);
        marker.setAttribute('fill', o.color || '#a9c4a7');
        marker.setAttribute('opacity', o.opacity || '.72');
        svg.appendChild(marker);
      }
    }
    function connect(fromId, toId, type) {
      const a = nodeMap[fromId], b = nodeMap[toId];
      if (!a || !b) return;
      const p1 = edgePoint(a, 'bottom');
      const p2 = edgePoint(b, 'top');
      const primary = type === 'primary';
      drawPath(p1.x, p1.y, p2.x, p2.y, {
        color: primary ? '#9dbb9b' : '#b8d2b5',
        width: primary ? '1.2' : '1',
        opacity: primary ? '.78' : '.62',
        dashed: !primary
      });
    }
    fnNodes.forEach(fn => connect('root', fn.id, 'primary'));
    ERP_DATA.fnToCategory.forEach(e => connect(e.from, e.to, e.type));
    ERP_DATA.catToDept.forEach(e => connect(e.from, e.to, e.type));
    ERP_DATA.deptToUnique.forEach(e => connect(e.from, e.to, e.type));
    makeNode(rootNode, 'root', 'font-size:12px;font-weight:700;height:38px;');
    fnNodes.forEach(n => {
      const cls = 'function-node' + (n.highlight ? ' highlighted' : '');
      makeNode(n, cls, '');
    });
    catNodes.forEach(n => {
      const cls = n.style === 'teal' ? 'category-node-teal' : 'category-node-gold';
      makeNode(n, cls, '');
    });
    deptNodes.forEach(n => makeNode(n, 'dept-node', ''));
    uNodes.forEach(n => makeNode(n, 'unique-node', 'font-style:italic;font-size:9px;'));
  }
  function erpSelect(item) {
    erpSelected = item;
    document.querySelectorAll('.erp-node').forEach(el => el.classList.remove('sel'));
    const el = document.getElementById('erp-' + item.id);
    if (el) el.classList.add('sel');
  }
  window.addEventListener('resize', function() {
    if (S.viewMode === 'erp') renderERP();
  });
  (function() {
    const erpWrapEl = document.getElementById('erpWrap');
    if (erpWrapEl && 'ResizeObserver' in window) {
      let erpResizeFrame = null;
      const ro = new ResizeObserver(() => {
        if (S.viewMode !== 'erp') return;
        if (erpResizeFrame) cancelAnimationFrame(erpResizeFrame);
        erpResizeFrame = requestAnimationFrame(() => renderERP());
      });
      ro.observe(erpWrapEl);
    }
  })();
  console.log('OrgMaster is ready');
  let NEW_ERD_ENTITIES = [];
  let NEW_ERD_RELS = [];
  const NE_CARD_W = 320, NE_COL_GAP = 110, NE_ROW_GAP = 40, NE_BLOCK_GAP = 110;
  function neModuleOf(type) {
    if (COMMERCIAL_TREE_FILTER_KEYS.indexOf(type) !== -1 || type === 'subAccount') return 'commercial';
    if (CLINICAL_TREE_FILTER_KEYS.indexOf(type) !== -1 || type === 'doctor') return 'clinical';
    return 'org';
  }
  function neTableLabel(type) {
    return CONFIG.tables[type] && CONFIG.tables[type].typeLabel || LABELS[type] || type;
  }
  async function neLoadMeta() {
    let base;
    try {
      base = clientUrl();
    } catch (e) {
      return null;
    }
    const jobs = Object.keys(CONFIG.tables).map(type => [ type, async () => {
      const en = CONFIG.tables[type].entityName;
      try {
        const url = base + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + en + '\')?$select=LogicalName,PrimaryIdAttribute,PrimaryNameAttribute,Description' + '&$expand=Attributes($select=LogicalName,AttributeType,IsCustomAttribute,AttributeOf,RequiredLevel),ManyToOneRelationships($select=ReferencingAttribute,ReferencedEntity,SchemaName)';
        return await fetchMeta(url);
      } catch (e) {
        console.info('ERD metadata unavailable for ' + en + ':', e && e.message || e);
        return null;
      }
    } ]);
    const out = await runLimited(jobs, 4);
    return Object.keys(out).some(k => out[k]) ? out : null;
  }
  function neAttrTypeLabel(a, isPrimaryName, lookupTarget, typeByEntity) {
    const t = a.AttributeType;
    if (t === 'Uniqueidentifier') return 'GUID';
    if (t === 'String') return isPrimaryName ? 'Text (Primary Name)' : 'Text';
    if (t === 'Memo') return 'Multiline text';
    if (t === 'Picklist' || t === 'State' || t === 'Status' || t === 'Boolean') return 'Choice';
    if (t === 'Integer' || t === 'BigInt') return 'Whole number';
    if (t === 'Decimal' || t === 'Double') return 'Decimal';
    if (t === 'Money') return 'Currency';
    if (t === 'DateTime') return 'Date/time';
    if (t === 'Lookup' || t === 'Customer' || t === 'Owner') {
      if (!lookupTarget) return 'Lookup';
      const tt = typeByEntity[lookupTarget];
      return 'Lookup → ' + (tt ? neTableLabel(tt) : lookupTarget);
    }
    return String(t || '');
  }
  function neBuildModel(meta) {
    meta = meta || {};
    const types = Object.keys(CONFIG.tables);
    const typeByEntity = {};
    types.forEach(t => {
      typeByEntity[CONFIG.tables[t].entityName] = t;
    });
    const relMap = new Map;
    function addRel(parentEnt, childEnt, attr, nullable) {
      if (!parentEnt || !childEnt || parentEnt === childEnt) return;
      const key = parentEnt + '|' + childEnt;
      let r = relMap.get(key);
      if (!r) {
        r = {
          a: parentEnt,
          b: childEnt,
          attrs: [],
          nullable: true
        };
        relMap.set(key, r);
      }
      if (attr && r.attrs.indexOf(attr) === -1) r.attrs.push(attr);
      if (!nullable) r.nullable = false;
    }
    Object.keys(CONFIG.relationships).forEach(k => {
      const rel = CONFIG.relationships[k], p = CONFIG.tables[rel.parent], c = CONFIG.tables[rel.child];
      if (p && c) addRel(p.entityName, c.entityName, rel.lookupAttribute || '', !!rel.optionalLink);
    });
    types.forEach(t => {
      const m = meta[t];
      if (!m) return;
      const attrs = {};
      (m.Attributes || []).forEach(a => {
        attrs[a.LogicalName] = a;
      });
      (m.ManyToOneRelationships || []).forEach(r => {
        const parentEnt = String(r.ReferencedEntity || '').toLowerCase();
        if (!typeByEntity[parentEnt]) return;
        const at = attrs[r.ReferencingAttribute];
        if (!at || !at.IsCustomAttribute) return;
        const lvl = at.RequiredLevel && at.RequiredLevel.Value;
        addRel(parentEnt, CONFIG.tables[t].entityName, r.ReferencingAttribute, !(lvl === 'SystemRequired' || lvl === 'ApplicationRequired'));
      });
    });
    const rels = Array.from(relMap.values()).map(r => ({
      a: r.a,
      b: r.b,
      lbl: '1 : N' + (r.nullable ? ' — nullable' : '') + (r.attrs.length ? ' · via ' + r.attrs.slice(0, 2).join(', ') + (r.attrs.length > 2 ? ' +' + (r.attrs.length - 2) : '') : '')
    }));
    const entities = types.map(t => {
      const tbl = CONFIG.tables[t], m = meta[t], en = tbl.entityName;
      let fields = [];
      if (m) {
        const pk = m.PrimaryIdAttribute, pn = m.PrimaryNameAttribute, target = {};
        (m.ManyToOneRelationships || []).forEach(r => {
          if (!target[r.ReferencingAttribute]) target[r.ReferencingAttribute] = String(r.ReferencedEntity || '').toLowerCase();
        });
        (m.Attributes || []).forEach(a => {
          if (a.AttributeOf) return;
          const ty = a.AttributeType, ln = a.LogicalName;
          if (ty === 'Virtual' || ty === 'EntityName' || ty === 'ManagedProperty') return;
          if (!(ln === pk || ln === pn || a.IsCustomAttribute || ln === 'statuscode')) return;
          const f = {
            n: ln,
            t: neAttrTypeLabel(a, ln === pn, target[ln], typeByEntity)
          };
          if (ln === pk) f.pk = 1;
          if (ty === 'Lookup' || ty === 'Customer') f.fk = 1;
          f._rank = ln === pk ? 0 : ln === pn ? 1 : f.fk ? 2 : ln === 'statuscode' ? 4 : 3;
          fields.push(f);
        });
        fields.sort((x, y) => x._rank - y._rank || x.n.localeCompare(y.n));
        fields.forEach(f => {
          delete f._rank;
        });
      }
      if (!fields.length) {
        fields.push({
          n: en + 'id',
          t: 'GUID',
          pk: 1
        });
        fields.push({
          n: tbl.nameField || 'Name',
          t: 'Text (Primary Name)'
        });
        if (tbl.codeField) fields.push({
          n: tbl.codeField,
          t: 'Text'
        });
        Object.keys(CONFIG.relationships).forEach(k => {
          const rel = CONFIG.relationships[k];
          if (rel.child !== t || !CONFIG.tables[rel.parent]) return;
          fields.push({
            n: rel.lookupAttribute || CONFIG.tables[rel.parent].entityName,
            t: 'Lookup → ' + neTableLabel(rel.parent) + (rel.optionalLink ? ' (nullable)' : ''),
            fk: 1
          });
        });
        fields.push({
          n: 'statuscode',
          t: 'Choice'
        });
      }
      const parents = rels.filter(r => r.b === en).map(r => neTableLabel(typeByEntity[r.a])), children = rels.filter(r => r.a === en).map(r => neTableLabel(typeByEntity[r.b]));
      const own = m && m.Description && m.Description.UserLocalizedLabel && m.Description.UserLocalizedLabel.Label;
      const desc = (own ? own + ' ' : '') + 'Table: ' + en + '. ' + (parents.length ? 'Links up to ' + parents.join(', ') + '. ' : 'A root/reference table with no parent. ') + (children.length ? 'Parent of ' + children.join(', ') + '.' : '');
      const st = S.connectionStatus && S.connectionStatus[t];
      const e = {
        id: en,
        type: t,
        mod: neModuleOf(t),
        label: neTableLabel(t),
        desc: desc.trim(),
        fields: fields,
        x: 0,
        y: 0
      };
      if (st && st.loaded && typeof st.count === 'number') e.count = st.count;
      return e;
    });
    neAutoLayout(entities, rels);
    NEW_ERD_ENTITIES = entities;
    NEW_ERD_RELS = rels;
  }
  function neAutoLayout(entities, rels) {
    const idx = {};
    entities.forEach(e => {
      idx[e.id] = e;
    });
    const parentsOf = {};
    entities.forEach(e => {
      parentsOf[e.id] = [];
    });
    rels.forEach(r => {
      if (idx[r.a] && idx[r.b]) parentsOf[r.b].push(r.a);
    });
    const depth = {};
    function dep(id, stack) {
      if (depth[id] !== undefined) return depth[id];
      if (stack.indexOf(id) !== -1) return 0;
      let v = 0;
      parentsOf[id].forEach(p => {
        v = Math.max(v, dep(p, stack.concat(id)) + 1);
      });
      depth[id] = v;
      return v;
    }
    entities.forEach(e => dep(e.id, []));
    const cardH = e => 52 + Math.min(310, Math.min(e.fields.length, 18) * 21 + (e.fields.length > 18 ? 20 : 0)) + 38;
    let top = 30, maxX = 0;
    [ 'org', 'commercial', 'clinical' ].forEach(mod => {
      const list = entities.filter(e => e.mod === mod);
      if (!list.length) return;
      const maxD = Math.max.apply(null, list.map(e => depth[e.id]));
      let bottom = top;
      for (let d = 0; d <= maxD; d++) {
        const col = list.filter(e => depth[e.id] === d);
        col.forEach(e => {
          const ps = parentsOf[e.id].map(id => idx[id]).filter(x => x && x.mod === mod && x._placed);
          e._want = ps.length ? ps.reduce((a, x) => a + x.y, 0) / ps.length : top;
        });
        col.sort((x, y) => x._want - y._want || x.label.localeCompare(y.label));
        let y = top;
        col.forEach(e => {
          e.y = Math.max(y, e._want);
          e.x = 30 + d * (NE_CARD_W + NE_COL_GAP);
          e._placed = true;
          y = e.y + cardH(e) + NE_ROW_GAP;
          bottom = Math.max(bottom, e.y + cardH(e));
          maxX = Math.max(maxX, e.x + NE_CARD_W);
        });
      }
      top = bottom + NE_BLOCK_GAP;
    });
    entities.forEach(e => {
      delete e._placed;
      delete e._want;
    });
    NE.w = maxX + 60;
    NE.h = top;
  }
  function neRebuildCards() {
    const canvas = document.getElementById('newErdCanvas');
    if (!canvas) return;
    canvas.querySelectorAll('.erdx-card').forEach(c => c.remove());
    NE.cards = {};
    NE.sel = null;
    NEW_ERD_ENTITIES.forEach(neCreateCard);
    neClosePanel();
    const q = document.getElementById('newErdSearch');
    if (q && q.value) neSearch(q.value);
  }
  let neMetaStarted = false;
  async function neEnrichFromDataverse() {
    if (neMetaStarted) return;
    neMetaStarted = true;
    try {
      const meta = await neLoadMeta();
      if (!meta) return;
      neBuildModel(meta);
      neRebuildCards();
      setTimeout(neDrawLines, 60);
    } catch (e) {
      console.info('ERD live metadata could not be applied:', e && e.message || e);
    }
  }
  const NEW_ERD_MOD = {
    org: {
      bg: '#4a7c59',
      border: '#d6ddd4',
      tag: 'ORGANIZATION',
      text: '#fff'
    },
    rel: {
      bg: '#b8860b',
      border: '#e7d0b0',
      tag: 'RELATIONSHIP / BRIDGE',
      text: '#fff'
    },
    assign: {
      bg: '#d4854a',
      border: '#e7d0b0',
      tag: 'ASSIGNMENT',
      text: '#fff'
    },
    clinical: {
      bg: '#7b2d8b',
      border: '#e7d0b0',
      tag: 'CLINICAL TAXONOMY',
      text: '#fff'
    },
    commercial: {
      bg: '#1f6f8b',
      border: '#bcd6df',
      tag: 'COMMERCIAL / CRM',
      text: '#fff'
    }
  };
  const NEW_ERD_LEGEND = [ [ 'org', 'Organization' ], [ 'rel', 'Relationship / Bridge' ], [ 'assign', 'Assignment' ], [ 'clinical', 'Clinical Taxonomy' ], [ 'commercial', 'Commercial / CRM' ] ];
  const NE = {
    ready: false,
    scale: .58,
    px: 30,
    py: 25,
    drag: false,
    lx: 0,
    ly: 0,
    sel: null,
    cards: {}
  };
  function neTypeLabel(t) {
    if (!t) return '';
    return String(t).startsWith('Choice') ? 'Choice' : String(t).length > 34 ? String(t).slice(0, 32) + '…' : String(t);
  }
  function neApplyTransform() {
    const canvas = document.getElementById('newErdCanvas'), zl = document.getElementById('newErdZoomLabel');
    if (!canvas) return;
    canvas.style.transform = `translate(${NE.px}px,${NE.py}px) scale(${NE.scale})`;
    if (zl) zl.textContent = Math.round(NE.scale * 100) + '%';
  }
  function neGC(id) {
    const c = NE.cards[id];
    if (!c) return null;
    const l = parseFloat(c.style.left), t = parseFloat(c.style.top);
    return {
      x: l + c.offsetWidth / 2,
      y: t + c.offsetHeight / 2,
      l: l,
      t: t,
      w: c.offsetWidth,
      h: c.offsetHeight
    };
  }
  function neDrawLines() {
    const svg = document.getElementById('newErdSvg');
    if (!svg) return;
    svg.innerHTML = '';
    svg.style.width = (NE.w || 2200) + 'px';
    svg.style.height = (NE.h || 1750) + 'px';
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const mk = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    mk.setAttribute('id', 'neArr');
    mk.setAttribute('viewBox', '0 0 10 10');
    mk.setAttribute('refX', '10');
    mk.setAttribute('refY', '5');
    mk.setAttribute('markerWidth', '6');
    mk.setAttribute('markerHeight', '6');
    mk.setAttribute('orient', 'auto');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M 0 0 L 10 5 L 0 10 Z');
    p.setAttribute('fill', '#a67c52');
    mk.appendChild(p);
    defs.appendChild(mk);
    svg.appendChild(defs);
    NEW_ERD_RELS.forEach(r => {
      if (!r || !r.a || !r.b) return;
      const A = neGC(r.a), B = neGC(r.b);
      if (!A || !B) return;
      const hl = NE.sel && (r.a === NE.sel || r.b === NE.sel);
      const dx = B.x - A.x, dy = B.y - A.y;
      let x1, y1, x2, y2;
      if (Math.abs(dx) > Math.abs(dy)) {
        x1 = dx > 0 ? A.l + A.w : A.l;
        x2 = dx > 0 ? B.l : B.l + B.w;
        y1 = A.y;
        y2 = B.y;
      } else {
        y1 = dy > 0 ? A.t + A.h : A.t;
        y2 = dy > 0 ? B.t : B.t + B.h;
        x1 = A.x;
        x2 = B.x;
      }
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      if (Math.abs(dx) > Math.abs(dy)) {
        const mx = (x1 + x2) / 2;
        path.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
      } else {
        const my = (y1 + y2) / 2;
        path.setAttribute('d', `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`);
      }
      path.setAttribute('stroke', hl ? '#8b6b46' : '#8b968b');
      path.setAttribute('stroke-width', hl ? '2.6' : '1.25');
      path.setAttribute('fill', 'none');
      path.setAttribute('opacity', hl ? '1' : '.85');
      if (hl) path.setAttribute('marker-end', 'url(#neArr)');
      svg.appendChild(path);
      if (hl && r.lbl) {
        const lx = (x1 + x2) / 2, ly = (y1 + y2) / 2 - 4, tw = Math.min(String(r.lbl).length * 5.6 + 12, 250);
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bg.setAttribute('x', lx - tw / 2);
        bg.setAttribute('y', ly - 12);
        bg.setAttribute('width', tw);
        bg.setAttribute('height', 16);
        bg.setAttribute('rx', '5');
        bg.setAttribute('fill', '#fff7ec');
        bg.setAttribute('stroke', '#ead6b8');
        svg.appendChild(bg);
        const tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        tx.setAttribute('x', lx);
        tx.setAttribute('y', ly + 1);
        tx.setAttribute('text-anchor', 'middle');
        tx.setAttribute('font-size', '9.5');
        tx.setAttribute('fill', '#7b4f2d');
        tx.setAttribute('font-weight', '700');
        tx.setAttribute('font-family', 'Segoe UI,sans-serif');
        tx.textContent = String(r.lbl).length > 34 ? String(r.lbl).substring(0, 32) + '…' : r.lbl;
        svg.appendChild(tx);
      }
    });
  }
  function neCreateCard(e) {
    const canvas = document.getElementById('newErdCanvas');
    if (!canvas) return;
    const mod = NEW_ERD_MOD[e.mod] || NEW_ERD_MOD.core;
    const card = document.createElement('div');
    card.className = 'erdx-card';
    card.id = 'ne-' + e.id;
    card.style.left = e.x + 'px';
    card.style.top = e.y + 'px';
    const show = (e.fields || []).slice(0, 18), more = (e.fields || []).length - show.length;
    const rows = show.map(f => `<div class="erdx-field"><span class="erdx-field-name">${f.pk ? '<span style="color:#be185d;font-size:8px;font-weight:900;margin-right:2px">PK</span>' : ''}${f.fk ? '<span style="color:#c2410c;font-size:8px;font-weight:900;margin-right:2px">FK</span>' : ''}${f.n}</span><span class="erdx-field-type">${neTypeLabel(f.t)}</span></div>`).join('');
    card.innerHTML = `<div class="erdx-card-head" style="background:${mod.bg}"><div><h3>${e.label}</h3><div class="erdx-card-sub">${e.id}</div></div>${typeof e.count === 'number' ? '<span class="erdx-count">' + e.count.toLocaleString() + ' rows</span>' : ''}</div>\n    <div class="erdx-fields"><div class="ne-fields-wrap">${rows}${more > 0 ? '<div class="erdx-more">+' + more + ' fields</div>' : ''}</div><button class="erdx-collapse">Collapse</button></div>`;
    card.querySelector('.erdx-collapse').addEventListener('click', ev => {
      ev.stopPropagation();
      const wrap = card.querySelector('.ne-fields-wrap');
      if (wrap.style.display === 'none') {
        wrap.style.display = '';
        ev.target.textContent = 'Collapse';
      } else {
        wrap.style.display = 'none';
        ev.target.textContent = 'Expand';
      }
      neDrawLines();
    });
    card.addEventListener('click', ev => {
      ev.stopPropagation();
      neSelect(e.id);
    });
    let dragging = false, dsx = 0, dsy = 0, dox = 0, doy = 0;
    function onDragMove(ev) {
      if (!dragging) return;
      card.style.left = dox + (ev.clientX - dsx) / NE.scale + 'px';
      card.style.top = doy + (ev.clientY - dsy) / NE.scale + 'px';
      neDrawLines();
    }
    function onDragEnd() {
      if (!dragging) return;
      dragging = false;
      document.removeEventListener('mousemove', onDragMove);
      document.removeEventListener('mouseup', onDragEnd);
    }
    card.addEventListener('mousedown', ev => {
      if (ev.target.tagName === 'BUTTON') return;
      dragging = true;
      dsx = ev.clientX;
      dsy = ev.clientY;
      dox = parseFloat(card.style.left) || 0;
      doy = parseFloat(card.style.top) || 0;
      ev.stopPropagation();
      document.addEventListener('mousemove', onDragMove);
      document.addEventListener('mouseup', onDragEnd);
    });
    canvas.appendChild(card);
    NE.cards[e.id] = card;
  }
  function neSelect(id) {
    Object.values(NE.cards).forEach(c => c.classList.remove('sel'));
    if (NE.sel === id) {
      NE.sel = null;
      neClosePanel();
      neDrawLines();
      return;
    }
    NE.sel = id;
    if (NE.cards[id]) NE.cards[id].classList.add('sel');
    neOpenPanel(id);
    neDrawLines();
  }
  function neOpenPanel(id) {
    const e = NEW_ERD_ENTITIES.find(x => x.id === id);
    if (!e) return;
    const mod = NEW_ERD_MOD[e.mod] || NEW_ERD_MOD.core;
    const rels = NEW_ERD_RELS.filter(r => r && (r.a === id || r.b === id));
    document.getElementById('newErdPanelTitle').textContent = e.label;
    const fields = (e.fields || []).map(f => `<div class="erdx-rel-row"><strong>${f.n}</strong><span class="erdx-type-badge">${neTypeLabel(f.t)}</span></div>`).join('');
    const relHtml = rels.length ? rels.map(r => `<div class="erdx-rel-row"><strong>${r.a === id ? r.b : r.a}</strong><span style="color:var(--text-3)"> — ${r.lbl || 'Relationship'}</span></div>`).join('') : '<div class="erdx-detail-box">No relationships defined.</div>';
    document.getElementById('newErdPanelBody').innerHTML = `<div class="erdx-section-title">Module</div><div class="erdx-detail-box"><strong style="color:${mod.bg}">${mod.tag}</strong>${typeof e.count === 'number' ? ' · ' + e.count.toLocaleString() + ' records' : ''}</div>\n     <div class="erdx-section-title">Description</div><div class="erdx-detail-box">${e.desc || 'Proposed ERD entity.'}</div>\n     <div class="erdx-section-title">Relationships (${rels.length})</div>${relHtml}\n     <div class="erdx-section-title" style="margin-top:12px">Fields (${(e.fields || []).length})</div>${fields}`;
    document.getElementById('newErdPanel').classList.add('open');
    const neStage = document.getElementById('newErdStage');
    if (neStage) neStage.classList.add('panel-open');
  }
  function neClosePanel() {
    const p = document.getElementById('newErdPanel');
    if (p) p.classList.remove('open');
    const neStage = document.getElementById('newErdStage');
    if (neStage) neStage.classList.remove('panel-open');
    NE.sel = null;
    Object.values(NE.cards).forEach(c => c.classList.remove('sel'));
    neDrawLines();
  }
  function neFit() {
    NE.scale = .58;
    NE.px = 30;
    NE.py = 25;
    neApplyTransform();
    neDrawLines();
  }
  function neZoom(f) {
    NE.scale = Math.max(.15, Math.min(2.3, NE.scale * f));
    neApplyTransform();
    neDrawLines();
  }
  function neSearch(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) {
      Object.values(NE.cards).forEach(c => c.style.opacity = '1');
      neDrawLines();
      return;
    }
    NEW_ERD_ENTITIES.forEach(e => {
      const hit = (e.label || '').toLowerCase().includes(q) || (e.id || '').toLowerCase().includes(q) || (e.fields || []).some(f => (f.n || '').toLowerCase().includes(q));
      if (NE.cards[e.id]) NE.cards[e.id].style.opacity = hit ? '1' : '.12';
    });
    neDrawLines();
  }
  function initNewERD() {
    const stage = document.getElementById('newErdStage'), canvas = document.getElementById('newErdCanvas');
    if (!stage || !canvas) return;
    if (!NE.ready) {
      neBuildModel(null);
      NEW_ERD_ENTITIES.forEach(neCreateCard);
      const leg = document.getElementById('newErdLegend');
      if (leg) {
        NEW_ERD_LEGEND.forEach(([key, label]) => {
          const mod = NEW_ERD_MOD[key] || NEW_ERD_MOD.core;
          const chip = document.createElement('span');
          chip.className = 'erdx-chip';
          chip.innerHTML = `<span class="erdx-dot" style="background:${mod.bg}"></span>${label}`;
          leg.appendChild(chip);
        });
      }
      document.getElementById('newErdPanelClose').addEventListener('click', neClosePanel);
      document.getElementById('newErdFit').addEventListener('click', neFit);
      document.getElementById('newErdZoomIn').addEventListener('click', () => neZoom(1.15));
      document.getElementById('newErdZoomOut').addEventListener('click', () => neZoom(1 / 1.15));
      document.getElementById('newErdExpand').addEventListener('click', () => {
        document.querySelectorAll('.ne-fields-wrap').forEach(w => w.style.display = '');
        document.querySelectorAll('.erdx-collapse').forEach(b => b.textContent = 'Collapse');
        neDrawLines();
      });
      document.getElementById('newErdCollapse').addEventListener('click', () => {
        document.querySelectorAll('.ne-fields-wrap').forEach(w => w.style.display = 'none');
        document.querySelectorAll('.erdx-collapse').forEach(b => b.textContent = 'Expand');
        neDrawLines();
      });
      document.getElementById('newErdSearch').addEventListener('input', e => neSearch(e.target.value));
      stage.addEventListener('mousedown', e => {
        if (e.target.closest('.erdx-card') || e.target.closest('.erdx-panel')) return;
        NE.drag = true;
        NE.lx = e.clientX;
        NE.ly = e.clientY;
        stage.style.cursor = 'grabbing';
      });
      document.addEventListener('mousemove', e => {
        if (!NE.drag) return;
        NE.px += e.clientX - NE.lx;
        NE.py += e.clientY - NE.ly;
        NE.lx = e.clientX;
        NE.ly = e.clientY;
        neApplyTransform();
      });
      document.addEventListener('mouseup', () => {
        NE.drag = false;
        stage.style.cursor = 'grab';
      });
      stage.addEventListener('wheel', e => {
        e.preventDefault();
        const f = e.deltaY < 0 ? 1.1 : .9, r = stage.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
        NE.px = mx - (mx - NE.px) * f;
        NE.py = my - (my - NE.py) * f;
        NE.scale = Math.max(.15, Math.min(2.3, NE.scale * f));
        neApplyTransform();
        neDrawLines();
      }, {
        passive: false
      });
      stage.addEventListener('click', e => {
        if (!e.target.closest('.erdx-card') && !e.target.closest('.erdx-panel')) neClosePanel();
      });
      NE.ready = true;
      neEnrichFromDataverse();
    }
    neApplyTransform();
    setTimeout(neDrawLines, 80);
    setTimeout(neDrawLines, 300);
  }
  const RG_SPINE = [ 'company', 'department', 'function', 'section', 'subsection', 'position' ];
  const RG_DESC = {
    company: 'The top-level operating entity in the structure — for example, a specific hospital or corporate entity. A Company owns one or more Regions (each of which contains Business Units), and Departments can attach directly under a Company as well.',
    companyRegion: 'A geographic region (e.g. North, South, Coast) that belongs to a Company. It\'s a shared reference value — the same Region can be linked to more than one Company, and a Company can span several Regions — and it groups the Business Units that operate within it.',
    businessUnit: 'An individual hospital or business line — usually the licensed entity that actually delivers services. Each Business Unit sits under a Region, which in turn belongs to a Company.',
    sector: 'A broad category that groups similar types of work across the whole organization — such as Medical, Non-Medical, or Paramedical. A Sector groups the Departments that do that type of work, regardless of which Company they roll up to.',
    department: 'The main organizational home for a group of employees — for example Finance, Nursing, or IT. A Department attaches under a Sector and/or directly under a Company, and contains one or more Functions.',
    function: 'A specific area of responsibility within a Department, e.g. "Talent Acquisition" within HR. A Function can optionally be grouped under a Function Category, which pulls related Functions together for easier browsing.',
    functionCategory: 'A reusable tag (e.g. Technology, Care, Supportive) linked to Functions through a genuine many-to-many bridge — a Function can carry more than one Category, and a Category can cover many Functions.',
    section: 'A smaller team within a Function — for example "Central Hiring" or "Clinical Hiring" within Talent Acquisition.',
    subsection: 'An extra layer of detail under a Section, used only in the few cases where a Section is still too broad and needs to be split further.',
    position: 'A job title or role that people are actually assigned to, such as "Regional HR Manager". Each Position is placed at a specific point in the org structure — under a Section, Sub-Section, or directly under a Function.',
    specialty: 'A clinical area of medical expertise, such as Cardiology. Specialties belong to their own clinical taxonomy — used to classify doctors — and sit outside the main org structure.',
    subspecialty: 'A more focused clinical area within a Specialty — for example, Electrophysiology within Cardiology — used to describe a doctor\'s expertise more precisely.',
    doctor: 'A doctor\'s unified record, showing which Specialty — and, where it\'s known, which more specific Sub-Specialty — they\'re associated with.',
    account: 'A commercial account — for example an insurer, corporate client, or partner organization. Account is its own root: it has no parent, and sits outside the org and clinical branches.',
    subAccount: 'A subdivision of a single Parent Account — for example a specific policy, branch, or scheme under an insurer. Every Sub Account belongs to exactly one Account.'
  };
  const RG_REL_TEXT = {
    'companyRegion→company': 'Region and Company are many-to-many, through a bridge table: a Region can be linked to any number of Companies, and a Company can be linked to any number of Regions.',
    'businessUnit→companyRegion': 'Each Business Unit sits under exactly one Region, which in turn belongs to a Company — so a Business Unit\'s Company is always reached through its Region.',
    'department→company': 'A Department can attach directly under a Company, in addition to (or instead of) being grouped under a Sector.',
    'department→sector': 'A Department is grouped under a Sector, which pulls together Departments doing similar work across the whole organization. This is in addition to any direct Company link the Department has.',
    'function→department': 'Each Function belongs to one Department. A Department can contain many Functions.',
    'function→company': 'Functions organize the work that rolls up under a Company.',
    'functionCategory→function': 'A genuine many-to-many bridge — a Function can be tagged with more than one Category, and a Category can cover many Functions.',
    'section→function': 'A Section breaks a Function down into a smaller team.',
    'subsection→section': 'A Sub-Section breaks a Section down even further, for the small number of cases where that extra layer of detail is needed.',
    'position→subsection': 'A Position is placed into the org structure at a specific point along the Company / Sector → Department → Function → Section → Sub-Section path — which is what lets the same Position be used in different parts of the organization.',
    'position→function': 'A Position can be tagged directly to the Function it belongs to…',
    'position→section': '…and to the specific Section it sits in within that Function.',
    'subAccount→account': 'Every Sub Account attaches to exactly one Parent Account, and an Account can have many Sub Accounts. This commercial hierarchy stands on its own.',
    'subspecialty→specialty': 'A Sub-Specialty is a more focused clinical area within a broader Specialty — for example, Electrophysiology sits within Cardiology.',
    'doctor→specialty': 'A Doctor is linked to the Specialty they practice in. This direct Specialty link is shown only when no more specific Sub-Specialty has been recorded for them.',
    'doctor→subspecialty': 'When a Doctor\'s more specific Sub-Specialty is known, that\'s shown instead of the broader Specialty — giving a more precise picture of their expertise.'
  };
  function rgCount(type) {
    return (S.flat[type] || []).length;
  }
  function rgExamples(type, n) {
    const arr = S.flat[type] || [];
    if (!arr.length) return [];
    const out = [];
    for (let i = 0; i < arr.length && out.length < n; i += Math.max(1, Math.floor(arr.length / n))) {
      if (arr[i] && arr[i].name) out.push(arr[i].name);
    }
    return out.slice(0, n);
  }
  function rgArrowSvg() {
    return '<svg width="34" height="16" viewBox="0 0 34 16" fill="none"><path d="M1 8H30" stroke="var(--text-3)" stroke-width="1.4"/><path d="M24 3L30 8L24 13" stroke="var(--text-3)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function renderGuide() {
    const flow = document.getElementById('rgFlow');
    const branch = document.getElementById('rgBranch');
    if (!flow) return;
    flow.innerHTML = '';
    RG_SPINE.forEach((type, i) => {
      const card = document.createElement('div');
      card.className = 'rg-card';
      card.style.setProperty('--rg-c', COLORS[type]);
      card.dataset.type = type;
      const cnt = rgCount(type);
      card.innerHTML = '<div class="rg-ico">' + ICONS[type] + '</div>' + '<div class="rg-label">' + LABELS[type] + '</div>' + '<div class="rg-sub">' + RG_DESC[type] + '</div>' + (cnt ? '<div class="rg-count">' + cnt + ' records</div>' : '');
      card.addEventListener('click', () => rgShowEntity(type));
      flow.appendChild(card);
      if (i < RG_SPINE.length - 1) {
        const nextType = RG_SPINE[i + 1];
        const arr = document.createElement('div');
        arr.className = 'rg-arrow';
        arr.innerHTML = rgArrowSvg() + '<div class="rg-arrow-label">1 : N</div>';
        arr.addEventListener('click', e => {
          e.stopPropagation();
          rgShowRel(nextType + '→' + type);
        });
        flow.appendChild(arr);
      }
    });
    branch.innerHTML = '<div class="rg-branch-title">Extra connections worth knowing about</div>';
    const extras = [ {
      key: 'companyRegion→company',
      a: 'companyRegion',
      b: 'company'
    }, {
      key: 'businessUnit→companyRegion',
      a: 'businessUnit',
      b: 'companyRegion'
    }, {
      key: 'department→sector',
      a: 'department',
      b: 'sector'
    }, {
      key: 'functionCategory→function',
      a: 'functionCategory',
      b: 'function'
    }, {
      key: 'position→function',
      a: 'position',
      b: 'function'
    }, {
      key: 'position→section',
      a: 'position',
      b: 'section'
    } ];
    const row = document.createElement('div');
    row.className = 'rg-branch-row';
    extras.forEach((ex, i) => {
      const chip = document.createElement('div');
      chip.className = 'rg-card';
      chip.style.setProperty('--rg-c', COLORS[ex.a]);
      chip.style.minWidth = '180px';
      chip.style.maxWidth = '220px';
      chip.style.cursor = 'pointer';
      chip.innerHTML = '<div class="rg-ico">' + ICONS[ex.a] + '</div>' + '<div class="rg-label">' + LABELS[ex.a] + ' ' + rgArrowSvg() + ' ' + LABELS[ex.b] + '</div>' + '<div class="rg-sub">' + (RG_REL_TEXT[ex.key] || '').split('.')[0] + '.</div>';
      chip.addEventListener('click', () => rgShowRel(ex.key));
      row.appendChild(chip);
    });
    branch.appendChild(row);
    const specCount = (S.edges || []).filter(e => e.fromType === 'specialty' && e.toType === 'subspecialty').length;
    const specRow = document.createElement('div');
    specRow.className = 'rg-branch-row';
    specRow.style.marginTop = '14px';
    specRow.innerHTML = '<div class="rg-card" style="--rg-c:#4a7c59;min-width:180px;max-width:220px;cursor:pointer" id="rgSpecCard">' + '<div class="rg-ico">🩺</div><div class="rg-label">Specialty → Sub-Specialty</div>' + '<div class="rg-sub">An independent clinical taxonomy (e.g. Cardiology → Electrophysiology).</div>' + (specCount ? '<div class="rg-count">' + specCount + ' pairs</div>' : '') + '</div>';
    branch.appendChild(specRow);
    const doctorCount = rgCount('doctor');
    const doctorEdgeCount = (S.edges || []).filter(e => e.toType === 'doctor' && (e.fromType === 'specialty' || e.fromType === 'subspecialty')).length;
    const drRow = document.createElement('div');
    drRow.className = 'rg-branch-row';
    drRow.style.marginTop = '14px';
    drRow.innerHTML = '<div class="rg-branch-title" style="margin-bottom:6px">Doctor — clinical assignment</div>';
    branch.appendChild(drRow);
    const drCardRow = document.createElement('div');
    drCardRow.className = 'rg-branch-row';
    drCardRow.innerHTML = '<div class="rg-card" style="--rg-c:#16a085;min-width:180px;max-width:260px;cursor:pointer" id="rgDoctorCard">' + '<div class="rg-ico">🧑‍⚕️</div><div class="rg-label">Doctor</div>' + '<div class="rg-sub">Linked to a Specialty and optionally a narrower Sub-Specialty through the Doctor Clinical Assignment bridge — read from the same row on both sides.</div>' + (doctorCount ? '<div class="rg-count">' + doctorCount + ' doctors · ' + doctorEdgeCount + ' clinical links</div>' : '') + '</div>';
    branch.appendChild(drCardRow);
    const accountCount = rgCount('account');
    const subAccountCount = rgCount('subAccount');
    const subAccountEdgeCount = (S.edges || []).filter(e => e.fromType === 'account' && e.toType === 'subAccount').length;
    const acRow = document.createElement('div');
    acRow.className = 'rg-branch-row';
    acRow.style.marginTop = '14px';
    acRow.innerHTML = '<div class="rg-branch-title" style="margin-bottom:6px">Commercial / CRM — Account hierarchy</div>';
    branch.appendChild(acRow);
    const acCardRow = document.createElement('div');
    acCardRow.className = 'rg-branch-row';
    acCardRow.innerHTML = '<div class="rg-card" style="--rg-c:' + COLORS.account + ';min-width:180px;max-width:220px;cursor:pointer" id="rgAccountCard">' + '<div class="rg-ico">' + ICONS.account + '</div><div class="rg-label">Account</div>' + '<div class="rg-sub">A commercial account (e.g. an insurer or corporate client). Its own root — separate from the org, clinical, and specialization branches.</div>' + (accountCount ? '<div class="rg-count">' + accountCount + ' records</div>' : '') + '</div>' + '<div class="rg-ico" style="align-self:center;padding:0 4px">' + rgArrowSvg() + '</div>' + '<div class="rg-card" style="--rg-c:' + COLORS.subAccount + ';min-width:180px;max-width:220px;cursor:pointer" id="rgSubAccountCard">' + '<div class="rg-ico">' + ICONS.subAccount + '</div><div class="rg-label">Sub Account</div>' + '<div class="rg-sub">A subdivision of a single Parent Account — every Sub Account belongs to exactly one Account.</div>' + (subAccountCount ? '<div class="rg-count">' + subAccountCount + ' records · ' + subAccountEdgeCount + ' links</div>' : '') + '</div>';
    branch.appendChild(acCardRow);
    setTimeout(() => {
      const sc = document.getElementById('rgSpecCard');
      if (sc) sc.addEventListener('click', () => rgShowSpecialty());
      const drc = document.getElementById('rgDoctorCard');
      if (drc) drc.addEventListener('click', () => rgShowDoctor());
      const ac = document.getElementById('rgAccountCard');
      if (ac) ac.addEventListener('click', () => rgShowEntity('account'));
      const sac = document.getElementById('rgSubAccountCard');
      if (sac) sac.addEventListener('click', () => rgShowEntity('subAccount'));
    }, 0);
  }
  function rgClearActive() {
    document.querySelectorAll('#rgFlow .rg-card, #rgBranch .rg-card').forEach(c => c.classList.remove('active'));
  }
  function rgShowEntity(type) {
    rgClearActive();
    document.querySelectorAll('#rgFlow .rg-card[data-type="' + type + '"]').forEach(c => c.classList.add('active'));
    const cnt = rgCount(type);
    const ex = rgExamples(type, 5);
    document.getElementById('rgPanelKicker').textContent = 'Entity';
    document.getElementById('rgPanelTitle').textContent = LABELS[type];
    let html = '<div class="rg-desc">' + RG_DESC[type] + '</div>';
    html += '<div class="rg-stat"><span>Total records</span><b>' + cnt + '</b></div>';
    const rels = Object.values(CONFIG.relationships).filter(r => r.child === type || r.parent === type);
    html += '<div class="rg-stat"><span>Direct relationships</span><b>' + rels.length + '</b></div>';
    if (ex.length) {
      html += '<div class="rg-examples-t">Example ' + LABELS[type] + ' records</div>';
      ex.forEach(e => {
        html += '<span class="rg-ex">' + e + '</span>';
      });
    }
    document.getElementById('rgPanelBody').innerHTML = html;
  }
  function rgShowRel(key) {
    rgClearActive();
    document.getElementById('rgPanelKicker').textContent = 'Relationship';
    document.getElementById('rgPanelTitle').textContent = key.replace('→', ' comes from ');
    document.getElementById('rgPanelBody').innerHTML = '<div class="rg-desc">' + (RG_REL_TEXT[key] || 'These two levels are connected in the taxonomy.') + '</div>';
  }
  function rgShowSpecialty() {
    rgClearActive();
    const pairs = (S.edges || []).filter(e => e.fromType === 'specialty' && e.toType === 'subspecialty').map(e => {
      const a = findByKey(e.fromType, e.fromId), b = findByKey(e.toType, e.toId);
      return {
        specialty: a ? a.name : e.fromId,
        subSpecialty: b ? b.name : e.toId
      };
    });
    const ex = pairs.slice(0, 5).map(p => p.specialty + ' → ' + p.subSpecialty);
    document.getElementById('rgPanelKicker').textContent = 'Clinical taxonomy';
    document.getElementById('rgPanelTitle').textContent = 'Specialty → Sub-Specialty';
    let html = '<div class="rg-desc">Specialties and Sub-Specialties describe clinical expertise (e.g. Cardiology → Electrophysiology). They sit outside the main org hierarchy and are linked in only through the Position a doctor or clinician holds.</div>';
    html += '<div class="rg-stat"><span>Specialty / Sub-Specialty pairs</span><b>' + pairs.length + '</b></div>';
    if (ex.length) {
      html += '<div class="rg-examples-t">Example pairs</div>';
      ex.forEach(e => {
        html += '<span class="rg-ex">' + e + '</span>';
      });
    }
    document.getElementById('rgPanelBody').innerHTML = html;
  }
  function rgShowDoctor() {
    rgClearActive();
    const links = (S.edges || []).filter(e => e.toType === 'doctor' && (e.fromType === 'specialty' || e.fromType === 'subspecialty')).map(e => {
      const a = findByKey(e.fromType, e.fromId), b = findByKey(e.toType, e.toId);
      return {
        parent: a ? a.name : e.fromId,
        parentType: e.fromType,
        doctor: b ? b.name : e.toId
      };
    });
    const subCount = links.filter(l => l.parentType === 'subspecialty').length;
    const specCount = links.filter(l => l.parentType === 'specialty').length;
    const ex = links.slice(0, 5).map(l => l.doctor + ' — ' + LABELS[l.parentType] + ': ' + l.parent);
    document.getElementById('rgPanelKicker').textContent = 'Clinical taxonomy';
    document.getElementById('rgPanelTitle').textContent = 'Doctor';
    let html = '<div class="rg-desc">' + RG_DESC.doctor + '</div>';
    html += '<div class="rg-stat"><span>Total Doctor records</span><b>' + rgCount('doctor') + '</b></div>';
    html += '<div class="rg-stat"><span>Linked via Sub-Specialty</span><b>' + subCount + '</b></div>';
    html += '<div class="rg-stat"><span>Linked via Specialty only</span><b>' + specCount + '</b></div>';
    if (ex.length) {
      html += '<div class="rg-examples-t">Example clinical assignments</div>';
      ex.forEach(e => {
        html += '<span class="rg-ex">' + e + '</span>';
      });
    }
    document.getElementById('rgPanelBody').innerHTML = html;
  }
  document.addEventListener('DOMContentLoaded', function() {
    const close = document.getElementById('rgPanelClose');
    if (close) close.addEventListener('click', function() {
      rgClearActive();
      document.getElementById('rgPanelKicker').textContent = '–';
      document.getElementById('rgPanelTitle').textContent = 'Select a card';
      document.getElementById('rgPanelBody').innerHTML = '<p style="color:var(--text-3);font-size:11.5px">Click any entity card or connector arrow in the diagram to see an explanation, how many records exist, and example entries.</p>';
    });
  });
})();
