/* ══════════════════════════════════════════════════════════════
   PRE-DEPARTURE / PRE-TOW SAFETY CHECKLIST
══════════════════════════════════════════════════════════════ */
var DEFAULT_CHECKLIST_TEMPLATES = [
  { id:'tpl-predep', name:'Pre-Departure Tugboat Checklist', type:'pre-departure', items:[
    'Engine room ready — all machinery operational and logged',
    'Towing equipment inspected (towline, shackles, pennant, bollard)',
    'Navigation lights tested and operational (port, starboard, masthead, stern)',
    'VHF radio on Ch.16 and working channel confirmed',
    'Life-saving equipment checked (lifejackets, lifebuoys, EPIRB, flares)',
    'Fire fighting equipment checked (extinguishers, hose, foam)',
    'Crew briefed on towing operation and emergency procedures',
    'Towing plan reviewed and approved (IRS-approved)',
    'Weather forecast obtained — sea state and visibility acceptable',
    'Port clearance obtained and departure logged with agent',
    'VTMS intimation sent and acknowledged',
    'All crew on board and mustered — minimum safe manning met',
    'First Aid kit checked and complete',
    'Fuel (HSD) level adequate for voyage',
    'Fresh water sufficient for voyage duration',
    'Log book up to date and signed by Master',
  ]},
  { id:'tpl-pretow', name:'Pre-Tow Safety Checklist (Barge Connection)', type:'pre-tow', items:[
    'Barge surveyed and seaworthy — IRS certificate valid',
    'Towing plan IRS-approved and on board',
    'Barge Registry Certificate, Insurance, and all docs checked',
    'Spuds lowered flat and secured as per towing plan',
    'Towline connected and towing gear rigged — length as per plan',
    'Riding crew / barge person on board with comms to tug',
    'VHF contact established with barge/riding crew',
    'Free board and stability of barge acceptable',
    'Hatches and openings on barge watertight and secured',
    'Navigation lights on barge operational',
    'Emergency towing gear on barge rigged and accessible',
    'Towing bridle / pennant inspected — no wear or damage',
    'Shackle pins moused (seized) — all connections secure',
    'Tow commenced — position and time logged in ORB',
  ]},
  { id:'tpl-portentry', name:'Port Entry Safety Checklist', type:'port-entry', items:[
    'VTMS intimation sent and acknowledgement received',
    'Port clearance / VTS approval obtained',
    'Pilot booked and ETA confirmed',
    'Moorings, fenders and heaving lines ready',
    'Anchor ready for emergency letting go',
    'Engine room on immediate notice',
    'Speed reduced to port limit',
    'All hands briefed on berthing procedure',
    'Port dues and agency arranged',
    'Log book entry made — arrival time noted',
  ]}
];

function seedChecklistTemplates() {
  DB.checklistTemplates = DB.checklistTemplates || [];
  DEFAULT_CHECKLIST_TEMPLATES.forEach(function(tpl) {
    if (!DB.checklistTemplates.find(function(t){ return t.id === tpl.id; })) {
      DB.checklistTemplates.push(tpl);
    }
  });
  saveDB();
}

function renderChecklist() {
  var el = document.getElementById('checklist-content'); if (!el) return;
  var nb = document.getElementById('nb-checklist');
  if (nb) nb.textContent = (DB.checklistRecords||[]).length;
  seedChecklistTemplates();
  var tpls = DB.checklistTemplates || [];
  var records = DB.checklistRecords || [];
  var tplHtml = '<div style="margin-bottom:16px"><div style="font-size:10px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.7px;margin-bottom:8px;border-left:3px solid var(--accent);padding-left:8px">Available Templates</div><div style="display:flex;gap:8px;flex-wrap:wrap">' +
    tpls.map(function(t) {
      return '<button class="btn btn-outline" onclick="openChecklistRun(\''+t.id+'\')" style="font-size:11px">'+
        (t.type==='pre-departure'?'🚢':t.type==='pre-tow'?'⛓':t.type==='port-entry'?'⚓':'📋')+' '+t.name+'</button>';
    }).join('') + '</div></div>';
  if (!records.length) {
    el.innerHTML = tplHtml + '<div class="empty">No completed checklists yet. Start a checklist to create a signed record.</div>';
    return;
  }
  el.innerHTML = tplHtml + '<div style="font-size:10px;font-weight:700;color:var(--t2);text-transform:uppercase;letter-spacing:.7px;margin-bottom:8px">Completed Records</div>' +
    '<div class="data-card"><table><thead><tr><th>Date</th><th>Vessel</th><th>Checklist</th><th>Master</th><th>Score</th><th>Status</th><th>By</th></tr></thead><tbody>' +
    records.slice().reverse().map(function(r) {
      var total = r.items.length;
      var ok = r.items.filter(function(i){ return i.checked; }).length;
      var pct = Math.round(ok/total*100);
      var sc = pct===100?'chip-ok':pct>=80?'chip-warn':'chip-err';
      return '<tr><td style="font-family:var(--fm);font-size:10px">'+r.date+'</td><td><strong>'+vname(r.vessel)+'</strong></td><td style="font-size:10px">'+r.templateName+'</td><td style="font-size:10px">'+r.master+'</td><td><span class="chip '+sc+'" style="font-size:9px">'+ok+'/'+total+' ('+pct+'%)</span></td><td><span class="chip '+(pct===100?'chip-ok':'chip-err')+'" style="font-size:9px">'+(pct===100?'✅ Complete':'⚠ Incomplete')+'</span></td><td style="font-size:9px;color:var(--t3)">'+r._by+'</td></tr>';
    }).join('') + '</tbody></table></div>';
}

function openChecklistRun(tplId) {
  var tpl = (DB.checklistTemplates||[]).find(function(t){ return t.id === tplId; });
  if (!tpl) return;
  document.getElementById('checklist-run-title').textContent = tpl.name;
  document.getElementById('checklist-run-tpl-id').value = tplId;
  document.getElementById('chk-date').value = today();
  var itemsEl = document.getElementById('checklist-run-items');
  itemsEl.innerHTML = tpl.items.map(function(item, i) {
    return '<label style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;background:var(--bg2);border:1px solid var(--b2);border-radius:8px;cursor:pointer;transition:background .1s" onmouseover="this.style.background=\'var(--s3)\'" onmouseout="this.style.background=\'var(--bg2)\'">' +
      '<input type="checkbox" id="chk-item-'+i+'" style="accent-color:var(--ok);width:16px;height:16px;flex-shrink:0;margin-top:1px"/>' +
      '<span style="font-size:11px;color:var(--t1)">' + item + '</span>' +
      '</label>';
  }).join('');
  _doOpenModal('m-checklist-run');
}

function openNewChecklist() {
  var tpls = DB.checklistTemplates || [];
  seedChecklistTemplates();
  if (!(DB.checklistTemplates||[]).length) { uiAlert('No templates available. Please create a template first.'); return; }
  openModal('m-checklist-template');
}

function submitChecklist() {
  var tplId  = document.getElementById('checklist-run-tpl-id').value;
  var vessel = val('chk-vessel'); if (!vessel) { uiAlert('Select vessel'); return; }
  var master = val('chk-master').trim(); if (!master) { uiAlert('Enter master name'); return; }
  var tpl    = (DB.checklistTemplates||[]).find(function(t){ return t.id === tplId; });
  if (!tpl) return;
  var items = tpl.items.map(function(item, i) {
    var cb = document.getElementById('chk-item-'+i);
    return { text:item, checked: cb ? cb.checked : false };
  });
  DB.checklistRecords = DB.checklistRecords || [];
  DB.checklistRecords.push(meta({ id:uid(), templateId:tplId, templateName:tpl.name, vessel, master,
    date:val('chk-date')||today(), remarks:val('chk-remarks'), items }));
  saveDB(); closeModal('m-checklist-run'); renderChecklist();
  var ok = items.filter(function(i){ return i.checked; }).length;
  audit('Checklist completed: '+tpl.name+' — '+vname(vessel)+' ('+ok+'/'+items.length+')', ok===items.length?'var(--ok)':'var(--warn)');
  toast('Checklist signed and saved ('+ok+'/'+items.length+' items)');
  clearFields(['chk-master','chk-remarks']);
}

function saveChecklistTemplate() {
  var name = val('ct-name').trim(); if (!name) { uiAlert('Enter template name'); return; }
  var raw  = val('ct-items');
  var items = raw.split('\n').map(function(l){ return l.trim(); }).filter(Boolean);
  if (!items.length) { uiAlert('Add at least one checklist item'); return; }
  DB.checklistTemplates = DB.checklistTemplates || [];
  DB.checklistTemplates.push({ id:uid(), name, type:val('ct-type'), items });
  saveDB(); closeModal('m-checklist-template'); renderChecklist();
  audit('Checklist template created: '+name, 'var(--accent)');
  toast('Template saved: '+name);
  clearFields(['ct-name','ct-items']);
}

/* ══════════════════════════════════════════════════════════════
   CREW CONTRACT GENERATOR
══════════════════════════════════════════════════════════════ */
var DEFAULT_CONTRACT_TEMPLATE = {
  title: 'Crew Service Agreement',
  body: `CREW SERVICE AGREEMENT

Ref: {{DOC_NUMBER}}
Date: {{DATE}}

This Crew Service Agreement ("Agreement") is made between:

EMPLOYER:
M/s. {{COMPANY}}
{{ADDRESS}}
(hereinafter referred to as "the Company")

AND

CREW MEMBER:
Name   : {{NAME}}
Age    : {{AGE}} years
Rank   : {{RANK}}
Crew No: {{CREWNO}}
INDOS  : {{INDOS}}
CDC No.: {{CDC}}

(hereinafter referred to as "the Crew Member")

TERMS OF ENGAGEMENT:
1. VESSEL:       {{VESSEL}}
2. JOINING DATE: {{JOINING_DATE}}
3. SALARY:       Rs. {{SALARY}}/- per month (Rupees {{SALARY_WORDS}} Only)
4. DURATION:     This Agreement shall remain in force until terminated by either party giving 30 days' written notice, or as per mutual agreement.

DUTIES AND RESPONSIBILITIES:
The Crew Member agrees to perform all duties assigned to the rank of {{RANK}} in accordance with:
a) STCW Convention requirements
b) SOLAS requirements
c) Company's Safety Management System (SMS)
d) Master's lawful orders at all times while on board

CONDUCT AND DISCIPLINE:
The Crew Member shall:
a) Maintain discipline and professional conduct at all times
b) Refrain from consumption of alcohol or drugs while on duty or on board
c) Comply with all statutory requirements and port regulations
d) Report any unsafe condition, near-miss or incident immediately

PAYMENT:
a) Salary shall be paid on the last working day of each month
b) Deductions: PF, ESIC and any statutory deductions as applicable
c) Advance payment, if any, to be adjusted from monthly salary

LEAVE ENTITLEMENT:
a) Annual Leave: 30 days per year (pro-rata)
b) Medical Leave: As per company policy and statutory requirements
c) Emergency Leave: Subject to operational requirements and Management approval

DOCUMENTS:
The Crew Member confirms that all documents provided (CDC, INDOS, Medical, STCW) are valid and genuine.

TERMINATION:
Either party may terminate this Agreement by giving 30 days' written notice. The Company reserves the right to terminate immediately in case of gross misconduct, breach of safety regulations, or as required for operational reasons.

GOVERNING LAW:
This Agreement shall be governed by the laws of the Republic of India and the provisions of the Merchant Shipping Act, 1958.

I, the undersigned Crew Member, confirm that I have read, understood and agree to the above terms and conditions.


CREW MEMBER:                           FOR THE COMPANY:

Name:  {{NAME}}                        Authorised Signatory
Rank:  {{RANK}}                        M/s. {{COMPANY}}
Date:  {{DATE}}                        Date: {{DATE}}
Sign:  ___________________             Sign: ___________________

Witness: _____________________         Witness: _____________________`
};

function seedContractTemplate() {
  DB.contractTemplates = DB.contractTemplates || [];
  if (!DB.contractTemplates.length) {
    DB.contractTemplates.push(Object.assign({ id:'tpl-default' }, DEFAULT_CONTRACT_TEMPLATE));
    saveDB();
  }
}

function openNewContract() {
  seedContractTemplate();
  var sel = document.getElementById('nc-crew');
  if (sel) {
    sel.innerHTML = '<option value="">— Select crew —</option>' +
      (DB.crew||[]).map(function(c,i){ return '<option value="'+i+'">'+c.name+' — '+c.role+'</option>'; }).join('');
  }
  var vsel = document.getElementById('nc-vessel');
  if (vsel) {
    vsel.innerHTML = '<option value="">— Select vessel —</option>' +
      (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
  }
  document.getElementById('nc-joining').value = today();
  var co = DB.companies && DB.companies.length ? DB.companies[0].name : 'ACE Marine';
  _doOpenModal('m-contract-new');
}

function prefillContractCrew(idx) {
  var m = DB.crew[parseInt(idx)];
  if (!m) return;
  document.getElementById('nc-name').value    = m.name || '';
  document.getElementById('nc-rank').value    = m.role || '';
  document.getElementById('nc-crewno').value  = m.crewno || '';
  document.getElementById('nc-indos').value   = m.indos || '';
  document.getElementById('nc-cdc').value     = m.cdc || '';
  document.getElementById('nc-salary').value  = m.sal || '';
  if (m.vessel) {
    var vsel = document.getElementById('nc-vessel');
    if (vsel) vsel.value = m.vessel;
  }
  // Calculate age from DOB
  if (m.dob) {
    var age = Math.floor((new Date() - new Date(m.dob)) / (365.25*24*3600*1000));
    document.getElementById('nc-age').value = age;
  }
}

function buildContractText(data) {
  seedContractTemplate();
  var tpl = DB.contractTemplates[0];
  var body = tpl.body;
  var co = DB.companies && DB.companies.length ? DB.companies[0] : { name:'ACE Marine', address:'Jamnagar, Gujarat' };
  var salNum = parseInt(data.salary) || 0;
  // Simple number to words (for Indian system)
  function numToWords(n) {
    var a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
    var b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
    if (n===0) return 'Zero';
    if (n<20) return a[n];
    if (n<100) return b[Math.floor(n/10)]+(n%10?' '+a[n%10]:'');
    if (n<1000) return a[Math.floor(n/100)]+' Hundred'+(n%100?' '+numToWords(n%100):'');
    if (n<100000) return numToWords(Math.floor(n/1000))+' Thousand'+(n%1000?' '+numToWords(n%1000):'');
    if (n<10000000) return numToWords(Math.floor(n/100000))+' Lakh'+(n%100000?' '+numToWords(n%100000):'');
    return numToWords(Math.floor(n/10000000))+' Crore'+(n%10000000?' '+numToWords(n%10000000):'');
  }
  var replacements = {
    '{{NAME}}':data.name,'{{AGE}}':data.age,'{{RANK}}':data.rank,
    '{{CREWNO}}':data.crewno,'{{INDOS}}':data.indos,'{{CDC}}':data.cdc,
    '{{VESSEL}}':data.vessel,'{{JOINING_DATE}}':fmtDate(data.joining),
    '{{SALARY}}':fmt(salNum),'{{SALARY_WORDS}}':numToWords(salNum),
    '{{COMPANY}}':co.name,'{{ADDRESS}}':co.address||'',
    '{{DATE}}':fmtDate(today()),'{{DOC_NUMBER}}':data.docno||('ACE/CTR/'+new Date().getFullYear()+'/'+String((DB.crewContracts||[]).length+1).padStart(3,'0'))
  };
  Object.keys(replacements).forEach(function(k){ body = body.split(k).join(replacements[k]||'—'); });
  return { title: tpl.title, body };
}

function previewContract() {
  var d = gatherContractData(); if (!d) return;
  var result = buildContractText(d);
  document.getElementById('contract-preview-body').textContent = result.body;
  _doOpenModal('m-contract-preview');
}

function gatherContractData() {
  var name  = val('nc-name').trim();  if (!name)  { uiAlert('Select or enter crew name'); return null; }
  var rank  = val('nc-rank').trim();  if (!rank)  { uiAlert('Enter rank/role'); return null; }
  var crewno= val('nc-crewno').trim(); if (!crewno){ uiAlert('Enter crew number'); return null; }
  return { name, age:val('nc-age'), rank, crewno, indos:val('nc-indos'), cdc:val('nc-cdc'),
    vessel:vname(val('nc-vessel')), joining:val('nc-joining'), salary:val('nc-salary'),
    docno:val('nc-docno'), vesselId:val('nc-vessel') };
}

function generateContract() {
  var d = gatherContractData(); if (!d) return;
  var result = buildContractText(d);
  DB.crewContracts = DB.crewContracts || [];
  var contract = meta({ id:uid(), crewName:d.name, rank:d.rank, crewno:d.crewno,
    vessel:d.vesselId, joining:d.joining, salary:d.salary, docno:d.docno,
    title:result.title, body:result.body, status:'Active', generated:today() });
  DB.crewContracts.push(contract);
  saveDB();
  closeModal('m-contract-preview'); closeModal('m-contract-new');
  renderContracts();
  audit('Contract generated: '+d.name+' ('+d.rank+') — '+d.docno, 'var(--ok)');
  toast('Contract generated and saved');
}

function printContractPreview() {
  var body = document.getElementById('contract-preview-body').textContent;
  var w = window.open('','_blank');
  w.document.write('<html><head><title>TugWatch — Marine Fleet Operations OS</title><style>body{font-family:Georgia,serif;font-size:13px;line-height:1.8;padding:40px;max-width:750px;margin:auto;white-space:pre-wrap}@media print{body{padding:20px}}</style></head><body>'+body+'</body></html>');
  w.document.close(); w.print();
}

function saveContractTemplate() {
  var title = val('tpl-title').trim(); if (!title) { uiAlert('Enter template title'); return; }
  var body  = document.getElementById('tpl-body') ? document.getElementById('tpl-body').value.trim() : '';
  if (!body) { uiAlert('Enter contract body'); return; }
  DB.contractTemplates = DB.contractTemplates || [];
  if (DB.contractTemplates.length) {
    DB.contractTemplates[0] = { id:DB.contractTemplates[0].id||'tpl-default', title, body };
  } else {
    DB.contractTemplates.push({ id:'tpl-default', title, body });
  }
  saveDB(); closeModal('m-contract-template');
  audit('Contract template updated', 'var(--accent)'); toast('Contract template saved');
}

function renderContracts() {
  var el = document.getElementById('contracts-content'); if (!el) return;
  var nb = document.getElementById('nb-contracts');
  if (nb) nb.textContent = (DB.crewContracts||[]).length;
  if (!(DB.crewContracts||[]).length) { el.innerHTML='<div class="empty">No contracts generated yet. Click "Generate Contract" to create the first one.</div>'; return; }
  el.innerHTML = '<div class="data-card"><table><thead><tr><th>Ref No.</th><th>Crew Member</th><th>Rank</th><th>Vessel</th><th>Joining</th><th>Salary</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
    (DB.crewContracts||[]).slice().reverse().map(function(c) {
      return '<tr><td style="font-family:var(--fm);font-size:10px">'+c.docno+'</td><td><strong>'+c.crewName+'</strong></td><td style="font-size:10px">'+c.rank+'</td><td>'+vname(c.vessel)+'</td><td style="font-family:var(--fm);font-size:10px">'+fmtDate(c.joining)+'</td><td style="font-family:var(--fm)">₹'+fmt(c.salary)+'</td><td><span class="chip '+(c.status==='Active'?'chip-ok':'chip-muted')+'" style="font-size:9px">'+c.status+'</span></td>' +
        '<td><button class="btn btn-outline btn-sm" style="font-size:9px" onclick="viewContract(\''+c.id+'\')">View</button> <button class="btn btn-ghost btn-sm" style="font-size:9px" onclick="printContract(\''+c.id+'\')">Print</button></td></tr>';
    }).join('') + '</tbody></table></div>';
}

function viewContract(id) {
  var c = (DB.crewContracts||[]).find(function(x){ return x.id===id; });
  if (!c) return;
  document.getElementById('contract-preview-body').textContent = c.body;
  _doOpenModal('m-contract-preview');
}

function printContract(id) {
  var c = (DB.crewContracts||[]).find(function(x){ return x.id===id; });
  if (!c) return;
  var w = window.open('','_blank');
  w.document.write('<html><head><title>TugWatch — Marine Fleet Operations OS</title><style>body{font-family:Georgia,serif;font-size:13px;line-height:1.8;padding:40px;max-width:750px;margin:auto;white-space:pre-wrap}@media print{body{padding:20px}}</style></head><body>'+c.body+'</body></html>');
  w.document.close(); w.print();
}

// Load contract template into editor
function openContractTemplateEditor() {
  seedContractTemplate();
  var tpl = DB.contractTemplates[0];
  var titleEl = document.getElementById('tpl-title');
  var bodyEl  = document.getElementById('tpl-body');
  if (titleEl) titleEl.value = tpl.title;
  if (bodyEl)  bodyEl.value  = tpl.body;
  _doOpenModal('m-contract-template');
}

/* ══════════════════════════════════════════════════════════════
   NEXT OF KIN / EMERGENCY CONTACTS
══════════════════════════════════════════════════════════════ */
function renderNOK() {
  var el = document.getElementById('nok-content'); if (!el) return;
  var nb = document.getElementById('nb-nok');
  if (nb) nb.textContent = (DB.crewNOK||[]).length;
  // Populate crew select
  var sel = document.getElementById('nok-crew');
  if (sel && sel.options.length <= 1) {
    (DB.crew||[]).forEach(function(c){ var o=document.createElement('option');o.value=c.id;o.textContent=c.name+' — '+c.role;sel.appendChild(o); });
  }
  if (!(DB.crewNOK||[]).length) { el.innerHTML='<div class="empty">No next of kin records yet. Add emergency contacts for all crew members.</div>'; return; }
  // Group by crew
  var grouped = {};
  (DB.crewNOK||[]).forEach(function(n) {
    if (!grouped[n.crewId]) grouped[n.crewId] = { crewName:n.crewName, contacts:[] };
    grouped[n.crewId].contacts.push(n);
  });
  el.innerHTML = Object.keys(grouped).map(function(crewId) {
    var g = grouped[crewId];
    return '<div class="data-card" style="margin-bottom:12px"><div class="data-card-hdr"><div class="data-card-title">👤 '+g.crewName+'</div></div>' +
      '<div style="padding:8px 14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px">' +
      g.contacts.map(function(n, i) {
        return '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:10px;padding:12px">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:6px">' +
            '<div style="font-size:12px;font-weight:700;color:var(--t1)">'+n.name+'</div>' +
            '<span style="font-size:9px;background:#dbeafe;color:#1d4ed8;padding:2px 7px;border-radius:10px;font-weight:600">'+n.relationship+'</span>' +
          '</div>' +
          '<div style="font-size:10px;color:var(--t2);line-height:1.7">'+
            '📞 <strong>'+n.mobile+'</strong>'+(n.mobile2?' · '+n.mobile2:'')+'<br>'+
            (n.email?'✉ '+n.email+'<br>':'')+
            (n.address?'📍 '+n.address+'<br>':'')+
            (n.bankAcc?'🏦 A/C: ****'+n.bankAcc.slice(-4)+'<br>':'')+
          '</div>' +
          '<button class="btn btn-danger btn-sm" style="margin-top:8px;font-size:9px" onclick="delNOK(\''+n.id+'\')">Remove</button>' +
        '</div>';
      }).join('') + '</div></div>';
  }).join('');
}

function saveNOK() {
  var crewId = val('nok-crew'); if (!crewId) { uiAlert('Select crew member'); return; }
  var name   = val('nok-name').trim(); if (!name) { uiAlert('Enter NOK name'); return; }
  var mob    = val('nok-mob').trim();  if (!mob)  { uiAlert('Enter mobile number'); return; }
  var rel    = val('nok-rel');
  var crew   = (DB.crew||[]).find(function(c){ return c.id === crewId; });
  DB.crewNOK = DB.crewNOK || [];
  DB.crewNOK.push(meta({ id:uid(), crewId, crewName:crew?crew.name:crewId,
    name, relationship:rel, mobile:mob, mobile2:val('nok-mob2'),
    email:val('nok-email'), aadhar:val('nok-aadhar'),
    address:val('nok-addr'), bankAcc:val('nok-bank'), ifsc:val('nok-ifsc') }));
  saveDB(); closeModal('m-nok'); renderNOK();
  audit('NOK added: '+name+' ('+rel+') for '+crew.name, 'var(--ok)');
  toast('Emergency contact saved for '+crew.name);
  clearFields(['nok-name','nok-mob','nok-mob2','nok-email','nok-aadhar','nok-addr','nok-bank','nok-ifsc']);
  document.getElementById('nok-crew').value='';
}

function delNOK(id) {
  if (!confirm('Remove this emergency contact?')) return;
  DB.crewNOK = (DB.crewNOK||[]).filter(function(n){ return n.id !== id; });
  saveDB(); renderNOK(); toast('Contact removed');
}

/* ══════════════════════════════════════════════════════════════
   CREW LEAVE & ROTATION
══════════════════════════════════════════════════════════════ */
function renderLeave() {
  var el = document.getElementById('leave-content'); if (!el) return;
  var rb = document.getElementById('rotation-board'); 
  var vf = document.getElementById('leave-vessel-filter');
  if (vf && vf.options.length <= 1) { (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vf.appendChild(o); }); }
  var vfil = vf ? vf.value : '';
  var nb = document.getElementById('nb-leave');
  if (nb) nb.textContent = (DB.leaveRecords||[]).filter(function(l){ return l.status==='Approved'&&l.from<=today()&&l.to>=today(); }).length;

  // Rotation board — show who is on leave NOW and who is on board
  if (rb) {
    var onLeave  = (DB.leaveRecords||[]).filter(function(l){ return l.from<=today()&&l.to>=today()&&l.status==='Approved'; });
    var onLeaveIds = onLeave.map(function(l){ return l.crewId; });
    rb.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:4px">' +
      '<div class="data-card" style="border-left:4px solid #16a34a">' +
        '<div class="data-card-hdr"><div class="data-card-title" style="color:#15803d">🚢 On Board (' + (DB.crew||[]).filter(function(c){ return !onLeaveIds.includes(c.id)&&(!vfil||c.vessel===vfil); }).length + ')</div></div>' +
        '<div style="padding:8px 14px;display:flex;flex-direction:column;gap:4px">' +
        (DB.crew||[]).filter(function(c){ return !onLeaveIds.includes(c.id)&&(!vfil||c.vessel===vfil); }).map(function(c) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--b1)">' +
            '<div><div style="font-size:11px;font-weight:700">'+c.name+'</div><div style="font-size:9px;color:var(--t3)">'+c.role+' · '+vname(c.vessel)+'</div></div>' +
            '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="quickTransfer(\''+c.id+'\')">⇄</button></div>';
        }).join('') + '</div></div>' +
      '<div class="data-card" style="border-left:4px solid #dc2626">' +
        '<div class="data-card-hdr"><div class="data-card-title" style="color:#dc2626">🏖 On Leave (' + onLeave.length + ')</div></div>' +
        '<div style="padding:8px 14px;display:flex;flex-direction:column;gap:4px">' +
        (onLeave.length ? onLeave.map(function(l) {
          return '<div style="padding:5px 0;border-bottom:1px solid var(--b1)">' +
            '<div style="font-size:11px;font-weight:700">'+l.crewName+'</div>' +
            '<div style="font-size:9px;color:var(--t3)">'+l.leaveType+' · Until '+fmtDate(l.to)+'</div>' +
            (l.reliefName?'<div style="font-size:9px;color:var(--accent)">Relief: '+l.reliefName+'</div>':'') + '</div>';
        }).join('') : '<div style="font-size:11px;color:var(--t3);padding:8px 0">All crew on board</div>') +
        '</div></div>' +
    '</div>';
  }

  // Leave records
  var records = (DB.leaveRecords||[]).filter(function(l){ return !vfil||l.vesselId===vfil; });
  if (!records.length) { el.innerHTML='<div class="empty">No leave records yet.</div>'; return; }
  var sc = { Approved:'chip-ok', Pending:'chip-warn', Rejected:'chip-err' };
  el.innerHTML = '<div class="data-card"><table><thead><tr><th>Crew</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Relief</th><th>Status</th><th>Approved By</th></tr></thead><tbody>' +
    records.slice().reverse().map(function(l) {
      return '<tr><td><strong>'+l.crewName+'</strong></td><td style="font-size:10px">'+l.leaveType+'</td><td style="font-family:var(--fm);font-size:10px">'+fmtDate(l.from)+'</td><td style="font-family:var(--fm);font-size:10px">'+fmtDate(l.to)+'</td><td style="font-family:var(--fm)">'+l.days+'</td><td style="font-size:10px">'+(l.reliefName||'—')+'</td><td><span class="chip '+(sc[l.status]||'chip-muted')+'" style="font-size:9px">'+l.status+'</span></td><td style="font-size:9px;color:var(--t3)">'+(l.approvedBy||'—')+'</td></tr>';
    }).join('') + '</tbody></table></div>';
}

