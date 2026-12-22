/* ═══════════════════════════════════════════════════════════════════════
   9.98.5 — bulk entry for more registers · rename a vendor everywhere
   B2 port calls, port dues · B4 fuel transfers · B5 lube oil, spares
   B6 raw material invoices (one line per item — lines with the same
      invoice no. become one invoice), scrap sales
   ✏️ Rename everywhere: one name (e.g. REEJI PETROLIUM → SHREEJI
      PETROLEUM) changed in every register; two vendor cards with the
      same name are merged
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/[,₹\s]/g, '')); return isNaN(v) ? 0 : v; }
  function U(s) { return String(s || '').trim().toUpperCase(); }
  function boss() { return !!(window.CU && /^(master|admin)$/i.test(CU.role || '')); }
  function M(o) { try { return meta(o); } catch (e) { return o; } }
  function ID() { try { return uid(); } catch (e) { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } }
  function v0() { return ((DB.vessels || []).filter(Boolean)[0] || {}).name || ''; }
  function td() { try { return twNumDateSafe(today()); } catch (e) { return ''; } }
  function render(fn) { try { if (typeof window[fn] === 'function') window[fn](); } catch (e) {} }
  function vendorUse(name, cat) { try { if (name && typeof findOrCreateVendor === 'function') findOrCreateVendor(name, { cat: cat, source: 'bulk entry' }); } catch (e) {} }

  /* ═════════════ new bulk-entry registers ═════════════ */
  (function () {
    var t = setInterval(function () {
      if (typeof TW_BULK === 'undefined' || typeof twBulkEntry !== 'function') return; clearInterval(t);
      Object.assign(TW_BULK, {
        portCalls: { title: '⚓ Bulk entry — Port calls', col: 'portCalls', noun: 'port call(s)', file: 'PortCalls', page: 'p-port-calls',
          help: 'One row per port call. Paste from Excel into the first cell (Ctrl+V) or import an Excel / CSV file. Dates dd-mm-yyyy.',
          cols: [{ k: 'arrival', l: 'Arrived on', req: true, type: 'date', w: 105, alias: ['arrived', 'arrival', 'date', 'eta'] }, { k: 'vessel', l: 'Vessel', req: true, type: 'vessel', w: 140, alias: ['vessel', 'tug'] }, { k: 'port', l: 'Port', req: true, w: 120, alias: ['port', 'place'] },
            { k: 'arrTime', l: 'Arr. time', w: 70, alias: ['arr time', 'arrival time'] }, { k: 'departure', l: 'Sailed on', type: 'date', w: 105, alias: ['sailed', 'departure', 'etd'] }, { k: 'depTime', l: 'Sail time', w: 70, alias: ['sail time', 'departure time'] },
            { k: 'berth', l: 'Berth / anchorage', w: 110, alias: ['berth', 'anchorage', 'jetty'] }, { k: 'purpose', l: 'Purpose', w: 120, alias: ['purpose', 'job'] }, { k: 'agent', l: 'Agent', w: 120, alias: ['agent'] }, { k: 'charterer', l: 'Charterer', w: 110, alias: ['charterer', 'client'] },
            { k: 'lastPort', l: 'Last port', w: 90, alias: ['last port', 'from'] }, { k: 'nextPort', l: 'Next port', w: 90, alias: ['next port', 'to'] }, { k: 'dues', l: 'Port dues ₹', type: 'num', w: 80, alias: ['dues', 'amount'] }, { k: 'master', l: 'Master', w: 110, alias: ['master', 'captain'] }, { k: 'remarks', l: 'Remarks', w: 140, alias: ['remark', 'note'] }],
          dupKey: function (r) { return r.vessel + '|' + U(r.port) + '|' + r.arrival; }, existKey: function (r) { return r.vessel + '|' + U(r.port) + '|' + (r.arrival || ''); },
          build: function (r) { return M({ id: ID(), vessel: r.vessel, port: U(r.port), arrival: r.arrival, arrTime: r.arrTime || '', departure: r.departure || '', depTime: r.depTime || '', at: '', berth: r.berth || '', purpose: r.purpose || '', charterer: r.charterer || '', lastPort: U(r.lastPort), nextPort: U(r.nextPort), agent: r.agent || '', dues: r.dues || '', master: r.master || '', remarks: r.remarks || '', bulk: true }); },
          after: function () { render('twRenderPortCalls'); },
          example: function () { return { arrival: td(), vessel: v0(), port: 'KANDLA', arrTime: '08:30', departure: '', depTime: '', berth: 'Inner anchorage', purpose: 'Towage', agent: 'ABC Shipping', charterer: '', lastPort: 'MUNDRA', nextPort: '', dues: '', master: '', remarks: '' }; } },
        portDues: { title: '🏛 Bulk entry — Port dues', col: 'portDues', noun: 'port due(s)', file: 'PortDues', page: 'p-port-dues',
          help: 'One row per port-dues bill. Amounts in rupees; the total is added up for you.',
          cols: [{ k: 'date', l: 'Date', req: true, type: 'date', w: 105, alias: ['date', 'bill date'] }, { k: 'vessel', l: 'Vessel', req: true, type: 'vessel', w: 140, alias: ['vessel', 'tug'] }, { k: 'port', l: 'Port', req: true, w: 110, alias: ['port'] }, { k: 'arrival', l: 'Arrived', type: 'date', w: 100, alias: ['arrival', 'arrived'] }, { k: 'departure', l: 'Sailed', type: 'date', w: 100, alias: ['departure', 'sailed'] },
            { k: 'dues', l: 'Port dues', type: 'num', w: 80, alias: ['port dues', 'dues'] }, { k: 'pilotage', l: 'Pilotage', type: 'num', w: 75, alias: ['pilotage'] }, { k: 'towage', l: 'Towage', type: 'num', w: 70, alias: ['towage'] }, { k: 'anchorage', l: 'Anchorage', type: 'num', w: 75, alias: ['anchorage', 'berth hire'] }, { k: 'agency', l: 'Agency', type: 'num', w: 70, alias: ['agency'] }, { k: 'other', l: 'Other', type: 'num', w: 65, alias: ['other'] },
            { k: 'agent', l: 'Agent', w: 120, alias: ['agent'] }, { k: 'invoice', l: 'Bill / invoice no.', w: 100, alias: ['invoice', 'bill'] }, { k: 'rem', l: 'Remarks', w: 130, alias: ['remark', 'note'] }],
          dupKey: function (r) { return r.vessel + '|' + U(r.port) + '|' + r.date + '|' + (r.invoice || ''); }, existKey: function (r) { return r.vessel + '|' + U(r.port) + '|' + r.date + '|' + (r.invoice || ''); },
          build: function (r) { var o = { id: ID(), date: r.date, vessel: r.vessel, port: U(r.port), arrival: r.arrival || '', departure: r.departure || '', dues: r.dues || 0, pilotage: r.pilotage || 0, towage: r.towage || 0, anchorage: r.anchorage || 0, agency: r.agency || 0, other: r.other || 0, agent: r.agent || '', invoice: r.invoice || '', rem: r.rem || '', bulk: true }; o.total = o.dues + o.pilotage + o.towage + o.anchorage + o.agency + o.other; return M(o); },
          after: function () { render('renderPortDues'); },
          example: function () { return { date: td(), vessel: v0(), port: 'KANDLA', dues: 12500, pilotage: 0, towage: 0, anchorage: 1800, agency: 3000, other: 0, agent: 'ABC Shipping', invoice: 'PD/26/118' }; } },
        xfer: { title: '⛽ Bulk entry — Fuel transfers', col: 'fuelTransfers', noun: 'fuel transfer(s)', file: 'FuelTransfers', page: 'fuel-transfer-log',
          help: 'Diesel given from one of our tugs to another tug, a crane, a barge … One row per transfer. If it went to one of our own tugs, that tug’s “received” is filled in its fuel log when the stock shows it is missing.',
          cols: [{ k: 'date', l: 'Date', req: true, type: 'date', w: 105, alias: ['date'] }, { k: 'from', l: 'Given by (tug)', req: true, type: 'vessel', w: 140, alias: ['from', 'given by', 'vessel', 'tug'] }, { k: 'to', l: 'Given to', req: true, w: 150, alias: ['to', 'given to', 'receiver'] }, { k: 'qty', l: 'Litres', req: true, type: 'num', w: 80, alias: ['qty', 'quantity', 'litre', 'ltr'] },
            { k: 'material', l: 'Material', w: 100, def: 'HSD (Diesel)', alias: ['material', 'product', 'fuel'] }, { k: 'ref', l: 'Ref / slip no.', w: 100, alias: ['ref', 'slip', 'voucher'] }, { k: 'rem', l: 'Remarks', w: 160, alias: ['remark', 'note'] }],
          dupKey: function (r) { return r.from + '|' + r.date + '|' + U(r.to) + '|' + r.qty; },
          existKey: function (r) { var to = r.toVessel && String(r.toVessel).indexOf('EXT:') === 0 ? String(r.toVessel).slice(4) : ((DB.vessels || []).filter(function (v) { return v && v.id === r.toVessel; })[0] || {}).name || (r.toOther || {}).name || ''; return r.fromVessel + '|' + r.date + '|' + U(to) + '|' + n(r.qty); },
          build: function (r) { var to = (typeof twMatchVessel === 'function') ? twMatchVessel(r.to, false) : null; return M({ id: ID(), material: r.material || 'HSD (Diesel)', fromVessel: r.from, toVessel: to && to !== r.from ? to : 'EXT:' + r.to, toOther: to && to !== r.from ? null : { cat: '', name: r.to }, qty: r.qty, unit: 'Litres', date: r.date, ref: r.ref || 'Bulk entry', rem: r.rem || '', src: 'bulk', by: (window.CU && CU.name) || '' }); },
          after: function () { render('renderFuelTransfers'); try { if (window.twApplyXferIn) twApplyXferIn(true); } catch (e) {} },
          example: function () { return { date: td(), from: v0(), to: 'Crane KPT-7', qty: 200, material: 'HSD (Diesel)', ref: '', rem: '' }; } },
        lube: { title: '🛢 Bulk entry — Lube oil', col: 'lubeOil', noun: 'lube oil entr(ies)', file: 'LubeOil', page: 'p-lube-oil',
          help: 'One row per top-up or oil change. Engine: M/E Port, M/E Stbd, D.G 1, D.G 2, Gearbox Port, Gearbox Stbd or Other.',
          cols: [{ k: 'date', l: 'Date', req: true, type: 'date', w: 105, alias: ['date'] }, { k: 'vessel', l: 'Vessel', req: true, type: 'vessel', w: 140, alias: ['vessel', 'tug'] }, { k: 'engine', l: 'Engine', w: 110, def: 'M/E Port', list: ['M/E Port', 'M/E Stbd', 'D.G 1', 'D.G 2', 'Gearbox Port', 'Gearbox Stbd', 'Other'], alias: ['engine', 'machine'] },
            { k: 'type', l: 'Top-up / Oil change', w: 110, def: 'Top-up', list: ['Top-up', 'Oil change'], alias: ['type', 'top', 'change'] }, { k: 'litres', l: 'Litres', req: true, type: 'num', w: 75, alias: ['litre', 'ltr', 'qty', 'quantity'] }, { k: 'hm', l: 'Hour meter', type: 'num', w: 85, alias: ['hour', 'hm', 'meter'] }, { k: 'grade', l: 'Grade', w: 100, alias: ['grade', 'oil'] }, { k: 'remarks', l: 'Remarks', w: 150, alias: ['remark', 'note'] }],
          dupKey: function (r) { return r.vessel + '|' + r.date + '|' + r.engine + '|' + r.litres; }, existKey: function (r) { return r.vessel + '|' + r.date + '|' + r.engine + '|' + n(r.litres); },
          build: function (r) { var e = /stbd|starboard/i.test(r.engine) ? (/gear/i.test(r.engine) ? 'Gearbox Stbd' : 'M/E Stbd') : /gear/i.test(r.engine) ? 'Gearbox Port' : /d\.?\s*g\s*2|dg2/i.test(r.engine) ? 'D.G 2' : /d\.?\s*g|gen/i.test(r.engine) ? 'D.G 1' : /port|m\/?e|main/i.test(r.engine) ? 'M/E Port' : 'Other'; return M({ id: ID(), vessel: r.vessel, date: r.date, engine: e, type: /change/i.test(r.type) ? 'Oil change' : 'Top-up', litres: r.litres, hm: r.hm || '', grade: r.grade || '', remarks: r.remarks || '', bulk: true }); },
          after: function () { render('twRenderLube'); },
          example: function () { return { date: td(), vessel: v0(), engine: 'M/E Port', type: 'Top-up', litres: 10, hm: 12450, grade: 'SAE 40', remarks: '' }; } },
        spares: { title: '🔩 Bulk entry — Spares / stores', col: 'spares', noun: 'stock item(s)', file: 'Spares', page: 'p-spares',
          help: 'One row per stock item on a tug — good for loading opening stock. Category as in TugWatch (Oil Filter, Fuel Filter, Main Engine Parts …).',
          cols: [{ k: 'name', l: 'Item name', req: true, w: 170, alias: ['item', 'name', 'description'] }, { k: 'cat', l: 'Category', req: true, w: 120, list: ['Oil Filter', 'Diesel Filter', 'Fuel Filter', 'Air Filter', 'Hydraulic Filter', 'Lube Oil', 'Gear Oil', 'Hydraulic Oil', 'Grease', 'Coolant', 'Main Engine Parts', 'Aux Engine Parts', 'Gearbox Parts', 'Windlass Parts', 'Pump Parts', 'Compressor Parts', 'Engine Parts', 'Deck Equipment', 'Safety Equipment'], alias: ['category', 'cat', 'type'] },
            { k: 'vessel', l: 'Vessel', req: true, type: 'vessel', w: 130, alias: ['vessel', 'tug'] }, { k: 'stock', l: 'Qty in stock', req: true, type: 'num', w: 70, alias: ['qty', 'quantity', 'stock'] }, { k: 'min', l: 'Min. qty', type: 'num', w: 65, alias: ['min', 'reorder'] }, { k: 'unit', l: 'Unit', w: 60, alias: ['unit', 'uom'] },
            { k: 'partno', l: 'Part no.', w: 100, alias: ['part', 'part no'] }, { k: 'equipment', l: 'For equipment', w: 110, alias: ['equipment', 'machine'] }, { k: 'location', l: 'Stored at', w: 90, alias: ['location', 'stored', 'store'] }, { k: 'cost', l: 'Cost ₹', type: 'num', w: 70, alias: ['cost', 'price', 'rate'] }, { k: 'supplier', l: 'Supplier', w: 140, vendor: true, alias: ['supplier', 'vendor'] }, { k: 'rem', l: 'Remarks', w: 130, alias: ['remark', 'note'] }],
          dupKey: function (r) { return r.vessel + '|' + U(r.name) + '|' + U(r.partno); }, existKey: function (r) { return r.vessel + '|' + U(r.name) + '|' + U(r.partno); },
          build: function (r) { var q = r.stock || 0, mi = r.min || 0; return M({ id: ID(), name: r.name, cat: r.cat, vessel: r.vessel, qty: q, min: mi, status: q === 0 ? 'out' : q <= mi && mi > 0 ? 'low' : 'ok', partno: r.partno || '', equipment: r.equipment || '', location: r.location || '', unit: r.unit || '', cost: r.cost || 0, supplier: r.supplier ? U(r.supplier) : '', rem: r.rem || '', bulk: true }); },
          after: function (recs) { (recs || []).forEach(function (r) { vendorUse(r.supplier, 'Spares & stores'); }); render('renderSpares'); },
          example: function () { return { name: 'Fuel filter element', cat: 'Fuel Filter', vessel: v0(), stock: 6, min: 2, unit: 'Nos', partno: 'FF5052', equipment: 'M/E Port', location: 'Engine store', cost: 950, supplier: 'Supplier name' }; } },
        raw: { title: '📥 Bulk entry — Raw material invoices', col: 'rawMat', noun: 'raw material invoice line(s)', file: 'RawMaterial', page: 'p-raw-scrap',
          help: 'One row per invoice LINE (item). Lines with the same invoice no. and supplier become one invoice. Weight in kg or MT, rate per kg, MT or nos.',
          cols: [{ k: 'invDate', l: 'Invoice date', req: true, type: 'date', w: 105, alias: ['invoice date', 'date'] }, { k: 'invNo', l: 'Invoice no.', req: true, w: 100, alias: ['invoice no', 'invoice', 'bill no'] }, { k: 'supplier', l: 'Supplier', req: true, w: 150, vendor: true, alias: ['supplier', 'vendor', 'party'] }, { k: 'supGst', l: 'Supplier GSTIN', w: 120, alias: ['gstin', 'gst no'] },
            { k: 'forWhat', l: 'For (tug / stock / workshop)', w: 120, alias: ['for', 'tug', 'vessel'] }, { k: 'mat', l: 'Material', req: true, w: 130, alias: ['material', 'item', 'description'] }, { k: 'grade', l: 'Grade', w: 90, alias: ['grade', 'spec'] }, { k: 'size', l: 'Size', w: 80, alias: ['size', 'thickness'] }, { k: 'nos', l: 'Nos', type: 'num', w: 55, alias: ['nos', 'pcs', 'qty'] },
            { k: 'wt', l: 'Weight', type: 'num', w: 75, alias: ['weight', 'wt'] }, { k: 'unit', l: 'kg / MT', w: 60, def: 'kg', list: ['kg', 'MT'], alias: ['unit', 'uom'] }, { k: 'rate', l: 'Rate', req: true, type: 'num', w: 75, alias: ['rate', 'price'] }, { k: 'rateUnit', l: 'Rate per', w: 70, def: 'kg', list: ['kg', 'MT', 'nos'], alias: ['rate per', 'per'] },
            { k: 'gstPct', l: 'GST %', type: 'num', w: 55, def: '18', alias: ['gst %', 'gst'] }, { k: 'freight', l: 'Freight ₹', type: 'num', w: 70, alias: ['freight', 'transport'] }, { k: 'dcNo', l: 'Challan no.', w: 90, alias: ['challan', 'dc'] }, { k: 'vehicleNo', l: 'Vehicle', w: 90, alias: ['vehicle', 'truck'] }, { k: 'payStatus', l: 'Paid?', w: 75, def: 'Unpaid', list: ['Unpaid', 'Part paid', 'Paid'], alias: ['paid', 'payment'] }, { k: 'notes', l: 'Notes', w: 120, alias: ['remark', 'note'] }],
          dupKey: function (r) { return U(r.supplier) + '|' + U(r.invNo) + '|' + U(r.mat) + '|' + (r.wt || r.nos); },
          existKey: function (r) { return U(r.supplier) + '|' + U(r.invNo) + '|' + U(((r.items || [])[0] || {}).mat) + '|' + (n(((r.items || [])[0] || {}).wt) || n(((r.items || [])[0] || {}).qty)); },
          build: function (r) {
            var fw = String(r.forWhat || '').trim(), fid = /^stock|store/i.test(fw) || !fw ? 'stock' : /workshop|yard/i.test(fw) ? 'workshop' : ((typeof twMatchVessel === 'function' && twMatchVessel(fw, false)) || 'stock');
            var rec = { id: ID(), invNo: U(r.invNo), invDate: r.invDate, supplier: U(r.supplier), supGst: U(r.supGst), company: '', forWhat: fid, dcNo: r.dcNo || '', vehicleNo: U(r.vehicleNo), weighSlip: '', recvDate: r.invDate, recvBy: '', poRef: '', items: [{ mat: r.mat, grade: r.grade || '', size: r.size || '', qty: r.nos || '', wt: r.wt || '', unit: /mt|ton/i.test(r.unit || '') ? 'MT' : 'kg', rate: r.rate, rateUnit: /nos|pc/i.test(r.rateUnit || '') ? 'nos' : /mt|ton/i.test(r.rateUnit || '') ? 'MT' : 'kg' }],
              gstPct: r.gstPct != null && r.gstPct !== '' ? +r.gstPct : 18, freight: r.freight || '', other: '', roundOff: '', payStatus: /part/i.test(r.payStatus || '') ? 'Part paid' : /^paid/i.test(r.payStatus || '') ? 'Paid' : 'Unpaid', paid: '', payRef: '', notes: r.notes || '', files: [], by: (window.CU && CU.name) || '', at: new Date().toISOString() };
            return rec;
          },
          after: function (recs) {
            if (!recs || !recs.length) { render('twRenderRawScrap'); return; }
            var list = DB.rawMat, first = {}, drop = {};
            recs.forEach(function (r) { var k = r.supplier + '|' + r.invNo; if (!first[k]) { first[k] = r; return; } first[k].items = first[k].items.concat(r.items); first[k].freight = n(first[k].freight) + n(r.freight) || ''; drop[r.id] = 1; });
            DB.rawMat = list.filter(function (x) { return !(x && drop[x.id]); });
            Object.keys(first).forEach(function (k) { var r = first[k]; try { var c = twRawCalc(r); r.total = Math.round(c.total); r.wKg = Math.round(c.wKg); if (r.payStatus === 'Paid') r.paid = r.total; } catch (e) {} vendorUse(r.supplier, 'Raw material supplier'); });
            render('twRenderRawScrap');
          },
          example: function () { return { invDate: td(), invNo: 'INV/26/551', supplier: 'Supplier name', supGst: '', forWhat: 'Stock', mat: 'MS Plate', grade: 'IS 2062', size: '10 mm', nos: 6, wt: 2.4, unit: 'MT', rate: 58000, rateUnit: 'MT', gstPct: 18, freight: 3500, payStatus: 'Unpaid' }; } },
        scrap: { title: '♻️ Bulk entry — Scrap sales', col: 'scrap', noun: 'scrap sale(s)', file: 'Scrap', page: 'p-raw-scrap',
          help: 'One row per scrap sale. Weight in kg or MT, rate per kg or MT.',
          cols: [{ k: 'date', l: 'Date', req: true, type: 'date', w: 105, alias: ['date'] }, { k: 'type', l: 'Scrap type', req: true, w: 130, alias: ['scrap', 'type', 'material'] }, { k: 'desc', l: 'Description', w: 130, alias: ['description', 'desc'] }, { k: 'source', l: 'From (tug / workshop)', w: 110, alias: ['from', 'source', 'tug'] },
            { k: 'wt', l: 'Weight', req: true, type: 'num', w: 75, alias: ['weight', 'wt', 'qty'] }, { k: 'unit', l: 'kg / MT', w: 60, def: 'kg', list: ['kg', 'MT'], alias: ['unit', 'uom'] }, { k: 'rate', l: 'Rate', req: true, type: 'num', w: 70, alias: ['rate', 'price'] }, { k: 'rateUnit', l: 'Rate per', w: 65, def: 'kg', list: ['kg', 'MT'], alias: ['rate per', 'per'] }, { k: 'gstPct', l: 'GST %', type: 'num', w: 55, def: '18', alias: ['gst %', 'gst'] },
            { k: 'buyer', l: 'Buyer', req: true, w: 140, alias: ['buyer', 'party', 'sold to'] }, { k: 'buyerGst', l: 'Buyer GSTIN', w: 120, alias: ['gstin'] }, { k: 'billNo', l: 'Bill no.', w: 90, alias: ['bill', 'invoice'] }, { k: 'weighSlip', l: 'Weighbridge slip', w: 100, alias: ['weighbridge', 'slip'] }, { k: 'vehicleNo', l: 'Vehicle', w: 90, alias: ['vehicle', 'truck'] }, { k: 'recv', l: 'Received ₹', type: 'num', w: 80, alias: ['received', 'paid'] }, { k: 'notes', l: 'Notes', w: 120, alias: ['remark', 'note'] }],
          dupKey: function (r) { return r.date + '|' + U(r.buyer) + '|' + U(r.type) + '|' + r.wt; }, existKey: function (r) { return r.date + '|' + U(r.buyer) + '|' + U(r.type) + '|' + n(r.wt); },
          build: function (r) { var fw = String(r.source || '').trim(), sid = !fw || /workshop|yard/i.test(fw) ? 'workshop' : /stock|store/i.test(fw) ? 'stock' : ((typeof twMatchVessel === 'function' && twMatchVessel(fw, false)) || 'workshop');
            var s = { id: ID(), date: r.date, type: r.type, source: sid, desc: r.desc || '', wt: r.wt, unit: /mt|ton/i.test(r.unit || '') ? 'MT' : 'kg', rate: r.rate, rateUnit: /mt|ton/i.test(r.rateUnit || '') ? 'MT' : 'kg', gstPct: r.gstPct != null && r.gstPct !== '' ? +r.gstPct : 18, buyer: U(r.buyer), buyerGst: U(r.buyerGst), billNo: r.billNo || '', weighSlip: r.weighSlip || '', vehicleNo: U(r.vehicleNo), gatePass: '', recv: r.recv || '', notes: r.notes || '', files: [], by: (window.CU && CU.name) || '', at: new Date().toISOString() };
            try { var c = twScrapCalc(s); s.total = Math.round(c.total); s.wKg = Math.round(c.wKg); s.payStatus = n(s.recv) >= c.total - 1 ? 'Paid' : n(s.recv) ? 'Part paid' : 'Unpaid'; } catch (e) { s.payStatus = 'Unpaid'; } return s; },
          after: function () { render('twRenderRawScrap'); },
          example: function () { return { date: td(), type: 'MS / iron scrap', desc: 'Old fender frames', source: 'Workshop', wt: 1850, unit: 'kg', rate: 34, rateUnit: 'kg', gstPct: 18, buyer: 'Buyer name', billNo: 'SC/26/12', weighSlip: 'WB-4411', recv: '' }; } }
      });
    }, 600);
  })();
  /* 📥 Bulk entry buttons on those pages */
  var BTN = [['p-port-calls', 'portCalls'], ['p-port-dues', 'portDues'], ['fuel-transfer-log', 'xfer'], ['p-lube-oil', 'lube'], ['p-spares', 'spares']];
  function addBtns() { try { tick(); } catch (e) {} }
  (function () { var t = setInterval(function () { var done = 0; ['twRenderPortCalls', 'renderPortDues', 'renderFuelTransfers', 'twRenderLube', 'renderSpares', 'twRenderRawScrap'].forEach(function (fn) { var f = window[fn]; if (typeof f !== 'function') return; if (f.__bulkBtn) { done++; return; } var w = function () { var r = f.apply(this, arguments); addBtns(); return r; }; Object.keys(f).forEach(function (k) { w[k] = f[k]; }); w.__bulkBtn = 1; window[fn] = w; try { (0, eval)(fn + ' = window["' + fn + '"]'); } catch (e) {} done++; }); if (done >= 6) clearInterval(t); }, 1000); })();
  setInterval(addBtns, 1200);
  function tick() {
    if (!window.CU || typeof twBulkEntry !== 'function') return;
    BTN.forEach(function (x) {
      var el = $i(x[0]); if (!el) return; var pg = el.classList.contains('page') ? el : el.closest('.page'); if (!pg || !pg.classList.contains('on') || pg.querySelector('.tw-bulk-btn-' + x[1])) return;
      var hdr = pg.querySelector('.page-hdr'); if (!hdr) return; var host = hdr.children.length > 1 ? hdr.lastElementChild : hdr;
      host.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm tw-bulk-btn tw-bulk-btn-' + x[1] + '" style="margin-left:6px" onclick="twBulkEntry(\'' + x[1] + '\')">📥 Bulk entry</button>');
    });
    var rs = $i('p-raw-scrap'); if (rs && rs.classList.contains('on') && !rs.querySelector('.tw-bulk-btn-raw')) { var h = rs.querySelector('.page-hdr > div:last-child'); if (h) h.insertAdjacentHTML('beforeend', '<button class="btn btn-outline tw-bulk-btn-raw" onclick="twBulkEntry(\'raw\')">📥 Bulk — invoices</button><button class="btn btn-outline tw-bulk-btn-scrap" onclick="twBulkEntry(\'scrap\')">📥 Bulk — scrap</button>'); }
  }

  /* ═════════════ ✏️ rename a vendor everywhere ═════════════ */
  var NAMEF = /^(supplier|supplierName|vendor|vendorName|party|paidTo|payee|seller|billFrom|supplier_name)$/i;
  function namesInUse() {
    var cnt = {};
    Object.keys(DB).forEach(function (k) { var A = DB[k]; if (!Array.isArray(A)) return; A.forEach(function (r) { if (!r || typeof r !== 'object') return; for (var p in r) { if (NAMEF.test(p) && typeof r[p] === 'string' && r[p].trim()) { var v = U(r[p]); cnt[v] = (cnt[v] || 0) + 1; } } (Array.isArray(r.items) ? r.items : []).forEach(function (it) { if (it && typeof it === 'object') for (var q in it) if (NAMEF.test(q) && typeof it[q] === 'string' && it[q].trim()) { var w = U(it[q]); cnt[w] = (cnt[w] || 0) + 1; } }); }); });
    (DB.vendors || []).forEach(function (v) { if (v && v.name) { var x = U(v.name); cnt[x] = cnt[x] || 0; } });
    return cnt;
  }
  function scan(oldN) {
    var O = U(oldN), hits = {};
    Object.keys(DB).forEach(function (k) {
      var A = DB[k]; if (!Array.isArray(A) || k === 'vendors' || k === 'auditLog') return;
      A.forEach(function (r) { if (!r || typeof r !== 'object') return; var hit = false; for (var p in r) if (NAMEF.test(p) && typeof r[p] === 'string' && U(r[p]) === O) hit = true; (Array.isArray(r.items) ? r.items : []).forEach(function (it) { if (it) for (var q in it) if (NAMEF.test(q) && typeof it[q] === 'string' && U(it[q]) === O) hit = true; }); if (hit) hits[k] = (hits[k] || 0) + 1; });
    });
    return hits;
  }
  var LABEL = { bunkerReceipts: 'Bunker receipts', expenses: 'Expenses', purchaseOrders: 'Purchase orders', workOrders: 'Work orders', spares: 'Spares / stores', rawMat: 'Raw material', materials: 'Materials', lubeOil: 'Lube oil', invoices: 'Invoices', paymentAdvices: 'Payment advices', fuelPurchases: 'Fuel purchases' };
  window.twVendorRename = function (pre) {
    if (!boss()) { uiAlert('Only the Master and admins can rename a vendor everywhere.'); return; }
    var C = namesInUse(), names = Object.keys(C).sort();
    var old = $i('tw-vren'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-vren'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:620px"><div class="modal-title">✏️ Change a vendor name everywhere</div><div class="modal-sub">The name is changed in every register at once — bunker receipts, expenses, purchase orders, work orders, spares, raw material… If both names exist as vendors, the two cards become one.</div>'
      + '<div class="fg"><label class="fl">Name now (wrong)</label><input class="fi" id="vr-old" list="vr-names" value="' + E(pre || '') + '" placeholder="e.g. REEJI PETROLIUM"><datalist id="vr-names">' + names.map(function (x) { return '<option value="' + E(x) + '">' + C[x] + ' record(s)</option>'; }).join('') + '</datalist></div>'
      + '<div class="fg"><label class="fl">Correct name</label><input class="fi" id="vr-new" list="vr-names" placeholder="e.g. SHREEJI PETROLEUM"></div>'
      + '<div id="vr-prev" style="font-size:13px;margin:8px 0"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-vren\').remove()">Cancel</button><button class="btn btn-primary" id="vr-go" disabled>Change everywhere</button></div></div>';
    document.body.appendChild(m);
    var show = function () {
      var o = U($i('vr-old').value), nn = U($i('vr-new').value), box = $i('vr-prev'), go = $i('vr-go'); if (!o) { box.innerHTML = ''; go.disabled = true; return; }
      var H = scan(o), tot = Object.keys(H).reduce(function (a, k) { return a + H[k]; }, 0), vend = (DB.vendors || []).filter(function (v) { return v && U(v.name) === o; }).length, both = (DB.vendors || []).some(function (v) { return v && U(v.name) === nn; });
      box.innerHTML = (tot || vend) ? '<b>' + tot + '</b> record(s) use “' + E(o) + '”' + (tot ? ': ' + Object.keys(H).map(function (k) { return (LABEL[k] || k) + ' ' + H[k]; }).join(' · ') : '') + (vend ? '<br>Vendor card: ' + vend + (both && nn ? ' — will be <b>merged</b> into “' + E(nn) + '”' : nn ? ' — renamed' : '') : '') : '<span style="color:var(--t3)">No record uses this name.</span>';
      go.disabled = !(tot || vend) || !nn || nn === o; go.textContent = nn && nn !== o ? 'Change ' + (tot + vend) + ' to “' + nn + '”' : 'Change everywhere';
    };
    $i('vr-old').addEventListener('input', show); $i('vr-new').addEventListener('input', show); show();
    $i('vr-go').onclick = function () {
      var o = U($i('vr-old').value), nn = U($i('vr-new').value); if (!o || !nn || o === nn) return;
      if (!confirm('Change “' + o + '” to “' + nn + '” in every register?')) return;
      var changed = {}, cols = [];
      Object.keys(DB).forEach(function (k) {
        var A = DB[k]; if (!Array.isArray(A) || k === 'vendors' || k === 'auditLog') return; var c = 0;
        A.forEach(function (r) { if (!r || typeof r !== 'object') return; var hit = false; for (var p in r) if (NAMEF.test(p) && typeof r[p] === 'string' && U(r[p]) === o) { r[p] = nn; hit = true; } (Array.isArray(r.items) ? r.items : []).forEach(function (it) { if (it) for (var q in it) if (NAMEF.test(q) && typeof it[q] === 'string' && U(it[q]) === o) { it[q] = nn; hit = true; } }); if (hit) c++; });
        if (c) { changed[k] = c; cols.push(k); }
      });
      /* vendor cards */
      var V = DB.vendors = (DB.vendors || []).filter(Boolean), keep = V.filter(function (v) { return U(v.name) === nn; })[0], olds = V.filter(function (v) { return U(v.name) === o; });
      var vmsg = '';
      if (olds.length) {
        if (!keep) { keep = olds.shift(); keep.name = nn; vmsg = 'vendor card renamed'; }
        olds.forEach(function (x) { for (var p in x) if (x[p] && (keep[p] == null || keep[p] === '')) keep[p] = x[p]; });
        var gone = {}; olds.forEach(function (x) { gone[x.id] = 1; }); keep.name = nn;
        if (olds.length) { DB.vendors = V.filter(function (v) { return !gone[v.id]; }); vmsg = olds.length + ' vendor card(s) merged into “' + nn + '”';
          Object.keys(DB).forEach(function (k) { var A = DB[k]; if (!Array.isArray(A)) return; A.forEach(function (r) { if (r && r.vendorId && gone[r.vendorId]) { r.vendorId = keep.id; if (cols.indexOf(k) < 0) cols.push(k); } }); }); }
        keep.aka = (keep.aka || []).concat([o]).filter(function (x, i, a) { return a.indexOf(x) === i; });
        cols.push('vendors');
      }
      try { var FM = DB.fieldMemory || {}; Object.keys(FM).forEach(function (k) { (FM[k] || []).forEach(function (x) { if (x && U(x.v) === o) x.v = nn; }); }); } catch (e) {}
      saveDB(); try { TWSync.syncNow(cols.concat(['fieldMemory'])); } catch (e) {}
      var tot = Object.keys(changed).reduce(function (a, k) { return a + changed[k]; }, 0);
      try { audit('✏️ Vendor name changed everywhere: “' + o + '” → “' + nn + '” — ' + tot + ' record(s)' + (vmsg ? '; ' + vmsg : ''), 'var(--accent)'); } catch (e) {}
      m.remove(); toast('✏️ “' + o + '” → “' + nn + '” in ' + tot + ' record(s)' + (vmsg ? ' · ' + vmsg : ''), 'var(--ok)');
      try { var pg = document.querySelector('.page.on'); if (pg && typeof PAGE_HOOKS !== 'undefined') { var h = PAGE_HOOKS[pg.id.replace(/^p-/, '')]; if (h && typeof window[h] === 'function') window[h](); } } catch (e) {}
      try { if (typeof renderVendors === 'function') renderVendors(); } catch (e) {}
    };
  };
  /* the button on the Vendors page (and in bulk entry next to spelling fixes) */
  setInterval(function () {
    if (!boss()) return; var pg = $i('p-vendors'); if (!pg || !pg.classList.contains('on') || pg.querySelector('.tw-vren-btn')) return;
    var hdr = pg.querySelector('.page-hdr'); if (!hdr) return; var host = hdr.children.length > 1 ? hdr.lastElementChild : hdr;
    host.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm tw-vren-btn" style="margin-left:6px" onclick="twVendorRename()">✏️ Change a name everywhere</button>');
  }, 1200);
})();
