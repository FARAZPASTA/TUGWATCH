/* ══════════════════════════════════════════════════════════════
   COMPANY PROFILES
══════════════════════════════════════════════════════════════ */
function fillCompanySelects() {
  var opts = '<option value="">— Select Company —</option>';
  (DB.companies||[]).forEach(function(c) {
    var label = c.name + (c.entity ? ' (' + c.entity + ')' : '');
    opts += '<option value="' + c.id + '">' + label + '</option>';
  });
  // v-company: all users including staff can select when adding vessel
  var sel = document.getElementById('v-company');
  if (sel) sel.innerHTML = opts;
  // Also fill the vessel edit company select if present
  var sel2 = document.querySelectorAll('[id="v-company"]');
  sel2.forEach(function(s){ s.innerHTML = opts; });
}

/* ══════════════════════════════════════════════════════════════
   COMPANY & BANK DETAILS SHARING ENGINE
══════════════════════════════════════════════════════════════ */
function generateCompanyShareText(coId) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; }) || getActiveOrFirstCompany();
  if (!co) return '';

  var text = '🏢 *' + (co.name||'').toUpperCase() + '*' + (co.tradename ? ' (' + co.tradename + ')' : '') + '\n';
  if (co.addr || co.address) text += '📍 Address: ' + (co.addr || co.address) + '\n';
  if (co.gst) text += '📄 GSTIN: ' + co.gst;
  if (co.pan) text += ' | PAN: ' + co.pan;
  text += '\n';
  if (co.email) text += '✉ Email: ' + co.email + ' ';
  if (co.phone) text += '| 📞 Phone: ' + co.phone;
  text += '\n\n';

  var bList = co.bankAccounts && co.bankAccounts.length ? co.bankAccounts : ((co.bankName || co.bankAccNo) ? [{ bankName: co.bankName, bankAccName: co.bankAccName, bankAccNo: co.bankAccNo, bankIfsc: co.bankIfsc, bankBranch: co.bankBranch, bankUpi: co.bankUpi, isPrimary: true }] : []);

  if (bList.length > 0) {
    text += '🏦 *OFFICIAL BANKING & PAYMENT DETAILS:*\n';
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    bList.forEach(function(b, i) {
      text += (b.isPrimary ? '⭐ ' : '• ') + '*' + (b.bankName || 'Bank Account') + '*' + (b.isPrimary ? ' (Primary)' : '') + '\n';
      text += '  • A/C Name: ' + (b.bankAccName || co.name) + '\n';
      text += '  • A/C No: ' + (b.bankAccNo || '—') + '\n';
      text += '  • IFSC Code: ' + (b.bankIfsc || '—') + '\n';
      if (b.bankBranch) text += '  • Branch: ' + b.bankBranch + '\n';
      if (b.bankUpi) text += '  • UPI ID: ' + b.bankUpi + '\n';
      if (i < bList.length - 1) text += '-------------------------\n';
    });
    text += '━━━━━━━━━━━━━━━━━━━━━━━━━\n';
  }

  return text;
}

function shareCompanyWhatsApp(coId) {
  var text = generateCompanyShareText(coId);
  if (!text) { toast('No company details found', 'var(--warn)'); return; }
  var encoded = encodeURIComponent(text);
  window.open('https://api.whatsapp.com/send?text=' + encoded, '_blank');
}
window.shareCompanyWhatsApp = shareCompanyWhatsApp;

function copyCompanyBankDetails(coId) {
  var text = generateCompanyShareText(coId);
  if (!text) { toast('No company details found', 'var(--warn)'); return; }
  navigator.clipboard.writeText(text).then(function() {
    toast('Company & bank details copied to clipboard ✓', 'var(--ok)');
  }).catch(function() {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    toast('Company & bank details copied to clipboard ✓', 'var(--ok)');
  });
}
window.copyCompanyBankDetails = copyCompanyBankDetails;