function calcLeaveDays() {
  var from = val('leave-from'); var to = val('leave-to');
  if (!from || !to) return;
  var d = Math.round((new Date(to)-new Date(from))/(86400000))+1;
  document.getElementById('leave-days').value = d > 0 ? d : 0;
}

function updateLeaveBalance() {
  var crewId = val('leave-crew');
  if (!crewId) return;
  var bal = (DB.leaveBalance||{})[crewId];
  var el = document.getElementById('leave-balance-display');
  var valEl = document.getElementById('leave-balance-val');
  if (el && valEl) {
    var taken = (DB.leaveRecords||[]).filter(function(l){ return l.crewId===crewId&&l.status==='Approved'; }).reduce(function(a,l){ return a+(parseInt(l.days)||0); }, 0);
    var entitled = 30; // default annual leave
    var remaining = entitled - taken;
    valEl.textContent = remaining + ' of ' + entitled + ' days';
    valEl.style.color = remaining < 5 ? 'var(--err)' : 'var(--ok)';
    el.style.display = 'block';
  }
}

function saveLeave() {
  var crewId   = val('leave-crew');    if (!crewId)   { uiAlert('Select crew member'); return; }
  var from     = val('leave-from');    if (!from)     { uiAlert('Enter from date'); return; }
  var to       = val('leave-to');      if (!to)       { uiAlert('Enter to date'); return; }
  var leaveType = val('leave-type');
  var days     = parseInt(val('leave-days')) || Math.round((new Date(to)-new Date(from))/86400000)+1;
  var crew     = (DB.crew||[]).find(function(c){ return c.id === crewId; });
  var reliefId = val('leave-relief');
  var reliefCrew = reliefId ? (DB.crew||[]).find(function(c){ return c.id === reliefId; }) : null;
  DB.leaveRecords = DB.leaveRecords || [];

  // Overlap check: same crew already on leave during this window
  function rangesOverlap(s1,e1,s2,e2){ return new Date(s1) <= new Date(e2) && new Date(s2) <= new Date(e1); }
  var clash = (DB.leaveRecords||[]).find(function(L){
    return L.crewId === crewId && L.from && L.to && rangesOverlap(from, to, L.from, L.to);
  });
  if (clash) {
    if (!confirm((crew?crew.name:'This crew member') + ' already has leave from ' + fmtDate(clash.from) + ' to ' + fmtDate(clash.to) + ' which overlaps these dates.\n\nRecord this leave anyway?')) return;
  }
  // Relief person must not themselves be on leave during the window
  if (reliefId) {
    var reliefBusy = (DB.leaveRecords||[]).find(function(L){
      return L.crewId === reliefId && L.from && L.to && rangesOverlap(from, to, L.from, L.to);
    });
    if (reliefBusy) {
      if (!confirm('Relief crew ' + (reliefCrew?reliefCrew.name:'') + ' is themselves on leave ' + fmtDate(reliefBusy.from) + ' to ' + fmtDate(reliefBusy.to) + ' during this period.\n\nAssign them as relief anyway?')) return;
    }
  }
  DB.leaveRecords.push(meta({ id:uid(), crewId, crewName:crew?crew.name:crewId,
    vesselId:crew?crew.vessel:'', leaveType, from, to, days,
    reliefId, reliefName:reliefCrew?reliefCrew.name:'',
    reliefVessel:val('leave-relief-vessel'), handover:val('leave-handover'),
    rem:val('leave-rem'), approvedBy:val('leave-approved-by'), status:val('leave-status') }));
  saveDB(); closeModal('m-leave'); renderLeave();
  audit('Leave recorded: '+crew.name+' — '+leaveType+' ('+days+' days)', 'var(--accent)');
  toast('Leave record saved');
  clearFields(['leave-rem','leave-approved-by','leave-days']);
  document.getElementById('leave-crew').value=''; document.getElementById('leave-relief').value='';
  if (document.getElementById('leave-balance-display')) document.getElementById('leave-balance-display').style.display='none';
}

function quickTransfer(crewId) {
  var crew = (DB.crew||[]).find(function(c){ return c.id===crewId; });
  if (!crew) return;
  var vessels = (DB.vessels||[]).filter(function(v){ return v.id !== crew.vessel; });
  if (!vessels.length) { uiAlert('No other vessels to transfer to'); return; }
  var opts = vessels.map(function(v,i){ return (i+1)+') '+v.name; }).join('\n');
  var choice = prompt('Transfer '+crew.name+' to which vessel?\n\n'+opts+'\n\nEnter vessel number:');
  if (!choice) return;
  var idx = parseInt(choice)-1;
  if (isNaN(idx)||idx<0||idx>=vessels.length) { uiAlert('Invalid choice'); return; }
  var toVessel = vessels[idx];
  var from = crew.vessel;
  crew.vessel = toVessel.id;
  DB.crewMovements = DB.crewMovements||[];
  DB.crewMovements.push(meta({id:uid(),crewName:crew.name,from,to:toVessel.id,date:today(),reason:'Leave/Rotation transfer'}));
  saveDB(); renderLeave(); renderCrew();
  audit('Quick transfer: '+crew.name+' → '+toVessel.name, 'var(--accent)');
  toast(crew.name+' transferred to '+toVessel.name);
}

/* ── PAGE HOOKS ──────────────────────────────────────────────── */
PAGE_TITLES['orb']       = 'Oil Record Book';
PAGE_HOOKS['orb']        = 'renderORB';
PAGE_TITLES['vtms']      = 'VTMS / Port Entry Log';
PAGE_HOOKS['vtms']       = 'renderVTMS';
PAGE_TITLES['checklist'] = 'Safety Checklists';
PAGE_HOOKS['checklist']  = 'renderChecklist';
PAGE_TITLES['contracts'] = 'Crew Contracts';
PAGE_HOOKS['contracts']  = 'renderContracts';
PAGE_TITLES['nok']       = 'Next of Kin';
PAGE_HOOKS['nok']        = 'renderNOK';
PAGE_TITLES['leave']     = 'Leave & Rotation';
PAGE_HOOKS['leave']      = 'renderLeave';

/* ── SEED ON LOGIN ────────────────────────────────────────────── */
var _origSeedTowing = seedTowingFormat;
seedTowingFormat = function() {
  _origSeedTowing();
  seedContractTemplate();
  seedChecklistTemplates();
};

/* ── PATCH: "Edit Template" button on contracts page ──────────── */
document.addEventListener('DOMContentLoaded', function() {
  // Wire leave modal crew/relief selects
  var leaveCrew = document.getElementById('leave-crew');
  var leaveRelief = document.getElementById('leave-relief');
  var leaveRelVessel = document.getElementById('leave-relief-vessel');
  if (leaveCrew && leaveCrew.options.length <= 1) {
    (DB.crew||[]).forEach(function(c){ var o=document.createElement('option');o.value=c.id;o.textContent=c.name+' — '+c.role;leaveCrew.appendChild(o); });
  }
  if (leaveRelief && leaveRelief.options.length <= 1) {
    (DB.crew||[]).forEach(function(c){ var o=document.createElement('option');o.value=c.id;o.textContent=c.name+' — '+c.role;leaveRelief.appendChild(o); });
  }
  if (leaveRelVessel && leaveRelVessel.options.length <= 1) {
    (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;leaveRelVessel.appendChild(o); });
  }


  // Job board event delegation
  document.addEventListener('click', function(e) {
    var editJob_el = e.target.closest('[data-edit-job]');
    if (editJob_el) { editJob(editJob_el.getAttribute('data-edit-job')); return; }
    var advJob_el = e.target.closest('[data-advance-job]');
    if (advJob_el) { e.stopPropagation(); advanceJob(advJob_el.getAttribute('data-advance-job')); return; }
  });
  // Close incident delegation
  document.addEventListener('click', function(e) {
    var el = e.target.closest('[data-close-incident]');
    if (el) {
      var id = el.getAttribute('data-close-incident');
      var inc = (DB.incidents||[]).find(function(i){ return i.id===id; });
      if (inc) { inc.status='Closed'; saveDB(); renderIncidents(); el.closest('.overlay').remove(); toast('Marked closed'); }
      return;
    }
  });
  // Incident view delegation
  document.addEventListener('click', function(e) {
    var el = e.target.closest('[data-view-incident]');
    if (el) { viewIncident(el.getAttribute('data-view-incident')); return; }
  });
  // Invoice table event delegation
  document.addEventListener('click', function(e) {
    var editBtn = e.target.closest('[data-inv-edit]');
    if (editBtn) { editInvoice(editBtn.getAttribute('data-inv-edit')); return; }
    var printBtn = e.target.closest('[data-inv-print]');
    if (printBtn) { printInvoiceById(printBtn.getAttribute('data-inv-print')); return; }
  });
  // Wire NOK crew select
  var nokCrew = document.getElementById('nok-crew');
  if (nokCrew && nokCrew.options.length <= 1) {
    (DB.crew||[]).forEach(function(c){ var o=document.createElement('option');o.value=c.id;o.textContent=c.name+' — '+c.role;nokCrew.appendChild(o); });
  }
  // Wire ORB and VTMS vessel selects
  ['orb-vessel','vtms-vessel','chk-vessel'].forEach(function(id){
    var s = document.getElementById(id);
    if (s && s.options.length <= 1) {
      (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;s.appendChild(o); });
    }
  });
});



/* ══════════════════════════════════════════════════════════════
   INVOICE GENERATOR
══════════════════════════════════════════════════════════════ */
var _invItemCount = 0;
function removeInvRow(n){ var r=document.getElementById("inv-row-"+n); if(r) r.remove(); calcInvTotal(); }

function openNewInvoice() {
  _invItemCount = 0;
  DB.invoices = DB.invoices||[];
  var no = 'ACE/INV/' + new Date().getFullYear() + '/' + String(DB.invoices.length + 1).padStart(3,'0');
  document.getElementById('inv-id').value = '';
  document.getElementById('inv-no').value = no;
  document.getElementById('inv-date').value = today();
  document.getElementById('inv-due').value = '';
  document.getElementById('inv-client-addr').value = '';
  document.getElementById('inv-received').value = '';
  document.getElementById('inv-balance').value = '';
  document.getElementById('inv-items-tbody').innerHTML = '';
  document.getElementById('inv-subtotal').textContent = '₹0';
  document.getElementById('inv-gst-amt').textContent = '₹0';
  document.getElementById('inv-total').textContent = '₹0';
  var clientSel = document.getElementById('inv-client');
  clientSel.innerHTML = '<option value="">— Select company —</option>' +
    (DB.companies||[]).map(function(c){ return '<option value="'+c.id+'">'+c.name+'</option>'; }).join('');
  var refSel = document.getElementById('inv-ref');
  refSel.innerHTML = '<option value="">— None —</option>' +
    (DB.quotations||[]).map(function(q){ return '<option value="QT:'+q.id+'">QT: '+q.no+' — '+q.client+'</option>'; }).join('') +
    (DB.jobs||[]).map(function(j){ return '<option value="JOB:'+j.id+'">JOB: '+j.ref+' — '+j.clientName+'</option>'; }).join('');
  addInvLineItem();
  document.getElementById('invoice-modal-title').textContent = 'New Invoice';
  _doOpenModal('m-invoice');
}

function prefillInvClient(id) {
  var co = (DB.companies||[]).find(function(c){ return c.id===id; });
  if (co) document.getElementById('inv-client-addr').value = co.address||co.addr||'';
}

function addInvLineItem(desc, qty, unit, rate) {
  _invItemCount++;
  var n = _invItemCount;
  var tbody = document.getElementById('inv-items-tbody');
  var tr = document.createElement('tr');
  tr.id = 'inv-row-' + n;
  tr.innerHTML =
    '<td style="padding:5px;font-size:10px;color:var(--t3);width:24px">'+n+'</td>' +
    '<td style="padding:4px"><input class="fi" id="inv-desc-'+n+'" value="'+(desc||'')+'" placeholder="Service description" style="font-size:11px;padding:5px 8px"/></td>' +
    '<td style="padding:4px;width:60px"><input class="fi" id="inv-qty-'+n+'" type="number" value="'+(qty||1)+'" style="font-size:11px;padding:5px 6px;text-align:right" oninput="calcInvTotal()"/></td>' +
    '<td style="padding:4px;width:70px"><input class="fi" id="inv-unit-'+n+'" value="'+(unit||'LS')+'" style="font-size:11px;padding:5px 6px;text-align:center"/></td>' +
    '<td style="padding:4px;width:100px"><input class="fi" id="inv-rate-'+n+'" type="number" value="'+(rate||0)+'" style="font-size:11px;padding:5px 6px;text-align:right" oninput="calcInvTotal()"/></td>' +
    '<td style="padding:4px;width:110px;text-align:right;font-size:11px;font-weight:700;font-family:var(--fm);padding-right:8px" id="inv-amt-'+n+'">₹0</td>' +
    '<td style="padding:4px;width:28px"><button type="button" onclick="removeInvRow('+n+')" style="background:none;border:none;color:var(--err);cursor:pointer;font-size:14px;padding:0">✕</button></td>';
  tbody.appendChild(tr);
  calcInvTotal();
}

