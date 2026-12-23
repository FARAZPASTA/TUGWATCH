// ─── QUOTATIONS ───────────────────────────────────────
var _qtLineCount = 0;
var _qtSelectedType = '';

// Default terms per vessel type
var QT_DEFAULT_TERMS = {
  steel_towing: 'Payment: 50% advance before commencement, balance within 7 days of completion.\nFuel: To be supplied by charterer / owner.\nValidity: 30 days from date of quotation.\nForce Majeure: Delays due to weather / port authority not accountable.',
  tugboat: '1. PAYMENT TERMS:\n   • 70% of lump sum hire + 18% GST payable prior to mobilisation.\n   • Balance 30% + GST payable upon commencement of towage (when towline is connected).\n   • Mobilisation Lead Time: 48 hours minimum after receipt of 70% advance and all required documents.\n\n2. CHARTERER\'S ACCOUNT (not included in hire):\n   • Port dues, pilotage, VTMS/VTS charges for Tug and Barge at all ports.\n   • Inward/outward port agency fees at all ports.\n   • MMD/IRS/Class survey inspection of Barge for towing seaworthiness.\n   • Towing Plan approval by IRS (48 hrs minimum). If arranged through Tug Owner, charged extra.\n   • All port entry/exit expenses in event of diversion to port of refuge.\n   • Insurance for Barge as per MS Act and statutory requirements.\n   • All statutory documents for Barge: Registry, Survey Certificate, Stability Booklet, GA Plan, Insurance.\n\n3. DETENTION: Tug allowed ONE (1) free calendar day turnaround at each port. Detention thereafter: INR 2,00,000/- per day or part thereof.\n\n4. WATER DEPTH: Tug shall not enter any area where available draft is less than FOUR (4) metres at lowest low water tide.\n\n5. WEATHER & FORCE MAJEURE: Operations subject to prevailing sea/weather conditions at all times. Master\'s decision is final. Time lost due to adverse weather shall not count as detention against Tug Owner.\n\n6. PRE-COMMENCEMENT WEATHER: If weather unsafe on arrival, 50% of daily detention rate (INR 1,00,000/- per day) shared equally between Charterer and Tug Owner during waiting period.\n\n7. MASTER\'S AUTHORITY: Master has absolute authority for safety of Tug, crew, Barge and environment. Master may cast off towline without prior notice in emergency.\n\n8. INSURANCE: Charterer to maintain H&M insurance for Barge (not less than market value), P&I Club cover, and all statutory insurance under MS Act, 1958.\n\n9. SEAWORTHINESS: Charterer warrants Barge is seaworthy and holds all valid certificates: IRS/DG Shipping survey, Registry Certificate, Stability Booklet, Load Line Certificate.\n\n10. TOWING PLAN: IRS-approved Towing Plan mandatory prior to commencement. Min. 48 hours required from submission of all documents.\n\n11. LIABILITY LIMITATION: Tug Owner\'s liability limited to value of Charter Hire paid. Tug Owner not liable for consequential, indirect or special damages.\n\n12. GOVERNING LAW: Laws of India. Disputes by arbitration in Mumbai under Arbitration & Conciliation Act, 1996.\n\n13. VALIDITY: This offer is valid for 7 (seven) days from date of issue, subject to Tug remaining uncommitted.\n\nACCEPTANCE: Confirmed by Charterer in writing (email acceptable) + 70% advance received in Tug Owner\'s bank account.',
  barge: 'Cargo: Shipper to ensure proper lashing and securing of cargo.\nDemurrage: Rs. 15,000 per day after agreed laytime of 48 hours.\nPayment: As per charter party agreement.\nValidity: 30 days.',
  survey: 'Survey fees payable in advance. Report to be delivered within 5 working days.\nRe-inspection charges applicable if vessel fails initial survey.\nValidity: 15 days.',
  custom: 'Payment terms as agreed. Validity: 30 days from date of quotation.'
};

// Pre-filled line items per type
var QT_DEFAULT_ITEMS = {
  steel_towing: [
    {desc:'Towing Hire Charges (per day)', qty:1, unit:'Day', rate:0},
    {desc:'Mobilisation / De-mobilisation Charges', qty:1, unit:'LS', rate:0},
    {desc:'Crew Wages (included / separate)', qty:1, unit:'LS', rate:0},
    {desc:'Port Dues & Levies', qty:1, unit:'LS', rate:0},
  ],
  tugboat: [
    {desc:'Charter Hire — Lump Sum (Towage from ___ to ___)', qty:1, unit:'LS', rate:4200000},
    {desc:'GST (18%) on Charter Hire', qty:1, unit:'LS', rate:756000},
    {desc:'Detention Charges (if applicable — beyond 1 free day per port)', qty:1, unit:'Day', rate:200000},
    {desc:'Weather Waiting Charges (if applicable — 50% detention rate)', qty:1, unit:'Day', rate:100000},
    {desc:'Towing Plan Arrangement (if commissioned through Tug Owner)', qty:1, unit:'LS', rate:0},
    {desc:'Port Dues / Pilotage / VTMS Charges (Charterer\'s Account — for reference)', qty:1, unit:'LS', rate:0},
    {desc:'Port Agency Fees — Load & Discharge Port (Charterer\'s Account)', qty:1, unit:'LS', rate:0},
  ],
  barge: [
    {desc:'Barge Hire Charges', qty:1, unit:'Day', rate:0},
    {desc:'Loading / Unloading Assistance', qty:1, unit:'LS', rate:0},
    {desc:'Port & Anchorage Charges', qty:1, unit:'LS', rate:0},
  ],
  survey: [
    {desc:'Annual Survey Fee', qty:1, unit:'LS', rate:0},
    {desc:'Classification Survey', qty:1, unit:'LS', rate:0},
    {desc:'Dry Dock Inspection', qty:1, unit:'Day', rate:0},
    {desc:'Travel & Accommodation', qty:1, unit:'LS', rate:0},
  ],
  custom: [
    {desc:'Service Charges', qty:1, unit:'LS', rate:0},
  ]
};

/* ── Seed towing format from ACE/TOW/2026/27 on first load ─── */
function seedTowingFormat() {
  if (!DB.quotationFormats) DB.quotationFormats = [];
  var already = DB.quotationFormats.find(function(f){ return f.name === 'ACE Marine — Tug Towage Offer (Standard)'; });
  if (already) return;
  DB.quotationFormats.push({
    id: uid(),
    name: 'ACE Marine — Tug Towage Offer (Standard)',
    type: 'tugboat',
    vesselType: 'Tug Boat / Towage',
    items: QT_DEFAULT_ITEMS.tugboat,
    terms: QT_DEFAULT_TERMS.tugboat,
    sectionHeader: 'TOWAGE OFFER',
    refPrefix: 'ACE/TOW/',
    sections: {
      parties: true,
      scope: 'Mobilisation of Tug to commencement point.\nConnection of towline and commencement of towage operation.\nSafe delivery of Barge to agreed arrival point.\nCrew, fuel, fresh water, provisions and standard deck equipment included.',
      charterersAccount: true,
      detention: 'ONE (1) free calendar day at each port. INR 2,00,000/- per day thereafter.',
      waterDepth: 'Minimum FOUR (4) metres at lowest low water tide.',
      governing: 'Laws of India — Arbitration in Mumbai under Arbitration & Conciliation Act, 1996.',
    },
    ts: Date.now(),
    seeded: true
  });
  saveDB();
}

function openNewQuotation() {
  if (!canAccessPO()) { uiAlert('Access restricted to Master Admin and authorised admins only.'); return; }
  _qtLineCount = 0;
  _qtSelectedType = '';
  document.getElementById('qt-no').value = 'TW-QT-' + new Date().getFullYear() + '-' + String((DB.quotations||[]).length+1).padStart(3,'0');
  document.getElementById('qt-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('qt-valid').value = '';
  document.getElementById('qt-client').value = '';
  document.getElementById('qt-client-contact').value = '';
  document.getElementById('qt-client-addr').value = '';
  document.getElementById('qt-vessel-name').value = '';
  document.getElementById('qt-vessel-type').value = '';
  document.getElementById('qt-vessel-grt').value = '';
  document.getElementById('qt-job-desc').value = '';
  document.getElementById('qt-terms').value = '';
  document.getElementById('qt-format-name').value = '';
  document.getElementById('qt-items-tbody').innerHTML = '';
  // Populate vessel select
  var vtSel = document.getElementById('qt-vessel-sel');
  if (vtSel) {
    vtSel.innerHTML = '<option value="">— Select vessel —</option>' +
      (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+v.name+(v.type?' ('+v.type+')':'')+'</option>'; }).join('') +
      '<option value="custom">✏️ Enter manually</option>';
  }
  document.querySelectorAll('.qt-type-btn').forEach(function(b){ b.style.background='#f8f9fa'; b.style.borderColor='#e4e6eb'; b.style.color='#1c1e21'; });
  document.getElementById('qt-type').value = '';
  calcQtTotal();
  openModal('m-quotation');
}

function selectQtType(btn, type) {
  _qtSelectedType = type;
  document.getElementById('qt-type').value = type;
  document.querySelectorAll('.qt-type-btn').forEach(function(b){ b.style.background='#f8f9fa'; b.style.borderColor='#e4e6eb'; b.style.color='#1c1e21'; });
  btn.style.background = '#1877f2'; btn.style.borderColor = '#1877f2'; btn.style.color = '#fff';
  // Load default items
  document.getElementById('qt-items-tbody').innerHTML = '';
  _qtLineCount = 0;
  (QT_DEFAULT_ITEMS[type]||[]).forEach(function(item){ addQtLineItem(item.desc, item.qty, item.unit, item.rate); });
  // Load default terms
  document.getElementById('qt-terms').value = QT_DEFAULT_TERMS[type] || '';
}

function addQtLineItem(desc, qty, unit, rate) {
  _qtLineCount++;
  var n = _qtLineCount;
  var tbody = document.getElementById('qt-items-tbody');
  var tr = document.createElement('tr');
  tr.id = 'qt-row-'+n;
  tr.style.borderBottom = '1px solid #f0f2f5';
  tr.innerHTML = `
    <td style="padding:6px 8px;font-size:11px;color:#65676b">${n}</td>
    <td style="padding:6px 8px"><input class="form-input" style="font-size:11px;padding:5px 8px" placeholder="Description" value="${desc||''}" oninput="calcQtTotal()" id="qt-desc-${n}"></td>
    <td style="padding:6px 8px"><input class="form-input" style="font-size:11px;padding:5px 8px;text-align:right;width:60px" type="number" value="${qty||1}" oninput="calcQtTotal()" id="qt-qty-${n}"></td>
    <td style="padding:6px 8px"><input class="form-input" style="font-size:11px;padding:5px 8px;width:60px" placeholder="LS/Day/MT" value="${unit||'LS'}" id="qt-unit-${n}"></td>
    <td style="padding:6px 8px"><input class="form-input" style="font-size:11px;padding:5px 8px;text-align:right;width:90px" type="number" value="${rate||0}" oninput="calcQtTotal()" id="qt-rate-${n}"></td>
    <td style="padding:6px 8px;text-align:right;font-size:11px;font-weight:600" id="qt-amt-${n}">Rs. 0</td>
    <td style="padding:6px 8px"><button type="button" onclick="document.getElementById('qt-row-${n}').remove();calcQtTotal()" style="background:none;border:none;cursor:pointer;color:#e74c3c;font-size:14px">✕</button></td>
  `;
  tbody.appendChild(tr);
  calcQtTotal();
}

function calcQtTotal() {
  var subtotal = 0;
  var tbody = document.getElementById('qt-items-tbody');
  if (!tbody) return;
  tbody.querySelectorAll('tr').forEach(function(tr) {
    var id = tr.id.replace('qt-row-','');
    var qty = parseFloat((document.getElementById('qt-qty-'+id)||{}).value||0);
    var rate = parseFloat((document.getElementById('qt-rate-'+id)||{}).value||0);
    var amt = qty * rate;
    subtotal += amt;
    var amtEl = document.getElementById('qt-amt-'+id);
    if (amtEl) amtEl.textContent = 'Rs. ' + amt.toLocaleString('en-IN');
  });
  var gstRate = parseFloat((document.getElementById('qt-gst-rate')||{}).value||0);
  var gstAmt = subtotal * gstRate / 100;
  var total = subtotal + gstAmt;
  var el = document.getElementById('qt-subtotal'); if(el) el.textContent = 'Rs. '+subtotal.toLocaleString('en-IN');
  var el2 = document.getElementById('qt-gst-amt'); if(el2) el2.textContent = 'Rs. '+gstAmt.toLocaleString('en-IN');
  var el3 = document.getElementById('qt-total'); if(el3) el3.textContent = 'Rs. '+total.toLocaleString('en-IN');
  return {subtotal:subtotal, gstAmt:gstAmt, total:total};
}

function getQtItems() {
  var items = [];
  var tbody = document.getElementById('qt-items-tbody');
  tbody.querySelectorAll('tr').forEach(function(tr) {
    var id = tr.id.replace('qt-row-','');
    items.push({
      desc: (document.getElementById('qt-desc-'+id)||{}).value||'',
      qty: parseFloat((document.getElementById('qt-qty-'+id)||{}).value||0),
      unit: (document.getElementById('qt-unit-'+id)||{}).value||'',
      rate: parseFloat((document.getElementById('qt-rate-'+id)||{}).value||0),
    });
  });
  return items;
}


function editQuotation(id) {
  var qt = (DB.quotations||[]).find(function(q){ return q.id===id; });
  if (!qt) return;
  // Open modal
  openModal('m-quotation');
  document.getElementById('quot-modal-title').textContent = 'Edit Quotation';
  // Fill header fields
  document.getElementById('qt-no').value    = qt.no||'';
  document.getElementById('qt-date').value  = qt.date||'';
  document.getElementById('qt-valid').value = qt.valid||'';
  // Fill client
  document.getElementById('qt-client').value         = qt.client||'';
  document.getElementById('qt-client-contact').value = qt.clientContact||'';
  document.getElementById('qt-client-addr').value    = qt.clientAddr||'';
  // Fill vessel/job
  document.getElementById('qt-vessel-name').value = qt.vesselName||'';
  document.getElementById('qt-vessel-type').value = qt.vesselType||'';
  document.getElementById('qt-vessel-grt').value  = qt.vesselGRT||'';
  document.getElementById('qt-job-desc').value    = qt.jobDesc||'';
  // Terms
  document.getElementById('qt-terms').value = qt.terms||'';
  // GST
  var gstEl = document.getElementById('qt-gst-rate');
  if (gstEl) gstEl.value = String(qt.gstRate||0);
  // Type button
  _qtSelectedType = qt.type||'';
  document.getElementById('qt-type').value = _qtSelectedType;
  document.querySelectorAll('.qt-type-btn').forEach(function(b){
    b.style.background='#f8f9fa'; b.style.borderColor='#e4e6eb'; b.style.color='#1c1e21';
  });
  if (_qtSelectedType) {
    var activeBtn = document.querySelector('[onclick*="selectQtType"][onclick*="' + _qtSelectedType + '"]');
    if (activeBtn) { activeBtn.style.background='#1877f2'; activeBtn.style.borderColor='#1877f2'; activeBtn.style.color='#fff'; }
  }
  // Line items
  document.getElementById('qt-items-tbody').innerHTML = '';
  _qtLineCount = 0;
  (qt.items||[]).forEach(function(item){ addQtLineItem(item.desc, item.qty, item.unit, item.rate); });
  calcQtTotal();
  // Store edit id
  document.getElementById('m-quotation').dataset.editId = id;
  // Override save to update instead of create
  document.getElementById('m-quotation').dataset.isEdit = '1';
}

function saveQuotation(andPrint) {
  var qno = document.getElementById('qt-no').value.trim();
  if (!qno) { uiAlert('Enter quotation number'); return; }
  var client = document.getElementById('qt-client').value.trim();
  if (!client) { uiAlert('Enter client name'); return; }
  var totals = calcQtTotal();
  var items = getQtItems();
  var modal = document.getElementById('m-quotation');
  var isEdit = modal && modal.dataset.isEdit === '1';
  var editId = modal && modal.dataset.editId;
  var qt = {
    id: isEdit && editId ? editId : uid(),
    no: qno,
    date: document.getElementById('qt-date').value,
    valid: document.getElementById('qt-valid').value,
    type: document.getElementById('qt-type').value,
    client: client,
    clientContact: document.getElementById('qt-client-contact').value,
    clientAddr: document.getElementById('qt-client-addr').value,
    vesselName: document.getElementById('qt-vessel-name').value,
    vesselType: document.getElementById('qt-vessel-type').value,
    vesselGRT: document.getElementById('qt-vessel-grt').value,
    jobDesc: document.getElementById('qt-job-desc').value,
    items: items,
    gstRate: parseFloat(document.getElementById('qt-gst-rate').value||0),
    subtotal: totals.subtotal, gstAmt: totals.gstAmt, total: totals.total,
    terms: document.getElementById('qt-terms').value,
    ts: Date.now(), author: CU ? CU.user : '',
    status: andPrint ? 'final' : 'draft',
  };
  if (!DB.quotations) DB.quotations = [];
  if (isEdit && editId) {
    var idx2 = DB.quotations.findIndex(function(q){ return q.id===editId; });
    if (idx2>=0) DB.quotations[idx2] = qt; else DB.quotations.push(qt);
  } else {
    DB.quotations.push(qt);
  }
  // Reset edit state
  if (modal) { modal.dataset.isEdit=''; modal.dataset.editId=''; }
  // Save as format if name provided
  var fmtName = document.getElementById('qt-format-name').value.trim();
  if (fmtName) {
    if (!DB.quotationFormats) DB.quotationFormats = [];
    DB.quotationFormats.push({ id:uid(), name:fmtName, type:qt.type, items:items, terms:qt.terms, ts:Date.now() });
    toast('Format "'+fmtName+'" saved!');
  }
  saveDB();
  // Auto-save to DocVault under the vessel's folder
  var vaultVesselId = (document.getElementById('qt-vessel-sel') && document.getElementById('qt-vessel-sel').value) || 'all';
  DB.vaultFolders = DB.vaultFolders || [];
  var vaultFolder = DB.vaultFolders.find(function(f){ return f.name === 'Quotations' && (f.vessel === vaultVesselId || f.vessel === 'all'); });
  if (!vaultFolder) {
    vaultFolder = { id: uid(), name: 'Quotations', cat: 'Commercial', vessel: vaultVesselId, files: [], created: today() };
    DB.vaultFolders.push(vaultFolder);
  }
  vaultFolder.files = vaultFolder.files || [];
  vaultFolder.files.push({ name: qno + ' — ' + client + '.quotation', type: 'quotation', refId: qt.id, date: today(), by: CU ? CU.user : '' });
  saveDB();
  if (nb) nb.textContent = (DB.quotations||[]).length;
  closeModal('m-quotation');
  renderQuotations();
  if (andPrint) printQuotationPDF(qt);
  toast('Quotation saved: ' + qno);
  audit('Quotation saved: '+qno+' for '+client, 'var(--ok)');
}

function saveAndPrintQuotation() { saveQuotation(true); }

