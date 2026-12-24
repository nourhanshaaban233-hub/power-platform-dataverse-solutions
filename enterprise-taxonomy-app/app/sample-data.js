/* A small made-up Dataverse inside the browser.
   The pages of the app talk to it the same way they talk to the real one: Xrm.WebApi, table metadata and /api/data.
   Every name, code and address below is invented. Nothing is saved: reloading the page brings the first records back. */
(function () {
  'use strict';
  const FV = '@OData.Community.Display.V1.FormattedValue', T = {}, R = {};
  let seq = 0;
  const guid = () => { const h = (++seq * 2654435761 % 4294967296).toString(16).padStart(8, '0'), t = seq.toString(16).padStart(12, '0'); return `${h}-5a3e-4c17-9b20-${t}`; };
  const plain = (v) => (v == null ? '' : String(v)).replace(/[{}]/g, '').toLowerCase(), same = (a, b) => plain(a) === plain(b);

  /* ---- 1. Tables: name of the main column, plain columns, choices and lookups ---- */
  const choice = (...l) => ({ type: 'Picklist', options: l.map((label, i) => ({ label, value: 100000000 + i })) });
  const text = { type: 'String' }, memo = { type: 'Memo' }, date = { type: 'DateTime' }, whole = { type: 'Integer' }, file = { type: 'File' };
  const need = (x) => ({ ...x, required: true }), to = (target) => ({ type: 'Lookup', target });
  function table(name, main, label, attrs, set) {
    const all = {};
    all[name + 'id'] = { type: 'Uniqueidentifier', required: true, pk: true };
    all[main] = need(text);
    Object.assign(all, attrs || {}, { statuscode: { type: 'Status' }, statecode: { type: 'State' }, createdon: date });
    T[name] = { name, pk: name + 'id', main, label, attrs: all, set: set || name + (/s$/.test(name) ? 'es' : 's') };
    R[name] = [];
  }
  const TYPE = ['Company', 'Region', 'Business Unit', 'Sector', 'Department Sector', 'Department', 'Function', 'Function Category', 'Section', 'Sub-section', 'Subsection', 'Position', 'Specialty', 'Sub-specialty', 'Doctor', 'Account', 'Sub Account', 'Branch'];
  const ACCOUNT_TYPE = choice('Insurance', 'Corporate', 'Government', 'Self pay'), GEO = choice('Local', 'Regional', 'International');
  table('org_company', 'org_name', 'A legal company of the group.', { org_code: text });
  table('org_regions', 'org_regionname', 'A region where the group works.', { org_company: to('org_company') });
  table('businessunit', 'name', 'A hospital, clinic or shared service centre.', { org_tag: text, org_region: to('org_regions'), org_company: to('org_company'), parentbusinessunitid: to('businessunit') });
  table('hr_departmentsector', 'hr_name', 'A group of departments with the same kind of work.', {});
  table('org_departments', 'org_department', 'A department of the group.', { org_systemtag: text, org_company: to('org_company'), hr_departmentsector: to('hr_departmentsector') });
  table('hr_functioncategory', 'hr_name', 'The kind of work of a function.', {});
  table('hr_function', 'hr_functionname', 'A main area of work inside a department.', { hr_name: text, hr_department: need(to('org_departments')), hr_functioncategoryid: to('hr_functioncategory') });
  table('org_sections', 'org_sectionname', 'A team inside a department.', { hr_department: need(to('org_departments')), hr_function: to('hr_function') });
  table('hr_subsection', 'hr_name', 'A smaller team.', { hr_department: need(to('org_departments')) });
  table('org_positions', 'org_positionname', 'A job in a department.', { hr_department: need(to('org_departments')), hr_jobtype: choice('Clinical', 'Administrative', 'Technical', 'Management') });
  table('svc_specialty', 'crm_title', 'A medical specialty.', { crm_specialtyid: text, crm_arabicname: text, ext_region: choice('North', 'South'), svc_butxt: text, crm_businessunit: to('businessunit') });
  table('svc_subspecialty', 'crm_title', 'A smaller field inside a specialty.', { crm_subspecialtyid: text, crm_arabicsubspecialty: text, crm_specialty: to('svc_specialty') });
  table('svc_doctor', 'crm_title', 'A doctor.', { crm_doctorkey: text, svc_doctornameen: text, ext_exclusiveness: choice('Exclusive', 'Non Exclusive'), crm_specialty: need(to('svc_specialty')), crm_subspecialty: to('svc_subspecialty'), ext_bu: to('businessunit'), tax_hrcode: to('hr_employee') });
  table('crm_accounttype', 'crm_newcolumn', 'A class of accounts.', {});
  table('crm_agent', 'fullname', 'The person who looks after an account.', {});
  table('crm_country', 'crm_name', 'A country.', {});
  table('crm_district', 'crm_name', 'A district.', { crm_country: to('crm_country') });
  const place = { crm_country: to('crm_country'), crm_district: to('crm_district'), crm_detailedaddress: text, crm_agent: to('crm_agent') };
  table('crm_account', 'crm_accountname', 'A company that pays for patients.', { crm_accountcode: text, crm_accounttype: ACCOUNT_TYPE, crm_accountclassification: to('crm_accounttype'), ext_geographical: GEO, ...place });
  table('crm_subaccount', 'crm_subaccountname', 'A plan or contract of an account.', { ext_subaccountkey: text, crm_accounttype: ACCOUNT_TYPE, crm_subaccountclassification: to('crm_accounttype'), crm_account: need(to('crm_account')), ...place });
  table('hr_employee', 'hr_fullname', 'An employee.', { hr_id: text, hr_useremail: text, hr_section: text, hr_subsection: text });
  table('systemuser', 'fullname', 'A user of the app.', { internalemailaddress: text, domainname: text, title: text, jobtitle: text, businessunitid: to('businessunit'), org_department: to('org_departments') });
  table('tax_admins', 'tax_email', 'Who may review requests.', { tax_accessrole: text });
  const look = {}, words = {};
  [['tax_requester', 'systemuser'], ['tax_requestingdepartment', 'org_departments'], ['tax_company', 'org_company'], ['tax_region', 'org_regions'], ['tax_businessunit', 'businessunit'], ['tax_sector', 'hr_departmentsector'], ['tax_department', 'org_departments'], ['tax_function', 'hr_function'], ['tax_functioncategory', 'hr_functioncategory'], ['tax_section', 'org_sections'], ['tax_subsection', 'hr_subsection'], ['tax_specialty', 'svc_specialty'], ['tax_doctor', 'svc_doctor'], ['tax_account', 'crm_account'], ['tax_subaccount', 'crm_subaccount']].forEach(([a, t]) => { look[a] = to(t); });
  ['tax_requestid', 'tax_modificationtype', 'tax_entityname', 'tax_entitycode', 'tax_targetrecordid', 'tax_accountbusinessunits', 'tax_accounttype', 'tax_accountclassification', 'tax_geographical', 'tax_doctorexclusiveness', 'tax_doctorhrcode', 'tax_doctoremail', 'tax_doctorbu', 'tax_doctorsection', 'tax_doctorsubsection', 'tax_jobtype', 'tax_arabicname', 'tax_specialtyregion', 'tax_country', 'tax_district', 'tax_detailedaddress', 'tax_accountagentname', 'tax_subaccountagentname', 'tax_branchagentname'].forEach((a) => { words[a] = text; });
  table('tax_taxonomychangerequest', 'tax_requesttitle', 'A request to add or change something in the taxonomy.', { ...words, ...look, tax_requesttype: choice('Add', 'Modify'), tax_entitytype: choice(...TYPE),
    tax_requeststatus: choice('Pending EA Review', 'Pending BT & HR Review', 'Pending Clinical Governance Review', 'Approved', 'Rejected', 'Pending Final Review'), tax_reviewroute: choice('BT & HR', 'Clinical Governance'),
    tax_implementationstatus: choice('Not Implemented', 'Implemented'), tax_businessjustification: memo, tax_description: memo, tax_reviewercomments: memo, tax_childlinks: memo, tax_supportingdocument: file, tax_effective_from: date, tax_effective_to: date });

  /* ---- 2. Records ---- */
  const add = (t, main, more) => { const r = { [T[t].pk]: guid(), [T[t].main]: main, statecode: 0, statuscode: 1, createdon: '2026-01-05T08:00:00Z', ...(more || {}) }; R[t].push(r); return r[T[t].pk]; };
  const pick = (t, a, label) => { const o = T[t].attrs[a].options.find((x) => x.label === label); return o ? o.value : null; };
  const HOS = add('org_company', 'Bluewater Hospitals', { org_code: 'BWH' }), CLI = add('org_company', 'Bluewater Clinics', { org_code: 'BWC' }), ACA = add('org_company', 'Bluewater Academy', { org_code: 'BWA' });
  const REG = Object.fromEntries([['North', HOS], ['South', HOS], ['Coast', CLI]].map(([n, c]) => [n, add('org_regions', n + ' Region', { org_company: c })]));
  const BU = {};
  [['Harbour Hospital', 'North', HOS], ['Garden Hospital', 'North', HOS], ['Hill Hospital', 'South', HOS], ['Lakeside Hospital', 'South', HOS], ['Marina Clinic', 'Coast', CLI], ['Palm Clinic', 'Coast', CLI], ['City Clinic', 'North', CLI], ['Shared Services Centre', 'North', HOS]].forEach(([n, r, c]) => { BU[n] = add('businessunit', n, { org_tag: 'HR', org_region: REG[r], org_company: c }); });
  const SEC = Object.fromEntries(['Clinical Services', 'Operations', 'Corporate Support', 'Growth'].map((n) => [n, add('hr_departmentsector', n)]));
  const CAT = Object.fromEntries(['Core', 'Supportive', 'Planning', 'Service', 'Compliance', 'Development'].map((n) => [n, add('hr_functioncategory', n)]));
  /* department: [sector, company, {function: [category, [sections]]}, [sub-sections], [positions with their type]] */
  const TREE = {
    'Nursing': ['Clinical Services', HOS, { 'Inpatient Care': ['Core', ['Medical Wards', 'Surgical Wards']], 'Critical Care': ['Core', ['Adult ICU', 'Newborn ICU']] }, ['Night Shift Team', 'Float Team'], ['Head of Nursing|Management', 'Ward Manager|Management', 'Senior Nurse|Clinical', 'Nurse|Clinical', 'Nurse Assistant|Clinical']],
    'Pharmacy': ['Clinical Services', HOS, { 'Clinical Pharmacy': ['Core', ['Ward Pharmacists', 'Medication Review']], 'Medication Supply': ['Service', ['Main Store', 'Outpatient Counter']] }, ['Cold Chain'], ['Pharmacy Manager|Management', 'Clinical Pharmacist|Clinical', 'Pharmacy Technician|Technical']],
    'Quality and Safety': ['Clinical Services', HOS, { 'Accreditation': ['Compliance', ['Standards', 'Internal Audit']], 'Patient Safety': ['Compliance', ['Incident Review']] }, [], ['Quality Manager|Management', 'Quality Officer|Administrative', 'Safety Officer|Administrative']],
    'Patient Experience': ['Operations', HOS, { 'Front Desk': ['Service', ['Reception', 'Admissions']], 'Patient Relations': ['Service', ['Feedback', 'Interpreters']] }, ['Weekend Desk'], ['Experience Manager|Management', 'Receptionist|Administrative', 'Patient Relations Officer|Administrative']],
    'Facilities': ['Operations', HOS, { 'Maintenance': ['Supportive', ['Electrical', 'Mechanical']], 'Housekeeping': ['Supportive', ['Clean Rooms', 'Laundry']] }, ['Medical Gas'], ['Facilities Manager|Management', 'Maintenance Engineer|Technical', 'Housekeeping Supervisor|Administrative']],
    'Supply Chain': ['Operations', HOS, { 'Purchasing': ['Core', ['Medical Items', 'General Items']], 'Warehousing': ['Service', ['Receiving', 'Distribution']] }, [], ['Supply Chain Manager|Management', 'Buyer|Administrative', 'Store Keeper|Administrative']],
    'Finance': ['Corporate Support', HOS, { 'Accounting': ['Core', ['Payables', 'Receivables']], 'Planning and Budget': ['Planning', ['Budget Control']] }, ['Bank Matching'], ['Finance Manager|Management', 'Senior Accountant|Administrative', 'Accountant|Administrative']],
    'Human Resources': ['Corporate Support', HOS, { 'Talent Acquisition': ['Core', ['Central Hiring', 'Clinical Hiring']], 'People Services': ['Service', ['Payroll', 'Employee Files']] }, ['Onboarding Desk'], ['HR Manager|Management', 'Recruiter|Administrative', 'HR Officer|Administrative']],
    'Business Technology': ['Corporate Support', HOS, { 'Data and Analytics': ['Development', ['Reporting', 'Data Platform']], 'Applications': ['Development', ['Clinical Systems', 'Business Apps']], 'Infrastructure': ['Supportive', ['Networks', 'Service Desk']] }, ['Identity and Access', 'Master Data'], ['Technology Manager|Management', 'Data Architect|Technical', 'BI Developer|Technical', 'Power Platform Developer|Technical', 'Support Engineer|Technical']],
    'Marketing': ['Growth', CLI, { 'Digital': ['Development', ['Website', 'Social Media']], 'Events': ['Service', ['Community Days']] }, [], ['Marketing Manager|Management', 'Content Specialist|Administrative']],
    'Business Development': ['Growth', CLI, { 'Contracts': ['Core', ['Insurance Contracts', 'Corporate Contracts']], 'Referrals': ['Service', ['Doctor Referrals']] }, [], ['Development Manager|Management', 'Account Manager|Administrative']],
    'Learning and Development': ['Growth', ACA, { 'Clinical Training': ['Development', ['Simulation Lab']], 'Leadership Programs': ['Development', ['Manager Program']] }, [], ['Training Manager|Management', 'Trainer|Administrative']]
  };
  const DEP = {}, FUN = {}, SCT = {};
  for (const [d, [sector, co, funs, subs, jobs]] of Object.entries(TREE)) {
    DEP[d] = add('org_departments', d, { org_systemtag: 'HR', org_company: co, hr_departmentsector: SEC[sector] });
    for (const [f, [cat, secs]] of Object.entries(funs)) {
      FUN[f] = add('hr_function', f, { hr_name: f, hr_department: DEP[d], hr_functioncategoryid: CAT[cat] });
      secs.forEach((s) => { SCT[s] = add('org_sections', s, { hr_department: DEP[d], hr_function: FUN[f] }); });
    }
    subs.forEach((s) => add('hr_subsection', s, { hr_department: DEP[d] }));
    jobs.forEach((j) => { const [n, k] = j.split('|'); add('org_positions', n, { hr_department: DEP[d], hr_jobtype: pick('org_positions', 'hr_jobtype', k) }); });
  }
  const SPEC = {}, SUB = {}, buNames = Object.keys(BU);
  Object.entries({ 'Cardiology': ['أمراض القلب', { 'Interventional Cardiology': 'قسطرة القلب', 'Heart Rhythm': 'كهرباء القلب', 'Heart Failure': 'هبوط القلب' }], 'Orthopaedics': ['جراحة العظام', { 'Joint Replacement': 'المفاصل الصناعية', 'Sports Injuries': 'إصابات الملاعب', 'Spine Surgery': 'العمود الفقري' }], 'Paediatrics': ['طب الأطفال', { 'Newborn Care': 'حديثي الولادة', 'Child Nutrition': 'تغذية الأطفال' }], 'Obstetrics and Gynaecology': ['النساء والتوليد', { 'High Risk Pregnancy': 'الحمل عالي الخطورة', 'Fertility': 'علاج العقم' }], 'Neurology': ['الأعصاب', { 'Stroke Care': 'السكتة الدماغية', 'Epilepsy': 'الصرع' }], 'General Surgery': ['الجراحة العامة', { 'Laparoscopic Surgery': 'جراحة المناظير', 'Colorectal Surgery': 'جراحة القولون' }], 'Radiology': ['الأشعة', { 'Diagnostic Imaging': 'الأشعة التشخيصية' }], 'Dermatology': ['الجلدية', { 'Skin Laser': 'ليزر الجلد' }] }).forEach(([s, [ar, subs]], i) => {
    SPEC[s] = add('svc_specialty', s, { crm_specialtyid: String(101 + i), crm_arabicname: ar, ext_region: pick('svc_specialty', 'ext_region', i % 3 ? 'North' : 'South'), svc_butxt: buNames[i % 4], crm_businessunit: BU[buNames[i % 4]] });
    Object.entries(subs).forEach(([n, a], k) => { SUB[n] = [add('svc_subspecialty', n, { crm_subspecialtyid: `${101 + i}-${k + 1}`, crm_arabicsubspecialty: a, crm_specialty: SPEC[s] }), s]; });
  });
  const FIRST = ['Sara', 'Omar', 'Mona', 'Karim', 'Dina', 'Tarek', 'Laila', 'Hany', 'Rana', 'Adam', 'Nadia', 'Sami', 'Salma', 'Fadi', 'Yara', 'Ziad', 'Huda', 'Marwan'], LAST = ['Fathy', 'Helmy', 'Lotfy', 'Rashed', 'Sabry', 'Nasser', 'Kamel', 'Selim', 'Farouk'];
  const mail = (n) => n.toLowerCase().replace(/ /g, '.') + '@bluewater.example', EMP = {}, SUBS = Object.entries(SUB);
  FIRST.forEach((f, i) => { const n = `${f} ${LAST[(i * 4 + 2) % 9]}`; EMP[n] = add('hr_employee', n, { hr_id: String(20410 + i * 7), hr_useremail: mail(n), hr_section: i % 2 ? 'Medical Wards' : 'Surgical Wards', hr_subsection: i % 3 ? '' : 'Night Shift Team' }); });
  Object.keys(EMP).slice(0, 15).forEach((n, i) => { const [k, [sid, sp]] = SUBS[i % SUBS.length]; add('svc_doctor', 'Dr. ' + n, { crm_doctorkey: 'DOC-' + String(i + 1).padStart(3, '0'), svc_doctornameen: 'Dr. ' + n, ext_exclusiveness: pick('svc_doctor', 'ext_exclusiveness', i % 3 ? 'Exclusive' : 'Non Exclusive'), crm_specialty: SPEC[sp], crm_subspecialty: sid, ext_bu: BU[buNames[i % 7]], tax_hrcode: EMP[n] }); });
  const CLASS = Object.fromEntries(['Class A', 'Class B', 'Class C'].map((n) => [n, add('crm_accounttype', n)])), AGENT = ['Nour Adel', 'Hany Samir', 'Mai Tamer'].map((n) => add('crm_agent', n));
  const LAND = add('crm_country', 'Home Country'), DIST = ['Harbour District', 'Garden District', 'Hill District'].map((n) => add('crm_district', n, { crm_country: LAND }));
  const ACC = {};
  [['Safe Life Insurance', 'Insurance', 'Class A', 'Local', ['Gold Plan', 'Silver Plan', 'Family Plan']], ['Care Plus Insurance', 'Insurance', 'Class A', 'Regional', ['Staff Plan', 'Retired Members']], ['Delta Medical Fund', 'Government', 'Class B', 'Local', ['North Office', 'South Office']], ['Blue Shield Partners', 'Insurance', 'Class B', 'International', ['Travel Cover', 'Executive Cover']], ['Orion Energy', 'Corporate', 'Class A', 'International', ['Head Office Staff', 'Field Staff']], ['Metro Transport', 'Corporate', 'Class C', 'Local', ['Drivers', 'Office Staff']], ['Sunrise Schools', 'Corporate', 'Class C', 'Local', ['Teachers']], ['Self Pay Patients', 'Self pay', 'Class C', 'Local', ['Walk in']]].forEach(([n, type, cls, geo, subs], i) => {
    const at = { crm_country: LAND, crm_district: DIST[i % 3], crm_detailedaddress: `Building ${10 + i}, Main Street`, crm_agent: AGENT[i % 3] };
    ACC[n] = add('crm_account', n, { crm_accountcode: 'ACC-' + (1001 + i), crm_accounttype: pick('crm_account', 'crm_accounttype', type), crm_accountclassification: CLASS[cls], ext_geographical: pick('crm_account', 'ext_geographical', geo), ...at });
    subs.forEach((s, k) => add('crm_subaccount', `${n.split(' ').slice(0, 2).join(' ')} - ${s}`, { ext_subaccountkey: `ACC-${1001 + i}-${k + 1}`, crm_accounttype: pick('crm_subaccount', 'crm_accounttype', type), crm_subaccountclassification: CLASS[cls], crm_account: ACC[n], ...at }));
  });
  const USER = {};
  [['Lina Farouk', 'Data Architect', 'Business Technology'], ['Omar Lotfy', 'HR Manager', 'Human Resources'], ['Dina Rashed', 'Quality Manager', 'Quality and Safety'], ['Karim Nasser', 'Finance Manager', 'Finance'], ['Rana Selim', 'Account Manager', 'Business Development']].forEach(([n, j, d]) => { USER[n] = add('systemuser', n, { internalemailaddress: mail(n), domainname: mail(n), title: j, jobtitle: j, businessunitid: BU['Shared Services Centre'], org_department: DEP[d] }); });
  /* The visitor signs in as Lina, who may review every step. */
  const ME = USER['Lina Farouk'];
  add('tax_admins', mail('Lina Farouk'), { tax_accessrole: '100000000,100000001,100000002,100000003' });
  add('tax_admins', mail('Omar Lotfy'), { tax_accessrole: '100000001' });
  add('tax_admins', mail('Dina Rashed'), { tax_accessrole: '100000002' });

  const RQ = 'tax_taxonomychangerequest'; let no = 0;
  const DPT = { 'Lina Farouk': 'Business Technology', 'Omar Lotfy': 'Human Resources', 'Dina Rashed': 'Quality and Safety', 'Karim Nasser': 'Finance', 'Rana Selim': 'Business Development' };
  function ask(day, who, kind, type, name, status, more) {
    const v = (a, l) => pick(RQ, a, l), done = status === 'Approved';
    add(RQ, kind === 'Add' ? `Add ${type}: ${name}` : name, { tax_requestid: 'TCR-2026-' + String(++no).padStart(3, '0'), createdon: `2026-${day}T09:${String(10 + no).padStart(2, '0')}:00Z`, createdby: USER[who], tax_requester: USER[who], tax_requestingdepartment: DEP[DPT[who]], tax_requesttype: v('tax_requesttype', kind), tax_entitytype: v('tax_entitytype', type), tax_requeststatus: v('tax_requeststatus', status), tax_implementationstatus: v('tax_implementationstatus', done ? 'Implemented' : 'Not Implemented'), ...(kind === 'Add' ? { tax_entityname: name, tax_entitycode: name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) + '-001' } : {}), ...more });
  }
  const route = (l) => ({ tax_reviewroute: pick(RQ, 'tax_reviewroute', l) }), node = (t, n) => { const r = R[t].find((x) => x[T[t].main] === n); return { tax_targetrecordid: r[T[t].pk] }; };
  ask('10-05', 'Omar Lotfy', 'Add', 'Position', 'HR Officer', 'Approved', { tax_department: DEP['Human Resources'], tax_jobtype: 'Administrative', tax_description: 'One HR officer for each hospital.', tax_reviewercomments: 'Clear need. Approved by Enterprise Architecture.' });
  ask('10-08', 'Dina Rashed', 'Add', 'Section', 'Incident Review', 'Approved', { tax_department: DEP['Quality and Safety'], tax_function: FUN['Patient Safety'], tax_description: 'A team that reads every incident report.', ...route('Clinical Governance') });
  ask('10-14', 'Rana Selim', 'Add', 'Sub Account', 'Orion Energy - Field Staff', 'Approved', { tax_account: ACC['Orion Energy'], tax_accounttype: 'Corporate', tax_description: 'Field staff have their own contract.' });
  ask('10-20', 'Karim Nasser', 'Add', 'Department', 'Finance Two', 'Rejected', { tax_company: HOS, tax_sector: SEC['Corporate Support'], tax_description: 'A second finance department.', tax_reviewercomments: 'The Finance department already covers this work. Please ask for a section instead.' });
  ask('11-03', 'Dina Rashed', 'Add', 'Sub-specialty', 'Heart Failure', 'Approved', { tax_specialty: SPEC.Cardiology, tax_arabicname: 'هبوط القلب', tax_description: 'New clinic at Harbour Hospital.', ...route('Clinical Governance') });
  ask('11-11', 'Omar Lotfy', 'Modify', 'Section', 'Modify Section: Central Hiring', 'Approved', { ...node('org_sections', 'Central Hiring'), tax_modificationtype: 'Name Change', tax_entityname: 'Central Hiring', tax_businessjustification: 'The team now hires for all hospitals.', tax_description: 'Existing record: Central Hiring' });
  ask('11-19', 'Rana Selim', 'Add', 'Account', 'Healthy Schools Trust', 'Rejected', { tax_accounttype: 'Corporate', tax_accountclassification: 'Class C', tax_description: 'New school group.', tax_reviewercomments: 'This account is already in the list with the name Sunrise Schools.' });
  ask('12-01', 'Karim Nasser', 'Add', 'Section', 'Cost Control', 'Pending BT & HR Review', { tax_department: DEP.Finance, tax_function: FUN['Planning and Budget'], tax_description: 'A small team that follows the cost of each hospital.', ...route('BT & HR'), tax_reviewercomments: 'Sent to BT & HR to check the team size.' });
  ask('12-07', 'Dina Rashed', 'Add', 'Specialty', 'Sleep Medicine', 'Pending Clinical Governance Review', { tax_arabicname: 'طب النوم', tax_specialtyregion: 'North', tax_accountbusinessunits: 'Garden Hospital', tax_description: 'A new clinic opens in March.', ...route('Clinical Governance') });
  ask('12-10', 'Omar Lotfy', 'Add', 'Position', 'Data Steward', 'Pending Final Review', { tax_department: DEP['Business Technology'], tax_jobtype: 'Technical', tax_description: 'Owns the quality of the master lists.', ...route('BT & HR'), tax_reviewercomments: 'BT & HR agree with the new position.' });
  ask('12-15', 'Rana Selim', 'Add', 'Account', 'Green Valley Farms', 'Pending EA Review', { tax_accounttype: 'Corporate', tax_accountclassification: 'Class B', tax_geographical: 'Local', tax_accountbusinessunits: 'Hill Hospital', tax_description: 'New contract for 400 workers.' });
  ask('12-18', 'Dina Rashed', 'Modify', 'Department', 'Modify Department: Patient Experience', 'Pending EA Review', { ...node('org_departments', 'Patient Experience'), tax_modificationtype: 'Name Change', tax_entityname: 'Patient Care and Experience', tax_businessjustification: 'The department also looks after family support.', tax_description: 'Existing record: Patient Experience' });
  ask('12-21', 'Lina Farouk', 'Add', 'Section', 'Data Governance', 'Pending EA Review', { tax_department: DEP['Business Technology'], tax_function: FUN['Data and Analytics'], tax_description: 'A team that owns names, codes and rules of the data.' });

  /* ---- 3. The same answers a real Dataverse gives ---- */
  const lookupOf = (t, a) => T[t].attrs[a] && T[t].attrs[a].type === 'Lookup';
  function out(t, r) {
    const o = { '@odata.etag': 'W/"' + (r._v || 1) + '"' };
    for (const [a, d] of Object.entries(T[t].attrs)) {
      const v = r[a];
      if (d.type === 'File') { if (r[a + '_name']) { o[a] = r[T[t].pk]; o[a + '_name'] = r[a + '_name']; } continue; }
      if (d.type === 'Lookup') { o['_' + a + '_value'] = v || null; if (v) { const p = R[d.target].find((x) => same(x[T[d.target].pk], v)); if (p) o['_' + a + '_value' + FV] = p[T[d.target].main]; } continue; }
      o[a] = v === undefined ? null : v;
      if (d.options && v != null) { const c = d.options.find((x) => x.value === Number(v)); if (c) o[a + FV] = c.label; }
    }
    if (r.createdby) { const u = R.systemuser.find((x) => same(x.systemuserid, r.createdby)); o._createdby_value = r.createdby; if (u) o['_createdby_value' + FV] = u.fullname; }
    return o;
  }
  function test(row, f) {
    f = f.trim();
    const or = f.split(/ or /i); if (or.length > 1) return or.some((x) => test(row, x));
    const and = f.split(/ and /i); if (and.length > 1) return and.every((x) => test(row, x));
    f = f.replace(/^\(|\)$/g, '');
    const has = f.match(/^(contains|startswith)\((\w+),\s*'(.*)'$/i) || f.match(/^(contains|startswith)\((\w+),\s*'(.*)'\)$/i);
    if (has) { const v = String(row[has[2]] || '').toLowerCase(), q = has[3].replace(/''/g, "'").toLowerCase(); return has[1].toLowerCase() === 'contains' ? v.includes(q) : v.startsWith(q); }
    const m = f.match(/^([\w/]+) (eq|ne) (.+)$/i); if (!m) return true;
    const v = row[m[1]], q = m[3].trim().replace(/^'|'$/g, '').replace(/''/g, "'"), eq = q === 'null' ? v == null || v === '' : same(v, q);
    return m[2].toLowerCase() === 'eq' ? eq : !eq;
  }
  function many(t, query) {
    if (!R[t]) throw Object.assign(new Error('Table not found: ' + t), { status: 404 });
    const p = new URLSearchParams(String(query || '').replace(/^\?/, '').replace(/\+/g, '%2B')); let rows = R[t].map((r) => out(t, r));
    if (p.get('$filter')) rows = rows.filter((r) => test(r, p.get('$filter')));
    if (p.get('$orderby')) { const [k, d] = p.get('$orderby').split(',')[0].split(' '); rows.sort((a, b) => String(a[k] || '').localeCompare(String(b[k] || '')) * (d === 'desc' ? -1 : 1)); }
    return p.get('$top') ? rows.slice(0, Number(p.get('$top'))) : rows;
  }
  const row = (t, id) => { const r = (R[t] || []).find((x) => same(x[T[t].pk], id)); if (!r) throw Object.assign(new Error('Record not found'), { status: 404 }); return r; };
  function put(t, r, data) {
    for (const [k, v] of Object.entries(data)) {
      const b = k.match(/^(.+)@odata\.bind$/); if (!b) { r[k] = v; continue; }
      const a = Object.keys(T[t].attrs).find((x) => x.toLowerCase() === b[1].toLowerCase()), id = v && String(v).match(/\(([^)]+)\)/); r[a || b[1]] = id ? id[1] : null;
    }
    r._v = (r._v || 1) + 1; return r;
  }
  function create(t, data) {
    if (!R[t]) throw Object.assign(new Error('Table not found: ' + t), { status: 404 });
    const r = put(t, { [T[t].pk]: guid(), statecode: 0, statuscode: 1, createdon: new Date().toISOString(), createdby: ME }, data);
    if (t === RQ && !r.tax_requestid) r.tax_requestid = 'TCR-2026-' + String(++no).padStart(3, '0');
    if (t === 'org_departments' || t === 'businessunit') r[t === 'businessunit' ? 'org_tag' : 'org_systemtag'] = 'HR';
    R[t].push(r); return r[T[t].pk];
  }
  const label = (s) => ({ UserLocalizedLabel: { Label: s }, LocalizedLabels: [{ Label: s }] });
  function meta(t) {
    const d = T[t]; if (!d) return null;
    const own = Object.entries(d.attrs);
    return { LogicalName: t, PrimaryIdAttribute: d.pk, PrimaryNameAttribute: d.main, EntitySetName: d.set, Description: label(d.label),
      Attributes: own.map(([n, a]) => ({ LogicalName: n, AttributeType: a.type, IsValidForCreate: !a.pk, IsCustomAttribute: !/^(status|state|created)/.test(n), AttributeOf: null, RequiredLevel: { Value: a.required ? 'ApplicationRequired' : 'None' } })),
      ManyToOneRelationships: own.filter(([, a]) => a.target).map(([n, a]) => ({ ReferencingAttribute: n, ReferencedEntity: a.target, SchemaName: `${t}_${n}`, ReferencingEntityNavigationPropertyName: n })) };
  }
  const json = (body, status, head) => new Response(body == null ? null : JSON.stringify(body), { status: status || (body == null ? 204 : 200), headers: { 'Content-Type': 'application/json', ...(head || {}) } });
  async function answer(url, opt) {
    const path = decodeURIComponent(url.split('/api/data/v9.2/')[1]), way = ((opt && opt.method) || 'GET').toUpperCase(); let m;
    if ((m = path.match(/^EntityDefinitions\(LogicalName='([^']+)'\)(.*)$/))) {
      const d = meta(m[1]), rest = m[2]; if (!d) return json({ error: { message: 'Table not found' } }, 404);
      const a = rest.match(/^\/Attributes\(LogicalName='([^']+)'\)\/Microsoft\.Dynamics\.CRM\.(\w+)/);
      if (a) {
        const c = T[m[1]].attrs[a[1]], ok = c && (a[2].startsWith('Picklist') ? c.options : a[2].startsWith('Memo') ? c.type === 'Memo' : c.type === 'String');
        if (!ok) return json({ error: { message: 'Column not found' } }, 404);
        return json(c.options ? { OptionSet: { Options: c.options.map((o) => ({ Value: o.value, Label: label(o.label) })) } } : { MaxLength: c.type === 'Memo' ? 4000 : 200 });
      }
      if (rest.startsWith('/Attributes')) return json({ value: d.Attributes });
      if (rest.startsWith('/ManyToOneRelationships')) return json({ value: d.ManyToOneRelationships });
      return json(d);
    }
    if ((m = path.match(/^(\w+)(?:\(([^)]+)\))?(?:\/([\w$/]+))?(\?.*)?$/))) {
      const t = Object.keys(T).find((x) => T[x].set === m[1]); if (!t) return json({ error: { message: 'Not found: ' + m[1] } }, 404);
      try {
        if (!m[2]) { if (way === 'POST') { const id = create(t, JSON.parse(opt.body)); return json(null, 204, { 'OData-EntityId': `${m[1]}(${id})` }); } return json({ value: many(t, m[4]) }); }
        const r = row(t, m[2]);
        if (m[3]) {
          const a = m[3].split('/')[0];
          if (way === 'PATCH' || way === 'PUT') { const h = new Headers(opt.headers); r[a + '_name'] = decodeURIComponent(h.get('x-ms-file-name') || 'document'); r._file = opt.body; return json(null, 204); }
          if (!r._file) return json({ error: { message: 'No file' } }, 404);
          return new Response(r._file, { status: 200, headers: { 'x-ms-file-name': encodeURIComponent(r[a + '_name']) } });
        }
        if (way === 'PATCH') { put(t, r, JSON.parse(opt.body)); return json(null, 204); }
        if (way === 'DELETE') { R[t].splice(R[t].indexOf(r), 1); return json(null, 204); }
        return json(out(t, r));
      } catch (e) { return json({ error: { message: e.message } }, e.status || 400); }
    }
    return json({ error: { message: 'Not found' } }, 404);
  }
  const real = window.fetch.bind(window), soon = () => new Promise((r) => setTimeout(r, 15));
  window.fetch = async (u, opt) => { const s = String((u && u.url) || u); if (!s.includes('/api/data/v9.2/')) return real(u, opt); await soon(); const a = await answer(s, opt); if (!a.ok) window.DEMO.missing.push(`${a.status} ${s.split('/api/data/v9.2/')[1]}`); return a; };
  const full = (o) => { if (o._businessunitid_value) o.businessunitid = { name: o['_businessunitid_value' + FV] }; return o; };
  window.Xrm = {
    WebApi: {
      async retrieveMultipleRecords(t, q) { await soon(); return { entities: many(t, q), nextLink: null }; },
      async retrieveRecord(t, id) { await soon(); return full(out(t, row(t, id))); },
      async createRecord(t, data) { await soon(); return { id: create(t, data), entityType: t }; },
      async updateRecord(t, id, data) { await soon(); put(t, row(t, id), data); return { id, entityType: t }; },
      async deleteRecord(t, id) { await soon(); R[t].splice(R[t].indexOf(row(t, id)), 1); return { id, entityType: t }; }
    },
    Utility: { getGlobalContext: () => ({ getClientUrl: () => location.origin === 'null' ? 'https://demo.example' : location.origin, userSettings: { userId: '{' + ME + '}', userName: 'Lina Farouk' } }) },
    Navigation: { async openConfirmDialog(o) { return { confirmed: window.confirm(o.text) }; } }
  };
  window.DEMO = { tables: T, rows: R, missing: [] };
})();