function calcInvTotal() {
  var rows = document.querySelectorAll('[id^="inv-row-"]');
  var subtotal = 0;
  rows.forEach(function(row) {
    var n = row.id.replace('inv-row-','');
    var qty  = parseFloat((document.getElementById('inv-qty-'+n)||{}).value||0)||0;
    var rate = parseFloat((document.getElementById('inv-rate-'+n)||{}).value||0)||0;
    var amt  = qty * rate;
    subtotal += amt;
    var amtEl = document.getElementById('inv-amt-'+n);
    if (amtEl) amtEl.textContent = '₹' + amt.toLocaleString('en-IN');
  });
  var gstRate = parseFloat((document.getElementById('inv-gst-rate')||{}).value||0)||0;
  var gstAmt  = Math.round(subtotal * gstRate / 100);
  var total   = subtotal + gstAmt;
  if (document.getElementById('inv-subtotal')) document.getElementById('inv-subtotal').textContent = '₹' + subtotal.toLocaleString('en-IN');
  if (document.getElementById('inv-gst-amt'))  document.getElementById('inv-gst-amt').textContent  = '₹' + gstAmt.toLocaleString('en-IN');
  if (document.getElementById('inv-total'))    document.getElementById('inv-total').textContent    = '₹' + total.toLocaleString('en-IN');
  calcInvBalance();
  return { subtotal, gstRate, gstAmt, total };
}

function calcInvBalance() {
  var totalEl = document.getElementById('inv-total');
  var total = parseFloat(totalEl ? totalEl.textContent.replace(/[₹,]/g,'') : '0') || 0;
  var recv  = parseFloat((document.getElementById('inv-received')||{}).value||0)||0;
  var bal   = total - recv;
  var balEl = document.getElementById('inv-balance');
  if (balEl) { balEl.value = '₹' + bal.toLocaleString('en-IN'); balEl.style.color = bal > 0 ? 'var(--err)' : 'var(--ok)'; }
}

function gatherInvData() {
  var clientId = val('inv-client'); if (!clientId) { uiAlert('Select client'); return null; }
  var invNo    = val('inv-no').trim(); if (!invNo) { uiAlert('Enter invoice number'); return null; }
  var totals   = calcInvTotal();
  var rows     = document.querySelectorAll('[id^="inv-row-"]');
  var items    = [];
  rows.forEach(function(row) {
    var n = row.id.replace('inv-row-','');
    var desc = (document.getElementById('inv-desc-'+n)||{}).value||'';
    if (!desc.trim()) return;
    var qty  = parseFloat((document.getElementById('inv-qty-'+n)||{}).value)||1;
    var rate = parseFloat((document.getElementById('inv-rate-'+n)||{}).value)||0;
    items.push({ desc, qty, unit:(document.getElementById('inv-unit-'+n)||{}).value||'LS', rate, amount:qty*rate });
  });
  if (!items.length) { uiAlert('Add at least one invoice item'); return null; }
  var co = (DB.companies||[]).find(function(c){ return c.id===clientId; });
  return { no:invNo, clientId, clientName:co?co.name:clientId, clientAddr:val('inv-client-addr'),
    date:val('inv-date')||today(), due:val('inv-due'), ref:val('inv-ref'),
    items, subtotal:totals.subtotal, gstRate:totals.gstRate, gstAmt:totals.gstAmt, total:totals.total,
    received:parseFloat(val('inv-received'))||0, status:val('inv-status'),
    paidDate:val('inv-paid-date'), bankDetails:val('inv-bank-details'), notes:val('inv-notes') };
}

function saveInvoice() {
  var d = gatherInvData(); if (!d) return;
  DB.invoices = DB.invoices||[];
  var existId = val('inv-id');
  if (existId) {
    var idx = DB.invoices.findIndex(function(i){ return i.id===existId; });
    if (idx>=0) DB.invoices[idx] = Object.assign(DB.invoices[idx], d);
  } else {
    DB.invoices.push(meta(Object.assign({id:uid()}, d)));
  }
  saveDB(); closeModal('m-invoice'); renderInvoices();
  audit('Invoice saved: '+d.no+' — '+d.clientName+' ₹'+d.total.toLocaleString('en-IN'), 'var(--ok)');
  toast('Invoice saved: ' + d.no);
}

function saveAndPrintInvoice() {
  var d = gatherInvData(); if (!d) return;
  DB.invoices = DB.invoices||[];
  DB.invoices.push(meta(Object.assign({id:uid()}, d)));
  saveDB(); closeModal('m-invoice'); renderInvoices();
  printInvoiceHTML(d);
}

function previewInvoice() {
  var d = gatherInvData(); if (!d) return;
  printInvoiceHTML(d);
}

function printInvoiceHTML(d) {
  var co = (typeof getActiveOrFirstCompany === 'function') ? getActiveOrFirstCompany() : (DB.companies&&DB.companies.length ? DB.companies[0] : {name:'ACE Marine',address:'Jamnagar, Gujarat'});
  var itemsHtml = d.items.map(function(it,i){
    return '<tr><td style="padding:8px 10px;border-bottom:1px solid #e4e6eb">'+(i+1)+'</td><td style="padding:8px 10px;border-bottom:1px solid #e4e6eb">'+it.desc+'</td><td style="padding:8px 10px;border-bottom:1px solid #e4e6eb;text-align:right">'+it.qty+'</td><td style="padding:8px 10px;border-bottom:1px solid #e4e6eb;text-align:right">'+it.unit+'</td><td style="padding:8px 10px;border-bottom:1px solid #e4e6eb;text-align:right">&#8377;'+it.rate.toLocaleString('en-IN')+'</td><td style="padding:8px 10px;border-bottom:1px solid #e4e6eb;text-align:right;font-weight:700">&#8377;'+it.amount.toLocaleString('en-IN')+'</td></tr>';
  }).join('');
  var html = '<!DOCTYPE html><html><head><title>TugWatch — Marine Fleet Operations OS</title><style>body{font-family:Arial,sans-serif;font-size:13px;color:#1c1e21;padding:30px;max-width:800px;margin:auto} .header{display:flex;justify-content:space-between;margin-bottom:30px;padding-bottom:16px;border-bottom:3px solid #1877f2} table{width:100%;border-collapse:collapse} .th{background:#f0f2f5;font-weight:700;padding:10px;font-size:12px} .totals{margin-top:20px;display:flex;justify-content:flex-end} .totals-table{border:1px solid #e4e6eb;border-radius:8px;overflow:hidden;min-width:280px} .totals-table td{padding:8px 14px;font-size:13px;border-bottom:1px solid #e4e6eb} .total-row{background:#1877f2;color:#fff;font-size:16px;font-weight:800} @media print{body{padding:10px}} </style></head><body>'+
    '<div class="header"><div><div style="font-size:22px;font-weight:800;color:#1877f2">'+co.name+'</div><div style="font-size:11px;color:#65676b;margin-top:4px">'+co.address+'</div></div>'+
    '<div style="text-align:right"><div style="font-size:24px;font-weight:800;color:#1877f2">INVOICE</div><div style="font-weight:700;margin-top:4px">'+d.no+'</div><div style="font-size:11px;color:#65676b">Date: '+fmtDate(d.date)+'</div>'+(d.due?'<div style="font-size:11px;color:#dc2626">Due: '+fmtDate(d.due)+'</div>':'')+
    '</div></div>'+
    '<div style="margin-bottom:24px"><div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#65676b;margin-bottom:4px">Bill To</div><div style="font-weight:700">'+d.clientName+'</div><div style="font-size:12px;color:#65676b;white-space:pre-line">'+d.clientAddr+'</div></div>'+
    '<table><thead><tr><th class="th" style="text-align:left;width:30px">#</th><th class="th" style="text-align:left">Description</th><th class="th" style="text-align:right;width:50px">Qty</th><th class="th" style="text-align:right;width:50px">Unit</th><th class="th" style="text-align:right;width:100px">Rate</th><th class="th" style="text-align:right;width:120px">Amount</th></tr></thead><tbody>'+itemsHtml+'</tbody></table>'+
    '<div class="totals"><table class="totals-table"><tr><td>Subtotal</td><td style="text-align:right;font-weight:700">&#8377;'+d.subtotal.toLocaleString('en-IN')+'</td></tr><tr><td>GST ('+d.gstRate+'%)</td><td style="text-align:right">&#8377;'+d.gstAmt.toLocaleString('en-IN')+'</td></tr><tr class="total-row"><td>TOTAL</td><td style="text-align:right">&#8377;'+d.total.toLocaleString('en-IN')+'</td></tr></table></div>'+
    (d.bankDetails?'<div style="margin-top:24px;padding:14px;background:#f8f9fa;border-radius:8px"><div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#65676b;margin-bottom:6px">Payment Details</div><div style="white-space:pre-line;font-size:12px">'+d.bankDetails+'</div></div>':'')+
    (d.notes?'<div style="margin-top:16px;font-size:11px;color:#65676b">'+d.notes+'</div>':'')+
    '<div style="margin-top:40px"><div style="border-top:1px solid #1c1e21;width:200px;padding-top:8px;font-size:11px">Authorised Signatory<br>'+co.name+'</div></div>'+
    '</body></html>';
  var w = window.open('','_blank'); w.document.write(html); w.document.close(); setTimeout(function(){ w.print(); }, 600);
}

function renderInvoices() {
  var el = document.getElementById('invoices-content'); if (!el) return;
  DB.invoices = DB.invoices||[];
  var nb = document.getElementById('nb-invoices');
  if (nb) nb.textContent = DB.invoices.length;
  var strip = document.getElementById('invoice-summary-strip');
  if (strip) {
    var total=DB.invoices.reduce(function(a,i){ return a+i.total; },0);
    var received=DB.invoices.reduce(function(a,i){ return a+(i.received||0); },0);
    var outstanding=total-received;
    var overdue=DB.invoices.filter(function(i){ return i.status==='Overdue'||(!i.received&&i.due&&i.due<today()); }).length;
    strip.innerHTML=[
      {label:'Total Invoiced',val:'₹'+total.toLocaleString('en-IN'),bg:'#eff6ff',color:'#1d4ed8'},
      {label:'Received',val:'₹'+received.toLocaleString('en-IN'),bg:'#f0fdf4',color:'#15803d'},
      {label:'Outstanding',val:'₹'+outstanding.toLocaleString('en-IN'),bg:outstanding>0?'#fef2f2':'#f0fdf4',color:outstanding>0?'#dc2626':'#15803d'},
      {label:'Overdue',val:overdue+' invoice'+(overdue!==1?'s':''),bg:overdue>0?'#fef2f2':'#f8fafc',color:overdue>0?'#dc2626':'var(--t3)'},
    ].map(function(s){ return '<div style="background:'+s.bg+';border-radius:12px;padding:14px 16px"><div style="font-size:9px;font-weight:700;text-transform:uppercase;color:var(--t3);margin-bottom:4px">'+s.label+'</div><div style="font-size:18px;font-weight:800;color:'+s.color+';font-family:var(--fm)">'+s.val+'</div></div>'; }).join('');
  }
  if (!DB.invoices.length) { el.innerHTML='<div class="empty">No invoices yet.</div>'; return; }
  var sc={Unpaid:'chip-err',Partial:'chip-warn',Paid:'chip-ok',Overdue:'chip-err'};
  el.innerHTML='<div class="data-card"><table><thead><tr><th>Invoice No.</th><th>Client</th><th>Date</th><th>Due</th><th>Amount</th><th>Received</th><th>Balance</th><th>Status</th><th></th></tr></thead><tbody>'+
    DB.invoices.slice().reverse().map(function(inv){
      var bal=(inv.total||0)-(inv.received||0);
      return '<tr>'+
        '<td style="font-family:var(--fm);font-size:11px;font-weight:700">'+inv.no+'</td>'+
        '<td style="font-size:11px">'+inv.clientName+'</td>'+
        '<td style="font-family:var(--fm);font-size:10px">'+fmtDate(inv.date)+'</td>'+
        '<td style="font-family:var(--fm);font-size:10px;color:'+(inv.due&&inv.due<today()&&inv.status!=='Paid'?'var(--err)':'inherit')+'">'+fmtDate(inv.due)+'</td>'+
        '<td style="font-family:var(--fm);font-weight:700">₹'+inv.total.toLocaleString('en-IN')+'</td>'+
        '<td style="font-family:var(--fm);color:var(--ok)">₹'+(inv.received||0).toLocaleString('en-IN')+'</td>'+
        '<td style="font-family:var(--fm);font-weight:700;color:'+(bal>0?'var(--err)':'var(--ok)')+'">₹'+bal.toLocaleString('en-IN')+'</td>'+
        '<td><span class="chip '+(sc[inv.status]||'chip-muted')+'" style="font-size:9px">'+inv.status+'</span></td>'+
        '<td><button class="btn btn-outline btn-sm" style="font-size:9px" onclick="editInvById(\'' + inv.id + '\')">Edit</button> <button class="btn btn-ghost btn-sm" style="font-size:9px" onclick="printInvoiceById(\'' + inv.id + '\')">Print</button></td>'+
        '</tr>';
    }).join('')+'</tbody></table></div>';
}

function printInvoiceById(id) {
  var inv=(DB.invoices||[]).find(function(i){ return i.id===id; });
  if (inv) printInvoiceHTML(inv);
}

function editInvById(id){ return editInvoice(id); }
function editInvoice(id) {
  var inv=(DB.invoices||[]).find(function(i){ return i.id===id; }); if(!inv) return;
  openNewInvoice();
  document.getElementById('inv-id').value=inv.id;
  document.getElementById('inv-no').value=inv.no;
  document.getElementById('inv-date').value=inv.date;
  document.getElementById('inv-due').value=inv.due||'';
  document.getElementById('inv-client').value=inv.clientId||'';
  document.getElementById('inv-client-addr').value=inv.clientAddr||'';
  document.getElementById('inv-status').value=inv.status||'Unpaid';
  document.getElementById('inv-received').value=inv.received||0;
  document.getElementById('inv-paid-date').value=inv.paidDate||'';
  document.getElementById('inv-bank-details').value=inv.bankDetails||'';
  document.getElementById('inv-notes').value=inv.notes||'';
  document.getElementById('inv-gst-rate').value=inv.gstRate||0;
  document.getElementById('inv-items-tbody').innerHTML='';
  _invItemCount=0;
  (inv.items||[]).forEach(function(it){ addInvLineItem(it.desc,it.qty,it.unit,it.rate); });
  document.getElementById('invoice-modal-title').textContent='Edit Invoice';
  calcInvTotal();
}

/* ══════════════════════════════════════════════════════════════
   JOB / CHARTER STATUS BOARD
══════════════════════════════════════════════════════════════ */
var JOB_STAGES=['Enquiry','Quotation Sent','Accepted','Advance Received','Mobilised','In Progress','Complete','Invoice Raised','Paid'];
var JOB_STAGE_COLORS={Enquiry:'#94a3b8','Quotation Sent':'#3b82f6',Accepted:'#8b5cf6','Advance Received':'#f59e0b',Mobilised:'#f97316','In Progress':'#ef4444',Complete:'#22c55e','Invoice Raised':'#06b6d4',Paid:'#10b981',Cancelled:'#6b7280'};