function printQuotationPDF(qt) {
  var w = window.open('', '_blank');
  if (!w) { uiAlert('Allow popups to download quotation PDF'); return; }
  var company = (DB.companies||[])[0] || {name:'TugWatch Marine', addr:'', phone:'', email:'', gst:''};
  var typeLabels = {steel_towing:'Steel Boat / Towing Services', tugboat:'Tug Boat Services', barge:'Barge / Cargo Services', survey:'Survey Services', custom:'Marine Services'};
  var itemRows = (qt.items||[]).map(function(item, i) {
    return '<tr><td style="padding:8px;border-bottom:1px solid #e4e6eb">'+(i+1)+'</td>'
         + '<td style="padding:8px;border-bottom:1px solid #e4e6eb">'+item.desc+'</td>'
         + '<td style="padding:8px;border-bottom:1px solid #e4e6eb;text-align:right">'+item.qty+'</td>'
         + '<td style="padding:8px;border-bottom:1px solid #e4e6eb">'+item.unit+'</td>'
         + '<td style="padding:8px;border-bottom:1px solid #e4e6eb;text-align:right">'+Number(item.rate).toLocaleString('en-IN')+'</td>'
         + '<td style="padding:8px;border-bottom:1px solid #e4e6eb;text-align:right;font-weight:600">'+Number(item.qty*item.rate).toLocaleString('en-IN')+'</td></tr>';
  }).join('');
  var html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>TugWatch — Marine Fleet Operations OS</title>
  <style>
    body{font-family:Arial,sans-serif;margin:0;padding:0;color:#1c1e21}
    .page{max-width:800px;margin:0 auto;padding:40px}
    .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0B2545;padding-bottom:20px;margin-bottom:24px}
    .co-name{font-size:22px;font-weight:700;color:#0B2545}
    .qt-no{font-size:14px;font-weight:700;color:#1565C0;text-align:right}
    table{width:100%;border-collapse:collapse}
    th{background:#0B2545;color:#fff;padding:10px 8px;text-align:left;font-size:11px;font-weight:700}
    .total-row td{font-weight:700;font-size:13px;color:#0B2545}
    @media print{.page{padding:20px}.no-print{display:none}}
  </style></head><body>
  <div class="page">
    <div class="hdr">
      <div>${company.logo?`<img src="${company.logo}" style="height:50px;margin-bottom:8px;display:block">`:''}<div class="co-name">${company.name}</div><div style="font-size:10px;color:#65676b;margin-top:4px">${company.addr||''}<br>${company.phone?'📞 '+company.phone:''} ${company.email?'✉ '+company.email:''}<br>${company.gst?'GST: '+company.gst:''}</div></div>
      <div class="qt-no">
        <div style="font-size:20px;font-weight:700;color:#0B2545">QUOTATION</div>
        <div style="margin-top:6px">No: <strong>${qt.no}</strong></div>
        <div>Date: ${qt.date?new Date(qt.date+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'}):''}</div>
        ${qt.valid?`<div>Valid Until: ${new Date(qt.valid+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'})}</div>`:''}
        <div style="margin-top:6px;padding:4px 10px;background:#e7f3ff;border-radius:4px;font-size:10px">${typeLabels[qt.type]||'Marine Services'}</div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:24px">
      <div style="background:#f8f9fa;padding:14px;border-radius:8px;border-left:4px solid #0B2545">
        <div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#65676b;margin-bottom:6px">BILL TO</div>
        <div style="font-size:14px;font-weight:700">${qt.client}</div>
        ${qt.clientAddr?`<div style="font-size:11px;color:#65676b;margin-top:4px">${qt.clientAddr}</div>`:''}
        ${qt.clientContact?`<div style="font-size:11px;color:#1877f2;margin-top:4px">${qt.clientContact}</div>`:''}
      </div>
      <div style="background:#f8f9fa;padding:14px;border-radius:8px;border-left:4px solid #1565C0">
        <div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#65676b;margin-bottom:6px">JOB DETAILS</div>
        ${qt.vesselName?`<div><strong>Vessel:</strong> ${qt.vesselName} (${qt.vesselType||''}) ${qt.vesselGRT?'— '+qt.vesselGRT:''}</div>`:''}
        ${qt.jobDesc?`<div style="font-size:11px;color:#65676b;margin-top:6px">${qt.jobDesc}</div>`:''}
      </div>
    </div>
    <table>
      <thead><tr><th style="width:40px">#</th><th>Description</th><th style="width:50px;text-align:right">Qty</th><th style="width:60px">Unit</th><th style="width:100px;text-align:right">Rate (Rs.)</th><th style="width:110px;text-align:right">Amount (Rs.)</th></tr></thead>
      <tbody>${itemRows}</tbody>
      <tfoot>
        <tr><td colspan="5" style="text-align:right;padding:8px;font-size:12px">Subtotal</td><td style="text-align:right;padding:8px;font-weight:600">${Number(qt.subtotal||0).toLocaleString('en-IN')}</td></tr>
        ${(qt.gstRate||0)>0?`<tr><td colspan="5" style="text-align:right;padding:8px;font-size:12px">GST @ ${qt.gstRate}%</td><td style="text-align:right;padding:8px;font-weight:600">${Number(qt.gstAmt||0).toLocaleString('en-IN')}</td></tr>`:''}
        <tr class="total-row" style="background:#e7f3ff"><td colspan="5" style="text-align:right;padding:10px;font-size:13px">TOTAL</td><td style="text-align:right;padding:10px;font-size:15px;color:#0B2545">Rs. ${Number(qt.total||0).toLocaleString('en-IN')}</td></tr>
      </tfoot>
    </table>
    ${qt.terms?`<div style="margin-top:24px;background:#f8f9fa;padding:14px;border-radius:8px"><div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#65676b;margin-bottom:8px">TERMS & CONDITIONS</div><div style="font-size:11px;color:#444;white-space:pre-line">${qt.terms}</div></div>`:''}
    <div style="margin-top:32px;display:flex;justify-content:space-between">
      <div style="text-align:center"><div style="border-top:2px solid #0B2545;width:200px;padding-top:8px;font-size:11px;color:#65676b">Authorised Signature</div></div>
      <div style="text-align:center"><div style="border-top:2px solid #0B2545;width:200px;padding-top:8px;font-size:11px;color:#65676b">Client Acceptance</div></div>
    </div>
    <div style="text-align:center;margin-top:24px;font-size:9px;color:#9a9fa8;border-top:1px solid #e4e6eb;padding-top:12px">
      ${company.name} | ${company.phone||''} | ${company.email||''}
    </div>
    <div class="no-print" style="text-align:center;margin-top:20px">
      <button onclick="window.print()" style="padding:10px 24px;background:#0B2545;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">🖨️ Print / Save as PDF</button>
    </div>
  </div><\/body><\/html>`;
  w.document.write(html);
  w.document.close();
}

function renderQuotations() {
  var list = document.getElementById('quotations-list');
  if (!list) return;
  var nb = document.getElementById('nb-quotations');
  if (nb) nb.textContent = (DB.quotations||[]).length;
  if (!DB.quotations || !DB.quotations.length) {
    list.innerHTML = '<div class="empty">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>' +
    '<strong>No Quotations Yet</strong>' +
    '<p>Create professional quotations for towing, tug hire, barge, and survey jobs.</p>' +
    '<button class="btn btn-primary" onclick="openNewQuotation()" style="margin:0 auto">+ New Quotation</button>' +
    '</div>';
    return;
  }
  var typeLabels = {steel_towing:'⚙️ Steel/Towing',tugboat:'🚢 Tug Boat',barge:'🛥️ Barge',survey:'🔍 Survey',custom:'✏️ Custom'};
  list.innerHTML = DB.quotations.slice().reverse().map(function(qt) {
    return `<div style="background:#fff;border:1px solid #e4e6eb;border-radius:10px;padding:16px;display:flex;align-items:center;gap:16px">
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <div style="font-size:15px;font-weight:700;color:#0B2545">${qt.no}</div>
          <span style="font-size:9px;background:#e7f3ff;color:#1565C0;padding:2px 8px;border-radius:20px;font-weight:600">${typeLabels[qt.type]||qt.type||'—'}</span>
          <span style="font-size:9px;background:${qt.status==='final'?'#d4edda':'#fff3b0'};color:${qt.status==='final'?'#1B7A4A':'#856404'};padding:2px 8px;border-radius:20px;font-weight:600">${qt.status==='final'?'Final':'Draft'}</span>
        </div>
        <div style="font-size:13px;font-weight:600;margin-top:4px">${qt.client}</div>
        <div style="font-size:11px;color:#65676b;margin-top:2px">${qt.date?new Date(qt.date+'T00:00:00').toLocaleDateString('en-IN'):''} ${qt.vesselName?' · '+qt.vesselName:''}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:16px;font-weight:700;color:#0B2545">Rs. ${Number(qt.total||0).toLocaleString('en-IN')}</div>
        <div style="font-size:9px;color:#65676b;margin-top:2px">${qt.items?qt.items.length+' item'+(qt.items.length!==1?'s':''):''}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="btn btn-primary btn-sm" onclick="printQuotationPDF(DB.quotations.find(function(q){return q.id==='${qt.id}'}))">🖨️ PDF</button>
        <button class="btn btn-ghost btn-sm" onclick="editQuotation('${qt.id}')">✏️ Edit</button>
        <button class="btn btn-ghost btn-sm" style="color:#e74c3c" onclick="deleteQuotation('${qt.id}')">Delete</button>
      </div>
    </div>`;
  }).join('');
}

function deleteQuotation(id) {
  var q = (DB.quotations || []).find(function(x){ return x && x.id === id; });
  if (!q) return;
  if (!isMasterOrAdmin()) {
    openDeletionRequestModal({
      col: 'quotations',
      item: q,
      title: 'Quotation: ' + (q.quotationNo || q.title || q.id),
      vesselName: q.vessel ? vname(q.vessel) : 'Commercial'
    });
    return;
  }
  if (!confirm('Delete this quotation?')) return;
  recordToRecentDeletes('quotations', q, 'Quotation: ' + (q.quotationNo || q.title || q.id), (q.vessel ? vname(q.vessel) : ''));
  DB.quotations = (DB.quotations||[]).filter(function(x){ return x && x.id !== id; });
  saveDB();
  if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('quotations');
  renderQuotations();
  toast('Quotation moved to Recycle Bin ✓');
}

function openQuotationFormats() {
  var list = document.getElementById('qt-formats-list');
  var fmts = DB.quotationFormats || [];
  if (!fmts.length) {
    list.innerHTML = '<div style="text-align:center;padding:24px;color:#65676b">No formats saved yet. Create a quotation and enter a format name to save it.</div>';
  } else {
    list.innerHTML = fmts.map(function(f) {
      return `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px;border:1px solid #e4e6eb;border-radius:8px;margin-bottom:8px">
        <div><div style="font-weight:600">${f.name}</div><div style="font-size:10px;color:#65676b">${f.type||''} · ${f.items?f.items.length+' items':''} · ${new Date(f.ts).toLocaleDateString('en-IN')}</div></div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-primary btn-sm" onclick="applyQtFormat('${f.id}')">Use</button>
          <button class="btn btn-ghost btn-sm" onclick="deleteQtFormat('${f.id}')">Delete</button>
        </div>
      </div>`;
    }).join('');
  }
  openModal('m-qt-formats');
}

function applyQtFormat(id) {
  var fmt = (DB.quotationFormats||[]).find(function(f){ return f.id===id; });
  if (!fmt) return;
  document.getElementById('qt-items-tbody').innerHTML = '';
  _qtLineCount = 0;
  (fmt.items||[]).forEach(function(item){ addQtLineItem(item.desc, item.qty, item.unit, item.rate); });
  document.getElementById('qt-terms').value = fmt.terms||'';
  // Select type button
  document.querySelectorAll('.qt-type-btn').forEach(function(b){ b.style.background='#f8f9fa'; b.style.borderColor='#e4e6eb'; b.style.color='#1c1e21'; });
  var typeBtn = document.querySelector('[onclick*="' + fmt.type + '"]');
  if (typeBtn) { typeBtn.style.background='#1877f2'; typeBtn.style.borderColor='#1877f2'; typeBtn.style.color='#fff'; }
  document.getElementById('qt-type').value = fmt.type||'';
  closeModal('m-qt-formats');
  toast('Format "'+fmt.name+'" loaded');
}

function deleteQtFormat(id) {
  if (!confirm('Delete this format?')) return;
  DB.quotationFormats = (DB.quotationFormats||[]).filter(function(f){ return f.id!==id; });
  saveDB(); openQuotationFormats();
}

function loadQtFormat() { openQuotationFormats(); }


// ─── DOCUMENT CYCLES ───────────────────────────────────

// Built-in templates
var CYCLE_TEMPLATES_BUILTIN = {
  voyage_clearance: {
    name: 'Voyage & Mobilization Clearance',
    authority: 'Port Authority / MMD / Customs / Coast Guard',
    desc: 'Complete end-to-end dossier and clearance pipeline for vessel voyage and mobilization permissions',
    steps: [
      {
        title: 'Step 1: Voyage Application & Towing Dossier',
        desc: 'Submit official application with vessel towing and technical particulars.',
        docs: [
          'Application Letter on Company Letterhead',
          'Towing Plan & Method Statement (IRS / Class Approved)',
          'Single Voyage Permission / Coastal Trading License',
          'Stability Booklet & Bollard Pull Endorsement',
          'P&I and Hull & Machinery Cover Note (Voyage Warranty Attached)'
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 2: Crew Manning & Statutory Certifications',
        desc: 'Ensure all sailing crew certifications and statutory vessel papers are active.',
        docs: [
          'Minimum Safe Manning Certificate',
          'Master & Chief Engineer Valid COCs',
          'Signed Crew Sign-On Register & CDCs',
          'Medical Fitness Certificates of All Crew',
          'Valid Vessel Safety Equipment / Trading Certificates'
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 3: Pre-Departure Safety & Bunker Readiness',
        desc: 'Execute pre-departure inspection and calculate fuel reserve margins.',
        docs: [
          'Pre-Departure Towing & Navigational Safety Checklist',
          'Bunker & Fuel Sounding Declaration (Reserve Fuel Included)',
          'Fresh Water & Provisions Adequacy Report',
          'Life-Saving (LSA) & Fire-Fighting (FFA) Equipment Test Log'
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 4: Authority Approvals, NOCs & Email Permissions',
        desc: 'Collect and archive all official clearances, NOCs, and email permissions.',
        docs: [
          'Port Clearance Certificate (PCC) / Outward Clearance',
          'MMD / DG Shipping Single Voyage NOC (Email / Letter)',
          'Customs Outward Clearance & Shipping Bill / NDC',
          'Coast Guard / Naval Intimation & Acknowledgment',
          'VTMS Entry/Exit Clearance & Berth Allocation Email'
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 5: Arrival Intimation & Mobilization Sign-Off',
        desc: 'Log port arrival at destination and submit voyage completion report.',
        docs: [
          'Port Inward Entry Clearance at Destination',
          'Client / Charterer Mobilization Acceptance Report',
          'Master Log Book Extract & Final Fuel Balance',
          'Agent Demobilization Clearance / Acknowledgment'
        ],
        status: 'pending', notes: '', deadline: ''
      }
    ]
  },

  registry: {
    name: 'Vessel Registration (Registry)',
    authority: 'Mercantile Marine Department (MMD)',
    desc: 'Complete process for registering a new vessel under Indian flag',
    steps: [
      {
        title: 'Step 1: Apply for Carving & Marking Note',
        desc: 'Before registry, vessel must have carving & marking approval.',
        docs: ['Application letter from owner/builder','Vessel particulars (LOA, Beam, Depth, GRT, NRT)','Builder\'s Certificate','Engine Certificate','Photographs of vessel'],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 2: Computation of Tonnage',
        desc: 'Surveyor measures and computes GRT/NRT officially.',
        docs: ['Stability booklet','General arrangement plan','Shell expansion plan','Machinery layout plan'],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 3: Prepare Registry Application',
        desc: 'Compile full set of documents for registration application.',
        docs: [
          'Builder\'s Certificate (original)',
          'Master\'s Certificate of the person in command',
          'Request letter from owner for registration',
          'Declaration of Ownership (Form as prescribed)',
          'Declaration of Citizenship — if partnership, all partners must submit notarised ownership & citizenship declaration',
          'Computation of Tonnage (from Step 2)',
          'Engine / Machinery Documents',
          'Stability Booklet (approved)',
          'Declaration of Mortgage or Hypothecation (if applicable)',
          'General Arrangement Plans (drawings)',
          'Shell Expansion Plan',
          'Machinery & Machinery Layout Plan',
          'Propeller, Shafting, Gears, Steering Plan',
          'Pipeline Plans (Bilge, Fire, etc.)',
          'Receipt of Registration Fee Paid',
          'Photographs (vessel from multiple angles)',
          'Form 2 / Form as prescribed',
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 4: Submit Application to MMD',
        desc: 'Submit complete set to MMD office. Obtain acknowledgement receipt.',
        docs: ['Completed application with all docs from Step 3','Registration fee payment receipt','Authority acknowledgement receipt'],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 5: Receive Certificate of Registry',
        desc: 'Collect Certificate of Registry from MMD.',
        docs: ['Certificate of Registry (original)','MMD inspection clearance','Carving & Marking number confirmed'],
        status: 'pending', notes: '', deadline: ''
      },
    ]
  },
  survey: {
    name: 'Annual Survey Application',
    authority: 'Mercantile Marine Department / Classification Society',
    desc: 'Annual survey documents required for vessel class renewal and safety certification',
    steps: [
      {
        title: 'Step 1: Pre-Survey Preparation',
        desc: 'Gather all existing certificates and arrange dry dock if needed.',
        docs: [
          'Copy of last Certificate of Survey',
          'Copy of Certificate of Registration',
          'Insurance Certificate (H&M and P&I)',
          'Previous survey deficiency closure records',
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 2: Crew & Qualification Documents',
        desc: 'Ensure all crew qualifications are current and valid.',
        docs: [
          'Master\'s Certificate of Competency (valid)',
          'Driver / Engineer Certificate',
          'Crew List (latest signed)',
          'CDC (Continuous Discharge Certificate) of all crew',
          'Medical fitness certificates',
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 3: Safety Equipment Certificates',
        desc: 'Verify and arrange safety equipment certification.',
        docs: [
          'Fire Extinguisher Certificate (serviced & valid)',
          'Life Saving Appliance (LSA) inspection record',
          'EPIRB / Radio equipment certificate',
          'Navigation lights test record',
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 4: Dry Dock / Underwater Inspection',
        desc: 'Arrange dry dock for hull inspection by surveyor.',
        docs: [
          'Dry Dock Certificate from dry dock authority',
          'Hull thickness measurement report',
          'Propeller and shaft inspection report',
          'Sea valve inspection report',
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 5: Submit Survey Application (Form 2)',
        desc: 'File Form 2 with all above documents to MMD/Classification Society.',
        docs: [
          'Form 2 — Application for Survey',
          'Freeboard Assigned Certificate',
          'All certificates from Steps 1-4',
          'Survey fee payment receipt',
        ],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 6: Receive Renewed Certificate of Survey',
        desc: 'Collect renewed Certificate of Survey after inspection.',
        docs: ['Renewed Certificate of Survey','Updated class certificate','Any outstanding deficiencies closed'],
        status: 'pending', notes: '', deadline: ''
      },
    ]
  },
  carving: {
    name: 'Carving & Marking Note',
    authority: 'Mercantile Marine Department',
    desc: 'Pre-registration carving and marking note application',
    steps: [
      {
        title: 'Step 1: Apply for Carving Note',
        desc: 'Submit application for carving & marking approval before registry.',
        docs: ['Application letter','Builder\'s Certificate','Engine particulars','Vessel photos','Form as prescribed by MMD'],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 2: MMD Inspection for Carving',
        desc: 'MMD surveyor visits vessel for physical carving note inspection.',
        docs: ['Vessel available for inspection','Owner / representative present','Builder present if required'],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 3: Receive Carving & Marking Note',
        desc: 'Collect approved Carving & Marking Note from MMD.',
        docs: ['Carving & Marking Note (original)','Official vessel marks confirmed on hull'],
        status: 'pending', notes: '', deadline: ''
      },
    ]
  },
  insurance: {
    name: 'Insurance Renewal',
    authority: 'Insurance Company / P&I Club',
    desc: 'Annual H&M and P&I insurance renewal process',
    steps: [
      {
        title: 'Step 1: Gather Renewal Documents',
        docs: ['Current policy copy','Vessel valuation report','Survey certificate (valid)','Loss history statement','Crew list'],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 2: Get Quotes from Insurers',
        docs: ['Quote from current insurer','Comparative quotes from 2-3 other insurers','Club P&I renewal notice'],
        status: 'pending', notes: '', deadline: ''
      },
      {
        title: 'Step 3: Confirm Coverage & Pay Premium',
        docs: ['Premium payment receipt','New policy document (original)','Cover note from insurer'],
        status: 'pending', notes: '', deadline: ''
      },
    ]
  },
};

/* [removed dead duplicate: openNewCycle — later definition is the active one] */

/* [removed dead duplicate: loadCycleTemplate — later definition is the active one] */

var _cycStepCount = 0;
/* [removed dead duplicate: addCycleStep — later definition is the active one] */

/* [removed dead duplicate: appendCycleStepUI — later definition is the active one] */

function onCycleVaultFormatPick(selectEl, n) {
  var fid = selectEl.value;
  if (!fid) return;
  var lf = (DB.letterFormats || []).find(function(f){ return f.id === fid; });
  if (lf) {
    var titleEl = document.getElementById('cstep-fmt-title-' + n);
    var bodyEl = document.getElementById('cstep-fmt-body-' + n);
    if (titleEl) titleEl.value = lf.title || '';
    if (bodyEl) bodyEl.value = lf.content || '';
    toast('Loaded "' + lf.title + '" from Letter Vault ✓', 'var(--ok)');
  }
}
window.onCycleVaultFormatPick = onCycleVaultFormatPick;
/* [removed dead duplicate: getCycleSteps — later definition is the active one] */
/* [removed dead duplicate: editCycle — later definition is the active one] */

/* [removed dead duplicate: saveCycle — later definition is the active one] */
/* [removed dead duplicate: saveCycleAsTemplate — later definition is the active one] */

/* [removed dead duplicate: renderDocCycles — later definition is the active one] */
function openNewCycle() {
  document.getElementById('cyc-name').value = '';
  document.getElementById('cyc-type').value = 'custom';
  document.getElementById('cyc-authority').value = '';
  document.getElementById('cyc-desc').value = '';
  document.getElementById('cyc-deadline').value = '';
  document.getElementById('cyc-steps-list').innerHTML = '';
  // Fill vessel select
  var vsel = document.getElementById('cyc-vessel');
  vsel.innerHTML = '<option value="">Select vessel...</option>';
  (DB.vessels||[]).forEach(function(v){ vsel.innerHTML += '<option value="'+v.id+'">'+v.name+'</option>'; });
  openModal('m-doc-cycle');
}

function loadCycleTemplate() {
  var type = document.getElementById('cyc-type').value;
  var tpl = CYCLE_TEMPLATES_BUILTIN[type];
  if (!tpl) { document.getElementById('cyc-steps-list').innerHTML = ''; return; }
  document.getElementById('cyc-authority').value = tpl.authority||'';
  document.getElementById('cyc-desc').value = tpl.desc||'';
  // Render steps
  var list = document.getElementById('cyc-steps-list');
  list.innerHTML = '';
  tpl.steps.forEach(function(step, i) {
    appendCycleStepUI(step, i);
  });
}

var _cycStepCount = 0;
function addCycleStep(step) {
  var list = document.getElementById('cyc-steps-list');
  appendCycleStepUI(step || {title:'',desc:'',docs:[],status:'pending',notes:'',deadline:''}, list.children.length);
}

function appendCycleStepUI(step, index) {
  var list = document.getElementById('cyc-steps-list');
  var n = _cycStepCount++;
  var div = document.createElement('div');
  div.className = 'cyc-step-ui';
  div.dataset.stepn = n;
  div.style.cssText = 'background:var(--bg2);border:1px solid var(--b2);border-radius:10px;padding:12px;margin-bottom:8px';
  var docsText = (step.docs||[]).join('\n');
  // Attachment chips for saved reference files
  var attHtml = '';
  if (step.attachments && step.attachments.length) {
    attHtml = '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">' +
      step.attachments.map(function(a,ai){
        return '<span style="display:flex;align-items:center;gap:4px;background:var(--bg1);border:1px solid var(--b2);border-radius:5px;padding:3px 8px;font-size:10px">' +
          '📎 <span style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+a.name+'</span>' +
          '<button type="button" style="background:none;border:none;cursor:pointer;color:var(--err);font-size:11px;padding:0 0 0 2px" onclick="removeCycleStepAttachment(this,'+ai+')">✕</button>' +
        '</span>';
      }).join('') +
    '</div>';
  }
  div.innerHTML =
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' +
      '<div style="width:24px;height:24px;background:#0B2545;color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0">'+(index+1)+'</div>' +
      '<input class="form-input" style="flex:1;font-weight:600" placeholder="Step title *" value="'+(step.title||'').replace(/"/g,'&quot;')+'" id="cstep-title-'+n+'">' +
      '<button type="button" onclick="this.closest(\'.cyc-step-ui\').remove()" style="background:none;border:none;cursor:pointer;color:#e74c3c;font-size:16px">✕</button>' +
    '</div>' +
    '<div style="margin-bottom:8px">' +
      '<input class="form-input" style="font-size:11px" placeholder="Step description / instructions" value="'+(step.desc||'').replace(/"/g,'&quot;')+'" id="cstep-desc-'+n+'">' +
    '</div>' +
    '<div>' +
      '<label style="font-size:9px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:4px">Required Documents (one per line)</label>' +
      '<textarea class="form-input" id="cstep-docs-'+n+'" rows="3" style="font-size:11px" placeholder="Enter each required document on a new line...">'+docsText.replace(/</g,'&lt;')+'</textarea>' +
    '</div>' +
    '<div style="margin-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<input class="form-input" style="font-size:11px" type="date" id="cstep-deadline-'+n+'" value="'+(step.deadline||'')+'" placeholder="Step deadline">' +
      '<input class="form-input" style="font-size:11px" id="cstep-notes-'+n+'" value="'+(step.notes||'').replace(/"/g,'&quot;')+'" placeholder="Notes / remarks">' +
    '</div>' +
    // Reference attachment upload per step
    '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--b2)">' +
      '<label style="font-size:9px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px">📎 Reference Files (formats, templates — saved permanently)</label>' +
      '<input type="file" id="cstep-attfile-'+n+'" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt" style="font-size:10px" onchange="previewCycleStepAttachment(this,\'cstep-attpreview-'+n+'\')"/>' +
      '<div id="cstep-attpreview-'+n+'" style="margin-top:4px">' + attHtml + '</div>' +
      '<input type="hidden" id="cstep-attdata-'+n+'" value="'+( step.attachments ? JSON.stringify(step.attachments).replace(/"/g,'&quot;') : '[]' )+'"/>' +
    '</div>';
  list.appendChild(div);
}

function previewCycleStepAttachment(inputEl, previewId) {
  var files = Array.from(inputEl.files);
  var previewEl = document.getElementById(previewId);
  if (!files.length || !previewEl) return;
  // Find the hidden data field
  var dataFieldId = previewId.replace('attpreview','attdata');
  var dataField = document.getElementById(dataFieldId);
  var existing = [];
  try { existing = JSON.parse((dataField||{}).value||'[]'); } catch(e) { existing=[]; }

  files.forEach(function(file) {
    var r = new FileReader();
    r.onload = function(e) {
      existing.push({ name: file.name, type: file.type, data: e.target.result, added: new Date().toISOString() });
      if (dataField) dataField.value = JSON.stringify(existing);
      // Update preview chips
      var chips = existing.map(function(a,ai) {
        return '<span style="display:flex;align-items:center;gap:4px;background:var(--bg1);border:1px solid var(--b2);border-radius:5px;padding:3px 8px;font-size:10px">' +
          '📎 <span style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+a.name+'</span>' +
          '<button type="button" style="background:none;border:none;cursor:pointer;color:var(--err);font-size:11px;padding:0 0 0 2px" onclick="removeCycleStepAttachmentByIdx(\''+dataFieldId+'\',\''+previewId+'\','+ai+')">✕</button>' +
        '</span>';
      }).join('');
      previewEl.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">'+chips+'</div>';
    };
    r.readAsDataURL(file);
  });
  inputEl.value = ''; // reset so same file can be re-added
}


function removeCycleStepAttachment(btn, idx){
  // Compatibility shim: remove the attachment chip containing this button
  try {
    var chip = btn && btn.parentElement;
    if (chip && chip.parentElement) chip.parentElement.removeChild(chip);
  } catch(e){}
}

function removeCycleStepAttachmentByIdx(dataFieldId, previewId, idx) {
  var df = document.getElementById(dataFieldId);
  var pv = document.getElementById(previewId);
  if (!df) return;
  var arr = []; try { arr = JSON.parse(df.value||'[]'); } catch(e){}
  arr.splice(idx, 1);
  df.value = JSON.stringify(arr);
  var chips = arr.map(function(a,ai) {
    return '<span style="display:flex;align-items:center;gap:4px;background:var(--bg1);border:1px solid var(--b2);border-radius:5px;padding:3px 8px;font-size:10px">' +
      '📎 '+a.name +
      '<button type="button" style="background:none;border:none;cursor:pointer;color:var(--err);font-size:11px" onclick="removeCycleStepAttachmentByIdx(\''+dataFieldId+'\',\''+previewId+'\','+ai+')">✕</button>' +
    '</span>';
  }).join('');
  if (pv) pv.innerHTML = arr.length ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">'+chips+'</div>' : '';
}

function getCycleSteps() {
  var steps = [];
  document.querySelectorAll('.cyc-step-ui').forEach(function(div, i) {
    var n = div.dataset.stepn;
    var docs = ((document.getElementById('cstep-docs-'+n)||{}).value||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
    var attData = (document.getElementById('cstep-attdata-'+n)||{}).value||'[]';
    var attachments = [];
    try { attachments = JSON.parse(attData); } catch(e) { attachments = []; }
    steps.push({
      title: (document.getElementById('cstep-title-'+n)||{}).value||'Step '+(i+1),
      desc:  (document.getElementById('cstep-desc-'+n)||{}).value||'',
      docs:  docs,
      attachments: attachments,
      deadline: (document.getElementById('cstep-deadline-'+n)||{}).value||'',
      notes: (document.getElementById('cstep-notes-'+n)||{}).value||'',
      status: 'pending',
      completedDocs: {},
    });
  });
  return steps;
}


function editCycle(cycId) {
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  
  // Open the new cycle modal
  openNewCycle();
  
  setTimeout(function() {
    // Set modal title
    document.getElementById('cycle-modal-title').textContent = 'Edit Cycle — ' + cyc.name;
    
    // Fill header fields
    document.getElementById('cyc-name').value      = cyc.name||'';
    document.getElementById('cyc-type').value      = cyc.type||'custom';
    document.getElementById('cyc-authority').value = cyc.authority||'';
    document.getElementById('cyc-desc').value      = cyc.desc||'';
    document.getElementById('cyc-deadline').value  = cyc.deadline||'';
    
    // Set vessel
    var vsel = document.getElementById('cyc-vessel');
    if (vsel && cyc.vesselId) vsel.value = cyc.vesselId;
    
    // Rebuild steps from existing cycle data
    var list = document.getElementById('cyc-steps-list');
    list.innerHTML = '';
    _cycStepCount = 0;
    (cyc.steps||[]).forEach(function(step, i) {
      appendCycleStepUI(step, i);
    });
    
    // Store edit ID on modal
    document.getElementById('m-doc-cycle').dataset.editId  = cycId;
    document.getElementById('m-doc-cycle').dataset.isEdit  = '1';
  }, 120);
}

function saveCycle() {
  var name = document.getElementById('cyc-name').value.trim();
  if (!name) { uiAlert('Enter a cycle name'); return; }
  var steps = getCycleSteps();
  if (!steps.length) { uiAlert('Add at least one step'); return; }
  var modal = document.getElementById('m-doc-cycle');
  var isEdit = modal && modal.dataset.isEdit === '1';
  var editId = modal && modal.dataset.editId;
  // Preserve completedDocs from original cycle when editing
  if (isEdit && editId) {
    var origCyc = (DB.docCycles||[]).find(function(c){ return c.id===editId; });
    if (origCyc) {
      steps.forEach(function(step, i) {
        var origStep = origCyc.steps[i];
        if (origStep) {
          step.status = origStep.status || 'pending';
          step.completedDocs = origStep.completedDocs || {};
        }
      });
    }
  }
  var cyc = {
    id: isEdit && editId ? editId : uid(),
    name: name,
    type: document.getElementById('cyc-type').value,
    vesselId: document.getElementById('cyc-vessel').value,
    authority: document.getElementById('cyc-authority').value,
    desc: document.getElementById('cyc-desc').value,
    deadline: document.getElementById('cyc-deadline').value,
    steps: steps,
    currentStep: 0,
    ts: Date.now(),
    author: CU ? CU.user : '',
    status: 'active',
  };
  if (!DB.docCycles) DB.docCycles = [];
  if (isEdit && editId) {
    var idx3 = DB.docCycles.findIndex(function(c){ return c.id===editId; });
    if (idx3>=0) DB.docCycles[idx3] = cyc; else DB.docCycles.push(cyc);
    if (modal) { modal.dataset.isEdit=''; modal.dataset.editId=''; }
    toast('Cycle updated: '+name);
    audit('Document cycle updated: '+name, 'var(--ok)');
  } else {
    DB.docCycles.push(cyc);
    toast('Cycle created: '+name);
    audit('Document cycle created: '+name, 'var(--ok)');
  }
  saveDB();
  closeModal('m-doc-cycle');
  renderDocCycles();
  var nb = document.getElementById('nb-doc-cycles');
  if (nb) nb.textContent = (DB.docCycles||[]).length;
}

function saveCycleAsTemplate() {
  var name = document.getElementById('cyc-name').value.trim() || 'My Template';
  var steps = getCycleSteps();
  if (!DB.customCycleTemplates) DB.customCycleTemplates = [];
  DB.customCycleTemplates.push({
    id: uid(), name: name,
    type: document.getElementById('cyc-type').value,
    authority: document.getElementById('cyc-authority').value,
    desc: document.getElementById('cyc-desc').value,
    steps: steps, ts: Date.now()
  });
  saveDB(); toast('Template saved: '+name);
}

function renderDocCycles() {
  var grid = document.getElementById('doc-cycles-grid');
  if (!grid) return;
  var nb = document.getElementById('nb-doc-cycles');
  if (nb) nb.textContent = (DB.docCycles||[]).length;
  if (!DB.docCycles || !DB.docCycles.length) {
    grid.innerHTML = '<div class="empty">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.5"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/></svg>' +
    '<strong>No Document Cycles Yet</strong>' +
    '<p>Track Registry, Survey, Insurance, and other submission processes step by step.</p>' +
    '<button class="btn btn-primary" onclick="openNewCycle()" style="margin:0 auto">+ New Cycle</button>' +
    '</div>';
    return;
  }

  var STATUS_CLR = {done:'#166534',inprog:'#92400e',pending:'#4b5563'};
  var STATUS_BG  = {done:'#dcfce7',inprog:'#fef3c7',pending:'#f1f5f9'};
  var STATUS_ICO = {done:'✓',inprog:'⏳',pending:'○'};
  var TYPE_ICONS = {registry:'📜',survey:'🔍',carving:'✏️',insurance:'🛡️',customs:'🚢',custom:'📋'};
  var ATTACH_COLORS = ['#3b82f6','#8b5cf6','#ec4899','#f97316','#10b981','#06b6d4','#f59e0b'];

  grid.innerHTML = DB.docCycles.slice().reverse().map(function(cyc) {
    var completed = cyc.steps.filter(function(s){ return s.status==='done'; }).length;
    var total = cyc.steps.length;
    var pct = total ? Math.round(completed/total*100) : 0;
    var v = cyc.vesselId ? (DB.vessels||[]).find(function(x){ return x.id===cyc.vesselId; }) : null;
    var isComplete = cyc.status==='done' || pct===100;

    // Build pipeline steps
    var stepsHtml = (cyc.steps||[]).map(function(step, i) {
      var sc  = STATUS_CLR[step.status]||STATUS_CLR.pending;
      var sb  = STATUS_BG[step.status]||STATUS_BG.pending;
      var ico = STATUS_ICO[step.status]||'○';
      var ac  = ATTACH_COLORS[i % ATTACH_COLORS.length];
      var docs = step.docs||[];
      var completedDocs = step.completedDocs||{};
      var docsDone = docs.filter(function(_,di){ return completedDocs[di]; }).length;
      var isLast = i === (cyc.steps||[]).length - 1;

      return '<div style="display:flex;align-items:flex-start;flex-shrink:0">' +
        // Step card
        '<div onclick="event.stopPropagation();openCycleDetail(\''+cyc.id+'\','+i+')" style="cursor:pointer;width:160px;background:'+sb+';border:1.5px solid '+sc+'44;border-radius:10px;padding:10px 12px;position:relative;flex-shrink:0;transition:box-shadow .15s" onmouseover="this.style.boxShadow=\'0 4px 12px rgba(0,0,0,.12)\'" onmouseout="this.style.boxShadow=\'none\'">' +
          // Step number circle
          '<div style="width:22px;height:22px;background:'+sc+';color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;margin-bottom:8px">'+(step.status==='done'?'✓':(i+1))+'</div>' +
          '<div style="font-size:10px;font-weight:700;color:'+sc+';text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px">Step '+(i+1)+'</div>' +
          '<div style="font-size:11px;font-weight:600;color:var(--t1);line-height:1.3;margin-bottom:6px">'+step.title.replace('Step '+(i+1)+': ','')+'</div>' +
          // Attachment chips
          (docs.length ? '<div style="display:flex;flex-direction:column;gap:3px;margin-top:4px">' +
            docs.map(function(doc, di) {
              var done = completedDocs[di];
              return '<div style="display:flex;align-items:center;gap:4px;font-size:9px;padding:2px 5px;background:'+(done?'#dcfce7':'#fff')+';border:1px solid '+(done?'#86efac':'#d1d5db')+';border-radius:4px;color:'+(done?'#166534':'#374151')+'">' +
                '<span style="font-size:8px">'+(done?'✓':'○')+'</span>' +
                '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:120px">'+doc+'</span>' +
              '</div>';
            }).join('') +
            '<div style="font-size:8px;color:var(--t3);margin-top:2px">'+docsDone+'/'+docs.length+' docs</div>' +
          '</div>' : '') +
          // Show attachment file count if any
          (step.attachments && step.attachments.length ? '<div style="margin-top:5px;font-size:9px;color:var(--accent);display:flex;align-items:center;gap:3px">📎 '+step.attachments.length+' file'+(step.attachments.length>1?'s':'')+' attached</div>' : '') +
          // Status badge
          '<div style="margin-top:8px;font-size:8px;font-weight:700;padding:2px 7px;background:'+sc+';color:#fff;border-radius:10px;display:inline-block">'+
            (step.status==='done'?'✅ Done':step.status==='inprog'?'⏳ In Progress':'⬜ Pending')+
          '</div>' +
          // Deadline if set
          (step.deadline?'<div style="font-size:8px;color:var(--t3);margin-top:4px">📅 '+new Date(step.deadline+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})+'</div>':'') +
        '</div>' +
        // Arrow connector
        (!isLast ? '<div style="display:flex;align-items:center;flex-shrink:0;padding:0 4px;margin-top:32px">' +
          '<div style="width:20px;height:1.5px;background:var(--b2)"></div>' +
          '<div style="border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:6px solid var(--b2)"></div>' +
        '</div>' : '') +
      '</div>';
    }).join('');

    return '<div style="background:var(--bg1);border:1px solid var(--b2);border-radius:12px;margin-bottom:14px;overflow:hidden">' +
      // Header row
      '<div style="padding:14px 16px;display:flex;align-items:center;gap:12px;cursor:pointer;border-bottom:1px solid var(--b2)" onclick="openCycleDetail(\''+cyc.id+'\')">' +
        '<div style="width:38px;height:38px;background:var(--bg2);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0">'+( TYPE_ICONS[cyc.type]||'📋')+'</div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<span style="font-size:14px;font-weight:700;color:var(--t1)">'+cyc.name+'</span>' +
            '<span style="font-size:9px;padding:2px 8px;border-radius:20px;font-weight:700;background:'+(isComplete?STATUS_BG.done:STATUS_BG.inprog)+';color:'+(isComplete?STATUS_CLR.done:STATUS_CLR.inprog)+'">'+(isComplete?'✅ Complete':completed+'/'+total+' steps')+'</span>' +
          '</div>' +
          '<div style="display:flex;gap:12px;margin-top:3px;flex-wrap:wrap">' +
            (v?'<span style="font-size:10px;color:var(--t3)">⚓ '+v.name+'</span>':'') +
            (cyc.authority?'<span style="font-size:10px;color:var(--t3)">🏛️ '+cyc.authority+'</span>':'') +
            (cyc.deadline?'<span style="font-size:10px;color:'+(new Date(cyc.deadline)<new Date()?'#dc2626':'var(--t3)')+'">📅 Deadline: '+new Date(cyc.deadline+'T00:00:00').toLocaleDateString('en-IN')+'</span>':'') +
          '</div>' +
        '</div>' +
        // Progress
        '<div style="text-align:right;flex-shrink:0">' +
          '<div style="font-size:20px;font-weight:800;color:'+(isComplete?STATUS_CLR.done:STATUS_CLR.inprog)+'">'+pct+'%</div>' +
          '<div style="font-size:8px;color:var(--t3)">complete</div>' +
        '</div>' +
      '</div>' +
      // Progress bar
      '<div style="height:3px;background:var(--b2)">' +
        '<div style="height:100%;width:'+pct+'%;background:'+(pct===100?STATUS_CLR.done:'#3b82f6')+';transition:width .3s"></div>' +
      '</div>' +
      // PIPELINE FLOW — the key visual
      '<div style="padding:14px 16px;overflow-x:auto;display:flex;align-items:flex-start;gap:0;padding-bottom:16px">' +
        stepsHtml +
      '</div>' +
      // Action row
      '<div style="padding:8px 16px;display:flex;gap:8px;border-top:1px solid var(--b2)">' +
        '<button class="btn btn-primary btn-sm" onclick="if(event)event.stopPropagation();openCycleDetail(\''+cyc.id+'\')">📋 Update Progress</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="if(event)event.stopPropagation();editCycle(\''+cyc.id+'\')">✏️ Edit</button>' +
        '<button class="btn btn-ghost btn-sm" style="color:var(--err);margin-left:auto" onclick="if(event)event.stopPropagation();if(confirm(\'Delete this cycle?\')){DB.docCycles=(DB.docCycles||[]).filter(function(c){return c.id!==\''+cyc.id+'\'});saveDB();renderDocCycles();toast(\'Cycle deleted\')}">🗑️ Delete</button>' +
      '</div>' +
    '</div>';
  }).join('');
}
function openCycleDetail(cycId, focusStep) {
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  document.getElementById('cycle-detail-title').textContent = cyc.name;
  var v = cyc.vesselId ? (DB.vessels||[]).find(function(x){ return x.id===cyc.vesselId; }) : null;
  var completed = cyc.steps.filter(function(s){ return s.status==='done'; }).length;
  var pct = cyc.steps.length ? Math.round(completed/cyc.steps.length*100) : 0;

  var body = document.getElementById('cycle-detail-body');
  var stepsHtml = cyc.steps.map(function(step, i) {
    var isDone = step.status==='done';
    var isInProg = step.status==='inprog';
    var statusColor = isDone?'#1B7A4A':isInProg?'#E8A020':'#9a9fa8';
    var borderColor = isDone?'#1B7A4A':isInProg?'#E8A020':'#e4e6eb';
    var completedDocs = step.completedDocs||{};
    var docChecks = (step.docs||[]).map(function(doc, di) {
      var chk = completedDocs[di];
      return '<label style="display:flex;align-items:flex-start;gap:8px;margin-bottom:6px;cursor:pointer;font-size:12px">' +
        '<input type="checkbox" '+(chk?'checked':'')+
        ' onchange="toggleCycleDoc(\''+cycId+'\','+i+','+di+',this.checked)"' +
        ' style="margin-top:2px;accent-color:#1877f2;flex-shrink:0">' +
        '<span style="'+(chk?'text-decoration:line-through;color:#9a9fa8':'color:var(--t1)')+'">'+doc+'</span>' +
        '</label>';
    }).join('');

    // Reference attachments for this step
    var attHtml = '';
    if (step.attachments && step.attachments.length) {
      attHtml = '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--b2)">' +
        '<div style="font-size:9px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">📎 Reference Files</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
        step.attachments.map(function(att, ai) {
          var isImage = att.type && att.type.startsWith('image/');
          var isPDF   = att.type === 'application/pdf' || att.name.endsWith('.pdf');
          var isText  = att.type && (att.type.startsWith('text/') || att.name.endsWith('.txt'));
          var icon    = isPDF ? '📄' : isImage ? '🖼' : isText ? '📝' : '📎';
          return '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:10px">' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
              '<span style="font-size:16px">'+icon+'</span>' +
              '<span style="font-size:11px;font-weight:600;color:var(--t1);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+att.name+'</span>' +
              '<button onclick="openCycleAttachment(\''+cycId+'\','+i+','+ai+')" style="font-size:9px;padding:3px 8px;background:var(--accent);color:#fff;border:none;border-radius:5px;cursor:pointer">Open</button>' +
              '<a href="'+att.data+'" download="'+att.name+'" style="font-size:9px;padding:3px 8px;background:var(--bg1);border:1px solid var(--b2);border-radius:5px;cursor:pointer;color:var(--t2);text-decoration:none">Download</a>' +
            '</div>' +
            (isText ? '<textarea style="width:100%;font-size:10px;font-family:var(--fm,monospace);border:1px solid var(--b2);border-radius:5px;padding:6px;background:var(--bg1);color:var(--t1);resize:vertical;min-height:80px" onchange="editCycleAttachmentText(\''+cycId+'\','+i+','+ai+',this.value)" placeholder="Editable text content...">'+_decodeAttachmentText(att)+'</textarea>' : '') +
            (isImage ? '<img src="'+att.data+'" style="max-width:100%;border-radius:6px;margin-top:4px" alt="'+att.name+'"/>' : '') +
          '</div>';
        }).join('') +
        '</div>' +
        // Add more files inline
        '<div style="margin-top:8px">' +
          '<label style="font-size:9px;color:var(--t3);cursor:pointer;display:flex;align-items:center;gap:4px">' +
            '<input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt" style="display:none" onchange="addCycleDetailAttachment(this,\''+cycId+'\','+i+')">' +
            '＋ Add more files' +
          '</label>' +
        '</div>' +
      '</div>';
    } else {
      attHtml = '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--b2)">' +
        '<label style="font-size:10px;color:var(--accent);cursor:pointer;display:flex;align-items:center;gap:5px">' +
          '<input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt" style="display:none" onchange="addCycleDetailAttachment(this,\''+cycId+'\','+i+')">' +
          '📎 Attach reference files / formats to this step' +
        '</label>' +
      '</div>';
    }
    return `<div style="border:2px solid ${borderColor};border-radius:10px;padding:14px;margin-bottom:12px${focusStep===i?';box-shadow:0 0 0 3px rgba(24,119,242,.2)':''}">
      <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:10px">
        <div style="width:32px;height:32px;background:${isDone?'#1B7A4A':isInProg?'#E8A020':'#f0f2f5'};color:${isDone||isInProg?'#fff':'#65676b'};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;flex-shrink:0">${isDone?'✓':(i+1)}</div>
        <div style="flex:1">
          <div style="font-size:13px;font-weight:700;color:#0B2545">${step.title}</div>
          ${step.desc?`<div style="font-size:11px;color:#65676b;margin-top:3px">${step.desc}</div>`:''}
          ${step.deadline?`<div style="font-size:10px;color:#9a9fa8;margin-top:2px">📅 Deadline: ${new Date(step.deadline+'T00:00:00').toLocaleDateString('en-IN')}</div>`:''}
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">
          <select onchange="updateCycleStepStatus('${cycId}',${i},this.value)" style="border:1px solid ${borderColor};border-radius:6px;padding:4px 8px;font-size:10px;font-weight:700;color:${statusColor};background:#fff">
            <option value="pending" ${step.status==='pending'?'selected':''}>⬜ Pending</option>
            <option value="inprog" ${step.status==='inprog'?'selected':''}>⏳ In Progress</option>
            <option value="done" ${step.status==='done'?'selected':''}>✅ Done</option>
          </select>
        </div>
      </div>
      ${step.docs && step.docs.length ? `<div style="background:#f8f9fa;border-radius:8px;padding:10px;margin-top:8px">${docChecks}</div>` : ''}
      ${attHtml}
      <div style="margin-top:8px">
        <textarea class="form-input" style="font-size:11px" rows="2" 
          placeholder="Step notes / remarks..." 
          onchange="updateCycleStepNotes('${cycId}',${i},this.value)">${step.notes||''}</textarea>
      </div>
    </div>`;
  }).join('');

  body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:8px">
      <div>
        ${v?`<div style="font-size:12px;color:#1565C0;font-weight:600">⚓ ${v.name}</div>`:''}
        ${cyc.authority?`<div style="font-size:11px;color:#65676b">🏛️ ${cyc.authority}</div>`:''}
      </div>
      <div style="text-align:right">
        <div style="font-size:24px;font-weight:700;color:${pct===100?'#1B7A4A':'#1877f2'}">${pct}%</div>
        <div style="font-size:10px;color:#9a9fa8">${completed}/${cyc.steps.length} steps complete</div>
      </div>
    </div>
    <div style="height:8px;background:#f0f2f5;border-radius:4px;margin-bottom:20px">
      <div style="height:100%;width:${pct}%;background:${pct===100?'#1B7A4A':'#1877f2'};border-radius:4px;transition:width .3s"></div>
    </div>
    <div style="margin-bottom:16px">${stepsHtml}</div>
    <div style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap">
      <button class="btn btn-ghost btn-sm" style="color:#e74c3c" onclick="deleteCycle('${cycId}')">🗑️ Delete Cycle</button>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" onclick="closeModal('m-cycle-detail');editCycle('${cycId}')">✏️ Edit Cycle</button>
        <button class="btn btn-primary" onclick="closeModal('m-cycle-detail')">✓ Done</button>
      </div>
    </div>`;
  openModal('m-cycle-detail');
}

function toggleCycleDoc(cycId, stepIdx, docIdx, checked) {
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  var step = cyc.steps[stepIdx];
  if (!step.completedDocs) step.completedDocs = {};
  if (checked) step.completedDocs[docIdx] = true;
  else delete step.completedDocs[docIdx];
  // Auto-update step status based on doc completion
  var totalDocs = (step.docs||[]).length;
  var doneDocs = Object.keys(step.completedDocs).length;
  if (totalDocs > 0) {
    if (doneDocs === 0) step.status = 'pending';
    else if (doneDocs < totalDocs) step.status = 'inprog';
    else step.status = 'done';
  }
  // Check if all steps done
  var allDone = cyc.steps.every(function(s){ return s.status==='done'; });
  if (allDone) cyc.status = 'done';
  saveDB(); renderDocCycles();
}

function updateCycleStepStatus(cycId, stepIdx, status) {
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  cyc.steps[stepIdx].status = status;
  var allDone = cyc.steps.every(function(s){ return s.status==='done'; });
  if (allDone) cyc.status = 'done'; else cyc.status = 'active';
  saveDB(); renderDocCycles();
}

function updateCycleStepNotes(cycId, stepIdx, notes) {
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  cyc.steps[stepIdx].notes = notes;
  saveDB();
}

function deleteCycle(cycId) {
  var cyc = (DB.docCycles || []).find(function(c){ return c.id === cycId; });
  if (!cyc) return;
  if (!isMasterOrAdmin()) {
    openDeletionRequestModal({
      col: 'docCycles',
      item: cyc,
      title: 'Doc Cycle: ' + (cyc.title || cyc.name || cyc.templateName || 'Document Cycle'),
      vesselName: cyc.vessel ? vname(cyc.vessel) : 'Compliance'
    });
    return;
  }
  if (!confirm('Delete this document cycle?')) return;
  recordToRecentDeletes('docCycles', cyc, 'Doc Cycle: ' + (cyc.title || cyc.name || 'Cycle'), (cyc.vessel ? vname(cyc.vessel) : ''));
  DB.docCycles = (DB.docCycles||[]).filter(function(c){ return c.id!==cycId; });
  saveDB();
  if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('docCycles');
  closeModal('m-cycle-detail');
  renderDocCycles();
  toast('Document cycle moved to Recycle Bin ✓');
}

/* ── CYCLE ATTACHMENT HELPERS ─────────────────────────────── */
function _decodeAttachmentText(att) {
  // Decode base64 text content for inline editing
  try {
    if (!att.data) return '';
    var b64 = att.data.split(',')[1];
    if (!b64) return '';
    return decodeURIComponent(escape(atob(b64)));
  } catch(e) { return '(binary — download to view)'; }
}

function openCycleAttachment(cycId, stepIdx, attIdx) {
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  var att = (cyc.steps[stepIdx].attachments||[])[attIdx];
  if (!att || !att.data) { uiAlert('No file data'); return; }
  // Open in new tab
  var win = window.open();
  if (att.type && att.type.startsWith('image/')) {
    win.document.write('<html><body style="margin:0;background:#000"><img src="'+att.data+'" style="max-width:100%;height:auto"/><\/body><\/html>');
  } else if (att.type === 'application/pdf' || att.name.endsWith('.pdf')) {
    win.document.write('<html><body style="margin:0"><embed src="'+att.data+'" width="100%" height="100%" type="application/pdf"/><\/body><\/html>');
  } else {
    // For other file types, trigger download
    var a = document.createElement('a');
    a.href = att.data; a.download = att.name; a.click();
    win.close();
  }
}

function editCycleAttachmentText(cycId, stepIdx, attIdx, newText) {
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  var att = (cyc.steps[stepIdx].attachments||[])[attIdx];
  if (!att) return;
  // Re-encode as base64
  try {
    var encoded = btoa(unescape(encodeURIComponent(newText)));
    att.data = 'data:text/plain;base64,' + encoded;
    att.edited = new Date().toISOString();
    saveDB();
    toast('Saved');
  } catch(e) { console.warn('editCycleAttachmentText:', e); }
}

function addCycleDetailAttachment(inputEl, cycId, stepIdx) {
  var files = Array.from(inputEl.files);
  if (!files.length) return;
  var cyc = (DB.docCycles||[]).find(function(c){ return c.id===cycId; });
  if (!cyc) return;
  var step = cyc.steps[stepIdx];
  if (!step.attachments) step.attachments = [];
  var pending = files.length;
  if (FB_READY && FB_STORAGE) toast('Uploading '+pending+' file(s) to cloud…');
  files.forEach(function(file) {
    uploadAttachment(file, 'doccycles/'+cycId, function(result) {
      step.attachments.push({ name:file.name, type:file.type, data:result?result.url:'', storage:result?result.storage:'local', path:result?result.path:null, added:new Date().toISOString() });
      if (--pending === 0) {
        saveDB();
        toast('File attached: '+file.name);
        openCycleDetail(cycId);
      }
    });
  });
  inputEl.value = '';
}

function openCycleTemplates() {
  var list = document.getElementById('cycle-templates-list');
  var custom = DB.customCycleTemplates || [];
  var html = '<div style="font-size:11px;font-weight:700;color:#65676b;margin-bottom:10px;text-transform:uppercase">Built-in Templates</div>';
  Object.keys(CYCLE_TEMPLATES_BUILTIN).forEach(function(key) {
    var tpl = CYCLE_TEMPLATES_BUILTIN[key];
    html += `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px;border:1px solid #e4e6eb;border-radius:8px;margin-bottom:6px">
      <div><div style="font-weight:600;font-size:12px">${tpl.name}</div><div style="font-size:10px;color:#65676b">${tpl.steps.length} steps</div></div>
      <button class="btn btn-primary btn-sm" onclick="useBuiltinTemplate('${key}')">Use</button>
    </div>`;
  });
  if (custom.length) {
    html += '<div style="font-size:11px;font-weight:700;color:#65676b;margin:12px 0 8px;text-transform:uppercase">Your Saved Templates</div>';
    custom.forEach(function(t) {
      html += `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px;border:1px solid #e4e6eb;border-radius:8px;margin-bottom:6px">
        <div><div style="font-weight:600;font-size:12px">${t.name}</div><div style="font-size:10px;color:#65676b">${(t.steps||[]).length} steps</div></div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-primary btn-sm" onclick="useCustomTemplate('${t.id}')">Use</button>
          <button class="btn btn-ghost btn-sm" onclick="deleteCustomTemplate('${t.id}')">✕</button>
        </div>
      </div>`;
    });
  }
  list.innerHTML = html;
  openModal('m-cycle-templates');
}

function useBuiltinTemplate(key) {
  closeModal('m-cycle-templates');
  openNewCycle();
  setTimeout(function() {
    document.getElementById('cyc-type').value = key;
    loadCycleTemplate();
  }, 100);
}

function useCustomTemplate(id) {
  var t = (DB.customCycleTemplates||[]).find(function(x){ return x.id===id; });
  if (!t) return;
  closeModal('m-cycle-templates');
  openNewCycle();
  setTimeout(function() {
    document.getElementById('cyc-name').value = t.name;
    document.getElementById('cyc-type').value = t.type||'custom';
    document.getElementById('cyc-authority').value = t.authority||'';
    document.getElementById('cyc-desc').value = t.desc||'';
    var list = document.getElementById('cyc-steps-list');
    list.innerHTML = '';
    _cycStepCount = 0;
    (t.steps||[]).forEach(function(step, i){ appendCycleStepUI(step, i); });
  }, 100);
}

function deleteCustomTemplate(id) {
  if (!confirm('Delete this template?')) return;
  DB.customCycleTemplates = (DB.customCycleTemplates||[]).filter(function(t){ return t.id!==id; });
  saveDB(); openCycleTemplates();
}


/* [removed dead duplicate: downloadVaultDoc — later definition is the active one] */

function downloadAllFolderDocs(vesselId, category) {
  var v = DB.vessels.find(function(x){ return x.id===vesselId; });
  if (!v) { toast('Vessel not found','var(--err)'); return; }
  var docs = [];
  if (category === 'drawings') docs = v.drawings||[];
  else if (category === 'customDocs') docs = v.customDocs||[];
  else docs = (v.drawings||[]).concat(v.customDocs||[]);
  if (!docs.length) { toast('No documents in this folder','var(--warn)'); return; }
  var count = 0;
  docs.forEach(function(doc, i) {
    if (doc.data) {
      setTimeout(function() {
        var a = document.createElement('a');
        a.href = doc.data; a.download = doc.name||('doc_'+i);
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
      }, i * 300);
      count++;
    }
  });
  toast('Downloading ' + count + ' document(s)');
}

function addVessel(){
  var nameEl = $('v-name');
  var name = nameEl ? stripTags(nameEl.value.trim()) : '';
  if (!name) {
    if (nameEl) { nameEl.focus(); nameEl.style.borderColor = 'var(--err)'; }
    toast('Please enter the Vessel Name', 'var(--err)', '⚠️');
    return;
  }
  if (nameEl) nameEl.style.borderColor = '';

  var typeEl = $('v-type');
  var vesselType = typeEl ? typeEl.value : '';
  if (!vesselType) {
    if (typeEl) { typeEl.focus(); typeEl.style.borderColor = 'var(--err)'; }
    toast('Please select a Vessel Type', 'var(--err)', '⚠️');
    return;
  }
  if (typeEl) typeEl.style.borderColor = '';

  var bypass = ($('v-bypass') && $('v-bypass').checked) || true; // Allow smooth creation, docs can be added anytime
  
  var regFile  = ($('v-reg-file') && $('v-reg-file').files[0]);
  var survFile = ($('v-surv-file') && $('v-surv-file').files[0]);
  var fireFile = ($('v-fire-file') && $('v-fire-file').files[0]);
  var insFile  = ($('v-ins-file') && $('v-ins-file').files[0]);
  var piFile   = ($('v-pi-file') && $('v-pi-file').files[0]);

  var mandatoryDocs = {
    registry:  regFile  ? { name:regFile.name,  issue:val('v-reg-issue'),  expiry:'', regNo:val('v-reg-num'), auth:val('v-reg-auth'), type:regFile.type  } : {bypassed:true},
    survey:    survFile ? { name:survFile.name, issue:val('v-surv-issue'), expiry:val('v-surv-expiry'), auth:val('v-surv-auth'), type:survFile.type } : {bypassed:true},
    fire:      fireFile ? { name:fireFile.name, issue:val('v-fire-issue'), expiry:val('v-fire-expiry'), auth:val('v-fire-auth'), type:fireFile.type } : {bypassed:true},
    insurance: insFile  ? { name:insFile.name,  issue:val('v-ins-issue'),  expiry:val('v-insexp')||val('v-ins-expiry-doc'), auth:val('v-ins-auth')||val('v-hm-insurer'), polno:val('v-ins-polno')||val('v-hm-policy'), type:insFile.type } : {bypassed:true},
    pi:        piFile   ? { name:piFile.name,   issue:val('v-pi-issue'),   expiry:val('v-pi-expiry'),   club:val('v-pi-club'), polno:val('v-pi-polno'), type:piFile.type } : {bypassed:true},
  };

  readFilesAndSaveVessel([
    {file:regFile, key:'registry'}, {file:survFile, key:'survey'},
    {file:fireFile, key:'fire'}, {file:insFile, key:'insurance'}, {file:piFile, key:'pi'}
  ], mandatoryDocs);
}

function readFilesAndSaveVessel(fileList, mandatoryDocs) {
  var pending = fileList.filter(function(f){ return f.file; }).length;
  if (pending === 0) { doSaveVessel(mandatoryDocs); return; }
  if (FB_READY && FB_STORAGE) toast('Uploading '+pending+' document(s) to cloud…', 'var(--accent)');
  fileList.forEach(function(item) {
    if (!item.file) return;
    uploadAttachment(item.file, 'vessels/new/'+item.key, function(result) {
      if (result) {
        mandatoryDocs[item.key].data = result.url || result.data;
        mandatoryDocs[item.key].storage = result.storage;
        mandatoryDocs[item.key].path = result.path;
      }
      pending--;
      if (pending === 0) doSaveVessel(mandatoryDocs);
    });
  });
}

function doSaveVessel(mandatoryDocs) {
  var name = stripTags(val('v-name').trim()) || 'New Vessel';
  var vesselType = val('v-type') || 'Tug Boat';
  var coVal = val('v-company') || (DB.companies && DB.companies[0] ? DB.companies[0].id : '');
  var grtVal = val('v-grt') ? num('v-grt') : 0;
  var nrtVal = val('v-nrt') ? num('v-nrt') : grtVal;
  var bypass = ($('v-bypass') && $('v-bypass').checked);

  var v = meta({
    id: uid(),
    name: name,
    cat: val('v-cat') || 'Tug Boat',
    type: vesselType,
    company: coVal,
    imo: val('v-imo') || '',
    desc: val('v-desc') || 'No description.',
    notation: val('v-notation') || '',
    callsign: val('v-callsign') || '',
    yardno: val('v-yardno') || '',
    len: val('v-len') || '',
    lwl: val('v-lwl') || '',
    bre: val('v-bre') || '',
    hgt: val('v-hgt') || '',
    dra: val('v-dra') || '',
    scandraft: val('v-scandraft') || '',
    grt: grtVal,
    nrt: nrtVal,
    dwt: val('v-dwt') ? num('v-dwt') : 0,
    flag: val('v-flag') || 'India',
    portreg: val('v-portreg') || 'Mumbai',
    status: val('v-status') || 'Operational',
    built: val('v-built') || '',
    rebuilt: (document.getElementById('v-isrebuilt') || {}).checked ? val('v-rebuilt') || '' : '',
    rebuiltYard: (document.getElementById('v-isrebuilt') || {}).checked ? val('v-rebuiltYard') || '' : '',
    rebuiltWhat: (document.getElementById('v-isrebuilt') || {}).checked ? val('v-rebuiltWhat') || '' : '',
    builder: val('v-builder') || '',
    hp: val('v-hp') || '',
    engmodel: val('v-engmodel') || '',
    bp: val('v-bp') || '',
    spd: val('v-spd') || '',
    gearbox: val('v-gearbox') || '',
    rudder: val('v-rudder') || '',
    steer: val('v-steer') || '',
    sha: val('v-sha') || '',
    shaThk: val('v-sha-thk') || '',
    pro: val('v-pro') || '',
    fireEquip: val('v-fire-equip') || '',
    winch: val('v-winch') || '',
    windlassMotor: val('v-windlass-motor') || '',
    towhook: val('v-towhook') || '',
    chainLen: val('v-chain-len') || '',
    chainDia: val('v-chain-dia') || '',
    anchorWt: val('v-anchor-wt') || '',
    anchorCount: val('v-anchor-count') || '',
    tankFuel: val('v-tank-fuel') || '',
    tankFw: val('v-tank-fw') || '',
    accommodation: val('v-accommodation') || '',
    radarMake: val('v-radar-make') || '',
    radarModel: val('v-radar-model') || '',
    radarSr: val('v-radar-sr') || '',
    gpsMake: val('v-gps-make') || '',
    gpsModel: val('v-gps-model') || '',
    gpsSr: val('v-gps-sr') || '',
    aisClass: val('v-ais-class') || '',
    aisMake: val('v-ais-make') || '',
    aisSr: val('v-ais-sr') || '',
    vhf1Make: val('v-vhf1-make') || '',
    vhf1Model: val('v-vhf1-model') || '',
    vhf1Sr: val('v-vhf1-sr') || '',
    vhf2Make: val('v-vhf2-make') || '',
    vhf2Model: val('v-vhf2-model') || '',
    vhf2Sr: val('v-vhf2-sr') || '',
    echoMake: val('v-echo-make') || '',
    echoModel: val('v-echo-model') || '',
    echoSr: val('v-echo-sr') || '',
    epirbMake: val('v-epirb-make') || '',
    epirbModel: val('v-epirb-model') || '',
    epirbSr: val('v-epirb-sr') || '',
    sartMake: val('v-sart-make') || '',
    sartModel: val('v-sart-model') || '',
    sartSr: val('v-sart-sr') || '',
    stationed: val('v-stationed') || '',
    drydock: parseSmartDate(val('v-drydock')) || '',
    gdrive: val('v-gdrive') || '',
    dgcount: val('v-dgcount') || '0',
    dg1: val('v-dg1') || '',
    dg2: val('v-dg2') || '',
    dg3: val('v-dg3') || '',
    hmInsurer: val('v-hm-insurer') || val('v-ins-auth') || '',
    hmPolicy: val('v-hm-policy') || val('v-ins-polno') || '',
    insurer: val('v-ins-auth') || '',
    policy: val('v-ins-polno') || '',
    insval: num('v-insval') || 0,
    insexp: val('v-insexp') || val('v-ins-expiry-doc') || '',
    piClub: val('v-pi-club') || '',
    piPolno: val('v-pi-polno') || '',
    piSumUsd: val('v-pi-sum-usd') || '',
    piExpiry: val('v-pi-expiry') || '',
    photos: [],
    photoNextDue: (function(){ var d=new Date(); d.setMonth(d.getMonth()+4); return d.toISOString().slice(0,10); })(),
    drawings: [],
    mandatoryDocs: mandatoryDocs,
    bypass: !!bypass
  });

  DB.vessels = DB.vessels || [];
  DB.vessels.push(v);
  try { if (VC && VC.open) VC.open[v.id] = true; if (VC && VC.tab) VC.tab[v.id] = 'specs'; } catch(e){}
  
  // Auto-log vessel creation to history
  if (typeof addVesselHistoryEntry === 'function') {
    addVesselHistoryEntry(v.id, 'Vessel Added to Fleet', 'Type: ' + (v.type||'') + (v.grt ? ' | GRT: ' + v.grt : '') + (v.imo ? ' | IMO: ' + v.imo : ''), 'other');
  }

  // Auto-add certificates to DB if provided
  if (mandatoryDocs.registry && !mandatoryDocs.registry.bypassed && mandatoryDocs.registry.name) {
    DB.certs.push(meta({ id:uid(), name:'Registry Certificate — '+name, vessel:v.id, issue:mandatoryDocs.registry.issue, expiry:'', auth:mandatoryDocs.registry.auth||'', file:mandatoryDocs.registry.name, fileData:mandatoryDocs.registry.data }));
  }
  if (mandatoryDocs.survey && !mandatoryDocs.survey.bypassed && mandatoryDocs.survey.name) {
    DB.certs.push(meta({ id:uid(), name:'Survey Certificate — '+name, vessel:v.id, issue:mandatoryDocs.survey.issue, expiry:mandatoryDocs.survey.expiry, auth:mandatoryDocs.survey.auth||'', file:mandatoryDocs.survey.name, fileData:mandatoryDocs.survey.data }));
  }
  if (mandatoryDocs.fire && !mandatoryDocs.fire.bypassed && mandatoryDocs.fire.name) {
    DB.certs.push(meta({ id:uid(), name:'Fire Extinguisher Cert — '+name, vessel:v.id, issue:mandatoryDocs.fire.issue, expiry:mandatoryDocs.fire.expiry, auth:mandatoryDocs.fire.auth||'', file:mandatoryDocs.fire.name, fileData:mandatoryDocs.fire.data }));
  }
  if (mandatoryDocs.insurance && !mandatoryDocs.insurance.bypassed && mandatoryDocs.insurance.name) {
    DB.certs.push(meta({ id:uid(), name:'Insurance Policy — '+name, vessel:v.id, issue:mandatoryDocs.insurance.issue, expiry:mandatoryDocs.insurance.expiry, auth:mandatoryDocs.insurance.auth||'', file:mandatoryDocs.insurance.name, fileData:mandatoryDocs.insurance.data }));
  }
  if (mandatoryDocs.pi && !mandatoryDocs.pi.bypassed && mandatoryDocs.pi.name) {
    DB.certs.push(meta({ id:uid(), name:'P&I Insurance — '+name, vessel:v.id, issue:mandatoryDocs.pi.issue, expiry:mandatoryDocs.pi.expiry, auth:mandatoryDocs.pi.club||'', file:mandatoryDocs.pi.name, fileData:mandatoryDocs.pi.data }));
  }

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud('vessels');
    syncCollectionToCloud('certs');
  }
  closeModal('m-vessel');
  renderVessels();
  if (typeof fillVesselSelects === 'function') fillVesselSelects();
  updateBadges();
  audit('Added vessel "' + name + '" (' + vesselType + ')', 'var(--ok)');
  toast('Vessel "' + name + '" added to fleet ✓', 'var(--ok)');
  
  clearFields(['v-name','v-desc','v-notation','v-callsign','v-yardno','v-len','v-lwl','v-bre','v-hgt','v-dra','v-scandraft','v-grt','v-nrt','v-dwt','v-flag','v-portreg','v-built','v-rebuilt','v-rebuiltYard','v-rebuiltWhat','v-stationed','v-dg1','v-dg2','v-dg3','v-hp','v-engmodel','v-gearbox','v-bp','v-spd','v-pro','v-rudder','v-steer','v-fire-equip','v-sha','v-sha-thk','v-imo','v-insval','v-nav-radar','v-nav-gps','v-nav-ais','v-nav-gmdss','v-nav-vhf','v-nav-mfhf','v-nav-epirb','v-nav-sart','v-nav-echo','v-winch','v-towhook','v-tank-fuel','v-tank-fw','v-accommodation','v-reg-issue','v-reg-num','v-reg-auth','v-surv-issue','v-surv-expiry','v-surv-auth','v-fire-issue','v-fire-expiry','v-fire-auth','v-ins-issue','v-ins-expiry-doc','v-ins-auth','v-ins-polno','v-pi-issue','v-pi-expiry','v-pi-club','v-pi-polno']);
  ['v-reg-file','v-surv-file','v-fire-file','v-ins-file','v-pi-file'].forEach(function(id){ if($(id))$(id).value=''; });
  if (typeof onVesselTypeChange === 'function') onVesselTypeChange('');
  if ($('v-type')) $('v-type').value = '';
}

/* ══════════════════════════════════════════════════════════════
   UNIVERSAL MULTI-SELECT & BATCH ACTION CONTROLLER
══════════════════════════════════════════════════════════════ */
var TW_SELECTION = {
  col: null,
  ids: new Set()
};

function toggleSelectAll(masterCheckbox, col) {
  var isChecked = masterCheckbox.checked;
  if (!isChecked) {
    clearBatchSelection();
    return;
  }
  TW_SELECTION.col = col;
  TW_SELECTION.ids.clear();
  
  var checkboxes = document.querySelectorAll('.tw-chk-row[data-col="' + col + '"]');
  checkboxes.forEach(function(cb) {
    cb.checked = true;
    TW_SELECTION.ids.add(cb.getAttribute('data-id'));
  });
  updateBatchBar();
}
window.toggleSelectAll = toggleSelectAll;

function onRowSelectToggle(checkbox, col, id) {
  if (TW_SELECTION.col && TW_SELECTION.col !== col) {
    TW_SELECTION.ids.clear();
    document.querySelectorAll('.tw-chk-row, .tw-chk-master').forEach(function(cb){ if (cb.classList.contains('tw-chk-master') || cb.getAttribute('data-col') !== col) cb.checked = false; });
  }
  TW_SELECTION.col = col;
  if (checkbox.checked) {
    TW_SELECTION.ids.add(String(id));
  } else {
    TW_SELECTION.ids.delete(String(id));
  }
  updateBatchBar();
}
window.onRowSelectToggle = onRowSelectToggle;

function updateBatchBar() {
  var bar = document.getElementById('tw-batch-bar');
  var countText = document.getElementById('tw-batch-count-text');
  var delBtn = document.getElementById('tw-batch-del-btn');
  if (!bar || !countText) return;
  
  var count = TW_SELECTION.ids.size;
  if (count > 0) {
    countText.textContent = count + ' ' + (count === 1 ? 'item' : 'items') + ' selected';
    if (delBtn) delBtn.innerHTML = '<svg viewBox="0 0 24 24" style="width:12px;height:12px;stroke:#fff;fill:none;stroke-width:2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg> Delete (' + count + ')';
    bar.style.transform = 'translateX(-50%) translateY(0)';
    bar.style.opacity = '1';
    bar.style.pointerEvents = 'all';
  } else {
    bar.style.transform = 'translateX(-50%) translateY(140%)';
    bar.style.opacity = '0';
    bar.style.pointerEvents = 'none';
  }
}
window.updateBatchBar = updateBatchBar;

function clearBatchSelection() {
  TW_SELECTION.ids.clear();
  document.querySelectorAll('.tw-chk-row, .tw-chk-master').forEach(function(cb) { cb.checked = false; });
  updateBatchBar();
}
window.clearBatchSelection = clearBatchSelection;

function executeBatchDelete() {
  var col = TW_SELECTION.col;
  var ids = Array.from(TW_SELECTION.ids);
  if (!col || !ids.length || !DB[col]) return;

  var count = ids.length;
  var colTitle = col.charAt(0).toUpperCase() + col.slice(1);

  if (!isMasterOrAdmin()) {
    openDeletionRequestModal({
      col: col,
      idx: null,
      item: { id: ids.join(','), count: count, col: col },
      title: 'Batch Selection: ' + count + ' ' + colTitle + ' records',
      vesselName: 'Multiple'
    });
    clearBatchSelection();
    return;
  }

  var msg = 'Are you sure you want to delete ' + count + ' selected ' + (count === 1 ? 'item' : 'items') + ' from ' + colTitle + '?\n\nThese records will be moved to the Recycle Bin.';
  if (!confirm(msg)) return;
  /* a deliberate, confirmed deletion: tell the data-protection guard so it does not put the records back */
  if (window.TWSync && TWSync.allowMassChange) TWSync.allowMassChange(2 * 60 * 1000);

  if (Array.isArray(DB[col])) {
    var idSet = new Set(ids);
    DB[col] = DB[col].filter(function(item, idx) {
      if (!item) return false;
      var matchId = item.id ? String(item.id) : String(idx);
      if (idSet.has(matchId) || idSet.has(String(idx))) {
        recordToRecentDeletes(col, item, (item.name || item.desc || item.title || colTitle + ' item'), (item.vessel ? vname(item.vessel) : ''));
        if (typeof freeCloudFiles === 'function') freeCloudFiles(item);
        return false;
      }
      return true;
    });
  }

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud(col);
    syncCollectionToCloud('recentDeletions');
  }

  var renderers = {
    vessels: typeof renderVessels === 'function' ? renderVessels : null,
    certs: typeof renderCerts === 'function' ? renderCerts : null,
    crew: typeof renderCrew === 'function' ? renderCrew : null,
    maint: typeof renderMaint === 'function' ? renderMaint : null,
    defs: typeof renderDefs === 'function' ? renderDefs : null,
    voyages: typeof renderVoyages === 'function' ? renderVoyages : null,
    materials: typeof renderMatProvided === 'function' ? renderMatProvided : null,
    requests: typeof renderMatReq === 'function' ? renderMatReq : null,
    expenses: typeof renderExpenses === 'function' ? renderExpenses : null,
    bunkerReceipts: typeof renderBunker === 'function' ? renderBunker : null,
    companies: typeof renderCompanies === 'function' ? renderCompanies : null,
    taskList: typeof renderTaskList === 'function' ? renderTaskList : null
  };

  if (renderers[col]) {
    try { renderers[col](); } catch(e){}
  }
  if (col === 'vessels' && typeof fillVesselSelects === 'function') fillVesselSelects();
  if (col === 'companies' && typeof fillCompanySelects === 'function') fillCompanySelects();
  if (typeof updateBadges === 'function') updateBadges();

  audit('Bulk deleted ' + count + ' items from ' + col + ' to Recycle Bin', 'var(--warn)');
  toast('Moved ' + count + ' ' + (count === 1 ? 'item' : 'items') + ' to Recycle Bin ✓', 'var(--ok)');
  clearBatchSelection();
}
window.executeBatchDelete = executeBatchDelete;


/* ── CERTIFICATES ───────────────────────────────────── */
function renderCerts(){
  const tb=$('cert-tbody');
  if(!DB.certs.length){tb.innerHTML='<tr><td colspan="9" class="empty">No certificates yet.</td></tr>';return;}
  tb.innerHTML=DB.certs.map((c,i)=>{
    var cid = c.id || String(i);
    var isChecked = TW_SELECTION.col === 'certs' && TW_SELECTION.ids.has(cid);
    var isVaultDoc = !c.fileData && c.file;
    var sourceNote = isVaultDoc ? '<div style="font-size:8px;color:var(--accent);margin-top:2px">📁 From Vessel Docs — see Document Vault</div>' : '';
    var actionBtns = isVaultDoc
      ? '<button class="btn btn-ghost btn-sm" onclick="sendSingleCertWhatsAppAlert(\''+c.id+'\')" title="Send WhatsApp alert for this certificate" style="color:#25D366;font-size:12px;padding:2px 5px">📲</button><span style="font-size:9px;color:var(--t3);padding:4px">See Vault</span>'
      : '<button class="btn btn-ghost btn-sm" onclick="sendSingleCertWhatsAppAlert(\''+c.id+'\')" title="Send WhatsApp alert for this certificate" style="color:#25D366;font-size:12px;padding:2px 5px">📲</button><button class="edit-btn" data-cert-edit="'+i+'"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button><button class="btn btn-ghost btn-sm" onclick="showChangeHistory(\'cert\',\''+c.id+'\',\''+(c.name||'').replace(/\x27/g,'')+'\')" title="Change history">📜</button><button class="btn btn-danger btn-sm" data-cert-del="'+i+'"><svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>';
    return '<tr>' +
      '<td style="width:36px;text-align:center"><input type="checkbox" class="tw-chk-row" data-col="certs" data-id="'+cid+'" '+(isChecked?'checked':'')+' onchange="onRowSelectToggle(this,\'certs\',\''+cid+'\')" style="width:16px;height:16px;cursor:pointer;accent-color:var(--accent)"/></td>' +
      '<td><strong>'+c.name+'</strong>'+sourceNote+'</td>' +
      '<td>'+vname(c.vessel)+'</td>' +
      '<td>'+fmtDate(c.issue)+'</td>' +
      '<td>'+fmtDate(c.expiry)+'</td>' +
      '<td>'+c.auth+'</td>' +
      '<td>'+(c.expiry?chipExpiry(c.expiry):'<span class="chip chip-muted">No Expiry</span>')+'</td>' +
      '<td style="font-size:9px;color:var(--t3)">'+(c._by||'—')+'</td>' +
      '<td style="display:flex;gap:4px">'+actionBtns+'</td>' +
    '</tr>';
  }).join('');
}
function addCert(){
  const name=val('c-name').trim();
  if(!name){uiAlert('Enter certificate name');return;}
  const vessel=val('c-vessel');
  var cfile = $('c-file') && $('c-file').files[0];
  var certObj = meta({
    id:uid(), name:name, vessel:vessel,
    issue:val('c-issue'), expiry:val('c-expiry'), auth:val('c-auth'),
    file: cfile ? cfile.name : null,
    fileType: cfile ? cfile.type : null,
    fileData: null
  });
  if (cfile) {
    if (FB_READY && FB_STORAGE) toast('Uploading certificate to cloud…');
    uploadAttachment(cfile, 'certs/' + (vessel||'general'), function(result) {
      if (result) {
        certObj.fileData = result.url;
        certObj.file = result.name;
        certObj.fileType = result.type;
        certObj.fileStorage = result.storage;
        certObj.filePath = result.path;
      }
      DB.certs.push(certObj);
      saveDB();
      closeModal('m-cert'); renderCerts(); updateBadges(); updateVaultBadge();
      audit('Added certificate "'+name+'" — '+vname(vessel)+' ('+(result&&result.storage==='cloud'?'cloud':'local')+')','var(--warn)');
      toast('Certificate saved');
    });
  } else {
    // Save without file - can upload later
    DB.certs.push(certObj);
    closeModal('m-cert'); renderCerts(); updateBadges(); updateVaultBadge();
    audit('Added certificate "'+name+'" — '+vname(vessel),'var(--warn)'); toast('Certificate saved (no file)');
  }
  clearFields(['c-name','c-issue','c-expiry','c-auth']);
  if($('c-file')) $('c-file').value='';
  saveDB();
}

/* ── MAINTENANCE ────────────────────────────────────── */
function renderMaint(){
  const tb=$('maint-tbody');
  if(!DB.maint.length){tb.innerHTML='<tr><td colspan="11" class="empty">No maintenance records yet.</td></tr>';return;}
  tb.innerHTML=DB.maint.map((m,i)=>{
    var mid = m.id || String(i);
    var isChecked = TW_SELECTION.col === 'maint' && TW_SELECTION.ids.has(mid);
    return `<tr>
      <td style="width:36px;text-align:center"><input type="checkbox" class="tw-chk-row" data-col="maint" data-id="${mid}" ${isChecked?'checked':''} onchange="onRowSelectToggle(this,'maint','${mid}')" style="width:16px;height:16px;cursor:pointer;accent-color:var(--accent)"/></td>
      <td>${vname(m.vessel)}</td><td><span class="chip chip-info">${m.type}</span></td>
      <td>${m.desc}</td><td>${fmtDate(m.done)}</td><td>${fmtDate(m.next)}</td>
      <td style="font-family:var(--fm)">${fmt(m.hrs)}</td><td style="font-family:var(--fm)">₹${fmt(m.cost)}</td>
      <td>${chipStatus(m.status)}</td><td style="font-size:9px;color:var(--t3)">${m._by||'—'}</td>
      <td style="display:flex;gap:4px"><button class="edit-btn" onclick="openEdit('maint',${i})"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button><button class="btn btn-danger btn-sm" onclick="delItem(DB.maint,${i},renderMaint,'Record deleted')"><svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button></td>
    </tr>`;
  }).join('');
}
function fillMaintParts() {
  var sel = document.getElementById('m-part'); if (!sel) return;
  var vid = (document.getElementById('m-vessel-sel')||{}).value || '';
  var opts = '<option value="">— None —</option>';
  (DB.spares||[]).forEach(function(s){
    if (vid && s.vessel && s.vessel!==vid && s.vessel!=='general') return;
    opts += '<option value="'+s.id+'">'+esc(s.name)+(s.partno?' ('+esc(s.partno)+')':'')+' · '+(Number(s.qty)||0)+' '+esc(s.unit||'')+'</option>';
  });
  sel.innerHTML = opts;
}
function addMaint(){
  const desc=val('m-desc').trim();if(!desc){uiAlert('Enter description');return;}
  const vessel=val('m-vessel-sel'),type=val('m-type');
  var _partId = val('m-part'); var _partQty = num('m-part-qty')||0; var _status = val('m-status');
  var _maintRec = meta({id:uid(),vessel,type,desc,done:val('m-done'),next:val('m-next'),hrs:num('m-hrs'),cost:num('m-cost'),status:_status,partId:_partId,partQty:_partQty});
  DB.maint.push(_maintRec);
  // Connect to stock: if a part was used and job is Completed, decrement inventory
  if (_partId && _partQty > 0 && (_status==='Completed'||_status==='Done')) {
    var _sp = (DB.spares||[]).find(function(x){return x.id===_partId;});
    if (_sp && typeof recordStockMove==='function') {
      recordStockMove({ spareId:_partId, type:'Consumption', qty:_partQty, vessel:vessel, ref:'MAINT', rem:'Used in maintenance: '+type });
      toast('Stock updated: '+_sp.name+' -'+_partQty);
    }
  }
  saveDB();closeModal('m-maint');renderMaint();updateBadges();
  if(typeof renderSpares==='function')renderSpares();
  audit(`Maintenance "${type}" on ${vname(vessel)}`,'var(--info)');toast('Maintenance logged');
  clearFields(['m-desc','m-done','m-next','m-hrs','m-cost']);
}

/* ── DEFICIENCIES ───────────────────────────────────── */
function renderDefs(){
  const tb=$('def-tbody');
  if(!DB.defs.length){tb.innerHTML='<tr><td colspan="10" class="empty">No deficiencies logged.</td></tr>';return;}
  tb.innerHTML=DB.defs.map((d,i)=>{
    var did = d.id || String(i);
    var isChecked = TW_SELECTION.col === 'defs' && TW_SELECTION.ids.has(did);
    return `<tr>
      <td style="width:36px;text-align:center"><input type="checkbox" class="tw-chk-row" data-col="defs" data-id="${did}" ${isChecked?'checked':''} onchange="onRowSelectToggle(this,'defs','${did}')" style="width:16px;height:16px;cursor:pointer;accent-color:var(--accent)"/></td>
      <td>${vname(d.vessel)}</td><td>${fmtDate(d.date)}</td><td>${d.desc}</td>
      <td><span class="chip chip-muted">${d.src}</span></td><td>${chipSev(d.sev)}</td>
      <td>${d.assign}</td><td>${chipStatus(d.status)}</td>
      <td style="font-size:9px;color:var(--t3)">${d._by||'—'}</td>
      <td style="display:flex;gap:4px">
        <button class="edit-btn" onclick="openEdit('def',${i})"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button>
        <button class="btn btn-ok btn-sm" onclick="resolveDef(${i})">Resolve</button>
        <button class="btn btn-danger btn-sm" onclick="delItem(DB.defs,${i},renderDefs,'Deficiency removed')"><svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>
      </td>
    </tr>`;
  }).join('');
}
function addDef(){
  const desc=val('df-desc').trim();if(!desc){uiAlert('Enter description');return;}
  const vessel=val('df-vessel'),sev=val('df-sev');
  DB.defs.push(meta({id:uid(),vessel,date:val('df-date'),desc,src:val('df-src'),sev,assign:val('df-assign'),status:'Open'}));
  saveDB();closeModal('m-def');renderDefs();updateBadges();
  audit(`${sev} deficiency logged — ${vname(vessel)}`,'var(--err)');toast('Deficiency logged');
  clearFields(['df-desc','df-date','df-assign']);
}
function resolveDef(i){
  DB.defs[i].status='Resolved';DB.defs[i]._resolved_by=CU?CU.name:'';
  saveDB();renderDefs();updateBadges();
  audit(`Resolved deficiency: ${DB.defs[i].desc}`,'var(--ok)');toast('Marked as resolved');
}

/* ── VOYAGES ────────────────────────────────────────── */
function renderVoyages(){
  const tb=$('voy-tbody');
  if(!DB.voyages.length){tb.innerHTML='<tr><td colspan="15" class="empty">No voyages logged yet.</td></tr>';return;}
  tb.innerHTML=DB.voyages.map((v,i)=>{
    var vid = v.id || String(i);
    var isChecked = TW_SELECTION.col === 'voyages' && TW_SELECTION.ids.has(vid);
    const ndcOk  = v.ndc  && !v.ndc.bypassed;
    const portOk = v.portDocs && !v.portDocs.bypassed;
    const ndcChip  = ndcOk  ? `<span class="chip chip-ok" title="${v.ndc.name}">✓ NDC</span>`  : (v.bypass ? '<span class="chip chip-warn">Bypassed</span>' : '<span class="chip chip-err">Missing</span>');
    const portChip = portOk ? `<span class="chip chip-ok" title="${v.portDocs.name}">✓ Docs</span>` : (v.bypass ? '<span class="chip chip-warn">Bypassed</span>' : '<span class="chip chip-err">Missing</span>');
    return `<tr>
      <td style="width:36px;text-align:center"><input type="checkbox" class="tw-chk-row" data-col="voyages" data-id="${vid}" ${isChecked?'checked':''} onchange="onRowSelectToggle(this,'voyages','${vid}')" style="width:16px;height:16px;cursor:pointer;accent-color:var(--accent)"/></td>
      <td>${vname(v.vessel)}</td><td>${fmtDate(v.dep)}</td><td>${fmtDate(v.arr)}</td>
      <td>${v.from}</td><td>${v.to}</td>
      <td style="font-family:var(--fm)">${fmt(v.dist)}</td><td style="font-family:var(--fm)">${fmt(v.fuel)}</td>
      <td>${v.master}</td><td>${ndcChip}</td><td>${portChip}</td>
      <td style="font-size:9px;color:var(--t3)">${v._by||'—'}</td>
      <td style="display:flex;gap:4px"><button class="edit-btn" onclick="openEdit('voyage',${i})"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button><button class="btn btn-danger btn-sm" onclick="delItem(DB.voyages,${i},renderVoyages,'Voyage deleted')"><svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>
      </td><td><button class="btn btn-outline btn-sm" onclick="generateVTMSEmail('${v.id}')" title="Generate VTMS departure intimation email" style="color:#1877f2;border-color:#1877f2;white-space:nowrap;font-size:10px">📧 VTMS</button></td>
    </tr>`;
  }).join('');
}
function toggleVoyageBypass(on){
  const isAdmin = CU && (CU.role === 'admin' || CU.role === 'master');
  if (on && !isAdmin) { uiAlert('Only admins can bypass mandatory uploads.'); $('vo-bypass').checked=false; return; }
  const docs = $('vo-mandatory-docs');
  if (docs) docs.style.opacity = on ? '0.4' : '1';
}
function toggleVesselBypass(on){
  const isAdmin = CU && (CU.role === 'admin' || CU.role === 'master');
  if (on && !isAdmin) { uiAlert('Only admins can bypass mandatory uploads.'); $('v-bypass').checked=false; return; }
  const docs = $('v-mandatory-docs');
  if (docs) docs.style.opacity = on ? '0.4' : '1';
}
function addVoyage(){
  const from=val('vo-from').trim();if(!from){uiAlert('Enter departure port');return;}
  const bypass = $('vo-bypass') && $('vo-bypass').checked;
  const ndcFile  = ($('vo-ndc-file') && $('vo-ndc-file').files[0]);
  const portFile = ($('vo-port-file') && $('vo-port-file').files[0]);
  if (!bypass) {
    if (!ndcFile)  { uiAlert('Please upload the NDC before saving.', 'NDC Copy is MANDATORY', '📄'); return; }
    if (!portFile) { uiAlert('Port Office documents are MANDATORY.\nPlease upload before saving.'); return; }
  }
  var masterMob = val('vo-master-mob').trim();
  if (!masterMob) { uiAlert('Sailing Master contact mobile number is MANDATORY. Required for voyage safety.'); return; }
  const vessel=val('vo-vessel'),to=val('vo-to');
  const ndcData  = ndcFile  ? { name:ndcFile.name,  issue:val('vo-ndc-issue'),  auth:val('vo-ndc-auth')  } : { bypassed:true };
  const portData = portFile ? { name:portFile.name, to:val('vo-port-to') } : { bypassed:true };
  DB.voyages.push(meta({id:uid(),vessel,dep:val('vo-dep'),arr:val('vo-arr'),from,to,
    dist:num('vo-dist'),fuel:num('vo-fuel'),master:val('vo-master'),
    masterMob:masterMob, poc2:val('vo-poc2'), poc3:val('vo-poc3'),
    statusNote:val('vo-status-note'),
    cargo:val('vo-cargo'), remarks:val('vo-remarks'), charter:val('vo-charter'),
    ndc:ndcData, portDocs:portData, bypass:!!bypass}));
  saveDB();closeModal('m-voyage');renderVoyages();updateBadges();renderDashboard();
  const bypassNote = bypass ? ' [Admin bypass — docs skipped]' : '';
  audit(`Voyage: ${from} → ${to} (${vname(vessel)})${bypassNote}`,'var(--accent)');toast('Voyage logged');
  clearFields(['vo-ndc-issue','vo-ndc-auth','vo-port-to']);
  if($('vo-ndc-file'))$('vo-ndc-file').value='';
  if($('vo-port-file'))$('vo-port-file').value='';
  if($('vo-bypass'))$('vo-bypass').checked=false;
  toggleVoyageBypass(false);
}

/* ── HSD / FUEL ─────────────────────────────────────── */
let rpmPhotos=[];
/* [dup removed: openHSDModal] */

function calcHSD(){
  const cons=Math.max(0,num('h-open')+num('h-recv')-num('h-close'));
  $('h-cons').value=fmt(cons)+' L';
}
function addRPMPhotos(e){
  rpmPhotos=Array.from(e.target.files);
  const prev=$('rpm-prev');prev.innerHTML='';
  rpmPhotos.forEach((f,i)=>{
    const url=URL.createObjectURL(f);
    const t=document.createElement('div');t.className='photo-thumb';
    t.innerHTML=`<img src="${url}"><button class="photo-del" onclick="rpmPhotos.splice(${i},1);this.parentNode.remove()">×</button>`;
    prev.appendChild(t);
  });
}
function saveHSD(){
  const date=val('hsd-date')||today(),vessel=val('h-vessel');
  if(!vessel){{ toast('⚠ Select a vessel first','var(--err)'); return; };return;}
  const key=`${date}_${vessel}`;
  if(!DB.hsd[key])DB.hsd[key]={date,vessel,trips:[]};
  const dgS=Array.from(document.querySelectorAll('#dg-rows .dg-s')).map(el=>el.value);
  const dgE=Array.from(document.querySelectorAll('#dg-rows .dg-e')).map(el=>el.value);
  const trip=meta({
    id:uid(),loc:val('h-loc'),spt:val('h-spt'),ept:val('h-ept'),job:val('h-job'),
    me:{st:val('h-me-st'),sp:val('h-me-sp'),hrs:val('h-me-hrs'),cons:num('h-me-cons'),pr:num('h-me-pr'),sr:num('h-me-sr'),prpm:num('h-me-prpm'),srpm:num('h-me-srpm')},
    dg:{periods:dgS.map((s,i)=>({s,e:dgE[i]})).filter(p=>p.s||p.e),hrs:val('h-dg-hrs'),cons:num('h-dg-cons'),pr:num('h-dg-pr'),sr:num('h-dg-sr')},
    hsd:{open:num('h-open'),recv:num('h-recv'),close:num('h-close'),cons:Math.max(0,num('h-open')+num('h-recv')-num('h-close'))},
    photos:rpmPhotos.length
  });
  DB.hsd[key].trips.push(trip);
  rpmPhotos=[];$('rpm-prev').innerHTML='';
  saveDB();
  if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('hsd');
  closeModal('m-hsd');renderHSD();updateBadges();
  audit(`HSD: ${vname(vessel)} — M/E ${fmt(trip.me.cons)}L, DG ${fmt(trip.dg.cons)}L`,'var(--warn)');toast('HSD trip saved');
}
function renderHSD(){
  const date=val('hsd-date')||today();
  const wrap=$('hsd-cards');wrap.innerHTML='';
  let totMe=0,totDg=0,lastClose=0,tripCount=0;
  DB.vessels.forEach(v=>{
    const key=`${date}_${v.id}`,entry=DB.hsd[key]||{trips:[]};
    tripCount+=entry.trips.length;
    entry.trips.forEach(t=>{totMe+=(t.me&&t.me.cons)||0;totDg+=(t.dg&&t.dg.cons)||0;if(t.hsd)lastClose=t.hsd.close;});
    const block=document.createElement('div');block.className='hsd-vessel-block';
    block.innerHTML=`
      <div class="hsd-vessel-hdr">
        <div><div class="hsd-vname">${v.name}</div><div class="hsd-vdesc">${v.desc}</div></div>
        <div style="display:flex;gap:6px;align-items:center"><button class="btn btn-success btn-sm" style="font-size:9.5px;padding:2px 8px;font-weight:700" onclick="openDailyWhatsAppModal(\x27${v.id}\x27,\x27${date}\x27)">📲 WhatsApp</button><span class="chip chip-accent">${entry.trips.length} trip(s)</span></div>
      </div>
      <div class="hsd-trips-wrap">
        ${renderTripsList(entry.trips, key)}
      </div>`;
    wrap.appendChild(block);
  });
  $('hsd-me-tot').textContent=fmt(totMe)+' L';
  $('hsd-dg-tot').textContent=fmt(totDg)+' L';
  $('hsd-close-tot').textContent=fmt(lastClose)+' L';
  if (typeof renderFuelTransfers==='function') renderFuelTransfers();
  $('hsd-trip-tot').textContent=tripCount;
}
function renderHSDTrip(t,ti,key){
  const keyParts = key.split('_');
  const tripDate = keyParts[0], tripVid = keyParts.slice(1).join('_');
  const flags = (typeof getInlineFraudFlags === 'function') ? getInlineFraudFlags(t, tripVid, tripDate) : [];
  const fraudClass = flags.some(f=>f.severity==='critical') ? 'fi-hsd-fraud' : flags.length ? 'fi-hsd-warn' : '';
  const fraudBanner = flags.length ? `<div class="hsd-fraud-banner" style="margin-top:8px"><svg viewBox="0 0 24 24" fill="none"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><div><strong>⚠ ${flags.length} Anomaly Flag(s):</strong> ${joinFlagTitles(flags)} — <a href="#" onclick="event.preventDefault();if(typeof twFiGo==='function')twFiGo('${tripVid}','${tripDate}');else document.querySelector('[data-page=fuel-intel]').click()" style="color:var(--warn)">View this vessel’s anomaly report →</a></div></div>` : '';
  const dgRows=((t.dg&&t.dg.periods)||[]).map(p=>`<div class="hsd-kv">Start:<strong>${p.s||'—'}</strong> Stop:<strong>${p.e||'—'}</strong></div>`).join('')||'<div class="hsd-kv" style="color:var(--t3)">No DG periods</div>';
  return `<div class="hsd-trip ${fraudClass}">
    <div class="hsd-trip-hdr">
      <div class="hsd-trip-title">Trip ${ti+1}${t.loc?' — '+t.loc:''}</div>
      <div style="display:flex;align-items:center;gap:6px">
        <span style="font-size:9px;color:var(--t3)">By: ${t._by||'—'}</span>
        <button class="btn btn-danger btn-sm" onclick="delHSDTrip('${key}',${ti})">Remove</button>
      </div>
    </div>
    ${t.job?`<div style="font-size:10px;color:var(--warn);margin-bottom:8px;font-style:italic">${t.job}</div>`:''}
    <div class="hsd-panels">
      <div class="hsd-panel hsd-panel-me">
        <div class="hsd-panel-title">M/E — Main Engine</div>
        <div class="hsd-kv-grid">
          <div class="hsd-kv">Start: <strong>${(t.me&&t.me.st)||'—'}</strong></div>
          <div class="hsd-kv">Stop: <strong>${(t.me&&t.me.sp)||'—'}</strong></div>
          <div class="hsd-kv">Run Hrs: <strong>${(t.me&&t.me.hrs)||'—'}</strong></div>
          <div class="hsd-kv">Consumed: <strong style="color:var(--accent)">${fmt((t.me&&t.me.cons)||0)} L</strong></div>
          <div class="hsd-kv">Port Read: <strong>${t.me.pr}</strong></div>
          <div class="hsd-kv">Stbd Read: <strong>${t.me.sr}</strong></div>
          <div class="hsd-kv">Port RPM: <strong>${t.me.prpm||'—'}</strong></div>
          <div class="hsd-kv">Stbd RPM: <strong>${t.me.srpm||'—'}</strong></div>
        </div>
      </div>
      <div class="hsd-panel hsd-panel-dg">
        <div class="hsd-panel-title">DG — Diesel Generator</div>
        ${dgRows}
        <div class="hsd-kv">Run Hrs: <strong>${t.dg.hrs||'—'}</strong></div>
        <div class="hsd-kv">Consumed: <strong style="color:var(--warn)">${fmt(t.dg.cons)} L</strong></div>
        <div class="hsd-kv">Port Read: <strong>${t.dg.pr}</strong></div>
        <div class="hsd-kv">Stbd Read: <strong>${t.dg.sr}</strong></div>
      </div>
    </div>
    <div class="hsd-panel-stock">
      <div class="hsd-panel-title">HSD Stock</div>
      <div class="hsd-stock-row">
        <div class="hsd-kv">Opening: <strong>${fmt(t.hsd.open)} L</strong></div>
        <div class="hsd-kv">Received: <strong>${fmt(t.hsd.recv)} L</strong></div>
        <div class="hsd-kv">Closing: <strong>${fmt(t.hsd.close)} L</strong></div>
        <div class="hsd-kv">Consumed: <strong style="color:#6ee7b7">${fmt(t.hsd.cons)} L</strong></div>
      </div>
    </div>
    ${t.photos>0?`<div style="font-size:9px;color:var(--t3);margin-top:6px">${t.photos} RPM photo(s) attached</div>`:''}
    ${fraudBanner}
  </div>`;
}
function delHSDTrip(key,idx){
  if (!confirm('Delete this HSD trip entry? This cannot be undone.')) return;
  if(!DB.hsd[key])return;
  DB.hsd[key].trips.splice(idx,1);
  saveDB();
  if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('hsd');
  renderHSD();updateBadges();
  audit(`HSD trip removed`,'var(--err)');toast('Trip removed');
}

/* ── VISIT REPORTS ──────────────────────────────────── */
function renderVisits(){
  const tb=$('visit-tbody');
  if(!DB.visits.length){tb.innerHTML='<tr><td colspan="10" class="empty">No visit reports yet.</td></tr>';return;}
  tb.innerHTML=DB.visits.map((v,i)=>`<tr>
    <td>${fmtDate(v.date)}</td><td>${vname(v.vessel)}</td><td><strong>${v.tech}</strong></td>
    <td><span class="chip chip-info">${v.role}</span></td><td>${v.veh||'—'}</td><td>${v.drv||'—'}</td>
    <td>${v.pur}</td><td>${v.out||'—'}</td>
    <td style="font-size:9px;color:var(--t3)">${v._by||'—'}</td>
    <td style="display:flex;gap:4px"><button class="edit-btn" onclick="openEdit('visit',${i})"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button><button class="btn btn-danger btn-sm" onclick="delItem(DB.visits,${i},renderVisits,'Visit deleted')"><svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button></td>
  </tr>`).join('');
}
function addVisit(){
  const tech=val('vi-tech').trim();if(!tech){uiAlert('Enter technician name');return;}
  const vessel=val('vi-vessel'),role=val('vi-role');
  DB.visits.push(meta({id:uid(),date:val('vi-date'),vessel,tech,role,veh:val('vi-veh'),drv:val('vi-drv'),pur:val('vi-pur'),out:val('vi-out'),cost:num('vi-cost'),rem:val('vi-rem')}));
  saveDB();closeModal('m-visit');renderVisits();updateBadges();
  audit(`Visit: ${role} ${tech} → ${vname(vessel)}`,'var(--info)');toast('Visit report saved');
  clearFields(['vi-date','vi-tech','vi-veh','vi-drv','vi-pur','vi-out','vi-cost','vi-rem']);
}

/* ── MATERIAL PROVIDED ──────────────────────────────── */
function renderMatProvided(){
  const tb=$('mat-tbody'),q=(val('mat-search')||'').toLowerCase();
  const rows=DB.materials.filter(m=>
    !q||(m.item||'').toLowerCase().includes(q)||(vname(m.vessel)).toLowerCase().includes(q)||(m.supplier||'').toLowerCase().includes(q)
  );
  if(!rows.length){tb.innerHTML=`<tr><td colspan="12" class="empty">${q?'No results for "'+q+'"':'No materials recorded yet.'}</td></tr>`;return;}
  tb.innerHTML=rows.map((m,i)=>{
    var mid = m.id || String(DB.materials.indexOf(m));
    var isChecked = TW_SELECTION.col === 'materials' && TW_SELECTION.ids.has(mid);
    return `<tr>
      <td style="width:36px;text-align:center"><input type="checkbox" class="tw-chk-row" data-col="materials" data-id="${mid}" ${isChecked?'checked':''} onchange="onRowSelectToggle(this,'materials','${mid}')" style="width:16px;height:16px;cursor:pointer;accent-color:var(--accent)"/></td>
      <td>${fmtDate(m.date)}</td><td><strong>${vname(m.vessel)}</strong></td>
      <td><strong>${m.item}</strong></td>
      <td style="font-family:var(--fm)">${fmt(m.qty)}</td><td>${m.unit}</td>
      <td>${m.supplier||'—'}</td><td style="font-family:var(--fm)">₹${fmt(m.cost)}</td>
      <td>${m.rcvby||'—'}</td><td>${m.rem||'—'}</td>
      <td style="font-size:9px;color:var(--t3)">${m._by||'—'}<br><span style="color:var(--t4)">${m._ts||''}</span>${m.photos&&m.photos.length?'<br><span style="color:var(--accent)">'+m.photos.length+' photo(s)</span>':''}${m.po&&m.po.no?'<br><span class="chip chip-warn" style="font-size:8px">PO: '+m.po.no+'</span>':''}</td>
      <td style="display:flex;gap:4px"><button class="edit-btn admin-only" onclick="openEdit('mat',${DB.materials.indexOf(m)})"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button><button class="btn btn-danger btn-sm admin-only" onclick="delItem(DB.materials,${DB.materials.indexOf(m)},renderMatProvided,'Material record deleted')"><svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button></td>
    </tr>`;
  }).join('');
}
function addMatProvided(){
  const item=val('mp-item').trim();if(!item){uiAlert('Enter item description');return;}
  const vessel=val('mp-vessel');
  var photoFiles = $('mp-photos') && $('mp-photos').files ? Array.from($('mp-photos').files).map(function(f){return f.name;}) : [];
  var poFile = $('mp-pofile') && $('mp-pofile').files[0];
  var po = (CU && CU.role==='admin') ? {no:val('mp-pono'),date:val('mp-podate'),file:poFile?poFile.name:''} : null;
  if(val('mp-supplier')) findOrCreateVendor(val('mp-supplier'),{cat:guessVendorCat(item),source:'material provided'});
  DB.materials.push(meta({id:uid(),date:val('mp-date')||today(),vessel,item,qty:num('mp-qty'),unit:val('mp-unit'),cost:num('mp-cost'),supplier:val('mp-supplier'),rcvby:val('mp-rcvby'),rem:val('mp-rem'),photos:photoFiles,po:po}));
  saveDB();closeModal('m-mat-add');renderMatProvided();updateBadges();
  audit('Material provided: '+item+' to '+vname(vessel)+(po&&po.no?' PO:'+po.no:''),'var(--ok)');toast('Material record saved');
  clearFields(['mp-date','mp-item','mp-qty','mp-cost','mp-supplier','mp-rcvby','mp-rem','mp-pono','mp-podate']);
  if($('mp-photos'))$('mp-photos').value='';
  if($('mp-pofile'))$('mp-pofile').value='';
}

/* ── MATERIAL REQUESTS ──────────────────────────────── */
let reqFilter='All';
function renderMatReq(filter){
  if(filter!==undefined)reqFilter=filter;
  const tb=$('req-tbody');
  let rows=DB.requests;
  if(reqFilter&&reqFilter!=='All')rows=rows.filter(r=>r.status===reqFilter);
  if(!rows.length){tb.innerHTML=`<tr><td colspan="10" class="empty">No ${reqFilter!=='All'?reqFilter.toLowerCase()+' ':''}requests.</td></tr>`;return;}
  tb.innerHTML=rows.map((r,i)=>{
    const idx=DB.requests.indexOf(r);
    var isAdmin = CU && (CU.role==='admin'||CU.role==='master');
    var adminBtns = '';
    if (isAdmin) {
      if (r.status==='Pending') adminBtns = '<button class="btn btn-success btn-sm" onclick="approveRequest(\''+r.id+'\')">Approve</button> <button class="btn btn-danger btn-sm" onclick="rejectRequestById(\''+r.id+'\')">Reject</button>';
      else if (r.status==='Approved') adminBtns = '<button class="btn btn-primary btn-sm" onclick="openFulfill('+idx+')">Procure / Fulfill</button>';
    }
    adminBtns += ' <button class="btn btn-ghost btn-sm" onclick="showRequestChain(\''+r.id+'\')">Trail</button>';
    adminBtns += ' <button class="btn btn-ghost btn-sm" title="Delete" style="color:var(--err)" onclick="twReqDelete(\''+r.id+'\')">🗑</button>';
    return `<tr>
      <td style="font-family:var(--fm)"><strong>${r.ref}</strong></td>
      <td>${fmtDate(r.date)}</td><td>${vname(r.vessel)}</td>
      <td><strong>${r.item}</strong>${r.inStock===true ? '<br><span style="font-size:8px;background:#dcfce7;color:#15803d;padding:1px 5px;border-radius:4px">IN STOCK'+(r.stockQty!=null?' · '+r.stockQty:'')+'</span>'+(r.partno?'<span style="font-size:8px;color:var(--t3);margin-left:4px">'+esc(r.partno)+'</span>':'') : (r.inStock===false ? '<br><span style="font-size:8px;background:#fee2e2;color:#b91c1c;padding:1px 5px;border-radius:4px">NOT IN STOCK</span> <span style="font-size:8px;color:var(--accent);cursor:pointer;text-decoration:underline" onclick="addRequestItemToStock(\''+r.id+'\')">+ Add to inventory</span>' : '')}</td>
      <td style="font-family:var(--fm)">${fmt(r.qty)}</td><td>${r.unit}</td>
      <td>${chipUrg(r.urg)}</td><td>${chipStatus(r.status)}</td>
      <td style="font-size:9px;color:var(--t3)">${r._by||'—'}<br><span style="color:var(--t4)">${r._ts||''}</span>${r.approved_by?'<br><span style="color:var(--ok)">✓ Appr: '+r.approved_by+'</span>':''}${r.rejected_reason?'<br><span style="color:var(--err)">✗ '+r.rejected_reason+'</span>':''}</td>
      <td class="admin-only">${adminBtns}</td>
    </tr>`;
  }).join('');
  // hide admin cols for staff
  if(CU&&CU.role!=='admin'){
    var _ac = document.querySelectorAll('#req-tbody .admin-only'); for (var _i=0;_i<_ac.length;_i++){_ac[_i].style.display='none';}
  }
}
function addRequestItemToStock(reqId){
  var r = (DB.requests||[]).find(function(x){return x.id===reqId;});
  if (!r) return;
  // open the add-stock form pre-filled with this request's item
  if (typeof openNewSpare==='function') openNewSpare();
  setTimeout(function(){
    var nm=document.getElementById('sp-name'); if(nm)nm.value=r.item.replace(/\([^)]*\)\s*$/,'').trim();
    var vs=document.getElementById('sp-vessel'); if(vs&&r.vessel)vs.value=r.vessel;
    var un=document.getElementById('sp-unit'); if(un&&r.unit)un.value=r.unit;
    toast('Fill in stock details — this item will be added to inventory');
  }, 250);
}
function reqRefNum(){ return 'REQ-'+String(DB.requests.length+1).padStart(3,'0'); }
/* Match a request item to existing stock (spares) by name or part code.
   Returns the matching spare or null. Used to fetch from stock data and
   to flag items that are not in inventory. */
function matchStockItem(itemText, vesselId) {
  if (!itemText) return null;
  var t = itemText.toLowerCase().trim();
  // strip a trailing "(CODE)" the suggestion may have added
  var codeMatch = t.match(/\(([^)]+)\)\s*$/);
  var code = codeMatch ? codeMatch[1].trim() : '';
  var baseName = t.replace(/\([^)]*\)\s*$/, '').trim();
  var spares = (DB.spares||[]).filter(function(s){
    return !vesselId || !s.vessel || s.vessel===vesselId || s.vessel==='general';
  });
  // 1) exact part-code match wins
  if (code) {
    var byCode = spares.find(function(s){ return (s.partno||'').toLowerCase()===code; });
    if (byCode) return byCode;
  }
  // 2) exact name match
  var byName = spares.find(function(s){ return (s.name||'').toLowerCase()===baseName; });
  if (byName) return byName;
  // 3) partial name match
  var partial = spares.find(function(s){ return baseName && (s.name||'').toLowerCase().indexOf(baseName)!==-1; });
  return partial || null;
}
function addMatReq(){
  const item=val('mr-item').trim();if(!item){uiAlert('Enter item description');return;}
  const vessel=val('mr-vessel');
  // Fetch from stock: try to match this item to existing inventory
  var matched = matchStockItem(item, vessel);
  var stockId = matched ? matched.id : '';
  var inStock = !!matched;
  var stockQty = matched ? (Number(matched.qty)||0) : null;
  DB.requests.push(meta({id:uid(),ref:reqRefNum(),date:val('mr-date')||today(),vessel,item,qty:num('mr-qty'),unit:val('mr-unit'),urg:val('mr-urg'),rem:val('mr-rem'),status:'Pending',
    stockId:stockId, inStock:inStock, stockQty:stockQty, partno:matched?(matched.partno||''):'', equipment:matched?(matched.equipment||''):''}));
  saveDB();closeModal('m-mat-req');renderMatReq();updateBadges();renderDashboard();
  audit(`Material request ${DB.requests[DB.requests.length-1].ref}: ${item}`+(inStock?'':' [NOT IN STOCK]'),'var(--warn)');
  toast(inStock ? 'Request submitted (matched to stock ✓)' : 'Request submitted — item not in stock, flagged for inventory');
  clearFields(['mr-date','mr-item','mr-qty','mr-rem']);
}
function openFulfill(idx){
  const r=DB.requests[idx];
  $('ff-sub').textContent=`${r.ref} — ${vname(r.vessel)} — Raised by: ${r._by||'—'}`;
  $('ff-item').value=r.item;$('ff-unit').value=r.unit;$('ff-qty').value=r.qty;
  $('ff-date').value=today();$('ff-idx').value=idx;
  $('ff-cost').value='';$('ff-supplier').value='';$('ff-rem').value='';
  $('m-fulfill').classList.add('on');
}
function fulfillReq(){
  const idx=parseInt($('ff-idx').value);const r=DB.requests[idx];
  const qty=num('ff-qty');if(!qty){uiAlert('Enter quantity dispatched');return;}
  r.status='Fulfilled';r.fulfilled_by=CU?CU.name:'';r.fulfilled_ts=new Date().toLocaleString('en-IN');
  r.dispatch_qty=qty;r.dispatch_supplier=val('ff-supplier');r.dispatch_cost=num('ff-cost');r.dispatch_date=val('ff-date');r.dispatch_rem=val('ff-rem');
  if(r.dispatch_supplier) findOrCreateVendor(r.dispatch_supplier,{cat:guessVendorCat(r.item),source:'fulfilled request'});
  // If this request was matched to a stock item, decrement inventory and log the movement
  var _stockMsg = '';
  if (r.stockId) {
    var _sp = (DB.spares||[]).find(function(x){ return x.id===r.stockId; });
    if (_sp) {
      var _before = Number(_sp.qty)||0;
      recordStockMove({ spareId:r.stockId, type:'Consumption', qty:qty, vessel:r.vessel, ref:r.ref, rem:'Auto: fulfilled request '+r.ref });
      var _after = Number(_sp.qty)||0;
      _stockMsg = ' · Stock '+_sp.name+': '+_before+'→'+_after;
      if (_after < 0) { _sp.qty = 0; _stockMsg += ' (clamped to 0 — check count)'; }
    }
  }
  saveDB();closeModal('m-fulfill');renderMatReq();updateBadges();renderDashboard();
  if (typeof renderSpares==='function') renderSpares();
  audit(`Fulfilled ${r.ref}: ${r.item} × ${qty}`+_stockMsg,'var(--ok)');
  toast(r.stockId ? 'Request fulfilled — stock updated' : 'Request fulfilled — printing MDN...');
  printMDN(r);
}
function rejectReq(){
  const idx=parseInt($('ff-idx').value);
  DB.requests[idx].status='Rejected';DB.requests[idx].rejected_by=CU?CU.name:'';
  saveDB();closeModal('m-fulfill');renderMatReq();updateBadges();
  audit(`Rejected request ${DB.requests[idx].ref}`,'var(--err)');toast('Request rejected');
}
function printMDN(r){
  $('mdn-meta').innerHTML=`
    <div class="mdn-meta-item"><label>Reference No.</label><span>${r.ref}</span></div>
    <div class="mdn-meta-item"><label>Dispatch Date</label><span>${r.dispatch_date||'—'}</span></div>
    <div class="mdn-meta-item"><label>Vessel</label><span>${vname(r.vessel)}</span></div>
    <div class="mdn-meta-item"><label>Supplier</label><span>${r.dispatch_supplier||'—'}</span></div>
    <div class="mdn-meta-item"><label>Request Date</label><span>${r.date}</span></div>
    <div class="mdn-meta-item"><label>Total Cost</label><span>₹${fmt(r.dispatch_cost)}</span></div>`;
  $('mdn-tbody').innerHTML=`<tr><td>1</td><td>${r.item}</td><td>${r.unit}</td><td>${fmt(r.qty)}</td><td>${fmt(r.dispatch_qty)}</td><td>${r.dispatch_supplier||'—'}</td><td>${r.dispatch_rem||'—'}</td></tr>`;
  $('mdn-req-by').textContent=r._by||'—';
  $('mdn-disp-by').textContent=r.fulfilled_by||'—';
  setTimeout(()=>window.print(),200);
}

/* ── CREW ───────────────────────────────────────────── */
function renderCrew(){
  const g=$('crew-grid');g.innerHTML='';
  if(!DB.crew.length){g.innerHTML='<div class="empty">No crew members added yet.</div>';return;}
  DB.crew.forEach((m,i)=>{
    const card=document.createElement('div');card.className='crew-card';
    var mid = m.id || String(i);
    var isChecked = TW_SELECTION.col === 'crew' && TW_SELECTION.ids.has(mid);
    card.innerHTML=`
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
        <div class="crew-av">${initials(m.name)}</div>
        <input type="checkbox" class="tw-chk-row" data-col="crew" data-id="${mid}" ${isChecked?'checked':''} onchange="onRowSelectToggle(this,'crew','${mid}')" style="width:18px;height:18px;cursor:pointer;accent-color:var(--accent)" title="Select crew member"/>
      </div>
      <div class="crew-name">${m.name}</div>
      <div class="crew-role">${m.role}</div>
      <div class="crew-kv">Crew No: <strong style="font-family:var(--fm)">${m.crewno||'—'}</strong></div>
      <div class="crew-kv">Vessel: <strong>${vname(m.vessel)}</strong></div>
      <div class="crew-kv">INDOS: <strong>${m.indos||'—'}</strong> &nbsp;CDC: <strong>${m.cdc||'—'}</strong></div>
      <div class="crew-kv">Mobile: <strong>${m.mob||'—'}</strong></div>
      <div class="crew-kv">Sign On: <strong>${fmtDate(m.son)}</strong></div>
      <div class="crew-kv">COC: <strong>${m.coc||'—'}</strong> ${chipExpiry(m.cexp)}</div>
      <div class="crew-kv">Medical: ${chipExpiry(m.mexp)}</div>
      <div class="crew-kv">Passport: ${chipExpiry(m.pexp)}</div>
      <div class="crew-kv">Salary: <strong style="font-family:var(--fm)">₹${fmt(m.sal)}/mo</strong></div>
      ${m.bank ? '<div class="crew-kv" style="font-size:9px;color:var(--t3)">Bank: '+m.bank.bank+' · A/C: '+m.bank.acc.slice(-4).padStart(m.bank.acc.length,"•")+'</div>' : '<div class="crew-kv" style="color:var(--err);font-size:9px">⚠ No bank details</div>'}
      <div style="margin-top:8px"><span class="chip ${m.aadhar?'chip-ok':'chip-err'}">${m.aadhar?'✓ Aadhaar Uploaded':'✗ Aadhaar Missing'}</span></div>
      <div style="margin-top:6px;font-size:9px;color:var(--t3)">Added by: ${m._by||'—'}</div>
      <div style="margin-top:9px;display:flex;gap:4px;flex-wrap:wrap">
        <button class="btn btn-outline btn-sm" onclick="renameCrewMember(${i})" style="font-size:9px" title="Rename Crew Member">✏️ Rename</button>
        <button class="edit-btn" onclick="openEdit('crew',${i})"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button>
        <button class="btn btn-primary btn-sm" onclick="printCrewBioData(${i})" style="font-size:9px" title="Print Standard Maritime CV / Bio-Data">🖨️ Bio-Data</button>
        <button class="btn btn-outline btn-sm" onclick="generateCrewIDCard(${i})" style="font-size:9px">🆔 ID Card</button>
        <button class="btn btn-sm" style="background:#25D366;color:#fff;font-size:9px" onclick="shareCrewWhatsApp(${i})" title="Share on WhatsApp">📲 WA</button>
        <button class="btn btn-outline btn-sm" onclick="openCrewTransfer(${i})" style="font-size:9px">⇄ Transfer</button>
        <button class="btn btn-warn btn-sm" onclick="openSignOff(${i})" style="font-size:9px">Sign Off</button>
        <button class="btn btn-danger btn-sm" onclick="delItem(DB.crew,${i},renderCrew,'Crew member removed')" style="font-size:9px">Remove</button>
      </div>`;
    g.appendChild(card);
  });
}

/* ══ CREW BIO-DATA PRINT SHEET (MARITIME STANDARD FORMAT) ══════════════ */
function printCrewBioData(idx) {
  var c = (DB.crew || [])[idx];
  if (!c) { toast('Crew member not found', 'var(--warn)'); return; }
  var win = window.open('', '_blank');
  if (!win) { uiAlert('Pop-up blocked. Please allow pop-ups for TugWatch to print.'); return; }

  function crow(label, val) {
    return '<tr><td style="padding:6px 10px;font-weight:600;color:#334155;background:#f8fafc;width:35%;border-bottom:1px solid #e2e8f0;font-size:9pt">' + label + '</td>'
      + '<td style="padding:6px 10px;color:#0f172a;border-bottom:1px solid #e2e8f0;font-size:9pt">' + (val || '—') + '</td></tr>';
  }

  function csec(t, icon) {
    return '<tr><td colspan="2" style="background:#0f172a;color:#fff;font-weight:700;padding:6px 10px;font-size:9.5pt">' + (icon||'👤') + ' ' + t + '</td></tr>';
  }

  win.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"/><title>TugWatch — Marine Fleet Operations OS</title>'
    + '<style>'
    + 'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:9pt;margin:0;color:#0f172a;background:#fff}'
    + 'table{width:100%;border-collapse:collapse;margin-bottom:12px}'
    + '.hdr{background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff;padding:18px 24px;display:flex;justify-content:space-between;align-items:center}'
    + '.wrap{padding:16px 24px}'
    + '.sigs{display:grid;grid-template-columns:1fr 1fr;gap:36px;padding:24px 24px 10px}'
    + '.sig{border-top:1px solid #475569;padding-top:6px;text-align:center;font-size:8.5pt;color:#475569;font-weight:600}'
    + '@media print{@page{margin:10mm;size:A4}.hdr{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'
    + '</style></head><body>'
    + '<div class="hdr">'
    + '<div><div style="font-size:18pt;font-weight:800">' + esc(c.name) + '</div>'
    + '<div style="opacity:.92;margin-top:3px;font-size:11pt;font-weight:600">' + esc(c.role || 'Seafarer') + ' · Crew No: ' + esc(c.crewno || '—') + '</div>'
    + '<div style="font-size:9pt;opacity:.8;margin-top:2px">Assigned Vessel: ' + esc(vname(c.vessel)) + '</div></div>'
    + '<div style="text-align:right"><div style="font-size:9.5pt;font-weight:700;text-transform:uppercase">Seafarer Curriculum Vitae</div>'
    + '<div style="font-size:10pt;font-weight:600;margin-top:3px">' + new Date().toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'}) + '</div>'
    + '<div style="font-size:8pt;opacity:.8;margin-top:2px">TugWatch Maritime System</div></div></div>'
    + '<div class="wrap">'
    + '<table>'
    + csec('Personal &amp; Contact Information', '👤')
    + crow('Full Name', '<strong>' + esc(c.name) + '</strong>')
    + crow('Rank / Designation', esc(c.role || '—'))
    + crow('Mobile Number', esc(c.mob || '—'))
    + crow('Date of Birth / Blood Group', esc(c.dob || '—') + (c.blood ? ' · Blood Group: ' + esc(c.blood) : ''))
    + crow('Current Vessel Attachment', '<strong>' + esc(vname(c.vessel)) + '</strong> (Signed on: ' + fmtDate(c.son) + ')')
    + csec('Maritime Identity &amp; Documentation', '🆔')
    + crow('INDoS Number', esc(c.indos || '—'))
    + crow('CDC Number &amp; Expiry', esc(c.cdc || '—') + (c.cdcexp ? ' (Valid to: ' + fmtDate(c.cdcexp) + ')' : ''))
    + crow('Passport Number &amp; Expiry', esc(c.passno || c.passport || '—') + (c.pexp ? ' (Valid to: ' + fmtDate(c.pexp) + ')' : ''))
    + crow('Aadhaar / National ID', esc(c.aadharNo || (c.aadhar ? 'Uploaded' : 'Not Uploaded')))
    + csec('Competency &amp; Certifications (STCW / COC)', '📜')
    + crow('Certificate of Competency (COC)', esc(c.coc || '—') + (c.cexp ? ' (Expires: ' + fmtDate(c.cexp) + ')' : ''))
    + crow('Medical Fitness (DG Shipping)', (c.mexp ? 'Valid until: ' + fmtDate(c.mexp) : 'Not recorded'))
    + crow('Mandatory STCW Courses', esc(c.stcwCourses || 'BST, PSCRB, AFF, MFA, Security Awareness'))
    + csec('Remittance &amp; Banking Details', '🏦')
    + crow('Monthly Remittance / Salary', '₹' + fmt(c.sal) + ' / month')
    + crow('Bank Account Details', c.bank ? esc(c.bank.bank + ' · A/C: ' + c.bank.acc + ' · IFSC: ' + (c.bank.ifsc||'—')) : 'No bank record')
    + '</table>'
    + '</div>'
    + '<div class="sigs"><div class="sig">Seafarer Signature (' + esc(c.name) + ')</div><div class="sig">Marine Personnel Manager / Incharge</div></div>'
    + '</body></html>');

  win.document.close();
  setTimeout(function(){ win.print(); }, 250);
}