function printCompanyBankMandate(coId) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; }) || getActiveOrFirstCompany();
  if (!co) { toast('Company not found', 'var(--warn)'); return; }

  var bList = co.bankAccounts && co.bankAccounts.length ? co.bankAccounts : ((co.bankName || co.bankAccNo) ? [{ bankName: co.bankName, bankAccName: co.bankAccName, bankAccNo: co.bankAccNo, bankIfsc: co.bankIfsc, bankBranch: co.bankBranch, bankUpi: co.bankUpi, isPrimary: true }] : []);

  var headerHtml = (typeof generateCompanyLetterheadHeader === 'function') ? generateCompanyLetterheadHeader(co) : '<div style="font-size:20px;font-weight:800;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:16px">' + co.name + '</div>';

  var bankRows = bList.map(function(b, idx) {
    return `
      <tr style="border-bottom:1px solid #e2e8f0;background:${idx%2===0?'#fff':'#f8fafc'}">
        <td style="padding:10px 12px;font-weight:700;color:#0f172a;width:30%">${b.bankName || 'Bank'} ${b.isPrimary ? '<span style="background:#fef3c7;color:#92400e;padding:2px 6px;border-radius:6px;font-size:9px;font-weight:700;margin-left:4px">⭐ PRIMARY</span>' : ''}</td>
        <td style="padding:10px 12px;color:#334155">${b.bankAccName || co.name}</td>
        <td style="padding:10px 12px;font-family:monospace;font-weight:700;color:#0f172a;font-size:11pt">${b.bankAccNo || '—'}</td>
        <td style="padding:10px 12px;font-family:monospace;font-weight:700;color:#1e3a8a">${b.bankIfsc || '—'}</td>
        <td style="padding:10px 12px;font-size:9pt;color:#64748b">${b.bankBranch || '—'} ${b.bankUpi ? '<br><span style="color:#059669">UPI: '+b.bankUpi+'</span>' : ''}</td>
      </tr>`;
  }).join('');

  var stampHtml = (co.stampImage || co.stamp)
    ? '<img src="' + (co.stampImage || co.stamp) + '" style="max-height:55px;max-width:140px;object-fit:contain" alt="Seal"/>'
    : '<div style="height:50px"></div>';

  var html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Official Bank Mandate &amp; Payment Advice — ${co.name}</title>
  <style>
    @page { size: A4 portrait; margin: 18mm 16mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; font-size: 10pt; line-height: 1.5; background: #fff; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    th { background: #0f172a; color: #fff; text-align: left; padding: 8px 12px; font-size: 9.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  ${headerHtml}
  
  <div style="text-align:center;margin:18px 0 22px">
    <div style="font-size:15pt;font-weight:800;text-transform:uppercase;color:#0f172a;letter-spacing:0.5px;text-decoration:underline">OFFICIAL BANK MANDATE &amp; PAYMENT DETAILS ADVICE</div>
    <div style="font-size:9pt;color:#64748b;margin-top:4px">Date: ${new Date().toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'})} · Ref: TW/BM/${new Date().getFullYear()}</div>
  </div>

  <div style="font-size:10pt;color:#334155;margin-bottom:14px">
    To Whom It May Concern / All Valued Clients &amp; Vendors,<br><br>
    Please find below our official registered banking and electronic settlement details for all wire transfers (NEFT / RTGS / IMPS / UPI) and commercial transactions:
  </div>

  <table>
    <thead>
      <tr>
        <th>Bank &amp; Account</th>
        <th>Account Beneficiary</th>
        <th>Account Number</th>
        <th>IFSC Code</th>
        <th>Branch &amp; UPI</th>
      </tr>
    </thead>
    <tbody>
      ${bankRows || '<tr><td colspan="5" style="padding:14px;text-align:center">No bank accounts registered.</td></tr>'}
    </tbody>
  </table>

  <div style="margin-top:20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;font-size:9pt;color:#475569">
    <strong>Statutory Registrations:</strong> &nbsp;
    ${co.gst ? '<span>GSTIN: <strong>' + co.gst + '</strong></span> &nbsp;·&nbsp; ' : ''}
    ${co.pan ? '<span>PAN: <strong>' + co.pan + '</strong></span> &nbsp;·&nbsp; ' : ''}
    ${co.cin ? '<span>CIN: <strong>' + co.cin + '</strong></span> &nbsp;·&nbsp; ' : ''}
    ${co.msme ? '<span>MSME: <strong>' + co.msme + '</strong></span>' : ''}
  </div>

  <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:50px;page-break-inside:avoid">
    <div style="font-size:8.5pt;color:#94a3b8">
      Electronic Verification: Confirmed &amp; Authorised Record
    </div>
    <div style="text-align:center;width:200px">
      <div style="height:55px;border-bottom:1.5px dashed #94a3b8;display:flex;align-items:center;justify-content:center;margin-bottom:6px">
        ${stampHtml}
      </div>
      <div style="font-size:9.5pt;font-weight:700;color:#0f172a">Authorised Signatory</div>
      <div style="font-size:8.5pt;color:#64748b">${co.name}</div>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };<\/script>
</body>
</html>`;

  var w = window.open('', '_blank', 'width=900,height=800');
  if (!w) { uiAlert('Pop-up blocked. Please allow pop-ups for TugWatch to print bank mandate.'); return; }
  w.document.write(html);
  w.document.close();
}
window.printCompanyBankMandate = printCompanyBankMandate;


function renderCompanies() {
  var grid = document.getElementById('companies-grid');
  if (!grid) return;
  var nb = document.getElementById('nb-companies');
  if (nb) nb.textContent = (DB.companies||[]).length;
  if (!DB.companies || !DB.companies.length) {
    grid.innerHTML = `<div class="empty"><strong>No Companies Yet</strong><p>Add companies to your directory — clients, agents, and service providers.</p><button class="btn btn-primary" onclick="return openModal('m-company',event)" style="margin:0 auto">Add Company</button></div>`;
    return;
  }
  grid.innerHTML = '';
  DB.companies.forEach(function(co, idx) {
    var card = document.createElement('div');
    card.className = 'data-card';
    card.style.cssText = 'padding:18px;cursor:default;display:flex;flex-direction:column;justify-content:space-between;border-radius:12px;height:100%;box-sizing:border-box;min-height:330px;transition:box-shadow .2s ease';
    var logoHtml = co.logo
      ? '<img src="'+co.logo+'" style="width:38px;height:38px;object-fit:contain;border-radius:8px;border:1px solid var(--b2);flex-shrink:0;background:#fff;padding:2px">'
      : '<div style="width:38px;height:38px;background:var(--accent-dim);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;border:1px solid var(--b2)">🏢</div>';
    var docBadge = (co.docs&&co.docs.length) ? ' · 📎'+co.docs.length+' doc'+(co.docs.length>1?'s':'') : '';
    
    // Letterhead & Stamp status
    var hasLh = !!(co.letterheadImage || co.letterhead);
    var hasStamp = !!(co.stampImage || co.stamp);

    // Compliance status for mandatory docs + letterhead
    var mdocs = co.mandatoryDocs || {};
    var complianceBadges = [
      { key:'gst',        label:'GST Cert',  ok: !!(mdocs.gst && mdocs.gst.data) },
      { key:'msme',       label:'MSME Cert', ok: !!(mdocs.msme && mdocs.msme.data) },
      { key:'pan',        label:'PAN Card',  ok: !!(mdocs.pan && mdocs.pan.data) },
      { key:'letterhead', label:'Letterhead', ok: hasLh },
      { key:'stamp',      label:'Stamp/Seal', ok: hasStamp }
    ].map(function(d){
      return '<span style="font-size:9.5px;font-weight:600;padding:2px 8px;border-radius:12px;background:' +
        (d.ok ? '#dcfce7;color:#15803d;border:1px solid #bbf7d0' : '#fef2f2;color:#dc2626;border:1px solid #fecaca') +
        '">' + (d.ok ? '✓ ' : '✗ ') + d.label + '</span>';
    }).join('');
    var vesselCount = DB.vessels ? DB.vessels.filter(function(v){ return v.company === co.id; }).length : 0;
    var addrStr = co.address || co.addr || '';
    
    var lhBannerHtml = hasLh ? `
      <div style="background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:8px;padding:8px 12px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,0.03)" onclick="previewCompanyLetterhead('${co.id}')" title="Click to view official letterhead on screen">
        <div style="display:flex;align-items:center;gap:8px">
          <div style="font-size:20px">📜</div>
          <div>
            <div style="font-size:10px;font-weight:700;color:#15803d">Official Letterhead Attached</div>
            <div style="font-size:8.5px;color:#166534;font-weight:600">Active for IMO Lists &amp; Printouts ✓</div>
          </div>
        </div>
        <button type="button" class="btn btn-sm" style="font-size:9px;padding:3px 10px;background:#15803d;color:#fff;border:none;border-radius:5px;font-weight:700">Preview 👁</button>
      </div>` : `
      <div style="background:#fef2f2;border:1px dashed #fecaca;border-radius:8px;padding:8px 12px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer" onclick="openCompanyEdit('${co.id}')" title="Click to upload official letterhead">
        <div style="font-size:9.5px;color:#dc2626;font-weight:600">📜 No Letterhead Attached</div>
        <button type="button" class="btn btn-sm" style="font-size:9px;padding:2px 8px;background:#dc2626;color:#fff;border:none;border-radius:4px">Upload +</button>
      </div>`;
    
    card.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px">
          <div style="display:flex;align-items:flex-start;gap:10px;flex:1;min-width:0">
            ${logoHtml}
            <div style="flex:1;min-width:0">
              <div style="font-size:14.5px;font-weight:700;color:var(--t1);line-height:1.3;word-break:break-word">${co.name}</div>
              <div style="font-size:10px;color:var(--t3);margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                ${co.tag && !/^(Our company|Sister Company|Parent Company|Own Enterprise)$/.test(co.tag) ? '<span style="background:var(--accent-dim);color:var(--accent);padding:2px 8px;border-radius:10px;font-size:9.5px;font-weight:600">' + co.tag + '</span>' : ''}
                ${co.entity ? '<span style="background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;padding:2px 8px;border-radius:10px;font-size:9.5px;font-weight:600">' + co.entity + '</span>' : ''}
                ${co.tradename ? '<span style="color:var(--t3);font-size:9.5px">aka ' + co.tradename + '</span>' : ''}
                <span style="color:var(--t4);font-size:9px">${docBadge}</span>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0">
            <button class="btn btn-ghost btn-sm" onclick="switchActiveCompany('${co.id}')" title="Set as active company for branding/letterhead" style="font-size:10px;padding:3px 7px">★ Set Active</button>
            <button class="edit-btn" onclick="openCompanyEdit('${co.id}')" style="font-size:10px;padding:3px 7px">
              <svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit
            </button>
            <button class="btn btn-danger btn-sm" onclick="delCompany(${idx})" style="padding:3px 6px">
              <svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
            </button>
          </div>
        </div>

        ${lhBannerHtml}

        <div style="font-size:11px;color:var(--t2);line-height:1.6;margin-bottom:12px;background:var(--s2);padding:10px 12px;border-radius:8px;border:1px solid var(--b2);display:flex;flex-direction:column;gap:6px">
          <div style="display:flex;align-items:flex-start;gap:6px">
            <span style="flex-shrink:0;font-size:12px">📍</span>
            <span style="color:var(--t2);word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:11px">${addrStr || '<span style="color:var(--t4);font-style:italic">No registered address</span>'}</span>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:10.5px">
            ${co.email ? '<div style="display:flex;align-items:center;gap:4px"><span>✉</span><span style="color:var(--t1)">'+co.email+'</span></div>' : ''}
            ${co.phone ? '<div style="display:flex;align-items:center;gap:4px"><span>📞</span><span style="color:var(--t1)">'+co.phone+'</span></div>' : ''}
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:2px">
            ${co.gst ? '<div style="font-size:10px;font-family:var(--fm);background:var(--s3);padding:2px 6px;border-radius:4px;border:1px solid var(--b2);color:var(--t1)"><strong>GST:</strong> '+co.gst+'</div>' : ''}
            ${co.pan ? '<div style="font-size:10px;font-family:var(--fm);background:var(--s3);padding:2px 6px;border-radius:4px;border:1px solid var(--b2);color:var(--t1)"><strong>PAN:</strong> '+co.pan+'</div>' : ''}
          </div>
          ${(function(){
            var bList = co.bankAccounts && co.bankAccounts.length ? co.bankAccounts : ((co.bankName || co.bankAccNo) ? [{ bankName: co.bankName, bankAccNo: co.bankAccNo, bankIfsc: co.bankIfsc, bankBranch: co.bankBranch, isPrimary: true }] : []);
            if (!bList.length) return '';
            return `
            <div style="margin-top:4px;padding-top:6px;border-top:1px dashed var(--b2);font-size:10px;color:var(--t2);display:flex;flex-direction:column;gap:5px">
              <div style="font-size:9.5px;font-weight:700;color:var(--accent);display:flex;align-items:center;gap:4px">
                <span>🏦 Bank Accounts (${bList.length})</span>
              </div>
              ${bList.map(function(b){
                return `
                  <div style="background:var(--s3);padding:4px 8px;border-radius:6px;border:1px solid var(--b2);display:flex;flex-direction:column;gap:1px">
                    <div style="display:flex;align-items:center;justify-content:space-between">
                      <span style="font-weight:700;color:var(--t1)">${b.bankName || 'Bank'} ${b.isPrimary ? '<span style="color:#d97706;font-size:9px;font-weight:600">⭐ Primary</span>' : ''}</span>
                      ${b.bankIfsc ? '<span style="font-family:var(--fm);font-size:9px;color:var(--t3)">IFSC: '+b.bankIfsc+'</span>' : ''}
                    </div>
                    <div style="font-family:var(--fm);font-size:10px;color:var(--t1)">A/C: <strong>${b.bankAccNo || '—'}</strong></div>
                    ${b.bankBranch ? '<div style="font-size:9px;color:var(--t3)">📍 '+b.bankBranch+'</div>' : ''}
                  </div>`;
              }).join('')}
            </div>`;
          })()}
        </div>
      </div>

      <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--b2);display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="font-size:10px;color:var(--t3);font-weight:600">🚢 ${vesselCount} vessel(s) assigned</div>
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap">${complianceBadges}</div>

        <!-- 1-Click Sharing, Letterhead & Bank Actions -->
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin:4px 0 2px">
          <button class="btn btn-outline btn-sm" style="font-size:9.5px;padding:3px 8px;display:inline-flex;align-items:center;gap:4px;font-weight:700;color:var(--accent);border-color:var(--accent)" onclick="previewCompanyLetterhead('${co.id}')" title="Preview Official Letterhead on Screen">
            📜 Preview Letterhead
          </button>
          <button class="btn btn-sm" style="background:#25D366;color:#fff;font-size:9.5px;padding:3px 8px;display:inline-flex;align-items:center;gap:4px" onclick="shareCompanyWhatsApp('${co.id}')" title="Share Company &amp; Bank Details on WhatsApp">
            📲 Share on WA
          </button>
          <button class="btn btn-outline btn-sm" style="font-size:9.5px;padding:3px 8px;display:inline-flex;align-items:center;gap:4px" onclick="copyCompanyBankDetails('${co.id}')" title="Copy Bank Details to Clipboard">
            📋 Copy Bank Info
          </button>
          <button class="btn btn-outline btn-sm" style="font-size:9.5px;padding:3px 8px;display:inline-flex;align-items:center;gap:4px" onclick="printCompanyBankMandate('${co.id}')" title="Print Official Bank Mandate on Letterhead">
            🖨️ Bank Mandate
          </button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:2px">
          ${(function(){
            var mdocs = co.mandatoryDocs || {};
            var totalDocs = (co.docs||[]).length +
              (mdocs.gst ? 1 : 0) + (mdocs.msme ? 1 : 0) + (mdocs.pan ? 1 : 0) +
              (hasLh ? 1 : 0) + (hasStamp ? 1 : 0);

            if (CU && CU.role === 'staff') {
              var staffAccess = ((DB.companyVaultAccess||{})[co.id]||[]).indexOf(CU.id||CU.username) !== -1;
              if (!staffAccess) {
                return '<div style="display:flex;align-items:center;gap:5px;font-size:9.5px;color:var(--t3);padding:4px 8px;background:var(--s3);border-radius:6px;border:1px solid var(--b2)">🔒 Documents — Access Restricted</div>';
              }
              return '<button class="btn btn-outline btn-sm" style="font-size:9.5px;padding:4px 8px" onclick="openCompanyVault(\''+co.id+'\')" title="View documents">📂 View Documents ('+totalDocs+')</button>';
            }

            var hasAccess = CU && (CU.role === 'master' || CU.role === 'admin');
            if (hasAccess) {
              return '<button class="btn btn-outline btn-sm" style="font-size:9.5px;padding:4px 8px;font-weight:600" onclick="openCompanyVault(\''+co.id+'\')" title="View secure document vault">🔓 Document Vault ('+totalDocs+' docs)</button>';
            }
            return '<div style="display:flex;align-items:center;gap:5px;font-size:9.5px;color:var(--t3);padding:4px 8px;background:var(--s3);border-radius:6px;border:1px solid var(--b2)">🔒 Vault — Access Restricted</div>';
          })()}
          ${CU && (CU.role === 'master' || CU.role === 'admin') ? '<button class="btn btn-ghost btn-sm" style="font-size:9.5px;padding:4px 8px" onclick="manageVaultAccess(\''+co.id+'\')">⚙ Manage Staff Access</button>' : ''}
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

/* ══════════════════════════════════════════════════════════════
   BULLETPROOF VISUAL IN-PAGE LETTERHEAD PREVIEW ENGINE
   (LOCAL PDF.JS CANVAS + INSTANT NATIVE EMBED FALLBACK)
══════════════════════════════════════════════════════════════ */
function fallbackToPdfEmbed(container, blobUrl) {
  if (!container) return;
  var spin = document.getElementById('lh-pdf-spinner');
  if (spin) spin.style.display = 'none';
  container.innerHTML = '<iframe src="' + blobUrl + '#toolbar=0&navpanes=0&scrollbar=1" style="width:100%;height:560px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;display:block"></iframe>';
}

function renderPdfToCanvasElement(base64Data, canvasEl, scale, containerEl) {
  if (!canvasEl) return;
  if (typeof base64Data === 'string' && /^https?:/.test(base64Data)) {
    // cloud file: fetch the bytes, then render exactly like an embedded file
    twFileBytes(base64Data).then(function (u8) {
      var bin = '', CH = 0x8000;
      for (var k = 0; k < u8.length; k += CH) bin += String.fromCharCode.apply(null, u8.subarray(k, k + CH));
      renderPdfToCanvasElement('data:application/pdf;base64,' + btoa(bin), canvasEl, scale, containerEl);
    }).catch(function () { fallbackToPdfEmbed(containerEl || canvasEl.parentElement, base64Data.split('#')[0]); });
    return;
  }
  var container = containerEl || canvasEl.parentElement;
  
  try {
    var b64 = base64Data.indexOf('base64,') !== -1 ? base64Data.split('base64,')[1] : base64Data;
    b64 = b64.replace(/\s/g, '');
    var raw = atob(b64);
    var uint8 = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) uint8[i] = raw.charCodeAt(i);
    
    var blob = new Blob([uint8], { type: 'application/pdf' });
    var blobUrl = URL.createObjectURL(blob);
    
    // Check if pdfjsLib is available
    if (typeof pdfjsLib !== 'undefined') {
      try {
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
        }
      } catch(e){}
      
      var loadingTask = pdfjsLib.getDocument({
        data: uint8,
        cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
        cMapPacked: true
      });
      
      var timeoutFallback = setTimeout(function() {
        console.warn('PDF.js render timed out, switching to native embed viewer');
        fallbackToPdfEmbed(container, blobUrl);
      }, 3500);

      loadingTask.promise.then(function(pdf) {
        pdf.getPage(1).then(function(page) {
          clearTimeout(timeoutFallback);
          var s = scale || 1.35;
          var viewport = page.getViewport({ scale: s });
          canvasEl.height = viewport.height;
          canvasEl.width = viewport.width;
          var ctx = canvasEl.getContext('2d');
          var renderTask = page.render({ canvasContext: ctx, viewport: viewport });
          renderTask.promise.then(function() {
            canvasEl.style.display = 'block';
            var spin = document.getElementById('lh-pdf-spinner');
            if (spin) spin.style.display = 'none';
          }).catch(function(rErr) {
            console.warn('Canvas page render failed, falling back to embedded viewer:', rErr);
            fallbackToPdfEmbed(container, blobUrl);
          });
        }).catch(function(pErr) {
          clearTimeout(timeoutFallback);
          console.warn('PDF getPage failed, falling back to embedded viewer:', pErr);
          fallbackToPdfEmbed(container, blobUrl);
        });
      }).catch(function(dErr) {
        clearTimeout(timeoutFallback);
        console.warn('PDF.js getDocument failed, falling back to embedded viewer:', dErr);
        fallbackToPdfEmbed(container, blobUrl);
      });
    } else {
      // Direct inline embed fallback if PDF.js library isn't loaded
      fallbackToPdfEmbed(container, blobUrl);
    }
  } catch(e) {
    console.error('PDF decode/render error:', e);
    if (container) {
      container.innerHTML = '<div style="padding:15px;color:#dc2626;font-size:11px">⚠️ Could not parse PDF preview. You can still download the file below.</div>';
    }
  }
}

function previewCompanyLetterhead(coId) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; }) || getActiveOrFirstCompany();
  if (!co) { if (typeof toast === 'function') toast('Company not found', 'var(--warn)'); return; }
  
  var titleEl = document.getElementById('m-lh-view-title');
  var bodyEl = document.getElementById('m-lh-view-body');
  if (titleEl) titleEl.innerHTML = '📜 Official Letterhead &amp; Branding — ' + esc(co.name);
  
  var lhData = co.letterheadImage || co.letterhead;
  var stampData = co.stampImage || co.stamp;
  
  var html = '<div style="display:flex;flex-direction:column;gap:16px">';
  
  if (lhData) {
    var isPdf = lhData.startsWith('data:application/pdf') || /\.pdf(\?|#|$)/i.test(lhData) || lhData.indexOf('JVBERi') !== -1;

    html += '<div style="background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:10px;padding:16px;text-align:center">' +
      '<div style="font-size:11px;font-weight:700;color:#1e3a8a;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">' +
        '<span>📜 Official ' + (isPdf ? 'PDF Letterhead Document' : 'Header Graphic') + '</span>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<span style="background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:12px;font-size:9.5px;font-weight:600">Active &amp; Ready for Printing ✓</span>' +
        '</div>' +
      '</div>';
      
    if (isPdf) {
      html += '<div id="lh-pdf-view-container" style="background:#fff;padding:10px;border-radius:8px;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,0.05);margin-bottom:14px;overflow-x:auto;display:flex;flex-direction:column;align-items:center;min-height:260px;justify-content:center">' +
        '<div id="lh-pdf-spinner" style="padding:30px;font-size:12px;color:var(--t2);display:flex;align-items:center;gap:8px"><span>⏳ Loading crisp letterhead preview...</span></div>' +
        '<canvas id="lh-modal-canvas" style="display:none;max-width:100%;box-shadow:0 2px 8px rgba(0,0,0,0.08);border-radius:4px;border:1px solid #e2e8f0"></canvas>' +
      '</div>';
    } else {
      html += '<div style="background:#fff;padding:12px;border-radius:8px;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,0.05);margin-bottom:14px">' +
        '<img src="' + lhData + '" style="max-width:100%;max-height:220px;object-fit:contain" alt="' + esc(co.name) + ' Letterhead"/>' +
      '</div>';
    }

    html += '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
      '<button class="btn btn-outline btn-sm" onclick="downloadLetterheadExplicitly(\'' + co.id + '\')" style="display:inline-flex;align-items:center;gap:4px;font-weight:600">' +
        '⬇ Download ' + (isPdf ? 'PDF File' : 'Image File') +
      '</button>' +
      '<button class="btn btn-primary btn-sm" onclick="closeModal(\'m-letterhead-view\');openOfficialLetterModal(\'custom\',\'' + co.id + '\')" style="display:inline-flex;align-items:center;gap:4px">' +
        '✉ Create Letter on Letterhead' +
      '</button>' +
      '<button class="btn btn-outline btn-sm" onclick="printCompanyBankMandate(\'' + co.id + '\')" style="display:inline-flex;align-items:center;gap:4px">' +
        '🖨️ Bank Mandate' +
      '</button>' +
      '<button class="btn btn-ghost btn-sm" onclick="closeModal(\'m-letterhead-view\');openCompanyEdit(\'' + co.id + '\')" style="font-size:10.5px">' +
        '✏ Edit / Replace' +
      '</button>' +
    '</div>' +
  '</div>';
  } else {
    html += '<div style="background:#fef2f2;border:1.5px dashed #fecaca;border-radius:10px;padding:24px;text-align:center">' +
      '<div style="font-size:28px;margin-bottom:6px">📜</div>' +
      '<div style="font-size:13px;font-weight:700;color:#dc2626;margin-bottom:4px">No Letterhead Attached</div>' +
      '<p style="font-size:11px;color:#64748b;margin-bottom:14px">Upload your official high-resolution letterhead to print IMO Crew Lists, Official Letters, and Bank Mandates with your exact company branding.</p>' +
      '<button class="btn btn-primary" onclick="closeModal(\'m-letterhead-view\');openCompanyEdit(\'' + co.id + '\')">' +
        '📤 Upload Letterhead for ' + esc(co.name) +
      '</button>' +
    '</div>';
  }
  
  // Seal / Stamp Section
  if (stampData) {
    html += '<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:14px;display:flex;align-items:center;justify-content:space-between;gap:16px">' +
      '<div style="display:flex;align-items:center;gap:12px">' +
        '<div style="width:50px;height:50px;background:#fff;border-radius:8px;border:1px solid #e2e8f0;display:flex;align-items:center;justify-content:center;padding:4px">' +
          '<img src="' + stampData + '" style="max-width:100%;max-height:100%;object-fit:contain" alt="Stamp"/>' +
        '</div>' +
        '<div>' +
          '<div style="font-size:12px;font-weight:700;color:#0f172a">Official Company Seal / Stamp</div>' +
          '<div style="font-size:10px;color:#15803d;font-weight:600">Attached &amp; Active ✓</div>' +
        '</div>' +
      '</div>' +
      '<button class="btn btn-outline btn-sm" onclick="downloadStampExplicitly(\'' + co.id + '\')">⬇ Download Stamp</button>' +
    '</div>';
  }
  
  html += '</div>';
  if (bodyEl) bodyEl.innerHTML = html;
  openModal('m-letterhead-view');

  // Trigger PDF rendering inside the modal after opening
  var isPdfCheck = lhData && (lhData.startsWith('data:application/pdf') || /\.pdf(\?|#|$)/i.test(lhData) || lhData.indexOf('JVBERi') !== -1);
  if (isPdfCheck) {
    setTimeout(function() {
      var canvas = document.getElementById('lh-modal-canvas');
      var container = document.getElementById('lh-pdf-view-container');
      if (canvas && container) {
        renderPdfToCanvasElement(lhData, canvas, 1.35, container);
      }
    }, 60);
  }
}
window.previewCompanyLetterhead = previewCompanyLetterhead;

function downloadLetterheadExplicitly(coId) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; }) || getActiveOrFirstCompany();
  if (!co) return;
  var lhData = co.letterheadImage || co.letterhead;
  if (!lhData) { if (typeof toast === 'function') toast('No letterhead attached', 'var(--warn)'); return; }
  
  var isPdf = lhData.startsWith('data:application/pdf') || /\.pdf(\?|#|$)/i.test(lhData) || lhData.indexOf('JVBERi') !== -1;
  var ext = isPdf ? '.pdf' : '.png';
  var filename = (co.name || 'Company').replace(/[^a-zA-Z0-9_-]/g, '_') + '_Official_Letterhead' + ext;
  
  if (isPdf) {
    try {
      var b64 = lhData.indexOf('base64,') !== -1 ? lhData.split('base64,')[1] : lhData;
      b64 = b64.replace(/\s/g, '');
      var bin = atob(b64);
      var len = bin.length;
      var bytes = new Uint8Array(len);
      for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var blobUrl = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (typeof toast === 'function') toast('Letterhead PDF downloaded ✓', 'var(--ok)');
      return;
    } catch(e) {}
  }
  
  var a = document.createElement('a');
  a.href = lhData;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (typeof toast === 'function') toast('Letterhead downloaded ✓', 'var(--ok)');
}
window.downloadLetterheadExplicitly = downloadLetterheadExplicitly;

function downloadStampExplicitly(coId) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; }) || getActiveOrFirstCompany();
  if (!co) return;
  var sData = co.stampImage || co.stamp;
  if (!sData) return;
  var a = document.createElement('a');
  a.href = sData;
  a.download = (co.name || 'Company').replace(/[^a-zA-Z0-9_-]/g, '_') + '_Official_Seal.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (typeof toast === 'function') toast('Stamp downloaded ✓', 'var(--ok)');
}
window.downloadStampExplicitly = downloadStampExplicitly;


/* ══════════════════════════════════════════════════════════════
   DRAG & DROP ATTACHMENT ENGINE FOR COMPANY PROFILES
══════════════════════════════════════════════════════════════ */
function setupCompanyDropZones() {
  setTimeout(function() {
    var modal = document.getElementById('m-company');
    if (!modal) return;

    function bindDropTarget(zoneEl, onFilesReceived) {
      if (!zoneEl || zoneEl._ddBound) return;
      zoneEl._ddBound = true;

      ['dragenter', 'dragover'].forEach(function(evtName) {
        zoneEl.addEventListener(evtName, function(e) {
          e.preventDefault();
          e.stopPropagation();
          zoneEl.style.borderColor = 'var(--accent, #2563eb)';
          zoneEl.style.background = '#eff6ff';
          zoneEl.style.transform = 'scale(1.01)';
        }, false);
      });

      ['dragleave', 'dragend'].forEach(function(evtName) {
        zoneEl.addEventListener(evtName, function(e) {
          e.preventDefault();
          e.stopPropagation();
          zoneEl.style.borderColor = '';
          zoneEl.style.background = '';
          zoneEl.style.transform = '';
        }, false);
      });

      zoneEl.addEventListener('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        zoneEl.style.borderColor = '';
        zoneEl.style.background = '';
        zoneEl.style.transform = '';
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
          onFilesReceived(e.dataTransfer.files);
        }
      }, false);
    }

    // Logo drop zone
    var logoZone = modal.querySelector('#co-logo-dropzone');
    if (logoZone) {
      bindDropTarget(logoZone, function(files) {
        var file = files[0];
        if (!file || !file.type.startsWith('image/')) {
          toast('Please drop an image file for company logo', 'var(--warn)'); return;
        }
        var fakeInp = { files: [file] };
        previewCoLogo(fakeInp);
        toast('Company logo attached via drag & drop');
      });
    }

    // Stamp drop zone
    var stampZone = modal.querySelector('#co-stamp-dropzone');
    if (stampZone) {
      bindDropTarget(stampZone, function(files) {
        var file = files[0];
        if (!file || !file.type.startsWith('image/')) {
          toast('Please drop an image file for company seal / stamp', 'var(--warn)'); return;
        }
        var fakeInp = { files: [file] };
        previewCoStamp(fakeInp);
        toast('Official company seal attached via drag & drop');
      });
    }

    // Official Letterhead drop zone
    var lhZone = modal.querySelector('#co-letterhead-dropzone');
    if (lhZone) {
      bindDropTarget(lhZone, function(files) {
        var file = files[0];
        if (!file) return;
        var fakeInp = { files: [file] };
        previewCoLetterhead(fakeInp);
        toast('Official company letterhead attached via drag & drop');
      });
    }

    // Mandatory doc zones
    ['gst', 'msme', 'pan'].forEach(function(type) {
      var zone = modal.querySelector('#co-' + type + '-cert-zone');
      if (zone) {
        bindDropTarget(zone, function(files) {
          var file = files[0];
          if (!file) return;
          var fakeInp = { files: [file] };
          previewCompanyMandatoryDoc(type, fakeInp);
          toast(type.toUpperCase() + ' Certificate attached via drag & drop');
        });
      }
    });
  }, 100);
}


/* ══════════════════════════════════════════════════════════════
   MARITIME PRINT-ON-LETTERHEAD ENGINE
══════════════════════════════════════════════════════════════ */

function getActiveOrFirstCompany() {
  var activeCoId = localStorage.getItem('tw_active_company_id');
  var list = DB.companies || [];
  if (activeCoId) {
    var found = list.find(function(c){ return c.id === activeCoId; });
    if (found) return found;
  }
  return list[0] || {
    id: 'default',
    name: 'SAARVIN TUG SERVICES / ACE MARINE',
    tag: 'Own Enterprise',
    entity: 'Partnership',
    addr: '46, HAPA Industrial Estate, Hapa-Jamnagar - 361120',
    email: 'ops@saarvin.in',
    phone: '+91 93289 98664',
    gst: '24AAPFA2336N1Z9',
    pan: 'AAPFA2336N',
    bankName: 'HDFC Bank',
    bankAccNo: '50200012345678',
    bankIfsc: 'HDFC0000123',
    bankBranch: 'Jamnagar Main Branch, Gujarat'
  };
}

function generateCompanyLetterheadHeader(co) {
  if (!co) co = getActiveOrFirstCompany();

  // If user uploaded an official graphic letterhead, render the actual letterhead image across top!
  if (co.letterheadImage || co.letterhead) {
    var lhSrc = co.letterheadImage || co.letterhead;
    return `
      <div style="margin-bottom:18px;text-align:center;border-bottom:2px solid #1e3a8a;padding-bottom:10px">
        <img src="${lhSrc}" style="width:100%;max-height:140px;object-fit:contain" alt="${co.name} Official Letterhead"/>
      </div>`;
  }

  var logoHtml = co.logo
    ? '<img src="' + co.logo + '" style="max-height:65px;max-width:140px;object-fit:contain"/>'
    : '<div style="font-size:32px">🏢</div>';

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #1e3a8a;padding-bottom:14px;margin-bottom:20px;gap:20px">
      <div style="flex-shrink:0">
        ${logoHtml}
      </div>
      <div style="flex:1;text-align:right">
        <div style="font-size:18px;font-weight:800;color:#0f172a;letter-spacing:-0.3px;text-transform:uppercase;line-height:1.2">${co.name}</div>
        ${co.tradename ? '<div style="font-size:11px;font-weight:600;color:#475569;margin-top:1px">(' + co.tradename + ')</div>' : ''}
        <div style="font-size:10px;color:#334155;margin-top:4px;line-height:1.5">
          ${co.address || co.addr || ''}
        </div>
        <div style="font-size:9.5px;color:#475569;margin-top:3px;display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap">
          ${co.email ? '<span>✉ ' + co.email + '</span>' : ''}
          ${co.phone ? '<span>📞 ' + co.phone + '</span>' : ''}
          ${co.web ? '<span>🌐 ' + co.web + '</span>' : ''}
        </div>
        <div style="font-size:9.5px;color:#0f172a;margin-top:3px;display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;font-family:monospace;font-weight:600">
          ${co.gst ? '<span>GSTIN: ' + co.gst + '</span>' : ''}
          ${co.pan ? '<span>PAN: ' + co.pan + '</span>' : ''}
          ${co.cin ? '<span>CIN: ' + co.cin + '</span>' : ''}
        </div>
      </div>
    </div>`;
}