function openNewJob() {
  DB.jobs=DB.jobs||[];
  document.getElementById('job-id').value='';
  document.getElementById('job-ref').value='ACE/JOB/'+new Date().getFullYear()+'/'+String(DB.jobs.length+1).padStart(3,'0');
  document.getElementById('job-modal-title').textContent='New Charter / Job';
  document.getElementById('job-start').value=today();
  var vsel=document.getElementById('job-vessel');
  var csel=document.getElementById('job-client');
  var qsel=document.getElementById('job-quotation');
  if(vsel) vsel.innerHTML='<option value="">— Select —</option>'+(DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
  if(csel) csel.innerHTML='<option value="">— Select —</option>'+(DB.companies||[]).map(function(c){ return '<option value="'+c.id+'">'+c.name+'</option>'; }).join('');
  if(qsel) qsel.innerHTML='<option value="">— None —</option>'+(DB.quotations||[]).map(function(q){ return '<option value="'+q.id+'">'+q.no+' — '+q.client+'</option>'; }).join('');
  clearFields(['job-from','job-to','job-barge','job-rem','job-value']);
  _doOpenModal('m-job');
}

function saveJob() {
  var ref=val('job-ref').trim(); if(!ref){ uiAlert('Enter job reference'); return; }
  var vessel=val('job-vessel');  if(!vessel){ uiAlert('Select vessel'); return; }
  var client=val('job-client');  if(!client){ uiAlert('Select client'); return; }
  DB.jobs=DB.jobs||[];
  var co=(DB.companies||[]).find(function(c){ return c.id===client; });
  var existId=val('job-id');
  var obj=meta({id:existId||uid(),ref,vessel,vesselName:vname(vessel),client,
    clientName:co?co.name:client,type:val('job-type'),from:val('job-from'),to:val('job-to'),
    start:val('job-start'),end:val('job-end'),value:parseFloat(val('job-value'))||0,
    quotation:val('job-quotation'),status:val('job-status'),barge:val('job-barge'),rem:val('job-rem')});
  if(existId){ var idx=DB.jobs.findIndex(function(j){ return j.id===existId; }); if(idx>=0) DB.jobs[idx]=obj; }
  else DB.jobs.push(obj);
  saveDB(); closeModal('m-job'); renderJobBoard();
  audit('Job saved: '+ref+' — '+(co?co.name:client),'var(--ok)');
  toast('Job saved: '+ref);
}

function renderJobBoard() {
  var el=document.getElementById('jobs-board'); if(!el) return;
  DB.jobs=DB.jobs||[];
  var nb=document.getElementById('nb-jobs');
  if(nb) nb.textContent=DB.jobs.filter(function(j){ return j.status!=='Paid'&&j.status!=='Cancelled'; }).length;
  if(!DB.jobs.length){ el.innerHTML='<div class="empty">No jobs yet. Create your first charter or job.</div>'; return; }
  var active=DB.jobs.filter(function(j){ return j.status!=='Paid'&&j.status!=='Cancelled'; });
  var archive=DB.jobs.filter(function(j){ return j.status==='Paid'||j.status==='Cancelled'; });
  var pipelineHtml='<div style="overflow-x:auto;padding-bottom:8px"><div style="display:flex;gap:10px;min-width:max-content;padding:4px">'+
    JOB_STAGES.map(function(stage){
      var sj=active.filter(function(j){ return j.status===stage; });
      return '<div style="width:190px;flex-shrink:0">'+
        '<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;padding:7px 10px;border-radius:8px 8px 0 0;background:'+(JOB_STAGE_COLORS[stage]||'#94a3b8')+';color:#fff">'+stage+' ('+sj.length+')</div>'+
        '<div style="background:var(--bg2);border:1px solid var(--b2);border-top:none;border-radius:0 0 8px 8px;min-height:70px;padding:5px;display:flex;flex-direction:column;gap:5px">'+
        (sj.length?sj.map(function(j){
          var ni=JOB_STAGES.indexOf(j.status)+1;
          var ns=ni<JOB_STAGES.length?JOB_STAGES[ni]:'';
          return '<div style="background:var(--bg1);border:1px solid var(--b2);border-left:3px solid '+(JOB_STAGE_COLORS[j.status]||'#94a3b8')+';border-radius:6px;padding:7px;cursor:pointer" data-edit-job="'+j.id+'">'+
            '<div style="font-size:10px;font-weight:700">'+j.ref+'</div>'+
            '<div style="font-size:9px;color:var(--accent)">'+j.vesselName+'</div>'+
            '<div style="font-size:9px;color:var(--t3)">'+j.clientName+'</div>'+
            '<div style="font-size:10px;font-weight:700;color:var(--ok);font-family:var(--fm)">₹'+j.value.toLocaleString('en-IN')+'</div>'+
            (ns?'<button class="btn btn-outline btn-sm" style="font-size:8px;padding:2px 5px;margin-top:4px;width:100%" data-advance-job="'+j.id+'" onclick="event.stopPropagation()" >→ '+ns+'</button>':'')+
          '</div>';
        }).join(''):'<div style="font-size:10px;color:var(--t3);text-align:center;padding:14px">—</div>')+
        '</div></div>';
    }).join('')+'</div></div>';
  var archiveHtml=archive.length?'<div style="margin-top:14px"><div style="font-size:10px;font-weight:700;color:var(--t3);text-transform:uppercase;margin-bottom:8px">Completed / Archived ('+archive.length+')</div><div class="data-card"><table><thead><tr><th>Ref</th><th>Vessel</th><th>Client</th><th>Value</th><th>Status</th></tr></thead><tbody>'+archive.slice().reverse().map(function(j){ return '<tr><td style="font-weight:700;font-size:11px">'+j.ref+'</td><td>'+j.vesselName+'</td><td>'+j.clientName+'</td><td style="font-family:var(--fm)">₹'+j.value.toLocaleString('en-IN')+'</td><td><span class="chip chip-ok" style="font-size:9px">'+j.status+'</span></td></tr>'; }).join('')+'</tbody></table></div></div>':'';
  el.innerHTML=pipelineHtml+archiveHtml;
}

function advanceJob(id) {
  var j=(DB.jobs||[]).find(function(x){ return x.id===id; }); if(!j) return;
  var i=JOB_STAGES.indexOf(j.status);
  if(i<0||i>=JOB_STAGES.length-1) return;
  j.status=JOB_STAGES[i+1];
  saveDB(); renderJobBoard();
  toast(j.ref+' → '+j.status);
}

function editJob(id) {
  var j=(DB.jobs||[]).find(function(x){ return x.id===id; }); if(!j) return;
  openNewJob();
  setTimeout(function(){
    document.getElementById('job-id').value=j.id;
    document.getElementById('job-ref').value=j.ref;
    document.getElementById('job-vessel').value=j.vessel;
    document.getElementById('job-client').value=j.client;
    document.getElementById('job-type').value=j.type;
    document.getElementById('job-from').value=j.from||'';
    document.getElementById('job-to').value=j.to||'';
    document.getElementById('job-start').value=j.start||'';
    document.getElementById('job-end').value=j.end||'';
    document.getElementById('job-value').value=j.value||0;
    document.getElementById('job-status').value=j.status;
    document.getElementById('job-barge').value=j.barge||'';
    document.getElementById('job-rem').value=j.rem||'';
    document.getElementById('job-modal-title').textContent='Edit Job — '+j.ref;
  }, 100);
}

/* ══════════════════════════════════════════════════════════════
   DRILL RECORDS (SOLAS)
══════════════════════════════════════════════════════════════ */
var DRILL_INTERVALS={'Fire Drill':30,'Abandon Ship Drill':30,'MOB Drill':90,'Enclosed Space Entry Drill':60,'Oil Spill Drill':180,'Emergency Steering Drill':90,'Flooding/Damage Control Drill':90};

function renderDrills() {
  var el=document.getElementById('drills-content'); if(!el) return;
  var vf=document.getElementById('drill-vessel-filter');
  if(vf&&vf.options.length<=1){ (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vf.appendChild(o); }); }
  var fil=vf?vf.value:'';
  DB.drillRecords=DB.drillRecords||[];
  var records=DB.drillRecords.filter(function(d){ return !fil||d.vessel===fil; });
  var nb=document.getElementById('nb-drills');
  var overdue=0;
  Object.keys(DRILL_INTERVALS).forEach(function(dt){
    (DB.vessels||[]).forEach(function(v){
      var last=DB.drillRecords.filter(function(d){ return d.vessel===v.id&&d.type===dt&&d.result==='Satisfactory'; }).sort(function(a,b){ return b.date>a.date?1:-1; })[0];
      var intervalMs=DRILL_INTERVALS[dt]*86400000;
      if(!last||daysLeft(new Date(new Date(last.date).getTime()+intervalMs).toISOString().split('T')[0])<0) overdue++;
    });
  });
  if(nb){ nb.textContent=overdue>0?overdue+' due':(DB.vessels||[]).length>0?'OK':'0'; nb.style.background=overdue>0?'var(--warn)':'var(--ok)'; }
  var kpi=document.getElementById('drills-kpi');
  if(kpi){
    var sat=records.filter(function(d){ return d.result==='Satisfactory'; }).length;
    var nimp=records.filter(function(d){ return d.result==='Needs Improvement'; }).length;
    kpi.innerHTML=[
      {label:'Total Drills',val:records.length,bg:'#eff6ff',c:'#1d4ed8'},
      {label:'Satisfactory',val:sat,bg:'#f0fdf4',c:'#15803d'},
      {label:'Needs Work',val:nimp,bg:'#fefce8',c:'#854d0e'},
      {label:'Overdue',val:overdue,bg:overdue>0?'#fef2f2':'#f8fafc',c:overdue>0?'#dc2626':'var(--t3)'},
    ].map(function(k){ return '<div style="background:'+k.bg+';border-radius:12px;padding:14px 16px"><div style="font-size:9px;font-weight:700;text-transform:uppercase;color:var(--t3);margin-bottom:4px">'+k.label+'</div><div style="font-size:20px;font-weight:800;color:'+k.c+';font-family:var(--fm)">'+k.val+'</div></div>'; }).join('');
  }
  if(!records.length){ el.innerHTML='<div class="empty">No drill records yet.</div>'; return; }
  var rc={Satisfactory:'chip-ok','Needs Improvement':'chip-warn','Repeat Required':'chip-err'};
  el.innerHTML='<div class="data-card"><table><thead><tr><th>Date</th><th>Vessel</th><th>Drill Type</th><th>Duration</th><th>Master</th><th>Result</th><th>Next Due</th></tr></thead><tbody>'+
    records.slice().reverse().map(function(d){
      return '<tr><td style="font-family:var(--fm);font-size:10px">'+d.date+(d.time?' '+d.time:'')+'</td><td><strong>'+vname(d.vessel)+'</strong></td><td style="font-size:10px">'+d.type+'</td><td style="font-family:var(--fm);font-size:10px">'+(d.duration?d.duration+' min':'—')+'</td><td style="font-size:10px">'+d.master+'</td><td><span class="chip '+(rc[d.result]||'chip-muted')+'" style="font-size:9px">'+d.result+'</span></td><td>'+chipExpiry(d.nextDue)+'</td></tr>';
    }).join('')+'</tbody></table></div>';
}

function saveDrill() {
  var vessel=val('drill-vessel'); if(!vessel){ uiAlert('Select vessel'); return; }
  var date=val('drill-date');     if(!date){   uiAlert('Enter date'); return; }
  var master=val('drill-master').trim(); if(!master){ uiAlert('Enter master name'); return; }
  DB.drillRecords=DB.drillRecords||[];
  DB.drillRecords.push(meta({id:uid(),vessel,date,time:val('drill-time'),type:val('drill-type'),
    duration:val('drill-duration'),crew:val('drill-crew'),master,
    result:val('drill-result'),obs:val('drill-obs'),nextDue:val('drill-next')}));
  saveDB(); closeModal('m-drill'); renderDrills();
  audit('Drill logged: '+val('drill-type')+' — '+vname(vessel),'var(--ok)');
  toast('Drill record saved');
  clearFields(['drill-crew','drill-master','drill-obs','drill-duration','drill-next']);
}

/* ══════════════════════════════════════════════════════════════
   INCIDENT / NEAR-MISS LOG
══════════════════════════════════════════════════════════════ */
function renderIncidents() {
  var el=document.getElementById('incidents-content'); if(!el) return;
  var vf=document.getElementById('incident-vessel-filter');
  if(vf&&vf.options.length<=1){ (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vf.appendChild(o); }); }
  var fil=vf?vf.value:'';
  DB.incidents=DB.incidents||[];
  var records=DB.incidents.filter(function(i){ return !fil||i.vessel===fil; });
  var nb=document.getElementById('nb-incidents');
  var open=DB.incidents.filter(function(i){ return i.status==='Open'; }).length;
  if(nb){ nb.textContent=open>0?open+' open':(DB.incidents.length||'0'); nb.style.background=open>0?'var(--err)':''; }
  if(!records.length){ el.innerHTML='<div class="empty">No incident records. All incidents and near-misses should be logged here.</div>'; return; }
  var sc={Open:'chip-err',Closed:'chip-ok',Reported:'chip-warn'};
  var sev={'Near-Miss':'chip-warn',Minor:'chip-warn',Moderate:'chip-err',Serious:'chip-err',Critical:'chip-err'};
  el.innerHTML='<div class="data-card"><table><thead><tr><th>Date</th><th>Vessel</th><th>Type</th><th>Severity</th><th>Reporter</th><th>DG Report?</th><th>Status</th><th></th></tr></thead><tbody>'+
    records.slice().reverse().map(function(inc){
      return '<tr>'+
        '<td style="font-family:var(--fm);font-size:10px">'+inc.date+'</td>'+
        '<td><strong>'+vname(inc.vessel)+'</strong></td>'+
        '<td style="font-size:10px">'+inc.type+'</td>'+
        '<td><span class="chip '+(sev[inc.severity]||'chip-muted')+'" style="font-size:9px">'+inc.severity+'</span></td>'+
        '<td style="font-size:10px">'+inc.reporter+'</td>'+
        '<td><span class="chip '+(inc.reportable==='Yes'?'chip-err':inc.reportable==='Under Review'?'chip-warn':'chip-muted')+'" style="font-size:9px">'+inc.reportable+'</span></td>'+
        '<td><span class="chip '+(sc[inc.status]||'chip-muted')+'" style="font-size:9px">'+inc.status+'</span></td>'+
        '<td><button class="btn btn-outline btn-sm" style="font-size:9px" data-view-incident="'+inc.id+'" style="cursor:pointer">View</button></td>'+
        '</tr>';
    }).join('')+'</tbody></table></div>';
}

function saveIncident() {
  var vessel=val('inc-vessel'); if(!vessel){ uiAlert('Select vessel'); return; }
  var date=val('inc-date');     if(!date){   uiAlert('Enter date'); return; }
  var desc=val('inc-desc').trim(); if(!desc){ uiAlert('Describe the incident'); return; }
  DB.incidents=DB.incidents||[];
  var existId=val('inc-id');
  var obj=meta({id:existId||uid(),vessel,date,time:val('inc-time'),type:val('inc-type'),
    severity:val('inc-severity'),location:val('inc-location'),desc,
    persons:val('inc-persons'),action:val('inc-action'),cause:val('inc-cause'),
    reporter:val('inc-reporter'),corrective:val('inc-corrective'),
    reportable:val('inc-reportable'),status:val('inc-status')});
  if(existId){ var idx=DB.incidents.findIndex(function(i){ return i.id===existId; }); if(idx>=0) DB.incidents[idx]=obj; }
  else DB.incidents.push(obj);
  saveDB(); closeModal('m-incident'); renderIncidents();
  audit('Incident logged: '+val('inc-type')+' ('+val('inc-severity')+') — '+vname(vessel),val('inc-severity')==='Critical'||val('inc-severity')==='Serious'?'var(--err)':'var(--warn)');
  toast('Incident record saved');
  clearFields(['inc-location','inc-desc','inc-persons','inc-action','inc-reporter','inc-corrective']);
  document.getElementById('inc-id').value='';
}

function viewIncident(id) {
  var inc=(DB.incidents||[]).find(function(i){ return i.id===id; }); if(!inc) return;
  var m=document.createElement('div'); m.className='overlay on';
  m.innerHTML='<div class="modal modal-wide" style="max-width:600px;max-height:88vh;overflow-y:auto">'+
    '<div class="modal-hdr"><div class="modal-title">Incident — '+inc.date+'</div>'+
    '<button class="modal-close" onclick="this.closest(\".overlay\").remove()">✕</button></div>'+
    '<div style="padding:20px;display:flex;flex-direction:column;gap:10px">'+
    '<div class="fr2"><div><label class="fl">Vessel</label><div class="fi" style="background:var(--bg2)">'+vname(inc.vessel)+'</div></div>'+
    '<div><label class="fl">Type / Severity</label><div class="fi" style="background:var(--bg2)">'+inc.type+' — '+inc.severity+'</div></div></div>'+
    '<div><label class="fl">Description</label><div style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:10px;font-size:11px;white-space:pre-wrap">'+inc.desc+'</div></div>'+
    (inc.persons?'<div><label class="fl">Persons Involved</label><div style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:10px;font-size:11px">'+inc.persons+'</div></div>':'')+
    (inc.action?'<div><label class="fl">Immediate Action</label><div style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:10px;font-size:11px">'+inc.action+'</div></div>':'')+
    (inc.corrective?'<div><label class="fl">Corrective Action</label><div style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:10px;font-size:11px">'+inc.corrective+'</div></div>':'')+
    '<div style="display:flex;gap:8px;margin-top:4px">'+
    '<button class="btn btn-primary btn-sm" data-close-incident="'+inc.id+'">' + 'Mark Closed</button>'+
    '<button class="btn btn-sm" style="background:#7c3aed;color:#fff" onclick="raiseDeficiencyFromIncident(\''+inc.id+'\')">↪ Raise Deficiency</button>'+
    '<button class="btn btn-ghost btn-sm" onclick="this.closest(\".overlay\").remove()">Close</button></div>'+
    '</div></div>';
  document.body.appendChild(m);
}

/* PAGE HOOKS */
PAGE_TITLES['invoices']='Invoices'; PAGE_HOOKS['invoices']='renderInvoices';
PAGE_TITLES['jobs']='Charter / Job Board'; PAGE_HOOKS['jobs']='renderJobBoard';
PAGE_TITLES['drills']='Drill Records'; PAGE_HOOKS['drills']='renderDrills';
PAGE_TITLES['incidents']='Incident Log'; PAGE_HOOKS['incidents']='renderIncidents';

/* INIT */
if(!DB.invoices) DB.invoices=[];
if(!DB.expenses) DB.expenses=[];
if(!DB.jobs) DB.jobs=[];
if(!DB.drillRecords) DB.drillRecords=[];
if(!DB.incidents) DB.incidents=[];



/* ══════════════════════════════════════════════════════════════
   UNIVERSAL "OTHER" FIELD TOGGLE
══════════════════════════════════════════════════════════════ */
function toggleOtherField(selectId, wrapId) {
  var sel  = document.getElementById(selectId);
  var wrap = document.getElementById(wrapId);
  if (!sel || !wrap) return;
  var show = sel.value === 'Other' || sel.value === 'Other (specify)' || sel.value === 'Other (specify below)';
  wrap.style.display = show ? 'block' : 'none';
}

/* ══════════════════════════════════════════════════════════════
   COMPANY: TWO TYPES + LOGO + LETTERHEAD + ACTIVE COMPANY SWITCH
══════════════════════════════════════════════════════════════ */
var _activeCompanyId = null;

function getActiveCompany() {
  if (_activeCompanyId) {
    var co = (DB.companies||[]).find(function(c){ return c.id === _activeCompanyId; });
    if (co) return co;
  }
  return DB.companies && DB.companies.length ? DB.companies[0] : null;
}

function switchActiveCompany(id) {
  _activeCompanyId = id;
  var co = getActiveCompany();
  if (!co) return;
  // Update topbar branding
  var nameEl = document.getElementById('sb-company-name');
  if (nameEl) nameEl.textContent = co.name;
  // Update letterhead preview
  applyCompanyBranding(co);
  audit('Switched active company to: ' + co.name, 'var(--accent)');
  toast('Active company: ' + co.name, 'var(--ok)');
  renderCompanies();
}

function applyCompanyBranding(co) {
  if (!co) return;
  // Update logo in topbar if present
  var logoEl = document.getElementById('company-logo-img');
  if (logoEl) {
    if (co.logo) { logoEl.src = co.logo; logoEl.style.display = ''; }
    else logoEl.style.display = 'none';
  }
}

/* ══════════════════════════════════════════════════════════════
   CUSTOM CATEGORIES SYSTEM
══════════════════════════════════════════════════════════════ */
var CAT_DEFAULTS = {
  vesselTypes:      ['Harbour Tug','Ocean Tug','Anchor Handling Tug','Salvage Tug','Cargo Barge','Deck Barge','Jack Up Barge','Pontoon','Steel Boat','Wooden Boat','Dredger','Crane Barge','Survey Vessel','IRS Classed Vessel','Coastal Vessel','Non-IRS / Local Craft'],
  crewRoles:        ['Master','Chief Officer','Second Officer','Chief Engineer','Second Engineer','Bosun','AB Seaman','OS Seaman','Oiler','Fireman','Cook','Cleaner','Deck Hand','Engineer'],
  visitTypes:       ['Mechanical Inspection','Electrical Work','Carpentry / Joinery','Survey / Class Inspection','Safety Inspection','Dry Dock Supervision','Engine Overhaul','Navigation Equipment Service','Hull Inspection','Client Visit'],
  maintenanceTypes: ['Engine','Hull','Electrical','Navigation Equipment','Safety Equipment','Deck Equipment','Towing Equipment','Anchor & Mooring','Paint & Coating','Miscellaneous'],
  deficiencyTypes:  ['Safety Equipment','Structural','Mechanical','Electrical','Navigation','Crew Certificate','Document','Environmental','Other'],
  ports:            ['Sikka Port','Bedi Port','Rozi Port','Kandla Port','Navlakhi Port','Mundra Port','Sanghi Port','Mumbai Port','JNPT','Nhava Sheva','Pipavav','Hazira','Magdalla'],
  companyTags:      ['Client','Supplier','Agent','Insurance Company','Surveyor / Inspector','Contractor','Bank / Financial Institution','Port Authority / MMD'],
  materialUnits:    ['Ltrs','KG','Nos','Pairs','Sets','Rolls','Bags','Boxes','Metres','LS'],
  currencies:       ['INR (₹)','USD ($)','EUR (€)','AED (د.إ)'],
  spareCategories:  ['Engine Parts','Deck Equipment','Safety Equipment','Electrical','Hydraulics','Ropes & Wires','Consumables','Tools','Navigation','Miscellaneous'],
  vendorCategories: ['Engine Parts','Electrical','Mechanical','Fuel Supplier','Safety Equipment','Paint & Coating','Navigation Equipment','Carpentry','Rope & Mooring','Survey Agency','General Stores','Other'],
  deficiencySources:['Port State Inspection','Flag State Inspection','Internal Audit','Class Survey','Owner Inspection'],
  expenseCategories:['Crew Ration','Travel / Ticket','Market Purchase','Medical','Stationery','Repairs','Fuel (Petty)','Courier','Telephone / Internet','Bank Charges','Government Fees','Agency Charges','Towing Charges','Misc'],
  equipmentTypes:   ['Radar','GPS','AIS','GMDSS','Echo Sounder','Autopilot','VHF Radio','EPIRB','SART','Magnetic Compass','Gyro Compass','Navtex','Speed Log','Wind Indicator','Searchlight','Engine Telegraph','Fire Alarm Panel','Steering Gear','Anemometer','BNWAS','Other'],
  equipChangeTypes: ['Replacement (Failure)','Upgrade','Overhaul / Repair','New Installation','Removal'],
  workOrderCats:    ['Anchor Handling','Towing','Berthing Assist','Standby / Escort','Salvage','Dredging Support','Cargo Transfer','Other'],
  charterTypes:     ['Monthly Charter','Yearly Charter','Voyage Charter','Daily Hire','Spot Hire','BOT'],
  incidentTypes:    ['Near-Miss (No Injury/Damage)','Personal Injury','Property Damage','Environmental (Pollution)','Fire / Explosion','Collision / Contact','Grounding','Equipment Failure','Security','Other'],
  incidentCauses:   ['Human Error','Equipment Failure','Procedural Non-Compliance','Weather / Environment','Material Defect','Inadequate Training','Communication Failure','Fatigue','External Factor'],
  drillTypes:       ['Fire Drill','Abandon Ship Drill','Man Overboard (MOB) Drill','Enclosed Space Entry Drill','Oil Spill / Pollution Drill','Collision Drill','Grounding Drill','Emergency Steering Drill'],
  jobTypes:         ['Towing','Charter Hire','Survey Support','Salvage','Dredging','Cargo','Pilotage Support','Other'],
  leaveTypes:       ['Annual Leave','Medical Leave','Emergency Leave','Maternity Leave','Unpaid Leave','Shore Leave'],
  taskCategories:   ['Administrative','Maintenance Follow-up','Documentation','Procurement','Compliance','Crew Matter','Client Follow-up','Other'],
  fuelGrades:       ['HSD','MGO','Lube Oil','Hydraulic Oil','Grease','Other'],
  nokRelations:     ['Spouse / Wife','Father','Mother','Son','Daughter','Brother','Sister','Other'],
  departments:      ['Operations','Accounts','Technical','HR','Procurement','Management','Safety / QHSE'],
  visaPaymentModes: ['Bank Transfer','Cash','UPI','Cheque','Company Card'],
  vesselCategories: ['Tug Boat','Barge','Steel Boat','Survey Boat','Jack Up / Pontoon','Dredger','Survey Vessel','Crane Barge','Supply Vessel','Other'],
};

function getCategories(key) {
  if (!DB.customCategories) DB.customCategories = {};
  return DB.customCategories[key] || CAT_DEFAULTS[key] || [];
}

