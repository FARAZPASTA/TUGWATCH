/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.86 — 📁 WORK FILES (part 1: data, details, letters)
   Pick the job + vessel (+ ports) → every letter and form is written from TugWatch
   (vessel, company, crew, certificates, port directory), the papers are pulled from the
   Vault / crew documents, and one pack is printed in the order the office wants.
   Jobs: Mobilisation · Survey · Voyage · New registry · Transfer of ownership.
   Wording and layout = the company's own formats; every sample value was replaced.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var W = window.TWWF = window.TWWF || {};
  var E = W.E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var $i = W.$i = function (id) { return document.getElementById(id); };
  var L = W.L = function (c) { return (DB[c] || []).filter(Boolean); };
  var td = W.td = function () { return typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10); };
  var me = W.me = function () { return window.CU ? (CU.name || CU.username || '') : ''; };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var parts = function (d) { var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? [m[1], m[2], m[3]] : null; };
  W.dLong = function (d) { var p = parts(d); return p ? p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0] : ''; };
  W.dDots = function (d) { var p = parts(d); return p ? p[2] + '.' + p[1] + '.' + p[0] : ''; };
  W.dDash = function (d) { var p = parts(d); return p ? p[2] + '-' + p[1] + '-' + p[0] : ''; };
  W.dSlash = function (d) { var p = parts(d); return p ? p[2] + '/' + p[1] + '/' + p[0] : ''; };
  var U = function (s) { return String(s == null ? '' : s).trim().toUpperCase(); };
  var num = function (s) { var m = String(s == null ? '' : s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? m[0] : ''; };

  /* ───────────── records ───────────── */
  W.vessel = function (id) { return L('vessels').filter(function (v) { return v.id === id; })[0] || null; };
  W.company = function (id) { return L('companies').filter(function (c) { return c.id === id; })[0] || null; };
  W.coOfVessel = function (v) { if (!v) return null; return W.company(v.company) || L('companies').filter(function (c) { return U(c.name) === U(v.ownerName || v.company); })[0] || null; };
  W.crewOf = function (vid) { return L('crew').filter(function (m) { return m.vessel === vid && !/sign.?off|signed off|left|ex.?crew|inactive|resigned/i.test(m.status || ''); }); };
  W.crewById = function (id) { return L('crew').filter(function (m) { return m.id === id; })[0] || null; };
  function fd(o) { o.formData = o.formData && typeof o.formData === 'object' ? o.formData : {}; return o.formData; }
  W.fd = fd;

  /* ───────────── ⚓ port directory ───────────── */
  W.ports = function () {
    if (!Array.isArray(DB.ports)) {
      DB.ports = [
        { id: 'p-sikka', name: 'SIKKA', group: 'Jamnagar', portOfficer: 'The Port Officer,\nGujarat Maritime Board,\nJamnagar Port.', payTo: 'PORT OFFICER,\nGUJARAT MARITIME BOARD,\nBEDI PORT, JAMNAGAR', cno: 'Jamnagar', surveyor: 'The Chief Surveyor / Surveying Authority',
          bank: { name: 'PORT OFFICER, GMB, JAMNAGAR.', account: '37045293445', ifsc: 'SBIN0060088', bank: 'STATE BANK OF INDIA, JAMNAGAR' }, bankBy: 'from the payment format', bankAt: '', emails: '', distances: { SANGHI: { nm: 78, hrs: 21 } }, notes: '' },
        { id: 'p-bedi', name: 'BEDI', group: 'Jamnagar', portOfficer: 'The Port Officer,\nGujarat Maritime Board,\nJamnagar Port.', payTo: 'PORT OFFICER,\nGUJARAT MARITIME BOARD,\nBEDI PORT, JAMNAGAR', cno: 'Jamnagar', surveyor: 'The Chief Surveyor / Surveying Authority',
          bank: { name: 'PORT OFFICER, GMB, JAMNAGAR.', account: '37045293445', ifsc: 'SBIN0060088', bank: 'STATE BANK OF INDIA, JAMNAGAR' }, bankBy: 'from the payment format', bankAt: '', emails: '', distances: {}, notes: '' },
        { id: 'p-sanghi', name: 'SANGHI', group: 'Porbandar', portOfficer: '', payTo: '', cno: 'Porbandar', surveyor: 'The Chief Surveyor / Surveying Authority', bank: {}, bankBy: '', bankAt: '', emails: '', distances: { SIKKA: { nm: 78, hrs: 21 } }, notes: 'Voyage letters to the CNO, GMB Porbandar.' }
      ];
    }
    return DB.ports.filter(Boolean);
  };
  W.port = function (name) { var n = U(name).replace(/\s+PORT$/, ''); return W.ports().filter(function (p) { return U(p.name) === n; })[0] || null; };
  W.portNames = function () { return W.ports().map(function (p) { return p.name; }).sort(); };
  W.isPld = function (co) { if (!co) return false; if (co.pld === undefined) return /EMERALD/i.test(co.name || ''); return !!co.pld; };

  /* ───────────── certificates (from the vessel's certificates) ───────────── */
  W.cert = function (vid, re) {
    var v = W.vessel(vid) || {}, md = v.mandatoryDocs || {};
    var c = L('certs').filter(function (x) { return x.vessel === vid && re.test(String(x.name || '')); }).sort(function (a, b) { return String(b.expiry || b.issue || '') < String(a.expiry || a.issue || '') ? -1 : 1; })[0];
    return c || null;
  };
  var CERT_RE = { reg: /REGIST/i, sur: /SURVEY/i, ins: /INSUR|POLICY|THIRD|3RD|P\s*&\s*I|WRECK/i };
  function certVal(vid, which, part) {
    var v = W.vessel(vid) || {}, md = v.mandatoryDocs || {}, mk = { reg: 'registry', sur: 'survey', ins: 'insurance' }[which], m = md[mk] || {};
    var c = W.cert(vid, CERT_RE[which]);
    if (part === 'by') return (c && (c.auth || c.issuedBy)) || m.auth || (which === 'ins' ? v.insurer || v.hmInsurer || '' : '');
    if (part === 'on') return W.dDots((c && c.issue) || m.issue || '');
    if (part === 'till') { var x = (c && c.expiry) || m.expiry || (which === 'ins' ? v.insexp : ''); return x ? W.dDots(x) : (which === 'reg' ? 'NA' : ''); }
    return '';
  }

  /* ───────────── 🧩 every blank the formats use ───────────── */
  /* [label, scope, getter, field-to-save] scope: v vessel · c company · j this work file · a automatic */
  var V = function (f) { return function (x) { return x.v ? x.v[f] : ''; }; };
  W.KEYS = {
    VESSEL: ['Vessel name (as written in letters)', 'v', function (x) { return x.v ? U((x.v.prefix ? x.v.prefix + ' ' : 'M.T. ') + x.v.name) : ''; }],
    REG_NO: ['Registration / B.P. No.', 'v', function (x) { return x.v ? (x.v.officialNo || x.v.regNum || x.v.regNo || ((x.v.mandatoryDocs || {}).registry || {}).regNo || '') : ''; }, 'officialNo'],
    PORT_OF_REGISTRY: ['Port of registry', 'v', V('portreg'), 'portreg'],
    GRT: ['Gross tonnage (GRT)', 'v', function (x) { return x.v ? num(x.v.grt) : ''; }, 'grt'],
    NRT: ['Net tonnage (NRT)', 'v', function (x) { return x.v ? num(x.v.nrt) : ''; }, 'nrt'],
    TYPE: ['Type of vessel', 'v', null], CATEGORY: ['Category', 'v', null],
    YEAR_BUILT: ['Year of build', 'v', V('built'), 'built'],
    BUILDER: ['Builder name', 'v', V('builder'), 'builder'], BUILDER_ADDRESS: ['Builder address', 'v', null], PLACE_OF_BUILD: ['Place of build', 'v', null],
    LOA: ['Length overall (m)', 'v', function (x) { return x.v ? num(x.v.len) : ''; }, 'len'], BREADTH: ['Breadth (m)', 'v', function (x) { return x.v ? num(x.v.bre) : ''; }, 'bre'],
    DEPTH: ['Depth (m)', 'v', function (x) { return x.v ? num(x.v.hgt) : ''; }, 'hgt'],
    HULL: ['Hull material', 'v', null], DECKS: ['Number of decks', 'v', null], BULKHEADS: ['Number of bulkheads', 'v', null],
    BHP: ['Total BHP', 'v', function (x) { return x.v ? num(x.v.hp) : ''; }, 'hp'],
    ENGINE_COUNT: ['No. of main engines', 'v', V('engineCount'), 'engineCount'], BHP_EACH: ['BHP per engine', 'v', V('engineBhpEach'), 'engineBhpEach'],
    RPM: ['Engine RPM', 'v', V('engineRpm'), 'engineRpm'], SPEED: ['Speed (knots)', 'v', function (x) { return x.v ? num(x.v.spd) : ''; }, 'spd'],
    PROPELLER: ['Propeller type (e.g. CONVENTIONAL, TWIN SCREW)', 'v', null], SHAFTS: ['No. of shafts', 'v', null], GEARING: ['Geared or direct driven', 'v', null],
    PROPULSION_MEANS: ['Means of propulsion (e.g. CONVENTIONAL)', 'v', null], PASSENGERS: ['Number of passengers (as per survey)', 'v', null],
    OTHER_MACHINERY: ['Details of other machinery', 'v', null], AGENT: ['Agent name & address (or N/A)', 'v', null],
    LAST_SURVEY: ['Place and date of last survey', 'v', function (x) { if (!x.v) return ''; var c = W.cert(x.v.id, /SURVEY/i), m = (x.v.mandatoryDocs || {}).survey || {}; var d = (c && c.issue) || m.issue; return d ? U(((c && c.place) || x.j.SURVEY_PORT || '') + ' ' + W.dDots(d)).trim() : ''; }],
    MASTER_SURVEY: ['Master as per survey (crew)', 'v', null], DRIVER_SURVEY: ['Engine driver as per survey (crew)', 'v', null],
    COMPANY: ['Company', 'c', function (x) { return x.c ? U(x.c.name) : ''; }],
    COMPANY_ADDRESS: ['Company address', 'c', function (x) { return x.c ? (x.c.address || x.c.addr || '') : ''; }],
    OWNER_NAME: ['Owner / proprietor / partner name', 'c', null], OWNER_ADDRESS: ['Owner address', 'c', function (x) { return x.c ? (x.c.address || x.c.addr || '') : ''; }],
    OCCUPATION: ['Owner occupation', 'c', function () { return 'BUSINESS'; }], RESIDENCE: ['Owner resident of (state)', 'c', function () { return 'GUJARAT'; }],
    DATE: ['Date of the letters', 'j', function () { return td(); }],
    FROM_PORT: ['From port', 'j', null], TO_PORT: ['To port', 'j', null], SURVEY_PORT: ['Place of survey', 'j', null], SURVEY_DATE: ['Proposed date of survey', 'j', null],
    SURVEY_TYPE: ['Survey type (Annual / Initial / Renewal…)', 'j', function () { return 'Annual'; }],
    DISTANCE: ['Distance (NM)', 'j', function (x) { var p = W.port(x.j.FROM_PORT), d = p && (p.distances || {})[U(x.j.TO_PORT)]; return d ? d.nm : ''; }],
    DURATION: ['Voyage duration (hrs)', 'j', function (x) { var p = W.port(x.j.FROM_PORT), d = p && (p.distances || {})[U(x.j.TO_PORT)]; return d ? d.hrs : ''; }],
    VOYAGE_KIND: ['Voyage (single / round and seasonal)', 'j', function () { return 'SINGLE'; }],
    SIGNATORY_NAME: ['Name of the person signing', 'j', function (x) { var s = W.sig(x.wf); return s ? U(s.name) : ''; }],
    FEE: ['Fee amount (₹)', 'j', function (x) { return x.wf && x.wf.job === 'survey' ? '1770.00' : ''; }], FEE_KIND: ['Fees for', 'j', function (x) { return x.wf && x.wf.job === 'survey' ? 'SURVEY' : 'REGISTRATION'; }],
    UTR: ['U.T.R. No.', 'j', null], TXN_DATE: ['Date of transaction', 'j', null], TXN_BANK: ['Paid from bank', 'j', null],
    PLACE: ['Place (where signed)', 'j', function () { return 'JAMNAGAR'; }], REG_PORT_NEW: ['Port where to register', 'j', function (x) { return x.v ? (x.v.portreg || '') : ''; }],
    PURCHASE_DATE: ['Purchased on', 'j', null], PRICE: ['Purchased for (₹)', 'j', null], CHARGES_AFTER: ['Charges borne by purchaser after (date)', 'j', null],
    DELIVERY_LOCATION: ['Delivery location (port)', 'j', null], SALE_DATE: ['Date of the sale deed', 'j', function () { return td(); }],
    SELLER_NAME: ['Seller (company / person)', 'j', null], SELLER_ADDRESS: ['Seller registered office', 'j', null], SELLER_PARTNER: ['Seller partner / authorised person', 'j', null],
    SELLER_PARTNER_ADDRESS: ['Seller partner office address', 'j', null], SELLER_PARTNER2: ['Seller 2nd partner (if any)', 'j', null],
    BUYER_NAME: ['Buyer (company / person)', 'j', null], BUYER_ADDRESS: ['Buyer registered office', 'j', null], BUYER_PARTNER: ['Buyer partner / authorised person', 'j', null],
    BUYER_PARTNER2: ['Buyer 2nd partner (if any)', 'j', null], BUYER_RESIDENCE: ['Buyer permanent residence', 'j', null], BUYER_BUSINESS: ['Buyer place of business', 'j', null]
  };
  /* defaults that are the same for most tugs (only used when nothing is saved) */
  var DEF = { TYPE: 'MOTOR TUG', CATEGORY: 'INLAND VESSEL', HULL: 'M.S STEEL', AGENT: 'N/A', PROPULSION_MEANS: 'CONVENTIONAL', GEARING: 'GEARED' };
  W.ctx = function (wf) {
    var v = W.vessel(wf.vessel), c = W.company(wf.company) || W.coOfVessel(v);
    return { wf: wf, v: v, c: c, j: wf.values || {} };
  };
  /* value of one blank: this file → saved on vessel / company → read from TugWatch → default */
  W.val = function (wf, k, x) {
    x = x || W.ctx(wf); var K = W.KEYS[k], vals = wf.values || {};
    if (vals[k] != null && vals[k] !== '') return vals[k];
    if (K && K[1] === 'v' && x.v && fd(x.v)[k] != null && fd(x.v)[k] !== '') return fd(x.v)[k];
    if (K && K[1] === 'c' && x.c && fd(x.c)[k] != null && fd(x.c)[k] !== '') return fd(x.c)[k];
    var g = K && K[2] ? K[2](x) : ''; if (g != null && g !== '') return String(g);
    return DEF[k] || '';
  };
  /* save an edited blank in the right place */
  W.setVal = function (wf, k, v) {
    var x = W.ctx(wf), K = W.KEYS[k] || ['', 'j'];
    if (K[1] === 'v' && x.v) { if (K[3] && !/^(VESSEL)$/.test(k)) x.v[K[3]] = v; else fd(x.v)[k] = v; }
    else if (K[1] === 'c' && x.c) fd(x.c)[k] = v;
    else { wf.values = wf.values || {}; wf.values[k] = v; }
  };
  /* computed blanks */
  W.calc = {
    DATE_LONG: function (wf, x) { return W.dLong(W.val(wf, 'DATE', x)); }, DATE_DOTS: function (wf, x) { return W.dDots(W.val(wf, 'DATE', x)); },
    DATE_DASH: function (wf, x) { return W.dDash(W.val(wf, 'DATE', x)); }, DATE_SLASH: function (wf, x) { return W.dSlash(W.val(wf, 'DATE', x)); },
    OWNER_COMPANY: function (wf, x) { return W.val(wf, 'COMPANY', x); },
    BUILDER_FULL: function (wf, x) { var a = W.val(wf, 'BUILDER', x), b = W.val(wf, 'BUILDER_ADDRESS', x); return U(a + (b ? '-' + b : '')); },
    OWNER_FULL: function (wf, x) { var n = W.val(wf, 'OWNER_NAME', x); return U((n ? 'MR. ' + n + ' PROP. OF ' : '') + W.val(wf, 'COMPANY', x) + ', ' + W.val(wf, 'OWNER_ADDRESS', x)); },
    BHP_TEXT: function (wf, x) { var n = +W.val(wf, 'ENGINE_COUNT', x) || 0, e = W.val(wf, 'BHP_EACH', x), t = W.val(wf, 'BHP', x), r = W.val(wf, 'RPM', x), s = W.val(wf, 'SPEED', x); return ((n > 1 && e ? e + '*' + n + '=' : '') + (t ? t + ' BHP' : '') + (r ? ' @ ' + r + ' RPM' : '') + (s ? ' ' + s + 'KNOT' : '')).trim(); },
    ENGINE_YEAR: function (wf, x) { var e = W.engines(x.v); return e.length ? e[0].year || '' : ''; },
    VOYAGE_KIND_HTML: function (wf, x) { return /ROUND|SEASON/i.test(W.val(wf, 'VOYAGE_KIND', x)) ? '<del>SINGLE</del> / ROUND AND SEASONAL' : 'SINGLE / <del>ROUND AND SEASONAL</del>'; },
    PERSONS: function (wf, x) { return String(W.crewList(wf, 'port').length || '').padStart(2, '0'); },
    CNO_OFFICE: function (wf, x) { var p = W.port(W.val(wf, 'FROM_PORT', x)); return U((p && p.cno) || 'Gandhinagar'); },
    REG_BY: function (wf, x) { return certVal(wf.vessel, 'reg', 'by'); }, REG_ON: function (wf, x) { return certVal(wf.vessel, 'reg', 'on'); }, REG_TILL: function (wf, x) { return certVal(wf.vessel, 'reg', 'till'); },
    SUR_BY: function (wf, x) { return certVal(wf.vessel, 'sur', 'by'); }, SUR_ON: function (wf, x) { return certVal(wf.vessel, 'sur', 'on'); }, SUR_TILL: function (wf, x) { return certVal(wf.vessel, 'sur', 'till'); },
    INS_BY: function (wf, x) { return certVal(wf.vessel, 'ins', 'by'); }, INS_ON: function (wf, x) { return certVal(wf.vessel, 'ins', 'on'); }, INS_TILL: function (wf, x) { return certVal(wf.vessel, 'ins', 'till'); }
  };
  W.get = function (wf, k, x) { x = x || W.ctx(wf); return W.calc[k] ? W.calc[k](wf, x) : W.val(wf, k, x); };

  /* engines (per engine block for Registry forms) */
  W.engines = function (v) {
    if (!v) return [];
    var e = fd(v).engines; if (Array.isArray(e) && e.length) return e;
    var n = +v.engineCount || 1, out = [];
    for (var i = 0; i < n; i++) out.push({ side: n === 2 ? (i ? 'STARBOARD SIDE ENGINE' : 'PORT SIDE ENGINE') : 'ENGINE ' + (i + 1), serial: '', model: v.engmodel || '', maker: '', year: '', cyl: '', bore: '', stroke: '', bhp: v.engineBhpEach || '' });
    return out;
  };
  /* signatories: anyone can sign */
  W.sigs = function () {
    var out = [], seen = {};
    L('companies').forEach(function (co) { (typeof twSigsOf === 'function' ? twSigsOf(co) : []).forEach(function (s) { var id = co.id + ':' + s.id; if (s && s.img && !seen[id]) { seen[id] = 1; out.push({ id: id, name: s.name || '', desig: s.desig || '', img: s.img, co: co.name }); } }); });
    return out;
  };
  W.sig = function (wf) { return W.sigs().filter(function (s) { return s.id === (wf && wf.sig); })[0] || null; };

  /* crew lists: two, from the real crew records (port office list + actual) */
  W.crewList = function (wf, which) {
    var all = W.crewOf(wf.vessel), ids = ((wf.crew || {})[which]) || null;
    if (!ids) return all;
    return ids.map(W.crewById).filter(Boolean);
  };

  /* ───────────── ✍️ the letters (wording from the company's formats) ───────────── */
  var P = function (t) { return '<p>' + t + '</p>'; };
  var TO = function (lines) { return '<p>To,<br>' + lines.map(function (l) { return l; }).join('<br>') + '</p>'; };
  var SIGN = function (lead) { return '<div class="wf-sign"><p>' + (lead || 'Yours faithfully,') + '</p><div class="wf-sigimg">{{@SIGN}}</div><p><b>For, {{COMPANY}},</b><br>Auth Signatory.</p></div>'; };
  var CNO = function (city) { return TO(['The Chief Nautical Officer,', 'Gujarat Maritime Board', city]); };
  var LINES = function (k) { return '{{@LINES:' + k + '}}'; };
  W.LETTERS = {
    mob_app: { t: 'Mobilisation application', lh: 1, html: '<p class="wf-r">Date: {{DATE_SLASH}}</p>' + CNO('Gandhinagar') + P('Respected sir,')
      + '<p class="wf-sub">SUB: REQUEST FOR MOBILIZATION PERMISSION OF<br>{{VESSEL}} REG. NO: {{REG_NO}}.</p>'
      + P('We request your kind self to grant Mobilization Permission of below Tug, we are enclosing herewith all necessary certificates.')
      + P('Name: <b>{{VESSEL}}</b> Reg. No. <b>{{REG_NO}}</b> from <b>{{FROM_PORT}}</b> Port to <b>{{TO_PORT}}</b> Port,')
      + P('Hope your kind co-operation in this regards at the earliest and we shall be much obliged.') + SIGN('Thanking you,') },
    mob_und1: { t: 'Undertaking 1 (intimation)', lh: 1, html: '<p class="wf-r">Dated: {{DATE_SLASH}}</p>' + CNO('Gandhinagar.') + P('Respected Sir,')
      + '<p class="wf-sub">SUB : Mobilization of {{VESSEL}} – {{REG_NO}} from {{FROM_PORT}} Port To {{TO_PORT}} Port.</p>'
      + P('We would like to inform your goodselves that we want to mobilize our Tug {{VESSEL}} from {{FROM_PORT}} Port to {{TO_PORT}} Port for plying.') + SIGN() },
    mob_und2: { t: 'Undertaking 2', lh: 1, html: '<p class="wf-r">Date: {{DATE_SLASH}}</p>' + CNO('Gandhinagar.') + P('Respected Sir,')
      + '<p class="wf-sub">SUB : Undertaking for Mobilization of {{VESSEL}} – {{REG_NO}} from {{FROM_PORT}} Port To {{TO_PORT}} Port.</p>'
      + P('We hereby undertake as follows.') + '<ol><li>All requisite certificates are in order and are valid</li><li>All LSA/FFA and Navigational/Engine equipment\'s are in order.</li>'
      + '<li>The liability in case of any untoward incident at sea or at the port, either before the commencement of the voyage, during or till the vessel reaches the final port of call, solely rests with your organization and that GMB would be absolved of the same and does not absolve the Owner/Master of statutory responsibilities as per prevailing rules and regulations.</li></ol>' + SIGN() },
    voy_request: { t: 'Request for voyage permission', lh: 1, html: '<p>Date: {{DATE_LONG}}</p>' + CNO('{{CNO_OFFICE}}') + P('Dear Sir,')
      + '<p class="wf-sub">SUB: REQUEST LETTER FOR VOYAGE PERMISSION OF {{VESSEL}} {{REG_NO}}</p>'
      + P('We request your kind self to give single voyage permission of below Tug, we are herewith enclosing voyage form and all necessary certificates as per the voyage form.')
      + P('Name: <b>{{VESSEL}}</b> Reg. No. <b>{{REG_NO}}</b> from <b>{{FROM_PORT}}</b> Port to <b>{{TO_PORT}}</b> Port.')
      + P('We will pay the Single Voyage Charge and produce the receipt.') + P('Hope your kind co-operation in this regards at the earliest and we shall be much obliged.') + P('Thanking you,') + SIGN() },
    voy_undertaking: { t: 'Undertaking (voyage)', lh: 1, html: '<p>Date: {{DATE_LONG}}</p>' + CNO('{{CNO_OFFICE}}') + P('Dear Sir,')
      + '<p class="wf-sub">Sub: Undertaking for sailing from port of {{FROM_PORT}} to {{TO_PORT}}</p>'
      + P('I {{SIGNATORY_NAME}} authorized representative of M/s. {{COMPANY}} hereby pledge and undertaking that {{VESSEL}} Reg. No. {{REG_NO}} will sail out from port of {{FROM_PORT}} to {{TO_PORT}} Port and will comply with all of relevant rules and regulations as laid by DG Shipping including compliance of MS Notice 03 of 2008 and or 08 of 2013 A’s May be applicable. I have checked all LSA/FFA/Navigational Equipment/Hull and Machinery, Manning compliance and found to be seaworthy and fit for above mentioned voyage.')
      + P('We undertaking that all information provided are true.') + P('Statutory permission from all other authorities will be taken as applicable under various rules and regulations.') + SIGN() },
    voy_form_a: { t: 'Voyage form (Form A)', lh: 0, form: 'voy_form_a', after: '<div class="wf-sign wf-seal">{{@SIGN}}</div>' },
    crew_port: { t: 'Crew list (submitted to the port office)', lh: 1, crew: 'port' },
    crew_actual: { t: 'Crew list (actual on board)', lh: 1, crew: 'actual', internal: 1 },
    survey_form1: { t: 'Request application (Form No. 1)', lh: 0, form: 'survey_form1', after: '<div class="wf-sign wf-seal">{{@SIGN}}</div>' },
    survey_annex: { t: 'Annexure to Form No. 2 (record of equipment)', lh: 0, form: 'survey_annex' },
    pay_pld: { t: 'Fees — deduct from PLD account', lh: 1, html: '<p>DATE: {{DATE_LONG}}</p>' + TO(['The Port Officer', 'Gujarat Maritime Board', LINES('PORT_OFFICER_CITY')])
      + '<p class="wf-sub">Subject: Request to Deduct {{FEE_KIND_TITLE}} Fees from {{COMPANY_TITLE}} PLD Account</p>' + P('Dear Sir,')
      + P('This is to inform you that the {{FEE_KIND_TITLE}} fees for the following tug vessels may please be deducted from {{COMPANY_TITLE}} – PLD Account:')
      + '<ol><li><b>{{VESSEL}}. {{REG_NO}}</b></li></ol>' + P('You may deduct the {{FEE_KIND_TITLE}} fees as per your schedule.')
      + P('We kindly request you to process and deduct all applicable {{FEE_KIND_TITLE}} fees for the above-mentioned tugs from {{COMPANY_TITLE}}’s PLD Account.') + P('THANKING YOU.')
      + '<div class="wf-sign"><p>YOURS FAITHFULLY,</p><div class="wf-sigimg">{{@SIGN}}</div><p><b>{{COMPANY}}</b><br>AUTHORISED SIGNATORY.</p></div>' },
    pay_online: { t: 'Fees — online payment (non-PLD)', lh: 0, html: '<p class="wf-r">DATE: {{DATE_DOTS}}</p>' + '<p>TO,<br>' + LINES('PAY_TO') + '</p>'
      + '<p class="wf-sub">SUB: - {{FEE_KIND}} FEES.</p><p><b>REF: - UNIT NAME {{VESSEL}} REG. NO./B.P. NO. {{REG_NO}}</b></p><p>RESPECTED SIR,</p>'
      + P('We have remitted the charges by NEFT/IMPS/RTGS to your accounts as per details given below.')
      + '<table class="wf-t"><tr><th>SN</th><th>PARTICULARS</th><th>DETAILS</th></tr><tr><td>1</td><td>BENEFICIARY NAME</td><td>{{BANK_NAME}}</td></tr><tr><td>2</td><td>BENEFICIARY ACCOUNT NO</td><td>{{BANK_ACCOUNT}}</td></tr>'
      + '<tr><td>3</td><td>I.F.S.C. CODE</td><td>{{BANK_IFSC}}</td></tr><tr><td>4</td><td>BENEFICIARY BANK</td><td>{{BANK_BANK}}</td></tr><tr><td>5</td><td>REMITTED AMOUNT</td><td>{{FEE}}/-</td></tr>'
      + '<tr><td>6</td><td>BANK</td><td>{{TXN_BANK}}</td></tr><tr><td>7</td><td>U.T.R. NO</td><td>{{UTR}}</td></tr><tr><td>8</td><td>DATE OF TRANSACTION</td><td>{{TXN_DATE_DOTS}}</td></tr></table>'
      + '<p>THANKING YOU.</p><div class="wf-sign"><p>YOURS FAITHFULLY,</p><div class="wf-sigimg">{{@SIGN}}</div><p><b>For, {{COMPANY}}</b></p></div>' },
    reg_request: { t: 'Request for issuance of registry', lh: 1, html: '<p>DATE: {{DATE_LONG}}</p>' + TO(['The Chief Nautical Officer,', 'Gujarat Maritime Board', 'Gandhinagar'])
      + '<p class="wf-sub">Subject: Request for Issuance of Registry – {{VESSEL}} {{REG_NO}}</p>' + P('Dear Sir,')
      + P('We kindly request you to issue the registry for our newly built Tug Boat constructed at {{PLACE_OF_BUILD}} by {{BUILDER}}.')
      + P('The details of the vessel are as follows:') + P('Name: <b>{{VESSEL}}</b><br>Registered Number: <b>{{REG_NO}}</b>')
      + P('We request you to kindly initiate the process and issue the registry at the earliest.') + P('Thank you for your assistance.')
      + '<div class="wf-sign"><p>YOURS FAITHFULLY,</p><div class="wf-sigimg">{{@SIGN}}</div><p><b>{{COMPANY}}</b><br>AUTHORISED SIGNATORY.</p></div>' },
    mortgage: { t: 'Declaration of mortgage status', lh: 1, html: '<p>Date: {{DATE_LONG}}</p>' + TO(['The Port Officer,', '{{REG_PORT_TITLE}} Port,', 'Gujarat.'])
      + '<p class="wf-sub">Subject: Declaration Regarding Mortgage Status of Vessel {{VESSEL}} (Reg. No: {{REG_NO}})</p>' + P('Dear Sir,')
      + P('This is to formally inform you that the Vessel {{VESSEL}}, bearing Registration No: {{REG_NO}}, does not have any existing mortgage as on date.')
      + P('Should we decide to mortgage the Vessel in the future, we shall duly inform your office prior to proceeding with any such arrangement and ensure all required formalities are completed in compliance with applicable regulations.')
      + P('Kindly take this on record.') + P('Thanking you,') + '<div class="wf-sign"><div class="wf-sigimg">{{@SIGN}}</div><p><b>For, {{MORTGAGE_COMPANY}}</b><br>AUTHORISED SIGNATORY</p></div>' },
    form3: { t: 'Form No. 3 — Declaration of ownership (to be notarized)', lh: 0, html: '<div class="wf-c"><b>FORM No. 3</b><br><b>Declaration of Ownership</b><br>[see rule 5(1)(a)]</div>'
      + '<p class="wf-j">I/We <b>{{F3_OWNER}}</b> residing permanently at <b>{{F3_RESIDENCE}}</b> having original place of business at <b>{{F3_BUSINESS}}</b> do hereby declare that vessel named <b>{{VESSEL}}</b> was built at <b>{{PLACE_OF_BUILD}}</b> in the year <b>{{YEAR_BUILT}}</b> and was purchased by me on <b>{{PURCHASE_DATE_DOTS}}</b> for rupees <b>{{PRICE}}</b> and wish to have the same registered in my name at the port of <b>{{REG_PORT_NEW}}</b> and that I am the owner of the same.</p>'
      + '<p class="wf-r" style="margin-top:40px">Signature of Owner</p><p>Made and subscribed the ________ day of ____________ 20____ by the above named <b>{{F3_OWNER}}</b> in the presence of ______________________</p>'
      + '<p class="wf-r" style="margin-top:40px">Signature of Magistrate or Notary Public or Registering Authority</p><p><i>Note: The declaration shall be made before a Magistrate or a Notary Public or a registering Authority.</i></p>' },
    reg_form1: { t: 'Form No. 1 — Book of registration', lh: 0, special: 'reg_form1' },
    reg_form2: { t: 'Form No. 2 — Application for registration', lh: 0, special: 'reg_form2' },
    delivery_note: { t: 'Delivery note', lh: 0, html: '<div class="wf-c"><b><u>DELIVERY NOTE</u></b></div>'
      + '<p class="wf-j">This sale deed is made on <b>{{SALE_DATE_DOTS}}</b> at <b>{{PLACE}}</b> between <b>{{SELLER_NAME}}</b> having its registered office at <b>{{SELLER_ADDRESS}}</b>, THROUGH ITS PARTNER <b>{{SELLER_PARTNER}}</b> HAVING ITS OFFICE AT <b>{{SELLER_PARTNER_ADDRESS}}</b> for sale of our <b>{{VESSEL}}</b> Reg. No. <b>{{REG_NO}}</b> on following terms and conditions:</p>'
      + '<ol class="wf-j"><li>Seller <b>{{SELLER_NAME}}</b> is the lawful owner of the said Motor Tug and wants to sell and is authorized to sell the said Motor Tug, and the purchaser/s <b>{{BUYER_NAME}}</b> wants to purchase the said Tug Boat.</li>'
      + '<li>The Said Motor Tug is sold on “as is where is” basis, at <b>{{DELIVERY_LOCATION}}</b> Port free from any charge and / or encumbrance and physical custody of the said Motor Tug is handed over from seller to buyer and buyer has taken over physical custody of the said Motor Tug.</li>'
      + '<li>All dues such as customs charges, port trust charges, Govt., Semi-Govt. charges, etc. incurred before the date of transfer shall be borne by the owner, and all charges after <b>{{CHARGES_AFTER_DOTS}}</b> shall be borne by the purchaser.</li>'
      + '<li>All expenses in connection with sale/transfer of ownership shall be borne by the buyer &amp; seller shall provide the necessary papers/documents for affecting the said transfer.</li>'
      + '<li>The purchaser shall apply for the sale transfer of ownership of the said Motor Tug after making full payment and purchaser will bear the cost of transfer. The seller will sign, will remain present, and will give all necessary statements before proper authority and co-operate to transfer the registration in favor of purchaser.</li></ol>'
      + '<p><b><u>Schedule of Tug Boat</u></b></p><table class="wf-kv"><tr><td>Name of Tug Boat</td><td>{{VESSEL}}</td></tr><tr><td>Nature of the Craft</td><td>{{TYPE}}</td></tr><tr><td>Year of Built</td><td>{{YEAR_BUILT}}</td></tr><tr><td>Registration No.</td><td>{{REG_NO}}</td></tr>'
      + '<tr><td>Port of Registry</td><td>{{PORT_OF_REGISTRY}}</td></tr><tr><td>Length</td><td>{{LOA}} MTR</td></tr><tr><td>Breadth</td><td>{{BREADTH}} MTR</td></tr><tr><td>Depth</td><td>{{DEPTH}} MTR</td></tr><tr><td>Gross Ton</td><td>{{GRT}}</td></tr><tr><td>Registered Ton</td><td>{{NRT}}</td></tr></table>'
      + '<table class="wf-2s"><tr><td>For, <b>{{SELLER_NAME}}</b><br><br><br>MR. {{SELLER_PARTNER}}<br>Partner<br>(SELLER)</td><td>{{@IF:SELLER_PARTNER2}}For, <b>{{SELLER_NAME}}</b><br><br><br>MR. {{SELLER_PARTNER2}}<br>Partner<br>(SELLER){{@ENDIF}}</td></tr>'
      + '<tr><td>For, <b>{{BUYER_NAME}}</b><br><br><br>MR. {{BUYER_PARTNER}}<br>(BUYER)</td><td>{{@IF:BUYER_PARTNER2}}For, <b>{{BUYER_NAME}}</b><br><br><br>MR. {{BUYER_PARTNER2}}<br>(BUYER){{@ENDIF}}</td></tr></table>' }
  };
  /* small computed helpers used by the letters */
  Object.assign(W.calc, {
    FEE_KIND_TITLE: function (wf, x) { var s = W.val(wf, 'FEE_KIND', x).toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); },
    COMPANY_TITLE: function (wf, x) { return String(W.val(wf, 'COMPANY', x)).toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); },
    PORT_OFFICER_CITY: function (wf, x) { var p = W.port(W.payPort(wf, x)); var po = p && p.portOfficer ? p.portOfficer.split('\n').slice(-1)[0] : ''; return po.replace(/,$/, '') || 'Jamnagar Port'; },
    PAY_TO: function (wf, x) { var p = W.port(W.payPort(wf, x)); return (p && p.payTo) || ''; },
    BANK_NAME: function (wf, x) { var p = W.port(W.payPort(wf, x)); return p && p.bank ? p.bank.name || '' : ''; },
    BANK_ACCOUNT: function (wf, x) { var p = W.port(W.payPort(wf, x)); return p && p.bank ? p.bank.account || '' : ''; },
    BANK_IFSC: function (wf, x) { var p = W.port(W.payPort(wf, x)); return p && p.bank ? p.bank.ifsc || '' : ''; },
    BANK_BANK: function (wf, x) { var p = W.port(W.payPort(wf, x)); return p && p.bank ? p.bank.bank || '' : ''; },
    TXN_DATE_DOTS: function (wf, x) { var d = W.val(wf, 'TXN_DATE', x); return parts(d) ? W.dDots(d) : d; },
    PURCHASE_DATE_DOTS: function (wf, x) { var d = W.val(wf, 'PURCHASE_DATE', x); return parts(d) ? W.dDots(d) : d; },
    SALE_DATE_DOTS: function (wf, x) { var d = W.val(wf, 'SALE_DATE', x); return parts(d) ? W.dDots(d) : d; },
    CHARGES_AFTER_DOTS: function (wf, x) { var d = W.val(wf, 'CHARGES_AFTER', x); return parts(d) ? W.dDots(d) : d; },
    REG_PORT_TITLE: function (wf, x) { var p = W.val(wf, 'PORT_OF_REGISTRY', x) || W.val(wf, 'REG_PORT_NEW', x); p = U(p).replace(/\s*PORT$/, ''); var o = W.port(p); return o && o.group ? o.group : p.charAt(0) + p.slice(1).toLowerCase(); },
    MORTGAGE_COMPANY: function (wf, x) { return wf.job === 'transfer' ? U(W.val(wf, 'SELLER_NAME', x)) : W.val(wf, 'COMPANY', x); },
    F3_OWNER: function (wf, x) { return wf.job === 'transfer' ? U(W.val(wf, 'BUYER_PARTNER', x) ? W.val(wf, 'BUYER_PARTNER', x) + ', ' + W.val(wf, 'BUYER_NAME', x) : W.val(wf, 'BUYER_NAME', x)) : W.calc.OWNER_FULL(wf, x).split(',')[0]; },
    F3_RESIDENCE: function (wf, x) { return U(wf.job === 'transfer' ? W.val(wf, 'BUYER_RESIDENCE', x) : W.val(wf, 'OWNER_ADDRESS', x)); },
    F3_BUSINESS: function (wf, x) { return U(wf.job === 'transfer' ? (W.val(wf, 'BUYER_BUSINESS', x) || W.val(wf, 'BUYER_ADDRESS', x)) : W.val(wf, 'COMPANY_ADDRESS', x)); }
  });
  /* which port's office / bank the fees go to */
  W.payPort = function (wf, x) { return W.val(wf, wf.job === 'survey' ? 'SURVEY_PORT' : wf.job === 'voyage' ? 'FROM_PORT' : 'REG_PORT_NEW', x) || W.val(wf, 'PORT_OF_REGISTRY', x); };

  /* ───────────── rendering a letter ───────────── */
  /* mode 'print' → values; mode 'edit' → yellow blanks that can be clicked */
  W.fill = function (wf, html, mode, x) {
    x = x || W.ctx(wf);
    html = html.replace(/\{\{@IF:([A-Z0-9_]+)\}\}([\s\S]*?)\{\{@ENDIF\}\}/g, function (_, k, inner) { return W.get(wf, k, x) ? inner : ''; });
    html = html.replace(/\{\{@LINES:([A-Z0-9_]+)\}\}/g, function (_, k) { var v = W.get(wf, k, x); return v ? E(v).replace(/\n/g, '<br>') : (mode === 'edit' ? '<span class="wf-b wf-empty" data-k="@port">⚓ set in Ports &amp; offices</span>' : ''); });
    html = html.replace(/\{\{@SIGN\}\}/g, function () { return W.signHtml(wf, x); });
    html = html.replace(/\{\{@ENG\}\}/g, function () { return mode === 'edit' ? '<span class="wf-b wf-empty" data-k="@ENG">⚙️ engine details</span>' : ''; });
    return html.replace(/\{\{([A-Z0-9_]+)\}\}/g, function (_, k) {
      var v = W.get(wf, k, x), raw = /_HTML$/.test(k);
      if (mode !== 'edit') return raw ? v : E(v);
      var base = W.KEYS[k] ? k : (W.KEYS[k.replace(/_(DOTS|LONG|DASH|SLASH|TITLE)$/, '')] ? k.replace(/_(DOTS|LONG|DASH|SLASH|TITLE)$/, '') : '');
      if (raw) return v;
      return '<span class="wf-b' + (v ? '' : ' wf-empty') + '"' + (base ? ' data-k="' + base + '"' : '') + ' title="' + E((W.KEYS[base] || [k])[0]) + '">' + (v ? E(v) : '&nbsp;' + E((W.KEYS[base] || [k])[0]) + '&nbsp;') + '</span>';
    });
  };
  W.signHtml = function (wf, x) {
    var s = W.sig(wf), co = x.c, stamp = wf.noStamp ? '' : co && (co.stampImage || co.stamp);
    var clean = function (u) { return String(u || '').split('#')[0]; };
    return (s && !wf.noSign ? '<img class="wf-s-img" src="' + E(clean(s.img)) + '">' : '<span class="wf-s-gap"></span>') + (stamp ? '<img class="wf-s-stamp" src="' + E(clean(stamp)) + '">' : '');
  };
  /* blanks used by a letter (for the details panel) */
  W.keysOf = function (wf, lk) {
    var L2 = W.LETTERS[lk], h = W.letterSource(wf, lk), out = {};
    (h.match(/\{\{([A-Z0-9_@:]+)\}\}/g) || []).forEach(function (m) { var k = m.slice(2, -2); if (k[0] === '@') { var kk = k.split(':')[1]; if (kk && W.KEYS[kk]) out[kk] = 1; return; } var b = W.KEYS[k] ? k : k.replace(/_(DOTS|LONG|DASH|SLASH|TITLE)$/, ''); if (W.KEYS[b]) out[b] = 1; DEPS[k] && DEPS[k].forEach(function (d) { out[d] = 1; }); });
    return Object.keys(out);
  };
  var DEPS = { DATE_LONG: ['DATE'], DATE_DOTS: ['DATE'], DATE_DASH: ['DATE'], DATE_SLASH: ['DATE'], OWNER_COMPANY: ['COMPANY'], BUILDER_FULL: ['BUILDER', 'BUILDER_ADDRESS'],
    OWNER_FULL: ['OWNER_NAME', 'OWNER_ADDRESS', 'COMPANY'], BHP_TEXT: ['ENGINE_COUNT', 'BHP_EACH', 'BHP', 'RPM', 'SPEED'], VOYAGE_KIND_HTML: ['VOYAGE_KIND'], CNO_OFFICE: ['FROM_PORT'],
    FEE_KIND_TITLE: ['FEE_KIND'], COMPANY_TITLE: ['COMPANY'], TXN_DATE_DOTS: ['TXN_DATE'], PURCHASE_DATE_DOTS: ['PURCHASE_DATE'], SALE_DATE_DOTS: ['SALE_DATE'], CHARGES_AFTER_DOTS: ['CHARGES_AFTER'],
    REG_PORT_TITLE: ['PORT_OF_REGISTRY'], MORTGAGE_COMPANY: ['COMPANY'], F3_OWNER: ['OWNER_NAME', 'BUYER_NAME', 'BUYER_PARTNER'], F3_RESIDENCE: ['OWNER_ADDRESS', 'BUYER_RESIDENCE'], F3_BUSINESS: ['COMPANY_ADDRESS', 'BUYER_BUSINESS', 'BUYER_ADDRESS'] };
  W.DEPS = DEPS;
  W.letterSource = function (wf, lk) {
    var L2 = W.LETTERS[lk]; if (!L2) return '';
    if (L2.form) return (window.TW_WF_FORMS || {})[L2.form] + (L2.after || '');
    if (L2.crew) return W.crewHtml(wf, L2.crew);
    if (L2.special === 'reg_form1') return W.regForm1(wf);
    if (L2.special === 'reg_form2') return W.regForm2(wf);
    return L2.html || '';
  };
  /* annexure values come from the vessel (copied every year) */
  W.annexFill = function (wf, h, mode) {
    var v = W.vessel(wf.vessel), a = v ? (fd(v).annex = fd(v).annex || {}) : {};
    return h.replace(/\{\{(ANX_[0-9_]+)\}\}/g, function (_, k) {
      var val = a[k] || '';
      return mode === 'edit' ? '<span class="wf-b wf-anx' + (val ? '' : ' wf-empty') + '" data-anx="' + k + '">' + (val ? E(val) : '&nbsp;') + '</span>' : E(val);
    });
  };
  W.render = function (wf, lk, mode) {
    var x = W.ctx(wf), h = W.letterSource(wf, lk);
    if (/ANX_/.test(h)) h = W.annexFill(wf, h, mode);
    return W.fill(wf, h, mode, x);
  };

  /* crew list (both lists use the same layout) */
  W.crewHtml = function (wf, which) {
    var L3 = W.crewList(wf, which);
    var rows = L3.map(function (m, i) { return '<tr><td>' + String(i + 1).padStart(2, '0') + '.</td><td>' + E(U(m.name)) + '</td><td>' + E(U(m.role || m.rank || '')) + '</td></tr>'; }).join('');
    return '<p><b>Date: {{DATE_LONG}}</b></p><div class="wf-c"><b><u>CREW LIST TUG {{VESSEL}}</u></b><br><b>OFFICIAL NO. {{REG_NO}}.</b>' + (which === 'actual' ? '<br><small>(actual crew on board — internal)</small>' : '') + '</div>'
      + '<table class="wf-t"><tr><th style="width:12%">Sr.No.</th><th>NAME</th><th style="width:38%">RANK</th></tr>' + (rows || '<tr><td colspan="3" style="text-align:center;color:#b45309">No crew on this vessel in TugWatch</td></tr>') + '</table>'
      + '<div class="wf-sign"><div class="wf-sigimg">{{@SIGN}}</div><p><b>For, {{COMPANY}},</b><br>AUTH SIGNATORY</p></div>';
  };
  /* Registry Form No. 1 & 2 (engine blocks repeat per engine) */
  function engineBlock(e) {
    return '<p><b><u>' + E(e.side || 'ENGINE') + '</u></b></p><table class="wf-kv">'
      + [['Internal combustion engine Serial No', e.serial], ['Description:- MODEL', e.model], ['No off sets', e.sets || '1'], ['MADE', e.maker], ['Year of Make', e.year], ['No. of cylinders per set', e.cyl ? e.cyl + ' CYLINDERS' : ''],
        ['Diameter of cylinder', e.bore ? e.bore + ' MM' : ''], ['Stroke', e.stroke ? e.stroke + ' MM' : ''], ['N.H.P. B.H.P. I.H.P.', e.bhp ? e.bhp + ' BHP' : '']]
        .map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + (r[1] ? E(U(r[1])) : '{{@ENG}}') + '</td></tr>'; }).join('') + '</table>';
  }
  W.engineBlocks = function (wf) { return W.engines(W.vessel(wf.vessel)).map(engineBlock).join(''); };
  W.regForm1 = function (wf) {
    var pt = U(W.val(wf, 'PROPULSION_TYPE') || 'OIL ENGINE'), opts = ['Oil engine', 'Electric', 'Battery', 'Solar', 'other'];
    var ptHtml = opts.map(function (o) { return U(o) === pt || (pt === 'OIL ENGINE' && o === 'Oil engine') ? '<b>' + o + '</b>' : '<del>' + o + '</del>'; }).join(' or ');
    return '<div class="wf-c"><b>FORM No. 1</b><br><b>[see rules 5(4) and 5(10)]</b><br><b>BOOK OF REGISTRATION</b></div><table class="wf-kv">'
      + '<tr><td>Registration Number</td><td>{{REG_NO}}</td></tr><tr><td>Name of Vessel</td><td>{{VESSEL}}</td></tr><tr><td>Port of Registry / Year of Registry</td><td>{{PORT_OF_REGISTRY}} {{YEAR_OF_REGISTRY}}</td></tr>'
      + '<tr><td>Name of the Owner</td><td>{{OWNER_FULL_NAME}}</td></tr><tr><td>Address of owner</td><td>{{OWNER_ADDRESS}}</td></tr></table>'
      + '<p><b>DESCRIPTION OF INLAND VESSEL:</b> TUG BOAT</p><table class="wf-kv"><tr><td>Type of Vessel Cargo or Passenger etc. Category</td><td>{{TYPE}}</td></tr><tr><td>Gross Tonnage / Registered Tonnage</td><td>{{GRT}} TON / {{NRT}} TON</td></tr></table>'
      + '<p><b>PARTICULARS OF VESSELS</b></p><table class="wf-kv"><tr><td>Length overall</td><td>{{LOA}} MTR</td></tr><tr><td>Breadth Extreme</td><td>{{BREADTH}} MTR</td></tr><tr><td>Depth of underside of deck amid ships, at side</td><td>{{DEPTH}} MTR</td></tr>'
      + '<tr><td>Builder Name and Address</td><td>{{BUILDER_FULL}}</td></tr><tr><td>Year of Built</td><td>{{YEAR_BUILT}}</td></tr><tr><td>Type of Hull wood, steel, etc.</td><td>{{HULL}}</td></tr><tr><td>Number of Decks</td><td>{{DECKS}}</td></tr><tr><td>No. of Bulkheads</td><td>{{BULKHEADS}}</td></tr></table>'
      + '<p><b>TRANSACTION</b></p><table class="wf-t"><tr><th>Name of person from whom title is derived</th><th>No. of shares affected</th><th>Date of and hour of Registry</th></tr><tr><td style="height:28px"></td><td></td><td></td></tr></table>'
      + W.engineBlocks(wf)
      + '<p><b>PROPULSION</b></p><table class="wf-kv"><tr><td>NO OF SHAFT</td><td>{{SHAFTS}}</td></tr><tr><td>Propeller Type: Single screw or twin screw or side quarter or Steerable Rudder propeller or Voith or Waterjet or OBM etc.</td><td>{{PROPELLER}}</td></tr>'
      + '<tr><td>Revolution per minute (RPM)</td><td>{{RPM}} RPM</td></tr><tr><td>Speed of Vessel</td><td>{{SPEED}} KNOTS</td></tr><tr><td>Propulsion geared or direct driven</td><td>{{GEARING}}</td></tr><tr><td>Propulsion type</td><td>' + ptHtml + '</td></tr></table>'
      + '<p><b>REGISTERING AUTHORITY :</b> GUJARAT MARITIME BOARD- {{REG_PORT_NEW}} PORT<br>Date</p><p><b>SUBSEQUENT TO REGISTRATION</b></p>'
      + '<table class="wf-t"><tr><th>Nature and Date of transaction</th><th>Name, residence and occupation of transferee or mortgagee or other person acquiring title or power</th><th>Number of transaction</th></tr><tr><td style="height:28px"></td><td></td><td></td></tr></table>';
  };
  W.regForm2 = function (wf) {
    return '<div class="wf-c"><b>Form No. 2</b><br><b>Application for Registration</b><br>[see rule 4]</div><p><b>To,<br>The Registering Authority,</b></p>'
      + '<p class="wf-j">I, <b>{{OWNER_NAME}}</b> Resident of <b>{{RESIDENCE}} PROP. OF M/S {{COMPANY}}.</b> being the Owner or Master of an Inland Vessel <b>{{VESSEL_SHORT}} REGISTERED NO : {{REG_NO}}</b> hereby request that the said vessel be registered at the <b>GMB-{{REG_PORT_NEW}} PORT</b></p>'
      + '<p>I agree to pay such fees as may be payable under the rules. Particulars in respect of the said Vessel are as under-</p><ol class="wf-j">'
      + '<li>Owner’s name and address in full: <b>MR. {{OWNER_NAME}}, {{OWNER_ADDRESS}}</b></li><li>Occupation: <b>{{OCCUPATION}}</b></li>'
      + '<li>Name of Master and his Certificate No.: <b>{{MASTER_WITH_COC}}</b></li><li>Name of Registry and No. if previously registered: <b>{{PREV_REGISTRY}}</b></li>'
      + '<li>When and how the vessel was secured: <b>{{SECURED_HOW}}</b></li><li>Kind of vessel, viz. motor, name and address of engine makers with horsepower, speed and the year of make: <b>{{TYPE}}</b>' + W.engineBlocks(wf) + '</li>'
      + '<li>Name and address of builders with place and year of built: <b>{{BUILDER}}. {{PLACE_OF_BUILD}}- {{YEAR_BUILT}}</b></li><li>Details of Insurance Certificate: <b>{{INS_DETAILS}}</b></li>'
      + '<li>Enclosures -<ol type="a"><li>A declaration by the owner that the provisions of the Act and the rules made thereunder have been complied with certificate of survey or provisional certificate of survey.</li><li>Challan receipt evidencing payment of fees for the registration of the vessel;</li><li>Copy of the 3rd party insurance certificate of the vessel duly attested.</li><li>Builder’s certificate for new vessels.</li><li>Instrument of sale (for second hand vessels); {{INSTRUMENT_NA}}</li><li>Mortgage details</li><li>Declaration of Ownership.</li></ol></li></ol>'
      + '<p>Place: <b>{{PLACE}}</b><br>Date: <b>{{DATE_DOTS}}</b></p><div class="wf-sign"><div class="wf-sigimg">{{@SIGN}}</div><p>Signature of the Owner or Master of the vessel</p></div>';
  };
  Object.assign(W.KEYS, {
    YEAR_OF_REGISTRY: ['Year of registry', 'v', null], PROPULSION_TYPE: ['Propulsion type (Oil engine / Electric / Battery / Solar)', 'v', null],
    PREV_REGISTRY: ['Name of registry & no. if previously registered', 'v', function (x) { return x.v ? U(x.v.name + ' ' + (x.v.officialNo || x.v.regNum || '')) : ''; }],
    SECURED_HOW: ['When and how the vessel was secured', 'v', null], INS_DETAILS: ['Insurance certificate details', 'v', function (x) { return x.v ? U([x.v.insurer || x.v.hmInsurer, x.v.policy || x.v.hmPolicy, x.v.insexp ? 'valid till ' + W.dDots(x.v.insexp) : ''].filter(Boolean).join(', ')) : ''; }],
    INSTRUMENT_NA: ['Instrument of sale (NA for new vessels)', 'j', function (x) { return x.wf && x.wf.job === 'registry' ? 'NA' : ''; }]
  });
  Object.assign(W.calc, {
    VESSEL_SHORT: function (wf, x) { return x.v ? U(x.v.name) : ''; },
    OWNER_FULL_NAME: function (wf, x) { var n = W.val(wf, 'OWNER_NAME', x); return U((n ? 'MR. ' + n + ', PROP ' : '') + W.val(wf, 'COMPANY', x)); },
    MASTER_WITH_COC: function (wf, x) { var m = W.crewById(W.val(wf, 'MASTER_SURVEY', x)); return m ? U(m.name + (m.coc ? ' (CERF NO: ' + m.coc + ')' : '')) : ''; }
  });
  Object.assign(DEPS, { VESSEL_SHORT: [], OWNER_FULL_NAME: ['OWNER_NAME', 'COMPANY'], MASTER_WITH_COC: ['MASTER_SURVEY'] });

  /* ───────────── 📋 the jobs: what goes in the file, in order ───────────── */
  /* item kinds: letter · vault(folders) · crewdoc(person, docs) · crewdocs(all, docs) · upload · pay (PLD or online letter) · email */
  W.JOBS = {
    mobilisation: { name: 'Mobilisation', icon: '🛳️', office: 'CNO, GMB Gandhinagar', ask: ['FROM_PORT', 'TO_PORT', 'DATE'], stages: ['Prepare', 'Submitted', 'Follow up', 'Received'], register: 'mobilisation',
      items: [['mob_app', 'letter', 'Application'], ['mob_und1', 'letter', 'Undertaking 1'], ['mob_und2', 'letter', 'Undertaking 2'], ['survey', 'vault', 'Survey certificate', ['survey']], ['registry', 'vault', 'Registry certificate', ['registry']],
        ['policy', 'vault', 'Policy (insurance)', ['insurance', 'pi']], ['crew_port', 'letter', 'Crew list'], ['master_coc', 'crewdoc', 'Master COC (as per survey)', 'MASTER_SURVEY', ['coc']], ['driver_coc', 'crewdoc', 'Driver COC (as per survey)', 'DRIVER_SURVEY', ['coc']]] },
    survey: { name: 'Survey', icon: '🔍', office: 'Chief Surveyor at the survey port', ask: ['SURVEY_PORT', 'SURVEY_DATE', 'SURVEY_TYPE', 'DATE'], stages: ['Prepare', 'Submitted', 'Follow up', 'Received'], auto: /SURVEY/i,
      items: [['survey_form1', 'letter', 'Request application (Form No. 1)'], ['registry', 'vault', 'Copy of registry', ['registry']], ['survey', 'vault', 'Last survey certificate', ['survey']],
        ['insurance', 'vault', 'Copy of insurance — 3rd party', ['insurance', 'pi']], ['crew_port', 'letter', 'Crew list'], ['master_coc', 'crewdoc', 'COC — qualified Master', 'MASTER_SURVEY', ['coc']], ['driver_coc', 'crewdoc', 'COC — qualified Engine Driver', 'DRIVER_SURVEY', ['coc']],
        ['freeboard', 'upload', 'Assigned freeboard — calculation by qualified person'], ['loadmark', 'upload', 'Loading mark — photo'], ['drydock', 'upload', 'Last dry-docking letter with period'], ['gauging', 'upload', 'Latest gauging report'],
        ['survey_annex', 'letter', 'Annexure to Form No. 2 (record of equipment)'], ['servicing', 'upload', 'Latest servicing certificate of equipment / appliances'], ['pollution', 'upload', 'Pollution prevention — sewage & sludge tank photos'],
        ['fees', 'pay', 'Survey fees ₹1,770 (incl. GST)']] },
    voyage: { name: 'Voyage permission', icon: '🧭', office: 'CNO, GMB of the sailing port', ask: ['FROM_PORT', 'TO_PORT', 'DATE', 'DISTANCE', 'DURATION'], stages: ['Prepare', 'Submitted', 'Follow up', 'Received'], register: 'voyage-permission',
      items: [['voy_request', 'letter', 'Request for voyage permission'], ['registry', 'vault', 'Registry', ['registry']], ['survey', 'vault', 'Survey', ['survey']], ['voy_form_a', 'letter', 'Voyage form (Form A)'],
        ['crew_port', 'letter', 'Crew list'], ['money', 'upload', 'Money transfer'], ['voy_undertaking', 'letter', 'Undertaking'], ['master_docs', 'crewdoc', 'Master & driver — COC, STCW, CDC & documents', 'MASTER_DRIVER', ['coc', 'stcw', 'cdc', 'indos']],
        ['crew_docs', 'crewdocs', 'Crew — STCW, CDC & documents', ['stcw', 'cdc', 'indos']], ['voy_fees', 'upload', 'Voyage fees letter'], ['voy_single_fees', 'upload', 'Payment of single voyage fees letter'], ['port_vtms', 'upload', 'Port & VTMS charges letter']] },
    registry: { name: 'New registry', icon: '📜', office: 'CNO, GMB Gandhinagar', ask: ['REG_PORT_NEW', 'PLACE', 'DATE'], stages: ['Prepare', 'Submitted', 'Carving & marking note', 'Registry received'],
      items: [['reg_request', 'letter', 'Request for issuance of registry'], ['co_docs', 'upload', 'Company registration documents (GST / PAN / TAN / partnership / proprietorship)'], ['id_proof', 'upload', 'Proof of address / ID / citizenship (notarized)', 1],
        ['reg_form1', 'letter', 'Form No. 1 — Book of registration'], ['reg_form2', 'letter', 'Form No. 2 — Application for registration'], ['form3', 'letter', 'Form No. 3 — Declaration of ownership (notarized)', 1],
        ['builder_cert', 'upload', 'Builder’s certificate'], ['sale_instrument', 'upload', 'Instrument of sale'], ['fees', 'pay', 'Registration fees challan'], ['mortgage', 'letter', 'Mortgage details / mortgage-free declaration'],
        ['ga_plan', 'upload', 'General arrangement plan'], ['struct_plans', 'upload', 'Main structural plans — midship section, profile & decks, shell expansion'], ['machinery_layout', 'upload', 'Machinery layout incl. propulsion & steering'],
        ['carving_photos', 'upload', 'Carving & marking photographs'], ['lsa_ffa_plan', 'upload', 'LSA / FFA plan'], ['tonnage', 'upload', 'Tonnage computation'], ['stability', 'upload', 'Stability book'],
        ['master_coc', 'crewdoc', 'Master COC', 'MASTER_SURVEY', ['coc']], ['engine_bills', 'upload', 'Engine bills / certificate'], ['inclining', 'upload', 'Inclining experiment']] },
    transfer: { name: 'Transfer of ownership', icon: '🤝', office: 'Port Officer of the port of registry', ask: ['SELLER_NAME', 'BUYER_NAME', 'DELIVERY_LOCATION', 'SALE_DATE'], stages: ['Prepare', 'Submitted', 'Follow up', 'Received'], parties: 1,
      items: [['citizenship', 'upload', 'Declaration of citizenship (notarized) — transferee', 1], ['address_proof', 'upload', 'Proof of permanent address (notarized) — transferee', 1], ['form3', 'letter', 'Form No. 3 — Declaration of ownership (notarized) — transferee', 1],
        ['sale_agreement', 'upload', 'Notarized sale / purchase agreement', 1], ['registry', 'vault', 'Registry in ORIGINAL', ['registry']], ['mortgage', 'letter', 'Mortgage details / mortgage-free declaration'],
        ['delivery_note', 'letter', 'Delivery note'], ['fees', 'pay', 'Fees'], ['co_docs', 'upload', 'Company registration documents of transferor and transferee'], ['no_dues', 'email', 'E-mail to all port officers for no dues']] }
  };
  W.MASTER_DRIVER = function (wf) { var x = W.ctx(wf); return [W.val(wf, 'MASTER_SURVEY', x), W.val(wf, 'DRIVER_SURVEY', x)].filter(Boolean); };
})();
