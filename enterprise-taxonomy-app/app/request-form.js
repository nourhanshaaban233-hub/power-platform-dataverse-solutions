/* OrgMaster, part 2: the request form, with the fields and rules of each kind of record. */
(function(global) {
  'use strict';
  const FORM_CSS = `\n/* Modal (new request form) */\n.gov-modal-overlay{position:fixed;inset:0;background:rgba(20,20,15,.45);display:none;align-items:center;justify-content:center;z-index:80;padding:20px}\n.gov-modal-overlay.open{display:flex}\n.gov-modal{background:var(--surface);border-radius:var(--r-lg);box-shadow:var(--sh-lg);width:640px;max-width:100%;max-height:88vh;display:flex;flex-direction:column;overflow:hidden}\n.gov-modal-head{background:var(--brand);color:#fff;padding:14px 18px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0}\n.gov-modal-head h3{font-size:14.5px;font-weight:700}\n.gov-modal-head .gm-close{width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0}\n.gov-modal-head .gm-close:hover{background:rgba(255,255,255,.22)}\n.gov-modal-body{flex:1;overflow-y:auto;padding:16px 18px}\n.gov-modal-body::-webkit-scrollbar{width:5px}\n.gov-modal-body::-webkit-scrollbar-thumb{background:#d5c9bc;border-radius:3px}\n.gov-modal-foot{padding:12px 18px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:8px;flex-shrink:0;background:var(--surface-2)}\n.gov-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}\n.gov-form-grid .full{grid-column:1/-1}\n.gov-fg{display:flex;flex-direction:column;gap:4px}\n.gov-fg label{font-size:10.5px;font-weight:700;color:var(--text-2)}\n.gov-fg label .req{color:#c0392b}\n.gov-fg input[type=text],.gov-fg input[type=date],.gov-fg select,.gov-fg textarea{width:100%;padding:7px 10px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--surface);font-size:11.5px;color:var(--text);outline:none;font-family:inherit}\n.gov-fg select:disabled{background:var(--surface-2);color:var(--text-3);cursor:not-allowed}\n.gov-fg input:focus,.gov-fg select:focus,.gov-fg textarea:focus{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold-dim)}\n.gov-fg textarea{resize:vertical;min-height:56px}\n.gov-fg input[type=file]{font-size:10.5px}\n.gov-fg .gf-hint{font-size:9.5px;color:var(--text-3)}\n.gov-cdrop{position:relative}\n.gov-cdrop-toggle{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--surface);font-size:11.5px;color:var(--text);font-family:inherit;cursor:pointer;text-align:left}\n.gov-cdrop-toggle:hover{border-color:var(--gold)}\n.gov-cdrop.open .gov-cdrop-toggle{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold-dim)}\n.gov-cdrop-toggle .cdrop-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.gov-cdrop-toggle .cdrop-arrow{color:var(--text-3);flex-shrink:0;transition:transform .15s}\n.gov-cdrop.open .cdrop-arrow{transform:rotate(180deg)}\n.gov-cdrop-panel{position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:50;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);box-shadow:var(--sh-md);max-height:230px;flex-direction:column;overflow:hidden}\n.gov-cdrop-search{border:none;border-bottom:1px solid var(--border);padding:7px 10px;font-size:11.5px;outline:none;font-family:inherit;background:var(--surface);color:var(--text);flex-shrink:0}\n.gov-cdrop-list{overflow-y:auto;max-height:190px;padding:4px}\n.gov-cdrop-item{display:flex;align-items:center;gap:7px;padding:5px 8px;border-radius:4px;font-size:11.5px;color:var(--text);cursor:pointer}\n.gov-cdrop-item:hover{background:var(--gold-dim)}\n.gov-cdrop-item input{margin:0;accent-color:var(--gold-dark);flex-shrink:0;cursor:pointer}\n.gov-cdrop-empty{padding:10px;font-size:11px;color:var(--text-3);text-align:center}\n.gov-combo{position:relative}\n.gov-combo-input{width:100%;padding:7px 10px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--surface);font-size:11.5px;color:var(--text);font-family:inherit;outline:none}\n.gov-combo-input:hover:not(:disabled){border-color:var(--gold)}\n.gov-combo.open .gov-combo-input{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold-dim)}\n.gov-combo-input:disabled{background:var(--surface-3);color:var(--text-3);cursor:not-allowed}\n.gov-cdrop-item.active{background:var(--gold-dim)}\n.gov-file-drop{border:1.5px dashed var(--border);border-radius:var(--r-sm);padding:12px;text-align:center;font-size:11px;color:var(--text-3);cursor:pointer;transition:var(--t)}\n.gov-file-drop:hover{border-color:var(--gold);background:var(--gold-dim)}\n.gov-attach-list{display:flex;flex-direction:column;gap:5px;margin-top:6px}\n.gov-attach-item{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--text-2);background:var(--surface-2);border:1px solid var(--border-l);border-radius:var(--r-sm);padding:5px 8px}\n.gov-attach-item .ga-icon{color:var(--gold-dark)}\n.gov-type-toggle{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}\n.gov-type-opt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:14px 14px;border:1.5px solid var(--border);border-radius:var(--r-md,10px);background:var(--surface);cursor:pointer;transition:var(--t);text-align:left;font-family:inherit}\n.gov-type-opt:hover{border-color:var(--gold);background:var(--gold-dim)}\n.gov-type-opt.active{border-color:var(--brand);background:var(--gold-dim);box-shadow:0 0 0 2px var(--gold-dim)}\n.gov-type-opt .gto-icon{font-size:17px;line-height:1}\n.gov-type-opt .gto-label{font-size:12.5px;font-weight:700;color:var(--text)}\n.gov-type-opt .gto-sub{font-size:10px;color:var(--text-3);line-height:1.35}\n.gov-fg label .opt{color:var(--text-3);font-weight:600;text-transform:none}\n.gov-dynamic-hint{font-size:11px;color:var(--text-3);text-align:center;padding:18px 6px}\n/* Governance approval flow modal */\n.gov-flow-modal{width:min(860px,96vw)}\n.gov-flow-modal{width:min(860px,96vw)}\n`;
  const FORM_MARKUP = `\n  \x3c!-- NEW REQUEST MODAL --\x3e\n  <div class="gov-modal-overlay" id="govModalOverlay">\n    <div class="gov-modal">\n      <div class="gov-modal-head">\n        <h3 id="govModalTitle">Submit New Change Request</h3>\n        <button class="gm-close" id="govModalClose">×</button>\n      </div>\n      <div class="gov-modal-body">\n        <div class="gov-type-toggle" id="govTypeToggle">\n          <button type="button" class="gov-type-opt" data-req-mode="modify">\n            <span class="gto-icon">✎</span>\n            <span class="gto-label">Modify Data</span>\n            <span class="gto-sub">Change or correct an existing record</span>\n          </button>\n          <button type="button" class="gov-type-opt" data-req-mode="add">\n            <span class="gto-icon">＋</span>\n            <span class="gto-label">Add Data</span>\n            <span class="gto-sub">Request a brand-new record</span>\n          </button>\n        </div>\n\n        <div class="gf-hint" style="margin:-4px 0 12px">Adding many records at once? <a href="#" id="govBulkOpenLink">Bulk upload from Excel</a></div>\n\n        <div id="govDynamicFields" style="display:none">\n          <div class="gov-form-grid">\n            <div class="gov-fg full">\n              <label id="govFEntityLabel">Entity <span class="req">*</span></label>\n              <select id="govFEntityType">\n                <option value="">Select an entity…</option>\n              </select>\n            </div>\n            <div class="gov-fg full" id="govFRecordWrap" style="display:none">\n              <label>Select Record to Modify <span class="req">*</span></label>\n              <select id="govFRecord" disabled style="display:none">\n                <option value="">Select an entity first…</option>\n              </select>\n              <div class="gov-combo" id="govFRecordCombo">\n                <input type="text" id="govFRecordSearch" class="gov-combo-input" placeholder="Select an entity first…" disabled autocomplete="off">\n                <div class="gov-cdrop-panel" id="govFRecordPanel" style="display:none">\n                  <div class="gov-cdrop-list" id="govFRecordList"></div>\n                </div>\n              </div>\n            </div>\n            <div class="gov-fg full" id="govFModTypeWrap" style="display:none">\n              <label>Modification Type <span class="req">*</span></label>\n              <select id="govFModType" disabled>\n                <option value="">Select an entity first…</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFEffFromWrap" style="display:none">\n              <label>Effective From <span class="req">*</span></label>\n              <input type="date" id="govFEffFrom"/>\n            </div>\n            <div class="gov-fg" id="govFEffToWrap" style="display:none">\n              <label>Effective To <span class="opt">(optional — leave blank if still active)</span></label>\n              <input type="date" id="govFEffTo"/>\n              <div class="gf-hint">Applies to the connecting relationship record, not the entity itself. Once this date passes, that relationship is treated as no longer effective — nothing is deleted.</div>\n            </div>\n            <div class="gov-fg full" id="govFEntityNameWrap" style="display:none">\n              <label>Name <span class="req">*</span></label>\n              <input type="text" id="govFEntityName" placeholder="Name of the new entity"/>\n            </div>\n            <div class="gov-fg" id="govFArabicNameWrap" style="display:none">\n              <label id="govFArabicNameLabel">Arabic Name <span class="opt">(optional)</span></label>\n              <input type="text" id="govFArabicName" dir="rtl" lang="ar" placeholder="الاسم بالعربية"/>\n            </div>\n            <div class="gov-fg" id="govFSpecialtyRegionWrap" style="display:none">\n              <label>Region <span class="opt">(optional)</span></label>\n              <select id="govFSpecialtyRegion" disabled>\n                <option value="">Select a Region…</option>\n              </select>\n            </div>\n            <div class="gov-fg full" id="govFClinicalCurrentWrap" style="display:none">\n              <div class="gf-hint" id="govFClinicalCurrent"></div>\n            </div>\n            <div class="gov-fg" id="govFSubAccountTypeWrap" style="display:none">\n              <label>Account Type <span class="opt">(optional)</span></label>\n              <select id="govFSubAccountType" disabled>\n                <option value="">Select an Account Type…</option>\n              </select>\n              <div class="gf-hint" id="govFSubAccountTypeHint">Optionally choose an Account Type to filter the Parent Account list below — leave blank to see all Accounts.</div>\n            </div>\n            <div class="gov-fg" id="govFSubAccountClassificationWrap" style="display:none">\n              <label>Account Classification <span class="opt">(optional)</span></label>\n              <select id="govFSubAccountClassification" disabled>\n                <option value="">Select an Account Classification…</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFSubAccountCodeWrap" style="display:none">\n              <label>Sub Account Code <span class="opt">(optional)</span></label>\n              <input type="text" id="govFSubAccountCode" placeholder="e.g. SUB-001"/>\n            </div>\n            <div class="gov-fg" id="govFSubAccountBUWrap" style="display:none">\n              <label>Business Unit <span class="opt">(optional)</span></label>\n              <div class="gov-cdrop" id="govFSubAccountBU" data-label="Business Unit" style="display:none">\n                <button type="button" class="gov-cdrop-toggle"><span class="cdrop-label">Select Business Unit…</span><span class="cdrop-arrow">▾</span></button>\n                <div class="gov-cdrop-panel" style="display:none">\n                  <input type="text" class="gov-cdrop-search" placeholder="Search Business Unit…">\n                  <div class="gov-cdrop-list" id="govFSubAccountBUList"></div>\n                </div>\n              </div>\n              <div class="gf-hint" id="govFSubAccountBUHint">Tag one or more Business Units for reviewer context — informational only, never linked to the record itself.</div>\n            </div>\n            <div class="gov-fg" id="govFParentTypeWrap" style="display:none">\n              <label id="govFParentTypeLabel">Parent Entity Type</label>\n              <select id="govFParentType" disabled>\n                <option value="">Select an entity type first…</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFParentWrap" style="display:none">\n              <label id="govFParentLabel">Parent</label>\n              <select id="govFParent" disabled style="display:none">\n                <option value="">Select a parent entity type first…</option>\n              </select>\n              <div class="gov-combo" id="govFParentCombo">\n                <input type="text" id="govFParentSearch" class="gov-combo-input" placeholder="Select a parent entity type first…" disabled autocomplete="off">\n                <div class="gov-cdrop-panel" id="govFParentPanel" style="display:none">\n                  <div class="gov-cdrop-list" id="govFParentList"></div>\n                </div>\n              </div>\n              <div class="gov-cdrop" id="govFParentMulti" data-label="Business Unit" style="display:none">\n                <button type="button" class="gov-cdrop-toggle"><span class="cdrop-label">Select Business Unit…</span><span class="cdrop-arrow">▾</span></button>\n                <div class="gov-cdrop-panel" style="display:none">\n                  <input type="text" class="gov-cdrop-search" placeholder="Search Business Unit…">\n                  <div class="gov-cdrop-list" id="govFParentMultiList"></div>\n                </div>\n              </div>\n              <div class="gf-hint" id="govFParentHint"></div>\n            </div>\n            <div id="govFParentExtras"></div>\n            <div class="gov-fg" id="govFJobTypeWrap" style="display:none">\n              <label>Job Type <span class="req">*</span></label>\n              <select id="govFJobType" disabled>\n                <option value="">Select a Job Type…</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFAccountTypeWrap" style="display:none">\n              <label>Account Type <span class="opt">(optional)</span></label>\n              <select id="govFAccountType" disabled>\n                <option value="">Select an entity type first…</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFAccountClassificationWrap" style="display:none">\n              <label>Account Classification <span class="opt">(optional)</span></label>\n              <select id="govFAccountClassification" disabled>\n                <option value="">Select an Account Classification…</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFAccountGeographicalWrap" style="display:none">\n              <label>Geographical <span class="opt">(optional)</span></label>\n              <select id="govFAccountGeographical" disabled>\n                <option value="">Select an entity type first…</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFAccountCodeWrap" style="display:none">\n              <label>Account Code <span class="opt">(optional)</span></label>\n              <input type="text" id="govFAccountCode" placeholder="e.g. ACC-001"/>\n            </div>\n            <div class="gov-fg" id="govFDoctorExclusivenessWrap" style="display:none">\n              <label>Exclusiveness <span class="req">*</span></label>\n              <select id="govFDoctorExclusiveness" disabled>\n                <option value="">Select an entity type first</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFDoctorHrCodeWrap" style="display:none">\n              <label>HR Code <span class="req">*</span></label>\n              <select id="govFDoctorHrCode" disabled style="display:none">\n                <option value="">Select Exclusiveness first</option>\n              </select>\n              <div class="gov-combo" id="govFDoctorHrCodeCombo">\n                <input type="text" id="govFDoctorHrCodeSearch" class="gov-combo-input" placeholder="Search HR code" disabled autocomplete="off">\n                <div class="gov-cdrop-panel" id="govFDoctorHrCodePanel" style="display:none">\n                  <div class="gov-cdrop-list" id="govFDoctorHrCodeList"></div>\n                </div>\n              </div>\n            </div>\n            <div class="gov-fg" id="govFDoctorNameWrap" style="display:none">\n              <label>Doctor Name <span class="req">*</span></label>\n              <select id="govFDoctorName" disabled style="display:none">\n                <option value="">Select Exclusiveness first</option>\n              </select>\n              <div class="gov-combo" id="govFDoctorNameCombo">\n                <input type="text" id="govFDoctorNameSearch" class="gov-combo-input" placeholder="Search doctor name" disabled autocomplete="off">\n                <div class="gov-cdrop-panel" id="govFDoctorNamePanel" style="display:none">\n                  <div class="gov-cdrop-list" id="govFDoctorNameList"></div>\n                </div>\n              </div>\n              <div class="gf-hint" id="govFDoctorHrCodeHint">Pick the HR Code, the Doctor Name or the Email — the other two fill in automatically.</div>\n            </div>\n            <div class="gov-fg" id="govFDoctorEmailWrap" style="display:none">\n              <label>Email</label>\n              <select id="govFDoctorEmailSel" disabled style="display:none">\n                <option value="">Select Exclusiveness first</option>\n              </select>\n              <div class="gov-combo" id="govFDoctorEmailCombo">\n                <input type="text" id="govFDoctorEmailSearch" class="gov-combo-input" placeholder="Search email" disabled autocomplete="off">\n                <div class="gov-cdrop-panel" id="govFDoctorEmailPanel" style="display:none">\n                  <div class="gov-cdrop-list" id="govFDoctorEmailList"></div>\n                </div>\n              </div>\n              <input type="hidden" id="govFDoctorEmail"/>\n            </div>\n            <div class="gov-fg" id="govFDoctorSectionWrap" style="display:none">\n              <label>Section</label>\n              <input type="text" id="govFDoctorSection" readonly placeholder="Filled in from the selected doctor" style="cursor:default"/>\n            </div>\n            <div class="gov-fg" id="govFDoctorSubsectionWrap" style="display:none">\n              <label>Sub-Section</label>\n              <input type="text" id="govFDoctorSubsection" readonly placeholder="Filled in from the selected doctor" style="cursor:default"/>\n            </div>\n            <div class="gov-fg" id="govFDoctorBUWrap" style="display:none">\n              <label>Business Unit <span class="req">*</span></label>\n              <select id="govFDoctorBU" disabled>\n                <option value="">Select an entity type first</option>\n              </select>\n            </div>\n            <div class="gov-fg" id="govFFunctionCategoryFilterWrap" style="display:none">\n              <label>Function Category <span class="opt">(optional — tag the Function Category this Function belongs to)</span></label>\n              <select id="govFFunctionCategoryFilter" disabled>\n                <option value="">Select a Function first…</option>\n              </select>\n            </div>\n            \x3c!-- Note: govFFunctionCategoryFilterWrap above is still used for Specialization's\n                 cascaded Function Category tag (see allowCategoryFilter in govOnParentTypeChange).\n                 For Function itself, the dedicated field was removed as a duplicate of the\n                 "Function Category" option already offered in the Related Records picker below\n                 (govFChildrenWrap) — see govChildLinkDescriptor's "functionOwnCategoryLookup" case,\n                 which now actually applies that selection to the new Function's own lookup. --\x3e\n            <div class="gov-fg" id="govFBuRegionWrap" style="display:none">\n              <label>Region <span class="opt">(optional — narrows where this Business Unit attaches)</span></label>\n              <select id="govFBuRegion" disabled>\n                <option value="">Select a Company first…</option>\n              </select>\n              <div class="gf-hint">If the Business Unit sits under a specific Region, pick it here. Leave blank to attach directly to the Company.</div>\n            </div>\n            <div class="gov-fg full" id="govFChildrenWrap" style="display:none">\n              <label id="govFChildrenLabel">Child Records <span class="opt">(optional — link existing records under the new record)</span></label>\n              <div id="govFChildrenList"></div>\n              <div class="gf-hint" id="govFChildrenHint">Click a category below to open its list, then check as many existing records as apply.</div>\n            </div>\n            <div class="gov-fg full" id="govFReasonWrap">\n              <label id="govFReasonLabel">Description <span class="req">*</span></label>\n              <textarea id="govFReason" placeholder="Add any extra context for this request"></textarea>\n            </div>\n            <div class="gov-fg full" id="govFJustificationWrap">\n              <label>Business Justification <span class="req">*</span></label>\n              <textarea id="govFJustification" placeholder="Explain the business reason this change/addition is needed"></textarea>\n            </div>\n            <div class="gov-fg full" id="govFAttachmentWrap">\n              <label>Supporting Document <span class="opt">(optional)</span></label>\n              <div class="gov-file-drop" id="govFileDrop">Click to attach BRD, screenshot, Excel, or other evidence</div>\n              <input type="file" id="govFAttachment" style="display:none"/>\n              <div class="gov-attach-list" id="govAttachList"></div>\n              <div class="gf-hint">Optional — attach a BRD, screenshot, Excel, or other evidence.</div>\n            </div>\n            <div class="gov-fg full">\n              <label>Requested By</label>\n              <input type="text" id="govFRequestedBy" disabled/>\n            </div>\n          </div>\n        </div>\n        <div class="gov-dynamic-hint" id="govNoModeHint">Choose whether you want to modify existing data or add new data to get started.</div>\n      </div>\n      <div class="gov-modal-foot">\n        <button class="btn" id="govFCancel" type="button">Cancel</button>\n        <button class="btn btn-primary" id="govFSubmit" type="button">Submit to Enterprise Architecture</button>\n      </div>\n    </div>\n  </div>\n\n  \n`;
  function create(host) {
    const {GS: GS, S: S, govToast: govToast, openGovDrawer: openGovDrawer, closeGovDrawer: closeGovDrawer, govRequestTargetInfo: govRequestTargetInfo, loadGovernanceData: loadGovernanceData, renderGovernance: renderGovernance} = host;
    const {hasHrTag: hasHrTag, HR_TAG_FIELDS: HR_TAG_FIELDS, HR_EMPLOYEE_EMAIL_FIELD: HR_EMPLOYEE_EMAIL_FIELD, HR_EMPLOYEE_CODE_FIELD: HR_EMPLOYEE_CODE_FIELD, HR_EMPLOYEE_ENTITY: HR_EMPLOYEE_ENTITY, getEntityMeta: getEntityMeta, fetchJson: fetchJson, clientUrl: clientUrl, getXrm: getXrm, retrieveMultiple: retrieveMultiple, ACCOUNT_CLASSIFICATION_TABLE: ACCOUNT_CLASSIFICATION_TABLE, govSelectedParentFromRequest: govSelectedParentFromRequest, GOV_ENTITY_HIERARCHY: GOV_ENTITY_HIERARCHY, govRequestParentInfo: govRequestParentInfo, govFirst: govFirst, govParentIdFromRequest: govParentIdFromRequest, govResolveTypeKey: govResolveTypeKey, GOV_LABELS: GOV_LABELS, LABELS: LABELS, CONFIG: CONFIG, govCanEditRequest: govCanEditRequest, govCurrentUser: govCurrentUser, nid: nid, DOCTOR_EXCLUSIVENESS_FIELD: DOCTOR_EXCLUSIVENESS_FIELD, govLoadLiveParentOptions: govLoadLiveParentOptions, govLookupInfo: govLookupInfo, SUBACCOUNT_ACCOUNT_TYPE_FIELD: SUBACCOUNT_ACCOUNT_TYPE_FIELD, ACCOUNT_GEOGRAPHICAL_FIELD: ACCOUNT_GEOGRAPHICAL_FIELD, govLoadChoiceOptions: govLoadChoiceOptions, GOV_HIDDEN_TOP_LEVEL_TYPES: GOV_HIDDEN_TOP_LEVEL_TYPES, GOVERNANCE_ENTITY_TYPES: GOVERNANCE_ENTITY_TYPES, govCurrentUserDepartmentBinding: govCurrentUserDepartmentBinding, govCurrentUserId: govCurrentUserId, GOV_MOD_TYPE_LABELS: GOV_MOD_TYPE_LABELS, GOV_TARGET_RECORD_LOOKUP_FIELDS: GOV_TARGET_RECORD_LOOKUP_FIELDS, govGenerateEntityCode: govGenerateEntityCode, govChoiceValue: govChoiceValue, esc: esc} = global.OrgCore;
    if (!document.getElementById('orgRequestFormStyle')) {
      const st = document.createElement('style');
      st.id = 'orgRequestFormStyle';
      st.textContent = FORM_CSS;
      const first = document.head.querySelector('style');
      if (first) document.head.insertBefore(st, first); else document.head.appendChild(st);
    }
    if (!document.getElementById('govModalOverlay')) {
      document.body.insertAdjacentHTML('beforeend', FORM_MARKUP);
    }
    if (!host.hasBulkUpload) {
      const link = document.getElementById('govBulkOpenLink');
      if (link && link.parentElement) link.parentElement.style.display = 'none';
    }
    const GOV_MODIFICATION_TYPES = {
      company: [ 'nameChange', 'others' ],
      businessUnit: [ 'nameChange', 'parentHierarchyChange', 'others' ],
      sector: [ 'nameChange', 'others' ],
      function: [ 'nameChange', 'parentHierarchyChange', 'others' ],
      functionCategory: [ 'nameChange', 'parentHierarchyChange', 'others' ],
      section: [ 'nameChange', 'parentHierarchyChange', 'others' ],
      subsection: [ 'nameChange', 'parentHierarchyChange', 'others' ],
      specialty: [ 'nameChange', 'arabicNameChange', 'regionChange', 'businessUnitChange', 'others' ],
      subspecialty: [ 'nameChange', 'arabicNameChange', 'parentHierarchyChange', 'others' ],
      doctor: [ 'nameChange', 'parentHierarchyChange', 'others' ],
      account: [ 'nameChange', 'accountTypeChange', 'accountClassificationChange', 'geographicalChange', 'accountCodeChange', 'others' ],
      subAccount: [ 'nameChange', 'parentHierarchyChange', 'accountClassificationChange', 'accountCodeChange', 'others' ]
    };
    const GOV_CHILD_OPTIONS_BY_PARENT = function() {
      const map = {};
      GOV_ENTITY_HIERARCHY.forEach(e => {
        (e.parentOptions || []).forEach(opt => {
          if (opt.noChildLink) return;
          if (!map[opt.typeKey]) map[opt.typeKey] = [];
          map[opt.typeKey].push({
            typeKey: e.key,
            label: e.label,
            flatKey: e.key
          });
        });
      });
      if (map.function) map.function.push({
        typeKey: 'functionCategory',
        label: 'Function Category',
        flatKey: 'functionCategory'
      });
      map.functionCategory = [ {
        typeKey: 'section',
        label: 'Section',
        flatKey: 'section'
      }, {
        typeKey: 'subsection',
        label: 'Sub-section',
        flatKey: 'subsection'
      } ];
      return map;
    }();
    function govFunctionCategoryValues() {
      const set = new Set;
      (S.flat.functionCategory || []).forEach(fc => {
        if (fc.name) set.add(fc.name);
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b));
    }
    function govPopulateFunctionCategoryOptions() {
      const list = govFunctionCategoryValues();
      const filterSel = document.getElementById('govFFunctionCategoryFilter');
      if (filterSel) {
        const prev = filterSel.value;
        filterSel.innerHTML = '<option value="">All categories</option>' + list.map(c => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('');
        if (list.includes(prev)) filterSel.value = prev;
      }
    }
    function govSelectedRecordName() {
      const sel = document.getElementById('govFRecord');
      if (!sel || !sel.value) return '';
      const opt = sel.options[sel.selectedIndex];
      return opt ? opt.textContent : '';
    }
    function govFormTitle() {
      const type = document.getElementById('govFEntityType').value;
      const label = (GS.formMode === 'add' ? GOV_LABELS[type] : LABELS[type]) || type || '';
      if (GS.formMode === 'modify') {
        const rec = govSelectedRecordName();
        return 'Modify ' + label + (rec ? ': ' + rec : '');
      }
      if (GS.formMode === 'add') {
        const name = (document.getElementById('govFEntityName').value || '').trim();
        return 'Add ' + label + (name ? ': ' + name : '');
      }
      return 'Add New ' + label;
    }
    async function govUploadSupportingDocument(entityName, rowId, file) {
      if (!file) return;
      const cfg = CONFIG.governance, f = cfg.fields;
      const meta = await getEntityMeta(entityName);
      const url = clientUrl() + '/api/data/v9.2/' + meta.EntitySetName + '(' + rowId + ')/' + f.supportingDocument;
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/octet-stream',
          'x-ms-file-name': encodeURIComponent(file.name),
          'OData-MaxVersion': '4.0',
          'OData-Version': '4.0'
        },
        body: await file.arrayBuffer()
      });
      if (!response.ok) throw new Error('Supporting document upload failed (' + response.status + ').');
    }
    function govSelectedFunctionCategoryValue(type) {
      if (type === 'specialization') {
        const wrap = document.getElementById('govFFunctionCategoryFilterWrap');
        const sel = document.getElementById('govFFunctionCategoryFilter');
        if (wrap && wrap.style.display !== 'none' && sel && !sel.disabled) return (sel.value || '').trim();
      }
      return '';
    }
    let govRequestColumnSet = null;
    async function govMissingRequestColumns(columns) {
      const entity = CONFIG.governance.requestWriteEntity;
      try {
        if (!govRequestColumnSet) {
          const data = await fetchJson(clientUrl() + '/api/data/v9.2/EntityDefinitions(LogicalName=\'' + entity + '\')/Attributes?$select=LogicalName');
          govRequestColumnSet = new Set((data.value || []).map(a => String(a.LogicalName || '').toLowerCase()));
        }
      } catch (e) {
        return [];
      }
      return columns.filter(c => c && !govRequestColumnSet.has(String(c).toLowerCase()));
    }
    async function govBuildPayloadFromForm(statusLabel) {
      const cfg = CONFIG.governance, f = cfg.fields, labels = cfg.labels;
      const payload = {};
      const type = document.getElementById('govFEntityType').value;
      const label = (GS.formMode === 'add' ? GOV_LABELS[type] : LABELS[type]) || type || '';
      const description = (document.getElementById('govFReason').value || '').trim();
      const justification = GS.formMode === 'add' ? '' : (document.getElementById('govFJustification').value || '').trim();
      payload[f.title] = govFormTitle();
      payload[f.type] = await govChoiceValue(cfg.requestWriteEntity, f.type, GS.formMode === 'modify' ? labels.requestType.modify : labels.requestType.add);
      payload[f.table] = await govChoiceValue(cfg.requestWriteEntity, f.table, label);
      if (GS.formMode !== 'add') payload[f.reason] = justification;
      payload[f.technical] = (GS.formMode === 'modify' ? 'Existing record: ' + govSelectedRecordName() + (description ? ' — ' : '') : '') + description;
      payload[f.status] = await govChoiceValue(cfg.requestWriteEntity, f.status, statusLabel || labels.requestStatus.pendingEA);
      payload[f.implementationStatus] = await govChoiceValue(cfg.requestWriteEntity, f.implementationStatus, labels.implementationStatus.notImplemented);
      if (GS.formMode === 'add') {
        const entityName = (document.getElementById('govFEntityName').value || '').trim();
        const manualAccountCode = type === 'account' ? (document.getElementById('govFAccountCode').value || '').trim() : type === 'subAccount' ? (document.getElementById('govFSubAccountCode').value || '').trim() : '';
        const entityCode = type === 'account' || type === 'subAccount' ? manualAccountCode : type === 'specialty' || type === 'subspecialty' ? '' : govGenerateEntityCode(entityName);
        if (entityName && f.entityName) payload[f.entityName] = entityName;
        if (entityCode && f.entityCode) payload[f.entityCode] = entityCode;
        if (type === 'specialization') {
          const categoryId = govSelectedFunctionCategoryValue(type);
          if (categoryId && f.functionCategoryParent) {
            const catInfo = await govLookupInfo(cfg.requestWriteEntity, f.functionCategoryParent);
            payload[catInfo.navigation + '@odata.bind'] = '/' + catInfo.targetSet + '(' + String(categoryId).replace(/[{}]/g, '') + ')';
          }
        }
        if (type === 'position') {
          const missingCols = await govMissingRequestColumns([ f.positionJobType ]);
          if (missingCols.length) throw new Error('The Position request needs this column on ' + cfg.requestWriteEntity + ', but it doesn\'t exist: ' + missingCols.join(', ') + '. Create it as a single-line Text column (or set CONFIG.governance.fields.positionJobType to your column\'s name).');
          const jobTypeLabel = govSelectedJobTypeLabel();
          if (jobTypeLabel && f.positionJobType) payload[f.positionJobType] = jobTypeLabel;
        }
        if (type === 'specialty' || type === 'subspecialty') {
          const arabicVal = (document.getElementById('govFArabicName').value || '').trim();
          const regionVal = type === 'specialty' ? (document.getElementById('govFSpecialtyRegion').value || '').trim() : '';
          const buSel = type === 'specialty' ? govSelectedParentMultiValues('govFSubAccountBUList') : [];
          const needed = [ arabicVal && f.arabicName, regionVal && f.specialtyRegion, buSel.length && f.specialtyBusinessUnits ].filter(Boolean);
          const missingCols = await govMissingRequestColumns(needed);
          if (missingCols.length) throw new Error('The ' + label + ' request needs these column(s) on ' + cfg.requestWriteEntity + ', but they don\'t exist: ' + missingCols.join(', ') + '. Create them as single-line Text columns (or change their names in CONFIG.governance.fields) and submit again.');
          if (arabicVal && f.arabicName) payload[f.arabicName] = arabicVal;
          if (regionVal && f.specialtyRegion) payload[f.specialtyRegion] = regionVal;
          if (buSel.length && f.specialtyBusinessUnits) payload[f.specialtyBusinessUnits] = buSel.map(b => b.name).join(', ');
        }
        if (type === 'doctor') {
          const missingCols = await govMissingRequestColumns([ f.doctorExclusiveness, f.doctorHrCode, f.doctorEmail, f.doctorBusinessUnit, f.doctorSection, f.doctorSubsection ]);
          if (missingCols.length) throw new Error('The Doctor request needs these column(s) on ' + cfg.requestWriteEntity + ', but they don\'t exist: ' + missingCols.join(', ') + '. Create them as single-line Text columns (or change their names in CONFIG.governance.fields) and submit again.');
          const exVal = (document.getElementById('govFDoctorExclusiveness').value || '').trim();
          if (exVal && f.doctorExclusiveness) payload[f.doctorExclusiveness] = exVal;
          const hrVal = govDoctorHrCodeValue();
          if (hrVal && f.doctorHrCode) payload[f.doctorHrCode] = hrVal;
          const emailVal = (document.getElementById('govFDoctorEmail').value || '').trim();
          if (emailVal && f.doctorEmail) payload[f.doctorEmail] = emailVal;
          const buVal = (document.getElementById('govFDoctorBU').value || '').trim();
          if (buVal && f.doctorBusinessUnit) payload[f.doctorBusinessUnit] = buVal;
          const secVal = (document.getElementById('govFDoctorSection').value || '').trim();
          if (secVal && f.doctorSection) payload[f.doctorSection] = secVal;
          const subVal = (document.getElementById('govFDoctorSubsection').value || '').trim();
          if (subVal && f.doctorSubsection) payload[f.doctorSubsection] = subVal;
        }
        const childLinks = govSelectedChildLinks();
        if (childLinks.length && f.childLinks) payload[f.childLinks] = JSON.stringify(childLinks);
        const opt = govCurrentParentOption();
        if (type === 'account') {
          const buSel = govSelectedParentMultiValues();
          if (buSel.length && f.accountBusinessUnits) payload[f.accountBusinessUnits] = buSel.map(b => b.name).join(', ');
          const accountTypeVal = (document.getElementById('govFAccountType').value || '').trim();
          if (accountTypeVal && f.accountType) payload[f.accountType] = accountTypeVal;
          const classificationVal = (document.getElementById('govFAccountClassification').value || '').trim();
          if (classificationVal && f.accountClassification) payload[f.accountClassification] = classificationVal;
          const geographicalVal = (document.getElementById('govFAccountGeographical').value || '').trim();
          if (geographicalVal && f.accountGeographical) payload[f.accountGeographical] = geographicalVal;
        } else {
          const parentId = (document.getElementById('govFParent').value || '').trim();
          if (opt && parentId) {
            const parentInfo = await govLookupInfo(cfg.requestWriteEntity, opt.field);
            payload[parentInfo.navigation + '@odata.bind'] = '/' + parentInfo.targetSet + '(' + String(parentId).replace(/[{}]/g, '') + ')';
          }
          for (const [n, optX] of govExtraParentOptions(type).entries()) {
            const selX = document.getElementById('govFParentX' + n);
            const idX = selX ? (selX.value || '').trim() : '';
            if (!idX) continue;
            const infoX = await govLookupInfo(cfg.requestWriteEntity, optX.field);
            payload[infoX.navigation + '@odata.bind'] = '/' + infoX.targetSet + '(' + idX.replace(/[{}]/g, '') + ')';
          }
          if (type === 'subAccount') {
            const subAccountTypeVal = (document.getElementById('govFSubAccountType').value || '').trim();
            if (subAccountTypeVal && f.accountType) payload[f.accountType] = subAccountTypeVal;
            const subClassificationVal = (document.getElementById('govFSubAccountClassification').value || '').trim();
            if (subClassificationVal && f.accountClassification) payload[f.accountClassification] = subClassificationVal;
            const subBuSel = govSelectedParentMultiValues('govFSubAccountBUList');
            if (subBuSel.length && f.accountBusinessUnits) payload[f.accountBusinessUnits] = subBuSel.map(b => b.name).join(', ');
          }
        }
        if (type === 'businessUnit') {
          const regionId = (document.getElementById('govFBuRegion').value || '').trim();
          if (regionId && f.businessUnitRegion) {
            const regionInfo = await govLookupInfo(cfg.requestWriteEntity, f.businessUnitRegion);
            payload[regionInfo.navigation + '@odata.bind'] = '/' + regionInfo.targetSet + '(' + String(regionId).replace(/[{}]/g, '') + ')';
          }
        }
      } else if (GS.formMode === 'modify') {
        const targetId = (document.getElementById('govFRecord').value || '').trim();
        const modType = (document.getElementById('govFModType').value || '').trim();
        if (targetId && f.targetRecordId) payload[f.targetRecordId] = targetId.replace(/[{}]/g, '');
        const mirrorField = GOV_TARGET_RECORD_LOOKUP_FIELDS[type];
        if (targetId && mirrorField) {
          const mirrorInfo = await govLookupInfo(cfg.requestWriteEntity, mirrorField);
          payload[mirrorInfo.navigation + '@odata.bind'] = '/' + mirrorInfo.targetSet + '(' + targetId.replace(/[{}]/g, '') + ')';
        }
        if (modType && f.modificationType) {
          payload[f.modificationType] = GOV_MOD_TYPE_LABELS[modType] || modType;
        }
        if (modType === 'nameChange') {
          const newName = (document.getElementById('govFEntityName').value || '').trim();
          if (newName && f.entityName) payload[f.entityName] = newName;
        } else if (modType === 'accountTypeChange') {
          const newAccountType = (document.getElementById('govFAccountType').value || '').trim();
          if (newAccountType && f.accountType) payload[f.accountType] = newAccountType;
        } else if (modType === 'accountClassificationChange') {
          const classSelId = type === 'subAccount' ? 'govFSubAccountClassification' : 'govFAccountClassification';
          const newClassification = (document.getElementById(classSelId).value || '').trim();
          if (newClassification && f.accountClassification) payload[f.accountClassification] = newClassification;
        } else if (modType === 'geographicalChange') {
          const newGeographical = (document.getElementById('govFAccountGeographical').value || '').trim();
          if (newGeographical && f.accountGeographical) payload[f.accountGeographical] = newGeographical;
        } else if (modType === 'arabicNameChange' || modType === 'regionChange' || modType === 'businessUnitChange') {
          const col = modType === 'arabicNameChange' ? f.arabicName : modType === 'regionChange' ? f.specialtyRegion : f.specialtyBusinessUnits;
          const missingCols = await govMissingRequestColumns([ col ]);
          if (missingCols.length) throw new Error('This request needs the column ' + missingCols.join(', ') + ' on ' + cfg.requestWriteEntity + ', but it doesn\'t exist.');
          const val = modType === 'arabicNameChange' ? (document.getElementById('govFArabicName').value || '').trim() : modType === 'regionChange' ? (document.getElementById('govFSpecialtyRegion').value || '').trim() : govSelectedParentMultiValues('govFSubAccountBUList').map(b => b.name).join(', ');
          if (val && col) payload[col] = val;
        } else if (modType === 'accountCodeChange') {
          const codeSelId = type === 'subAccount' ? 'govFSubAccountCode' : 'govFAccountCode';
          const newCode = (document.getElementById(codeSelId).value || '').trim();
          if (newCode && f.entityCode) payload[f.entityCode] = newCode;
        } else if (modType === 'parentHierarchyChange' || modType === 'scopeChange' || modType === 'specializationChange') {
          const opt = govCurrentParentOption();
          const newParentId = (document.getElementById('govFParent').value || '').trim();
          if (opt && newParentId) {
            const parentInfo = await govLookupInfo(cfg.requestWriteEntity, opt.field);
            payload[parentInfo.navigation + '@odata.bind'] = '/' + parentInfo.targetSet + '(' + String(newParentId).replace(/[{}]/g, '') + ')';
          }
          if (type === 'businessUnit' && modType === 'parentHierarchyChange') {
            const regionId = (document.getElementById('govFBuRegion').value || '').trim();
            if (regionId && f.businessUnitRegion) {
              const regionInfo = await govLookupInfo(cfg.requestWriteEntity, f.businessUnitRegion);
              payload[regionInfo.navigation + '@odata.bind'] = '/' + regionInfo.targetSet + '(' + String(regionId).replace(/[{}]/g, '') + ')';
            }
          }
        } else if (modType === 'effectiveDateChange') {
          const fromVal = (document.getElementById('govFEffFrom').value || '').trim();
          const toVal = (document.getElementById('govFEffTo').value || '').trim();
          if (fromVal && f.effectiveFrom) payload[f.effectiveFrom] = fromVal;
          if (toVal && f.effectiveTo) payload[f.effectiveTo] = toVal;
        }
      }
      const userId = govCurrentUserId();
      if (userId) {
        const requesterInfo = await govLookupInfo(cfg.requestWriteEntity, f.requestedBy);
        payload[requesterInfo.navigation + '@odata.bind'] = '/' + requesterInfo.targetSet + '(' + userId + ')';
      }
      const departmentBinding = await govCurrentUserDepartmentBinding();
      if (departmentBinding) {
        payload[departmentBinding.navigation + '@odata.bind'] = '/' + departmentBinding.targetSet + '(' + departmentBinding.id + ')';
      }
      return payload;
    }
    async function govCreateLiveRequest() {
      const entityName = GS.entityName || CONFIG.governance.requestWriteEntity;
      if (!entityName) throw new Error('Taxonomy Change Request table is not configured.');
      const xrm = getXrm();
      if (!xrm || !xrm.WebApi || !xrm.WebApi.createRecord) throw new Error('Xrm.WebApi.createRecord is not available.');
      const payload = await govBuildPayloadFromForm(CONFIG.governance.labels.requestStatus.pendingEA);
      const result = await xrm.WebApi.createRecord(entityName, payload);
      const file = (GS.pendingFiles || [])[0];
      let attachmentWarning = '';
      if (file) {
        try {
          await govUploadSupportingDocument(entityName, result.id, file);
        } catch (e) {
          const detail = e && e.message || String(e);
          console.warn('Supporting document upload failed; request record was still created:', e);
          attachmentWarning = 'Request saved, but the attachment failed to upload (“' + detail + '”). You can try re-attaching it from the request.';
        }
      }
      result.attachmentWarning = attachmentWarning;
      return result;
    }
    function govPopulateEntityOptions(mode) {
      const sel = document.getElementById('govFEntityType');
      if (!sel) return;
      const add = mode === 'add';
      const list = (add ? GOV_ENTITY_HIERARCHY.map(e => e.key) : GOVERNANCE_ENTITY_TYPES).filter(t => !GOV_HIDDEN_TOP_LEVEL_TYPES.includes(t));
      const labels = add ? GOV_LABELS : LABELS;
      sel.innerHTML = '<option value="">Select an entity…</option>' + list.map(t => '<option value="' + t + '">' + esc(labels[t]) + '</option>').join('');
    }
    const LIVE_SEARCH_RECORD_TYPES = new Set([ 'subAccount' ]);
    function govPopulateRecordOptions(type) {
      const sel = document.getElementById('govFRecord');
      if (!sel) return;
      if (LIVE_SEARCH_RECORD_TYPES.has(type)) {
        sel.dataset.liveType = type;
        sel.innerHTML = '<option value="">Type to search…</option>';
        return;
      }
      delete sel.dataset.liveType;
      const nodes = (S.flat[type] || []).slice().sort((a, b) => (a.pickName || a.name || '').localeCompare(b.pickName || b.name || ''));
      sel.innerHTML = '<option value="">Select a record…</option>' + nodes.map(n => '<option value="' + esc(n.id) + '">' + esc(n.pickName || n.name || '') + '</option>').join('');
    }
    const GOV_COMBO_DEFS = {
      record: {
        sel: 'govFRecord',
        input: 'govFRecordSearch',
        combo: 'govFRecordCombo',
        panel: 'govFRecordPanel',
        list: 'govFRecordList',
        placeholder: function(sel, opts) {
          if (sel.disabled) return 'Select an entity first…';
          if (sel.dataset.liveType) return 'Search records…';
          return opts.length ? 'Search records…' : 'No records found';
        }
      },
      parent: {
        sel: 'govFParent',
        input: 'govFParentSearch',
        combo: 'govFParentCombo',
        panel: 'govFParentPanel',
        list: 'govFParentList',
        placeholder: function(sel, opts) {
          if (sel.disabled) {
            const first = sel.options[0];
            return first ? first.textContent : 'Select a parent entity type first…';
          }
          return opts.length ? 'Search…' : 'No records found';
        }
      },
      hrcode: {
        sel: 'govFDoctorHrCode',
        input: 'govFDoctorHrCodeSearch',
        combo: 'govFDoctorHrCodeCombo',
        panel: 'govFDoctorHrCodePanel',
        list: 'govFDoctorHrCodeList',
        placeholder: function(sel, opts) {
          if (sel.disabled) {
            const first = sel.options[0];
            return first ? first.textContent : 'Select Exclusiveness first';
          }
          return opts.length ? 'Search HR code' : 'No HR codes found';
        }
      },
      doctorname: {
        sel: 'govFDoctorName',
        input: 'govFDoctorNameSearch',
        combo: 'govFDoctorNameCombo',
        panel: 'govFDoctorNamePanel',
        list: 'govFDoctorNameList',
        placeholder: function(sel, opts) {
          if (sel.disabled) {
            const first = sel.options[0];
            return first ? first.textContent : 'Select Exclusiveness first';
          }
          return opts.length ? 'Search doctor name' : 'No doctors found';
        }
      },
      doctoremail: {
        sel: 'govFDoctorEmailSel',
        input: 'govFDoctorEmailSearch',
        combo: 'govFDoctorEmailCombo',
        panel: 'govFDoctorEmailPanel',
        list: 'govFDoctorEmailList',
        placeholder: function(sel, opts) {
          if (sel.disabled) {
            const first = sel.options[0];
            return first ? first.textContent : 'Select Exclusiveness first';
          }
          return opts.length ? 'Search email' : 'No emails found';
        }
      }
    };
    let govRecordSearchTimer = null;
    let govRecordSearchSeq = 0;
    async function govLiveSearchRecordOptions(type, query) {
      const e = govComboEls('record');
      if (!e || !e.list) return;
      const q = (query || '').trim();
      if (q.length < 2) {
        e.list.innerHTML = '<div class="gov-cdrop-empty">Type at least 2 characters to search…</div>';
        if (e.combo) e.combo.classList.add('open');
        if (e.panel) e.panel.style.display = 'flex';
        return;
      }
      const mySeq = ++govRecordSearchSeq;
      e.list.innerHTML = '<div class="gov-cdrop-empty">Searching…</div>';
      if (e.combo) e.combo.classList.add('open');
      if (e.panel) e.panel.style.display = 'flex';
      try {
        const table = CONFIG.tables[type];
        const meta = await getEntityMeta(table.entityName);
        const idCol = meta.PrimaryIdAttribute;
        const nameField = table.nameField || meta.PrimaryNameAttribute;
        const pickField = table.pickNameField && table.pickNameField !== nameField ? table.pickNameField : '';
        const escaped = q.replace(/'/g, '\'\'');
        const tagField = HR_TAG_FIELDS[table.entityName] || '';
        const filter = pickField ? '(contains(' + pickField + ',\'' + escaped + '\') or contains(' + nameField + ',\'' + escaped + '\'))' : 'contains(' + nameField + ',\'' + escaped + '\')';
        const result = await retrieveMultiple(table.entityName, '?$select=' + idCol + ',' + nameField + (pickField ? ',' + pickField : '') + (tagField ? ',' + tagField : '') + '&$filter=' + filter + '&$top=' + (tagField ? 200 : 25));
        if (mySeq !== govRecordSearchSeq) return;
        const opts = (result.entities || []).filter(row => !tagField || hasHrTag(row, tagField)).slice(0, 25).map(row => ({
          value: row[idCol],
          textContent: (pickField && row[pickField] && String(row[pickField]).trim() ? row[pickField] : row[nameField]) || '(blank)'
        })).sort((a, b) => (a.textContent || '').localeCompare(b.textContent || ''));
        e.list.innerHTML = opts.length ? opts.map(o => '<div class="gov-cdrop-item" data-value="' + esc(o.value) + '">' + esc(o.textContent) + '</div>').join('') : '<div class="gov-cdrop-empty">No matching records</div>';
      } catch (err) {
        if (mySeq !== govRecordSearchSeq) return;
        e.list.innerHTML = '<div class="gov-cdrop-empty">Search failed — try again</div>';
      }
    }
    function govComboEls(key) {
      const cfg = GOV_COMBO_DEFS[key];
      if (!cfg) return null;
      return {
        cfg: cfg,
        sel: document.getElementById(cfg.sel),
        input: document.getElementById(cfg.input),
        combo: document.getElementById(cfg.combo),
        panel: document.getElementById(cfg.panel),
        list: document.getElementById(cfg.list)
      };
    }
    function govSyncCombo(key) {
      const e = govComboEls(key);
      if (!e || !e.sel || !e.input) return;
      govBindComboEvents(key);
      e.input.disabled = e.sel.disabled;
      const opts = Array.from(e.sel.options).filter(o => o.value);
      const selectedOpt = e.sel.selectedIndex >= 0 ? e.sel.options[e.sel.selectedIndex] : null;
      e.input.value = selectedOpt && selectedOpt.value ? selectedOpt.textContent : '';
      e.input.placeholder = e.cfg.placeholder(e.sel, opts);
      govCloseCombo(key);
    }
    const GOV_COMBO_RENDER_CAP = 300;
    function govRenderComboList(key, opts, filter) {
      const e = govComboEls(key);
      if (!e || !e.list) return;
      const q = (filter || '').trim().toLowerCase();
      const filtered = q ? opts.filter(o => (o.textContent || '').toLowerCase().indexOf(q) !== -1) : opts;
      if (!filtered.length) {
        e.list.innerHTML = '<div class="gov-cdrop-empty">No matching records</div>';
        return;
      }
      const shown = filtered.slice(0, GOV_COMBO_RENDER_CAP);
      let html = shown.map(o => '<div class="gov-cdrop-item" data-value="' + esc(o.value) + '">' + esc(o.textContent) + '</div>').join('');
      if (filtered.length > GOV_COMBO_RENDER_CAP) {
        html += '<div class="gov-cdrop-empty">Showing first ' + GOV_COMBO_RENDER_CAP + ' of ' + filtered.length.toLocaleString() + ' — type to narrow</div>';
      }
      e.list.innerHTML = html;
    }
    function govSelectComboValue(key, value, text) {
      const e = govComboEls(key);
      if (!e || !e.sel || !e.input) return;
      if (value && !Array.from(e.sel.options).some(o => o.value === value)) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = text;
        e.sel.appendChild(opt);
      }
      e.sel.value = value;
      e.input.value = text;
      e.sel.dispatchEvent(new Event('change'));
      govCloseCombo(key);
    }
    function govOpenCombo(key, filter) {
      const e = govComboEls(key);
      if (!e || !e.sel || !e.input || e.input.disabled || !e.combo || !e.panel) return;
      const opts = Array.from(e.sel.options).filter(o => o.value);
      if (!opts.length) return;
      govRenderComboList(key, opts, filter);
      e.combo.classList.add('open');
      e.panel.style.display = 'flex';
    }
    function govCloseCombo(key) {
      const e = govComboEls(key);
      if (!e) return;
      if (e.combo) e.combo.classList.remove('open');
      if (e.panel) e.panel.style.display = 'none';
      if (e.sel && e.input) {
        const selectedOpt = e.sel.selectedIndex >= 0 ? e.sel.options[e.sel.selectedIndex] : null;
        e.input.value = selectedOpt && selectedOpt.value ? selectedOpt.textContent : '';
      }
    }
    function govCloseAllCombos() {
      Object.keys(GOV_COMBO_DEFS).forEach(govCloseCombo);
    }
    function govBindComboEvents(key) {
      const e = govComboEls(key);
      if (!e || !e.combo || !e.input || !e.list || e.combo.dataset.bound) return;
      e.combo.dataset.bound = '1';
      e.input.addEventListener('focus', () => {
        const sel = document.getElementById(e.cfg.sel);
        if (sel && sel.dataset.liveType) {
          const q = e.input.value;
          if (q.trim().length >= 2) govLiveSearchRecordOptions(sel.dataset.liveType, q); else {
            e.list.innerHTML = '<div class="gov-cdrop-empty">Type at least 2 characters to search…</div>';
            e.combo.classList.add('open');
            e.panel.style.display = 'flex';
          }
          return;
        }
        govOpenCombo(key, '');
      });
      e.input.addEventListener('click', () => {
        const sel = document.getElementById(e.cfg.sel);
        if (sel && sel.dataset.liveType) return;
        const hasPick = !!(sel && sel.value);
        govOpenCombo(key, e.combo.classList.contains('open') && !hasPick ? e.input.value : '');
      });
      e.input.addEventListener('input', () => {
        const sel = document.getElementById(e.cfg.sel);
        if (sel.value) sel.value = '';
        if (sel.dataset.liveType) {
          clearTimeout(govRecordSearchTimer);
          const liveType = sel.dataset.liveType, q = e.input.value;
          govRecordSearchTimer = setTimeout(() => govLiveSearchRecordOptions(liveType, q), 300);
          return;
        }
        govOpenCombo(key, e.input.value);
      });
      e.input.addEventListener('blur', () => {
        setTimeout(() => govCloseCombo(key), 150);
      });
      e.input.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') {
          govCloseCombo(key);
          return;
        }
        if (ev.key === 'Enter') {
          ev.preventDefault();
          const first = e.list.querySelector('.gov-cdrop-item[data-value]');
          if (first) govSelectComboValue(key, first.dataset.value, first.textContent);
        }
      });
      e.list.addEventListener('click', ev => {
        const item = ev.target.closest('.gov-cdrop-item[data-value]');
        if (!item) return;
        govSelectComboValue(key, item.dataset.value, item.textContent);
      });
    }
    function govCurrentEntityDef() {
      const type = document.getElementById('govFEntityType').value;
      return GOV_ENTITY_HIERARCHY.find(e => e.key === type) || null;
    }
    function govCurrentParentOption() {
      const def = govCurrentEntityDef();
      if (!def) return null;
      const typeSel = document.getElementById('govFParentType');
      const typeKey = typeSel ? typeSel.value : '';
      return def.parentOptions.find(o => o.typeKey === typeKey) || null;
    }
    function govUpdateAccountTypeVisibility(type) {
      const wrap = document.getElementById('govFAccountTypeWrap');
      const sel = document.getElementById('govFAccountType');
      if (!wrap || !sel) return;
      const show = GS.formMode === 'add' && type === 'account';
      wrap.style.display = show ? '' : 'none';
      if (show) {
        const label = wrap.querySelector('label');
        if (label) label.innerHTML = 'Account Type <span class="opt">(optional)</span>';
        govPopulateAccountTypeOptions();
      } else {
        sel.value = '';
        sel.disabled = true;
      }
    }
    async function govPopulateAccountTypeOptions() {
      const sel = document.getElementById('govFAccountType');
      if (!sel) return;
      sel.disabled = true;
      sel.innerHTML = '<option value="">Loading Account Type options…</option>';
      try {
        const table = CONFIG.tables.account;
        const options = await govLoadChoiceOptions(table.entityName, 'crm_accounttype');
        if (!options.length) {
          sel.innerHTML = '<option value="">No Account Type options found</option>';
          return;
        }
        sel.innerHTML = '<option value="">No Account Type</option>' + options.map(o => '<option value="' + esc(o.label) + '">' + esc(o.label) + '</option>').join('');
        sel.disabled = false;
      } catch (e) {
        sel.innerHTML = '<option value="">Unable to load Account Type options</option>';
      }
    }
    function govUpdateAccountGeographicalVisibility(type) {
      const wrap = document.getElementById('govFAccountGeographicalWrap');
      const sel = document.getElementById('govFAccountGeographical');
      if (!wrap || !sel) return;
      const show = GS.formMode === 'add' && type === 'account';
      wrap.style.display = show ? '' : 'none';
      if (show) {
        const label = wrap.querySelector('label');
        if (label) label.innerHTML = 'Geographical <span class="opt">(optional)</span>';
        govPopulateAccountGeographicalOptions();
      } else {
        sel.value = '';
        sel.disabled = true;
      }
    }
    async function govPopulateAccountGeographicalOptions() {
      const sel = document.getElementById('govFAccountGeographical');
      if (!sel) return;
      sel.disabled = true;
      sel.innerHTML = '<option value="">Loading Geographical options…</option>';
      try {
        const table = CONFIG.tables.account;
        const options = await govLoadChoiceOptions(table.entityName, ACCOUNT_GEOGRAPHICAL_FIELD);
        if (!options.length) {
          sel.innerHTML = '<option value="">No Geographical options found</option>';
          return;
        }
        sel.innerHTML = '<option value="">No Geographical</option>' + options.map(o => '<option value="' + esc(o.label) + '">' + esc(o.label) + '</option>').join('');
        sel.disabled = false;
      } catch (e) {
        sel.innerHTML = '<option value="">Unable to load Geographical options</option>';
      }
    }
    function govUpdateAccountClassificationVisibility(type) {
      const wrapId = type === 'subAccount' ? 'govFSubAccountClassificationWrap' : 'govFAccountClassificationWrap';
      const selId = type === 'subAccount' ? 'govFSubAccountClassification' : 'govFAccountClassification';
      [ 'govFAccountClassificationWrap', 'govFSubAccountClassificationWrap' ].forEach(id => {
        if (id !== wrapId) {
          const w = document.getElementById(id);
          if (w) w.style.display = 'none';
        }
      });
      [ 'govFAccountClassification', 'govFSubAccountClassification' ].forEach(id => {
        if (id !== selId) {
          const s = document.getElementById(id);
          if (s) {
            s.value = '';
            s.disabled = true;
          }
        }
      });
      const wrap = document.getElementById(wrapId);
      const sel = document.getElementById(selId);
      if (!wrap || !sel) return;
      const show = GS.formMode === 'add' && (type === 'account' || type === 'subAccount');
      wrap.style.display = show ? '' : 'none';
      if (show) govPopulateAccountClassificationOptions(selId); else {
        sel.value = '';
        sel.disabled = true;
      }
    }
    async function govPopulateAccountClassificationOptions(selId) {
      const sel = document.getElementById(selId);
      if (!sel) return;
      sel.disabled = true;
      sel.innerHTML = '<option value="">Loading Account Classification options…</option>';
      try {
        const t = ACCOUNT_CLASSIFICATION_TABLE;
        const res = await retrieveMultiple(t.entityName, '?$select=' + t.idField + ',' + t.nameField + '&$orderby=' + t.nameField + '&$top=2000');
        const options = (res.entities || []).map(r => r[t.nameField]).filter(Boolean);
        if (!options.length) {
          sel.innerHTML = '<option value="">No Account Classification options found</option>';
          return;
        }
        sel.innerHTML = '<option value="">No Account Classification</option>' + options.map(o => '<option value="' + esc(o) + '">' + esc(o) + '</option>').join('');
        sel.disabled = false;
      } catch (e) {
        sel.innerHTML = '<option value="">Unable to load Account Classification options</option>';
      }
    }
    function govUpdateAccountCodeVisibility(type) {
      const wrapId = type === 'subAccount' ? 'govFSubAccountCodeWrap' : 'govFAccountCodeWrap';
      const inpId = type === 'subAccount' ? 'govFSubAccountCode' : 'govFAccountCode';
      [ 'govFAccountCodeWrap', 'govFSubAccountCodeWrap' ].forEach(id => {
        if (id !== wrapId) {
          const w = document.getElementById(id);
          if (w) w.style.display = 'none';
        }
      });
      [ 'govFAccountCode', 'govFSubAccountCode' ].forEach(id => {
        if (id !== inpId) {
          const i = document.getElementById(id);
          if (i) i.value = '';
        }
      });
      const wrap = document.getElementById(wrapId);
      const inp = document.getElementById(inpId);
      if (!wrap || !inp) return;
      const show = GS.formMode === 'add' && (type === 'account' || type === 'subAccount');
      wrap.style.display = show ? '' : 'none';
      if (!show) inp.value = '';
    }
    function govUpdateSubAccountTypeVisibility(type, forceShow) {
      const wrap = document.getElementById('govFSubAccountTypeWrap');
      const sel = document.getElementById('govFSubAccountType');
      if (!wrap || !sel) return;
      const show = forceShow || GS.formMode === 'add' && type === 'subAccount';
      wrap.style.display = show ? '' : 'none';
      if (show) {
        govPopulateSubAccountTypeOptions();
      } else {
        sel.value = '';
        sel.disabled = true;
        sel.innerHTML = '<option value="">Select an Account Type…</option>';
      }
    }
    async function govPopulateSubAccountTypeOptions() {
      const sel = document.getElementById('govFSubAccountType');
      const hint = document.getElementById('govFSubAccountTypeHint');
      if (!sel) return;
      sel.disabled = true;
      sel.innerHTML = '<option value="">Loading Account Type options…</option>';
      try {
        const table = CONFIG.tables.subAccount;
        const options = await govLoadChoiceOptions(table.entityName, SUBACCOUNT_ACCOUNT_TYPE_FIELD);
        if (!options.length) {
          sel.innerHTML = '<option value="">No Account Type options found</option>';
          if (hint) hint.textContent = '';
          return;
        }
        sel.innerHTML = '<option value="">Select an Account Type…</option>' + options.map(o => '<option value="' + esc(o.label) + '">' + esc(o.label) + '</option>').join('');
        sel.disabled = false;
        if (hint) hint.textContent = 'Optionally choose an Account Type to filter the Parent Account list below — leave blank to see all Accounts.';
      } catch (e) {
        sel.innerHTML = '<option value="">Unable to load Account Type options</option>';
        if (hint) hint.textContent = e.message || String(e);
      }
      govOnSubAccountTypeChange();
    }
    async function govOnSubAccountTypeChange() {
      const sel = document.getElementById('govFParent');
      const hint = document.getElementById('govFParentHint');
      const opt = govCurrentParentOption();
      if (!sel || !opt) return;
      const typeVal = (document.getElementById('govFSubAccountType').value || '').trim();
      sel.disabled = true;
      sel.innerHTML = '<option value="">Loading Account records…</option>';
      govSyncCombo('parent');
      if (hint) hint.textContent = '';
      try {
        const accountTable = CONFIG.tables.account;
        const data = await govLoadLiveParentOptions(opt.field, opt.nameField);
        let options = data.options;
        if (typeVal) {
          const targetValue = await govChoiceValue(accountTable.entityName, 'crm_accounttype', typeVal);
          options = options.filter(o => o.accountTypeValue === targetValue);
        }
        options = options.slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        if (!options.length) {
          sel.innerHTML = '<option value="">No Account records found' + (typeVal ? ' for this Account Type' : '') + '</option>';
          sel.disabled = true;
          govSyncCombo('parent');
          if (hint) hint.textContent = typeVal ? 'No Accounts of this Account Type were found.' : 'This table has no records yet, or its Dataverse table isn\'t reachable from this app yet.';
          return;
        }
        sel.innerHTML = '<option value="">Select Account…</option>' + options.map(o => '<option value="' + esc(o.id) + '">' + esc(o.name) + '</option>').join('');
        sel.disabled = false;
        govSyncCombo('parent');
      } catch (e) {
        sel.innerHTML = '<option value="">Unable to load Account records</option>';
        sel.disabled = true;
        govSyncCombo('parent');
        if (hint) hint.textContent = e.message || String(e);
      }
    }
    function govIsDualParent(type) {
      const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
      return !!(def && def.requireAll && GS.formMode === 'add' && govFormParentOptions(def).length);
    }
    function govFormParentOptions(def) {
      return (def && def.parentOptions || []).filter(o => !o.hideInForm);
    }
    function govExtraParentOptions(type) {
      const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
      if (!def || GS.formMode !== 'add') return [];
      const list = def.requireAll ? govFormParentOptions(def).slice(1) : [];
      return def.extraParent ? [ def.extraParent ].concat(list) : list;
    }
    function govSelectedParentNames(type) {
      const names = [];
      const pick = sel => {
        if (sel && sel.value) {
          const o = sel.options[sel.selectedIndex];
          if (o && o.textContent) names.push(o.textContent);
        }
      };
      pick(document.getElementById('govFParent'));
      govExtraParentOptions(type).forEach((o, n) => pick(document.getElementById('govFParentX' + n)));
      return names.join(', ');
    }
    function govSecondParentOption(type) {
      return govExtraParentOptions(type)[0] || null;
    }
    async function govRestoreSecondParent(type, raw) {
      const opts = govExtraParentOptions(type);
      if (!opts.length) return;
      await govUpdateSecondParent(type);
      opts.forEach((opt, n) => {
        const v = raw['_' + opt.field + '_value'], sel = document.getElementById('govFParentX' + n);
        if (!v || !sel) return;
        const want = String(v).replace(/[{}]/g, '').toLowerCase();
        const o = [ ...sel.options ].find(x => String(x.value).replace(/[{}]/g, '').toLowerCase() === want);
        if (o) {
          sel.value = o.value;
          sel.dispatchEvent(new Event('change'));
        }
      });
    }
    let govJobTypeOptions = null;
    async function govLoadJobTypeOptions() {
      if (govJobTypeOptions) return govJobTypeOptions;
      const ent = CONFIG.tables.position.entityName, attr = 'hr_jobtype';
      let list = null;
      try {
        const opts = await govLoadChoiceOptions(ent, attr);
        if (opts && opts.length) list = opts.map(o => ({
          value: String(o.value),
          label: o.label
        }));
      } catch (e) {}
      if (!list) {
        const info = await govLookupInfo(ent, attr);
        const meta = await getEntityMeta(info.targetEntity);
        const idF = meta.PrimaryIdAttribute, nameF = meta.PrimaryNameAttribute;
        const res = await retrieveMultiple(info.targetEntity, '?$select=' + idF + ',' + nameF + '&$top=5000');
        list = (res.entities || []).map(r => ({
          value: nid(r[idF]),
          label: String(r[nameF] || '').trim()
        })).filter(o => o.label).sort((a, b) => a.label.localeCompare(b.label));
      }
      govJobTypeOptions = list;
      return list;
    }
    function govSelectedJobTypeLabel() {
      const sel = document.getElementById('govFJobType');
      if (!sel || !sel.value) return '';
      const o = sel.options[sel.selectedIndex];
      return o ? o.textContent.trim() : '';
    }
    async function govUpdateJobTypeVisibility(type) {
      const wrap = document.getElementById('govFJobTypeWrap'), sel = document.getElementById('govFJobType');
      if (!wrap || !sel) return;
      const show = GS.formMode === 'add' && type === 'position';
      wrap.style.display = show ? '' : 'none';
      if (!show) {
        sel.value = '';
        sel.disabled = true;
        sel.innerHTML = '<option value="">Select a Job Type…</option>';
        return;
      }
      const prev = sel.value;
      sel.disabled = true;
      sel.innerHTML = '<option value="">Loading Job Types…</option>';
      try {
        const opts = await govLoadJobTypeOptions();
        if (!(GS.formMode === 'add' && document.getElementById('govFEntityType').value === 'position')) return;
        sel.innerHTML = '<option value="">Select a Job Type…</option>' + opts.map(o => '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>').join('');
        sel.disabled = !opts.length;
        if (prev) sel.value = prev;
      } catch (e) {
        sel.innerHTML = '<option value="">Could not load Job Types</option>';
        console.info('Job Type options could not be loaded:', e.message || e);
      }
    }
    function govCurrentModType(modTypeArg) {
      if (GS.formMode !== 'modify') return '';
      return modTypeArg !== undefined ? modTypeArg : (document.getElementById('govFModType') || {}).value || '';
    }
    async function govUpdateClinicalFieldsVisibility(type, modTypeArg) {
      const add = GS.formMode === 'add', modType = govCurrentModType(modTypeArg);
      const clinical = type === 'specialty' || type === 'subspecialty';
      const arWrap = document.getElementById('govFArabicNameWrap'), arIn = document.getElementById('govFArabicName');
      const showAr = clinical && (add || modType === 'arabicNameChange');
      if (arWrap) {
        arWrap.style.display = showAr ? '' : 'none';
        const lab = document.getElementById('govFArabicNameLabel');
        if (lab) lab.innerHTML = (modType === 'arabicNameChange' ? 'New ' : '') + (type === 'subspecialty' ? 'Arabic Sub-specialty Name' : 'Arabic Name') + (modType === 'arabicNameChange' ? ' <span class="req">*</span>' : ' <span class="opt">(optional)</span>');
      }
      if (!showAr && arIn) arIn.value = '';
      govShowClinicalCurrent(type, modType);
      const rgWrap = document.getElementById('govFSpecialtyRegionWrap'), rgSel = document.getElementById('govFSpecialtyRegion');
      if (!rgWrap || !rgSel) return;
      const showRg = type === 'specialty' && (add || modType === 'regionChange');
      rgWrap.style.display = showRg ? '' : 'none';
      const rgLab = rgWrap.querySelector('label');
      if (rgLab) rgLab.innerHTML = modType === 'regionChange' ? 'New Region <span class="req">*</span>' : 'Region <span class="opt">(optional)</span>';
      if (!showRg) {
        rgSel.value = '';
        rgSel.disabled = true;
        rgSel.innerHTML = '<option value="">Select a Region…</option>';
        return;
      }
      if (rgSel.options.length > 1) return;
      rgSel.disabled = true;
      rgSel.innerHTML = '<option value="">Loading Regions…</option>';
      try {
        const opts = await govLoadChoiceOptions(CONFIG.tables.specialty.entityName, 'ext_region');
        rgSel.innerHTML = '<option value="">Select a Region…</option>' + opts.map(o => '<option value="' + esc(o.label) + '">' + esc(o.label) + '</option>').join('');
        rgSel.disabled = !opts.length;
      } catch (e) {
        rgSel.innerHTML = '<option value="">Could not load Regions</option>';
        console.info('Specialty Region options could not be loaded:', e.message || e);
      }
    }
    let govClinicalCurrentToken = 0;
    async function govShowClinicalCurrent(type, modTypeArg) {
      const wrap = document.getElementById('govFClinicalCurrentWrap'), box = document.getElementById('govFClinicalCurrent');
      if (!wrap || !box) return;
      const modType = govCurrentModType(modTypeArg);
      const targetId = ((document.getElementById('govFRecord') || {}).value || '').replace(/[{}]/g, '').trim();
      const token = ++govClinicalCurrentToken;
      const fieldsByMod = {
        arabicNameChange: type === 'subspecialty' ? [ 'crm_arabicsubspecialty' ] : [ 'crm_arabicname' ],
        regionChange: [ 'ext_region' ],
        businessUnitChange: [ 'svc_butxt' ]
      };
      const fields = (type === 'specialty' || type === 'subspecialty') && targetId ? fieldsByMod[modType] : null;
      if (!fields || modType !== 'arabicNameChange' && type !== 'specialty') {
        wrap.style.display = 'none';
        box.textContent = '';
        return;
      }
      try {
        const meta = await getEntityMeta(CONFIG.tables[type].entityName);
        const rec = await fetchJson(clientUrl() + '/api/data/v9.2/' + meta.EntitySetName + '(' + targetId + ')?$select=' + fields.join(','));
        let cur = String(rec[fields[0]] == null ? '' : rec[fields[0]]).trim();
        if (modType === 'regionChange' && cur) {
          const opt = (await govLoadChoiceOptions(CONFIG.tables.specialty.entityName, 'ext_region')).find(o => String(o.value) === cur);
          if (opt) cur = opt.label;
        }
        if (token !== govClinicalCurrentToken) return;
        box.textContent = 'Current value: ' + (cur || '(empty)');
        wrap.style.display = '';
        if (modType === 'businessUnitChange' && cur && !GS.editingRequestId) {
          const list = document.getElementById('govFSubAccountBUList');
          if (list && !list.querySelector('input[type=checkbox]:checked')) govRestoreBizUnits('govFSubAccountBU', 'govFSubAccountBUList', cur);
        }
      } catch (e) {
        if (token !== govClinicalCurrentToken) return;
        wrap.style.display = 'none';
        console.info('Current value could not be loaded:', e.message || e);
      }
    }
    document.addEventListener('change', e => {
      if (e.target && e.target.id === 'govFRecord' && GS.formMode === 'modify') govShowClinicalCurrent((document.getElementById('govFEntityType') || {}).value || '');
    });
    async function govRestoreClinicalFields(type, raw) {
      if (type !== 'specialty' && type !== 'subspecialty') return;
      const f = CONFIG.governance.fields;
      await govUpdateClinicalFieldsVisibility(type);
      const arIn = document.getElementById('govFArabicName');
      if (arIn) arIn.value = f.arabicName ? govFirst(raw, [ f.arabicName ], '') : '';
      if (type === 'specialty') {
        govRestoreSelect('govFSpecialtyRegion', f.specialtyRegion ? govFirst(raw, [ f.specialtyRegion ], '') : '');
        govRestoreBizUnits('govFSubAccountBU', 'govFSubAccountBUList', f.specialtyBusinessUnits ? govFirst(raw, [ f.specialtyBusinessUnits ], '') : '');
      }
    }
    async function govRestoreJobType(type, raw) {
      if (type !== 'position') return;
      await govUpdateJobTypeVisibility(type);
      const f = CONFIG.governance.fields;
      const v = f.positionJobType ? String(govFirst(raw, [ f.positionJobType ], '')).trim().toLowerCase() : '';
      const sel = document.getElementById('govFJobType');
      if (!v || !sel) return;
      const o = [ ...sel.options ].find(x => x.textContent.trim().toLowerCase() === v);
      if (o) sel.value = o.value;
    }
    async function govUpdateSecondParent(type) {
      const box = document.getElementById('govFParentExtras');
      if (!box) return;
      const opts = govExtraParentOptions(type);
      box.innerHTML = opts.map((opt, n) => '<div class="gov-fg"><label for="govFParentX' + n + '">Parent: ' + esc(opt.label) + (opt.optional ? ' <span class="opt">(optional)</span>' : ' <span class="req">*</span>') + '</label>' + '<select id="govFParentX' + n + '" disabled><option value="">Loading ' + esc(opt.label) + ' records…</option></select></div>').join('');
      await Promise.all(opts.map(async (opt, n) => {
        const sel = document.getElementById('govFParentX' + n);
        try {
          let options = [];
          if (opt.source === 'flat') options = (S.flat[opt.flatKey] || []).map(x => ({
            id: x.id,
            name: x.pickName || x.name || ''
          })); else options = (await govLoadLiveParentOptions(opt.field, opt.nameField)).options.slice();
          options.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          if (document.getElementById('govFParentX' + n) !== sel) return;
          sel.innerHTML = '<option value="">' + (opt.optional ? 'None' : 'Select a ' + esc(opt.label) + '…') + '</option>' + options.map(o => '<option value="' + esc(o.id) + '">' + esc(o.name || '') + '</option>').join('');
          sel.disabled = !options.length;
          sel._govAll = options;
        } catch (e) {
          if (sel) sel.innerHTML = '<option value="">Could not load ' + esc(opt.label) + ' records</option>';
        }
      }));
      await Promise.all(opts.map(async (opt, n) => {
        const c = opt.cascadeFrom, sel = document.getElementById('govFParentX' + n);
        const from = c && opts.findIndex(o => o.typeKey === c.typeKey), src = from > -1 ? document.getElementById('govFParentX' + from) : null;
        if (!c || !sel || !src || !sel._govAll) return;
        try {
          sel._govOwner = await govLoadCascadeOwners(c);
        } catch (e) {
          return;
        }
        src.addEventListener('change', () => govApplyCascade(sel, src.value, opt));
        govApplyCascade(sel, src.value, opt);
      }));
    }
    const govCascadeCache = {};
    async function govLoadCascadeOwners(c) {
      const k = c.entity + '|' + c.lookup;
      if (!govCascadeCache[k]) govCascadeCache[k] = retrieveMultiple(c.entity, '?$select=' + c.idAttr + ',' + c.lookup + '&$top=50000').then(res => {
        const m = {};
        (res.entities || []).forEach(r => {
          m[String(r[c.idAttr]).toLowerCase()] = r[c.lookup] ? String(r[c.lookup]).toLowerCase() : '';
        });
        return m;
      }).catch(e => {
        delete govCascadeCache[k];
        throw e;
      });
      return govCascadeCache[k];
    }
    function govApplyCascade(sel, parentId, opt) {
      const want = String(parentId || '').replace(/[{}]/g, '').toLowerCase(), own = sel._govOwner || {};
      const list = want ? sel._govAll.filter(o => own[String(o.id).replace(/[{}]/g, '').toLowerCase()] === want) : sel._govAll;
      const cur = sel.value;
      sel.innerHTML = '<option value="">' + (want && !list.length ? 'No ' + esc(opt.label) + ' under this ' + esc(opt.cascadeFrom.typeKey) + '' : opt.optional ? 'None' : 'Select a ' + esc(opt.label) + '…') + '</option>' + list.map(o => '<option value="' + esc(o.id) + '">' + esc(o.name || '') + '</option>').join('');
      sel.value = list.some(o => o.id === cur) ? cur : '';
      sel.disabled = !list.length;
    }
    function govUpdateBuRegionAreaVisibility(show) {
      const rWrap = document.getElementById('govFBuRegionWrap');
      if (rWrap) rWrap.style.display = show ? '' : 'none';
      if (!show) {
        const rSel = document.getElementById('govFBuRegion');
        if (rSel) {
          rSel.value = '';
          rSel.disabled = true;
          rSel.innerHTML = '<option value="">Select a Company first…</option>';
        }
      }
    }
    function govPopulateBuRegionOptions(companyId) {
      const sel = document.getElementById('govFBuRegion');
      if (!sel) return;
      if (!companyId) {
        sel.innerHTML = '<option value="">Select a Company first…</option>';
        sel.disabled = true;
        return;
      }
      const nodes = (S.flat.companyRegion || []).slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      sel.innerHTML = '<option value="">No specific Region (attach to Company)</option>' + nodes.map(n => '<option value="' + esc(n.id) + '">' + esc(n.name || '') + '</option>').join('');
      sel.disabled = false;
    }
    function govChildSelectId(childType) {
      return 'govFChild__' + childType;
    }
    function govUpdateChildOptionsVisibility(type) {
      const wrap = document.getElementById('govFChildrenWrap');
      const list = document.getElementById('govFChildrenList');
      const labelEl = document.getElementById('govFChildrenLabel');
      const hintEl = document.getElementById('govFChildrenHint');
      if (!wrap || !list) return;
      let options = GS.formMode === 'add' && type ? GOV_CHILD_OPTIONS_BY_PARENT[type] || [] : [];
      if (type === 'account') options = options.filter(o => o.typeKey !== 'subAccount');
      if (type === 'businessUnit') options = options.filter(o => o.typeKey !== 'account');
      if (!options.length) {
        wrap.style.display = 'none';
        list.innerHTML = '';
        return;
      }
      wrap.style.display = '';
      if (labelEl) {
        const namesText = options.map(o => o.label).join(', ');
        labelEl.innerHTML = 'Select Related ' + esc(namesText) + ' <span class="opt">(optional — link existing records under the new record)</span>';
      }
      if (hintEl) {
        const firstLabel = options[0] && options[0].label ? options[0].label : 'a category';
        hintEl.textContent = 'Click a category below (e.g. "Select ' + firstLabel + '…") to open its list, then check as many existing records as apply.';
      }
      list.innerHTML = options.map(opt => {
        const nodes = (S.flat[opt.flatKey] || []).slice().sort((a, b) => (a.pickName || a.name || '').localeCompare(b.pickName || b.name || ''));
        const itemsHtml = nodes.length ? nodes.map(n => '<label class="gov-cdrop-item"><input type="checkbox" value="' + esc(n.id) + '" data-name="' + esc(n.pickName || n.name) + '"> ' + esc(n.pickName || n.name) + '</label>').join('') : '<div class="gov-cdrop-empty">No existing ' + esc(opt.label) + ' records</div>';
        return '<div class="gov-fg" style="margin-bottom:10px">' + '<label style="font-weight:normal">' + esc(opt.label) + '</label>' + '<div class="gov-cdrop" id="' + govChildSelectId(opt.typeKey) + '" data-child-type="' + esc(opt.typeKey) + '" data-label="' + esc(opt.label) + '">' + '<button type="button" class="gov-cdrop-toggle"><span class="cdrop-label">Select ' + esc(opt.label) + '…</span><span class="cdrop-arrow">▾</span></button>' + '<div class="gov-cdrop-panel" style="display:none">' + (nodes.length > 6 ? '<input type="text" class="gov-cdrop-search" placeholder="Search ' + esc(opt.label) + '…">' : '') + '<div class="gov-cdrop-list">' + itemsHtml + '</div>' + '</div>' + '</div>' + '</div>';
      }).join('');
      govBindChildDropdownEvents();
    }
    function govSelectedChildLinks() {
      const list = document.getElementById('govFChildrenList');
      if (!list) return [];
      const out = [];
      list.querySelectorAll('.gov-cdrop[data-child-type]').forEach(drop => {
        const type = drop.dataset.childType;
        drop.querySelectorAll('input[type=checkbox]:checked').forEach(cb => {
          out.push({
            type: type,
            id: cb.value,
            name: cb.dataset.name || cb.value
          });
        });
      });
      return out;
    }
    function govChildDropdownRefreshLabel(drop) {
      if (!drop) return;
      const labelEl = drop.querySelector('.cdrop-label');
      if (!labelEl) return;
      const dropLabel = drop.dataset.label || '';
      const checked = Array.from(drop.querySelectorAll('input[type=checkbox]:checked'));
      if (!checked.length) labelEl.textContent = 'Select ' + dropLabel + '…'; else if (checked.length === 1) labelEl.textContent = checked[0].dataset.name || checked[0].value; else labelEl.textContent = checked.length + ' ' + dropLabel + ' selected';
    }
    function govCloseAllChildDropdowns(except) {
      document.querySelectorAll('.gov-cdrop.open').forEach(d => {
        if (d === except) return;
        d.classList.remove('open');
        const panel = d.querySelector('.gov-cdrop-panel');
        if (panel) panel.style.display = 'none';
      });
    }
    function govBindChildDropdownEvents() {
      const list = document.getElementById('govFChildrenList');
      if (!list || list.dataset.bound) return;
      list.dataset.bound = '1';
      list.addEventListener('click', e => {
        const toggle = e.target.closest('.gov-cdrop-toggle');
        if (!toggle) return;
        const drop = toggle.closest('.gov-cdrop');
        const panel = drop && drop.querySelector('.gov-cdrop-panel');
        if (!drop || !panel) return;
        const wasOpen = drop.classList.contains('open');
        govCloseAllChildDropdowns(drop);
        if (wasOpen) {
          drop.classList.remove('open');
          panel.style.display = 'none';
        } else {
          drop.classList.add('open');
          panel.style.display = 'flex';
          const search = panel.querySelector('.gov-cdrop-search');
          if (search) search.focus();
        }
      });
      list.addEventListener('change', e => {
        if (e.target.matches('input[type=checkbox]')) govChildDropdownRefreshLabel(e.target.closest('.gov-cdrop'));
      });
      list.addEventListener('input', e => {
        if (!e.target.matches('.gov-cdrop-search')) return;
        const q = (e.target.value || '').trim().toLowerCase();
        const panel = e.target.closest('.gov-cdrop-panel');
        if (!panel) return;
        panel.querySelectorAll('.gov-cdrop-item').forEach(it => {
          it.style.display = (it.textContent || '').toLowerCase().indexOf(q) !== -1 ? '' : 'none';
        });
      });
    }
    document.addEventListener('click', e => {
      if (!e.target.closest('.gov-cdrop')) govCloseAllChildDropdowns(null);
      if (!e.target.closest('.gov-combo')) govCloseAllCombos();
    });
    const HR_EMPLOYEE_NAME_FIELD = 'hr_fullname';
    const HR_EMPLOYEE_SECTION_FIELD = 'hr_section';
    const HR_EMPLOYEE_SUBSECTION_FIELD = 'hr_subsection';
    let govHrEmployees = null, govHrEmployeesPromise = null, govDoctorExPromise = null, govDoctorPickActive = false;
    let govHrById = new Map;
    function govDoctorSelectedEmployee() {
      const a = document.getElementById('govFDoctorHrCode'), b = document.getElementById('govFDoctorName'), c = document.getElementById('govFDoctorEmailSel');
      const id = a && a.value || b && b.value || c && c.value || '';
      return id ? govHrById.get(id) || null : null;
    }
    function govDoctorHrCodeValue() {
      const e = govDoctorSelectedEmployee();
      return e ? e.code : '';
    }
    function govUpdateDoctorHrFieldsVisibility(type) {
      const wrap = document.getElementById('govFDoctorExclusivenessWrap');
      const sel = document.getElementById('govFDoctorExclusiveness');
      if (!wrap || !sel) return;
      const nameWrap = document.getElementById('govFEntityNameWrap');
      const nameInput = document.getElementById('govFEntityName');
      const show = GS.formMode === 'add' && type === 'doctor';
      wrap.style.display = show ? '' : 'none';
      if (GS.formMode === 'add' && nameWrap) nameWrap.style.display = show ? 'none' : '';
      if (show !== govDoctorPickActive) {
        if (nameInput) nameInput.value = '';
        govDoctorPickActive = show;
      }
      if (show) govPopulateDoctorExclusivenessOptions(); else {
        sel.value = '';
        sel.disabled = true;
      }
      govUpdateDoctorBUVisibility(show);
      govOnDoctorExclusivenessChange();
    }
    function govPopulateDoctorBUOptions() {
      const sel = document.getElementById('govFDoctorBU');
      if (!sel) return;
      const prev = sel.value;
      const nodes = (S.flat.businessUnit || []).filter(n => n && n.name).slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      if (!nodes.length) {
        sel.innerHTML = '<option value="">No Business Units found</option>';
        sel.disabled = true;
        return;
      }
      sel.innerHTML = '<option value="">Select Business Unit</option>' + nodes.map(n => '<option value="' + esc(n.name) + '">' + esc(n.name) + '</option>').join('');
      if (prev) sel.value = prev;
      sel.disabled = false;
    }
    function govUpdateDoctorBUVisibility(show) {
      const wrap = document.getElementById('govFDoctorBUWrap');
      const sel = document.getElementById('govFDoctorBU');
      if (!wrap || !sel) return;
      wrap.style.display = show ? '' : 'none';
      if (show) govPopulateDoctorBUOptions(); else {
        sel.value = '';
        sel.disabled = true;
      }
    }
    function govPopulateDoctorExclusivenessOptions() {
      if (govDoctorExPromise) return govDoctorExPromise;
      govDoctorExPromise = (async () => {
        const sel = document.getElementById('govFDoctorExclusiveness');
        if (!sel) return;
        const prev = sel.value;
        sel.disabled = true;
        sel.innerHTML = '<option value="">Loading options…</option>';
        try {
          const options = await govLoadChoiceOptions(CONFIG.tables.doctor.entityName, DOCTOR_EXCLUSIVENESS_FIELD);
          if (!options.length) {
            sel.innerHTML = '<option value="">No options found</option>';
            return;
          }
          sel.innerHTML = '<option value="">Select Exclusive or Non Exclusive</option>' + options.map(o => '<option value="' + esc(o.label) + '">' + esc(o.label) + '</option>').join('');
          if (prev) sel.value = prev;
          sel.disabled = false;
        } catch (e) {
          sel.innerHTML = '<option value="">Unable to load options</option>';
        }
      })().finally(() => {
        govDoctorExPromise = null;
      });
      return govDoctorExPromise;
    }
    function govResetDoctorPick() {
      [ 'govFDoctorHrCode', 'govFDoctorName', 'govFDoctorEmailSel' ].forEach(id => {
        const x = document.getElementById(id);
        if (x) x.value = '';
      });
      [ 'govFDoctorHrCodeSearch', 'govFDoctorNameSearch', 'govFDoctorEmailSearch', 'govFDoctorEmail', 'govFDoctorSection', 'govFDoctorSubsection' ].forEach(id => {
        const x = document.getElementById(id);
        if (x) x.value = '';
      });
    }
    async function govOnDoctorExclusivenessChange() {
      const exWrap = document.getElementById('govFDoctorExclusivenessWrap');
      const exSel = document.getElementById('govFDoctorExclusiveness');
      const hrWrap = document.getElementById('govFDoctorHrCodeWrap');
      const nameWrap = document.getElementById('govFDoctorNameWrap');
      if (!exWrap || !exSel || !hrWrap || !nameWrap) return;
      const val = exWrap.style.display !== 'none' ? (exSel.value || '').trim() : '';
      hrWrap.style.display = val ? '' : 'none';
      nameWrap.style.display = val ? '' : 'none';
      const emailWrap = document.getElementById('govFDoctorEmailWrap');
      if (emailWrap) emailWrap.style.display = val ? '' : 'none';
      [ 'govFDoctorSectionWrap', 'govFDoctorSubsectionWrap' ].forEach(id => {
        const w = document.getElementById(id);
        if (w) w.style.display = val ? '' : 'none';
      });
      if (!val) {
        govResetDoctorPick();
        if (govDoctorPickActive) {
          const n = document.getElementById('govFEntityName');
          if (n) n.value = '';
        }
        return;
      }
      await govPopulateDoctorPickers();
    }
    async function govLoadHrEmployees() {
      if (govHrEmployees) return govHrEmployees;
      if (govHrEmployeesPromise) return govHrEmployeesPromise;
      govHrEmployeesPromise = (async () => {
        const meta = await getEntityMeta(HR_EMPLOYEE_ENTITY);
        const idAttr = meta.PrimaryIdAttribute;
        const baseCols = idAttr + ',' + HR_EMPLOYEE_CODE_FIELD + ',' + HR_EMPLOYEE_NAME_FIELD;
        const tail = '&$orderby=' + HR_EMPLOYEE_NAME_FIELD + '&$top=50000';
        let res;
        try {
          res = await retrieveMultiple(HR_EMPLOYEE_ENTITY, '?$select=' + baseCols + ',' + HR_EMPLOYEE_EMAIL_FIELD + ',' + HR_EMPLOYEE_SECTION_FIELD + ',' + HR_EMPLOYEE_SUBSECTION_FIELD + tail);
        } catch (e0) {
          console.warn('Could not read ' + HR_EMPLOYEE_SECTION_FIELD + ' / ' + HR_EMPLOYEE_SUBSECTION_FIELD + ' from ' + HR_EMPLOYEE_ENTITY + ' - Section and Sub-Section will stay empty. ' + (e0.message || e0));
          try {
            res = await retrieveMultiple(HR_EMPLOYEE_ENTITY, '?$select=' + baseCols + ',' + HR_EMPLOYEE_EMAIL_FIELD + tail);
          } catch (e) {
            console.warn('Could not read ' + HR_EMPLOYEE_EMAIL_FIELD + ' from ' + HR_EMPLOYEE_ENTITY + ' - the Email field will stay empty. ' + (e.message || e));
            res = await retrieveMultiple(HR_EMPLOYEE_ENTITY, '?$select=' + baseCols + tail);
          }
        }
        const list = [], byId = new Map;
        (res.entities || []).forEach(r => {
          const cv = r[HR_EMPLOYEE_CODE_FIELD], nv = r[HR_EMPLOYEE_NAME_FIELD];
          const code = cv === null || cv === undefined ? '' : String(cv).trim();
          const name = nv === null || nv === undefined ? '' : String(nv).trim();
          if (!code || !name) return;
          const ev = r[HR_EMPLOYEE_EMAIL_FIELD], sv = r[HR_EMPLOYEE_SECTION_FIELD], ssv = r[HR_EMPLOYEE_SUBSECTION_FIELD];
          const e = {
            id: String(r[idAttr]).replace(/[{}]/g, ''),
            code: code,
            name: name,
            email: ev === null || ev === undefined ? '' : String(ev).trim(),
            section: sv === null || sv === undefined ? '' : String(sv).trim(),
            subsection: ssv === null || ssv === undefined ? '' : String(ssv).trim()
          };
          list.push(e);
          byId.set(e.id, e);
        });
        govHrById = byId;
        govHrEmployees = list;
        return list;
      })().finally(() => {
        govHrEmployeesPromise = null;
      });
      return govHrEmployeesPromise;
    }
    async function govPopulateDoctorPickers() {
      const hrSel = document.getElementById('govFDoctorHrCode');
      const nameSel = document.getElementById('govFDoctorName');
      const emailSel = document.getElementById('govFDoctorEmailSel');
      if (!hrSel || !nameSel || !emailSel) return;
      const syncAll = () => {
        govSyncCombo('hrcode');
        govSyncCombo('doctorname');
        govSyncCombo('doctoremail');
      };
      if (govHrEmployees && hrSel.dataset.built === '1') {
        syncAll();
        return;
      }
      hrSel.dataset.built = '';
      const prevId = hrSel.value || nameSel.value || emailSel.value;
      if (!govHrEmployees) {
        hrSel.disabled = true;
        nameSel.disabled = true;
        emailSel.disabled = true;
        const loading = '<option value="">Loading HR employees…</option>';
        hrSel.innerHTML = loading;
        nameSel.innerHTML = loading;
        emailSel.innerHTML = loading;
        syncAll();
        try {
          await govLoadHrEmployees();
        } catch (e) {
          const failed = '<option value="">Unable to load HR employees</option>';
          hrSel.innerHTML = failed;
          nameSel.innerHTML = failed;
          emailSel.innerHTML = failed;
          syncAll();
          return;
        }
      }
      const list = govHrEmployees;
      const nameCount = new Map;
      list.forEach(e => {
        const k = e.name.toLowerCase();
        nameCount.set(k, (nameCount.get(k) || 0) + 1);
      });
      const emailCount = new Map;
      list.forEach(e => {
        if (!e.email) return;
        const k = e.email.toLowerCase();
        emailCount.set(k, (emailCount.get(k) || 0) + 1);
      });
      const byCode = list.slice().sort((x, y) => x.code.localeCompare(y.code, undefined, {
        numeric: true
      }));
      hrSel.innerHTML = '<option value="">Select HR code</option>' + byCode.map(e => '<option value="' + esc(e.id) + '">' + esc(e.code) + '</option>').join('');
      nameSel.innerHTML = '<option value="">Select doctor name</option>' + list.map(e => '<option value="' + esc(e.id) + '">' + esc(nameCount.get(e.name.toLowerCase()) > 1 ? e.name + ' (' + e.code + ')' : e.name) + '</option>').join('');
      const byEmail = list.filter(e => e.email).slice().sort((x, y) => x.email.localeCompare(y.email));
      emailSel.innerHTML = '<option value="">Select email</option>' + byEmail.map(e => '<option value="' + esc(e.id) + '">' + esc(emailCount.get(e.email.toLowerCase()) > 1 ? e.email + ' (' + e.code + ')' : e.email) + '</option>').join('');
      hrSel.disabled = false;
      nameSel.disabled = false;
      emailSel.disabled = false;
      hrSel.dataset.built = '1';
      if (prevId && govHrById.has(prevId)) {
        hrSel.value = prevId;
        nameSel.value = prevId;
        emailSel.value = prevId;
      }
      syncAll();
    }
    function govLinkDoctorPick(src) {
      const boxes = {
        code: {
          sel: document.getElementById('govFDoctorHrCode'),
          combo: 'hrcode'
        },
        name: {
          sel: document.getElementById('govFDoctorName'),
          combo: 'doctorname'
        },
        email: {
          sel: document.getElementById('govFDoctorEmailSel'),
          combo: 'doctoremail'
        }
      };
      const from = boxes[src];
      const e = from && from.sel && from.sel.value ? govHrById.get(from.sel.value) : null;
      if (!e) return;
      Object.keys(boxes).forEach(k => {
        if (k === src || !boxes[k].sel) return;
        boxes[k].sel.value = e.id;
        govSyncCombo(boxes[k].combo);
      });
      const n = document.getElementById('govFEntityName');
      if (n) n.value = e.name;
      const em = document.getElementById('govFDoctorEmail');
      if (em) em.value = e.email || '';
      const sc = document.getElementById('govFDoctorSection');
      if (sc) sc.value = e.section || '';
      const ssc = document.getElementById('govFDoctorSubsection');
      if (ssc) ssc.value = e.subsection || '';
    }
    function govClearDoctorPick(src) {
      [ 'govFDoctorHrCode', 'govFDoctorName', 'govFDoctorEmailSel' ].forEach(id => {
        const x = document.getElementById(id);
        if (x) x.value = '';
      });
      const inputs = {
        code: 'govFDoctorHrCodeSearch',
        name: 'govFDoctorNameSearch',
        email: 'govFDoctorEmailSearch'
      };
      Object.keys(inputs).forEach(k => {
        if (k === src) return;
        const x = document.getElementById(inputs[k]);
        if (x) x.value = '';
      });
      const emIn = document.getElementById('govFDoctorEmail');
      if (emIn) emIn.value = '';
      [ 'govFDoctorSection', 'govFDoctorSubsection' ].forEach(id => {
        const x = document.getElementById(id);
        if (x) x.value = '';
      });
      const n = document.getElementById('govFEntityName');
      if (n) n.value = '';
    }
    async function govRestoreDoctorHrFields(raw, cfgF) {
      const exVal = cfgF.doctorExclusiveness ? govFirst(raw, [ cfgF.doctorExclusiveness ], '') : '';
      const hrVal = cfgF.doctorHrCode ? govFirst(raw, [ cfgF.doctorHrCode ], '') : '';
      const buVal = cfgF.doctorBusinessUnit ? govFirst(raw, [ cfgF.doctorBusinessUnit ], '') : '';
      govPopulateDoctorBUOptions();
      if (buVal) govRestoreSelect('govFDoctorBU', buVal);
      await govPopulateDoctorExclusivenessOptions();
      govRestoreSelect('govFDoctorExclusiveness', exVal);
      await govOnDoctorExclusivenessChange();
      if (!exVal || !hrVal || !govHrEmployees) return;
      const e = govHrEmployees.find(x => x.code === hrVal);
      if (!e) return;
      document.getElementById('govFDoctorHrCode').value = e.id;
      document.getElementById('govFDoctorName').value = e.id;
      const emSel = document.getElementById('govFDoctorEmailSel');
      if (emSel) emSel.value = e.id;
      const secVal = cfgF.doctorSection ? govFirst(raw, [ cfgF.doctorSection ], '') : '';
      const subVal = cfgF.doctorSubsection ? govFirst(raw, [ cfgF.doctorSubsection ], '') : '';
      const secIn = document.getElementById('govFDoctorSection');
      if (secIn) secIn.value = secVal || e.section || '';
      const subIn = document.getElementById('govFDoctorSubsection');
      if (subIn) subIn.value = subVal || e.subsection || '';
      govSyncCombo('hrcode');
      govSyncCombo('doctorname');
      govSyncCombo('doctoremail');
      const n = document.getElementById('govFEntityName');
      if (n) n.value = e.name;
      const em = document.getElementById('govFDoctorEmail');
      if (em) em.value = e.email || '';
    }
    function govOnAddEntityTypeChange(type) {
      govUpdateAccountTypeVisibility(type);
      govUpdateSubAccountTypeVisibility(type);
      govUpdateAccountClassificationVisibility(type);
      govUpdateAccountGeographicalVisibility(type);
      govUpdateAccountCodeVisibility(type);
      govUpdateDoctorHrFieldsVisibility(type);
      govUpdateJobTypeVisibility(type);
      govUpdateClinicalFieldsVisibility(type);
      govUpdateBizUnitTagVisibility(type);
      govUpdateChildOptionsVisibility(type);
      govUpdateBuRegionAreaVisibility(false);
      govUpdateSecondParent('');
      govResetParentMultiUI();
      const typeWrap = document.getElementById('govFParentTypeWrap');
      const typeLabel = document.getElementById('govFParentTypeLabel');
      const typeSel = document.getElementById('govFParentType');
      const wrap = document.getElementById('govFParentWrap');
      const sel = document.getElementById('govFParent');
      const hint = document.getElementById('govFParentHint');
      const catWrap = document.getElementById('govFFunctionCategoryFilterWrap');
      const catSel = document.getElementById('govFFunctionCategoryFilter');
      if (!typeWrap || !typeSel || !wrap || !sel) return;
      wrap.style.display = 'none';
      sel.disabled = true;
      sel.innerHTML = '<option value="">Select a parent entity type first…</option>';
      govSyncCombo('parent');
      if (hint) hint.textContent = '';
      if (catWrap) catWrap.style.display = 'none';
      if (catSel) {
        catSel.value = '';
        catSel.disabled = true;
        catSel.innerHTML = '<option value="">Select a Function first…</option>';
      }
      govUpdateSecondParent(type);
      const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
      if (!type || !def || !govFormParentOptions(def).length) {
        typeWrap.style.display = 'none';
        if (wrap && type && def && def.parentOptions.length) {
          wrap.style.display = 'none';
          typeSel.value = '';
          sel.value = '';
          govSyncCombo('parent');
        }
        return;
      }
      if (type === 'account') {
        typeSel.innerHTML = def.parentOptions.map(o => '<option value="' + esc(o.typeKey) + '">' + esc(o.label) + '</option>').join('');
        typeSel.value = def.parentOptions[0].typeKey;
        typeWrap.style.display = 'none';
        govOnParentTypeChange();
        return;
      }
      if (type === 'subAccount') {
        typeSel.innerHTML = def.parentOptions.map(o => '<option value="' + esc(o.typeKey) + '">' + esc(o.label) + '</option>').join('');
        typeSel.value = def.parentOptions[0].typeKey;
        typeWrap.style.display = 'none';
        wrap.style.display = '';
        const comboEl = document.getElementById('govFParentCombo');
        if (comboEl) comboEl.style.display = '';
        const parentLabelEl = document.getElementById('govFParentLabel');
        if (parentLabelEl) parentLabelEl.innerHTML = 'Parent: Account <span class="req">*</span>';
        sel.disabled = true;
        sel.innerHTML = '<option value="">Loading Account records…</option>';
        govSyncCombo('parent');
        if (hint) hint.textContent = '';
        return;
      }
      if (govIsDualParent(type)) {
        const formOpts = govFormParentOptions(def);
        typeSel.innerHTML = formOpts.map(o => '<option value="' + esc(o.typeKey) + '">' + esc(o.label) + '</option>').join('');
        typeSel.value = formOpts[0].typeKey;
        typeSel.disabled = false;
        typeWrap.style.display = 'none';
        govOnParentTypeChange();
        return;
      }
      const formOpts = govFormParentOptions(def);
      typeWrap.style.display = formOpts.length > 1 ? '' : 'none';
      typeLabel.innerHTML = 'Parent Entity Type' + (def.optional || def.parentOptional ? ' <span class="opt">(optional)</span>' : ' <span class="req">*</span>');
      typeSel.innerHTML = '<option value="">Select an entity type…</option>' + formOpts.map(o => '<option value="' + esc(o.typeKey) + '">' + esc(o.label) + '</option>').join('');
      typeSel.disabled = false;
      if (formOpts.length === 1 && !def.parentOptional) {
        typeSel.value = formOpts[0].typeKey;
        govOnParentTypeChange();
      }
    }
    async function govOnParentTypeChange() {
      const wrap = document.getElementById('govFParentWrap');
      const label = document.getElementById('govFParentLabel');
      const sel = document.getElementById('govFParent');
      const combo = document.getElementById('govFParentCombo');
      const hint = document.getElementById('govFParentHint');
      const catWrap = document.getElementById('govFFunctionCategoryFilterWrap');
      const catSel = document.getElementById('govFFunctionCategoryFilter');
      const multi = document.getElementById('govFParentMulti');
      const multiList = document.getElementById('govFParentMultiList');
      if (!wrap || !sel) return;
      const opt = govCurrentParentOption();
      const def = govCurrentEntityDef();
      const entityType = document.getElementById('govFEntityType').value;
      const isMulti = entityType === 'account';
      govUpdateBuRegionAreaVisibility(entityType === 'businessUnit' && !!opt && opt.typeKey === 'company');
      if (!opt) {
        wrap.style.display = 'none';
        if (catWrap) catWrap.style.display = 'none';
        govSyncCombo('parent');
        return;
      }
      wrap.style.display = '';
      if (combo) combo.style.display = isMulti ? 'none' : '';
      if (multi) multi.style.display = isMulti ? '' : 'none';
      if (entityType === 'account') {
        label.innerHTML = 'Business Unit <span class="opt">(optional — tag one or more business units this account belongs to, for the account only)</span>';
      } else {
        label.innerHTML = 'Parent: ' + esc(opt.label) + (def && def.optional || govIsDualParent(entityType) && opt.optional ? ' <span class="opt">(optional)</span>' : ' <span class="req">*</span>');
      }
      if (isMulti) {
        if (multiList) multiList.innerHTML = '<div class="gov-cdrop-empty">Loading ' + esc(opt.label) + ' records…</div>';
      } else {
        sel.disabled = true;
        sel.innerHTML = '<option value="">Loading ' + esc(opt.label) + ' records…</option>';
        govSyncCombo('parent');
      }
      if (hint) hint.textContent = '';
      const allowCategoryFilter = opt.field === 'tax_function' && entityType === 'specialization';
      if (catWrap) catWrap.style.display = allowCategoryFilter ? '' : 'none';
      if (catSel) {
        catSel.value = '';
        catSel.disabled = true;
        catSel.innerHTML = '<option value="">Select a Function first…</option>';
      }
      try {
        let options = [];
        if (opt.source === 'flat') {
          const nodes = (S.flat[opt.flatKey] || []).slice().sort((a, b) => (a.pickName || a.name || '').localeCompare(b.pickName || b.name || ''));
          options = nodes.map(n => ({
            id: n.id,
            name: n.pickName || n.name || ''
          }));
        } else if (opt.source === 'live') {
          const data = await govLoadLiveParentOptions(opt.field, opt.nameField);
          options = data.options.slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        }
        if (!options.length) {
          if (isMulti) {
            if (multiList) multiList.innerHTML = '<div class="gov-cdrop-empty">No ' + esc(opt.label) + ' records found</div>';
          } else {
            sel.innerHTML = '<option value="">No ' + esc(opt.label) + ' records found</option>';
            sel.disabled = true;
            govSyncCombo('parent');
          }
          if (hint) hint.textContent = opt.source === 'live' ? 'This table has no records yet, or its Dataverse table isn\'t reachable from this app yet.' : '';
          return;
        }
        if (isMulti) {
          multiList.innerHTML = options.map(o => '<label class="gov-cdrop-item"><input type="checkbox" value="' + esc(o.id) + '" data-name="' + esc(o.name) + '"> ' + esc(o.name) + '</label>').join('');
          govParentMultiRefreshLabel();
          govBindParentMultiDropdownEvents();
          return;
        }
        sel.innerHTML = '<option value="">Select ' + esc(opt.label) + '…</option>' + options.map(o => '<option value="' + esc(o.id) + '">' + esc(o.name) + '</option>').join('');
        sel.disabled = false;
        govSyncCombo('parent');
      } catch (e) {
        if (isMulti) {
          if (multiList) multiList.innerHTML = '<div class="gov-cdrop-empty">Unable to load ' + esc(opt.label) + ' records</div>';
        } else {
          sel.innerHTML = '<option value="">Unable to load ' + esc(opt.label) + ' records</option>';
          sel.disabled = true;
          govSyncCombo('parent');
        }
        if (hint) hint.textContent = e.message || String(e);
      }
    }
    function govSelectedParentMultiValues(listId) {
      const list = document.getElementById(listId || 'govFParentMultiList');
      if (!list) return [];
      return Array.from(list.querySelectorAll('input[type=checkbox]:checked')).map(cb => ({
        id: cb.value,
        name: cb.dataset.name || cb.value
      }));
    }
    function govResetParentMultiUI(dropId, listId) {
      const drop = document.getElementById(dropId || 'govFParentMulti');
      if (!drop) return;
      drop.style.display = 'none';
      drop.classList.remove('open');
      const panel = drop.querySelector('.gov-cdrop-panel');
      if (panel) panel.style.display = 'none';
      const list = document.getElementById(listId || 'govFParentMultiList');
      if (list) list.innerHTML = '';
      const labelEl = drop.querySelector('.cdrop-label');
      if (labelEl) labelEl.textContent = 'Select ' + (drop.dataset.label || 'Business Unit') + '…';
    }
    function govParentMultiRefreshLabel(dropId, listId) {
      const drop = document.getElementById(dropId || 'govFParentMulti');
      if (!drop) return;
      const labelEl = drop.querySelector('.cdrop-label');
      if (!labelEl) return;
      const dropLabel = drop.dataset.label || 'Business Unit';
      const checked = govSelectedParentMultiValues(listId);
      if (!checked.length) labelEl.textContent = 'Select ' + dropLabel + '…'; else if (checked.length === 1) labelEl.textContent = checked[0].name; else labelEl.textContent = checked.length + ' ' + dropLabel + 's selected';
    }
    function govBindParentMultiDropdownEvents(dropId, listId) {
      const drop = document.getElementById(dropId || 'govFParentMulti');
      if (!drop || drop.dataset.bound) return;
      drop.dataset.bound = '1';
      drop.addEventListener('click', e => {
        const toggle = e.target.closest('.gov-cdrop-toggle');
        if (!toggle) return;
        const panel = drop.querySelector('.gov-cdrop-panel');
        if (!panel) return;
        const wasOpen = drop.classList.contains('open');
        govCloseAllChildDropdowns(drop);
        if (wasOpen) {
          drop.classList.remove('open');
          panel.style.display = 'none';
        } else {
          drop.classList.add('open');
          panel.style.display = 'flex';
          const search = panel.querySelector('.gov-cdrop-search');
          if (search) search.focus();
        }
      });
      drop.addEventListener('change', e => {
        if (e.target.matches('input[type=checkbox]')) govParentMultiRefreshLabel(dropId, listId);
      });
      drop.addEventListener('input', e => {
        if (!e.target.matches('.gov-cdrop-search')) return;
        const q = (e.target.value || '').trim().toLowerCase();
        const panel = e.target.closest('.gov-cdrop-panel');
        if (!panel) return;
        panel.querySelectorAll('.gov-cdrop-item').forEach(it => {
          it.style.display = (it.textContent || '').toLowerCase().indexOf(q) !== -1 ? '' : 'none';
        });
      });
    }
    function govUpdateBizUnitTagVisibility(type, modTypeArg) {
      const wrap = document.getElementById('govFSubAccountBUWrap');
      const drop = document.getElementById('govFSubAccountBU');
      if (!wrap || !drop) return;
      const buChange = type === 'specialty' && govCurrentModType(modTypeArg) === 'businessUnitChange';
      const show = GS.formMode === 'add' && (type === 'subAccount' || type === 'specialty') || buChange;
      wrap.style.display = show ? '' : 'none';
      drop.style.display = show ? '' : 'none';
      const lab = wrap.querySelector('label');
      if (lab) lab.innerHTML = buChange ? 'New Business Unit(s) <span class="req">*</span>' : 'Business Unit <span class="opt">(optional)</span>';
      const hint = document.getElementById('govFSubAccountBUHint');
      if (hint) hint.textContent = buChange ? 'Tick the complete new list — it replaces the current one. A single pick also sets the Specialty\'s Business Unit.' : type === 'specialty' ? 'Tag the Business Units that offer this Specialty. They are saved on the Specialty\'s Business Units text (BUtxt); a single pick also sets its Business Unit.' : 'Tag one or more Business Units for reviewer context — informational only, never linked to the record itself.';
      if (show) {
        govPopulateBizUnitTagOptions();
        govBindParentMultiDropdownEvents('govFSubAccountBU', 'govFSubAccountBUList');
      } else {
        govResetParentMultiUI('govFSubAccountBU', 'govFSubAccountBUList');
      }
    }
    function govPopulateBizUnitTagOptions() {
      const list = document.getElementById('govFSubAccountBUList');
      if (!list) return;
      const nodes = (S.flat.businessUnit || []).slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      list.innerHTML = nodes.map(n => '<label class="gov-cdrop-item"><input type="checkbox" value="' + esc(n.id) + '" data-name="' + esc(n.name || '') + '"> ' + esc(n.name || '') + '</label>').join('');
      govParentMultiRefreshLabel('govFSubAccountBU', 'govFSubAccountBUList');
    }
    function govPopulateSpecializationCategoryOptions(functionId) {
      const catWrap = document.getElementById('govFFunctionCategoryFilterWrap');
      const catSel = document.getElementById('govFFunctionCategoryFilter');
      if (!catSel || !catWrap || catWrap.style.display === 'none') return;
      const fid = functionId ? nid(functionId) : null;
      if (!fid) {
        catSel.innerHTML = '<option value="">Select a Function first…</option>';
        catSel.disabled = true;
        catSel.value = '';
        return;
      }
      const cats = (S.edges || []).filter(e => e.fromType === 'function' && e.toType === 'functionCategory' && e.fromId === fid).map(e => (S.flat.functionCategory || []).find(fc => fc.id === e.toId)).filter(Boolean).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      if (!cats.length) {
        catSel.innerHTML = '<option value="">No Function Category linked to this Function</option>';
        catSel.disabled = true;
        catSel.value = '';
        return;
      }
      catSel.innerHTML = '<option value="">No category (leave untagged)</option>' + cats.map(c => '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>').join('');
      catSel.disabled = false;
    }
    function govUpdateCommercialFieldsVisibility(type) {
      const hide = type === 'account' || type === 'subAccount';
      const reasonWrap = document.getElementById('govFReasonWrap');
      const justWrap = document.getElementById('govFJustificationWrap');
      const attachWrap = document.getElementById('govFAttachmentWrap');
      if (reasonWrap) reasonWrap.style.display = hide ? 'none' : '';
      if (justWrap) justWrap.style.display = hide || GS.formMode === 'add' ? 'none' : '';
      if (attachWrap) attachWrap.style.display = hide ? 'none' : '';
    }
    function govOnEntityTypeChange() {
      const type = document.getElementById('govFEntityType').value;
      govUpdateCommercialFieldsVisibility(type);
      if (GS.formMode === 'add') {
        govOnAddEntityTypeChange(type);
        return;
      }
      const sel = document.getElementById('govFRecord');
      if (GS.formMode !== 'modify' || !sel) return;
      govResetModTypeUI();
      if (!type) {
        sel.disabled = true;
        delete sel.dataset.liveType;
        sel.innerHTML = '<option value="">Select an entity first…</option>';
        govSyncCombo('record');
        return;
      }
      govPopulateRecordOptions(type);
      sel.disabled = false;
      govSyncCombo('record');
      govPopulateModTypeOptions(type);
    }
    function govResetModTypeUI() {
      const modWrap = document.getElementById('govFModTypeWrap');
      const modSel = document.getElementById('govFModType');
      if (modWrap) modWrap.style.display = 'none';
      if (modSel) {
        modSel.disabled = true;
        modSel.innerHTML = '<option value="">Select an entity first…</option>';
        modSel.value = '';
      }
      govApplyModTypeUI('');
    }
    function govPopulateModTypeOptions(type) {
      const modWrap = document.getElementById('govFModTypeWrap');
      const modSel = document.getElementById('govFModType');
      if (!modWrap || !modSel) return;
      const options = GOV_MODIFICATION_TYPES[type] || [ 'nameChange' ];
      modWrap.style.display = '';
      modSel.innerHTML = '<option value="">Select a modification type…</option>' + options.map(k => '<option value="' + esc(k) + '">' + esc(GOV_MOD_TYPE_LABELS[k]) + '</option>').join('');
      modSel.disabled = false;
      modSel.value = '';
      govApplyModTypeUI('');
    }
    function govApplyModTypeUI(modType) {
      if (GS.formMode !== 'modify') return;
      const type = document.getElementById('govFEntityType').value;
      govUpdateBizUnitTagVisibility(type, modType || '');
      govUpdateClinicalFieldsVisibility(type, modType || '');
      const nameWrap = document.getElementById('govFEntityNameWrap');
      const nameLabel = nameWrap ? nameWrap.querySelector('label') : null;
      const nameInput = document.getElementById('govFEntityName');
      const parentTypeWrap = document.getElementById('govFParentTypeWrap');
      const parentTypeLabel = document.getElementById('govFParentTypeLabel');
      const parentWrap = document.getElementById('govFParentWrap');
      const effFromWrap = document.getElementById('govFEffFromWrap');
      const effToWrap = document.getElementById('govFEffToWrap');
      const catWrap = document.getElementById('govFFunctionCategoryFilterWrap');
      if (nameWrap) nameWrap.style.display = modType === 'nameChange' ? '' : 'none';
      if (nameWrap && modType === 'nameChange') {
        if (nameLabel) nameLabel.innerHTML = 'Name <span class="req">*</span>';
        if (nameInput) nameInput.placeholder = 'New name for this record';
      } else if (nameLabel) {
        nameLabel.innerHTML = 'Name <span class="req">*</span>';
        if (nameInput) nameInput.placeholder = 'Name of the new entity';
      }
      if (!nameWrap || modType !== 'nameChange') {
        if (nameInput) nameInput.value = '';
      }
      const acctTypeWrap = document.getElementById('govFAccountTypeWrap');
      const acctTypeLabel = acctTypeWrap ? acctTypeWrap.querySelector('label') : null;
      const acctTypeSel = document.getElementById('govFAccountType');
      const showAcctType = modType === 'accountTypeChange';
      if (acctTypeWrap) acctTypeWrap.style.display = showAcctType ? '' : 'none';
      if (showAcctType) {
        if (acctTypeLabel) acctTypeLabel.innerHTML = 'Account Type <span class="req">*</span>';
        govPopulateAccountTypeOptions();
      } else {
        if (acctTypeSel) {
          acctTypeSel.value = '';
          acctTypeSel.disabled = true;
        }
      }
      const geoWrap = document.getElementById('govFAccountGeographicalWrap');
      const geoLabel = geoWrap ? geoWrap.querySelector('label') : null;
      const geoSel = document.getElementById('govFAccountGeographical');
      const showGeo = modType === 'geographicalChange' && type === 'account';
      if (geoWrap) geoWrap.style.display = showGeo ? '' : 'none';
      if (showGeo) {
        if (geoLabel) geoLabel.innerHTML = 'Geographical <span class="req">*</span>';
        govPopulateAccountGeographicalOptions();
      } else {
        if (geoSel) {
          geoSel.value = '';
          geoSel.disabled = true;
        }
      }
      const classWrapId = type === 'subAccount' ? 'govFSubAccountClassificationWrap' : 'govFAccountClassificationWrap';
      const classSelId = type === 'subAccount' ? 'govFSubAccountClassification' : 'govFAccountClassification';
      const showClass = modType === 'accountClassificationChange' && (type === 'account' || type === 'subAccount');
      [ 'govFAccountClassificationWrap', 'govFSubAccountClassificationWrap' ].forEach(id => {
        if (id !== classWrapId) {
          const w = document.getElementById(id);
          if (w) w.style.display = 'none';
        }
      });
      [ 'govFAccountClassification', 'govFSubAccountClassification' ].forEach(id => {
        if (id !== classSelId) {
          const s = document.getElementById(id);
          if (s) {
            s.value = '';
            s.disabled = true;
          }
        }
      });
      const classWrap = document.getElementById(classWrapId);
      const classSel = document.getElementById(classSelId);
      if (classWrap) classWrap.style.display = showClass ? '' : 'none';
      if (showClass) {
        const classLabel = classWrap ? classWrap.querySelector('label') : null;
        if (classLabel) classLabel.innerHTML = 'Account Classification <span class="req">*</span>';
        govPopulateAccountClassificationOptions(classSelId);
      } else {
        const classLabel = classWrap ? classWrap.querySelector('label') : null;
        if (classLabel) classLabel.innerHTML = 'Account Classification <span class="opt">(optional)</span>';
        if (classSel) {
          classSel.value = '';
          classSel.disabled = true;
        }
      }
      const codeWrapId = type === 'subAccount' ? 'govFSubAccountCodeWrap' : 'govFAccountCodeWrap';
      const codeSelId = type === 'subAccount' ? 'govFSubAccountCode' : 'govFAccountCode';
      const codeBaseLabel = type === 'subAccount' ? 'Sub Account Code' : 'Account Code';
      const showCode = modType === 'accountCodeChange' && (type === 'account' || type === 'subAccount');
      [ 'govFAccountCodeWrap', 'govFSubAccountCodeWrap' ].forEach(id => {
        if (id !== codeWrapId) {
          const w = document.getElementById(id);
          if (w) w.style.display = 'none';
        }
      });
      [ 'govFAccountCode', 'govFSubAccountCode' ].forEach(id => {
        if (id !== codeSelId) {
          const i = document.getElementById(id);
          if (i) i.value = '';
        }
      });
      const codeWrap = document.getElementById(codeWrapId);
      const codeLabel = codeWrap ? codeWrap.querySelector('label') : null;
      const codeInput = document.getElementById(codeSelId);
      if (codeWrap) codeWrap.style.display = showCode ? '' : 'none';
      if (showCode) {
        if (codeLabel) codeLabel.innerHTML = codeBaseLabel + ' <span class="req">*</span>';
      } else {
        if (codeLabel) codeLabel.innerHTML = codeBaseLabel + ' <span class="opt">(optional)</span>';
        if (codeInput) codeInput.value = '';
      }
      const isMove = modType === 'parentHierarchyChange' || modType === 'scopeChange' || modType === 'specializationChange';
      if (parentTypeWrap && parentWrap) {
        if (isMove && type === 'subAccount') {
          const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
          if (parentTypeLabel) parentTypeLabel.textContent = 'New Parent Entity Type';
          if (def && def.parentOptions && def.parentOptions.length) {
            parentTypeWrap.querySelector('select').innerHTML = def.parentOptions.map(o => '<option value="' + esc(o.typeKey) + '">' + esc(o.label) + '</option>').join('');
            parentTypeWrap.querySelector('select').value = def.parentOptions[0].typeKey;
          }
          parentTypeWrap.style.display = 'none';
          parentWrap.style.display = '';
          govResetParentMultiUI();
          const comboEl = document.getElementById('govFParentCombo');
          if (comboEl) comboEl.style.display = '';
          const parentLabelEl = document.getElementById('govFParentLabel');
          if (parentLabelEl) parentLabelEl.innerHTML = 'New Parent Account <span class="req">*</span>';
          const parentSel = document.getElementById('govFParent');
          if (parentSel) {
            parentSel.disabled = true;
            parentSel.innerHTML = '<option value="">Loading Account records…</option>';
          }
          govSyncCombo('parent');
          const parentHintEl = document.getElementById('govFParentHint');
          if (parentHintEl) parentHintEl.textContent = '';
          govUpdateSubAccountTypeVisibility(type, true);
        } else if (isMove) {
          const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
          const moveLabel = modType === 'scopeChange' ? 'Move to Position' : modType === 'specializationChange' ? 'Move to' : 'New Parent Entity Type';
          if (parentTypeLabel) parentTypeLabel.textContent = moveLabel;
          if (def && def.parentOptions && def.parentOptions.length) {
            const moveOpts = govFormParentOptions(def).filter(o => !o.noMove);
            parentTypeWrap.style.display = moveOpts.length > 1 ? '' : 'none';
            parentTypeWrap.querySelector('select').innerHTML = '<option value="">Select an entity type…</option>' + moveOpts.map(o => '<option value="' + esc(o.typeKey) + '">' + esc(o.label) + '</option>').join('');
            parentTypeWrap.querySelector('select').disabled = false;
            if (moveOpts.length === 1) {
              parentTypeWrap.querySelector('select').value = moveOpts[0].typeKey;
              govOnParentTypeChange();
            }
          }
          govUpdateSubAccountTypeVisibility(type);
        } else {
          parentTypeWrap.style.display = 'none';
          parentWrap.style.display = 'none';
          govUpdateSubAccountTypeVisibility(type);
        }
      }
      if (catWrap && !isMove) catWrap.style.display = 'none';
      if (effFromWrap) effFromWrap.style.display = modType === 'effectiveDateChange' ? '' : 'none';
      if (effToWrap) effToWrap.style.display = modType === 'effectiveDateChange' ? '' : 'none';
      if (modType !== 'effectiveDateChange') {
        const f1 = document.getElementById('govFEffFrom'), f2 = document.getElementById('govFEffTo');
        if (f1) f1.value = '';
        if (f2) f2.value = '';
      }
      govUpdateReasonUI();
      if (type === 'account' || type === 'subAccount') {
        const reasonWrap = document.getElementById('govFReasonWrap');
        if (reasonWrap) reasonWrap.style.display = modType ? '' : 'none';
      }
    }
    function govOnModTypeChange() {
      govApplyModTypeUI(document.getElementById('govFModType').value);
    }
    function govUpdateReasonUI() {
      const label = document.getElementById('govFReasonLabel');
      const ta = document.getElementById('govFReason');
      if (!label || !ta) return;
      if (GS.formMode === 'add') {
        label.innerHTML = 'Describe What to Add <span class="opt">(optional)</span>';
        ta.placeholder = 'Describe exactly what new data/record needs to be added (name, details, where it fits, etc.)';
      } else if (GS.formMode === 'modify') {
        const modType = (document.getElementById('govFModType').value || '').trim();
        if (modType === 'others') {
          label.innerHTML = 'Describe the Change Needed <span class="req">*</span>';
          ta.placeholder = 'Describe exactly what needs to change on this record';
        } else {
          label.innerHTML = 'Describe the Change Needed <span class="opt">(optional)</span>';
          ta.placeholder = 'Add any extra context for this change (optional)';
        }
      } else {
        label.innerHTML = 'Description <span class="opt">(optional)</span>';
        ta.placeholder = 'Add any extra context for this request';
      }
    }
    function govSelectMode(mode) {
      GS.formMode = mode;
      document.querySelectorAll('.gov-type-opt').forEach(b => b.classList.toggle('active', b.dataset.reqMode === mode));
      document.getElementById('govNoModeHint').style.display = 'none';
      document.getElementById('govDynamicFields').style.display = '';
      govPopulateEntityOptions(mode);
      document.getElementById('govFEntityType').value = '';
      const recordWrap = document.getElementById('govFRecordWrap');
      if (recordWrap) recordWrap.style.display = mode === 'modify' ? '' : 'none';
      const recordSel = document.getElementById('govFRecord');
      if (recordSel) {
        recordSel.disabled = true;
        delete recordSel.dataset.liveType;
        recordSel.innerHTML = '<option value="">Select an entity first…</option>';
      }
      govSyncCombo('record');
      const nameWrap = document.getElementById('govFEntityNameWrap');
      const parentTypeWrap = document.getElementById('govFParentTypeWrap');
      const parentWrap = document.getElementById('govFParentWrap');
      if (nameWrap) nameWrap.style.display = mode === 'add' ? '' : 'none';
      if (parentTypeWrap) parentTypeWrap.style.display = 'none';
      if (parentWrap) parentWrap.style.display = 'none';
      const nameInput = document.getElementById('govFEntityName');
      if (nameInput) nameInput.value = '';
      const parentTypeSel = document.getElementById('govFParentType');
      if (parentTypeSel) {
        parentTypeSel.disabled = true;
        parentTypeSel.innerHTML = '<option value="">Select an entity type first…</option>';
      }
      const parentSel = document.getElementById('govFParent');
      if (parentSel) {
        parentSel.disabled = true;
        parentSel.innerHTML = '<option value="">Select a parent entity type first…</option>';
      }
      const parentCombo = document.getElementById('govFParentCombo');
      if (parentCombo) parentCombo.style.display = '';
      govSyncCombo('parent');
      govResetParentMultiUI();
      govUpdateAccountTypeVisibility('');
      govUpdateSubAccountTypeVisibility('');
      govUpdateAccountClassificationVisibility('');
      govUpdateAccountGeographicalVisibility('');
      govUpdateAccountCodeVisibility('');
      govUpdateBizUnitTagVisibility('');
      govUpdateJobTypeVisibility('');
      govUpdateClinicalFieldsVisibility('');
      govUpdateCommercialFieldsVisibility('');
      govUpdateChildOptionsVisibility('');
      govUpdateBuRegionAreaVisibility(false);
      govUpdateSecondParent('');
      govResetModTypeUI();
      govUpdateReasonUI();
    }
    function govResetModalFields() {
      GS.formMode = null;
      document.querySelectorAll('.gov-type-opt').forEach(b => b.classList.remove('active'));
      document.getElementById('govDynamicFields').style.display = 'none';
      document.getElementById('govNoModeHint').style.display = '';
      document.getElementById('govFEntityType').value = '';
      document.getElementById('govFRecordWrap').style.display = 'none';
      const recordSel = document.getElementById('govFRecord');
      recordSel.disabled = true;
      delete recordSel.dataset.liveType;
      recordSel.innerHTML = '<option value="">Select an entity first…</option>';
      govSyncCombo('record');
      const nameWrap = document.getElementById('govFEntityNameWrap');
      const parentTypeWrap = document.getElementById('govFParentTypeWrap');
      const parentWrap = document.getElementById('govFParentWrap');
      if (nameWrap) nameWrap.style.display = 'none';
      if (parentTypeWrap) parentTypeWrap.style.display = 'none';
      if (parentWrap) parentWrap.style.display = 'none';
      const nameInput = document.getElementById('govFEntityName');
      if (nameInput) nameInput.value = '';
      const parentTypeSel = document.getElementById('govFParentType');
      if (parentTypeSel) {
        parentTypeSel.disabled = true;
        parentTypeSel.innerHTML = '<option value="">Select an entity type first…</option>';
      }
      const parentSel = document.getElementById('govFParent');
      if (parentSel) {
        parentSel.disabled = true;
        parentSel.innerHTML = '<option value="">Select a parent entity type first…</option>';
      }
      const parentCombo = document.getElementById('govFParentCombo');
      if (parentCombo) parentCombo.style.display = '';
      govSyncCombo('parent');
      govResetParentMultiUI();
      govUpdateAccountTypeVisibility('');
      govUpdateSubAccountTypeVisibility('');
      govUpdateAccountClassificationVisibility('');
      govUpdateAccountGeographicalVisibility('');
      govUpdateAccountCodeVisibility('');
      govUpdateBizUnitTagVisibility('');
      govUpdateJobTypeVisibility('');
      govUpdateClinicalFieldsVisibility('');
      govUpdateCommercialFieldsVisibility('');
      govUpdateChildOptionsVisibility('');
      govUpdateBuRegionAreaVisibility(false);
      govUpdateSecondParent('');
      govResetModTypeUI();
      document.getElementById('govFReason').value = '';
      document.getElementById('govFJustification').value = '';
      govUpdateReasonUI();
    }
    function openGovModal() {
      document.getElementById('govFRequestedBy').value = govCurrentUser();
      GS.pendingFiles = [];
      govRenderAttachList();
      GS.editingRequestId = null;
      govUnlockModalForNewRequest();
      govResetModalFields();
      document.getElementById('govModalOverlay').classList.add('open');
    }
    function closeGovModal() {
      document.getElementById('govModalOverlay').classList.remove('open');
      GS.editingRequestId = null;
      govUnlockModalForNewRequest();
      govResetModalFields();
      document.getElementById('govFAttachment').value = '';
      GS.pendingFiles = [];
      govRenderAttachList();
    }
    function govUnlockModalForNewRequest() {
      document.getElementById('govModalTitle').textContent = 'Submit New Change Request';
      document.getElementById('govFSubmit').textContent = 'Submit to Enterprise Architecture';
      document.querySelectorAll('.gov-type-opt').forEach(b => {
        b.style.pointerEvents = '';
        b.style.opacity = '';
      });
      const typeSel = document.getElementById('govFEntityType');
      if (typeSel) typeSel.disabled = false;
    }
    function govRestoreField(watchId, applyFn) {
      const el = watchId ? document.getElementById(watchId) : null;
      let touched = false, n = 0;
      if (el) el.addEventListener('change', () => {
        touched = true;
      }, {
        once: true
      });
      const step = () => {
        if (touched) return;
        try {
          applyFn();
        } catch (e) {}
        if (++n < 15) setTimeout(step, 200);
      };
      step();
    }
    function govRestoreSelect(selId, val) {
      if (!selId || !val) return;
      govRestoreField(selId, () => {
        const sel = document.getElementById(selId);
        if (!sel || sel.value === val) return;
        const has = Array.from(sel.options).some(o => o.value === val);
        if (!has && !sel.disabled) sel.insertAdjacentHTML('beforeend', '<option value="' + esc(val) + '">' + esc(val) + '</option>');
        if (Array.from(sel.options).some(o => o.value === val)) sel.value = val;
      });
    }
    function govRestoreParent(id, name) {
      if (!id) return;
      govRestoreField('govFParent', () => {
        const sel = document.getElementById('govFParent');
        if (!sel || sel.value === id) return;
        govSetSelectValueEnsured('govFParent', id, name);
        govSyncCombo('parent');
      });
    }
    function govRestoreBizUnits(dropId, listId, stored) {
      if (!stored) return;
      const hay = ', ' + String(stored) + ', ';
      govRestoreField(dropId, () => {
        const list = document.getElementById(listId);
        if (!list) return;
        let changed = false;
        list.querySelectorAll('input[type=checkbox]').forEach(cb => {
          if (!cb.checked && hay.indexOf(', ' + (cb.dataset.name || '') + ', ') !== -1) {
            cb.checked = true;
            changed = true;
          }
        });
        if (changed) govParentMultiRefreshLabel(dropId, listId);
      });
    }
    async function govStartEditRequest(id) {
      const r = GS.requests.find(x => x.id === id);
      if (!r || !govCanEditRequest(r)) {
        govToast('This request can no longer be edited — it\'s already past Pending EA Review, or you\'re not its original requester.');
        if (r) openGovDrawer(id);
        return;
      }
      const raw = r.raw || {};
      const type = govResolveTypeKey(r.table);
      if (!type) {
        govToast('This request\'s entity type couldn\'t be resolved, so it can\'t be edited here.');
        return;
      }
      const cfgF = CONFIG.governance.fields;
      const mode = /modify/i.test(r.type || '') ? 'modify' : 'add';
      closeGovDrawer();
      GS.editingRequestId = id;
      GS.pendingFiles = [];
      govRenderAttachList();
      govResetModalFields();
      document.getElementById('govFRequestedBy').value = r.requestedBy || govCurrentUser();
      document.getElementById('govModalTitle').textContent = 'Edit ' + r.id;
      document.getElementById('govFSubmit').textContent = 'Save Changes';
      document.getElementById('govModalOverlay').classList.add('open');
      govSelectMode(mode);
      document.querySelectorAll('.gov-type-opt').forEach(b => {
        b.style.pointerEvents = 'none';
        b.style.opacity = b.dataset.reqMode === mode ? '1' : '0.4';
      });
      const typeSel = document.getElementById('govFEntityType');
      if (![ ...typeSel.options ].some(o => o.value === type)) typeSel.insertAdjacentHTML('beforeend', '<option value="' + esc(type) + '">' + esc((mode === 'add' ? GOV_LABELS : LABELS)[type] || type) + '</option>');
      typeSel.value = type;
      typeSel.disabled = true;
      document.getElementById('govFJustification').value = r.reason || '';
      document.getElementById('govFReason').value = (r.technical || '').replace(/^(Existing record:[^—]*—\s*|Parent:[^—]*—\s*)/, '');
      if (mode === 'add') {
        govOnAddEntityTypeChange(type);
        const nameInput = document.getElementById('govFEntityName');
        if (nameInput) nameInput.value = cfgF.entityName ? govFirst(raw, [ cfgF.entityName ], '') : '';
        if (type === 'doctor') await govRestoreDoctorHrFields(raw, cfgF);
        if (type === 'account') {
          const acctSel = document.getElementById('govFAccountType');
          govRestoreSelect(acctSel ? acctSel.id : '', cfgF.accountType ? govFirst(raw, [ cfgF.accountType ], '') : '');
          const classSel = document.getElementById('govFAccountClassification');
          govRestoreSelect(classSel ? classSel.id : '', cfgF.accountClassification ? govFirst(raw, [ cfgF.accountClassification ], '') : '');
          await govPopulateAccountGeographicalOptions();
          const geoSel = document.getElementById('govFAccountGeographical');
          govRestoreSelect(geoSel ? geoSel.id : '', cfgF.accountGeographical ? govFirst(raw, [ cfgF.accountGeographical ], '') : '');
          const codeInput = document.getElementById('govFAccountCode');
          if (codeInput) codeInput.value = cfgF.entityCode ? govFirst(raw, [ cfgF.entityCode ], '') : '';
          govRestoreBizUnits('govFParentMulti', 'govFParentMultiList', cfgF.accountBusinessUnits ? govFirst(raw, [ cfgF.accountBusinessUnits ], '') : '');
        } else if (type === 'subAccount') {
          const subTypeSel = document.getElementById('govFSubAccountType');
          await govPopulateSubAccountTypeOptions();
          govRestoreSelect(subTypeSel ? subTypeSel.id : '', cfgF.accountType ? govFirst(raw, [ cfgF.accountType ], '') : '');
          await govOnSubAccountTypeChange();
          const subClassSel = document.getElementById('govFSubAccountClassification');
          govRestoreSelect(subClassSel ? subClassSel.id : '', cfgF.accountClassification ? govFirst(raw, [ cfgF.accountClassification ], '') : '');
          const subCodeInput = document.getElementById('govFSubAccountCode');
          if (subCodeInput) subCodeInput.value = cfgF.entityCode ? govFirst(raw, [ cfgF.entityCode ], '') : '';
          govRestoreParent(govParentIdFromRequest(raw, 'account'), (govRequestParentInfo(type, raw) || {}).name);
          govRestoreBizUnits('govFSubAccountBU', 'govFSubAccountBUList', cfgF.accountBusinessUnits ? govFirst(raw, [ cfgF.accountBusinessUnits ], '') : '');
        } else {
          const parentTypeSel = document.getElementById('govFParentType');
          if (govIsDualParent(type)) {
            const first = govFormParentOptions(GOV_ENTITY_HIERARCHY.find(e => e.key === type))[0];
            if (parentTypeSel) parentTypeSel.value = first.typeKey;
            await govOnParentTypeChange();
            const firstId = raw['_' + first.field + '_value'];
            if (firstId) govRestoreParent(String(firstId).replace(/[{}]/g, ''), govFirst(raw, [ '_' + first.field + '_value@OData.Community.Display.V1.FormattedValue' ], ''));
          } else {
            const parentSel = govSelectedParentFromRequest(type, raw);
            if (parentSel && parentTypeSel && !parentTypeSel.disabled) {
              parentTypeSel.value = parentSel.type;
            }
            await govOnParentTypeChange();
            if (parentSel) govRestoreParent(parentSel.id, (govRequestParentInfo(type, raw) || {}).name);
          }
          await govRestoreSecondParent(type, raw);
          await govRestoreJobType(type, raw);
          await govRestoreClinicalFields(type, raw);
        }
      } else {
        const targetId = (cfgF.targetRecordId ? String(govFirst(raw, [ cfgF.targetRecordId ], '')) : '').trim();
        const targetName = govRequestTargetInfo(type, r);
        govPopulateRecordOptions(type);
        govSetSelectValueEnsured('govFRecord', targetId, targetName);
        document.getElementById('govFRecord').disabled = false;
        govSyncCombo('record');
        const modTypeRaw = cfgF.modificationType ? govFirst(raw, [ cfgF.modificationType ], '') : '';
        const modTypeKey = Object.keys(GOV_MOD_TYPE_LABELS).find(k => modTypeRaw === GOV_MOD_TYPE_LABELS[k]) || '';
        govPopulateModTypeOptions(type);
        const modSel = document.getElementById('govFModType');
        if (modSel) modSel.value = modTypeKey;
        govApplyModTypeUI(modTypeKey);
        if (modTypeKey === 'nameChange') {
          const nameInput = document.getElementById('govFEntityName');
          if (nameInput) nameInput.value = cfgF.entityName ? govFirst(raw, [ cfgF.entityName ], '') : '';
        } else if (modTypeKey === 'accountTypeChange') {
          await govPopulateAccountTypeOptions();
          const acctSel = document.getElementById('govFAccountType');
          govRestoreSelect(acctSel ? acctSel.id : '', cfgF.accountType ? govFirst(raw, [ cfgF.accountType ], '') : '');
        } else if (modTypeKey === 'accountClassificationChange') {
          const classSelId = type === 'subAccount' ? 'govFSubAccountClassification' : 'govFAccountClassification';
          await govPopulateAccountClassificationOptions(classSelId);
          const classSel = document.getElementById(classSelId);
          govRestoreSelect(classSel ? classSel.id : '', cfgF.accountClassification ? govFirst(raw, [ cfgF.accountClassification ], '') : '');
        } else if (modTypeKey === 'geographicalChange') {
          await govPopulateAccountGeographicalOptions();
          const geoSel = document.getElementById('govFAccountGeographical');
          govRestoreSelect(geoSel ? geoSel.id : '', cfgF.accountGeographical ? govFirst(raw, [ cfgF.accountGeographical ], '') : '');
        } else if (modTypeKey === 'accountCodeChange') {
          const codeSelId = type === 'subAccount' ? 'govFSubAccountCode' : 'govFAccountCode';
          const codeInput = document.getElementById(codeSelId);
          if (codeInput) codeInput.value = cfgF.entityCode ? govFirst(raw, [ cfgF.entityCode ], '') : '';
        } else if (modTypeKey === 'arabicNameChange') {
          const arIn = document.getElementById('govFArabicName');
          if (arIn) arIn.value = cfgF.arabicName ? govFirst(raw, [ cfgF.arabicName ], '') : '';
        } else if (modTypeKey === 'regionChange') {
          await govUpdateClinicalFieldsVisibility(type, modTypeKey);
          govRestoreSelect('govFSpecialtyRegion', cfgF.specialtyRegion ? govFirst(raw, [ cfgF.specialtyRegion ], '') : '');
        } else if (modTypeKey === 'businessUnitChange') {
          govRestoreBizUnits('govFSubAccountBU', 'govFSubAccountBUList', cfgF.specialtyBusinessUnits ? govFirst(raw, [ cfgF.specialtyBusinessUnits ], '') : '');
        } else if (modTypeKey === 'effectiveDateChange') {
          const f1 = document.getElementById('govFEffFrom'), f2 = document.getElementById('govFEffTo');
          if (f1) f1.value = cfgF.effectiveFrom ? govFirst(raw, [ cfgF.effectiveFrom ], '') : '';
          if (f2) f2.value = cfgF.effectiveTo ? govFirst(raw, [ cfgF.effectiveTo ], '') : '';
        } else if (modTypeKey === 'parentHierarchyChange' || modTypeKey === 'scopeChange' || modTypeKey === 'specializationChange') {
          const parentSel = govSelectedParentFromRequest(type, raw);
          if (type === 'subAccount') {
            await govOnSubAccountTypeChange();
            govRestoreParent(govParentIdFromRequest(raw, 'account'), (govRequestParentInfo(type, raw) || {}).name);
          } else {
            const parentTypeSel = document.getElementById('govFParentType');
            if (parentSel && parentTypeSel && !parentTypeSel.disabled) {
              parentTypeSel.value = parentSel.type;
            }
            await govOnParentTypeChange();
            if (parentSel) govRestoreParent(parentSel.id, (govRequestParentInfo(type, raw) || {}).name);
          }
        }
      }
      govUpdateReasonUI();
    }
    function govSetSelectValueEnsured(selId, id, name) {
      const sel = document.getElementById(selId);
      if (!sel || !id) return;
      if (!Array.from(sel.options).some(o => o.value === id)) {
        sel.insertAdjacentHTML('beforeend', '<option value="' + esc(id) + '">' + esc(name || id) + '</option>');
      }
      sel.value = id;
      sel.disabled = false;
    }
    async function govSubmitRequestEdit() {
      const id = GS.editingRequestId;
      const r = GS.requests.find(x => x.id === id);
      if (!r) {
        govToast('This request could not be found — it may have been removed.');
        closeGovModal();
        return;
      }
      if (!govCanEditRequest(r)) {
        govToast('This request can no longer be edited — it\'s already past Pending EA Review, or you\'re not its original requester.');
        closeGovModal();
        return;
      }
      try {
        const payload = await govBuildPayloadFromForm(r.status);
        if (r.live && r.dvEntity && r.dvId) {
          const xrm = getXrm();
          if (!xrm || !xrm.WebApi || !xrm.WebApi.updateRecord) throw new Error('Xrm.WebApi.updateRecord is not available.');
          await xrm.WebApi.updateRecord(r.dvEntity, r.dvId, payload);
          const file = (GS.pendingFiles || [])[0];
          if (file) {
            try {
              await govUploadSupportingDocument(r.dvEntity, r.dvId, file);
            } catch (e) {
              console.warn('Attachment re-upload failed on edit:', e);
            }
          }
          closeGovModal();
          await loadGovernanceData();
          GS.filter = GS.filter || 'all';
          renderGovernance();
          openGovDrawer(id);
          govToast('Request ' + id + ' updated.');
          return;
        }
        const type = document.getElementById('govFEntityType').value;
        const table = (GS.formMode === 'add' ? GOV_LABELS[type] : LABELS[type]) || type;
        const me = govCurrentUser();
        const today = (new Date).toISOString().slice(0, 10);
        r.table = table;
        r.title = govFormTitle();
        if (GS.formMode !== 'add') r.reason = (document.getElementById('govFJustification').value || '').trim();
        const description = (document.getElementById('govFReason').value || '').trim();
        r.record = GS.formMode === 'modify' ? govSelectedRecordName() : '';
        const parentNameVal = GS.formMode === 'add' ? type === 'account' ? govSelectedParentMultiValues().map(b => b.name).join(', ') : govSelectedParentNames(type) : '';
        r.entityName = GS.formMode === 'add' ? (document.getElementById('govFEntityName').value || '').trim() : '';
        r.parentName = parentNameVal;
        r.accountType = GS.formMode === 'add' && type === 'account' ? (document.getElementById('govFAccountType').value || '').trim() : GS.formMode === 'add' && type === 'subAccount' ? (document.getElementById('govFSubAccountType').value || '').trim() : '';
        r.accountGeographical = GS.formMode === 'add' && type === 'account' ? (document.getElementById('govFAccountGeographical').value || '').trim() : '';
        r.technical = (GS.formMode === 'modify' ? 'Existing record: ' + govSelectedRecordName() + (description ? ' — ' : '') : '') + (GS.formMode === 'add' && parentNameVal ? 'Parent: ' + parentNameVal + (description ? ' — ' : '') : '') + description;
        r.history.push({
          label: 'Request Edited',
          by: me,
          date: today,
          note: 'Request details were updated by the requester while pending review.'
        });
        closeGovModal();
        GS.filter = GS.filter || 'all';
        renderGovernance();
        openGovDrawer(id);
        govToast('Request ' + id + ' updated.');
      } catch (e) {
        const detail = e && e.message || String(e);
        console.error('Failed to update request', e);
        govToast('Unable to update the request (“' + detail + '”).');
      }
    }
    function govRenderAttachList() {
      const wrap = document.getElementById('govAttachList');
      if (!wrap) return;
      wrap.innerHTML = (GS.pendingFiles || []).slice(0, 1).map(f => '<div class="gov-attach-item"><span class="ga-icon">📎</span><span>' + esc(f.name) + '</span></div>').join('');
    }
    async function submitGovForm() {
      if (!GS.formMode) {
        govToast('Please choose Modify Data or Add Data.');
        return;
      }
      const type = document.getElementById('govFEntityType').value;
      if (!type) {
        govToast('Please select an entity.');
        return;
      }
      if (GS.formMode === 'modify' && !document.getElementById('govFRecord').value) {
        govToast('Please select the record you want to modify.');
        return;
      }
      if (GS.formMode === 'modify') {
        const modType = (document.getElementById('govFModType').value || '').trim();
        if (!modType) {
          govToast('Please select a Modification Type.');
          return;
        }
        if (modType === 'nameChange' && !(document.getElementById('govFEntityName').value || '').trim()) {
          govToast('Please enter the new name.');
          return;
        }
        if (modType === 'accountTypeChange' && !(document.getElementById('govFAccountType').value || '').trim()) {
          govToast('Please select the new Account Type.');
          return;
        }
        if (modType === 'accountClassificationChange') {
          const classSelId = type === 'subAccount' ? 'govFSubAccountClassification' : 'govFAccountClassification';
          if (!(document.getElementById(classSelId).value || '').trim()) {
            govToast('Please select the new Account Classification.');
            return;
          }
        }
        if (modType === 'geographicalChange' && !(document.getElementById('govFAccountGeographical').value || '').trim()) {
          govToast('Please select the new Geographical.');
          return;
        }
        if (modType === 'arabicNameChange' && !(document.getElementById('govFArabicName').value || '').trim()) {
          govToast('Please enter the new Arabic name.');
          return;
        }
        if (modType === 'regionChange' && !(document.getElementById('govFSpecialtyRegion').value || '').trim()) {
          govToast('Please select the new Region.');
          return;
        }
        if (modType === 'businessUnitChange' && !govSelectedParentMultiValues('govFSubAccountBUList').length) {
          govToast('Please tick at least one Business Unit.');
          return;
        }
        if (modType === 'accountCodeChange') {
          const codeSelId = type === 'subAccount' ? 'govFSubAccountCode' : 'govFAccountCode';
          if (!(document.getElementById(codeSelId).value || '').trim()) {
            govToast('Please enter the new ' + (type === 'subAccount' ? 'Sub Account Code' : 'Account Code') + '.');
            return;
          }
        }
        if (modType === 'parentHierarchyChange' || modType === 'scopeChange' || modType === 'specializationChange') {
          const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
          if (def && def.parentOptions.length > 1 && !(document.getElementById('govFParentType').value || '').trim()) {
            govToast('Please select a ' + (modType === 'scopeChange' ? 'Position' : 'new parent entity type') + '.');
            return;
          }
          if (!(document.getElementById('govFParent').value || '').trim()) {
            govToast('Please select the new parent record.');
            return;
          }
        }
        if (modType === 'effectiveDateChange') {
          const effFromVal = (document.getElementById('govFEffFrom').value || '').trim();
          if (!effFromVal) {
            govToast('Please enter the Effective From date.');
            return;
          }
          const effToVal = (document.getElementById('govFEffTo').value || '').trim();
          if (effToVal && effToVal < effFromVal) {
            govToast('Effective To date can\'t be earlier than Effective From date.');
            return;
          }
        }
      }
      if (GS.formMode === 'add') {
        if (type === 'doctor') {
          if (!(document.getElementById('govFDoctorExclusiveness').value || '').trim()) {
            govToast('Please select whether the doctor is Exclusive or Non Exclusive.');
            return;
          }
          if (!govDoctorSelectedEmployee()) {
            govToast('Please select the HR Code or the Doctor Name.');
            return;
          }
          if (!(document.getElementById('govFDoctorBU').value || '').trim()) {
            govToast('Please select the Business Unit.');
            return;
          }
        }
        const entityName = (document.getElementById('govFEntityName').value || '').trim();
        if (!entityName) {
          govToast('Please enter the Name.');
          return;
        }
        const entityLabel = GOV_LABELS[type] || LABELS[type] || 'record';
        const nameNormalized = entityName.toLowerCase();
        const existingRecord = (S.flat[type] || []).find(n => (n.name || '').trim().toLowerCase() === nameNormalized);
        if (existingRecord) {
          govToast('A ' + entityLabel + ' named "' + entityName + '" already exists. Please use a different name, or submit a Modify request instead.');
          return;
        }
        const cfgFields = CONFIG.governance.fields;
        const rejectedLabel = CONFIG.governance.labels.requestStatus.rejected;
        const duplicatePending = (GS.requests || []).find(r => {
          if (r.id === GS.editingRequestId) return false;
          if (r.type !== 'Add' || r.status === rejectedLabel) return false;
          if (govResolveTypeKey(r.table) !== type) return false;
          const raw = r.raw || {};
          const storedName = cfgFields.entityName ? govFirst(raw, [ cfgFields.entityName ], '') : '';
          const titleMatch = String(r.title || '').match(/^Add\s+[^:]+:\s*(.+)$/i);
          const pendingName = (storedName || titleMatch && titleMatch[1].trim() || '').trim();
          return pendingName && pendingName.toLowerCase() === nameNormalized;
        });
        if (duplicatePending) {
          govToast('There\'s already a pending request (' + duplicatePending.id + ') to add a ' + entityLabel + ' named "' + entityName + '".');
          return;
        }
        const def = GOV_ENTITY_HIERARCHY.find(e => e.key === type);
        if (def && govFormParentOptions(def).length && !def.optional) {
          const parentTypeVal = (document.getElementById('govFParentType').value || '').trim();
          if (!parentTypeVal && !def.parentOptional) {
            govToast('Please select a Parent Entity Type.');
            return;
          }
          if (govIsDualParent(type)) {
            const first = govFormParentOptions(def)[0];
            if (!first.optional && !(document.getElementById('govFParent').value || '').trim()) {
              govToast('Please select the parent ' + first.label + '.');
              return;
            }
          } else if ((parentTypeVal || !def.parentOptional) && !(document.getElementById('govFParent').value || '').trim()) {
            govToast('Please select the parent record.');
            return;
          }
          const missingX = govExtraParentOptions(type).find((o, n) => !o.optional && !((document.getElementById('govFParentX' + n) || {}).value || '').trim());
          if (missingX) {
            govToast('Please select the ' + (govIsDualParent(type) ? 'parent ' : '') + missingX.label + '.');
            return;
          }
          if (type === 'position' && !(document.getElementById('govFJobType').value || '').trim()) {
            govToast('Please select the Job Type.');
            return;
          }
        }
      }
      const reasonVal = (document.getElementById('govFReason').value || '').trim();
      const modTypeVal = (document.getElementById('govFModType').value || '').trim();
      if (GS.formMode === 'modify' && modTypeVal === 'others' && !reasonVal) {
        govToast('Please describe the change needed.');
        return;
      }
      const justificationVal = GS.formMode === 'add' ? '' : (document.getElementById('govFJustification').value || '').trim();
      if (GS.formMode === 'modify' && type !== 'account' && type !== 'subAccount' && !justificationVal) {
        govToast('Please provide a business justification for this request.');
        return;
      }
      const title = govFormTitle();
      const reason = justificationVal;
      const description = reasonVal;
      const table = (GS.formMode === 'add' ? GOV_LABELS[type] : LABELS[type]) || type;
      if (GS.editingRequestId) {
        await govSubmitRequestEdit();
        return;
      }
      if (GS.live || CONFIG.governance.requestWriteEntity) {
        try {
          const liveResult = await govCreateLiveRequest();
          closeGovModal();
          await loadGovernanceData();
          GS.filter = 'all';
          renderGovernance();
          govToast(liveResult && liveResult.attachmentWarning ? liveResult.attachmentWarning : 'Request submitted to Dataverse.');
          return;
        } catch (e) {
          const detail = e && e.message || String(e);
          console.warn('Dataverse create failed, falling back to local request:', e);
          govToast('Dataverse create failed (“' + detail + '”); saved locally in this session.');
        }
      }
      const today = (new Date).toISOString().slice(0, 10);
      const newId = 'CR-' + String(GS.seq++).padStart(3, '0');
      const me = govCurrentUser();
      const entityNameVal = GS.formMode === 'add' ? (document.getElementById('govFEntityName').value || '').trim() : '';
      const manualAccountCodeVal = GS.formMode === 'add' && type === 'account' ? (document.getElementById('govFAccountCode').value || '').trim() : GS.formMode === 'add' && type === 'subAccount' ? (document.getElementById('govFSubAccountCode').value || '').trim() : '';
      const entityCodeVal = GS.formMode === 'add' ? type === 'account' || type === 'subAccount' ? manualAccountCodeVal : govGenerateEntityCode(entityNameVal) : '';
      const parentNameVal = GS.formMode === 'add' ? type === 'account' ? govSelectedParentMultiValues().map(b => b.name).join(', ') : govSelectedParentNames(type) : '';
      const accountTypeVal = GS.formMode === 'add' && type === 'account' ? (document.getElementById('govFAccountType').value || '').trim() : GS.formMode === 'add' && type === 'subAccount' ? (document.getElementById('govFSubAccountType').value || '').trim() : '';
      const accountClassificationVal = GS.formMode === 'add' && type === 'account' ? (document.getElementById('govFAccountClassification').value || '').trim() : GS.formMode === 'add' && type === 'subAccount' ? (document.getElementById('govFSubAccountClassification').value || '').trim() : '';
      const accountGeographicalVal = GS.formMode === 'add' && type === 'account' ? (document.getElementById('govFAccountGeographical').value || '').trim() : '';
      const functionCategoryIdVal = GS.formMode === 'add' ? govSelectedFunctionCategoryValue(type) : '';
      const functionCategoryVal = functionCategoryIdVal ? ((S.flat.functionCategory || []).find(fc => fc.id === nid(functionCategoryIdVal)) || {}).name || '' : '';
      const childLinksVal = GS.formMode === 'add' ? govSelectedChildLinks() : [];
      GS.requests.unshift({
        id: newId,
        type: GS.formMode === 'modify' ? 'Modify Existing' : 'Add New Data',
        module: '',
        table: table,
        title: title,
        reason: reason,
        record: GS.formMode === 'modify' ? govSelectedRecordName() : '',
        entityName: entityNameVal,
        entityCode: entityCodeVal,
        parentName: parentNameVal,
        accountType: accountTypeVal,
        accountClassification: accountClassificationVal,
        accountGeographical: accountGeographicalVal,
        functionCategory: functionCategoryVal,
        childLinks: childLinksVal,
        technical: (GS.formMode === 'modify' ? 'Existing record: ' + govSelectedRecordName() + (description ? ' — ' : '') : '') + (GS.formMode === 'add' && parentNameVal ? 'Parent: ' + parentNameVal + (description ? ' — ' : '') : '') + description,
        attachments: (GS.pendingFiles || []).slice(),
        impact: '',
        priority: 'Medium',
        requestedBy: me,
        approver: 'Enterprise Architecture',
        status: 'Pending EA Review',
        implementationStatus: 'Not Implemented',
        requestingDepartment: '',
        submittedDate: today,
        expectedDate: '',
        history: [ {
          label: 'Submitted by Requester',
          by: me,
          date: today,
          note: ''
        }, {
          label: 'Pending EA Review',
          by: 'System',
          date: today,
          note: 'Routed to Enterprise Architecture for initial review.'
        } ],
        comments: []
      });
      closeGovModal();
      GS.filter = 'all';
      renderGovernance();
      govToast('Request ' + newId + ' submitted locally.');
    }
    function bind() {
      document.getElementById('govModalClose').addEventListener('click', closeGovModal);
      document.getElementById('govFCancel').addEventListener('click', closeGovModal);
      document.getElementById('govFSubmit').addEventListener('click', submitGovForm);
      document.getElementById('govModalOverlay').addEventListener('click', function(e) {
        if (e.target === this) closeGovModal();
      });
      document.querySelectorAll('.gov-type-opt').forEach(b => {
        b.addEventListener('click', () => govSelectMode(b.dataset.reqMode));
      });
      document.getElementById('govFEntityType').addEventListener('change', govOnEntityTypeChange);
      document.getElementById('govFParentType').addEventListener('change', govOnParentTypeChange);
      document.getElementById('govFSubAccountType').addEventListener('change', govOnSubAccountTypeChange);
      document.getElementById('govFDoctorExclusiveness').addEventListener('change', govOnDoctorExclusivenessChange);
      document.getElementById('govFDoctorHrCode').addEventListener('change', () => govLinkDoctorPick('code'));
      document.getElementById('govFDoctorName').addEventListener('change', () => govLinkDoctorPick('name'));
      document.getElementById('govFDoctorEmailSel').addEventListener('change', () => govLinkDoctorPick('email'));
      document.getElementById('govFDoctorHrCodeSearch').addEventListener('input', () => govClearDoctorPick('code'));
      document.getElementById('govFDoctorNameSearch').addEventListener('input', () => govClearDoctorPick('name'));
      document.getElementById('govFDoctorEmailSearch').addEventListener('input', () => govClearDoctorPick('email'));
      document.getElementById('govFModType').addEventListener('change', govOnModTypeChange);
      document.getElementById('govFParent').addEventListener('change', function() {
        const entityType = document.getElementById('govFEntityType').value;
        const opt = govCurrentParentOption();
        if (entityType === 'businessUnit' && opt && opt.typeKey === 'company') govPopulateBuRegionOptions(this.value);
        if (entityType === 'specialization' && opt && opt.typeKey === 'function') govPopulateSpecializationCategoryOptions(this.value);
      });
      const dropZone = document.getElementById('govFileDrop');
      const fileInput = document.getElementById('govFAttachment');
      dropZone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', function() {
        const file = (this.files || [])[0];
        if (!file) return;
        if (file.size > 32768 * 1024) {
          govToast('Supporting Document must be 32 MB or smaller.');
          this.value = '';
          return;
        }
        GS.pendingFiles = [ file ];
        govRenderAttachList();
      });
    }
    document.addEventListener('click', e => {
      if (!e.target.closest('.gov-cdrop')) govCloseAllChildDropdowns(null);
      if (!e.target.closest('.gov-combo')) govCloseAllCombos();
    });
    return {
      bind: bind,
      govPopulateFunctionCategoryOptions: govPopulateFunctionCategoryOptions,
      govStartEditRequest: govStartEditRequest,
      openGovModal: openGovModal,
      closeGovModal: closeGovModal
    };
  }
  global.OrgRequestForm = {
    create: create
  };
})(window);