function renderCategoryManager() {
  var el = document.getElementById('cat-manager-content');
  if (!el) return;
  var catKeys = Object.keys(CAT_DEFAULTS);
  var labels = {
    vesselTypes:'Vessel Types', crewRoles:'Crew Roles / Ranks', visitTypes:'Visit Types',
    maintenanceTypes:'Maintenance Categories', deficiencyTypes:'Deficiency Types',
    ports:'Ports & Locations', companyTags:'Company Relationship Types',
    materialUnits:'Material Units', currencies:'Currencies',
    spareCategories:'Spare / Inventory Categories', vendorCategories:'Vendor Categories',
    deficiencySources:'Deficiency Sources', expenseCategories:'Expense Categories',
    equipmentTypes:'Equipment Types', equipChangeTypes:'Equipment Change Types',
    workOrderCats:'Work Order Categories', charterTypes:'Charter Types',
    incidentTypes:'Incident Types', incidentCauses:'Incident Causes',
    drillTypes:'Drill Types', jobTypes:'Job Types', leaveTypes:'Leave Types',
    taskCategories:'Task Categories', fuelGrades:'Fuel / Bunker Grades',
    nokRelations:'Next-of-Kin Relations', departments:'Departments / Sections',
    visaPaymentModes:'Payment Modes', vesselCategories:'Vessel Categories'
  };
  el.innerHTML = catKeys.map(function(key) {
    var cats = getCategories(key);
    return '<div class="data-card" style="margin-bottom:12px;padding:14px">'+
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">'+
        '<div style="font-size:11px;font-weight:700;color:var(--t1)">'+(labels[key]||key)+'</div>'+
        '<div style="display:flex;gap:6px">'+
          '<input class="fi" id="cat-new-'+key+'" placeholder="Add new item..." style="width:200px;font-size:11px;padding:5px 8px"/>'+
          '<button class="btn btn-primary btn-sm" data-add-cat="'+key+'" onclick="addCategoryBtn(this)">+ Add</button>'+
        '</div>'+
      '</div>'+
      '<div style="display:flex;flex-wrap:wrap;gap:5px">'+
        cats.map(function(c, i) {
          return '<span style="display:inline-flex;align-items:center;gap:4px;background:var(--s3);border:1px solid var(--b2);border-radius:16px;padding:3px 10px;font-size:10px;font-weight:600">'+
            c+
            '<button data-del-cat-key="'+key+'" data-del-cat-idx="'+i+'" onclick="deleteCategoryBtn(this)" style="background:none;border:none;cursor:pointer;color:var(--err);font-size:11px;padding:0;margin-left:2px;line-height:1">✕</button>'+
          '</span>';
        }).join('')+
      '</div>'+
    '</div>';
  }).join('');
}

function addCategoryBtn(btn) { addCategory(btn.getAttribute('data-add-cat')); }
function deleteCategoryBtn(btn) { deleteCategory(btn.getAttribute('data-del-cat-key'), parseInt(btn.getAttribute('data-del-cat-idx'))); }
function addCategory(key) {
  var inp = document.getElementById('cat-new-'+key);
  if (!inp) return;
  var val = inp.value.trim();
  if (!val) { uiAlert('Enter a value to add'); return; }
  if (!DB.customCategories) DB.customCategories = {};
  if (!DB.customCategories[key]) DB.customCategories[key] = CAT_DEFAULTS[key] ? CAT_DEFAULTS[key].slice() : [];
  if (DB.customCategories[key].indexOf(val) !== -1) { uiAlert('Already exists'); return; }
  DB.customCategories[key].push(val);
  saveDB(); renderCategoryManager();
  inp.value = '';
  toast('Added: ' + val);
  refreshDynamicSelects(key);
}

function deleteCategory(key, idx) {
  if (!DB.customCategories) DB.customCategories = {};
  if (!DB.customCategories[key]) DB.customCategories[key] = (CAT_DEFAULTS[key]||[]).slice();
  if (!confirm('Remove "'+DB.customCategories[key][idx]+'"?')) return;
  DB.customCategories[key].splice(idx, 1);
  saveDB(); renderCategoryManager();
  refreshDynamicSelects(key);
  toast('Category removed');
}

function refreshDynamicSelects(key) {
  var cats = getCategories(key);
  if (key === 'ports') fillTideLocSelects();
  if (key === 'crewRoles') {
    var sel = document.getElementById('cr-role');
    if (sel) {
      var cur = sel.value;
      sel.innerHTML = cats.map(function(c){ return '<option>'+c+'</option>'; }).join('') + '<option value="Other">Other (specify)</option>';
      sel.value = cur;
    }
  }
  if (key === 'spareCategories') fillSpareCategorySelect();
  if (key === 'vendorCategories') fillVendorCategorySelect();
  // refill any dynamic select mapped to this category key
  try { Object.keys(SELECT_CAT_MAP).forEach(function(id){ if (SELECT_CAT_MAP[id]===key) fillDynamicSelect(id); }); } catch(e){}
}

/* ══════════════════════════════════════════════════════════════
   GENERIC DYNAMIC SELECT SYSTEM
   Maps dropdown ids to managed category keys. Every registered
   select is filled from its category list (custom or default),
   preserving the current value, a leading placeholder, and any
   trailing 'Other' option.
══════════════════════════════════════════════════════════════ */
var SELECT_CAT_MAP = {
  // category/type dropdowns -> managed category key
  'sp-cat':'spareCategories', 'sp-cat-filter':'spareCategories',
  'vn-cat':'vendorCategories', 'vendor-cat-filter':'vendorCategories',
  'df-src':'deficiencySources', 'ed-src':'deficiencySources',
  'exp-cat':'expenseCategories', 'se-cat':'expenseCategories', 'exp-cat-filter':'expenseCategories', 'ed-cat':'expenseCategories',
  'ec-type':'equipmentTypes',
  'ec-change-type':'equipChangeTypes',
  'm-type':'maintenanceTypes', 'ed-type':'maintenanceTypes',
  'wo-cat':'workOrderCats',
  'wo-charter-type':'charterTypes',
  'inc-type':'incidentTypes',
  'inc-cause':'incidentCauses',
  'drill-type':'drillTypes',
  'job-type':'jobTypes',
  'leave-type':'leaveTypes',
  'tl-cat':'taskCategories',
  'br-grade':'fuelGrades',
  'nok-rel':'nokRelations',
  'os-dept':'departments',
  'sp-mode':'visaPaymentModes',
  'v-cat':'vesselCategories',
  // units everywhere -> materialUnits
  'sp-unit':'materialUnits', 'mp-unit':'materialUnits', 'mr-unit':'materialUnits', 'mmr-unit':'materialUnits', 'ed-unit':'materialUnits',
  // vessel/visit/crew already-managed sets
  'v-type':'vesselTypes', 'ed-type-vessel':'vesselTypes',
  'vi-role':'visitTypes', 'ed-role-visit':'visitTypes',
  'cr-role':'crewRoles', 'hc-role':'crewRoles', 'ec-role':'crewRoles', 'ed-role':'crewRoles'
};
/* Selects that need a leading "— Select —" placeholder kept */
var SELECT_PLACEHOLDER = {'sp-cat':'— Select —','exp-cat':'— Select —','se-cat':'— Select —','inc-cause':'— Select —','v-cat':'— Select Category —','v-type':'— Select Vessel Type —'};
/* Selects whose filter versions need an "All ..." leading option */
var SELECT_ALL_OPT = {'sp-cat-filter':'All Categories','vendor-cat-filter':'All Categories','exp-cat-filter':'All Categories'};
/* Selects that keep a trailing "Other" */
var SELECT_TRAILING_OTHER = {'vn-cat':1,'cr-role':1,'m-type':0};

function fillDynamicSelect(id) {
  var sel = document.getElementById(id);
  if (!sel) return;
  var key = SELECT_CAT_MAP[id];
  if (!key) return;
  var cats = getCategories(key);
  var cur = sel.value;
  var html = '';
  if (SELECT_ALL_OPT[id]) html += '<option value="">'+SELECT_ALL_OPT[id]+'</option>';
  else if (SELECT_PLACEHOLDER[id]) html += '<option value="">'+SELECT_PLACEHOLDER[id]+'</option>';
  html += cats.map(function(c){ return '<option>'+c+'</option>'; }).join('');
  if (SELECT_TRAILING_OTHER[id]) html += '<option value="Other">Other</option>';
  sel.innerHTML = html;
  if (cur) { sel.value = cur; if (sel.value !== cur && cur) { /* value no longer exists; leave default */ } }
}
function fillAllDynamicSelects() {
  Object.keys(SELECT_CAT_MAP).forEach(function(id){ try { fillDynamicSelect(id); } catch(e){} });
}
/* Back-compat shims for the earlier specific fillers */
function fillSpareCategorySelect(){ fillDynamicSelect('sp-cat'); }
function fillVendorCategorySelect(){ fillDynamicSelect('vn-cat'); }

/* ══════════════════════════════════════════════════════════════
   TIDE TABLE: CHART-ONLY, SAVED TO VAULT
══════════════════════════════════════════════════════════════ */

// Override saveTideChart to also save to DocVault
/* Legacy Tide Shims for back-compat */
window.saveTideChart = function() { toast('Tide predictions calculated via Lunar Astronomical Engine'); };
window.addTideLocation = function() {};
window.addTideEntry = function() {};
window.processTideCSV = function() {};

/* ══════════════════════════════════════════════════════════════
   INVOICE / OUTWARD CHALLAN: DATE-RANGE EXCEL EXPORT + VAULT SAVE
══════════════════════════════════════════════════════════════ */
function exportInvoiceExcel() {
  if (!canExportData()) { uiAlert('Export access restricted'); return; }
  if (!window.XLSX) { uiAlert('Excel library not loaded'); return; }
  var from  = (document.getElementById('inv-from-filter')||{}).value;
  var to    = (document.getElementById('inv-to-filter')||{}).value;
  var type  = (document.getElementById('inv-type-filter')||{}).value;
  var invs  = (DB.invoices||[]).filter(function(inv) {
    if (type && inv.docType !== type && inv.type !== type) return false;
    if (from && inv.date < from) return false;
    if (to   && inv.date > to)   return false;
    return true;
  });
  if (!invs.length) { uiAlert('No records found for the selected filters'); return; }
  var ws_data = [
    ['Document No.','Type','Date','Due Date','Client','GST Rate (%)','Subtotal (₹)','GST Amount (₹)','Total (₹)','Received (₹)','Balance (₹)','Status','Ref','By']
  ];
  invs.forEach(function(inv) {
    ws_data.push([
      inv.no, inv.docType||inv.type||'Invoice',
      inv.date, inv.due||'',
      inv.clientName, inv.gstRate||0,
      inv.subtotal||0, inv.gstAmt||0, inv.total||0,
      inv.received||0, (inv.total||0)-(inv.received||0),
      inv.status||'', inv.ref||'', inv._by||''
    ]);
  });
  // Item detail sheet
  var items_data = [['Document No.','Client','#','Description','Qty','Unit','Rate (₹)','Amount (₹)']];
  invs.forEach(function(inv) {
    (inv.items||[]).forEach(function(it, i) {
      items_data.push([inv.no, inv.clientName, i+1, it.desc, it.qty, it.unit, it.rate, it.amount]);
    });
  });
  var wb = XLSX.utils.book_new();
  var ws1 = XLSX.utils.aoa_to_sheet(ws_data);
  var ws2 = XLSX.utils.aoa_to_sheet(items_data);
  // Column widths
  ws1['!cols'] = [{wch:18},{wch:16},{wch:12},{wch:12},{wch:25},{wch:10},{wch:14},{wch:14},{wch:14},{wch:14},{wch:14},{wch:12},{wch:16},{wch:12}];
  ws2['!cols'] = [{wch:18},{wch:25},{wch:4},{wch:40},{wch:8},{wch:8},{wch:14},{wch:14}];
  XLSX.utils.book_append_sheet(wb, ws1, 'Invoices');
  XLSX.utils.book_append_sheet(wb, ws2, 'Line Items');
  var fname = 'Invoices_'+(type||'All')+'_'+(from||'')+(to?'_to_'+to:'')+'.xlsx';
  XLSX.writeFile(wb, fname);
  // Save to DocVault
  DB.vaultFolders = DB.vaultFolders||[];
  var folder = DB.vaultFolders.find(function(f){ return f.name==='Invoice Exports'; });
  if (!folder) { folder={id:uid(),name:'Invoice Exports',cat:'Commercial',files:[]}; DB.vaultFolders.push(folder); }
  folder.files = folder.files||[];
  folder.files.push({name:fname, type:'excel-export', date:today(), count:invs.length, by:CU?CU.user:''});
  saveDB();
  audit('Invoice Excel exported: '+fname+' ('+invs.length+' records)', 'var(--ok)');
  toast('Excel exported: ' + fname);
}

// Patch renderInvoices to use type filter
var _origRenderInvoices = renderInvoices;
renderInvoices = function() {
  _origRenderInvoices();
  // Filter by type and date if filters exist
  var el = document.getElementById('invoices-content'); if (!el) return;
  var typeF = (document.getElementById('inv-type-filter')||{}).value;
  var fromF = (document.getElementById('inv-from-filter')||{}).value;
  var toF   = (document.getElementById('inv-to-filter')||{}).value;
  if (!typeF && !fromF && !toF) return; // no filter applied, original already rendered
  var invs = (DB.invoices||[]).filter(function(inv) {
    if (typeF && (inv.docType||inv.type||'Invoice') !== typeF) return false;
    if (fromF && inv.date < fromF) return false;
    if (toF   && inv.date > toF)   return false;
    return true;
  });
  if (!invs.length) { el.innerHTML='<div class="empty">No records match the selected filters.</div>'; return; }
};

// Save docType on invoice save
var _origGatherInvData = gatherInvData;
gatherInvData = function() {
  var d = _origGatherInvData();
  if (!d) return null;
  d.docType = (document.getElementById('inv-doc-type')||{}).value || 'Invoice';
  return d;
};

/* ══════════════════════════════════════════════════════════════
   UNREGISTERED VENDOR BANK DETAILS
══════════════════════════════════════════════════════════════ */
function renderVendorBanks() {
  var el = document.getElementById('vendor-banks-content'); if (!el) return;
  DB.vendorBanks = DB.vendorBanks||[];
  if (!DB.vendorBanks.length) { el.innerHTML='<div class="empty">No unregistered vendor bank details saved yet.</div>'; return; }
  el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px">' +
    DB.vendorBanks.map(function(v, i) {
      return '<div style="background:var(--bg1);border:1px solid var(--b2);border-radius:12px;overflow:hidden">' +
        (v.photo ? '<div style="height:80px;background:var(--s3);display:flex;align-items:center;justify-content:center;overflow:hidden;border-bottom:1px solid var(--b2)"><img src="'+v.photo+'" style="width:100%;height:100%;object-fit:cover"/></div>' : '') +
        '<div style="padding:12px">' +
          '<div style="font-size:12px;font-weight:700;color:var(--t1)">'+v.name+'</div>' +
          (v.mobile?'<div style="font-size:10px;color:var(--t2);margin-top:2px">📞 '+v.mobile+'</div>':'')+
          '<div style="margin-top:8px;background:var(--bg2);border-radius:6px;padding:8px;font-size:10px;font-family:var(--fm);line-height:1.8">'+
            '<div>Bank: <strong>'+v.bank+'</strong></div>'+
            '<div>A/C: <strong>'+v.acc+'</strong></div>'+
            '<div>IFSC: <strong>'+v.ifsc+'</strong></div>'+
            (v.upi?'<div>UPI: <strong>'+v.upi+'</strong></div>':'')+
          '</div>'+
          '<div style="display:flex;gap:6px;margin-top:8px">'+
            '<button class="btn btn-ghost btn-sm" style="font-size:9px;color:var(--err)" onclick="delVendorBank('+i+')">Remove</button>'+
          '</div>'+
        '</div>'+
      '</div>';
    }).join('') + '</div>';
}

function saveVendorBank() {
  var name = (document.getElementById('vb-name')||{}).value||''; if (!name.trim()) { uiAlert('Enter vendor name'); return; }
  var bank = (document.getElementById('vb-bank')||{}).value||''; if (!bank.trim()) { uiAlert('Enter bank name'); return; }
  var acc  = (document.getElementById('vb-acc')||{}).value||'';  if (!acc.trim())  { uiAlert('Enter account number'); return; }
  var ifsc = (document.getElementById('vb-ifsc')||{}).value||''; if (!ifsc.trim()) { uiAlert('Enter IFSC code'); return; }
  var photoFile = document.getElementById('vb-photo') && document.getElementById('vb-photo').files[0];
  function doSave(photoData) {
    DB.vendorBanks = DB.vendorBanks||[];
    DB.vendorBanks.push(meta({id:uid(),name:name.trim(),mobile:(document.getElementById('vb-mobile')||{}).value||'',
      bank:bank.trim(),acc:acc.trim(),ifsc:ifsc.trim(),
      upi:(document.getElementById('vb-upi')||{}).value||'',
      panOrAadhar:(document.getElementById('vb-pan')||{}).value||'',
      notes:(document.getElementById('vb-notes')||{}).value||'',
      photo:photoData||''}));
    saveDB(); closeModal('m-vendor-bank'); renderVendorBanks();
    audit('Vendor bank details saved: '+name.trim(), 'var(--ok)'); toast('Vendor bank details saved');
    clearFields(['vb-name','vb-mobile','vb-bank','vb-acc','vb-ifsc','vb-upi','vb-pan','vb-notes']);
    if (document.getElementById('vb-photo')) document.getElementById('vb-photo').value='';
  }
  if (photoFile) {
    var r = new FileReader(); r.onload = function(e){ doSave(e.target.result); }; r.readAsDataURL(photoFile);
  } else { doSave(''); }
}

function delVendorBank(i) {
  if (!confirm('Remove this vendor bank record?')) return;
  DB.vendorBanks.splice(i,1); saveDB(); renderVendorBanks(); toast('Removed');
}

/* ══════════════════════════════════════════════════════════════
   PASSWORD MANAGER
══════════════════════════════════════════════════════════════ */
var _pwmgrVisible = false;

function renderPasswordManager() {
  var el = document.getElementById('pwmgr-content'); if (!el) return;
  DB.savedPasswords = DB.savedPasswords||[];
  // Check access
  var hasAccess = CU && (CU.role==='master'||CU.role==='admin');
  if (!hasAccess) {
    var allowed = (DB.masterConfig&&DB.masterConfig.pwmgrAccess)||[];
    hasAccess = allowed.indexOf(CU&&(CU.id||CU.user)) !== -1;
  }
  if (!hasAccess) { el.innerHTML='<div class="empty">🔒 Password Manager access restricted. Contact Admin to request access.</div>'; return; }
  if (!DB.savedPasswords.length) { el.innerHTML='<div class="empty">No saved passwords yet. Add your portal credentials to keep them secure.</div>'; return; }
  el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px">' +
    DB.savedPasswords.map(function(p, i) {
      return '<div style="background:var(--bg1);border:1px solid var(--b2);border-radius:12px;padding:14px">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">'+
          (p.favicon?'<img src="https://www.google.com/s2/favicons?domain='+encodeURIComponent(p.url||'')+'" style="width:16px;height:16px;border-radius:3px" onerror="this.style.display=&quot;none&quot;"/>':'<div style="width:16px;height:16px;border-radius:3px;background:var(--accent);display:flex;align-items:center;justify-content:center;font-size:9px;color:#fff">🔑</div>')+
          '<div><div style="font-size:12px;font-weight:700;color:var(--t1)">'+p.label+'</div>'+
          (p.company?'<div style="font-size:9px;color:var(--t3)">'+p.company+'</div>':'')+
          '</div>'+
        '</div>'+
        (p.url?'<div style="font-size:10px;color:var(--accent);margin-bottom:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><a href="'+p.url+'" target="_blank" style="color:inherit">🌐 '+p.url+'</a></div>':'')+
        '<div style="font-family:var(--fm);font-size:11px;line-height:1.8;background:var(--bg2);border-radius:6px;padding:8px">'+
          '<div>ID: <strong>'+p.userId+'</strong></div>'+
          '<div style="display:flex;align-items:center;gap:6px">Pwd: <strong id="pw-val-'+i+'" style="letter-spacing:2px">••••••••</strong>'+
          '<button data-pw-show="'+i+'" data-pw-b64="'+btoa(p.password||'')+'" onclick="togglePwShowBtn(this)" style="background:none;border:1px solid var(--b2);border-radius:4px;padding:1px 6px;font-size:9px;cursor:pointer">Show</button>'+
          '<button data-pw-copy="'+btoa(p.password||'')+'" onclick="copyPwBtn(this)" style="background:none;border:1px solid var(--b2);border-radius:4px;padding:1px 6px;font-size:9px;cursor:pointer">Copy</button>'+
          '</div>'+
          (p.secQ1?'<div style="font-size:9px;color:var(--t3)">Q: '+p.secQ1+'</div>':'')+
        '</div>'+
        '<div style="display:flex;gap:5px;margin-top:8px">'+
          '<button class="btn btn-ghost btn-sm" style="font-size:9px;color:var(--err)" onclick="delPassword('+i+')">Delete</button>'+
        '</div>'+
      '</div>';
    }).join('')+'</div>';
}