function generateCompanyLetterheadFooter(co) {
  if (!co) co = getActiveOrFirstCompany();
  var bList = co.bankAccounts && co.bankAccounts.length ? co.bankAccounts : ((co.bankName || co.bankAccNo) ? [{ bankName: co.bankName, bankAccNo: co.bankAccNo, bankIfsc: co.bankIfsc, bankBranch: co.bankBranch, isPrimary: true }] : []);
  var bankStr = '';
  if (bList.length === 1) {
    var b = bList[0];
    bankStr = '<strong>Bank Details:</strong> ' + (b.bankName||'Bank') + ' | A/C: <span style="font-family:monospace">' + (b.bankAccNo||'—') + '</span> | IFSC: <span style="font-family:monospace">' + (b.bankIfsc||'—') + '</span>' + (b.bankBranch ? ' | Branch: ' + b.bankBranch : '');
  } else if (bList.length > 1) {
    bankStr = '<strong>Bank Accounts:</strong> ' + bList.map(function(b){
      return (b.bankName||'Bank') + ' (A/C: <span style="font-family:monospace">' + (b.bankAccNo||'—') + '</span>, IFSC: <span style="font-family:monospace">' + (b.bankIfsc||'—') + '</span>)';
    }).join(' | ');
  } else {
    bankStr = 'Official Fleet Maritime Correspondence';
  }

  return `
    <div style="margin-top:36px;border-top:1.5px solid #cbd5e1;padding-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:9px;color:#64748b;line-height:1.5">
      <div style="max-width:75%">
        ${bankStr}
      </div>
      <div style="text-align:right;flex-shrink:0">
      </div>
    </div>`;
}


/* ── 1. IMO CREW LIST ON LETTERHEAD ────────────────────────── */

function openPrintCrewListModal(vesselId) {
  openModal('m-print-crewlist');

  // Fill company options
  var coSel = document.getElementById('pcl-company');
  if (coSel) {
    var companies = DB.companies || [];
    var activeCo = getActiveOrFirstCompany();
    coSel.innerHTML = companies.map(function(c) {
      return '<option value="' + c.id + '"' + (c.id === activeCo.id ? ' selected' : '') + '>' + c.name + '</option>';
    }).join('');
    if (!companies.length) {
      coSel.innerHTML = '<option value="default">SAARVIN / ACE MARINE (Default)</option>';
    }
  }

  // Fill vessel options
  var vSel = document.getElementById('pcl-vessel');
  if (vSel) {
    var vessels = DB.vessels || [];
    var opts = '<option value="all">— All Active Fleet Crew (' + (DB.crew||[]).length + ' Nos) —</option>';
    vessels.forEach(function(v) {
      var vCrew = (DB.crew||[]).filter(function(cr){ return cr.vessel === v.id || cr.vessel === v.name; }).length;
      opts += '<option value="' + v.id + '"' + (vesselId === v.id ? ' selected' : '') + '>' + v.name + ' (' + vCrew + ' crew)</option>';
    });
    vSel.innerHTML = opts;
  }

  // Pre-fill date & defaults
  var dInp = document.getElementById('pcl-date');
  if (dInp) dInp.value = today();

  var portInp = document.getElementById('pcl-port');
  if (portInp && !portInp.value) portInp.value = 'Sikka Port / Bedi Marine Terminal';

  var destInp = document.getElementById('pcl-dest');
  if (destInp && !destInp.value) destInp.value = 'Coastal / Port Limits';

  var voyInp = document.getElementById('pcl-voyage');
  if (voyInp && !voyInp.value) voyInp.value = 'VOY-' + new Date().getFullYear() + '/' + String(new Date().getMonth()+1).padStart(2,'0');

  var mastInp = document.getElementById('pcl-master');
  if (mastInp && !mastInp.value) {
    var masterCrew = (DB.crew||[]).find(function(c){ return (c.role||'').toLowerCase().includes('master'); });
    mastInp.value = masterCrew ? masterCrew.name : 'Master in Command';
  }

  renderCrewListLetterheadPreview();
}

function renderCrewListLetterheadPreview() {
  var container = document.getElementById('pcl-preview-container');
  if (!container) return;

  var coId = val('pcl-company');
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; }) || getActiveOrFirstCompany();
  var vesselId = val('pcl-vessel');
  var docDate = val('pcl-date') || today();
  var port = val('pcl-port') || 'Port Limits';
  var dest = val('pcl-dest') || 'Sea / Coastal';
  var voyage = val('pcl-voyage') || '—';
  var masterName = val('pcl-master') || 'Master on Duty';

  // Filter Crew
  var crewList = (DB.crew || []).slice();
  var vesselName = 'ALL FLEET VESSELS';
  var vObj = null;
  if (vesselId && vesselId !== 'all') {
    vObj = (DB.vessels||[]).find(function(v){ return v.id === vesselId || v.name === vesselId; });
    if (vObj) {
      vesselName = vObj.name;
      crewList = crewList.filter(function(c){ return c.vessel === vObj.id || c.vessel === vObj.name; });
    }
  }

  var headerHtml = generateCompanyLetterheadHeader(co);
  var footerHtml = generateCompanyLetterheadFooter(co);

  var rowsHtml = '';
  if (!crewList.length) {
    rowsHtml = '<tr><td colspan="8" style="padding:14px;text-align:center;color:#6b7280;font-style:italic">No crew members assigned to this vessel yet.</td></tr>';
  } else {
    crewList.forEach(function(c, i) {
      rowsHtml += `
        <tr style="border-bottom:1px solid #e5e7eb;font-size:10px;color:#1e293b">
          <td style="padding:7px 8px;text-align:center;font-weight:600">${i+1}</td>
          <td style="padding:7px 8px;font-weight:700;color:#0f172a">${c.name}</td>
          <td style="padding:7px 8px;font-weight:600;color:#1e40af">${c.role || '—'}</td>
          <td style="padding:7px 8px">Indian</td>
          <td style="padding:7px 8px;font-family:monospace">${c.cdc || c.crewno || '—'}</td>
          <td style="padding:7px 8px;font-family:monospace">${c.indos || '—'}</td>
          <td style="padding:7px 8px;white-space:nowrap">${c.son ? fmtDate(c.son) : 'Active'}</td>
          <td style="padding:7px 8px">${c.station || (vObj ? vObj.name : (c.vessel || '—'))}</td>
        </tr>`;
    });
  }

  container.innerHTML = `
    ${headerHtml}
    
    <div style="text-align:center;margin-bottom:16px">
      <div style="font-size:15px;font-weight:800;color:#0f172a;letter-spacing:0.5px;text-transform:uppercase">IMO FAL FORM 5 — CREW LIST / CREW MANIFEST</div>
      <div style="font-size:10.5px;color:#475569;margin-top:2px">Issued in accordance with the Convention on Facilitation of International Maritime Traffic</div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px 14px;margin-bottom:14px;font-size:10.5px;color:#334155">
      <div><strong>Vessel Name:</strong> <span style="font-weight:700;color:#0f172a">${vesselName}</span></div>
      <div><strong>Flag / Port of Registry:</strong> Indian / Bedi</div>
      <div><strong>Date of Issue:</strong> ${fmtDate(docDate)}</div>
      <div><strong>Port of Departure:</strong> ${port}</div>
      <div><strong>Port of Arrival:</strong> ${dest}</div>
      <div><strong>Voyage / Ref No:</strong> ${voyage}</div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;border:1px solid #cbd5e1">
      <thead>
        <tr style="background:#0f172a;color:#ffffff;font-size:9.5px;text-transform:uppercase;letter-spacing:0.3px;text-align:left">
          <th style="padding:7px 8px;text-align:center;width:30px">#</th>
          <th style="padding:7px 8px">Full Name of Seafarer</th>
          <th style="padding:7px 8px">Rank / Rating</th>
          <th style="padding:7px 8px">Nationality</th>
          <th style="padding:7px 8px">CDC / Passport No.</th>
          <th style="padding:7px 8px">INDOS No.</th>
          <th style="padding:7px 8px">Sign-On Date</th>
          <th style="padding:7px 8px">Port / Remarks</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:32px;padding:0 10px">
      <div style="text-align:center;width:200px">
        <div style="height:45px;border-bottom:1.5px dashed #64748b;margin-bottom:6px"></div>
        <div style="font-size:10px;font-weight:700;color:#0f172a">Vessel / Company Seal</div>
        <div style="font-size:9px;color:#64748b">Stamp &amp; Verification</div>
      </div>
      <div style="text-align:center;width:240px">
        <div style="height:45px;border-bottom:1.5px dashed #64748b;margin-bottom:6px;display:flex;align-items:flex-end;justify-content:center;font-size:11px;font-weight:600;color:#1e40af">
          ${masterName}
        </div>
        <div style="font-size:10px;font-weight:700;color:#0f172a">Master / Authorized Signatory</div>
        <div style="font-size:9px;color:#64748b">Master in Command (${vesselName})</div>
      </div>
    </div>

    ${footerHtml}
  `;
}