function shareCrewWhatsApp(idx) {
  var c = (DB.crew || [])[idx];
  if (!c) return;
  var text = '⚓ *TugWatch Seafarer Profile*: ' + c.name + '\n'
    + '🎖️ Rank: ' + (c.role||'—') + ' | Vessel: ' + vname(c.vessel) + '\n'
    + '🆔 INDoS: ' + (c.indos||'—') + ' | CDC: ' + (c.cdc||'—') + '\n'
    + '📜 COC: ' + (c.coc||'—') + ' (Exp: ' + fmtDate(c.cexp) + ')\n'
    + '📞 Mobile: ' + (c.mob||'—');
  var waUrl = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(text);
  window.open(waUrl, '_blank');
}
function addCrew(){
  var name=val('cr-name').trim();if(!name){uiAlert('Enter crew name');return;}
  const bypass = ($('cr-bypass') && $('cr-bypass').checked) || 
                 (CU && (CU.role==='master'||CU.role==='admin')) || false;
  const crewno=val('cr-crewno').trim();
  if(!bypass && !crewno){uiAlert('Crew Number is MANDATORY.\nTip: Check the Admin Bypass box to save without documents.');return;}
  const aadhar=$('cr-aadhar') && $('cr-aadhar').files[0];
  if(!bypass && !aadhar){uiAlert('Aadhaar card upload is MANDATORY.\nTip: Check the Admin Bypass box to save without documents.');return;}
  // Bank details mandatory
  if(!bypass && !val('cr-bank-name').trim()){uiAlert('Bank Name is MANDATORY for salary processing.');return;}
  if(!bypass && !val('cr-bank-acc').trim()){uiAlert('Bank Account Number is MANDATORY.\nTip: Use the Admin Bypass checkbox to skip.');return;}
  if(!bypass && !val('cr-bank-ifsc').trim()){uiAlert('IFSC Code is MANDATORY.\nTip: Use the Admin Bypass checkbox to skip.');return;}
  const vessel=val('cr-vessel'),role=val('cr-role');
  var bankDetails = {
    bank:val('cr-bank-name'), acc:val('cr-bank-acc'), ifsc:val('cr-bank-ifsc'),
    holder:val('cr-bank-holder'), branch:val('cr-bank-branch'), upi:val('cr-bank-upi')
  };
  DB.crew.push(meta({id:uid(),name,role,vessel,crewno:crewno,indos:val('cr-indos'),cdc:val('cr-cdc'),mob:val('cr-mob'),station:val('cr-station'),dob:val('cr-dob'),son:val('cr-son'),coc:val('cr-coc'),cexp:val('cr-cexp'),mexp:val('cr-mexp'),pexp:val('cr-pexp'),sal:num('cr-sal'),aadhar:aadhar&&aadhar.name?aadhar.name:'',bank:bankDetails}));
  closeModal('m-crew');renderCrew();updateBadges();saveDB();
  audit('Crew added: '+name+' ('+role+') Crew#'+crewno+' — Bank: '+bankDetails.bank,'var(--ok)');toast('"'+name+'" added to crew');
  clearFields(['cr-name','cr-crewno','cr-indos','cr-cdc','cr-mob','cr-station','cr-dob','cr-son','cr-coc','cr-cexp','cr-mexp','cr-pexp','cr-sal','cr-bank-name','cr-bank-acc','cr-bank-ifsc','cr-bank-holder','cr-bank-branch','cr-bank-upi']);
  if($('cr-aadhar'))$('cr-aadhar').value='';
}