function togglePwShowBtn(btn) { togglePwShow(btn.getAttribute('data-pw-show'), btn.getAttribute('data-pw-b64')); }
function copyPwBtn(btn) { copyToClipboard(btn.getAttribute('data-pw-copy'), 'Password'); }
function togglePwShow(i, b64) {
  var el = document.getElementById('pw-val-'+i);
  if (!el) return;
  if (el.textContent.indexOf('•') !== -1) {
    try { el.textContent = atob(b64); el.style.letterSpacing='normal'; }
    catch(e) { el.textContent = b64; }
    setTimeout(function(){ if(el) { el.textContent='••••••••'; el.style.letterSpacing='2px'; } }, 8000);
  } else {
    el.textContent = '••••••••'; el.style.letterSpacing='2px';
  }
}

function copyToClipboard(b64, label) {
  try {
    var text = atob(b64);
    navigator.clipboard.writeText(text).then(function(){
      toast((label||'Text')+' copied to clipboard');
      setTimeout(function(){ /* clear clipboard hint */ }, 5000);
    }).catch(function(){ toast('Copy failed — show and copy manually', 'var(--warn)'); });
  } catch(e) { toast('Copy failed', 'var(--err)'); }
}

function savePassword() {
  var label  = (document.getElementById('pw-label')||{}).value||''; if (!label.trim()) { uiAlert('Enter a label for this portal'); return; }
  var userId = (document.getElementById('pw-userid')||{}).value||''; if (!userId.trim()) { uiAlert('Enter username / ID'); return; }
  var pwd    = (document.getElementById('pw-password')||{}).value||''; if (!pwd.trim()) { uiAlert('Enter password'); return; }
  DB.savedPasswords = DB.savedPasswords||[];
  DB.savedPasswords.push(meta({id:uid(),
    label:label.trim(), url:(document.getElementById('pw-url')||{}).value||'',
    company:(document.getElementById('pw-company')||{}).value||'',
    userId:userId.trim(), password:pwd,
    secQ1:(document.getElementById('pw-secq1')||{}).value||'',
    secA1:(document.getElementById('pw-seca1')||{}).value||'',
    notes:(document.getElementById('pw-notes')||{}).value||'',
    favicon:true
  }));
  saveDB(); closeModal('m-password'); renderPasswordManager();
  audit('Password saved for: '+label.trim(), 'var(--ok)');
  toast('Saved: '+label.trim());
  clearFields(['pw-label','pw-url','pw-company','pw-userid','pw-password','pw-secq1','pw-seca1','pw-notes']);
}

function delPassword(i) {
  if (!confirm('Delete this saved password? This cannot be undone.')) return;
  DB.savedPasswords.splice(i,1); saveDB(); renderPasswordManager(); toast('Password deleted');
}

/* ══════════════════════════════════════════════════════════════
   SIDEBAR CUSTOMISATION
══════════════════════════════════════════════════════════════ */
function renderSidebarCustomiser() {
  var el = document.getElementById('sidebar-customiser-content'); if (!el) return;
  var navItems = document.querySelectorAll('#sidebar .nav-item[data-page]');
  var hiddenPages = (DB.masterConfig&&DB.masterConfig.hiddenNavPages)||[];
  var items = Array.from(navItems).map(function(item) {
    var page = item.getAttribute('data-page');
    var clone = item.cloneNode(true);
    clone.querySelectorAll('.nav-badge').forEach(function(b){ b.remove(); });
    var label = clone.textContent.trim().replace(/\s+/g,' ');
    return { page:page, label:label, hidden:hiddenPages.indexOf(page)!==-1 };
  });
  el.innerHTML =
    '<div style="font-size:11px;color:var(--t3);margin-bottom:12px">Toggle items. Changes apply immediately and are saved.</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
    items.map(function(it) {
      return '<label style="display:flex;align-items:center;gap:8px;padding:7px 10px;background:var(--bg2);border-radius:6px;cursor:pointer;border:1px solid var(--b2)">' +
        '<input type="checkbox" '+(it.hidden?'':'checked')+' data-nav-page="'+it.page+'" onchange="toggleNavItemChk(this)" style="accent-color:var(--accent);width:14px;height:14px"/>' +
        '<span style="font-size:11px;color:var(--t1)">'+it.label+'</span>' +
        '</label>';
    }).join('') + '</div>';
}

function toggleNavItemChk(el) { toggleNavItem(el.getAttribute('data-nav-page'), el.checked); }

function toggleNavItem(page, visible) {
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.hiddenNavPages = DB.masterConfig.hiddenNavPages||[];
  if (visible) {
    DB.masterConfig.hiddenNavPages = DB.masterConfig.hiddenNavPages.filter(function(p){ return p!==page; });
  } else {
    if (DB.masterConfig.hiddenNavPages.indexOf(page)===-1) DB.masterConfig.hiddenNavPages.push(page);
  }
  saveDB();
  applyNavCustomisation();
  renderSidebarCustomiser();
}

function applyNavCustomisation() {
  var hidden = (DB.masterConfig&&DB.masterConfig.hiddenNavPages)||[];
  document.querySelectorAll('#sidebar .nav-item[data-page]').forEach(function(item) {
    var page = item.getAttribute('data-page');
    if (hidden.indexOf(page)!==-1) {
      item.style.setProperty('display','none','important');
    } else {
      item.style.removeProperty('display');
      var isAdminOnly  = item.classList.contains('admin-only');
      var isMasterOnly = item.classList.contains('master-only');
      if (CU) {
        if (isMasterOnly && CU.role!=='master') item.style.setProperty('display','none','important');
        else if (isAdminOnly && CU.role!=='master' && CU.role!=='admin') item.style.setProperty('display','none','important');
      }
    }
  });
}



/* ══════════════════════════════════════════════════════════════
   AUTO EXCEL EXPORT FOR ALL DATA SHEETS
══════════════════════════════════════════════════════════════ */
function exportAllSheets() {
  if (!canExportData()) { uiAlert('Export access restricted'); return; }
  if (!window.XLSX) { uiAlert('Excel library not loaded'); return; }
  var wb = XLSX.utils.book_new();
  var sheets = [
    { name:'Vessels',        data:buildVesselsSheet() },
    { name:'Crew',           data:buildCrewSheet() },
    { name:'Certificates',   data:buildCertsSheet() },
    { name:'Maintenance',    data:buildMaintSheet() },
    { name:'Deficiencies',   data:buildDefsSheet() },
    { name:'Bunker',         data:buildBunkerSheet() },
    { name:'Material Provided', data:buildMatSheet() },
    { name:'Invoices',       data:buildInvoicesSheet() },
    { name:'Purchase Orders',data:buildPOSheet() },
    { name:'Crew Leave',     data:buildLeaveSheet() },
    { name:'Drill Records',  data:buildDrillsSheet() },
    { name:'Incidents',      data:buildIncidentsSheet() },
    { name:'VTMS Log',       data:buildVTMSSheet() },
  ];
  sheets.forEach(function(s) {
    if (s.data && s.data.length > 1) {
      var ws = XLSX.utils.aoa_to_sheet(s.data);
      XLSX.utils.book_append_sheet(wb, ws, s.name);
    }
  });
  var fname = 'TugWatch_Export_'+today()+'.xlsx';
  XLSX.writeFile(wb, fname);
  audit('Full data export: '+fname, 'var(--ok)');
  toast('Full Excel export: '+fname);
}

function buildVesselsSheet() {
  var hdr = ['Name','Type','GRT','NRT','HP','Built Year','Flag','Port of Registry','IMO No.','Official No.','Class','Status'];
  return [hdr].concat((DB.vessels||[]).map(function(v){
    return [v.name,v.type,v.grt,v.nrt,v.hp,v.built,v.flag,v.por,v.imo,v.offno,v.class,v.status];
  }));
}
function buildCrewSheet() {
  var hdr = ['Name','Role','Vessel','Crew No.','INDOS','CDC','Mobile','Sign-On','Salary (₹)','CDC Expiry','Medical Expiry','Passport Expiry'];
  return [hdr].concat((DB.crew||[]).map(function(c){
    return [c.name,c.role,vname(c.vessel),c.crewno,c.indos,c.cdc,c.mob,c.son,c.sal,c.cexp,c.mexp,c.pexp];
  }));
}
function buildCertsSheet() {
  var hdr = ['Vessel','Certificate','Issue Date','Expiry Date','Days Left','Survey Body','Ref No.'];
  return [hdr].concat((DB.certs||[]).map(function(c){
    return [vname(c.vessel),c.type,c.issue,c.expiry,daysLeft(c.expiry),c.body,c.ref];
  }));
}
function buildMaintSheet() {
  var hdr = ['Vessel','Title','Category','Done Date','Next Due','Done By','Cost (₹)','Remarks'];
  return [hdr].concat((DB.maint||[]).map(function(m){
    return [vname(m.vessel),m.title,m.cat,m.done,m.next,m.by,m.cost,m.rem];
  }));
}
function buildDefsSheet() {
  var hdr = ['Vessel','Category','Description','Date Found','Due Date','Severity','Status','Responsible','Rectification'];
  return [hdr].concat((DB.defs||[]).map(function(d){
    return [vname(d.vessel),d.cat,d.desc,d.date,d.due,d.sev,d.status,d.responsible,d.rect];
  }));
}
function buildBunkerSheet() {
  var hdr = ['Date','Vessel','Receipt No.','Supplier','Grade','Qty (L)','Rate (₹/L)','Total (₹)','GST','Vehicle','Driver'];
  return [hdr].concat((DB.bunkerReceipts||[]).map(function(b){
    return [b.date,vname(b.vessel),b.receiptNo,b.supplier,b.grade,b.qty,b.rate,b.total,b.gst,b.vehicle,b.driver];
  }));
}
function buildMatSheet() {
  var hdr = ['Date','Vessel','Item','Qty','Unit','Cost (₹)','Supplier','Received By','Remarks'];
  return [hdr].concat((DB.materials||[]).map(function(m){
    return [m.date,vname(m.vessel),m.item,m.qty,m.unit,m.cost,m.supplier,m.receivedBy,m.rem];
  }));
}
function buildInvoicesSheet() {
  var hdr = ['No.','Type','Date','Due','Client','Subtotal','GST %','GST Amt','Total','Received','Balance','Status'];
  return [hdr].concat((DB.invoices||[]).map(function(inv){
    return [inv.no,inv.docType||'Invoice',inv.date,inv.due,inv.clientName,inv.subtotal,inv.gstRate,inv.gstAmt,inv.total,inv.received||0,(inv.total||0)-(inv.received||0),inv.status];
  }));
}
function buildPOSheet() {
  var hdr = ['PO No.','Date','Vessel','Supplier','Status','Total (₹)','Remarks'];
  return [hdr].concat((DB.purchaseOrders||[]).map(function(p){
    return [p.no,p.date,vname(p.vessel),p.supplier,p.status,p.total,p.rem];
  }));
}
function buildLeaveSheet() {
  var hdr = ['Crew','Type','From','To','Days','Relief','Status','Approved By'];
  return [hdr].concat((DB.leaveRecords||[]).map(function(l){
    return [l.crewName,l.leaveType,l.from,l.to,l.days,l.reliefName||'',l.status,l.approvedBy||''];
  }));
}
function buildDrillsSheet() {
  var hdr = ['Date','Vessel','Drill Type','Duration (min)','Master','Result','Next Due','Observations'];
  return [hdr].concat((DB.drillRecords||[]).map(function(d){
    return [d.date,vname(d.vessel),d.type,d.duration,d.master,d.result,d.nextDue,d.obs];
  }));
}
function buildIncidentsSheet() {
  var hdr = ['Date','Vessel','Type','Severity','Location','Description','Reporter','Cause','DG Reportable','Status'];
  return [hdr].concat((DB.incidents||[]).map(function(i){
    return [i.date,vname(i.vessel),i.type,i.severity,i.location,i.desc,i.reporter,i.cause,i.reportable,i.status];
  }));
}
function buildVTMSSheet() {
  var hdr = ['Date','Vessel','Type','Port','Berth','Agent','Pilot','Ack Ref','Status','Purpose'];
  return [hdr].concat((DB.vtmsLog||[]).map(function(v){
    return [v.date,vname(v.vessel),v.type,v.port,v.berth,v.agent,v.pilot,v.ack,v.status,v.purpose];
  }));
}

/* ══════════════════════════════════════════════════════════════
   PAGE HOOKS FOR NEW MODULES
══════════════════════════════════════════════════════════════ */
PAGE_TITLES['vendor-banks']  = 'Vendor Bank Details';
PAGE_HOOKS['vendor-banks']   = 'renderVendorBanks';
PAGE_TITLES['passwords']     = 'Password Manager';
PAGE_HOOKS['passwords']      = 'renderPasswordManager';

/* Init new DB keys */
if (!DB.customCategories)  DB.customCategories = {};
if (!DB.vendorBanks)       DB.vendorBanks = [];
if (!DB.savedPasswords)    DB.savedPasswords = [];

/* Apply nav customisation on load */
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(applyNavCustomisation, 500);
});



/* ══════════════════════════════════════════════════════════════
   PETTY CASH / FIELD EXPENSES MODULE
══════════════════════════════════════════════════════════════ */

var EXP_CATS = [
  'Crew Ration','Travel / Ticket','Market Purchase','Port Dues','Medical',
  'Repair Material','Tools & Equipment','Fuel (Petty)','Communication',
  'Office Stationery','Office Utilities','Staff Conveyance','Office Maintenance',
  'Postage / Courier','Entertainment / Hospitality','Bank Charges',
  'Professional Fees','Subscription / Software','Miscellaneous'
];
var EXP_CAT_ICONS = {
  'Crew Ration':'🍚','Travel / Ticket':'✈','Market Purchase':'🛒','Port Dues':'⚓',
  'Medical':'💊','Repair Material':'🔩','Tools & Equipment':'🔧','Fuel (Petty)':'⛽',
  'Communication':'📞','Office Stationery':'📎','Office Utilities':'💡',
  'Staff Conveyance':'🚗','Office Maintenance':'🏢','Postage / Courier':'📮',
  'Entertainment / Hospitality':'🤝','Bank Charges':'🏦',
  'Professional Fees':'👔','Subscription / Software':'💻','Miscellaneous':'💼'
};
var EXP_CAT_COLORS = {
  'Crew Ration':'#f59e0b','Travel / Ticket':'#3b82f6','Market Purchase':'#10b981',
  'Port Dues':'#6366f1','Medical':'#ef4444','Repair Material':'#f97316',
  'Tools & Equipment':'#8b5cf6','Fuel (Petty)':'#06b6d4','Communication':'#84cc16',
  'Office Stationery':'#0ea5e9','Office Utilities':'#f59e0b','Staff Conveyance':'#6366f1',
  'Office Maintenance':'#64748b','Postage / Courier':'#8b5cf6',
  'Entertainment / Hospitality':'#ec4899','Bank Charges':'#14b8a6',
  'Professional Fees':'#0284c7','Subscription / Software':'#7c3aed','Miscellaneous':'#94a3b8'
};

var _expItemCount = 0;