function printCrewListOnLetterhead() {
  var container = document.getElementById('pcl-preview-container');
  if (!container) return;
  var w = window.open('', '_blank', 'width=900,height=800');
  w.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>IMO Crew List on Letterhead</title>
      <style>
        @page { size: A4 portrait; margin: 12mm 15mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #fff; color: #111827; margin: 0; padding: 10px; }
        table { width: 100%; border-collapse: collapse; page-break-inside: auto; }
        tr { page-break-inside: avoid; page-break-after: auto; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      ${container.innerHTML}
      <script>window.onload = function(){ window.print(); };<\/script>
    </body>
    </html>
  `);
  w.document.close();
  toast('Opening print dialog for IMO Crew List...');
}

function copyCrewListText() {
  var vesselId = val('pcl-vessel');
  var crewList = (DB.crew || []).slice();
  if (vesselId && vesselId !== 'all') {
    crewList = crewList.filter(function(c){ return c.vessel === vesselId; });
  }
  var text = "🚢 IMO CREW LIST — " + val('pcl-port') + " (" + fmtDate(val('pcl-date')) + ")\n";
  crewList.forEach(function(c, i) {
    text += (i+1) + ". " + c.name + " (" + (c.role||'Crew') + ") | CDC: " + (c.cdc||'—') + " | INDOS: " + (c.indos||'—') + "\n";
  });
  navigator.clipboard.writeText(text).then(function(){
    toast('Crew List text copied to clipboard!');
  });
}


/* ── 2. UNIVERSAL OFFICIAL MARITIME LETTER CREATOR ─────────── */

function openOfficialLetterModal(templateType, targetId) {
  openModal('m-official-letter');

  // Fill company select
  var coSel = document.getElementById('pol-company');
  if (coSel) {
    var companies = DB.companies || [];
    var activeCo = getActiveOrFirstCompany();
    coSel.innerHTML = companies.map(function(c) {
      return '<option value="' + c.id + '"' + (c.id === activeCo.id ? ' selected' : '') + '>' + c.name + '</option>';
    }).join('');
    if (!companies.length) {
      coSel.innerHTML = '<option value="default">SAARVIN / ACE MARINE (Default)</option>';
    }
  }

  // Fill crew select
  var crSel = document.getElementById('pol-crew');
  if (crSel) {
    var crew = DB.crew || [];
    var opts = '<option value="">— Select Crew Member (Optional) —</option>';
    crew.forEach(function(c) {
      opts += '<option value="' + c.id + '"' + (targetId === c.id ? ' selected' : '') + '>' + c.name + ' (' + (c.role||'Crew') + ' - ' + (c.vessel||'No Vessel') + ')</option>';
    });
    crSel.innerHTML = opts;
  }

  // Fill vessel select
  var vSel = document.getElementById('pol-vessel');
  if (vSel) {
    var vessels = DB.vessels || [];
    var vOpts = '<option value="">— Select Vessel (Optional) —</option>';
    vessels.forEach(function(v) {
      vOpts += '<option value="' + v.id + '"' + (targetId === v.id ? ' selected' : '') + '>' + v.name + ' (' + (v.bhp||'') + ' BHP)</option>';
    });
    vSel.innerHTML = vOpts;
  }

  // Template select
  var tplSel = document.getElementById('pol-template');
  if (tplSel) tplSel.value = templateType || 'custom';

  var dInp = document.getElementById('pol-date');
  if (dInp) dInp.value = today();

  var refInp = document.getElementById('pol-refno');
  if (refInp && !refInp.value) {
    refInp.value = 'REF/TW/' + new Date().getFullYear() + '/' + String(Math.floor(1000 + Math.random() * 9000));
  }

  applyOfficialLetterTemplate(templateType || 'custom');
}

function applyOfficialLetterTemplate(tplKey) {
  var subjEl = document.getElementById('pol-subject');
  var recipEl = document.getElementById('pol-recipient');
  var bodyEl = document.getElementById('pol-body');
  var signEl = document.getElementById('pol-signatory');

  var co = getActiveOrFirstCompany();
  if (signEl && !signEl.value) {
    signEl.value = 'For ' + co.name + '\nAuthorized Signatory / Operations Manager';
  }

  if (tplKey === 'crew_sea_time') {
    if (recipEl) recipEl.value = 'TO WHOMSOEVER IT MAY CONCERN / THE MERCANTILE MARINE DEPARTMENT (MMD)';
    if (subjEl) subjEl.value = 'SEA SERVICE & SEA TIME EXPERIENCE CERTIFICATE';
    if (bodyEl) {
      bodyEl.value = 
`This is to certify that Mr. [CREW_NAME], holding CDC No. [CDC_NO] and INDOS No. [INDOS_NO], has served on board our registered Tug Boat / Vessel "[VESSEL_NAME]" in the capacity of [RANK].

Period of Sea Service: From [SIGN_ON_DATE] to [CURRENT_DATE].
Area of Operation: Coastal Waters of India / Port Limits (Sikka / Bedi / Kandla).
Vessel Particulars: BHP: 1200 | Gross Tonnage: 145 GT | Propulsion: Twin Screw Marine Diesel.

During his tenure of service on board, his conduct, sober habits, and professional performance of navigational and engine watchkeeping duties were found to be exemplary and of the highest order.

We wish him all success in his future maritime endeavors.`;
    }
  } else if (tplKey === 'port_clearance') {
    if (recipEl) recipEl.value = 'The Port Officer / Deputy Conservator, Gujarat Maritime Board (GMB)';
    if (subjEl) subjEl.value = 'REQUEST FOR PORT ENTRY, CLEARANCE & BERTHING PERMISSION';
    if (bodyEl) {
      bodyEl.value = 
`We hereby request your esteemed authority to grant Port Clearance & Berthing Permission for our vessel "[VESSEL_NAME]" arriving at Sikka / Bedi Port on [CURRENT_DATE].

Vessel Details:
• Vessel Name: [VESSEL_NAME]
• Master in Command: [MASTER_NAME]
• Purpose of Call: Bunker Supply / Cargo Towing / Pilotage Operations
• Total Crew on Board: [CREW_COUNT] Nos. (IMO Crew List attached)

All statutory certificates, insurance covers, and trading licenses are valid and in full compliance with Directorate General of Shipping regulations.`;
    }
  } else if (tplKey === 'noc_signoff') {
    if (recipEl) recipEl.value = 'The Immigration Officer & Mercantile Marine Department';
    if (subjEl) subjEl.value = 'NO OBJECTION CERTIFICATE (NOC) FOR CREW SIGN-OFF';
    if (bodyEl) {
      bodyEl.value = 
`This is to confirm that the management of [COMPANY_NAME] has NO OBJECTION to the routine sign-off of Mr. [CREW_NAME] (Rank: [RANK], CDC: [CDC_NO]) from the vessel "[VESSEL_NAME]" at this port on [CURRENT_DATE].

All contractual dues, wages, and travel arrangements have been settled in full compliance with the Maritime Labour Convention (MLC 2006).`;
    }
  } else if (tplKey === 'bunker_auth') {
    if (recipEl) recipEl.value = 'The Bunker Supplier / Terminal In-Charge';
    if (subjEl) subjEl.value = 'AUTHORIZATION FOR BUNKER DELIVERY & FUEL TRANSFER';
    if (bodyEl) {
      bodyEl.value = 
`We hereby authorize our vessel "[VESSEL_NAME]" and her Master / Chief Engineer to receive High Speed Diesel (HSD) bunkers as per the details below:

• Quantity: [BUNKER_QTY] KL / Metric Tons
• Location: Sikka Anchorage / Bedi Inner Harbor
• Date of Bunker: [CURRENT_DATE]

The Chief Engineer is authorized to inspect sampling seals, verify BDN figures, and endorse delivery receipts on behalf of the company.`;
    }
  } else if (tplKey === 'vessel_charter') {
    if (recipEl) recipEl.value = 'The Charterer / Port Terminal Operator';
    if (subjEl) subjEl.value = 'CONFIRMATION OF VESSEL AVAILABILITY & CHARTER PARTICULARS';
    if (bodyEl) {
      bodyEl.value = 
`We are pleased to confirm the commercial availability of our Tug Boat "[VESSEL_NAME]" for your proposed coastal towage and marine assistance operations.

Vessel Summary:
• Bollard Pull: 16 Tons
• Main Engine: 1200 BHP Twin Cummins
• Registry & Class: Indian Flag / IRS Class Certified

The vessel is currently stationed at Sikka Port in full operational readiness with crew on board.`;
    }
  } else {
    if (recipEl && !recipEl.value) recipEl.value = 'To Whomsoever It May Concern';
    if (subjEl && !subjEl.value) subjEl.value = 'OFFICIAL MARITIME OPERATIONS MEMORANDUM';
    if (bodyEl && !bodyEl.value) {
      bodyEl.value = `This is an official communication issued by the operations management of [COMPANY_NAME].\n\nPlease enter the details of the communication here...`;
    }
  }

  // Populate selected crew/vessel if already selected
  var crewId = val('pol-crew');
  if (crewId) populateLetterCrewData(crewId);
  var vId = val('pol-vessel');
  if (vId) populateLetterVesselData(vId);

  renderOfficialLetterPreview();
}

function populateLetterCrewData(crewId) {
  if (!crewId) return;
  var c = (DB.crew||[]).find(function(x){ return x.id === crewId; });
  if (!c) return;

  var bodyEl = document.getElementById('pol-body');
  if (bodyEl) {
    var text = bodyEl.value;
    text = text.replace(/\[CREW_NAME\]/g, c.name);
    text = text.replace(/\[CDC_NO\]/g, c.cdc || c.crewno || '—');
    text = text.replace(/\[INDOS_NO\]/g, c.indos || '—');
    text = text.replace(/\[RANK\]/g, c.role || 'Crew');
    text = text.replace(/\[SIGN_ON_DATE\]/g, c.son ? fmtDate(c.son) : 'Commencement of charter');
    bodyEl.value = text;
  }
  if (c.vessel) {
    var vSel = document.getElementById('pol-vessel');
    if (vSel) {
      var vMatch = (DB.vessels||[]).find(function(v){ return v.id === c.vessel || v.name === c.vessel; });
      if (vMatch) { vSel.value = vMatch.id; populateLetterVesselData(vMatch.id); }
    }
  }
  renderOfficialLetterPreview();
}

function populateLetterVesselData(vesselId) {
  if (!vesselId) return;
  var v = (DB.vessels||[]).find(function(x){ return x.id === vesselId || x.name === vesselId; });
  if (!v) return;

  var bodyEl = document.getElementById('pol-body');
  if (bodyEl) {
    var text = bodyEl.value;
    text = text.replace(/\[VESSEL_NAME\]/g, v.name);
    text = text.replace(/\[BHP\]/g, v.bhp || '1200');
    var vCrew = (DB.crew||[]).filter(function(cr){ return cr.vessel === v.id || cr.vessel === v.name; });
    text = text.replace(/\[CREW_COUNT\]/g, String(vCrew.length || 6));
    var mast = vCrew.find(function(cr){ return (cr.role||'').toLowerCase().includes('master'); });
    text = text.replace(/\[MASTER_NAME\]/g, mast ? mast.name : 'Capt. Rahim');
    bodyEl.value = text;
  }
  renderOfficialLetterPreview();
}

function renderOfficialLetterPreview() {
  var container = document.getElementById('pol-preview-container');
  if (!container) return;

  var coId = val('pol-company');
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; }) || getActiveOrFirstCompany();
  var refNo = val('pol-refno') || 'REF/TW/2026/01';
  var docDate = val('pol-date') || today();
  var recipient = val('pol-recipient') || 'To Whomsoever It May Concern';
  var subject = val('pol-subject') || 'OFFICIAL MEMORANDUM';
  var rawBody = val('pol-body') || '';
  var signatory = val('pol-signatory') || ('For ' + co.name);

  // Replace remaining tags in preview
  var bodyHtml = rawBody
    .replace(/\[COMPANY_NAME\]/g, co.name)
    .replace(/\[CURRENT_DATE\]/g, fmtDate(docDate))
    .split('\n\n').map(function(para) {
      return '<p style="margin:0 0 12px 0;line-height:1.7;text-align:justify">' + para.replace(/\n/g, '<br/>') + '</p>';
    }).join('');

  var headerHtml = generateCompanyLetterheadHeader(co);
  var footerHtml = generateCompanyLetterheadFooter(co);

  container.innerHTML = `
    ${headerHtml}

    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px;font-size:11px;color:#334155">
      <div><strong>Ref No:</strong> <span style="font-family:monospace;font-weight:600;color:#0f172a">${refNo}</span></div>
      <div><strong>Date:</strong> <span style="font-weight:600;color:#0f172a">${fmtDate(docDate)}</span></div>
    </div>

    <div style="margin-bottom:16px;font-size:11.5px;color:#0f172a;line-height:1.5">
      <div style="font-weight:700;color:#64748b;font-size:10px;text-transform:uppercase;margin-bottom:2px">To,</div>
      <div style="font-weight:700;font-size:12px">${recipient.replace(/\n/g, '<br/>')}</div>
    </div>

    <div style="margin-bottom:18px;background:#f1f5f9;border-left:3.5px solid #1e3a8a;padding:8px 12px;border-radius:0 6px 6px 0">
      <div style="font-size:11.5px;font-weight:800;color:#0f172a;letter-spacing:0.2px">
        SUBJECT: ${subject.toUpperCase()}
      </div>
    </div>

    <div style="font-size:11px;color:#1e293b;line-height:1.7;margin-bottom:32px">
      ${bodyHtml}
    </div>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px;padding:0 10px">
      <div style="text-align:center;width:180px">
        <div style="height:50px;border-bottom:1.5px dashed #cbd5e1;margin-bottom:6px;display:flex;align-items:center;justify-content:center">
          ${(co.stampImage || co.stamp) ? '<img src="' + (co.stampImage || co.stamp) + '" style="max-height:48px;max-width:140px;object-fit:contain" alt="Seal"/>' : ''}
        </div>
        <div style="font-size:9.5px;font-weight:700;color:#0f172a">Official Company Seal</div>
      </div>
      <div style="text-align:center;width:240px">
        <div style="height:50px;border-bottom:1.5px dashed #cbd5e1;margin-bottom:6px"></div>
        <div style="font-size:10.5px;font-weight:700;color:#0f172a">${signatory.replace(/\n/g, '<br/>')}</div>
      </div>
    </div>

    ${footerHtml}
  `;
}

function printOfficialLetter() {
  var container = document.getElementById('pol-preview-container');
  if (!container) return;
  var w = window.open('', '_blank', 'width=900,height=800');
  w.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Official Maritime Letter on Letterhead</title>
      <style>
        @page { size: A4 portrait; margin: 15mm 18mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #fff; color: #111827; margin: 0; padding: 15px; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      ${container.innerHTML}
      <script>window.onload = function(){ window.print(); };<\/script>
    </body>
    </html>
  `);
  w.document.close();
  toast('Opening print dialog for Official Letterhead document...');
}

function copyOfficialLetterText() {
  var text = "📄 " + val('pol-subject') + "\nRef: " + val('pol-refno') + " | Date: " + fmtDate(val('pol-date')) + "\n\nTo: " + val('pol-recipient') + "\n\n" + val('pol-body') + "\n\n" + val('pol-signatory');
  navigator.clipboard.writeText(text).then(function(){
    toast('Letter text copied to clipboard!');
  });
}


/* ── COMPANY VAULT FUNCTIONS ───────────────────────────────── */
function openCompanyVault(coId) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; });
  if (!co) return;

  // Access check
  var isMasterOrAdmin = CU && (CU.role === 'master' || CU.role === 'admin');
  var staffGranted = CU && CU.role === 'staff' &&
    ((DB.companyVaultAccess||{})[coId]||[]).indexOf(CU.id||CU.username) !== -1;
  if (!isMasterOrAdmin && !staffGranted) {
    toast('Document access restricted — contact Admin', 'var(--err)'); return;
  }

  // Log access
  DB.companyVaultLog = DB.companyVaultLog || [];
  DB.companyVaultLog.push({ coId:coId, coName:co.name, by:CU.name, role:CU.role, action:'viewed vault', ts:new Date().toLocaleString('en-IN') });
  saveDB();

  var mdocs = co.mandatoryDocs || {};
  var extraDocs = co.docs || [];

  var html = '<div style="padding:20px">';
  html += '<div style="font-size:13px;font-weight:700;color:var(--t1);margin-bottom:2px">📂 ' + co.name + '</div>';
  html += '<div style="display:flex;gap:6px;margin-bottom:4px;flex-wrap:wrap">';
  if (co.tag && !/^(Our company|Sister Company|Parent Company|Own Enterprise)$/.test(co.tag)) html += '<span style="background:var(--accent-dim);color:var(--accent);padding:1px 7px;border-radius:10px;font-size:9px;font-weight:600">' + co.tag + '</span>';
  if (co.entity) html += '<span style="background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;padding:1px 7px;border-radius:10px;font-size:9px;font-weight:600">' + co.entity + '</span>';
  html += '</div>';
  html += '<div style="font-size:9px;color:var(--t3);margin-bottom:16px">Access logged · Viewed by ' + CU.name + ' at ' + new Date().toLocaleString('en-IN') + '</div>';

  if (isMasterOrAdmin) {
    html += '<div style="margin-bottom:12px;padding:10px 12px;background:#e7f3ff;border-radius:8px;font-size:10px;color:#1877f2">Upload or replace documents via <strong>Edit Company</strong>.</div>';
  }

  // MANDATORY DOCS SECTION
  html += '<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#dc2626;margin-bottom:8px;border-left:3px solid #dc2626;padding-left:8px">Mandatory Documents</div>';
  html += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:18px">';
  [
    { key:'gst',  label:'GST Certificate' },
    { key:'msme', label:'MSME Certificate' },
    { key:'pan',  label:'PAN Card' },
  ].forEach(function(d) {
    var doc = mdocs[d.key];
    if (doc && doc.data) {
      html += '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px;text-align:center">';
      html += '<div style="font-size:18px;margin-bottom:4px">' + (doc.type === 'application/pdf' ? '📄' : '🖼️') + '</div>';
      html += '<div style="font-size:10px;font-weight:700;color:#15803d;margin-bottom:2px">' + d.label + '</div>';
      html += '<div style="font-size:9px;color:var(--t3);margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + doc.name + '</div>';
      html += '<button class="btn btn-outline btn-sm" style="font-size:9px;width:100%" onclick="triggerDownloadMandatoryDoc(\'' + coId + '\',\'' + d.key + '\')">⬇ Download</button>';
      html += '</div>';
    } else {
      html += '<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:10px;text-align:center">';
      html += '<div style="font-size:18px;margin-bottom:4px">❌</div>';
      html += '<div style="font-size:10px;font-weight:700;color:#dc2626;margin-bottom:2px">' + d.label + '</div>';
      html += '<div style="font-size:9px;color:#dc2626">Not uploaded</div>';
      html += '</div>';
    }
  });
  html += '</div>';

  // EXTRA DOCS
  if (extraDocs.length) {
    html += '<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--accent);margin-bottom:8px;border-left:3px solid var(--accent);padding-left:8px">Additional Documents (' + extraDocs.length + ')</div>';
    extraDocs.forEach(function(d) {
      html += '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--s3);border:1px solid var(--b2);border-radius:6px;margin-bottom:6px">';
      html += '<div><div style="font-size:11px;font-weight:600;color:var(--t1)">📎 ' + d.title + '</div><div style="font-size:9px;color:var(--t3)">' + d.name + '</div></div>';
      if (d.data) html += '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="triggerDownloadVaultDoc(\'' + d.id + '\',\'' + coId + '\')">⬇ Download</button>';
      html += '</div>';
    });
  } else {
    html += '<div style="font-size:11px;color:var(--t3);padding:10px;background:var(--s3);border-radius:6px">No additional documents uploaded yet.</div>';
  }
  html += '</div>';

  var m = document.createElement('div');
  m.className = 'overlay on';
  m.innerHTML = '<div class="modal modal-wide" style="max-width:640px;max-height:90vh;overflow-y:auto">' +
    '<div class="modal-hdr"><div class="modal-title">Company Document Vault</div>' +
    '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>' + html + '</div>';
  document.body.appendChild(m);
}
function triggerDownloadMandatoryDoc(coId, type) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; });
  if (!co || !co.mandatoryDocs || !co.mandatoryDocs[type] || !co.mandatoryDocs[type].data) {
    toast('File not found', 'var(--warn)'); return;
  }
  var doc = co.mandatoryDocs[type];
  var a = document.createElement('a'); a.href = doc.data; a.download = doc.name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  var label = {gst:'GST Certificate', msme:'MSME Certificate', pan:'PAN Card'}[type] || type;
  toast('Downloading: ' + label);
  DB.companyVaultLog = DB.companyVaultLog || [];
  DB.companyVaultLog.push({ coId:coId, docType:type, by:CU.name, action:'downloaded ' + label, ts:new Date().toLocaleString('en-IN') });
  saveDB();
}

function triggerDownloadVaultDoc(docId, coId) {
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; });
  if (!co) return;
  var d = (co.docs||[]).find(function(x){ return x.id === docId; });
  if (!d || !d.data) { toast('No file data stored', 'var(--warn)'); return; }
  var a = document.createElement('a'); a.href = d.data; a.download = d.name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  toast('Downloading: ' + d.name);
  DB.companyVaultLog = DB.companyVaultLog || [];
  DB.companyVaultLog.push({ coId:coId, docId:docId, docName:d.name, by:CU.name, action:'downloaded', ts:new Date().toLocaleString('en-IN') });
  saveDB();
}

function manageVaultAccess(coId) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) { toast('Admin access required', 'var(--err)'); return; }
  var co = (DB.companies||[]).find(function(c){ return c.id === coId; });
  if (!co) return;
  DB.companyVaultAccess = DB.companyVaultAccess || {};
  var currentAccess = DB.companyVaultAccess[coId] || [];
  var allUsers = ADMINS.map(function(a){ return {id:a.id, name:a.name, role:'Admin'}; })
    .concat((DB.dynamicAdmins||[]).map(function(a){ return {id:a.id, name:a.name, role:'Admin'}; }))
    .concat((DB.users||[]).map(function(u){ return {id:u.id||u.username, name:u.name, role:'Staff'}; }));
  var html = '<div class="modal-hdr"><div class="modal-title">&#9881; Vault Access &mdash; ' + co.name + '</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">&#x2715;</button></div>';
  html += '<div style="padding:20px">';
  html += '<div style="font-size:11px;color:var(--t3);margin-bottom:12px">Grant or revoke per-user access to this company vault. Access is logged.</div>';
  allUsers.forEach(function(u) {
    var hasAcc = currentAccess.indexOf(u.id) !== -1;
    html += '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f0f2f5">';
    html += '<div><div style="font-size:12px;font-weight:600">' + u.name + '</div><div style="font-size:9px;color:var(--t3)">' + u.role + '</div></div>';
    html += '<button class="btn btn-sm ' + (hasAcc ? 'btn-danger' : 'btn-success') + '" onclick="toggleVaultAccess(\'' + coId + '\',\'' + u.id + '\',this)">' + (hasAcc ? 'Revoke' : 'Grant Access') + '</button>';
    html += '</div>';
  });
  var log = (DB.companyVaultLog||[]).filter(function(l){ return l.coId === coId; }).slice(-8).reverse();
  if (log.length) {
    html += '<div style="margin-top:14px;font-size:10px;font-weight:700;color:var(--t2);margin-bottom:6px">Recent Access Log</div>';
    log.forEach(function(l){ html += '<div style="font-size:9px;color:var(--t3);padding:2px 0">' + l.by + ' &mdash; ' + (l.action||'viewed') + ' &mdash; ' + l.ts + '</div>'; });
  }
  html += '</div>';
  var m = document.createElement('div');
  m.className = 'overlay on';
  m.innerHTML = '<div class="modal" style="max-width:480px">' + html + '</div>';
  document.body.appendChild(m);
}

function toggleVaultAccess(coId, userId, btn) {
  DB.companyVaultAccess = DB.companyVaultAccess || {};
  DB.companyVaultAccess[coId] = DB.companyVaultAccess[coId] || [];
  var arr = DB.companyVaultAccess[coId];
  var idx = arr.indexOf(userId);
  if (idx !== -1) {
    arr.splice(idx, 1);
    btn.textContent = 'Grant Access';
    btn.className = 'btn btn-sm btn-success';
    toast('Vault access revoked');
    DB.companyVaultLog = DB.companyVaultLog || [];
    DB.companyVaultLog.push({ coId:coId, userId:userId, by:CU.name, action:'revoked', ts:new Date().toLocaleString('en-IN') });
  } else {
    arr.push(userId);
    btn.textContent = 'Revoke';
    btn.className = 'btn btn-sm btn-danger';
    toast('Vault access granted');
    DB.companyVaultLog = DB.companyVaultLog || [];
    DB.companyVaultLog.push({ coId:coId, userId:userId, by:CU.name, action:'granted', ts:new Date().toLocaleString('en-IN') });
  }
  saveDB();
  renderCompanies();
}



/* ══════════════════════════════════════════════════════════════
   MULTI-BANK ACCOUNTS ENGINE FOR COMPANY PROFILES
══════════════════════════════════════════════════════════════ */
var _coBankRowCount = 0;