/* ── USER MANAGEMENT ────────────────────────────────── */
function renderUsers() {
  if (typeof renderMasterGovernanceCenter === 'function') {
    renderMasterGovernanceCenter();
  }
}

function resetUserPassword(i) {
  if (!CU || CU.role !== 'master') { toast('Only Master Admin can reset passwords', 'var(--err)'); return; }
  var u = DB.users[i];
  if (!u) return;
  uiPrompt('Set New Password', 'Min 4 characters', function(newPass){
    var _e = validatePassword(newPass); if (_e) { uiAlert(_e); return; }
  u.password = hashPassword(newPass);
  saveDB();
  renderUsers();
  audit('Master reset password for: ' + u.name, 'var(--warn)');
  toast('Password reset for ' + u.name);
  }); // end uiPrompt callback
}
function toggleUserRolePermissions(role) {
  var permSec = document.getElementById('u-perm-section');
  var banner = document.getElementById('admin-role-banner');
  var titleEl = document.getElementById('m-user-title');
  if (role === 'admin') {
    if (permSec) permSec.style.display = 'none';
    if (banner) banner.style.display = 'block';
    if (titleEl) titleEl.textContent = 'Create Fleet Admin Account';
  } else {
    if (permSec) permSec.style.display = 'block';
    if (banner) banner.style.display = 'none';
    if (titleEl) titleEl.textContent = 'Create Staff User';
  }
}