function openNewExpense() {
  _expItemCount = 0;
  document.getElementById('exp-id').value = '';
  document.getElementById('exp-modal-title').textContent = 'Add Expense';
  document.getElementById('exp-date').value = today();
  document.getElementById('exp-items-tbody').innerHTML = '';
  document.getElementById('exp-subtotal').textContent = '₹0';
  document.getElementById('exp-gst-amt').textContent = '₹0';
  document.getElementById('exp-total').textContent = '₹0';
  document.getElementById('exp-gst').value = '0';
  document.getElementById('exp-mode').value = 'Cash';
  // Populate vessel select
  var vsel = document.getElementById('exp-vessel');
  vsel.innerHTML = '<option value="">— Select —</option><option value="office">🏢 Office / Shore</option>' +
    (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
  // Populate crew+staff select
  var csel = document.getElementById('exp-crew');
  csel.innerHTML = '<option value="">— None / General —</option>' +
    (DB.crew||[]).map(function(c){ return '<option value="'+c.id+'">'+c.name+' ('+c.role+')</option>'; }).join('') +
    (DB.officeStaff||[]).map(function(s){ return '<option value="'+s.id+'">'+s.name+' ('+s.role+')</option>'; }).join('');
  clearFields(['exp-billno','exp-rem','exp-paid-by']);
  document.getElementById('exp-cat').value = '';
  var rf = document.getElementById('exp-receipt-file'); if (rf) rf.value = '';
  document.getElementById('exp-receipt-prev').textContent = '';
  addExpItem(); // Start with one item row
  _doOpenModal('m-expense');
}

function addExpItem(desc, qty, rate) {
  _expItemCount++;
  var n = _expItemCount;
  var tbody = document.getElementById('exp-items-tbody');
  var tr = document.createElement('tr');
  tr.id = 'exp-row-' + n;
  tr.innerHTML =
    '<td style="padding:4px;font-size:10px;color:var(--t3);width:22px">'+n+'</td>' +
    '<td style="padding:4px"><input class="fi" id="ei-desc-'+n+'" value="'+(desc||'')+'" placeholder="What was bought/paid for" style="font-size:11px;padding:5px 8px"/></td>' +
    '<td style="padding:4px;width:60px"><input class="fi" id="ei-qty-'+n+'" type="number" value="'+(qty||1)+'" min="1" style="font-size:11px;padding:5px 6px;text-align:right" oninput="calcExpTotal()"/></td>' +
    '<td style="padding:4px;width:90px"><input class="fi" id="ei-rate-'+n+'" type="number" value="'+(rate||0)+'" placeholder="0" style="font-size:11px;padding:5px 6px;text-align:right" oninput="calcExpTotal()"/></td>' +
    '<td style="padding:4px;width:100px;text-align:right;font-size:11px;font-weight:700;font-family:var(--fm);padding-right:8px" id="ei-amt-'+n+'">₹0</td>' +
    '<td style="padding:4px;width:28px"><button type="button" data-del-exp-row="'+n+'" style="background:none;border:none;color:var(--err);cursor:pointer;font-size:14px;padding:0">✕</button></td>';
  tbody.appendChild(tr);
  calcExpTotal();
}

// Delegate delete for expense item rows
document.addEventListener('click', function(e) {
  var btn = e.target.closest('[data-del-exp-row]');
  if (btn) {
    var row = document.getElementById('exp-row-'+btn.getAttribute('data-del-exp-row'));
    if (row) row.remove();
    calcExpTotal();
  }
});

function calcExpTotal() {
  var rows = document.querySelectorAll('[id^="exp-row-"]');
  var subtotal = 0;
  rows.forEach(function(row) {
    var n = row.id.replace('exp-row-','');
    var qty  = parseFloat((document.getElementById('ei-qty-'+n)||{}).value||0)||0;
    var rate = parseFloat((document.getElementById('ei-rate-'+n)||{}).value||0)||0;
    var amt  = qty * rate;
    subtotal += amt;
    var el = document.getElementById('ei-amt-'+n);
    if (el) el.textContent = '₹'+amt.toLocaleString('en-IN');
  });
  var gstRate = parseFloat((document.getElementById('exp-gst')||{}).value||0)||0;
  var gstAmt  = Math.round(subtotal * gstRate / 100);
  var total   = subtotal + gstAmt;
  if (document.getElementById('exp-subtotal')) document.getElementById('exp-subtotal').textContent = '₹'+subtotal.toLocaleString('en-IN');
  if (document.getElementById('exp-gst-amt'))  document.getElementById('exp-gst-amt').textContent  = '₹'+gstAmt.toLocaleString('en-IN');
  if (document.getElementById('exp-total'))    document.getElementById('exp-total').textContent    = '₹'+total.toLocaleString('en-IN');
  return { subtotal, gstRate, gstAmt, total };
}

// Keep old calcExpGST as alias
function calcExpGST() { calcExpTotal(); }

function saveExpense() {
  try {
    var date   = document.getElementById('exp-date')   ? document.getElementById('exp-date').value   : '';
    var vessel = document.getElementById('exp-vessel') ? document.getElementById('exp-vessel').value : '';
    var cat    = document.getElementById('exp-cat')    ? document.getElementById('exp-cat').value    : '';
    var paidBy = document.getElementById('exp-paid-by')? document.getElementById('exp-paid-by').value.trim(): '';
    if (!date)   { uiAlert('Select date'); return; }
    if (!vessel) { uiAlert('Select vessel or location'); return; }
    if (!cat)    { uiAlert('Select category'); return; }
    if (!paidBy) { uiAlert('Enter who paid'); return; }

    // Collect items
    var rows = document.querySelectorAll('[id^="exp-row-"]');
    var items = [];
    rows.forEach(function(row) {
      var n = row.id.replace('exp-row-','');
      var desc = (document.getElementById('ei-desc-'+n)||{}).value||'';
      if (!desc.trim()) return;
      var qty  = parseFloat((document.getElementById('ei-qty-'+n)||{}).value)||1;
      var rate = parseFloat((document.getElementById('ei-rate-'+n)||{}).value)||0;
      items.push({ desc: desc.trim(), qty, rate, amount: qty*rate });
    });
    if (!items.length) { uiAlert('Add at least one item with a description'); return; }

    var totals  = calcExpTotal();
    var existId = document.getElementById('exp-id') ? document.getElementById('exp-id').value : '';
    var crewEl  = document.getElementById('exp-crew');
    var crewId  = crewEl ? crewEl.value : '';
    var crewObj = crewId ? ((DB.crew||[]).find(function(c){return c.id===crewId;})||(DB.officeStaff||[]).find(function(s){return s.id===crewId;})) : null;

    var rec = meta({
      id: existId || uid(), date, vessel, cat, items,
      desc: items.map(function(i){ return i.desc; }).join('; '),
      amount: totals.subtotal, gstRate: totals.gstRate, gstAmt: totals.gstAmt, total: totals.total,
      paidBy, crewId, crewName: crewObj ? crewObj.name : '',
      mode:    (document.getElementById('exp-mode')   ||{}).value||'Cash',
      billno:  (document.getElementById('exp-billno') ||{}).value||'',
      rem:     (document.getElementById('exp-rem')    ||{}).value||'',
      receiptData: '', receiptFile: '', status: 'Approved'
    });

    var rf   = document.getElementById('exp-receipt-file');
    var file = rf && rf.files && rf.files.length > 0 ? rf.files[0] : null;

    function commit() {
      DB.expenses = DB.expenses||[];
      if (existId) {
        var idx = DB.expenses.findIndex(function(e){ return e.id===existId; });
        if (idx>=0) DB.expenses[idx]=rec; else DB.expenses.push(rec);
      } else { DB.expenses.push(rec); }
      saveDB();
      closeModal('m-expense');
      renderExpenses();
      var nb=document.getElementById('nb-expenses'); if(nb) nb.textContent=(DB.expenses||[]).length;
      audit('Expense saved: ₹'+totals.total.toLocaleString('en-IN')+' — '+cat+' ('+(vessel==='office'?'Office':vname(vessel))+')', 'var(--warn)');
      toast('Expense saved: ₹'+totals.total.toLocaleString('en-IN'));
    }
    if (file) {
      var r = new FileReader();
      r.onload = function(e){ rec.receiptFile=file.name; rec.receiptData=e.target.result; commit(); };
      r.onerror = function(){ commit(); };
      r.readAsDataURL(file);
    } else { commit(); }
  } catch(err) {
    uiAlert('Error saving expense: '+err.message);
    console.error('saveExpense:', err);
  }
}


function editExpense(id) {
  var e = (DB.expenses||[]).find(function(x){ return x.id===id; }); if (!e) return;
  openNewExpense();
  setTimeout(function(){
    document.getElementById('exp-id').value    = e.id;
    document.getElementById('exp-modal-title').textContent = 'Edit Expense';
    document.getElementById('exp-date').value  = e.date||'';
    document.getElementById('exp-vessel').value= e.vessel||'';
    document.getElementById('exp-cat').value   = e.cat||'';
    document.getElementById('exp-desc').value  = e.desc||'';
    document.getElementById('exp-amount').value= e.amount||0;
    document.getElementById('exp-gst').value   = e.gstRate||0;
    document.getElementById('exp-paid-by').value= e.paidBy||'';
    document.getElementById('exp-crew').value  = e.crewId||'';
    document.getElementById('exp-mode').value  = e.mode||'Cash';
    document.getElementById('exp-billno').value= e.billno||'';
    document.getElementById('exp-rem').value   = e.rem||'';
    calcExpGST();
  }, 100);
}

function delExpense(id) {
  if (!confirm('Delete this expense record? This cannot be undone.')) return;
  DB.expenses = (DB.expenses||[]).filter(function(e){ return e.id!==id; });
  saveDB(); renderExpenses(); toast('Expense deleted');
}

function renderExpenses() {
  var el = document.getElementById('expenses-content'); if (!el) return;
  DB.expenses = DB.expenses||[];

  // Populate vessel filter
  var vf = document.getElementById('exp-vessel-filter');
  if (vf && vf.options.length <= 1) {
    (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vf.appendChild(o); });
  }

  // Apply filters
  var vfil  = (document.getElementById('exp-vessel-filter')||{}).value||'';
  var cfil  = (document.getElementById('exp-cat-filter')||{}).value||'';
  var fromF = (document.getElementById('exp-from-filter')||{}).value||'';
  var toF   = (document.getElementById('exp-to-filter')||{}).value||'';

  var records = (DB.expenses||[]).filter(function(e) {
    if (vfil && e.vessel !== vfil) return false;
    if (cfil && e.cat !== cfil) return false;
    if (fromF && e.date < fromF) return false;
    if (toF   && e.date > toF)   return false;
    return true;
  });

  // Update badge
  var nb = document.getElementById('nb-expenses');
  if (nb) nb.textContent = (DB.expenses||[]).length;

  // Summary strip
  var strip = document.getElementById('exp-summary-strip');
  if (strip) {
    var totalAll  = records.reduce(function(a,e){ return a+(e.total||0); }, 0);
    var thisMonth = records.filter(function(e){ return e.date && e.date.slice(0,7) === today().slice(0,7); })
                           .reduce(function(a,e){ return a+(e.total||0); }, 0);
    // Category breakdown
    var catTotals = {};
    records.forEach(function(e){ catTotals[e.cat] = (catTotals[e.cat]||0) + (e.total||0); });
    var topCat = Object.keys(catTotals).sort(function(a,b){ return catTotals[b]-catTotals[a]; })[0]||'—';
    var reimb = records.filter(function(e){ return e.mode==='Personal (Reimbursable)'; }).reduce(function(a,e){ return a+(e.total||0); },0);

    strip.innerHTML = [
      { label:'Total Expenses',    val:'₹'+totalAll.toLocaleString('en-IN'),  bg:'#fef9c3', c:'#92400e' },
      { label:'This Month',        val:'₹'+thisMonth.toLocaleString('en-IN'), bg:'#fef3c7', c:'#d97706' },
      { label:'Top Category',      val:(EXP_CAT_ICONS[topCat]||'') +' '+topCat, bg:'#f0fdf4', c:'#15803d' },
      { label:'Pending Reimburse', val:'₹'+reimb.toLocaleString('en-IN'),     bg:reimb>0?'#fef2f2':'#f8fafc', c:reimb>0?'#dc2626':'var(--t3)' },
    ].map(function(s){
      return '<div style="background:'+s.bg+';border-radius:12px;padding:14px 16px">'+
        '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:var(--t3);margin-bottom:4px">'+s.label+'</div>'+
        '<div style="font-size:16px;font-weight:800;color:'+s.c+';font-family:var(--fm)">'+s.val+'</div>'+
      '</div>';
    }).join('');
  }

  if (!records.length) {
    el.innerHTML = '<div class="empty">No expense records yet. Add your first petty cash or field expense.</div>';
    return;
  }

  // Category spending chart (bar)
  var catTotals2 = {};
  EXP_CATS.forEach(function(c){ catTotals2[c] = 0; });
  records.forEach(function(e){ if(catTotals2[e.cat]!==undefined) catTotals2[e.cat]+=(e.total||0); });
  var maxCat = Math.max.apply(null, Object.values(catTotals2))||1;
  var catBarHtml = '<div style="margin-bottom:16px"><div style="font-size:10px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.7px;margin-bottom:10px;border-left:3px solid var(--accent);padding-left:8px">Spending by Category</div>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px">'+
    EXP_CATS.filter(function(c){ return catTotals2[c]>0; }).map(function(c) {
      var pct = Math.round(catTotals2[c]/maxCat*100);
      return '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:8px 12px">'+
        '<div style="display:flex;justify-content:space-between;margin-bottom:4px">'+
          '<span style="font-size:10px;font-weight:600">'+(EXP_CAT_ICONS[c]||'')+'  '+c+'</span>'+
          '<span style="font-size:10px;font-weight:800;font-family:var(--fm)">₹'+catTotals2[c].toLocaleString('en-IN')+'</span>'+
        '</div>'+
        '<div style="height:4px;background:var(--b2);border-radius:4px;overflow:hidden">'+
          '<div style="height:100%;width:'+pct+'%;background:'+(EXP_CAT_COLORS[c]||'#6366f1')+';border-radius:4px;transition:width .3s"></div>'+
        '</div>'+
      '</div>';
    }).join('')+'</div></div>';

  // Records table
  var tableHtml = '<div class="data-card"><table><thead><tr>'+
    '<th style="width:36px;text-align:center"><input type="checkbox" class="tw-chk-master" onclick="toggleSelectAll(this,\'expenses\')" style="width:16px;height:16px;cursor:pointer;accent-color:var(--accent)" title="Select All"/></th>'+
    '<th>Date</th><th>Vessel</th><th>Category</th><th>Description</th><th>Paid By</th>'+
    '<th>Crew</th><th>Mode</th><th>Amount</th><th>Total</th><th></th>'+
    '</tr></thead><tbody>'+
    records.slice().reverse().map(function(e) {
      var color = EXP_CAT_COLORS[e.cat]||'#94a3b8';
      var icon  = EXP_CAT_ICONS[e.cat]||'💼';
      var eid = e.id || String(DB.expenses.indexOf(e));
      var isChecked = TW_SELECTION.col === 'expenses' && TW_SELECTION.ids.has(eid);
      return '<tr>'+
        '<td style="width:36px;text-align:center"><input type="checkbox" class="tw-chk-row" data-col="expenses" data-id="'+eid+'" '+(isChecked?'checked':'')+' onchange="onRowSelectToggle(this,\'expenses\',\''+eid+'\')" style="width:16px;height:16px;cursor:pointer;accent-color:var(--accent)"/></td>'+
        '<td style="font-family:var(--fm);font-size:10px">'+fmtDate(e.date)+'</td>'+
        '<td style="font-size:10px"><strong>'+vname(e.vessel)+'</strong></td>'+
        '<td><span style="background:'+color+'22;color:'+color+';border:1px solid '+color+'44;border-radius:12px;padding:2px 8px;font-size:9px;font-weight:700;white-space:nowrap">'+icon+' '+e.cat+'</span></td>'+
        '<td style="font-size:10px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="'+e.desc+'">'+e.desc+'</td>'+
        '<td style="font-size:10px">'+e.paidBy+'</td>'+
        '<td style="font-size:9px;color:var(--t3)">'+(e.crewName||'—')+'</td>'+
        '<td style="font-size:9px"><span class="chip chip-muted">'+e.mode+'</span></td>'+
        '<td style="font-family:var(--fm);font-size:11px">₹'+((e.amount!=null?e.amount:(e.total||0))).toLocaleString('en-IN')+(e.gstRate>0?'<br><span style="font-size:8px;color:var(--t3)">+GST '+e.gstRate+'%</span>':'')+'</td>'+
        '<td style="font-family:var(--fm);font-size:11px;font-weight:700;color:var(--warn)">₹'+((e.total!=null?e.total:(e.amount||0))).toLocaleString('en-IN')+'</td>'+
        '<td style="white-space:nowrap">'+
          (e.receiptData?'<a href="'+e.receiptData+'" download="'+(e.receiptFile||'receipt')+'" title="Download receipt" style="color:var(--accent);font-size:11px;margin-right:4px">📎</a>':'')+
          '<button class="btn btn-outline btn-sm" style="font-size:9px;margin-right:3px" data-edit-exp="'+e.id+'">Edit</button>'+
          '<button class="btn btn-ghost btn-sm" style="font-size:9px;color:var(--err)" data-del-exp="'+e.id+'">Del</button>'+
        '</td>'+
      '</tr>';
    }).join('')+
    '</tbody></table></div>';

  el.innerHTML = catBarHtml + tableHtml;
}

// Event delegation for expense edit/delete buttons
document.addEventListener('click', function(e) {
  var editBtn = e.target.closest('[data-edit-exp]');
  if (editBtn) { editExpense(editBtn.getAttribute('data-edit-exp')); return; }
  var delBtn = e.target.closest('[data-del-exp]');
  if (delBtn) { delExpense(delBtn.getAttribute('data-del-exp')); return; }
});

function exportExpenseExcel() {
  if (!canExportData()) { uiAlert('Export access restricted'); return; }
  if (!window.XLSX) { uiAlert('Excel library not loaded'); return; }
  var fromF = (document.getElementById('exp-from-filter')||{}).value||'';
  var toF   = (document.getElementById('exp-to-filter')||{}).value||'';
  var vfil  = (document.getElementById('exp-vessel-filter')||{}).value||'';
  var cfil  = (document.getElementById('exp-cat-filter')||{}).value||'';

  var records = (DB.expenses||[]).filter(function(e) {
    if (vfil && e.vessel!==vfil) return false;
    if (cfil && e.cat!==cfil) return false;
    if (fromF && e.date<fromF) return false;
    if (toF   && e.date>toF)   return false;
    return true;
  });

  if (!records.length) { uiAlert('No records for selected filters'); return; }

  var hdr = ['Date','Vessel','Category','Description','Paid By','Crew','Payment Mode','Bill No.','Amount (₹)','GST Rate (%)','GST Amount (₹)','Total (₹)','Remarks','Added By'];
  var rows = records.map(function(e){
    return [e.date, vname(e.vessel), e.cat, e.desc, e.paidBy, e.crewName||'',
            e.mode, e.billno||'', e.amount, e.gstRate||0, e.gstAmt||0, e.total, e.rem||'', e._by||''];
  });

  // Category summary sheet
  var catTotals = {};
  EXP_CATS.forEach(function(c){ catTotals[c] = 0; });
  records.forEach(function(e){ catTotals[e.cat] = (catTotals[e.cat]||0)+(e.total||0); });
  var sumRows = [['Category','Total Spent (₹)']].concat(
    Object.keys(catTotals).filter(function(c){ return catTotals[c]>0; }).map(function(c){ return [c, catTotals[c]]; })
  );
  sumRows.push(['','']);
  sumRows.push(['GRAND TOTAL', records.reduce(function(a,e){ return a+(e.total||0); }, 0)]);

  var wb = window.XLSX.utils.book_new();
  var ws1 = window.XLSX.utils.aoa_to_sheet([hdr].concat(rows));
  var ws2 = window.XLSX.utils.aoa_to_sheet(sumRows);
  ws1['!cols'] = [{wch:12},{wch:18},{wch:20},{wch:40},{wch:18},{wch:18},{wch:18},{wch:12},{wch:14},{wch:10},{wch:14},{wch:14},{wch:25},{wch:14}];
  ws2['!cols'] = [{wch:25},{wch:18}];
  window.XLSX.utils.book_append_sheet(wb, ws1, 'Expenses');
  window.XLSX.utils.book_append_sheet(wb, ws2, 'Category Summary');
  var fname = 'Expenses_'+(fromF||'all')+(toF?'_to_'+toF:'')+'.xlsx';
  window.XLSX.writeFile(wb, fname);
  audit('Expense Excel exported: '+fname+' ('+records.length+' records)', 'var(--ok)');
  toast('Exported: '+fname);
}

// Page hooks
PAGE_TITLES['expenses'] = 'Petty Cash & Field Expenses';
PAGE_HOOKS['expenses']  = 'renderExpenses';



/* ══════════════════════════════════════════════════════════════
   STAFF EXPENSE SUBMISSION MODULE
══════════════════════════════════════════════════════════════ */

function submitStaffExpense() {
  try {
    var date   = document.getElementById('se-date')   ? document.getElementById('se-date').value   : '';
    var cat    = document.getElementById('se-cat')    ? document.getElementById('se-cat').value    : '';
    var amt    = parseFloat(document.getElementById('se-amount') ? document.getElementById('se-amount').value : 0)||0;
    var desc   = document.getElementById('se-desc')   ? document.getElementById('se-desc').value.trim()   : '';
    if (!date)     { uiAlert('Select date'); return; }
    if (!cat)      { uiAlert('Select category'); return; }
    if (!amt||amt<=0){ uiAlert('Enter amount'); return; }
    if (!desc)     { uiAlert('Describe the expense'); return; }

    var vessel = document.getElementById('se-vessel') ? document.getElementById('se-vessel').value : '';
    var rec = meta({
      id: uid(), date, vessel, cat, desc, amount: amt, total: amt,
      billno: (document.getElementById('se-billno')||{}).value||'',
      rem:    (document.getElementById('se-rem')   ||{}).value||'',
      submittedBy: CU ? CU.name : '', submittedById: CU ? (CU.id||CU.username) : '',
      status: 'Pending', receiptData: '', receiptFile: ''
    });

    var rf = document.getElementById('se-receipt');
    var file = rf && rf.files && rf.files.length > 0 ? rf.files[0] : null;

    function commit() {
      DB.staffExpenses = DB.staffExpenses||[];
      DB.staffExpenses.push(rec);
      saveDB();
      closeModal('m-staff-expense');
      if (typeof renderStaffExpenses === 'function') renderStaffExpenses();
      var nb = document.getElementById('nb-staff-expenses');
      if (nb) nb.textContent = (DB.staffExpenses||[]).filter(function(e){ return e.status==='Pending'; }).length||0;
      audit(CU.name+' submitted expense: ₹'+amt.toLocaleString('en-IN')+' — '+cat, 'var(--warn)');
      toast('Expense submitted for approval!');
    }
    if (file) {
      var r = new FileReader();
      r.onload = function(e){ rec.receiptFile=file.name; rec.receiptData=e.target.result; commit(); };
      r.onerror = function(){ commit(); };
      r.readAsDataURL(file);
    } else { commit(); }
  } catch(err) {
    uiAlert('Error submitting expense: '+err.message);
    console.error('submitStaffExpense:', err);
  }
}

function approveStaffExpense(id) {
  var e = (DB.staffExpenses||[]).find(function(x){ return x.id===id; }); if (!e) return;
  e.status = 'Approved'; e.approvedBy = CU ? CU.name : ''; e.approvedAt = today();
  // Transfer to main expenses
  DB.expenses = DB.expenses||[];
  DB.expenses.push(meta(Object.assign({}, e, { id: uid(), mode: 'Personal (Reimbursable)', paidBy: e.submittedBy })));
  saveDB(); renderStaffExpenses(); renderExpenses();
  toast('Approved and added to expenses');
}

function rejectStaffExpense(id) {
  var reason = prompt('Reason for rejection (optional):');
  var e = (DB.staffExpenses||[]).find(function(x){ return x.id===id; }); if (!e) return;
  e.status = 'Rejected'; e.rejectedBy = CU ? CU.name : ''; e.rejectionReason = reason||'';
  saveDB(); renderStaffExpenses();
  toast('Expense rejected');
}

function renderStaffExpenses() {
  var el = document.getElementById('staff-expenses-content'); if (!el) return;
  DB.staffExpenses = DB.staffExpenses||[];
  // Populate vessel select in staff modal
  var vsel = document.getElementById('se-vessel');
  if (vsel && vsel.options.length <= 2) {
    (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vsel.appendChild(o); });
  }
  // Badge = pending count
  var pending = DB.staffExpenses.filter(function(e){ return e.status==='Pending'; }).length;
  var nb = document.getElementById('nb-staff-expenses');
  if (nb) { nb.textContent = pending||''; nb.style.background = pending>0?'var(--warn)':''; }

  var isAdmin = CU && (CU.role==='master'||CU.role==='admin');
  var records = isAdmin ? DB.staffExpenses : DB.staffExpenses.filter(function(e){ return e.submittedById===(CU.id||CU.username); });

  if (!records.length) {
    el.innerHTML = '<div class="empty">'+(isAdmin?'No expense submissions yet.':'You have not submitted any expenses yet. Click "Submit Expense" to add one.')+'</div>';
    return;
  }

  var sc = { Pending:'chip-warn', Approved:'chip-ok', Rejected:'chip-err' };
  el.innerHTML = '<div class="data-card"><table><thead><tr>'+
    '<th>Date</th><th>Submitted By</th><th>Category</th><th>Description</th><th>Amount</th><th>Status</th>'+
    (isAdmin?'<th>Actions</th>':'<th>Receipt</th>')+
    '</tr></thead><tbody>'+
    records.slice().reverse().map(function(e) {
      return '<tr>'+
        '<td style="font-family:var(--fm);font-size:10px">'+fmtDate(e.date)+'</td>'+
        '<td style="font-size:10px"><strong>'+e.submittedBy+'</strong></td>'+
        '<td style="font-size:10px">'+(EXP_CAT_ICONS[e.cat]||'')+'  '+e.cat+'</td>'+
        '<td style="font-size:10px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="'+e.desc+'">'+e.desc+'</td>'+
        '<td style="font-family:var(--fm);font-weight:700">₹'+e.amount.toLocaleString('en-IN')+'</td>'+
        '<td><span class="chip '+(sc[e.status]||'chip-muted')+'" style="font-size:9px">'+e.status+'</span>'+(e.rejectionReason?'<br><span style="font-size:8px;color:var(--err)">'+e.rejectionReason+'</span>':'')+'</td>'+
        (isAdmin&&e.status==='Pending'?
          '<td><button class="btn btn-primary btn-sm" style="font-size:9px" data-approve-exp="'+e.id+'">✓ Approve</button> <button class="btn btn-ghost btn-sm" style="font-size:9px;color:var(--err)" data-reject-exp="'+e.id+'">✗ Reject</button></td>':
          '<td>'+(e.receiptData?'<a href="'+e.receiptData+'" download="receipt" style="font-size:11px">📎</a>':'—')+'</td>')+
        '</tr>';
    }).join('')+'</tbody></table></div>';
}