function addCompanyBankAccountRow(existingBank) {
  _coBankRowCount++;
  var n = _coBankRowCount;
  var list = document.getElementById('co-bank-accounts-list');
  if (!list) return;

  var b = existingBank || {};
  var isPrimary = b.isPrimary !== undefined ? b.isPrimary : (list.children.length === 0);

  var card = document.createElement('div');
  card.id = 'co-bank-row-' + n;
  card.className = 'co-bank-row-card';
  card.style.cssText = 'background:var(--s2, #f8fafc);border:1px solid var(--b2, #e2e8f0);border-radius:8px;padding:12px 14px;position:relative;display:flex;flex-direction:column;gap:8px';

  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px">
      <div style="font-size:11px;font-weight:700;color:var(--t1);display:flex;align-items:center;gap:6px">
        <span>🏦 Bank Account #${n}</span>
        <label style="font-size:10px;font-weight:600;color:var(--accent);display:flex;align-items:center;gap:4px;cursor:pointer;margin-left:8px">
          <input type="radio" name="co-primary-bank" value="${n}" ${isPrimary ? 'checked' : ''} style="accent-color:var(--accent);cursor:pointer"/>
          ⭐ Primary / Default Bank
        </label>
      </div>
      <button type="button" onclick="removeCompanyBankAccountRow(${n})" style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:3px 7px;cursor:pointer;color:#dc2626;font-size:11px" title="Remove Bank Account">✕ Remove</button>
    </div>
    <div class="fr2">
      <div class="fg">
        <label class="fl">Bank Name &amp; Account Type <span class="req">*</span></label>
        <input class="fi" id="co-bank-name-${n}" placeholder="e.g. HDFC Bank (Current A/C)" value="${esc(b.bankName || b.bank || '')}"/>
      </div>
      <div class="fg">
        <label class="fl">Account Holder Name</label>
        <input class="fi" id="co-bank-accname-${n}" placeholder="e.g. ACE Marine Private Limited" value="${esc(b.bankAccName || b.holder || b.accHolder || '')}"/>
      </div>
    </div>
    <div class="fr2">
      <div class="fg">
        <label class="fl">Account Number <span class="req">*</span></label>
        <input class="fi" id="co-bank-accno-${n}" placeholder="e.g. 50200012345678" value="${esc(b.bankAccNo || b.acc || b.accNo || '')}" style="font-family:var(--fm, monospace)"/>
      </div>
      <div class="fg">
        <label class="fl">IFSC Code <span class="req">*</span></label>
        <input class="fi" id="co-bank-ifsc-${n}" placeholder="e.g. HDFC0000123" value="${esc(b.bankIfsc || b.ifsc || '')}" style="text-transform:uppercase;font-family:var(--fm, monospace)"/>
      </div>
    </div>
    <div class="fr2">
      <div class="fg">
        <label class="fl">Branch &amp; City</label>
        <input class="fi" id="co-bank-branch-${n}" placeholder="e.g. Jamnagar Main Branch, Gujarat" value="${esc(b.bankBranch || b.branch || '')}"/>
      </div>
      <div class="fg">
        <label class="fl">UPI ID / Payment QR VPA</label>
        <input class="fi" id="co-bank-upi-${n}" placeholder="e.g. acemarine@hdfcbank" value="${esc(b.bankUpi || b.upi || '')}"/>
      </div>
    </div>
  `;
  list.appendChild(card);
}

function removeCompanyBankAccountRow(n) {
  var row = document.getElementById('co-bank-row-' + n);
  if (!row) return;
  var list = document.getElementById('co-bank-accounts-list');
  if (list && list.children.length <= 1) {
    toast('At least one bank account row should be maintained', 'var(--warn)');
    return;
  }
  row.remove();
  // Ensure at least one primary is checked
  var primaries = document.querySelectorAll('input[name="co-primary-bank"]');
  var hasChecked = Array.prototype.some.call(primaries, function(r){ return r.checked; });
  if (!hasChecked && primaries.length > 0) primaries[0].checked = true;
}

function collectCompanyBankAccounts() {
  var list = document.getElementById('co-bank-accounts-list');
  if (!list) return [];
  var rows = list.querySelectorAll('.co-bank-row-card');
  var accounts = [];

  rows.forEach(function(row) {
    var idNum = row.id.replace('co-bank-row-', '');
    var nameEl = document.getElementById('co-bank-name-' + idNum);
    var accnameEl = document.getElementById('co-bank-accname-' + idNum);
    var accnoEl = document.getElementById('co-bank-accno-' + idNum);
    var ifscEl = document.getElementById('co-bank-ifsc-' + idNum);
    var branchEl = document.getElementById('co-bank-branch-' + idNum);
    var upiEl = document.getElementById('co-bank-upi-' + idNum);
    var radioEl = row.querySelector('input[name="co-primary-bank"]');

    var bName = nameEl ? nameEl.value.trim() : '';
    var bAccNo = accnoEl ? accnoEl.value.trim() : '';

    if (bName || bAccNo) {
      accounts.push({
        id: 'bank_' + idNum + '_' + Date.now(),
        bankName: bName,
        bankAccName: accnameEl ? accnameEl.value.trim() : '',
        bankAccNo: bAccNo,
        bankIfsc: ifscEl ? ifscEl.value.trim().toUpperCase() : '',
        bankBranch: branchEl ? branchEl.value.trim() : '',
        bankUpi: upiEl ? upiEl.value.trim() : '',
        isPrimary: !!(radioEl && radioEl.checked)
      });
    }
  });

  if (accounts.length > 0 && !accounts.some(function(a){ return a.isPrimary; })) {
    accounts[0].isPrimary = true;
  }
  return accounts;
}



function previewCoLetterhead(inp) {
  if (!inp.files || !inp.files[0]) return;
  var file = inp.files[0];
  var reader = new FileReader();
  reader.onload = function(e) {
    var modal = document.getElementById('m-company') || document;
    var dataEl = modal.querySelector('#co-letterhead-data') || document.getElementById('co-letterhead-data');
    if (dataEl) dataEl.value = e.target.result;
    var prev = modal.querySelector('#co-letterhead-preview') || document.getElementById('co-letterhead-preview');
    var img = modal.querySelector('#co-letterhead-img') || document.getElementById('co-letterhead-img');
    var canvas = modal.querySelector('#co-letterhead-canvas') || document.getElementById('co-letterhead-canvas');
    var clearBtn = modal.querySelector('#co-letterhead-clear-btn') || document.getElementById('co-letterhead-clear-btn');
    var isPdf = (file.type === 'application/pdf') || (e.target.result && e.target.result.startsWith('data:application/pdf'));
    if (isPdf) {
      if (img) img.style.display = 'none';
      if (canvas) {
        canvas.style.display = 'inline-block';
        renderPdfToCanvasElement(e.target.result, canvas, 0.8);
      }
    } else {
      if (canvas) canvas.style.display = 'none';
      if (img) {
        img.style.display = 'inline-block';
        img.src = e.target.result;
      }
    }
    if (prev) prev.style.display = 'block';
    if (clearBtn) clearBtn.style.display = 'block';
    toast('Official company letterhead attached ✓');
  };
  reader.readAsDataURL(file);
}

function clearCompanyLetterhead() {
  var modal = document.getElementById('m-company') || document;
  var fileEl = modal.querySelector('#co-letterhead-file') || document.getElementById('co-letterhead-file');
  var dataEl = modal.querySelector('#co-letterhead-data') || document.getElementById('co-letterhead-data');
  var prev = modal.querySelector('#co-letterhead-preview') || document.getElementById('co-letterhead-preview');
  var img = modal.querySelector('#co-letterhead-img') || document.getElementById('co-letterhead-img');
  var canvas = modal.querySelector('#co-letterhead-canvas') || document.getElementById('co-letterhead-canvas');
  var clearBtn = modal.querySelector('#co-letterhead-clear-btn') || document.getElementById('co-letterhead-clear-btn');
  if (fileEl) fileEl.value = '';
  if (dataEl) dataEl.value = '';
  if (img) { img.src = ''; img.style.display = 'none'; }
  if (canvas) { canvas.style.display = 'none'; }
  if (prev) prev.style.display = 'none';
  if (clearBtn) clearBtn.style.display = 'none';
  toast('Company letterhead graphic cleared');
}

function previewCoStamp(inp) {
  if (!inp.files || !inp.files[0]) return;
  var file = inp.files[0];
  var reader = new FileReader();
  reader.onload = function(e) {
    var modal = document.getElementById('m-company') || document;
    var dataEl = modal.querySelector('#co-stamp-data') || document.getElementById('co-stamp-data');
    if (dataEl) dataEl.value = e.target.result;
    var prev = modal.querySelector('#co-stamp-preview') || document.getElementById('co-stamp-preview');
    if (prev) prev.innerHTML = '<img src="' + e.target.result + '" style="width:100%;height:100%;object-fit:contain"/>';
    toast('Official company seal / stamp attached ✓');
  };
  reader.readAsDataURL(file);
}


function resetCompanyModalForm() {
  var modal = document.getElementById('m-company') || document;
  _coMandatoryDocs = { gst: null, msme: null, pan: null };
  _coExtraDocCount = 0;
  _coBankRowCount = 0;
  clearFields([
    'co-id','co-name','co-addr','co-email','co-phone','co-web','co-gst','co-pan',
    'co-msme','co-cin','co-tag','co-entity','co-tradename','co-logo-data'
  ]);
  var logoFile = modal.querySelector('#co-logo-file') || document.getElementById('co-logo-file');
  if (logoFile) logoFile.value = '';
  var logoData = modal.querySelector('#co-logo-data') || document.getElementById('co-logo-data');
  if (logoData) logoData.value = '';
  var logoPrev = modal.querySelector('#co-logo-preview') || document.getElementById('co-logo-preview');
  if (logoPrev) logoPrev.innerHTML = '🏢';
  clearCompanyLetterhead();
  var stampFile = modal.querySelector('#co-stamp-file') || document.getElementById('co-stamp-file');
  if (stampFile) stampFile.value = '';
  var stampData = modal.querySelector('#co-stamp-data') || document.getElementById('co-stamp-data');
  if (stampData) stampData.value = '';
  var stampPrev = modal.querySelector('#co-stamp-preview') || document.getElementById('co-stamp-preview');
  if (stampPrev) stampPrev.innerHTML = '⭕';
  ['gst','msme','pan'].forEach(function(t){ removeCompanyMandatoryDoc(t); });
  var edl = modal.querySelector('#co-extra-docs-list') || document.getElementById('co-extra-docs-list');
  if (edl) edl.innerHTML = '';
  var bankList = modal.querySelector('#co-bank-accounts-list') || document.getElementById('co-bank-accounts-list');
  if (bankList) {
    bankList.innerHTML = '';
    addCompanyBankAccountRow(); // Add 1 empty bank row
  }
  var byp = modal.querySelector('#co-doc-bypass') || document.getElementById('co-doc-bypass');
  if (byp) {
    byp.checked = !!(CU && (CU.role === 'admin' || CU.role === 'master'));
  }
  var title = modal.querySelector('#m-company-title') || document.getElementById('m-company-title');
  if (title) title.textContent = 'Add Company Profile';
  setupCompanyDropZones();
}

function previewCoLogo(inp) {
  if (!inp.files[0]) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    var modal = document.getElementById('m-company') || document;
    var logoData = modal.querySelector('#co-logo-data') || document.getElementById('co-logo-data');
    if (logoData) logoData.value = e.target.result;
    var prev = modal.querySelector('#co-logo-preview') || document.getElementById('co-logo-preview');
    if (prev) prev.innerHTML = '<img src="'+e.target.result+'" style="width:100%;height:100%;object-fit:contain">';
  };
  reader.readAsDataURL(inp.files[0]);
}

function openCompanyEdit(id) {
  var co = (DB.companies||[]).find(function(c){ return c.id === id; });
  if (!co) return;
  openModal('m-company');
  var modal = document.getElementById('m-company') || document;
  var titleEl = modal.querySelector('#m-company-title') || document.getElementById('m-company-title');
  if (titleEl) titleEl.textContent = 'Edit Company Profile';

  function setVal(fid, val) {
    var el = modal.querySelector('#' + fid) || document.getElementById(fid);
    if (el) el.value = val;
  }
  setVal('co-id', co.id);
  setVal('co-name', co.name||'');
  setVal('co-addr', co.addr||co.address||'');
  setVal('co-email', co.email||'');
  setVal('co-phone', co.phone||'');
  setVal('co-web', co.web||'');
  setVal('co-gst', co.gst||'');
  setVal('co-pan', co.pan||'');
  setVal('co-tag', /^(Sister Company|Parent Company|Own Enterprise|)$/.test(co.tag||'') ? 'Our company' : co.tag);
  setVal('co-entity', co.entity||'Pvt Ltd');
  setVal('co-msme', co.msme||'');
  setVal('co-cin', co.cin||'');
  setVal('co-tradename', co.tradename||'');

  // Populate Bank Accounts
  var bankList = document.getElementById('co-bank-accounts-list');
  if (bankList) {
    bankList.innerHTML = '';
    _coBankRowCount = 0;
    var bArr = co.bankAccounts || [];
    if (!bArr.length && (co.bankName || co.bankAccNo)) {
      bArr = [{
        bankName: co.bankName,
        bankAccName: co.bankAccName || co.accHolder || '',
        bankAccNo: co.bankAccNo,
        bankIfsc: co.bankIfsc,
        bankBranch: co.bankBranch,
        bankUpi: co.bankUpi,
        isPrimary: true
      }];
    }
    if (bArr.length > 0) {
      bArr.forEach(function(b){ addCompanyBankAccountRow(b); });
    } else {
      addCompanyBankAccountRow();
    }
  }

  // Populate Company Logo
  if (co.logo) {
    setVal('co-logo-data', co.logo);
    var prev = modal.querySelector('#co-logo-preview') || document.getElementById('co-logo-preview');
    if (prev) prev.innerHTML = '<img src="'+co.logo+'" style="width:100%;height:100%;object-fit:contain">';
  } else {
    setVal('co-logo-data', '');
    var logoFile = modal.querySelector('#co-logo-file') || document.getElementById('co-logo-file');
    if (logoFile) logoFile.value = '';
    var prev = modal.querySelector('#co-logo-preview') || document.getElementById('co-logo-preview');
    if (prev) prev.innerHTML = '🏢';
  }

  // Populate Official Letterhead Graphic
  if (co.letterheadImage || co.letterhead) {
    var lhData = co.letterheadImage || co.letterhead;
    setVal('co-letterhead-data', lhData);
    var lhPrev = modal.querySelector('#co-letterhead-preview') || document.getElementById('co-letterhead-preview');
    var lhImg = modal.querySelector('#co-letterhead-img') || document.getElementById('co-letterhead-img');
    var lhCanvas = modal.querySelector('#co-letterhead-canvas') || document.getElementById('co-letterhead-canvas');
    var lhBtn = modal.querySelector('#co-letterhead-clear-btn') || document.getElementById('co-letterhead-clear-btn');
    var isPdf = lhData.startsWith('data:application/pdf') || /\.pdf(\?|#|$)/i.test(lhData);
    if (isPdf) {
      if (lhImg) lhImg.style.display = 'none';
      if (lhCanvas) {
        lhCanvas.style.display = 'inline-block';
        renderPdfToCanvasElement(lhData, lhCanvas, 0.8);
      }
    } else {
      if (lhCanvas) lhCanvas.style.display = 'none';
      if (lhImg) {
        lhImg.style.display = 'inline-block';
        lhImg.src = lhData;
      }
    }
    if (lhPrev) lhPrev.style.display = 'block';
    if (lhBtn) lhBtn.style.display = 'block';
  } else {
    clearCompanyLetterhead();
  }

  // Populate Company Seal / Stamp
  if (co.stampImage || co.stamp) {
    var stData = co.stampImage || co.stamp;
    setVal('co-stamp-data', stData);
    var stPrev = modal.querySelector('#co-stamp-preview') || document.getElementById('co-stamp-preview');
    if (stPrev) stPrev.innerHTML = '<img src="'+stData+'" style="width:100%;height:100%;object-fit:contain">';
  } else {
    setVal('co-stamp-data', '');
    var stFile = modal.querySelector('#co-stamp-file') || document.getElementById('co-stamp-file');
    if (stFile) stFile.value = '';
    var stPrev = modal.querySelector('#co-stamp-preview') || document.getElementById('co-stamp-preview');
    if (stPrev) stPrev.innerHTML = '⭕';
  }

  // Populate Mandatory Documents (GST, MSME, PAN)
  var mDocs = co.mandatoryDocs || {};
  ['gst', 'msme', 'pan'].forEach(function(type) {
    var doc = mDocs[type];
    if (doc && (doc.data || doc.name || typeof doc === 'string')) {
      _coMandatoryDocs[type] = doc;
      var docName = doc.name || (type.toUpperCase() + ' Certificate attached');
      var preview = document.getElementById('co-' + type + '-cert-preview');
      var nameEl  = document.getElementById('co-' + type + '-cert-name');
      var zone    = document.getElementById('co-' + type + '-cert-zone');
      if (preview) preview.style.display = 'flex';
      if (nameEl) nameEl.textContent = '✅ ' + docName;
      if (zone) { zone.style.borderColor = '#16a34a'; zone.style.background = '#f0fdf4'; }
    } else {
      removeCompanyMandatoryDoc(type);
    }
  });

  // Populate Additional Documents (co.docs)
  var extraList = document.getElementById('co-extra-docs-list');
  if (extraList) {
    extraList.innerHTML = '';
    _coExtraDocCount = 0;
    if (co.docs && Array.isArray(co.docs) && co.docs.length > 0) {
      co.docs.forEach(function(d) {
        addCompanyExtraDoc(d);
      });
    }
  }

  var byp = modal.querySelector('#co-doc-bypass') || document.getElementById('co-doc-bypass');
  if (byp) {
    byp.checked = true;
  }

  setupCompanyDropZones();
}

function deleteCompanyDoc(coId, docId) {
  if (!confirm('Delete this company document? This cannot be undone.')) return;
  var co = (DB.companies||[]).find(function(c){ return c.id===coId; });
  if (!co) return;
  co.docs = (co.docs||[]).filter(function(d){ return d.id!==docId; });
  saveDB(); renderCompanies();
  openCompanyEdit(coId);
  toast('Document removed');
}

/* ── Company mandatory doc staging (held in memory until save) ── */
var _coMandatoryDocs = { gst: null, msme: null, pan: null };
var _coExtraDocCount = 0;

function previewCompanyMandatoryDoc(type, input) {
  var file = input.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    _coMandatoryDocs[type] = { name: file.name, data: e.target.result, type: file.type, size: file.size };
    var preview = document.getElementById('co-' + type + '-cert-preview');
    var nameEl  = document.getElementById('co-' + type + '-cert-name');
    var zone    = document.getElementById('co-' + type + '-cert-zone');
    if (preview) { preview.style.display = 'flex'; }
    if (nameEl)  { nameEl.textContent = '✅ ' + file.name; }
    if (zone)    { zone.style.borderColor = '#16a34a'; zone.style.background = '#f0fdf4'; }
  };
  reader.readAsDataURL(file);
}

function removeCompanyMandatoryDoc(type) {
  _coMandatoryDocs[type] = null;
  var preview = document.getElementById('co-' + type + '-cert-preview');
  var zone    = document.getElementById('co-' + type + '-cert-zone');
  var input   = document.getElementById('co-' + type + '-cert');
  if (preview) preview.style.display = 'none';
  if (zone)    { zone.style.borderColor = '#fca5a5'; zone.style.background = '#fff'; }
  if (input)   input.value = '';
}

function toggleCompanyDocBypass(on) {
  if (on && CU && CU.role !== 'admin' && CU.role !== 'master') {
    uiAlert('Only admins can bypass mandatory document uploads.');
    document.getElementById('co-doc-bypass').checked = false;
    return;
  }
  var mandatorySection = document.querySelector('#m-company .modal-wide > div:nth-of-type(2)');
  // Dim the mandatory doc section visually
  var redBox = document.querySelector('#m-company [style*="fef2f2"]');
  if (redBox) redBox.style.opacity = on ? '0.45' : '1';
}

function addCompanyExtraDoc(existingDoc) {
  _coExtraDocCount++;
  var n = _coExtraDocCount;
  var list = document.getElementById('co-extra-docs-list');
  if (!list) return;
  var row = document.createElement('div');
  row.id = 'co-extra-doc-row-' + n;
  row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end;background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:10px 12px';
  row.innerHTML =
    '<div><label class="fl">Document Title <span class="req">*</span></label>' +
    '<input class="fi" id="co-extra-title-' + n + '" placeholder="e.g. ISO Certificate, Trade Licence, Agreement"' +
    (existingDoc ? ' value="' + (existingDoc.title||'').replace(/"/g,'&quot;') + '"' : '') + '/></div>' +
    '<div><label class="fl">File' + (existingDoc ? ' <span style="font-size:9px;color:var(--ok)">(already uploaded)</span>' : '') + '</label>' +
    (existingDoc
      ? '<div style="font-size:10px;color:var(--ok);padding:8px 0">📄 ' + existingDoc.name + ' <button type="button" onclick="replaceCompanyExtraDoc(' + n + ')" style="background:none;border:1px solid var(--b2);border-radius:4px;font-size:9px;padding:2px 6px;cursor:pointer;color:var(--t2)">Replace</button><input type="file" id="co-extra-file-' + n + '" accept=".pdf,.jpg,.jpeg,.png" style="display:none"/><input type="hidden" id="co-extra-existing-' + n + '" value="' + encodeURIComponent(JSON.stringify({id:existingDoc.id,title:existingDoc.title,name:existingDoc.name,data:existingDoc.data,ts:existingDoc.ts})) + '"/></div>'
      : '<input class="fi" id="co-extra-file-' + n + '" type="file" accept=".pdf,.jpg,.jpeg,.png"/>') +
    '</div>' +
    '<button type="button" onclick="document.getElementById(\'co-extra-doc-row-' + n + '\').remove()" style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:8px;cursor:pointer;color:#dc2626;align-self:flex-end;margin-bottom:10px" title="Remove">' +
    '<svg viewBox="0 0 24 24" fill="none" style="width:13px;height:13px"><polyline points="3 6 5 6 21 6" stroke="#dc2626" stroke-width="2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="#dc2626" stroke-width="2"/></svg></button>';
  list.appendChild(row);
}

function replaceCompanyExtraDoc(n) {
  var input = document.getElementById('co-extra-file-' + n);
  if (input) { input.style.display = 'block'; input.click(); }
}

function saveCompany() {
  var modal = document.getElementById('m-company') || document;
  function getCoField(id) {
    var el = modal.querySelector('#' + id) || document.getElementById(id);
    return el ? (el.value || '').trim() : '';
  }

  var name = getCoField('co-name');
  if (!name) { 
    uiAlert('Please enter Company Name'); 
    var nameEl = modal.querySelector('#co-name');
    if (nameEl) nameEl.focus();
    return; 
  }

  var tag    = getCoField('co-tag') || 'Our company';
  var entity = getCoField('co-entity') || 'Pvt Ltd';
  var rawGst = getCoField('co-gst');
  var rawPan = getCoField('co-pan');
  var gst    = rawGst.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  var pan    = rawPan.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  var addr   = getCoField('co-addr');

  var existingId = getCoField('co-id');
  var existingCo = existingId ? (DB.companies||[]).find(function(c){ return c.id === existingId; }) : null;

  var bAccounts = collectCompanyBankAccounts();
  var primBank = (bAccounts.find(function(a){ return a.isPrimary; }) || bAccounts[0]) || {};

  var co = {
    id:      existingId || ('c_' + Date.now()),
    name:    name,
    addr:    addr,
    address: addr,
    email:   getCoField('co-email'),
    phone:   getCoField('co-phone'),
    web:     getCoField('co-web'),
    gst:     gst || rawGst.toUpperCase(),
    pan:     pan || rawPan.toUpperCase(),
    msme:    getCoField('co-msme'),
    cin:     getCoField('co-cin'),
    tag:     tag,
    entity:  entity,
    tradename: getCoField('co-tradename'),
    logo:    getCoField('co-logo-data') || (existingCo ? existingCo.logo : '') || '',
    letterheadImage: getCoField('co-letterhead-data') || (existingCo ? (existingCo.letterheadImage || existingCo.letterhead) : '') || '',
    letterhead: getCoField('co-letterhead-data') || (existingCo ? (existingCo.letterheadImage || existingCo.letterhead) : '') || '',
    stampImage: getCoField('co-stamp-data') || (existingCo ? (existingCo.stampImage || existingCo.stamp) : '') || '',
    stamp: getCoField('co-stamp-data') || (existingCo ? (existingCo.stampImage || existingCo.stamp) : '') || '',
    bankAccounts: bAccounts,
    bankName: primBank.bankName || '',
    bankAccName: primBank.bankAccName || '',
    bankAccNo: primBank.bankAccNo || '',
    bankIfsc: primBank.bankIfsc || '',
    bankBranch: primBank.bankBranch || '',
    bankUpi: primBank.bankUpi || '',
    active:  true,
    mandatoryDocs: {
      gst:  _coMandatoryDocs.gst  || (existingCo && existingCo.mandatoryDocs && existingCo.mandatoryDocs.gst)  || null,
      msme: _coMandatoryDocs.msme || (existingCo && existingCo.mandatoryDocs && existingCo.mandatoryDocs.msme) || null,
      pan:  _coMandatoryDocs.pan  || (existingCo && existingCo.mandatoryDocs && existingCo.mandatoryDocs.pan)  || null,
    },
    docs: existingCo ? (existingCo.docs || []) : [],
  };

  // Collect extra documents from the dynamic rows
  var extraList = document.getElementById('co-extra-docs-list');
  var pendingReads = [];
  if (extraList) {
    var rows = extraList.querySelectorAll('[id^="co-extra-doc-row-"]');
    rows.forEach(function(row) {
      var n = row.id.replace('co-extra-doc-row-', '');
      var titleEl = document.getElementById('co-extra-title-' + n);
      var fileEl  = document.getElementById('co-extra-file-' + n);
      var existingEl = document.getElementById('co-extra-existing-' + n);
      var title = titleEl ? titleEl.value.trim() : '';
      if (!title) return; // skip untitled rows
      // If there's an existing doc and no new file selected
      if (existingEl && existingEl.value && (!fileEl || !fileEl.files || !fileEl.files[0])) {
        try {
          var existing = JSON.parse(decodeURIComponent(existingEl.value));
          if (!co.docs.some(function(d){ return d && existing && d.id && d.id === existing.id; })) co.docs.push(existing);
        } catch(e) {}
        return;
      }
      if (fileEl && fileEl.files && fileEl.files[0]) {
        pendingReads.push({ file: fileEl.files[0], title: title, id: uid() });
      }
    });
  }

  // Function to finish saving after all file reads complete
  function finishSave() {
    if (existingId) {
      var idx = (DB.companies||[]).findIndex(function(c){ return c.id === existingId; });
      if (idx >= 0) DB.companies[idx] = co;
      else { DB.companies = DB.companies||[]; DB.companies.push(co); }
    } else {
      DB.companies = DB.companies || [];
      DB.companies.push(co);
    }
    saveDB();
    if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('companies');
    closeModal('m-company');
    renderCompanies();
    fillCompanySelects();
    var nb = document.getElementById('nb-companies');
    if (nb) nb.textContent = (DB.companies||[]).length;
    audit('Company profile saved: ' + co.name, 'var(--ok)');
    toast('Company profile saved — ' + co.docs.length + ' document(s) attached');
    // Reset modal state cleanly
    resetCompanyModalForm();
  }

  // Read all pending extra doc files then save
  if (!pendingReads.length) { finishSave(); return; }
  var readCount = 0;
  pendingReads.forEach(function(item) {
    var reader = new FileReader();
    reader.onload = function(e) {
      co.docs.push({ id: item.id, title: item.title, name: item.file.name, data: e.target.result, type: item.file.type, ts: Date.now(), by: CU ? CU.name : '' });
      readCount++;
      if (readCount === pendingReads.length) finishSave();
    };
    reader.readAsDataURL(item.file);
  });
}

function editCompany(idx) {
  var co = (DB.companies||[])[idx];
  if (!co) return;
  var modal = document.getElementById('m-company') || document;
  var t = modal.querySelector('#m-company-title') || document.getElementById('m-company-title');
  if (t) t.textContent = 'Edit Company Profile';
  var fields = {
    'co-id':co.id, 'co-name':co.name,
    'co-addr':co.address||co.addr||'',
    'co-email':co.email||'', 'co-phone':co.phone||'',
    'co-web':co.web||'', 'co-gst':co.gst||'', 'co-pan':co.pan||'',
    'co-msme':co.msme||'', 'co-cin':co.cin||'',
    'co-tag':co.tag||'', 'co-entity':co.entity||'', 'co-tradename':co.tradename||'',
    'co-bank-name':co.bankName||co.bank||'',
    'co-bank-accname':co.bankAccName||co.accHolder||'',
    'co-bank-accno':co.bankAccNo||co.accNo||'',
    'co-bank-ifsc':co.bankIfsc||co.ifsc||'',
    'co-bank-branch':co.bankBranch||co.branch||'',
    'co-bank-upi':co.bankUpi||co.upi||''
  };
  Object.keys(fields).forEach(function(id) {
    var el = modal.querySelector('#' + id) || document.getElementById(id);
    if (el) el.value = fields[id];
  });

  if (co.logo) {
    var logoDataEl = modal.querySelector('#co-logo-data') || document.getElementById('co-logo-data');
    if (logoDataEl) logoDataEl.value = co.logo;
    var prev = modal.querySelector('#co-logo-preview') || document.getElementById('co-logo-preview');
    if (prev) prev.innerHTML = '<img src="'+co.logo+'" style="width:100%;height:100%;object-fit:contain">';
  } else {
    var logoDataEl = modal.querySelector('#co-logo-data') || document.getElementById('co-logo-data');
    if (logoDataEl) logoDataEl.value = '';
    var logoFile = modal.querySelector('#co-logo-file') || document.getElementById('co-logo-file');
    if (logoFile) logoFile.value = '';
    var prev = modal.querySelector('#co-logo-preview') || document.getElementById('co-logo-preview');
    if (prev) prev.innerHTML = '🏢';
  }

  // Reset and reload mandatory doc previews
  _coMandatoryDocs = { gst: null, msme: null, pan: null };
  _coExtraDocCount = 0;
  var mdocs = co.mandatoryDocs || {};
  ['gst','msme','pan'].forEach(function(type) {
    var doc = mdocs[type];
    if (doc) {
      _coMandatoryDocs[type] = doc;
      var preview = document.getElementById('co-' + type + '-cert-preview');
      var nameEl  = document.getElementById('co-' + type + '-cert-name');
      var zone    = document.getElementById('co-' + type + '-cert-zone');
      if (preview) preview.style.display = 'flex';
      if (nameEl)  nameEl.textContent = '✅ ' + doc.name;
      if (zone)    { zone.style.borderColor = '#16a34a'; zone.style.background = '#f0fdf4'; }
    } else {
      removeCompanyMandatoryDoc(type);
    }
  });

  // Load extra docs
  var edl = document.getElementById('co-extra-docs-list');
  if (edl) {
    edl.innerHTML = '';
    (co.docs || []).forEach(function(doc) { addCompanyExtraDoc(doc); });
  }

  // Auto-bypass for admin/master who already uploaded before
  if (CU && (CU.role === 'admin' || CU.role === 'master')) {
    var byp = document.getElementById('co-doc-bypass');
    if (byp) byp.checked = true;
  }

  _doOpenModal('m-company');
}

function delCompany(idx) {
  var co = (DB.companies||[])[idx];
  if (!co) return;
  if (!confirm('Delete company "' + co.name + '"? Vessels assigned to this company will lose the assignment.')) return;
  DB.companies.splice(idx, 1);
  saveDB();
  if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('companies');
  renderCompanies();
  fillCompanySelects();
  audit('Deleted company: ' + co.name, 'var(--err)');
  toast('Company deleted');
}

function getCompanyById(id) {
  return (DB.companies||[]).find(function(c){ return c.id === id; }) || null;
}

/* ══════════════════════════════════════════════════════════════
   SPECIFICATION SHEET GENERATOR
   Generates a professional printable spec sheet for any vessel
══════════════════════════════════════════════════════════════ */
function getCompanyPrintHeader(title, subtitle) {
  var co = (DB.companies && DB.companies[0]) || { name: 'SAARVIN MARINE SERVICES', address: 'Mumbai, India', phone: '', email: '' };
  var logoText = co.name || 'SAARVIN MARINE SERVICES';
  return '<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0B2545;padding-bottom:12px;margin-bottom:20px">' +
    '<div>' +
      '<div style="font-size:18px;font-weight:800;color:#0B2545;letter-spacing:.5px">' + logoText.toUpperCase() + '</div>' +
      '<div style="font-size:10px;color:#555;margin-top:2px">Fleet Operations & Marine Services' + (co.address ? ' · ' + co.address : '') + '</div>' +
    '</div>' +
    '<div style="text-align:right">' +
      '<div style="font-size:14px;font-weight:700;color:#1877f2">' + (title || 'DOCUMENT') + '</div>' +
      '<div style="font-size:10px;color:#777;margin-top:2px">' + (subtitle || new Date().toLocaleDateString('en-IN')) + '</div>' +
    '</div>' +
  '</div>';
}

function shareVesselSpec(vesselIdx) {
  var v = (typeof vesselIdx === 'number' && DB.vessels[vesselIdx])
    ? DB.vessels[vesselIdx]
    : (DB.vessels.find(function(x){ return x && (x.id === vesselIdx || String(x.id).trim() === String(vesselIdx).trim()); }) || DB.vessels[vesselIdx]);
  if (!v) { toast('Vessel not found', 'var(--warn)'); return; }
  var text = '🚢 VESSEL SPECIFICATION SHEET\n' +
    '------------------------------\n' +
    'Vessel Name: ' + v.name + '\n' +
    'Type: ' + (v.type||'-') + '\n' +
    'IMO No: ' + (v.imo||'-') + '\n' +
    'GRT / NRT: ' + (v.grt||'-') + ' T / ' + (v.nrt||'-') + ' T\n' +
    'Engine HP: ' + (v.hp||'-') + ' HP (' + (v.engmodel||'') + ')\n' +
    'Bollard Pull: ' + (v.bp||'-') + ' T\n' +
    'Speed: ' + (v.spd||'-') + ' kn\n' +
    'Year Built: ' + (v.built||'-') + '\n' + (v.rebuilt ? 'Rebuilt: ' + v.rebuilt + (v.rebuiltYard ? ' at ' + v.rebuiltYard : '') + '\n' : '') +
    'Status: ' + (v.status||'-') + '\n' +
    (v.insurer ? 'Insurance: ' + v.insurer + ' (Exp: ' + (v.insexp||'-') + ')\n' : '');

  if (typeof shareDetails === 'function') {
    shareDetails('🚢 Vessel Specs — ' + v.name, text, window.location.href);
  }
}

function printSpecSheet(vesselIdx) {
  var v = (typeof vesselIdx === 'number' && DB.vessels[vesselIdx])
    ? DB.vessels[vesselIdx]
    : (DB.vessels.find(function(x){ return x && (x.id === vesselIdx || String(x.id).trim() === String(vesselIdx).trim()); }) || DB.vessels[vesselIdx]);
  if (!v) { toast('Vessel not found', 'var(--warn)'); return; }

  function row(l, val) {
    return val ? '<tr><td style="font-weight:600;color:#555;padding:6px 10px;width:38%">' + l + '</td><td style="padding:6px 10px">' + val + '</td></tr>' : '';
  }

  var rows = [
    row('Vessel Name', v.name), row('Vessel Type', v.type), row('Flag', v.flag),
    row('Port of Registry', v.portreg), row('IMO Number', v.imo),
    row('GRT', v.grt ? v.grt + ' T' : ''), row('NRT', v.nrt ? v.nrt + ' T' : ''),
    row('DWT', v.dwt ? v.dwt + ' T' : ''), row('LOA', v.len ? v.len + ' MTR' : ''),
    row('Beam', v.bre ? v.bre + ' MTR' : ''), row('Height', v.hgt ? v.hgt + ' MTR' : ''),
    row('Draft', v.dra ? v.dra + ' MTR' : ''), row('Engine HP', v.hp ? v.hp + ' HP' : ''),
    row('Engine Model', v.engmodel), row('Bollard Pull', v.bp ? v.bp + ' T' : ''),
    row('Speed', v.spd ? v.spd + ' kn' : ''), row('Year Built', v.built), row('Rebuilt', [v.rebuilt, v.rebuiltYard ? 'at ' + v.rebuiltYard : '', v.rebuiltWhat].filter(Boolean).join(' ')),
    row('Status', v.status), row('Insurer', v.insurer),
    row('Policy No.', v.policy), row('Insurance Value', v.insval ? 'Rs. ' + Number(v.insval).toLocaleString('en-IN') : ''),
    row('Insurance Expiry', v.insexp),
  ].join('');
  var co = (DB.companies && DB.companies[0]) || {name:'SAARVIN MARINE SERVICES', address:'', phone:'', email:''};
  var w = window.open('', '_blank');
  if (!w) { uiAlert('Allow popups to print spec sheet'); return; }
  w.document.write('<html><head><title>TugWatch — Marine Fleet Operations OS</title>'
    + '<style>body{font-family:Arial,sans-serif;margin:40px;color:#333}'
    + 'h1{color:#0B2545;font-size:22px;margin-bottom:4px}'
    + 'h2{color:#555;font-size:13px;font-weight:400;margin-bottom:20px}'
    + 'table{width:100%;border-collapse:collapse;margin-bottom:20px}'
    + 'tr:nth-child(even){background:#f8f9fa}'
    + 'td{border:1px solid #e4e6eb;font-size:12px}'
    + '.co{font-size:11px;color:#888;margin-top:40px;border-top:1px solid #e4e6eb;padding-top:12px}'
    + '@media print{button{display:none}}'
    + '</style></head><body>'
    + getCompanyPrintHeader('VESSEL SPECIFICATION SHEET', v.name + ' · ' + (v.type||'Vessel'))
    + '<h1>' + v.name + '</h1><h2>' + (v.type||'Vessel') + ' · ' + (v.flag||'') + '</h2>'
    + '<table>' + rows + '</table>'
    + '<div class="co">' + co.name + (co.address?' · '+co.address:'') + (co.phone?' · '+co.phone:'') + '</div>'
    + '<br><button onclick="window.print()" style="padding:8px 20px;background:#0B2545;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px">🖨️ Print Spec Sheet</button>'
    + '<\/body><\/html>');
  w.document.close();
}

function updateVaultBadge() {
  var count = 0;
  DB.vessels.forEach(function(v) {
    var md = v.mandatoryDocs;
    if (!md) return;
    ['registry','survey','fire','insurance','pi'].forEach(function(k) {
      if (md[k] && md[k].data) count++;
    });
  });
  DB.certs.forEach(function(c) { if (c.fileData) count++; });
  var nb = $('nb-vault');
  if (nb) nb.textContent = count;
}

/* ══════════════════════════════════════════════════════════════
   FLEET DOCUMENT VAULT ENGINE (Structured Uploads + Statutory Folders)
══════════════════════════════════════════════════════════════ */
if (!DB.vaultDocs) DB.vaultDocs = [];
var _activeVaultFilter = 'all';
var _activeVaultPill   = 'all';
var _activeVaultDocObj = null;

function renderVault() {
  DB.vaultDocs = DB.vaultDocs || [];
  DB.vessels   = DB.vessels   || [];

  // 1. Populate Vessel Filter dropdown in Vault Header
  var vFilter = document.getElementById('vault-vessel-filter');
  if (vFilter && vFilter.tagName === 'SELECT') {
    var currVal = vFilter.value || 'all';
    var optionsHtml = '<option value="all">All Vessels &amp; General</option>' +
      '<option value="__other__">🏢 Other / General Fleet</option>' +
      (DB.vessels || []).map(function(v) {
        return '<option value="' + v.id + '">🚢 ' + v.name + '</option>';
      }).join('');
    vFilter.innerHTML = optionsHtml;
    vFilter.value = currVal;
  }

  // 2. Render Structured Uploaded Documents Grid
  renderVaultDocsGrid();

  // 3. Render Mandatory Statutory Vessel Folders
  renderVaultStatutoryFolders();

  // 4. Update Summary Counts & Badges
  updateVaultSummaryCounts();
}

function updateVaultSummaryCounts() {
  var docs = DB.vaultDocs || [];
  var total = docs.length;
  var cntVoyage = docs.filter(function(d){ return d.category === 'Voyage Permission / Email NOC'; }).length;
  var cntPort   = docs.filter(function(d){ return d.category === 'Port Clearance & Permissions'; }).length;
  var cntMob    = docs.filter(function(d){ return d.category === 'Mobilisation / Demobilisation Formats'; }).length;
  var cntLh     = docs.filter(function(d){ return d.category === 'Letterhead & Official Formats'; }).length;
  var cntGovt   = docs.filter(function(d){ return d.category === 'Government / DG Shipping Approvals'; }).length;
  var cntSurvey = docs.filter(function(d){ return d.category === 'Survey & Inspection Reports'; }).length;

  var elAll = document.getElementById('vcnt-all'); if (elAll) elAll.textContent = total;
  var elVoy = document.getElementById('vcnt-voyage'); if (elVoy) elVoy.textContent = cntVoyage;
  var elPor = document.getElementById('vcnt-port'); if (elPor) elPor.textContent = cntPort;
  var elMob = document.getElementById('vcnt-mob'); if (elMob) elMob.textContent = cntMob;
  var elLh  = document.getElementById('vcnt-lh'); if (elLh) elLh.textContent = cntLh;
  var elGov = document.getElementById('vcnt-govt'); if (elGov) elGov.textContent = cntGovt;
  var elSur = document.getElementById('vcnt-survey'); if (elSur) elSur.textContent = cntSurvey;

  var sumEl = document.getElementById('vault-summary');
  if (sumEl) {
    sumEl.textContent = total + ' uploaded file' + (total !== 1 ? 's' : '') + ' in vault';
  }
  var nb = document.getElementById('nb-vault');
  if (nb) nb.textContent = total;
}

function renderVaultDocsGrid() {
  var grid = document.getElementById('vault-docs-grid');
  if (!grid) return;

  var docs = DB.vaultDocs || [];
  var search = String(val('vault-search-input') || '').trim().toLowerCase();
  var vesselF = val('vault-vessel-filter') || 'all';

  var filtered = docs.filter(function(d) {
    // Vessel match
    if (vesselF !== 'all') {
      if (vesselF === '__other__' && d.vessel !== '__other__' && d.vessel !== 'other' && d.vessel !== 'all') return false;
      if (vesselF !== '__other__' && d.vessel !== vesselF) return false;
    }
    // Category pill match
    if (_activeVaultPill !== 'all' && _activeVaultPill !== 'statutory') {
      if (d.category !== _activeVaultPill) return false;
    }
    // Text search match
    if (search.length > 0) {
      var fullStr = (d.title + ' ' + (d.vesselName||'') + ' ' + (d.category||'') + ' ' + (d.refNo||'') + ' ' + (d.notes||'') + ' ' + (d.fileName||'')).toLowerCase();
      if (fullStr.indexOf(search) === -1) return false;
    }
    return true;
  });

  if (_activeVaultPill === 'statutory') {
    grid.innerHTML = '';
    var sec = document.getElementById('vault-uploaded-docs-section');
    if (sec) sec.style.display = 'none';
    var statSec = document.getElementById('vault-statutory-section');
    if (statSec) statSec.style.display = 'block';
    return;
  } else {
    var sec = document.getElementById('vault-uploaded-docs-section');
    if (sec) sec.style.display = 'block';
  }

  if (filtered.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1;background:var(--bg2);border:1px dashed var(--b2);border-radius:12px;padding:36px;text-align:center">' +
      '<div style="font-size:32px;margin-bottom:8px">📂</div>' +
      '<div style="font-size:13px;font-weight:700;color:var(--t1)">No documents match current filters</div>' +
      '<div style="font-size:11px;color:var(--t3);margin-top:4px">Upload single voyage permissions, mobilisation formats, or port NOCs above.</div>' +
      '<button class="btn btn-primary btn-sm" onclick="openVaultUploadModal()" style="margin-top:12px">📤 Upload First Document</button>' +
      '</div>';
    return;
  }

  var html = filtered.map(function(d) {
    var isOther = (d.vessel === '__other__' || d.vessel === 'other' || d.vessel === 'all');
    var vLabel = isOther ? '🏢 Other / General Fleet' : ('🚢 ' + (d.vesselName || vname(d.vessel) || 'Fleet Vessel'));
    var vBadgeBg = isOther ? 'rgba(124,58,237,0.12)' : 'rgba(2,132,199,0.12)';
    var vBadgeCol = isOther ? '#7c3aed' : '#0284c7';

    var ext = (getExt(d.fileName || d.name || '') || 'pdf').toUpperCase();
    var extBg = ext === 'PDF' ? '#fee2e2' : ext === 'EML' || ext === 'MSG' ? '#fef3c7' : '#e0f2fe';
    var extCol = ext === 'PDF' ? '#dc2626' : ext === 'EML' || ext === 'MSG' ? '#d97706' : '#0284c7';
    var icon = ext === 'EML' || ext === 'MSG' ? '✉️' : ext === 'PDF' ? '📄' : ext === 'PNG' || ext === 'JPG' || ext === 'JPEG' ? '🖼️' : '📎';

    var catIcon = '📌';
    if (d.category && d.category.indexOf('Voyage') !== -1) catIcon = '⚓';
    else if (d.category && d.category.indexOf('Port') !== -1) catIcon = '📜';
    else if (d.category && d.category.indexOf('Mobilisation') !== -1) catIcon = '📝';
    else if (d.category && d.category.indexOf('Letterhead') !== -1) catIcon = '🏢';
    else if (d.category && d.category.indexOf('Government') !== -1) catIcon = '🏛️';
    else if (d.category && d.category.indexOf('Survey') !== -1) catIcon = '🔍';

    var dateStr = d.docDate ? fmtDate(d.docDate) : (d.uploadedAt ? fmtDate(d.uploadedAt.split('T')[0]) : '');
    var sizeStr = d.fileSize ? ' · ' + (d.fileSize / 1024).toFixed(0) + ' KB' : '';

    return '<div class="data-card" style="background:var(--bg2);border:1px solid var(--b2);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 1px 3px rgba(0,0,0,0.04);position:relative;transition:all 0.15s" onmouseover="this.style.borderColor=\'var(--accent)\'" onmouseout="this.style.borderColor=\'var(--b2)\'">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
          '<span style="background:' + vBadgeBg + ';color:' + vBadgeCol + ';font-size:10px;font-weight:700;padding:2px 8px;border-radius:6px">' + vLabel + '</span>' +
          '<span style="background:var(--s3);color:var(--t2);font-size:9.5px;font-weight:600;padding:2px 7px;border-radius:6px">' + catIcon + ' ' + (d.category || 'General') + '</span>' +
        '</div>' +
        '<span style="background:' + extBg + ';color:' + extCol + ';font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px;flex-shrink:0">' + ext + '</span>' +
      '</div>' +

      '<div style="flex:1">' +
        '<div style="font-size:13px;font-weight:700;color:var(--t1);line-height:1.3;margin-bottom:4px" title="' + stripTags(d.title) + '">' + stripTags(d.title) + '</div>' +
        (d.refNo ? '<div style="font-size:10px;font-weight:600;color:var(--accent);margin-bottom:4px">Ref: ' + stripTags(d.refNo) + '</div>' : '') +
        (d.notes ? '<div style="font-size:10.5px;color:var(--t2);line-height:1.3;margin-bottom:6px;background:var(--bg1);padding:6px 8px;border-radius:6px;border:1px solid var(--b1)">' + stripTags(d.notes) + '</div>' : '') +
        '<div style="font-size:9.5px;color:var(--t3)">' + (dateStr ? 'Date: ' + dateStr : '') + sizeStr + (d.uploadedBy ? ' · By ' + d.uploadedBy : '') + '</div>' +
      '</div>' +

      '<div style="display:flex;gap:6px;border-top:1px solid var(--b2);padding-top:10px;margin-top:auto">' +
        '<button class="btn btn-outline btn-sm" onclick="previewVaultDoc(\'' + d.id + '\')" style="flex:1;font-size:10.5px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:4px">👁️ View</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="downloadVaultDoc(\'' + d.id + '\')" style="font-size:10.5px;font-weight:600;color:var(--accent);border:1px solid var(--b2)" title="Download">⬇ Save</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="deleteVaultDoc(\'' + d.id + '\')" style="font-size:10.5px;color:var(--err);padding:4px 8px" title="Delete">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join('');

  grid.innerHTML = html;
}

function renderVaultStatutoryFolders() {
  var container = $('vault-content');
  if (!container) return;
  container.innerHTML = '';
  DB.vessels = DB.vessels || [];
  if (!DB.vessels.length) {
    container.innerHTML = '<div class="empty" style="padding:40px;text-align:center;font-size:13px">No vessels registered yet.</div>';
    return;
  }

  var vesselF = val('vault-vessel-filter') || 'all';
  var list = DB.vessels;
  if (vesselF !== 'all' && vesselF !== '__other__') {
    list = DB.vessels.filter(function(v){ return v.id === vesselF; });
  }

  list.forEach(function(v) {
    var md = v.mandatoryDocs || {};
    var vCerts = (DB.certs||[]).filter(function(c){ return c && c.vessel === v.id; });
    /* v9.8: certificates added later are filed in the matching folder by their name */
    var twCertDocs = function (cat) { var o = []; vCerts.filter(function (c) { return c.fileData && twCertFolderOf(c.name, c) === cat; }).forEach(function (c) { o = o.concat(twCertFiles(c)); }); return o; };

    var folders = [
      {icon:'📋', name:'Registry Certificate',  cat:'registry',  col:'#1877f2', docs: (md.registry && !md.registry.bypassed && md.registry.data ? [md.registry] : []).concat(twCertDocs('registry'))},
      {icon:'🔍', name:'Survey Certificate',     cat:'survey',    col:'#7b68ee', docs: (md.survey && !md.survey.bypassed && md.survey.data ? [md.survey] : []).concat(twCertDocs('survey'))},
      {icon:'🔥', name:'Fire Extinguisher Cert', cat:'fire',      col:'#fa3e3e', docs: (md.fire && !md.fire.bypassed && md.fire.data ? [md.fire] : []).concat(twCertDocs('fire'))},
      {icon:'🛡️', name:'H&M Insurance',          cat:'insurance', col:'#e67700', docs: (md.insurance && !md.insurance.bypassed && md.insurance.data ? [md.insurance] : []).concat(twCertDocs('insurance'))},
      {icon:'⚓', name:'P&I Insurance',           cat:'pi',        col:'#00a651', docs: (md.pi && !md.pi.bypassed && md.pi.data ? [md.pi] : []).concat(twCertDocs('pi'))},
      {icon:'📘', name:'General Particulars',     cat:'general',   col:'#0e7490', docs: twCertDocs('general')},
      {icon:'📜', name:'Other Certificates',      cat:'certs',     col:'#65676b', docs: twCertDocs('certs')},
    ];
    (DB.vaultFolders||[]).filter(function(f){return f.vessel===v.id;}).forEach(function(f){
      folders.push({icon:'📁',name:f.name,cat:'custom-'+f.id,col:'#1877f2',docs:(f.files||[]).map(function(ff){return {name:ff.name,data:ff.data||ff.url,fileType:ff.type};}).concat(twCertDocs('custom-'+f.id))});
    });

    var docCount = folders.reduce(function(a,f){return a+f.docs.length;},0);
    var mandFolders = folders.slice(0,5);
    var mandFilled  = mandFolders.filter(function(f){return f.docs.length>0;}).length;
    var pct = Math.round(mandFilled/5*100);

    var fHtml = folders.map(function(f){
      var has = f.docs.length > 0;
      var isMandatory = f.cat !== 'certs' && !f.cat.startsWith('custom');
      var statusHtml = has
        ? '<div class="vault-folder-status ok"><span>✓</span> '+f.docs.length+' doc'+(f.docs.length!==1?'s':'')+'</div>'
        : (isMandatory ? '<div class="vault-folder-status miss"><span>✗</span> Missing</div>' : '<div class="vault-folder-status na">+ Upload</div>');
      var docsHtml = '';
      if (has) {
        f.docs.forEach(function(doc, di) {
          var ext = (getExt(doc.name||'')||'pdf').toUpperCase();
          var extBg = ext==='PDF'?'#fdecea':'#e7f3ff';
          var extCol = ext==='PDF'?'#fa3e3e':'#1877f2';
          var info = doc.issue?'Issued: '+fmtDate(doc.issue):'';
          if(doc.expiry) info += (info?' · ':'')+'Exp: '+fmtDate(doc.expiry);
          docsHtml += '<div class="vault-doc-row">'
            +'<div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0">'
            +'<span style="background:'+extBg+';color:'+extCol+';border-radius:5px;padding:2px 7px;font-size:10px;font-weight:700;flex-shrink:0">'+ext+'</span>'
            +'<div style="min-width:0"><div style="font-size:12px;font-weight:600;color:#1c1e21;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+(doc.name||'Document')+'</div>'
            +(info?'<div style="font-size:10px;color:#65676b">'+info+'</div>':'')
            +'</div></div>'
            +'<button style="background:#1877f2;color:#fff;border:none;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0" '
            +'data-vid="'+v.id+'" data-cat="'+f.cat+'" data-di="'+di+'" onclick="var el=this;downloadVaultDoc(el.getAttribute(\'data-vid\'),el.getAttribute(\'data-cat\'),parseInt(el.getAttribute(\'data-di\')))" title="Download">↓</button>'
            +'</div>';
        });
        docsHtml += '<button style="width:100%;margin-top:8px;background:#1877f2;color:#fff;border:none;border-radius:8px;padding:8px;font-size:12px;font-weight:600;cursor:pointer" '
          +'data-vid="'+v.id+'" data-cat="'+f.cat+'" onclick="var el=this;downloadAllFolderDocs(el.getAttribute(\'data-vid\'),el.getAttribute(\'data-cat\'))">⬇ Download All ('+f.name+')</button>';
      }
      return '<div class="vault-folder" onclick="this.classList.toggle(\'open\')" style="border-top:4px solid '+f.col+';cursor:pointer">'
        +'<div class="vault-folder-top">'
          +'<div style="width:52px;height:52px;border-radius:50%;background:'+f.col+'18;margin:0 auto 8px;display:flex;align-items:center;justify-content:center;font-size:26px">'+f.icon+'</div>'
          +'<div class="vault-folder-name">'+f.name+'</div>'
          +'<div class="vault-folder-count">'+f.docs.length+' document'+(f.docs.length!==1?'s':'')+'</div>'
        +'</div>'
        +statusHtml
        +(has?'<div class="vault-folder-docs">'+docsHtml+'</div>':'')
      +'</div>';
    }).join('');

    var card = document.createElement('div');
    card.className = 'vault-vessel-card';
    card.innerHTML =
      '<div class="vault-vessel-hdr">'
        +'<div>'
          +'<div class="vault-vessel-name">'+v.name+'</div>'
          +'<div class="vault-vessel-meta">'+(v.type||'Vessel')+(v.imo?' · IMO: '+v.imo:'')+' · '+docCount+' document(s)</div>'
          +(v.builder?'<div style="font-size:11px;color:rgba(255,255,255,.75);margin-top:3px">Builder: '+v.builder+(v.hullno?' · '+v.hullno:'')+'</div>':'')
        +'</div>'
        +'<div style="text-align:right">'
          +'<div style="font-size:30px;font-weight:800;color:#fff">'+pct+'%</div>'
          +'<div style="font-size:11px;color:rgba(255,255,255,.75)">mandatory docs</div>'
          +'<div style="width:90px;height:7px;background:rgba(255,255,255,.25);border-radius:4px;overflow:hidden;margin:6px 0 0 auto">'
            +'<div style="width:'+pct+'%;height:100%;background:#fff;border-radius:4px"></div>'
          +'</div>'
          +'<button onclick="event.stopPropagation();downloadAllVesselDocs(\''+v.id+'\')" style="margin-top:8px;background:rgba(255,255,255,.2);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:8px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer">⬇ All</button>'
        +'</div>'
      +'</div>'
      +'<div class="vault-folders">'+fHtml+'</div>';
    container.appendChild(card);
  });
}

function filterVaultDocs() {
  renderVaultDocsGrid();
  renderVaultStatutoryFolders();
}

function selectVaultCategoryPill(cat, btn) {
  _activeVaultPill = cat;
  document.querySelectorAll('.vault-pill').forEach(function(b){ b.classList.remove('on'); b.style.background = 'var(--bg1)'; b.style.color = 'var(--t2)'; b.style.borderColor = 'var(--b2)'; });
  if (btn) {
    btn.classList.add('on');
    btn.style.background = 'var(--accent)';
    btn.style.color = '#fff';
    btn.style.borderColor = 'var(--accent)';
  }
  renderVaultDocsGrid();
}

/* Modal Open & Upload Logic */
function openVaultUploadModal(prefillVessel, prefillCat) {
  var vuv = document.getElementById('vu-vessel');
  if (vuv) {
    vuv.innerHTML = '<option value="">-- Select Vessel (Mandatory) --</option>' +
      (DB.vessels||[]).map(function(v) { return '<option value="'+v.id+'">🚢 '+v.name+'</option>'; }).join('') +
      '<option value="__other__" style="font-weight:700;color:var(--accent)">🏢 Other / General Fleet (No Specific Vessel)</option>';
    if (prefillVessel) vuv.value = prefillVessel;
  }
  if (prefillCat) {
    var vuc = document.getElementById('vu-category');
    if (vuc) vuc.value = prefillCat;
  }
  var vud = document.getElementById('vu-date');
  if (vud) vud.value = (typeof today === 'function' ? today() : new Date().toISOString().split('T')[0]);

  clearFields(['vu-title', 'vu-ref', 'vu-notes']);
  clearVaultUploadFile();
  openModal('m-vault-upload');
}

var _stagedVaultFile = null;

function handleVaultFileSelection(input) {
  if (!input.files || !input.files[0]) return;
  var file = input.files[0];
  _stagedVaultFile = file;

  var infoDiv = document.getElementById('vu-selected-file-info');
  var metaSpan = document.getElementById('vu-file-meta');
  var lbl = document.getElementById('vu-file-label');

  if (metaSpan) metaSpan.textContent = '📎 ' + file.name + ' (' + (file.size / 1024).toFixed(0) + ' KB)';
  if (infoDiv) infoDiv.style.display = 'flex';
  if (lbl) lbl.textContent = 'File attached: ' + file.name;

  // If heading/subject is blank, prefill with clean filename
  var tInput = document.getElementById('vu-title');
  if (tInput && !tInput.value.trim()) {
    var cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
    tInput.value = cleanName;
  }
}

function clearVaultUploadFile() {
  _stagedVaultFile = null;
  var inp = document.getElementById('vu-file');
  if (inp) inp.value = '';
  var infoDiv = document.getElementById('vu-selected-file-info');
  if (infoDiv) infoDiv.style.display = 'none';
  var lbl = document.getElementById('vu-file-label');
  if (lbl) lbl.textContent = 'Click to select PDF, Image, Scan, or .eml file';
}

function saveVaultDocument() {
  var title    = String(val('vu-title') || '').trim();
  var vesselId = val('vu-vessel');
  var category = val('vu-category') || 'General Documents & Emails';
  var refNo    = String(val('vu-ref') || '').trim();
  var docDate  = val('vu-date') || (typeof today === 'function' ? today() : new Date().toISOString().split('T')[0]);
  var notes    = String(val('vu-notes') || '').trim();

  // VALIDATION: Mandatory Subject & Mandatory Vessel Selection
  if (!title) {
    uiAlert('Document Heading / Subject is required to catch and search this file easily.');
    return;
  }
  if (!vesselId) {
    uiAlert('Vessel selection is mandatory. Please select a fleet vessel or choose "Other / General Fleet".');
    return;
  }
  if (!_stagedVaultFile) {
    uiAlert('Please attach a document file (.pdf, image, .eml, or document scan).');
    return;
  }

  var vesselName = 'Other / General Fleet';
  if (vesselId !== '__other__' && vesselId !== 'other' && vesselId !== 'all') {
    var vObj = (DB.vessels || []).find(function(v){ return v.id === vesselId; });
    vesselName = vObj ? vObj.name : 'Fleet Vessel';
  }

  var file = _stagedVaultFile;
  var btn = document.getElementById('btn-save-vault-doc');
  if (btn) { btn.disabled = true; btn.textContent = 'Uploading to Vault…'; }

  uploadAttachment(file, 'vault-docs', function(result) {
    if (btn) { btn.disabled = false; btn.textContent = 'Save to Document Vault'; }

    var fileDataUrl = result ? (result.url || result.data) : '';
    if (!fileDataUrl) {
      uiAlert('Failed to read file data. Please try again.');
      return;
    }

    DB.vaultDocs = DB.vaultDocs || [];
    var docRecord = {
      id: uid(),
      title: title,
      vessel: vesselId,
      vesselName: vesselName,
      category: category,
      refNo: refNo,
      docDate: docDate,
      notes: notes,
      fileName: file.name,
      fileType: file.type || getMimeType(file.name),
      fileData: fileDataUrl,
      storage: result ? result.storage : 'local',
      path: result ? result.path : null,
      fileSize: file.size,
      uploadedBy: (CU && CU.name) ? CU.name : 'Admin',
      uploadedAt: new Date().toISOString()
    };

    DB.vaultDocs.unshift(docRecord);
    saveDB();
    audit('Uploaded to Document Vault: ' + title + ' (' + vesselName + ')', 'var(--ok)');
    toast('Document saved to Vault: ' + title);

    closeModal('m-vault-upload');
    clearVaultUploadFile();
    renderVault();
  });
}

function previewVaultDoc(id) {
  var doc = (DB.vaultDocs || []).find(function(d){ return d.id === id; });
  if (!doc) {
    toast('Document record not found', 'var(--err)');
    return;
  }
  _activeVaultDocObj = doc;

  var titleEl = document.getElementById('vp-title');
  var subEl   = document.getElementById('vp-subtitle');
  var bodyEl  = document.getElementById('vp-viewer-body');
  var metaEl  = document.getElementById('vp-meta-info');

  if (titleEl) titleEl.textContent = doc.title || doc.fileName || 'Document Preview';
  if (subEl) {
    var vTag = (doc.vessel === '__other__' || doc.vessel === 'other') ? '🏢 Other / General Fleet' : ('🚢 ' + (doc.vesselName || vname(doc.vessel)));
    subEl.textContent = vTag + ' · ' + (doc.category || 'General') + (doc.refNo ? ' · Ref: ' + doc.refNo : '') + (doc.docDate ? ' · Date: ' + fmtDate(doc.docDate) : '');
  }
  if (metaEl) {
    metaEl.textContent = 'File: ' + doc.fileName + (doc.fileSize ? ' (' + (doc.fileSize/1024).toFixed(0) + ' KB)' : '') + (doc.uploadedBy ? ' · Uploaded by ' + doc.uploadedBy : '');
  }

  if (bodyEl) {
    var ext = (getExt(doc.fileName || '') || '').toLowerCase();
    var isImg = (doc.fileType && doc.fileType.startsWith('image/')) || ['jpg','jpeg','png','gif','webp','svg'].includes(ext);
    var isPdf = (doc.fileType === 'application/pdf') || ext === 'pdf';
    var isEml = ext === 'eml' || ext === 'msg';

    if (isImg) {
      bodyEl.innerHTML = '<img src="' + doc.fileData + '" style="max-width:100%;max-height:100%;object-fit:contain;padding:10px" alt="' + stripTags(doc.title) + '"/>';
    } else if (isPdf) {
      bodyEl.innerHTML = '<iframe src="' + doc.fileData + '#toolbar=1" style="width:100%;height:100%;border:none;background:#525659"></iframe>';
    } else if (isEml) {
      bodyEl.innerHTML = '<div style="padding:24px;background:var(--bg1);color:var(--t1);width:100%;height:100%;box-sizing:border-box;overflow-y:auto">' +
        '<div style="border-bottom:2px solid var(--accent);padding-bottom:12px;margin-bottom:16px">' +
          '<div style="font-size:18px;font-weight:800;color:var(--accent);margin-bottom:6px">✉️ ' + stripTags(doc.title) + '</div>' +
          '<div style="font-size:11px;color:var(--t2)"><strong>Category:</strong> ' + stripTags(doc.category) + ' | <strong>Vessel:</strong> ' + stripTags(doc.vesselName||doc.vessel) + '</div>' +
          (doc.refNo ? '<div style="font-size:11px;color:var(--t2)"><strong>Reference:</strong> ' + stripTags(doc.refNo) + '</div>' : '') +
          (doc.docDate ? '<div style="font-size:11px;color:var(--t3)"><strong>Date:</strong> ' + fmtDate(doc.docDate) + '</div>' : '') +
        '</div>' +
        (doc.notes ? '<div style="font-size:12px;color:var(--t1);line-height:1.5;white-space:pre-wrap">' + stripTags(doc.notes) + '</div>' : '<div style="font-size:12px;color:var(--t3)">Original .eml file attached. Click Download to open in Outlook/Mail client.</div>') +
      '</div>';
    } else {
      bodyEl.innerHTML = '<div style="padding:40px;text-align:center;color:#fff">' +
        '<div style="font-size:48px;margin-bottom:12px">📄</div>' +
        '<div style="font-size:16px;font-weight:700">' + stripTags(doc.fileName) + '</div>' +
        '<div style="font-size:12px;color:#94a3b8;margin-top:6px">This file type can be downloaded directly to your device.</div>' +
        '<button class="btn btn-primary" onclick="downloadActiveVaultDoc()" style="margin-top:16px">⬇ Download File</button>' +
        '</div>';
    }
  }

  openModal('m-vault-preview');
}

function openVaultDocInNewTab() {
  if (!_activeVaultDocObj || !_activeVaultDocObj.fileData) return;
  var w = window.open(_activeVaultDocObj.fileData, '_blank');
  if (!w) {
    var a = document.createElement('a');
    a.href = _activeVaultDocObj.fileData;
    a.target = '_blank';
    a.click();
  }
}

function downloadActiveVaultDoc() {
  if (!_activeVaultDocObj) return;
  downloadVaultDoc(_activeVaultDocObj.id);
}

function downloadVaultDoc(idOrVid, cat, idx) {
  // Overloaded: If called as downloadVaultDoc(id), downloads from DB.vaultDocs
  // If called as downloadVaultDoc(vid, cat, idx), downloads statutory vessel cert
  if (cat !== undefined && idx !== undefined) {
    var doc = getDocFromVault(idOrVid, cat, idx);
    if (!doc || !doc.data) { toast('No document data', 'var(--err)'); return; }
    triggerDownload(doc.data, doc.name || 'document.pdf');
    return;
  }

  var doc = (DB.vaultDocs || []).find(function(d){ return d.id === idOrVid; });
  if (!doc || !doc.fileData) {
    toast('File data not found', 'var(--err)');
    return;
  }
  var fname = doc.fileName || (doc.title.replace(/[^a-zA-Z0-9_-]/g, '_') + '.' + (getExt(doc.fileName)||'pdf'));
  triggerDownload(doc.fileData, fname);
}

function deleteVaultDoc(id) {
  var doc = (DB.vaultDocs || []).find(function(d){ return d.id === id; });
  if (!doc) return;

  var canAdmin = CU && (CU.role === 'master' || CU.role === 'admin');
  if (!canAdmin) {
    if (typeof requestStaffDeletion === 'function') {
      requestStaffDeletion('vaultDocs', id, doc.title + ' (' + doc.vesselName + ')');
    } else {
      uiAlert('Deletion rights are restricted to Fleet Master & Administrators. Staff must submit a deletion request.');
    }
    return;
  }

  if (!confirm('Are you sure you want to delete "' + doc.title + '" from the Document Vault?')) return;

  if (typeof stageRecentDeletion === 'function') {
    stageRecentDeletion('vaultDocs', doc, doc.title + ' (' + doc.vesselName + ')');
  }

  DB.vaultDocs = (DB.vaultDocs || []).filter(function(d){ return d.id !== id; });
  saveDB();
  audit('Deleted document from Vault: ' + doc.title, 'var(--err)');
  toast('Document deleted');
  renderVault();
}

function getMimeType(filename) {
  var ext = getExt(filename);
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'eml' || ext === 'msg') return 'message/rfc822';
  if (ext === 'docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (ext === 'xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  return 'application/octet-stream';
}
function getExt(filename) {
  if (!filename) return '';
  var parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length-1].toLowerCase() : '';
}

function getDocFromVault(vid, cat, idx) {
  /* v9.9: same list, same order as the folder shows (uploaded document first, then certificates filed there) */
  var v = DB.vessels.find(function(x){ return x && x.id === vid; });
  if (!v) return null;
  var md = v.mandatoryDocs || {};
  var list = [];
  if (String(cat).indexOf('custom-') === 0) {
    var cf = (DB.vaultFolders || []).filter(function (f) { return f && 'custom-' + f.id === cat; })[0]; if (!cf) return null;
    var cl = (cf.files || []).map(function (x) { return { name: x.name, data: x.data || x.url, type: x.type }; })
      ;
    (DB.certs || []).filter(function (c) { return c && c.vessel === cf.vessel && c.fileData && c.folder === cat; }).forEach(function (c) { cl = cl.concat(twCertFiles(c)); });
    return cl[idx || 0] || null;
  }
  if (cat !== 'certs' && md[cat] && !md[cat].bypassed && md[cat].data) list.push({name: md[cat].name, data: md[cat].data, type: md[cat].type});
  (DB.certs || []).filter(function(c){ return c && c.vessel === vid && c.fileData && twCertFolderOf(c.name, c) === cat; }).forEach(function(c){ list = list.concat(twCertFiles(c)); });
  return list[idx || 0] || null;
}

function triggerDownload(data, filename) {
  var a = document.createElement('a');
  a.href = data;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function downloadDoc(btn) {
  var vid = btn.getAttribute('data-vid');
  var cat = btn.getAttribute('data-cat');
  var idx = parseInt(btn.getAttribute('data-idx'));
  var doc = getDocFromVault(vid, cat, idx);
  if (!doc || !doc.data) { toast('No file stored for this document', 'var(--warn)'); return; }
  triggerDownload(doc.data, doc.name);
  toast('Downloading: ' + doc.name, 'var(--ok)');
  audit('Downloaded: ' + doc.name, 'var(--accent)');
}

function downloadFolder(vid, cat) {
  var v = DB.vessels.find(function(x){ return x.id === vid; });
  if (!v) return;
  var md = v.mandatoryDocs || {};
  var vesselCerts = DB.certs.filter(function(c){ return c.vessel === vid && c.fileData; });
  var docs = [];

  if (cat === 'certs') {
    docs = vesselCerts.map(function(c){ return {name:c.file, data:c.fileData}; });
  } else if (md[cat] && md[cat].data) {
    docs = [{name: md[cat].name, data: md[cat].data}];
  }

  if (!docs.length) { toast('No documents in this folder', 'var(--warn)'); return; }
  var delay = 0;
  docs.forEach(function(doc) {
    setTimeout(function(){ triggerDownload(doc.data, v.name + '_' + cat + '_' + doc.name); }, delay);
    delay += 400;
  });
  toast('Downloading ' + docs.length + ' file(s)...', 'var(--ok)');
  audit('Downloaded folder: ' + cat + ' for ' + v.name, 'var(--accent)');
}

function downloadVesselAll(vid) {
  var v = DB.vessels.find(function(x){ return x.id === vid; });
  if (!v) return;
  var md = v.mandatoryDocs || {};
  var vesselCerts = DB.certs.filter(function(c){ return c.vessel === vid && c.fileData; });
  var docs = [];

  ['registry','survey','fire','insurance','pi'].forEach(function(cat) {
    if (md[cat] && md[cat].data) {
      docs.push({name: v.name + '_' + cat + '_' + md[cat].name, data: md[cat].data});
    }
  });
  vesselCerts.forEach(function(c) {
    docs.push({name: v.name + '_cert_' + c.file, data: c.fileData});
  });

  if (!docs.length) { toast('No documents stored for ' + v.name, 'var(--warn)'); return; }
  var delay = 0;
  docs.forEach(function(doc) {
    setTimeout(function(){ triggerDownload(doc.data, doc.name); }, delay);
    delay += 400;
  });
  toast('Downloading all ' + docs.length + ' document(s) for ' + v.name + '...', 'var(--ok)');
  audit('Downloaded ALL documents for vessel: ' + v.name, 'var(--accent)');
}

function downloadAllDocuments() {
  var allDocs = [];
  DB.vessels.forEach(function(v) {
    var md = v.mandatoryDocs || {};
    ['registry','survey','fire','insurance','pi'].forEach(function(cat) {
      if (md[cat] && md[cat].data) {
        allDocs.push({name: v.name + '_' + cat + '_' + md[cat].name, data: md[cat].data});
      }
    });
    DB.certs.filter(function(c){ return c.vessel === v.id && c.fileData; }).forEach(function(c) {
      allDocs.push({name: v.name + '_cert_' + c.file, data: c.fileData});
    });
  });

  if (!allDocs.length) { toast('No documents stored yet. Upload documents when adding vessels.', 'var(--warn)'); return; }
  if (!confirm('Download all ' + allDocs.length + ' document(s) across all vessels? They will download one by one.')) return;

  var delay = 0;
  allDocs.forEach(function(doc) {
    setTimeout(function(){ triggerDownload(doc.data, doc.name); }, delay);
    delay += 500;
  });
  toast('Downloading ' + allDocs.length + ' document(s)...', 'var(--ok)');
  audit('Downloaded ALL vault documents (' + allDocs.length + ' files)', 'var(--err)');
}




/* which vault folder a certificate belongs in, by its name */
/* v9.11.4: a certificate can carry several files (main + extraFiles) */
function twCertFiles(c) {
  if (!c) return [];
  var ext = getExt(c.file || '') || 'pdf', out = c.fileData ? [{ name: (c.name || 'Cert') + '.' + ext, data: c.fileData, type: c.fileType, fileType: c.fileType, issue: c.issue, expiry: c.expiry }] : [];
  (c.extraFiles || []).forEach(function (f, i) { if (f && (f.data || f.url)) out.push({ name: (c.name || 'Cert') + ' (' + (out.length + 1) + ') — ' + (f.name || ''), data: f.data || f.url, type: f.type, fileType: f.type, issue: c.issue, expiry: c.expiry }); });
  return out;
}
function twCertFolderOf(name, c) {
  if (c && c.folder && c.folder !== 'auto') return c.folder;
  var n = String(name || '').toUpperCase();
  if (/REGIST(RY|RATION)/.test(n)) return 'registry';
  if (/P\s*&\s*I|P AND I|PROTECTION.*INDEMNITY/.test(n)) return 'pi';
  if (/H\s*&\s*M|HULL/.test(n)) return 'insurance';
  if (/FIRE|EXTINGUISH|FFA\b/.test(n)) return 'fire';
  if (/SURVEY|LOAD\s*LINE|SAFETY CONSTRUCTION|SEAWORTH/.test(n)) return 'survey';
  return 'certs';
}