function createUser(){
  const name = val('u-name').trim();
  const uname = val('u-user').trim().toUpperCase();
  const pass = val('u-pass');
  const selectedRole = val('u-role') || 'staff';

  if (!name) { uiAlert('Enter full name'); return; }
  if (!uname) { uiAlert('Enter username'); return; }
  
  var _str = checkPasswordStrength(pass);
  if (!_str.ok) {
    var missing = [];
    if (!_str.checks.length) missing.push('at least 8 characters');
    if (!_str.checks.upper) missing.push('an uppercase letter');
    if (!_str.checks.lower) missing.push('a lowercase letter');
    if (!_str.checks.digit) missing.push('a number');
    if (!_str.checks.special) missing.push('a special character');
    uiAlert('Password too weak (' + _str.label + '). Needs: ' + missing.join(', ') + '.');
    return;
  }
  if (/\s/.test(uname)) { uiAlert('Username cannot contain spaces'); return; }
  
  var allUsernames = ADMINS.concat(DB.users || []).concat(DB.dynamicAdmins || []).map(function(u){ return u.username; });
  if (allUsernames.indexOf(uname) !== -1) {
    uiAlert('Username "@' + uname + '" is already taken. Please choose another username.');
    return;
  }

  if (selectedRole === 'admin') {
    DB.dynamicAdmins = DB.dynamicAdmins || [];
    var newAdmin = {
      id: uid(),
      name: name,
      username: uname,
      password: pass,
      role: 'admin',
      desig: val('u-desig') || 'Fleet Administrator',
      color: '#0ea5e9',
      permissions: ['finance_process', 'task_assign', 'vault_access']
    };
    DB.dynamicAdmins.push(newAdmin);
    saveDB();
    closeModal('m-user');
    renderUsers();
    if (typeof renderAdminList === 'function') renderAdminList();
    if (typeof renderAdminCredentials === 'function') renderAdminCredentials();
    updateBadges();
    audit(`Fleet Admin created: ${name} (@${uname})`, 'var(--accent)');
    toast(`Fleet Admin "@${uname}" created successfully ✓`, 'var(--ok)');
    clearFields(['u-name', 'u-user', 'u-pass', 'u-desig']);
    return;
  }

  // Create Staff User
  var perms = Array.from(document.querySelectorAll('.u-perm:checked')).map(function(cb){ return cb.value; });
  var alwaysVisible = ['dashboard', 'vessels', 'fuel', 'certificates', 'crew', 'deficiency', 'alerts', 'actlog'];
  perms = perms.concat(alwaysVisible.filter(function(p){ return perms.indexOf(p) === -1; }));
  DB.users.push(meta({
    id: uid(),
    name: name,
    username: uname,
    password: hashPassword(pass),
    role: 'staff',
    desig: val('u-desig') || 'Staff User',
    color: '#10b981',
    permissions: perms
  }));
  saveDB();
  closeModal('m-user');
  renderUsers();
  updateBadges();
  audit(`Staff user created: ${name} (@${uname})`, 'var(--accent)');
  toast(`Staff User "${name}" created ✓`);
  clearFields(['u-name', 'u-user', 'u-pass', 'u-desig']);
}
function deleteUser(i){
  if(!confirm(`Delete user "${DB.users[i].name}"?`))return;
  audit(`Deleted staff user: ${DB.users[i].name}`,'var(--err)');
  DB.users.splice(i,1);renderUsers();updateBadges();toast('User deleted');
}