// Event delegation for approve/reject
document.addEventListener('click', function(e) {
  var approveBtn = e.target.closest('[data-approve-exp]');
  if (approveBtn) { approveStaffExpense(approveBtn.getAttribute('data-approve-exp')); return; }
  var rejectBtn = e.target.closest('[data-reject-exp]');
  if (rejectBtn) { rejectStaffExpense(rejectBtn.getAttribute('data-reject-exp')); return; }
});

// Page hooks
PAGE_TITLES['staff-expenses'] = 'Expense Claims';
PAGE_HOOKS['staff-expenses']  = 'renderStaffExpenses';

// DB init
if (!DB.staffExpenses) DB.staffExpenses = [];
if (!DB.paymentAdvices) DB.paymentAdvices = [];
if (!DB.bankStatements) DB.bankStatements = [];

/* ══════════════════════════════════════════════════════════════
   PAYMENT ADVICE PANEL & BANK STATEMENT VAULT (ADMIN ONLY)
══════════════════════════════════════════════════════════════ */

// ── PAYMENT ADVICE PANEL ──────────────────────────────────────

function renderPaymentAdvices() {
  if (!DB.paymentAdvices) DB.paymentAdvices = [];
  var list = DB.paymentAdvices.slice();
  
  // Filter by search query
  var q = val('pa-search').toLowerCase().trim();
  if (q) {
    list = list.filter(function(x) {
      return (x.adviceNo || '').toLowerCase().includes(q) ||
             (x.vendorName || '').toLowerCase().includes(q) ||
             (x.utrNo || '').toLowerCase().includes(q) ||
             (x.vessel || '').toLowerCase().includes(q) ||
             (x.bankName || '').toLowerCase().includes(q) ||
             (x.category || '').toLowerCase().includes(q);
    });
  }
  
  // Filter by status
  var st = val('pa-status-filter');
  if (st) {
    list = list.filter(function(x) { return (x.status || 'Draft') === st; });
  }

  // Summary strip
  var totalCount = DB.paymentAdvices.length;
  var totalAmount = DB.paymentAdvices.reduce(function(acc, x){ return acc + (parseFloat(x.amount)||0); }, 0);
  var approvedCount = DB.paymentAdvices.filter(function(x){ return x.status === 'Approved' || x.status === 'Paid'; }).length;
  var draftCount = DB.paymentAdvices.filter(function(x){ return x.status === 'Draft'; }).length;

  var stripHtml = '' +
    '<div class="stat-card"><div class="stat-lbl">Total Payment Advices</div><div class="stat-val">' + totalCount + '</div></div>' +
    '<div class="stat-card"><div class="stat-lbl">Total Amount (₹)</div><div class="stat-val" style="color:var(--accent)">₹' + totalAmount.toLocaleString('en-IN') + '</div></div>' +
    '<div class="stat-card"><div class="stat-lbl">Approved / Paid</div><div class="stat-val" style="color:#10b981">' + approvedCount + '</div></div>' +
    '<div class="stat-card"><div class="stat-lbl">Draft / Pending</div><div class="stat-val" style="color:#f59e0b">' + draftCount + '</div></div>';
  
  var stripEl = $('pa-summary-strip');
  if (stripEl) stripEl.innerHTML = stripHtml;

  var container = $('pa-content');
  if (!container) return;

  if (!list.length) {
    container.innerHTML = '<div class="empty">No payment advice records found. Click <strong>+ New Payment Advice</strong> to create one.</div>';
    return;
  }

  // Update nav badge count
  var badge = $('nb-payment-advices');
  if (badge) badge.textContent = DB.paymentAdvices.length;

  var html = '<div class="data-card"><table><thead><tr>' +
    '<th>Advice No.</th>' +
    '<th>Date</th>' +
    '<th>Beneficiary / Vendor</th>' +
    '<th>Bank Details</th>' +
    '<th>Amount (₹)</th>' +
    '<th>Mode &amp; UTR</th>' +
    '<th>Vessel / Category</th>' +
    '<th>Status</th>' +
    '<th>Attachment</th>' +
    '<th class="admin-only">Actions</th>' +
    '</tr></thead><tbody>';

  list.forEach(function(item) {
    var stColor = item.status === 'Paid' ? '#10b981' : item.status === 'Approved' ? '#0ea5e9' : item.status === 'Cancelled' ? '#ef4444' : '#f59e0b';
    var stBg = item.status === 'Paid' ? 'rgba(16,185,129,0.1)' : item.status === 'Approved' ? 'rgba(14,165,233,0.1)' : item.status === 'Cancelled' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)';

    var attachBtn = '-';
    if (item.attachment) {
      attachBtn = '<a class="btn btn-ghost btn-sm" style="padding:2px 6px;font-size:10px" href="' + esc(item.attachment) + '" target="_blank" download="' + esc(item.attachmentName || 'Payment_Advice.pdf') + '">📎 View File</a>';
    }

    html += '<tr>' +
      '<td><strong style="color:var(--accent);font-size:12px">' + esc(item.adviceNo || item.id) + '</strong></td>' +
      '<td>' + esc(item.date || '-') + '</td>' +
      '<td><strong>' + esc(item.vendorName || '-') + '</strong></td>' +
      '<td style="font-size:11px"><div>' + esc(item.bankName || '-') + '</div><div style="color:var(--t2)">Acc: ' + esc(item.accountNo || '-') + '</div><div style="color:var(--t2)">IFSC: ' + esc(item.ifsc || '-') + '</div></td>' +
      '<td><strong style="color:#10b981">₹' + (parseFloat(item.amount)||0).toLocaleString('en-IN') + '</strong></td>' +
      '<td style="font-size:11px"><div>' + esc(item.paymentMode || '-') + '</div><div style="color:var(--t2)">Ref: ' + esc(item.utrNo || '-') + '</div></td>' +
      '<td><span class="badge" style="background:var(--s2)">' + esc(item.vessel || 'Office') + '</span><div style="font-size:10px;color:var(--t3);margin-top:2px">' + esc(item.category || '-') + '</div></td>' +
      '<td><span style="display:inline-block;padding:2px 8px;border-radius:12px;font-size:10px;font-weight:700;background:' + stBg + ';color:' + stColor + '">' + esc(item.status || 'Draft') + '</span></td>' +
      '<td>' + attachBtn + '</td>' +
      '<td class="admin-only" style="white-space:nowrap">' +
        '<button class="btn btn-ghost btn-sm" onclick="openPaymentAdviceVoucher(\'' + item.id + '\')" title="Print Voucher">📄 View/Print</button> ' +
        '<button class="btn btn-ghost btn-sm" onclick="openNewPaymentAdvice(\'' + item.id + '\')" title="Edit Advice">✏️</button> ' +
        '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="deletePaymentAdvice(\'' + item.id + '\')" title="Delete">🗑</button>' +
      '</td>' +
      '</tr>';
  });

  html += '</tbody></table></div>';
  container.innerHTML = html;
}

function openNewPaymentAdvice(id) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Admin access required', 'var(--err)');
    return;
  }

  // Fill Issuing Company / Sister Entity options
  var compSel = $('pa-company');
  if (compSel) {
    compSel.innerHTML = '';
    if (DB.companies && DB.companies.length) {
      DB.companies.forEach(function(c){
        var tagLabel = c.tag ? (' (' + c.tag + ')') : '';
        compSel.innerHTML += '<option value="' + esc(c.id) + '">' + esc(c.name + tagLabel) + '</option>';
      });
    } else {
      compSel.innerHTML = '<option value="c1">ACE Marine (Main Company)</option>';
    }
  }
  
  // Fill Vessel dropdown options
  var vesSel = $('pa-vessel');
  if (vesSel) {
    vesSel.innerHTML = '<option value="">All Vessels / Office</option>';
    if (DB.vessels && DB.vessels.length) {
      DB.vessels.forEach(function(v){
        vesSel.innerHTML += '<option value="' + esc(v.name) + '">' + esc(v.name) + '</option>';
      });
    }
  }

  // Fill Vendor Datalist
  var vDl = $('pa-vendor-list');
  if (vDl && DB.vendors) {
    vDl.innerHTML = '';
    DB.vendors.forEach(function(v){
      vDl.innerHTML += '<option value="' + esc(v.name) + '">';
    });
  }

  if (id) {
    var item = (DB.paymentAdvices || []).find(function(x){ return x.id === id; });
    if (!item) return;
    $('pa-modal-title').textContent = 'Edit Payment Advice — ' + (item.adviceNo || id);
    $('pa-edit-id').value = item.id;
    if (compSel && item.companyId) compSel.value = item.companyId;
    $('pa-no').value = item.adviceNo || '';
    $('pa-date').value = item.date || '';
    $('pa-vendor').value = item.vendorName || '';
    $('pa-bank').value = item.bankName || '';
    $('pa-acc').value = item.accountNo || '';
    $('pa-ifsc').value = item.ifsc || '';
    $('pa-branch').value = item.branch || '';
    $('pa-amount').value = item.amount || '';
    $('pa-mode').value = item.paymentMode || 'RTGS';
    $('pa-utr').value = item.utrNo || '';
    $('pa-vessel').value = item.vessel || '';
    $('pa-category').value = item.category || 'Vendor Invoice';
    $('pa-status').value = item.status || 'Draft';
    $('pa-remarks').value = item.remarks || '';
    $('pa-file-prev').innerHTML = item.attachmentName ? ('Current File: <strong>' + esc(item.attachmentName) + '</strong>') : '';
  } else {
    $('pa-modal-title').textContent = 'New Payment Advice';
    $('pa-edit-id').value = '';
    
    // Auto-generate advice number (e.g. PA-2026-001)
    var yr = new Date().getFullYear();
    var num = ((DB.paymentAdvices || []).length + 1).toString().padStart(3, '0');
    $('pa-no').value = 'PA-' + yr + '-' + num;
    $('pa-date').value = today();
    $('pa-vendor').value = '';
    $('pa-bank').value = '';
    $('pa-acc').value = '';
    $('pa-ifsc').value = '';
    $('pa-branch').value = '';
    $('pa-amount').value = '';
    $('pa-mode').value = 'RTGS';
    $('pa-utr').value = '';
    $('pa-vessel').value = '';
    $('pa-category').value = 'Vendor Invoice';
    $('pa-status').value = 'Paid';
    $('pa-remarks').value = '';
    $('pa-file').value = '';
    $('pa-file-prev').innerHTML = '';
  }

  openModal('m-pa-add');
}

function savePaymentAdvice() {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Admin access required', 'var(--err)');
    return;
  }

  var companyId = val('pa-company');
  var adviceNo = val('pa-no').trim();
  var date = val('pa-date');
  var vendorName = val('pa-vendor').trim();
  var bankName = val('pa-bank').trim();
  var accountNo = val('pa-acc').trim();
  var ifsc = val('pa-ifsc').trim();
  var branch = val('pa-branch').trim();
  var amount = parseFloat(val('pa-amount')) || 0;
  var paymentMode = val('pa-mode');
  var utrNo = val('pa-utr').trim();
  var vessel = val('pa-vessel');
  var category = val('pa-category');
  var status = val('pa-status');
  var remarks = val('pa-remarks').trim();
  var editId = val('pa-edit-id');

  if (!adviceNo || !date || !vendorName || !bankName || !accountNo || !amount) {
    uiAlert('Please fill in all mandatory fields: Advice No, Date, Vendor Name, Bank Name, Account No, and Amount.');
    return;
  }

  var fileInput = $('pa-file');
  var file = (fileInput && fileInput.files) ? fileInput.files[0] : null;

  var onComplete = function(attachObj) {
    if (!DB.paymentAdvices) DB.paymentAdvices = [];
    
    var rec;
    if (editId) {
      rec = DB.paymentAdvices.find(function(x){ return x.id === editId; });
    }
    
    if (!rec) {
      rec = {
        id: 'pa_' + Date.now(),
        createdBy: CU ? CU.username : 'admin',
        createdAt: new Date().toISOString()
      };
      DB.paymentAdvices.unshift(rec);
    }

    rec.companyId = companyId;
    rec.adviceNo = adviceNo;
    rec.date = date;
    rec.vendorName = vendorName;
    rec.bankName = bankName;
    rec.accountNo = accountNo;
    rec.ifsc = ifsc;
    rec.branch = branch;
    rec.amount = amount;
    rec.paymentMode = paymentMode;
    rec.utrNo = utrNo;
    rec.vessel = vessel;
    rec.category = category;
    rec.status = status;
    rec.remarks = remarks;

    if (attachObj) {
      rec.attachment = attachObj.data || attachObj.url;
      rec.attachmentName = attachObj.name;
    }

    saveDB();
    closeModal('m-pa-add');
    renderPaymentAdvices();
    toast('Payment Advice saved successfully ✓');
  };

  if (file) {
    uploadAttachment(file, 'payment_advices', onComplete);
  } else {
    onComplete(null);
  }
}

function deletePaymentAdvice(id) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Admin access required', 'var(--err)');
    return;
  }
  if (!confirm('Are you sure you want to delete this Payment Advice?')) return;
  DB.paymentAdvices = (DB.paymentAdvices || []).filter(function(x){ return x.id !== id; });
  saveDB();
  renderPaymentAdvices();
  toast('Payment Advice deleted ✓');
}

function openPaymentAdviceVoucher(id) {
  var item = (DB.paymentAdvices || []).find(function(x){ return x.id === id; });
  if (!item) return;

  var comp = null;
  if (item.companyId) {
    comp = (DB.companies || []).find(function(c){ return c.id === item.companyId; });
  }
  if (!comp && DB.companies && DB.companies.length) comp = DB.companies[0];
  if (!comp) comp = { name: 'ACE MARINE', address: 'Jamnagar, Gujarat, India', phone: '+91 93289 98664' };

  var logoImgHtml = '';
  if (comp.logo) {
    logoImgHtml = '<img src="' + comp.logo + '" style="max-height:70px;max-width:220px;object-fit:contain;margin-bottom:8px;display:block;margin-left:auto;margin-right:auto"/>';
  } else {
    logoImgHtml = '<div style="font-size:28px;margin-bottom:4px">🏢</div>';
  }

  var html = '' +
    '<div style="text-align:center;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:16px">' +
      logoImgHtml +
      '<div style="font-size:22px;font-weight:900;letter-spacing:1px;color:#0f172a">' + esc(comp.name).toUpperCase() + '</div>' +
      '<div style="font-size:11px;color:#475569">' + esc(comp.address || comp.addr || '') + (comp.phone ? (' | Contact: ' + esc(comp.phone)) : '') + (comp.email ? (' | Email: ' + esc(comp.email)) : '') + (comp.gst ? (' | GST: ' + esc(comp.gst)) : '') + '</div>' +
      '<div style="display:inline-block;margin-top:8px;padding:4px 16px;background:#1e293b;color:#fff;font-size:13px;font-weight:800;letter-spacing:1.5px;border-radius:4px">OFFICIAL PAYMENT ADVICE</div>' +
    '</div>' +

    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:12px;margin-bottom:16px;background:#f8fafc;padding:12px;border-radius:6px;border:1px solid #e2e8f0">' +
      '<div><strong>Advice Ref No:</strong> <span style="color:#2563eb;font-weight:700">' + esc(item.adviceNo) + '</span></div>' +
      '<div><strong>Date:</strong> ' + esc(item.date) + '</div>' +
      '<div><strong>Payment Mode:</strong> ' + esc(item.paymentMode) + '</div>' +
      '<div><strong>UTR / Ref No:</strong> <span style="font-weight:700">' + esc(item.utrNo || 'N/A') + '</span></div>' +
      '<div><strong>Associated Vessel:</strong> ' + esc(item.vessel || 'Office / Fleet') + '</div>' +
      '<div><strong>Category:</strong> ' + esc(item.category) + '</div>' +
    '</div>' +

    '<div style="margin-bottom:16px">' +
      '<div style="font-size:12px;font-weight:800;color:#334155;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">BENEFICIARY BANK DETAILS</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12px">' +
        '<tr><td style="padding:6px;border:1px solid #cbd5e1;background:#f1f5f9;width:30%"><strong>Beneficiary Name:</strong></td><td style="padding:6px;border:1px solid #cbd5e1;font-weight:700">' + esc(item.vendorName) + '</td></tr>' +
        '<tr><td style="padding:6px;border:1px solid #cbd5e1;background:#f1f5f9"><strong>Bank Name:</strong></td><td style="padding:6px;border:1px solid #cbd5e1">' + esc(item.bankName) + '</td></tr>' +
        '<tr><td style="padding:6px;border:1px solid #cbd5e1;background:#f1f5f9"><strong>Account Number:</strong></td><td style="padding:6px;border:1px solid #cbd5e1;font-weight:700">' + esc(item.accountNo) + '</td></tr>' +
        '<tr><td style="padding:6px;border:1px solid #cbd5e1;background:#f1f5f9"><strong>IFSC / SWIFT Code:</strong></td><td style="padding:6px;border:1px solid #cbd5e1">' + esc(item.ifsc || 'N/A') + '</td></tr>' +
        '<tr><td style="padding:6px;border:1px solid #cbd5e1;background:#f1f5f9"><strong>Branch:</strong></td><td style="padding:6px;border:1px solid #cbd5e1">' + esc(item.branch || 'N/A') + '</td></tr>' +
        '<tr><td style="padding:6px;border:1px solid #cbd5e1;background:#f1f5f9"><strong>Total Amount Remitted:</strong></td><td style="padding:6px;border:1px solid #cbd5e1;font-size:15px;font-weight:900;color:#16a34a">₹' + (parseFloat(item.amount)||0).toLocaleString('en-IN') + '</td></tr>' +
      '</table>' +
    '</div>' +

    '<div style="margin-bottom:16px;font-size:12px;background:#fffbebf0;border:1px solid #fde68a;padding:10px;border-radius:6px">' +
      '<strong>Remarks / Purpose:</strong> ' + (esc(item.remarks) || 'Payment released as per approved purchase order / service invoice.') +
    '</div>' +

    '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px;padding-top:20px;border-top:1px solid #e2e8f0;font-size:11px">' +
      '<div><div>Prepared By: <strong>' + esc(item.createdBy || 'Accounts Admin') + '</strong></div><div>Date: ' + esc(item.date) + '</div></div>' +
      '<div style="text-align:right"><div>Authorized Signatory</div><div style="height:35px"></div><div style="font-weight:800;color:#0f172a">' + esc(comp.name).toUpperCase() + '</div></div>' +
    '</div>';

  var area = $('pa-voucher-printable-area');
  if (area) area.innerHTML = html;

  openModal('m-pa-view');
}

function printPaymentAdviceVoucher() {
  var area = $('pa-voucher-printable-area');
  if (!area) return;

  var w = window.open('', '_blank', 'width=800,height=900');
  w.document.write('<html><head><title>TugWatch — Marine Fleet Operations OS</title>' +
    '<style>body{font-family:sans-serif;padding:20px;color:#000} table{width:100%;border-collapse:collapse} td{padding:6px;border:1px solid #ccc}</style>' +
    '</head><body>' + area.innerHTML + '</body></html>');
  w.document.close();
  w.focus();
  setTimeout(function(){ w.print(); w.close(); }, 300);
}

function exportPaymentAdvicesExcel() {
  if (typeof XLSX === 'undefined') {
    uiAlert('Excel export library unavailable in offline mode.');
    return;
  }
  var data = (DB.paymentAdvices || []).map(function(x) {
    return {
      'Advice No': x.adviceNo,
      'Date': x.date,
      'Vendor / Payee': x.vendorName,
      'Bank Name': x.bankName,
      'Account No': x.accountNo,
      'IFSC': x.ifsc,
      'Amount (INR)': x.amount,
      'Payment Mode': x.paymentMode,
      'UTR / Ref No': x.utrNo,
      'Vessel': x.vessel,
      'Category': x.category,
      'Status': x.status,
      'Remarks': x.remarks
    };
  });
  var ws = XLSX.utils.json_to_sheet(data);
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Payment Advices');
  XLSX.writeFile(wb, 'TugWatch_Payment_Advices_' + today() + '.xlsx');
}



