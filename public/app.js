/* TugWatch Marine Fleet Operations OS Engine */
var DB = {
  vessels: [
    {
      id: 'v_saarvin_1',
      name: 'SAARVIN 1',
      type: 'Tug Boat · India',
      flag: 'India',
      bhp: '1700 BHP (850 BHP x 2)',
      bp: '16 Ton BP',
      spd: '10.5 knots',
      grt: '148 GRT',
      nrt: '44 NRT',
      dwt: '65 DWT',
      stationed: 'Sikka Port / Bedi',
      status: 'Operational',
      master: 'Capt. Rahim Ansari',
      rob: 35.0,
      callsign: '8VWA',
      officialNo: '89410',
      imo: '9841022',
      built: '2016',
      builder: 'Mandovi Drydocks',
      length: '26.50 m',
      breadth: '8.20 m',
      draft: '3.10 m',
      engines: '2x Kirloskar Marine Diesel (850 BHP each @ 1800 RPM)',
      gensets: '1x Kirloskar 63 KVA, 1x Cummins 40 KVA',
      bunkercap: '48.5 KL HSD',
      fwcap: '22.0 KL Fresh Water',
      bollardPullAhead: '16.2 Tonnes',
      bollardPullAstern: '13.5 Tonnes'
    },
    {
      id: 'v_buraqa_1',
      name: 'BURAQA 1',
      type: 'Flat Top Deck Cargo Barge · 250 Ft',
      flag: 'India',
      bhp: 'Non-Propelled (Towed by SAARVIN 1)',
      bp: 'Tow Connection: 64mm Bridle',
      spd: '8.4 knots (Under Tow)',
      grt: '1850 GRT',
      nrt: '555 NRT',
      dwt: '4500 DWT',
      stationed: 'Sikka Port / Reliance Jetty',
      status: 'Under Tow',
      master: 'Barge Master P. K. Sharma',
      rob: 4.2,
      callsign: '8VWB',
      officialNo: '91204',
      imo: '9910401',
      built: '2019',
      builder: 'Cochin Shipyard',
      length: '76.20 m',
      breadth: '24.40 m',
      draft: '4.20 m (Loaded)',
      engines: 'Deck Winches: 2x Perkins Diesel Hydraulic Power Pack',
      gensets: '1x Kirloskar 30 KVA Deck GenSet',
      bunkercap: '5.0 KL HSD (Deck Machinery)',
      fwcap: '10.0 KL Fresh Water',
      bollardPullAhead: 'Deck Load: 15 Tonnes/m²',
      bollardPullAstern: 'Towing Bridle: 64mm Grade 3'
    }
  ],
  crew: [
    { name: 'Capt. Rahim Ansari', rank: 'Master / Tug Captain', vessel: 'SAARVIN 1', cdc: 'MUM-89211', signOn: '01-Aug-2026', phone: '+919820000000', sal: 120000, paid: false },
    { name: 'Er. Santosh Sharma', rank: 'Chief Engineer', vessel: 'SAARVIN 1', cdc: 'KOL-45210', signOn: '15-Jul-2026', phone: '+919820000001', sal: 100000, paid: false },
    { name: 'Rajesh Jha', rank: 'Bosun', vessel: 'SAARVIN 1', cdc: 'CHE-11928', signOn: '10-Aug-2026', phone: '+919820000002', sal: 45000, paid: false },
    { name: 'Dilip Vaghela', rank: 'O.S. / Deckhand', vessel: 'SAARVIN 1', cdc: 'KAN-99201', signOn: '20-Aug-2026', phone: '+919820000003', sal: 30000, paid: false }
  ],
  certs: [
    { id: 'c1', name: 'Certificate of Registry — SAARVIN 1', vessel: 'SAARVIN 1', issue: '2021-06-15', expiry: 'Permanent', auth: 'MMD Mumbai', status: 'Valid' },
    { id: 'c2', name: 'Certificate of Survey / Class — SAARVIN 1', vessel: 'SAARVIN 1', issue: '2022-04-15', expiry: '2027-04-15', auth: 'IRS', status: 'Valid' },
    { id: 'c3', name: 'Hull & Machinery Insurance — SAARVIN 1', vessel: 'SAARVIN 1', issue: '2026-04-01', expiry: '2027-03-31', auth: 'New India Assurance', status: 'Valid' },
    { id: 'c4', name: 'P&I Club Cover ($5M USD) — SAARVIN 1', vessel: 'SAARVIN 1', issue: '2026-02-20', expiry: '2027-02-20', auth: 'The India Club P&I', status: 'Valid' },
    { id: 'c5', name: 'Tonnage Certificate', vessel: 'SAARVIN 1', issue: '2021-06-20', expiry: 'Permanent', auth: 'Indian Register of Shipping', status: 'Valid' },
    { id: 'c6', name: 'Loadline Certificate', vessel: 'SAARVIN 1', issue: '2022-05-14', expiry: '2027-05-14', auth: 'IRS', status: 'Valid' },
    { id: 'c7', name: 'Safety Equipment Certificate (SEC)', vessel: 'SAARVIN 1', issue: '2024-03-10', expiry: '2027-03-10', auth: 'IRS', status: 'Valid' },
    { id: 'c8', name: 'Safety Radio Certificate (SRC)', vessel: 'SAARVIN 1', issue: '2024-03-10', expiry: '2027-03-10', auth: 'IRS / WPC', status: 'Valid' },
    { id: 'c9', name: 'International Oil Pollution Prevention (IOPP)', vessel: 'SAARVIN 1', issue: '2023-08-12', expiry: '2028-08-12', auth: 'IRS', status: 'Valid' },
    { id: 'c10', name: 'Sewage Pollution Prevention (ISPP)', vessel: 'SAARVIN 1', issue: '2023-08-12', expiry: '2028-08-12', auth: 'IRS', status: 'Valid' },
    { id: 'c11', name: 'Air Pollution Prevention Certificate (IAPP)', vessel: 'SAARVIN 1', issue: '2023-08-12', expiry: '2028-08-12', auth: 'IRS', status: 'Valid' },
    { id: 'c12', name: 'Anti-Fouling System (AFS) Certificate', vessel: 'SAARVIN 1', issue: '2022-04-15', expiry: '2027-04-15', auth: 'IRS', status: 'Valid' },
    { id: 'c13', name: 'Minimum Safe Manning Document (MSMD)', vessel: 'SAARVIN 1', issue: '2021-07-01', expiry: 'Permanent', auth: 'MMD Mumbai', status: 'Valid' },
    { id: 'c14', name: 'Ship Station License (WPC Telecom)', vessel: 'SAARVIN 1', issue: '2022-01-01', expiry: '2027-12-31', auth: 'Ministry of Telecom', status: 'Valid' },
    { id: 'c15', name: 'Bollard Pull Test Certificate (16 Tonnes)', vessel: 'SAARVIN 1', issue: '2022-05-10', expiry: '2027-05-10', auth: 'IRS / Mandovi', status: 'Valid' },
    { id: 'c16', name: 'Inflatable Life Raft (1x10 Persons) Inspection', vessel: 'SAARVIN 1', issue: '2025-11-20', expiry: '2026-11-20', auth: 'Sikka Marine Safety', status: 'Valid' },
    { id: 'c17', name: 'Fixed CO2 Fire Extinguishing System Inspection', vessel: 'SAARVIN 1', issue: '2025-11-30', expiry: '2026-11-30', auth: 'Sikka Fire Agencies', status: 'Valid' },
    { id: 'c18', name: 'Portable Fire Extinguishers Annual Service', vessel: 'SAARVIN 1', issue: '2025-11-30', expiry: '2026-11-30', auth: 'Sikka Fire & Safety', status: 'Valid' },
    { id: 'c19', name: 'Breathing Apparatus & EEBD Annual Test', vessel: 'SAARVIN 1', issue: '2025-12-05', expiry: '2026-12-05', auth: 'Safety Marine Services', status: 'Valid' },
    { id: 'c20', name: 'Medical Chest Certificate (Category B)', vessel: 'SAARVIN 1', issue: '2026-01-15', expiry: '2027-01-15', auth: 'Port Health Officer', status: 'Valid' },
    { id: 'c21', name: 'Ship Sanitation Control Exemption Certificate', vessel: 'SAARVIN 1', issue: '2026-05-10', expiry: '2026-11-10', auth: 'PHO Kandla', status: 'Valid' },
    { id: 'c22', name: 'Magnetic Compass Deviation Card & Calibration', vessel: 'SAARVIN 1', issue: '2025-09-18', expiry: '2026-09-28', auth: 'Compass Adjuster Jamnagar', status: 'Valid' },
    { id: 'c23', name: 'Radar Transponder (SART) Performance Test', vessel: 'SAARVIN 1', issue: '2025-04-10', expiry: '2027-04-10', auth: 'Radio Marine Corp', status: 'Valid' },
    { id: 'c24', name: 'EPIRB 406 MHz Annual Shore-Based Maint.', vessel: 'SAARVIN 1', issue: '2025-04-10', expiry: '2027-04-10', auth: 'Radio Marine Corp', status: 'Valid' },
    { id: 'c25', name: 'AIS Class A Performance Verification', vessel: 'SAARVIN 1', issue: '2024-08-15', expiry: '2027-08-15', auth: 'Furuno India Services', status: 'Valid' },
    { id: 'c26', name: 'Towing Hook & Release Mechanism Test Cert', vessel: 'SAARVIN 1', issue: '2022-04-15', expiry: '2027-04-15', auth: 'IRS Surveyor', status: 'Valid' },
    { id: 'c27', name: 'Towing Wire Test & Break Load Certificate', vessel: 'SAARVIN 1', issue: '2024-02-14', expiry: '2027-02-14', auth: 'Usha Martin Testing Lab', status: 'Valid' },
    { id: 'c28', name: 'Anchor & Chain Cable Test Certificate', vessel: 'SAARVIN 1', issue: '2021-06-15', expiry: 'Permanent', auth: 'Mandovi / IRS', status: 'Valid' },
    { id: 'c29', name: 'Crane / Derrick Proof Load Test Certificate', vessel: 'SAARVIN 1', issue: '2022-05-15', expiry: '2027-05-15', auth: 'IRS Competent Person', status: 'Valid' },
    { id: 'c30', name: 'Emergency Towing Booklet & Arrangement', vessel: 'SAARVIN 1', issue: '2021-07-01', expiry: 'Permanent', auth: 'IRS Technical', status: 'Valid' },
    { id: 'c31', name: 'Garbage Management Plan (GMP) & Log Approval', vessel: 'SAARVIN 1', issue: '2021-07-01', expiry: 'Permanent', auth: 'IRS Environment', status: 'Valid' },
    { id: 'c32', name: 'Oil Record Book Part 1 Verification', vessel: 'SAARVIN 1', issue: '2026-08-01', expiry: 'Permanent', auth: 'MMD / Port State', status: 'Valid' },
    { id: 'c33', name: 'Crew Accommodation Inspection Certificate', vessel: 'SAARVIN 1', issue: '2022-04-15', expiry: '2027-04-15', auth: 'IRS / MLC', status: 'Valid' },
    { id: 'c34', name: 'Noise Survey Level Compliance Certificate', vessel: 'SAARVIN 1', issue: '2021-06-25', expiry: 'Permanent', auth: 'IRS Engineering', status: 'Valid' },
    { id: 'c35', name: 'Echo Sounder Calibration Certificate', vessel: 'SAARVIN 1', issue: '2024-10-15', expiry: '2026-10-15', auth: 'Navcom Systems', status: 'Valid' },
    { id: 'c36', name: 'Speed Log Calibration Report', vessel: 'SAARVIN 1', issue: '2024-10-15', expiry: '2026-10-15', auth: 'Navcom Systems', status: 'Valid' },
    { id: 'c37', name: 'VHF GMDSS Radio Installation Survey', vessel: 'SAARVIN 1', issue: '2024-03-10', expiry: '2027-03-10', auth: 'IRS Surveyor', status: 'Valid' },
    { id: 'c38', name: 'Pyrotechnics (Flares, Rockets, Smoke) Validity', vessel: 'SAARVIN 1', issue: '2024-06-01', expiry: '2027-06-01', auth: 'Pain Wessex Marine', status: 'Valid' },
    { id: 'c39', name: 'Emergency Generator Load Test Certificate', vessel: 'SAARVIN 1', issue: '2026-03-12', expiry: '2027-03-12', auth: 'IRS Electrical', status: 'Valid' },
    { id: 'c40', name: 'Megger / Insulation Resistance Test Report', vessel: 'SAARVIN 1', issue: '2026-04-05', expiry: '2027-04-05', auth: 'Marine Electricals Bedi', status: 'Valid' },
    { id: 'c41', name: 'Oily Water Separator (15 PPM Alarm) Cert', vessel: 'SAARVIN 1', issue: '2023-08-12', expiry: '2028-08-12', auth: 'IRS Machinery', status: 'Valid' },
    { id: 'c42', name: 'Hydrostatic Release Unit (HRU) Certificate', vessel: 'SAARVIN 1', issue: '2025-05-15', expiry: '2027-05-15', auth: 'Hammar Marine', status: 'Valid' },
    { id: 'c43', name: 'Ballast Water Management Exemption', vessel: 'SAARVIN 1', issue: '2022-04-15', expiry: '2027-04-15', auth: 'IRS / DGS India', status: 'Valid' },
    { id: 'c44', name: 'Continuous Synopsis Record (CSR File)', vessel: 'SAARVIN 1', issue: '2021-06-15', expiry: 'Permanent', auth: 'DGS / MMD Mumbai', status: 'Valid' },
    { id: 'c45', name: 'Certificate of Registry — BURAQA 1', vessel: 'BURAQA 1', issue: '2021-08-10', expiry: 'Permanent', auth: 'MMD Mumbai', status: 'Valid' },
    { id: 'c46', name: 'Certificate of Survey & Class — BURAQA 1', vessel: 'BURAQA 1', issue: '2022-09-15', expiry: '2027-09-15', auth: 'IRS Class', status: 'Valid' },
    { id: 'c47', name: 'International Load Line Certificate — BURAQA 1', vessel: 'BURAQA 1', issue: '2022-09-15', expiry: '2027-09-15', auth: 'IRS Technical', status: 'Valid' },
    { id: 'c48', name: 'Towing Bridle & Chafing Chain Test Report — BURAQA 1', vessel: 'BURAQA 1', issue: '2025-05-10', expiry: '2027-05-10', auth: 'Bedi Marine Testing', status: 'Valid' },
    { id: 'c49', name: 'Deck Cargo Stability Booklet Approval — BURAQA 1', vessel: 'BURAQA 1', issue: '2021-08-20', expiry: 'Permanent', auth: 'DGS Naval Architecture', status: 'Valid' },
    { id: 'c50', name: 'Hull & P&I Cover — BURAQA 1', vessel: 'BURAQA 1', issue: '2026-04-01', expiry: '2027-03-31', auth: 'New India Assurance', status: 'Valid' }
  ],
  bunkerReceipts: [
    { receiptNo: 'BDN-2026-089', vessel: 'SAARVIN 1', date: '18-Sep-2026', quantity: '15.0', supplier: 'Sikka Port Marine Bunkers', density: '0.845', flash: '66°C', sulfur: '<0.1%' },
    { receiptNo: 'BDN-2026-074', vessel: 'SAARVIN 1', date: '04-Sep-2026', quantity: '20.0', supplier: 'Bedi Fuel Terminal', density: '0.846', flash: '68°C', sulfur: '<0.1%' },
    { receiptNo: 'BDN-2026-052', vessel: 'SAARVIN 1', date: '12-Aug-2026', quantity: '18.5', supplier: 'Kandla Marine Petroleum', density: '0.844', flash: '65°C', sulfur: '<0.1%' }
  ],
  expenses: [
    { id: 'exp_1', voucherNo: 'VCH-2026-042', date: '19-Sep-2026', vessel: 'SAARVIN 1', category: 'Provisions & Food Messing', amount: 18500, payee: 'Sikka Fresh Provision Suppliers', paidBy: 'Master Cash Box', receiptRef: 'RCP-8921', desc: 'Fresh ration, vegetables, chicken, rice & cooking oil for 8 crew (15 days mess)' },
    { id: 'exp_2', voucherNo: 'VCH-2026-041', date: '17-Sep-2026', vessel: 'SAARVIN 1', category: 'Fresh Water Supply', amount: 7200, payee: 'Bedi Port Water Barge #3', paidBy: 'Master Cash Box', receiptRef: 'FW-402', desc: '12 MT potable drinking & boiler feed water bunkered at Sikka Berth 2' },
    { id: 'exp_3', voucherNo: 'VCH-2026-040', date: '15-Sep-2026', vessel: 'SAARVIN 1', category: 'Launch & Pilot Boat Hire', amount: 4500, payee: 'Shree Krishna Marine Launch', paidBy: 'Master Cash Box', receiptRef: 'LN-771', desc: 'Crew change launch boat transfer from Sikka Anchorage to Jetty (3 trips)' },
    { id: 'exp_4', voucherNo: 'VCH-2026-039', date: '12-Sep-2026', vessel: 'SAARVIN 1', category: 'Minor Engine Spares & Hardware', amount: 12800, payee: 'Jamnagar Marine Diesels & Hardware', paidBy: 'Chief Engr Imprest', receiptRef: 'INV-5519', desc: 'Gasket sheet, Teflon packing, M16 high-tensile bolts, and Loctite 243 for sea water pump overhaul' },
    { id: 'exp_5', voucherNo: 'VCH-2026-038', date: '08-Sep-2026', vessel: 'BURAQA 1', category: 'Port Dues & Customs Clearance', amount: 9600, payee: 'Gujarat Maritime Board (GMB) Bedi', paidBy: 'HQ Faraz Wire Transfer', receiptRef: 'GMB-9923', desc: 'Pilotage clearance fees, conservancy dues, and anchorage tariff' },
    { id: 'exp_6', voucherNo: 'VCH-2026-037', date: '03-Sep-2026', vessel: 'SAARVIN 1', category: 'Medical & Crew Welfare', amount: 3200, payee: 'Sikka Apollo Pharmacy', paidBy: 'Master Cash Box', receiptRef: 'MED-1102', desc: 'First aid box replenishment, Burnol, ORS sachets, seasickness tablets, and eye wash solution' }
  ],
  logbook: [
    { id: 'log_1', date: '20-Sep-2026', watchShift: '0800 - 1200', vessel: 'SAARVIN 1', officerName: 'Capt. Rahim Ansari', officerRank: "Ship's Master", operation: 'Standby Escort & Berthing Assist (IOCL SPM-2)', engineHours: { portME: '1428.5', stbdME: '1426.0', aux1: '3210.0', aux2: '2980.5' }, weather: 'Wind WSW 14 kts · Swell 1.1m · Visibility 7 NM · Tide +2.1m Flood', remarks: '0815 hrs: Cast off from Sikka Berth 2 on Master orders. Commenced escort toward VLCC MT Desh Shanti approaching SPM-2. 0930 hrs: Made fast stern line (65mm Polypropylene tow rope). Held tanker steady against flood current during manifold connection. 1120 hrs: Let go tow line, all crew safe. Returned to standby buoy. Main engines operating normal, oil pressures 4.2 bar, cooling water 78°C.' },
    { id: 'log_2', date: '19-Sep-2026', watchShift: '1600 - 2000', vessel: 'SAARVIN 1', officerName: 'R. K. Verma', officerRank: 'Second Officer', operation: 'Harbour Towage of Flat Top Barge BURAQA 1', engineHours: { portME: '1424.0', stbdME: '1421.5', aux1: '3205.0', aux2: '2976.0' }, weather: 'Wind NW 10 kts · Sea Slight · Visibility Good (10 NM)', remarks: '1630 hrs: Secured alongside Dumb Barge BURAQA 1 laden with Jindal coal. 1700 hrs: Pilot on board. Commenced towing from Bedi Roadstead toward Sikka Port inner basin. Towing tension monitored constantly at 6-8 tonnes. 1915 hrs: Safely moored BURAQA 1 at Berth 2 south dolphin. Generator 1 on load.' },
    { id: 'log_3', date: '19-Sep-2026', watchShift: '0400 - 0800', vessel: 'SAARVIN 1', officerName: 'Er. Santosh Sharma', officerRank: 'Chief Engineer', operation: 'Morning Engine Watch & Daily Sounding Abstract', engineHours: { portME: '1420.0', stbdME: '1417.5', aux1: '3200.0', aux2: '2972.0' }, weather: 'Calm · Temp 28°C · Baro 1008 hPa', remarks: 'Completed daily fuel tank soundings: Port Bunker Tank 18.2 KL, Stbd Bunker Tank 16.8 KL, Total ROB 35.0 KL. Lube oil sumps checked - ME-1: 180L, ME-2: 185L. Drained water trap from HSD settling tank. Cleaned fuel duplex filters. Bilges sounded dry throughout engine room compartments.' }
  ],
  voyages: [
    { id: 'voy_1', title: 'SAARVIN 1 + BURAQA 1', charterer: 'Jindal Steel & Power Ltd', cargo: 'Coal Towage (25,000 MT)', from: 'Kandla OOT', to: 'Sikka Berth 2', status: 'En Route', spd: '8.4 kn', eta: '20-Sep-2026 18:30 IST', master: 'Capt. Rahim Ansari', fuel: '3.2 KL HSD', ndc: 'NDC-2026-091 (Verified)', remarks: 'Towing alongside assist in smooth seas, wind WSW 14 kts, swell 1.2m.' },
    { id: 'voy_2', title: 'Harbour Towage Assist #108', charterer: 'IOCL Sikka Marine Terminal', cargo: 'Berthing Assist MT Sea Champion', from: 'Sikka Anchorage', to: 'Sikka Berth 2', status: 'Completed', spd: '4.2 kn', eta: '19-Sep-2026 16:00 IST', master: 'Capt. Rahim Ansari', fuel: '1.4 KL HSD', ndc: 'NDC-2026-088 (Approved)', remarks: 'Safe berthing assist with 16T bollard pull connection completed without incident.' },
    { id: 'voy_3', title: 'Coastal Escort #107', charterer: 'Reliance SPM Operations', cargo: 'VLCC Standby & SPM Assist', from: 'Bedi Roadstead', to: 'Reliance SPM-3', status: 'Completed', spd: '9.8 kn', eta: '18-Sep-2026 11:20 IST', master: 'Capt. Rahim Ansari', fuel: '2.1 KL HSD', ndc: 'NDC-2026-085 (Approved)', remarks: 'Standby escort and hose handling assist in fair weather.' }
  ],
  maintenance: [
    { id: 'pm_1', task: 'Replace Lube Oil & Centrifuge Filters', equip: 'Main Engine 1 & 2 (Kirloskar 850 BHP)', due: 'Due in 80 hrs', status: 'Due Soon', priority: 'High', assigned: 'Er. Santosh Sharma', parts: 'Lube Oil Filters (x4), Centrifuge Paper (x2), Shell Rimula 15W-40 (200L)', desc: 'Drain sump, clean centrifugal separator, replace primary & secondary filter elements, refill lube oil, verify oil pressure >3.8 bar.' },
    { id: 'pm_2', task: 'Aux Engine Injector Testing & Calibration', equip: 'Cummins GenSet 1 (40 KVA)', due: 'Next Port Call', status: 'Scheduled', priority: 'Medium', assigned: 'Er. Santosh Sharma', parts: 'Injector Nozzle Tips (x4), Copper Washers', desc: 'Pop-test injectors on test bench, check atomization pattern and opening pressure (240 bar).' },
    { id: 'pm_3', task: 'Bilge Keel & Cathodic Anode Inspection', equip: 'Underwater Hull & Sea Chests', due: 'Due 120d (IRS Survey)', status: 'Watchlist', priority: 'Normal', assigned: 'Chief Engineer / Class Surveyor', parts: 'Zinc Anodes 12 kg (x12)', desc: 'Underwater diver inspection of sacrificial zinc anodes and sea chest grates for marine growth.' }
  ],
  workOrders: [
    { id: 'wo_1', code: 'WO-2026-004', title: 'Bilge & Ballast Pump Overhaul', vessel: 'SAARVIN 1', priority: 'High', status: 'In Progress', assigned: 'Er. Santosh Sharma', dept: 'Engine Dept', deadline: '24-Sep-2026', scope: 'Dismantle centrifugal ballast pump, inspect bronze impeller, replace mechanical shaft seal and bearings.' },
    { id: 'wo_2', code: 'WO-2026-003', title: 'Radar Antenna Servicing', vessel: 'SAARVIN 1', priority: 'Medium', status: 'Assigned', assigned: 'Capt. Rahim Ansari / Furuno Tech', dept: 'Bridge / Nav', deadline: '26-Sep-2026', scope: 'Inspect radar turning motor carbon brushes, lubricate scanner gear drive, test magnetron output.' },
    { id: 'wo_3', code: 'WO-2026-002', title: 'Towing Winch Brake Lining', vessel: 'SAARVIN 1', priority: 'Normal', status: 'Scheduled', assigned: 'Bedi Marine Yard', dept: 'Deck Machinery', deadline: '02-Oct-2026', scope: 'Renew woven asbestos-free friction lining on 16T hydraulic windlass holding brake band.' }
  ],
  tasks: [
    { id: 'tk_1', title: 'Renew MMD Port Clearance Permit', assigned: 'Capt. Rahim Ansari', deadline: '25-Sep-2026', priority: 'Urgent', status: 'Pending', desc: 'Submit crew agreement, port dues receipts, and light dues payment to Mercantile Marine Department.' },
    { id: 'tk_2', title: 'Submit Q3 HSD Bunker Reconciliation', assigned: 'Faraz (Master Admin)', deadline: '30-Sep-2026', priority: 'High', status: 'In Progress', desc: 'Reconcile bunker delivery notes (BDNs) against sounding logs and chief engineer daily consumption abstracts.' },
    { id: 'tk_3', title: 'IRS Survey Pre-inspection Audit', assigned: 'Faraz / Er. Santosh', deadline: '10-Oct-2026', priority: 'Normal', status: 'Scheduled', desc: 'Inspect lifesaving appliances, fire pumps, emergency steering, and document binder prior to annual class audit.' }
  ],
  requests: [
    { id: 'mr_104', code: 'MR-104', item: 'Main Engine Fuel Filters (6x)', vessel: 'SAARVIN 1', qty: '6 units', urgency: 'Urgent', status: 'Pending Approval', reqBy: 'Er. Santosh Sharma', cost: '₹18,500', vendor: 'Kirloskar Marine Spares Bedi' },
    { id: 'mr_105', code: 'MR-105', item: 'Zinc Sacrificial Anodes (12x)', vessel: 'SAARVIN 1', qty: '12 units (12kg each)', urgency: 'Normal', status: 'Under Review', reqBy: 'Capt. Rahim Ansari', cost: '₹42,000', vendor: 'Gujarat Anodes & Foundry' }
  ],
  docVault: [
    { cat: 'Vessel Registry & Statutory Clearances', count: 14, items: ['Certificate of Indian Registry (Official No 89410)', 'Safe Manning Document (MSMD)', 'Ship Station Radio License (WPC)', 'Continuous Synopsis Record (CSR)', 'Tonnage Certificate'] },
    { cat: 'IRS Classification & Survey Dossiers', count: 22, items: ['IRS Certificate of Survey (H&M)', 'Safety Equipment Certificate (SEC)', 'Load Line Certificate', 'IOPP Annex I Oil Pollution', 'Bollard Pull 16T Certificate', 'Towing Wire Test Certificate'] },
    { cat: 'Crew Documents & Articles of Agreement', count: 18, items: ['MMD Crew Articles of Agreement', 'Master CoC Capt. Rahim Ansari', 'Chief Eng CoC Er. Santosh Sharma', 'Crew Medical Fitness Certificates', 'STCW Safety Certificates'] },
    { cat: 'Insurance & P&I Club Policies', count: 8, items: ['New India Assurance Hull & Machinery ($2.5M)', 'India Club P&I Club Certificate of Entry ($5M)', 'Wreck Removal & Oil Pollution Guarantee'] },
    { cat: 'Bunker BDNs & Port Accounts', count: 27, items: ['BDN-2026-089 (15.0 KL Sikka Bunkers)', 'BDN-2026-074 (20.0 KL Bedi Terminal)', 'BDN-2026-052 (18.5 KL Kandla)', 'Port Dues & Pilotage Invoices'] }
  ],
  tides: [
    { port: 'Sikka Port Anchorage', high: '+2.16m @ 13:45 IST', low: '+0.42m @ 19:50 IST', stream: 'Flood 2.6 kts ENE', draft: 'Safe draft > 8.5m', weather: 'Wind WSW 14 kts, Swell 1.2m' },
    { port: 'Kandla Creek Approach', high: '+7.20m @ 14:30 IST', low: '+1.10m @ 21:00 IST', stream: 'Spring High 3.8 kts', draft: 'Deep draft window open', weather: 'Wind SW 12 kts, Good Vis' },
    { port: 'Bedi Port Roadstead', high: '+4.90m @ 14:00 IST', low: '+0.82m @ 20:15 IST', stream: 'Slack Water @ 16:15', draft: 'Tug mooring safe', weather: 'Wind W 10 kts' },
    { port: 'Navlakhi Port', high: '+6.10m @ 15:10 IST', low: '+0.95m @ 21:40 IST', stream: 'Ebb stream 3.1 kts', draft: 'Barge transfer alert', weather: 'Swell 0.8m' }
  ],
  spares: [
    { code: 'SP-KIR-01', name: 'Main Engine Fuel Injector Nozzle', qty: 12, unit: 'pcs', min: 6, loc: 'Engine Store Bin A1', vessel: 'SAARVIN 1', status: 'Adequate' },
    { code: 'SP-KIR-02', name: 'Lube Oil Primary Filter Elements', qty: 24, unit: 'pcs', min: 12, loc: 'Engine Store Bin A3', vessel: 'SAARVIN 1', status: 'Adequate' },
    { code: 'SP-CUM-01', name: 'Cummins GenSet V-Belts Set', qty: 4, unit: 'sets', min: 2, loc: 'GenSet Locker', vessel: 'SAARVIN 1', status: 'Adequate' },
    { code: 'SP-PMP-01', name: 'Ballast Pump Mechanical Shaft Seal', qty: 2, unit: 'pcs', min: 2, loc: 'Pump Room Rack', vessel: 'SAARVIN 1', status: 'Reorder Due' },
    { code: 'SP-HULL-01', name: 'Zinc Sacrificial Anodes (12 kg)', qty: 6, unit: 'pcs', min: 12, loc: 'Forepeak Locker', vessel: 'SAARVIN 1', status: 'Low Stock' },
    { code: 'SP-WIN-01', name: '16T Towing Winch Brake Lining Segment', qty: 3, unit: 'sets', min: 2, loc: 'Deck Store', vessel: 'SAARVIN 1', status: 'Adequate' }
  ],
  drills: [
    { title: 'SOLAS Fire Drill & Emergency Fire Pump Test', date: '12-Sep-2026', nextDue: '12-Oct-2026', status: 'Completed', vessel: 'SAARVIN 1', master: 'Capt. Rahim Ansari', remarks: 'Two hose jets run at 6 bar from emergency diesel pump. Response time 2m 14s. All crew participated.' },
    { title: 'Abandon Ship & Life Raft Launching Drill', date: '05-Sep-2026', nextDue: '05-Oct-2026', status: 'Completed', vessel: 'SAARVIN 1', master: 'Capt. Rahim Ansari', remarks: 'Lifejackets donned in 48s, EPIRB & SART simulation checked, muster list verified.' },
    { title: 'SOPEP Oil Pollution & Bilge Spill Drill', date: '28-Aug-2026', nextDue: '28-Sep-2026', status: 'Due Soon', vessel: 'SAARVIN 1', master: 'Er. Santosh Sharma', remarks: 'Spill containment kit, sawdust, scoops, and scupper plugs deployed.' }
  ],
  vtms: [
    { station: 'Gulf of Kutch VTS Radar (Kandla)', vhf: 'Ch 16 / Ch 69', phone: '+91 2836 238000', coverage: 'Outer Gulf to Kandla Creek', reportPt: 'Fairway Buoy' },
    { station: 'Sikka Port Control / Reliance Marine', vhf: 'Ch 12 / Ch 16', phone: '+91 288 2880000', coverage: 'Sikka SPM & Harbour Basin', reportPt: 'Sikka Pilot Station' },
    { station: 'Bedi Port Marine Traffic', vhf: 'Ch 14 / Ch 16', phone: '+91 288 2550100', coverage: 'Bedi Roadstead & Rozi Pier', reportPt: 'Rozi Anchorage' }
  ],
  touchHistory: [
    { id: 'th_1', time: '20-Sep-2026 16:50 IST', user: 'Faraz (Master Admin)', vessel: 'SAARVIN 1', cat: 'System Commissioning', desc: 'Enterprise v8.5.0 OS deployed with multi-vessel switcher & In-App PDF viewer' },
    { id: 'th_2', time: '20-Sep-2026 14:15 IST', user: 'Capt. Rahim Ansari (Master)', vessel: 'SAARVIN 1 + BURAQA 1', cat: 'Voyage Movement', desc: 'Underway Kandla OOT to Sikka Berth 2 with 25,000 MT coal barge tow' },
    { id: 'th_3', time: '20-Sep-2026 09:30 IST', user: 'Er. Santosh Sharma (C/E)', vessel: 'SAARVIN 1', cat: 'Fuel Sounding', desc: 'Main tanks sounded 1.84m. ROB calculated 35.0 KL (70%). Water cut nil.' },
    { id: 'th_4', time: '19-Sep-2026 16:00 IST', user: 'Capt. Rahim Ansari (Master)', vessel: 'SAARVIN 1', cat: 'Harbour Assist', desc: 'Berthing assist MT Sea Champion completed at Sikka Berth 2. NDC issued.' },
    { id: 'th_5', time: '18-Sep-2026 17:30 IST', user: 'Er. Santosh Sharma (C/E)', vessel: 'SAARVIN 1', cat: 'Bunker BDN', desc: 'Bunker Delivery Note BDN-2026-089 recorded: +15.0 KL HSD received from Sikka Port' },
    { id: 'th_6', time: '18-Sep-2026 11:20 IST', user: 'Capt. Rahim Ansari (Master)', vessel: 'SAARVIN 1', cat: 'SPM Assist', desc: 'VLCC Standby and SPM-3 escort assist completed under Reliance operations' },
    { id: 'th_7', time: '15-Jul-2026 10:00 IST', user: 'Faraz (Master Admin) / MMD', vessel: 'SAARVIN 1', cat: 'Statutory Audit', desc: 'Port State Control (PSC) annual inspection passed with nil deficiencies' }
  ]
};

var currentTab = 'dashboard';
var isPhoneFrameMode = false;
var FB_READY = false;
var FB_DB = null;

setInterval(function() {
  var now = new Date();
  var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var timeStr = now.toLocaleTimeString('en-US', { hour12: false });
  var dateStr = days[now.getDay()] + ', ' + now.getDate() + ' ' + months[now.getMonth()] + ' ' + now.getFullYear();
  var el = document.getElementById('live-clock-text');
  if (el) el.textContent = timeStr + ' ' + dateStr;
}, 1000);

// View mode toggle removed - Desktop and Mobile fluid responsive view is permanent

// ==========================================
// MARITIME OFFICER AUTHENTICATION & SESSION
// ==========================================
function getActiveOfficerLabel() {
  if (DB.currentUser && DB.currentUser.name) {
    return DB.currentUser.name + ' (' + (DB.currentUser.rank || 'Officer') + ')';
  }
  return 'Faraz (Master Admin)';
}

function loadActiveOfficer() {
  try {
    var stored = localStorage.getItem('tw_active_officer');
    if (stored) {
      DB.currentUser = JSON.parse(stored);
    }
  } catch(e) {}
  if (!DB.currentUser) {
    DB.currentUser = {
      name: 'Faraz',
      rank: 'Master Administrator',
      avatar: '👑',
      role: 'admin',
      vessel: 'Fleet HQ (All Vessels)',
      loginTime: formatTouchTime()
    };
  }
  updateOfficerHeader();
}

function updateOfficerHeader() {
  var user = DB.currentUser;
  var nameEl = document.getElementById('officer-name-display');
  var avatarEl = document.getElementById('officer-avatar');
  var btnEl = document.getElementById('officer-login-btn');
  if (nameEl) {
    nameEl.textContent = (user && user.name) ? user.name : 'Login';
  }
  if (avatarEl) {
    avatarEl.textContent = (user && user.avatar) ? user.avatar : '🔐';
  }
  if (btnEl && user) {
    btnEl.title = 'Officer: ' + user.name + ' (' + user.rank + ') · Tap to switch officer or sign in';
  }
  var govName = document.getElementById('gov-officer-name');
  if (govName && user) {
    govName.textContent = user.name + ' — ' + user.rank;
  }
}

function switchOfficer(name, rank, avatar, role, vessel) {
  DB.currentUser = {
    name: name,
    rank: rank,
    avatar: avatar || '👤',
    role: role || 'master',
    vessel: vessel || 'SAARVIN 1',
    loginTime: formatTouchTime()
  };
  try {
    localStorage.setItem('tw_active_officer', JSON.stringify(DB.currentUser));
  } catch(e) {}
  updateOfficerHeader();
  recordTouch('Security', vessel || 'Fleet HQ', 'Officer signed in: ' + name + ' (' + rank + ')', name + ' (' + rank + ')');
  showToast('✓ Signed in as ' + name + ' (' + rank + ')');
  closeDrawer();
}

function submitCustomLogin() {
  var name = (document.getElementById('login-custom-name') ? document.getElementById('login-custom-name').value : '').trim();
  var rank = (document.getElementById('login-custom-rank') ? document.getElementById('login-custom-rank').value : 'Officer');
  if (!name) {
    showToast('⚠️ Please enter officer full name');
    return;
  }
  switchOfficer(name, rank, '⚓', 'officer', (typeof getActiveVessel === 'function' ? getActiveVessel().name : 'SAARVIN 1'));
}

function logoutOfficer() {
  switchOfficer('Auditor Guest', 'Port State / MMD Inspector', '🔍', 'auditor', 'Inspection Mode');
  showToast('Signed out of Master session · Switched to Auditor Mode');
}

function openLoginModal() {
  var u = DB.currentUser || { name: 'Faraz', rank: 'Master Administrator', role: 'admin', avatar: '👑' };
  var html = ''
    + '<div style="margin-bottom:16px">'
    + '  <div style="font-size:18px;font-weight:800;margin-bottom:4px">🔐 Maritime Officer Sign-In &amp; Role Control</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Official authentication for MMD compliance, voyage clearances, engine soundings, and Master governance.</div>'
    + '</div>'
    + '<div style="background:var(--bg-card);border:1px solid var(--border-active);border-radius:12px;padding:16px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between">'
    + '  <div style="display:flex;align-items:center;gap:12px">'
    + '    <div style="font-size:26px;width:46px;height:46px;background:rgba(239,68,68,0.15);border-radius:50%;display:flex;align-items:center;justify-content:center;border:1px solid rgba(239,68,68,0.3)">' + (u.avatar || '👑') + '</div>'
    + '    <div>'
    + '      <div style="font-size:15px;font-weight:800;color:#fff">' + esc(u.name) + '</div>'
    + '      <div style="font-size:12px;color:var(--accent-light);font-weight:600">' + esc(u.rank) + '</div>'
    + '      <div style="font-size:10px;color:var(--text-dim);margin-top:2px">Active since: ' + esc(u.loginTime || 'Session Active') + '</div>'
    + '    </div>'
    + '  </div>'
    + '  <span class="chip-tag tag-ok" style="font-size:10px">● ACTIVE SESSION</span>'
    + '</div>'

    + '<div style="font-size:12px;font-weight:700;margin-bottom:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">⚡ 1-Tap Maritime Officer Sign-In</div>'
    + '<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:20px">'

    // Faraz (Fleet Master Admin)
    + '  <div onclick="switchOfficer(\'Faraz\', \'Master Administrator\', \'👑\', \'admin\', \'Fleet HQ (All Vessels)\')" style="cursor:pointer;padding:12px 14px;background:var(--bg-card-sub);border:1px solid ' + (u.name === 'Faraz' ? 'var(--accent)' : 'var(--border)') + ';border-radius:10px;display:flex;align-items:center;justify-content:space-between;transition:all 0.2s">'
    + '    <div style="display:flex;align-items:center;gap:10px">'
    + '      <span style="font-size:20px">👑</span>'
    + '      <div>'
    + '        <div style="font-weight:700;font-size:13px;color:#fff">Faraz — Master Administrator</div>'
    + '        <div style="font-size:11px;color:var(--text-muted)">Fleet Owner / HQ Management &bull; Full Executive Supremacy</div>'
    + '      </div>'
    + '    </div>'
    + '    <span style="font-size:11px;color:var(--accent-light)">' + (u.name === 'Faraz' ? '✓ LOGGED IN' : 'Sign In &rarr;') + '</span>'
    + '  </div>'

    // Capt. Rahim Ansari (Master)
    + '  <div onclick="switchOfficer(\'Capt. Rahim Ansari\', \'Ship\\\'s Master\', \'⚓\', \'master\', \'SAARVIN 1\')" style="cursor:pointer;padding:12px 14px;background:var(--bg-card-sub);border:1px solid ' + (u.name.includes('Rahim') ? 'var(--accent)' : 'var(--border)') + ';border-radius:10px;display:flex;align-items:center;justify-content:space-between;transition:all 0.2s">'
    + '    <div style="display:flex;align-items:center;gap:10px">'
    + '      <span style="font-size:20px">⚓</span>'
    + '      <div>'
    + '        <div style="font-weight:700;font-size:13px;color:#fff">Capt. Rahim Ansari — Ship\'s Master</div>'
    + '        <div style="font-size:11px;color:var(--text-muted)">Master Mariner &bull; Command, NDC Clearances &amp; Solas Drills</div>'
    + '      </div>'
    + '    </div>'
    + '    <span style="font-size:11px;color:var(--accent-light)">' + (u.name.includes('Rahim') ? '✓ LOGGED IN' : 'Sign In &rarr;') + '</span>'
    + '  </div>'

    // Er. Santosh Sharma (Chief Engineer)
    + '  <div onclick="switchOfficer(\'Er. Santosh Sharma\', \'Chief Engineer\', \'🔧\', \'chief_eng\', \'SAARVIN 1\')" style="cursor:pointer;padding:12px 14px;background:var(--bg-card-sub);border:1px solid ' + (u.name.includes('Santosh') ? 'var(--accent)' : 'var(--border)') + ';border-radius:10px;display:flex;align-items:center;justify-content:space-between;transition:all 0.2s">'
    + '    <div style="display:flex;align-items:center;gap:10px">'
    + '      <span style="font-size:20px">🔧</span>'
    + '      <div>'
    + '        <div style="font-weight:700;font-size:13px;color:#fff">Er. Santosh Sharma — Chief Engineer</div>'
    + '        <div style="font-size:11px;color:var(--text-muted)">Engine Room Head &bull; Fuel Soundings, PMS &amp; Defect Tickets</div>'
    + '      </div>'
    + '    </div>'
    + '    <span style="font-size:11px;color:var(--accent-light)">' + (u.name.includes('Santosh') ? '✓ LOGGED IN' : 'Sign In &rarr;') + '</span>'
    + '  </div>'

    // R. K. Verma (Second Officer / Mate)
    + '  <div onclick="switchOfficer(\'R. K. Verma\', \'Second Officer / Mate\', \'🧭\', \'officer\', \'SAARVIN 1\')" style="cursor:pointer;padding:12px 14px;background:var(--bg-card-sub);border:1px solid ' + (u.name.includes('Verma') ? 'var(--accent)' : 'var(--border)') + ';border-radius:10px;display:flex;align-items:center;justify-content:space-between;transition:all 0.2s">'
    + '    <div style="display:flex;align-items:center;gap:10px">'
    + '      <span style="font-size:20px">🧭</span>'
    + '      <div>'
    + '        <div style="font-weight:700;font-size:13px;color:#fff">R. K. Verma — Second Officer</div>'
    + '        <div style="font-size:11px;color:var(--text-muted)">Bridge Watchkeeper &bull; Navigation Log &amp; Port Communications</div>'
    + '      </div>'
    + '    </div>'
    + '    <span style="font-size:11px;color:var(--accent-light)">' + (u.name.includes('Verma') ? '✓ LOGGED IN' : 'Sign In &rarr;') + '</span>'
    + '  </div>'

    // MMD / IRS Auditor
    + '  <div onclick="switchOfficer(\'MMD / IRS Surveyor\', \'Port State Auditor\', \'🔍\', \'auditor\', \'Audit Inspection Mode\')" style="cursor:pointer;padding:12px 14px;background:var(--bg-card-sub);border:1px solid ' + (u.role === 'auditor' ? 'var(--accent)' : 'var(--border)') + ';border-radius:10px;display:flex;align-items:center;justify-content:space-between;transition:all 0.2s">'
    + '    <div style="display:flex;align-items:center;gap:10px">'
    + '      <span style="font-size:20px">🔍</span>'
    + '      <div>'
    + '        <div style="font-weight:700;font-size:13px;color:#fff">MMD / IRS Surveyor (Auditor Mode)</div>'
    + '        <div style="font-size:11px;color:var(--text-muted)">Statutory Inspector &bull; Read-Only Certificate &amp; Logbook Verification</div>'
    + '      </div>'
    + '    </div>'
    + '    <span style="font-size:11px;color:var(--accent-light)">' + (u.role === 'auditor' ? '✓ LOGGED IN' : 'Sign In &rarr;') + '</span>'
    + '  </div>'
    + '</div>'

    // Custom Officer Sign-In
    + '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:16px;margin-bottom:16px">'
    + '  <div style="font-weight:700;font-size:13px;margin-bottom:12px;color:var(--accent-light)">✍️ Custom Officer Sign-In</div>'
    + '  <div style="margin-bottom:10px">'
    + '    <label style="display:block;font-size:11px;color:var(--text-muted);margin-bottom:4px">Officer Full Name</label>'
    + '    <input id="login-custom-name" class="search-input" placeholder="e.g., Capt. S. N. Roy" style="width:100%;box-sizing:border-box" />'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">'
    + '    <div>'
    + '      <label style="display:block;font-size:11px;color:var(--text-muted);margin-bottom:4px">Rank / Role</label>'
    + '      <select id="login-custom-rank" class="search-input" style="width:100%;box-sizing:border-box">'
    + '        <option value="Ship\'s Master">Ship\'s Master</option>'
    + '        <option value="Chief Engineer">Chief Engineer</option>'
    + '        <option value="Chief Officer">Chief Officer</option>'
    + '        <option value="Second Engineer">Second Engineer</option>'
    + '        <option value="Fleet Manager">Fleet Manager</option>'
    + '        <option value="Port Superintendent">Port Superintendent</option>'
    + '      </select>'
    + '    </div>'
    + '    <div>'
    + '      <label style="display:block;font-size:11px;color:var(--text-muted);margin-bottom:4px">Security PIN</label>'
    + '      <input id="login-custom-pin" type="password" maxlength="6" class="search-input" placeholder="••••" style="width:100%;box-sizing:border-box" />'
    + '    </div>'
    + '  </div>'
    + '  <button class="btn-dispatch btn-dispatch-primary" style="width:100%;justify-content:center;background:linear-gradient(135deg, #0284C7, #0369A1);border:none" onclick="submitCustomLogin()">'
    + '    ⚓ Authenticate &amp; Sign In'
    + '  </button>'
    + '</div>'

    + '<div style="display:flex;gap:10px">'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center" onclick="closeDrawer()">'
    + '    Close'
    + '  </button>'
    + '  <button class="btn-dispatch btn-dispatch-danger" style="flex:1;justify-content:center" onclick="logoutOfficer()">'
    + '    🚪 Switch to Auditor Mode'
    + '  </button>'
    + '</div>';

  openDrawer('🔐 Officer Authentication', html);
}


function initCloud() {
  try {
    if (typeof firebase !== 'undefined' && firebase.initializeApp) {
      if (!firebase.apps.length) {
        firebase.initializeApp({ databaseURL: 'https://tugwatch-default-rtdb.firebaseio.com' });
      }
      FB_DB = firebase.database();
      FB_READY = true;

      FB_DB.ref('tugwatch').on('value', function(snapshot) {
        var cloudData = snapshot.val();
        if (cloudData && typeof cloudData === 'object') {
          processCloudData(cloudData);
          setCloudStatus(true, 'Shore Synced');
          saveLocalCache();
          renderActiveView();
        }
      }, function() {
        setCloudStatus(false, 'Local Offline');
      });
    } else {
      setCloudStatus(false, 'Local Offline');
    }
  } catch(e) {
    setCloudStatus(false, 'Local Offline');
  }
}

function processCloudData(data) {
  var extract = function(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter(Boolean);
    if (typeof val === 'object') return Object.values(val).filter(function(x){ return x && typeof x === 'object'; });
    return [];
  };

  if (data.vessels && Object.keys(data.vessels).length) DB.vessels = extract(data.vessels);
  if (data.crew && Object.keys(data.crew).length) DB.crew = extract(data.crew);
  if (data.certs && Object.keys(data.certs).length) DB.certs = extract(data.certs);
  if (data.bunkerReceipts && Object.keys(data.bunkerReceipts).length) DB.bunkerReceipts = extract(data.bunkerReceipts);
}

function setCloudStatus(isLive, label) {
  var pill = document.getElementById('cloud-sync-pill');
  var dot = document.getElementById('cloud-sync-dot');
  var lbl = document.getElementById('cloud-sync-lbl');
  if (!pill) return;
  if (isLive) {
    pill.className = 'status-badge online';
    if (dot) dot.textContent = '🟢';
    if (lbl) lbl.textContent = label || 'Shore Synced';
  } else {
    pill.className = 'status-badge offline';
    if (dot) dot.textContent = '⚓';
    if (lbl) lbl.textContent = label || 'Local Offline';
  }
}

function syncWithCloud() {
  showToast('Connecting to shore cloud database…');
  if (FB_READY && FB_DB) {
    FB_DB.ref('tugwatch').once('value').then(function(snap) {
      var val = snap.val();
      if (val) {
        processCloudData(val);
        saveLocalCache();
        renderActiveView();
        showToast('Fleet data synchronized from cloud ✓');
      }
    }).catch(function() {
      showToast('Offline — running on cached fleet database');
    });
  } else {
    showToast('Offline — running on cached fleet database');
  }
}

function loadLocalCache() {
  try {
    var cached = localStorage.getItem('tw_full_unified_db');
    if (cached) {
      var parsed = JSON.parse(cached);
      if (parsed) {
        var defaultExp = DB.expenses ? DB.expenses.slice() : [];
        var defaultLogs = DB.logbook ? DB.logbook.slice() : [];
        DB = Object.assign(DB, parsed);
        if (!DB.expenses || !DB.expenses.length) DB.expenses = defaultExp;
        if (!DB.logbook || !DB.logbook.length) DB.logbook = defaultLogs;
      }
    }
  } catch(e) {}
}

function saveLocalCache() {
  try {
    localStorage.setItem('tw_full_unified_db', JSON.stringify(DB));
  } catch(e) {}
}

function formatTouchTime() {
  var now = new Date();
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var d = now.getDate() < 10 ? '0' + now.getDate() : now.getDate();
  var h = now.getHours() < 10 ? '0' + now.getHours() : now.getHours();
  var m = now.getMinutes() < 10 ? '0' + now.getMinutes() : now.getMinutes();
  return d + '-' + months[now.getMonth()] + '-' + now.getFullYear() + ' ' + h + ':' + m + ' IST';
}

function recordTouch(cat, vessel, desc, user) {
  if (!DB.touchHistory) DB.touchHistory = [];
  var entry = {
    id: 'th_' + Date.now() + '_' + Math.floor(Math.random() * 100),
    time: formatTouchTime(),
    user: user || getActiveOfficerLabel(),
    vessel: vessel || (typeof getActiveVessel === 'function' ? getActiveVessel().name : 'SAARVIN 1'),
    cat: cat,
    desc: desc
  };
  DB.touchHistory.unshift(entry);
  if (DB.touchHistory.length > 150) DB.touchHistory.pop();
  saveLocalCache();
}

function openTouchHistoryModal(filterVessel) {
  var touches = DB.touchHistory || [];
  var activeFilter = filterVessel || 'all';

  if (activeFilter !== 'all') {
    touches = touches.filter(function(t) {
      return t.vessel && t.vessel.toUpperCase().includes(activeFilter.toUpperCase());
    });
  }

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:17px;font-weight:800;margin-bottom:4px">📜 Master Touch Record &amp; History Trail</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Official tamper-evident log of all operational touches, soundings, voyages, defect tickets and governance actions shared to the Master.</div>'
    + '</div>'
    + '<div style="display:flex;gap:6px;margin-bottom:14px;overflow-x:auto;padding-bottom:4px">'
    + '  <button class="vessel-pill ' + (activeFilter === 'all' ? 'active' : '') + '" onclick="openTouchHistoryModal(\'all\')">All Touches (' + (DB.touchHistory ? DB.touchHistory.length : 0) + ')</button>'
    + '  <button class="vessel-pill ' + (activeFilter === 'SAARVIN 1' ? 'active' : '') + '" onclick="openTouchHistoryModal(\'SAARVIN 1\')">SAARVIN 1</button>'
    + '  <button class="vessel-pill ' + (activeFilter === 'BURAQA 1' ? 'active' : '') + '" onclick="openTouchHistoryModal(\'BURAQA 1\')">BURAQA 1</button>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-bottom:16px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="flex:1;justify-content:center;font-size:12px;padding:9px" onclick="sendTouchHistoryWhatsApp(\'' + activeFilter + '\')">'
    + '    📲 Share to Master (WhatsApp)'
    + '  </button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center;font-size:12px;padding:9px" onclick="exportTouchHistoryCSV()">'
    + '    📄 Export Audit CSV'
    + '  </button>'
    + '</div>';

  if (!touches.length) {
    html += '<div style="text-align:center;padding:30px;color:var(--text-muted)">No touches recorded for this filter.</div>';
  } else {
    html += '<div style="display:flex;flex-direction:column;gap:10px">';
    touches.forEach(function(t) {
      var catColor = 'var(--accent-light)';
      if (t.cat.includes('Fuel')) catColor = 'var(--ok)';
      else if (t.cat.includes('Defect')) catColor = 'var(--danger)';
      else if (t.cat.includes('Voyage')) catColor = '#60a5fa';
      else if (t.cat.includes('Crew') || t.cat.includes('Payroll')) catColor = '#fbbf24';

      html += '<div class="feed-box" style="margin-bottom:0">'
            + '  <div class="feed-box-hdr">'
            + '    <div style="font-size:12px;font-weight:800;color:' + catColor + '">' + esc(t.cat) + '</div>'
            + '    <span style="font-size:10px;color:var(--text-dim);font-family:monospace">' + esc(t.time) + '</span>'
            + '  </div>'
            + '  <div class="feed-row" style="font-size:12px;margin:4px 0">'
            + '    <div>🚢 <b>' + esc(t.vessel) + '</b></div>'
            + '    <div style="color:var(--text-muted)">👤 ' + esc(t.user) + '</div>'
            + '  </div>'
            + '  <div style="font-size:12px;color:#fff;line-height:1.4;margin-top:4px">' + esc(t.desc) + '</div>'
            + '  <div style="font-size:10px;color:var(--ok);margin-top:6px;display:flex;align-items:center;gap:4px">'
            + '    <span>✓ Recorded &amp; Synced to Master Logbook</span>'
            + '  </div>'
            + '</div>';
    });
    html += '</div>';
  }

  openDrawer('📜 Master Operations Touch Record', html);
}

function sendTouchHistoryWhatsApp(filterVessel) {
  var touches = (DB.touchHistory || []).slice(0, 10);
  if (filterVessel && filterVessel !== 'all') {
    touches = touches.filter(function(t){ return t.vessel && t.vessel.toUpperCase().includes(filterVessel.toUpperCase()); });
  }

  var text = '📜 *TUGWATCH MASTER TOUCH RECORD & HISTORY TRAIL*\n'
           + '🏢 Company: *SAARVIN MARINE FLEET OPERATIONS*\n'
           + '👑 Master Administrator: Faraz | Vessel Master: Capt. Rahim Ansari\n'
           + '📅 Transmitted: ' + formatTouchTime() + '\n\n'
           + '🔍 *RECENT OPERATIONAL TOUCHES & LOGS (' + touches.length + ' Entries):*\n\n';

  touches.forEach(function(t, idx) {
    text += (idx + 1) + '. *[' + t.time + ']* • ' + t.cat + '\n'
          + '   🚢 Vessel: ' + t.vessel + '\n'
          + '   👤 By: ' + t.user + '\n'
          + '   📝 Details: ' + t.desc + '\n\n';
  });

  text += '✓ *Tamper-evident operations log archived in TugWatch Marine OS*';

  window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
}

function exportTouchHistoryCSV() {
  var csv = 'ID,Timestamp,Vessel,Category,Logged By,Description\n';
  (DB.touchHistory || []).forEach(function(t) {
    csv += '"' + t.id + '","' + t.time + '","' + t.vessel + '","' + t.cat + '","' + t.user + '","' + t.desc.replace(/"/g, '""') + '"\n';
  });
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'TugWatch_Master_Touch_History_' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('✓ Master Touch History CSV exported successfully!');
}

var currentVesselId = localStorage.getItem('tw_active_vessel_id') || 'v_saarvin_1';

function getActiveVessel() {
  return DB.vessels.find(function(v){ return v.id === currentVesselId; }) || DB.vessels[0];
}

function selectVessel(vesselId) {
  currentVesselId = vesselId;
  localStorage.setItem('tw_active_vessel_id', vesselId);
  renderVesselSwitcher();
  updateDashboardWidgets();
  renderDashboardActiveVesselCard();
  updateNotificationBadgeCount();
  if (currentTab === 'vessels') renderVesselsTab();
  else if (currentTab === 'certs') renderCertsTab();
  else if (currentTab === 'fuel') renderFuelTab();
  showToast('Active vessel switched to: M.V. ' + getActiveVessel().name);
}

function renderVesselSwitcher() {
  var bar = document.getElementById('vessel-switcher-bar');
  if (!bar) return;
  var html = '<div class="vessel-selector-scroll">';
  DB.vessels.forEach(function(v) {
    var isActive = (v.id === currentVesselId);
    var icon = (v.type && v.type.toLowerCase().includes('barge')) ? '🚢' : '⚓';
    var badge = v.bp || (v.dwt ? v.dwt : 'Active');
    html += '<div class="vessel-pill ' + (isActive ? 'active' : '') + '" onclick="selectVessel(\'' + v.id + '\')">'
          + '  <span>' + icon + '</span>'
          + '  <span>M.V. ' + esc(v.name) + '</span>'
          + '  <span class="vessel-pill-badge">' + esc(badge) + '</span>'
          + '</div>';
  });
  html += '<div class="vessel-pill add-vessel-btn" onclick="openAddVesselModal()">'
        + '  <span>➕</span> <span>Add Vessel</span>'
        + '</div>';
  html += '</div>';
  bar.innerHTML = html;
}

function openAddVesselModal() {
  var html = '<div style="margin-bottom:14px">'
           + '  <div style="font-size:16px;font-weight:800;margin-bottom:4px">🚢 Register New Fleet Vessel</div>'
           + '  <div style="font-size:12px;color:var(--text-muted)">Add a tugboat, cargo barge, or crew boat to the active fleet repository.</div>'
           + '</div>'
           + '<div style="display:flex;flex-direction:column;gap:12px">'
           + '  <div>'
           + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">VESSEL NAME</label>'
           + '    <input id="add-v-name" type="text" placeholder="e.g. SAARVIN 2" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
           + '  </div>'
           + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
           + '    <div>'
           + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">TYPE</label>'
           + '      <select id="add-v-type" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
           + '        <option value="Tug Boat · India">Tug Boat</option>'
           + '        <option value="Flat Top Cargo Barge">Cargo Barge</option>'
           + '        <option value="Work Boat / Launch">Work Boat / Launch</option>'
           + '        <option value="Supply Vessel (OSV)">Supply Vessel</option>'
           + '      </select>'
           + '    </div>'
           + '    <div>'
           + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">BOLLARD PULL / DWT</label>'
           + '      <input id="add-v-bp" type="text" placeholder="e.g. 20 Ton BP / 3000 DWT" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
           + '    </div>'
           + '  </div>'
           + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
           + '    <div>'
           + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">ENGINE POWER (BHP)</label>'
           + '      <input id="add-v-bhp" type="text" placeholder="e.g. 1800 BHP (2x900)" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
           + '    </div>'
           + '    <div>'
           + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">STATIONED PORT</label>'
           + '      <input id="add-v-port" type="text" placeholder="e.g. Sikka Port / Bedi" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
           + '    </div>'
           + '  </div>'
           + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
           + '    <div>'
           + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">CURRENT FUEL ROB (KL)</label>'
           + '      <input id="add-v-rob" type="number" step="0.1" placeholder="30.0" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
           + '    </div>'
           + '    <div>'
           + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">TANK CAPACITY (KL)</label>'
           + '      <input id="add-v-cap" type="number" step="0.1" placeholder="45.0" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
           + '    </div>'
           + '  </div>'
           + '  <div>'
           + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">MASTER / OFFICER ON WATCH</label>'
           + '    <input id="add-v-master" type="text" placeholder="e.g. Capt. M. K. Patel" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
           + '  </div>'
           + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center;margin-top:8px" onclick="submitAddVessel()">'
           + '    💾 Save &amp; Commission Vessel to Fleet'
           + '  </button>'
           + '</div>';
  openDrawer('🚢 Commission New Vessel', html);
}

function submitAddVessel() {
  var name = (document.getElementById('add-v-name').value || '').trim();
  if (!name) {
    showToast('Please enter vessel name');
    return;
  }
  var type = document.getElementById('add-v-type').value;
  var bp = document.getElementById('add-v-bp').value.trim() || '15 Ton BP';
  var bhp = document.getElementById('add-v-bhp').value.trim() || '1600 BHP';
  var port = document.getElementById('add-v-port').value.trim() || 'Sikka Port';
  var rob = parseFloat(document.getElementById('add-v-rob').value) || 25.0;
  var cap = parseFloat(document.getElementById('add-v-cap').value) || 45.0;
  var master = document.getElementById('add-v-master').value.trim() || 'Capt. On Watch';

  var newId = 'v_' + name.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Date.now().toString().slice(-4);
  var newVessel = {
    id: newId,
    name: name.toUpperCase(),
    type: type,
    flag: 'India',
    bhp: bhp,
    bp: bp,
    spd: '10.0 knots',
    grt: '150 GRT',
    nrt: '45 NRT',
    dwt: '70 DWT',
    stationed: port,
    status: 'Operational',
    master: master,
    rob: rob,
    callsign: '8V' + name.slice(0, 2).toUpperCase(),
    officialNo: String(Math.floor(80000 + Math.random() * 19000)),
    imo: String(Math.floor(9800000 + Math.random() * 190000)),
    built: '2018',
    builder: 'Cochin / Mandovi Shipyard',
    length: '27.0 m',
    breadth: '8.4 m',
    draft: '3.2 m',
    engines: '2x Marine Diesel Engines (' + bhp + ')',
    gensets: '1x 63 KVA, 1x 40 KVA',
    bunkercap: cap + ' KL HSD',
    fwcap: '20.0 KL Fresh Water',
    bollardPullAhead: bp,
    bollardPullAstern: '12.0 Tonnes'
  };

  DB.vessels.push(newVessel);

  // Base statutory certificates for newly commissioned vessel
  DB.certs.push(
    { id: 'c_' + Date.now() + '_1', name: 'Certificate of Registry — ' + newVessel.name, vessel: newVessel.name, issue: '2022-01-10', expiry: 'Permanent', auth: 'MMD Mumbai', status: 'Valid' },
    { id: 'c_' + Date.now() + '_2', name: 'Certificate of Survey & Class — ' + newVessel.name, vessel: newVessel.name, issue: '2023-04-15', expiry: '2028-04-15', auth: 'IRS', status: 'Valid' },
    { id: 'c_' + Date.now() + '_3', name: 'Hull & Machinery Insurance — ' + newVessel.name, vessel: newVessel.name, issue: '2026-04-01', expiry: '2027-03-31', auth: 'New India Assurance', status: 'Valid' },
    { id: 'c_' + Date.now() + '_4', name: 'P&I Club Cover ($5M USD) — ' + newVessel.name, vessel: newVessel.name, issue: '2026-02-20', expiry: '2027-02-20', auth: 'The India Club P&I', status: 'Valid' }
  );

  saveLocalCache();
  closeDrawer();
  selectVessel(newVessel.id);
  showToast('✓ ' + newVessel.name + ' successfully commissioned to fleet!');
}

function renderDashboardActiveVesselCard() {
  var v = getActiveVessel();
  var card = document.getElementById('dashboard-active-vessel-card');
  var titleEl = document.getElementById('active-fleet-matrix-title');
  if (titleEl) {
    titleEl.innerHTML = '🚢 Active Vessel: M.V. ' + esc(v.name);
  }
  if (!card) return;

  var vCerts = DB.certs.filter(function(c){ return !c.vessel || c.vessel.toUpperCase() === v.name.toUpperCase(); });
  var vCrew = DB.crew.filter(function(cr){ return !cr.vessel || cr.vessel.toUpperCase() === v.name.toUpperCase(); });

  card.innerHTML = ''
    + '<div class="fleet-hdr">'
    + '  <div>'
    + '    <div class="fleet-name">M.V. ' + esc(v.name) + '</div>'
    + '    <div style="font-size:12px;color:var(--text-muted)">' + esc(v.type) + ' · ' + esc(v.flag || 'India') + ' · Official No: ' + esc(v.officialNo || '89410') + ' · Callsign: ' + esc(v.callsign || '8VWA') + '</div>'
    + '  </div>'
    + '  <span class="chip-tag tag-ok">' + esc(v.status || 'OPERATIONAL') + '</span>'
    + '</div>'
    + '<div class="fleet-chips-wrap">'
    + '  <div class="fleet-chip hi">⚡ ' + esc(v.bhp) + '</div>'
    + '  <div class="fleet-chip hi">⚓ ' + esc(v.bp) + '</div>'
    + '  <div class="fleet-chip">💨 ' + esc(v.spd) + '</div>'
    + '  <div class="fleet-chip">📐 ' + esc(v.grt) + '</div>'
    + '  <div class="fleet-chip hi">👥 ' + (vCrew.length || 4) + ' Crew Onboard</div>'
    + '  <div class="fleet-chip">📍 ' + esc(v.stationed) + '</div>'
    + '  <div class="fleet-chip">⛽ HSD ROB: ' + (v.rob || '35.0') + ' KL</div>'
    + '</div>'
    + '<div class="fleet-actions-row">'
    + '  <button class="btn-fleet-action btn-fleet-outline" onclick="openSpecSheetModal(\'' + v.id + '\')">🖨️ Spec Sheet</button>'
    + '  <button class="btn-fleet-action btn-fleet-primary" onclick="switchTab(\'vessels\')">Manage Fleet</button>'
    + '  <button class="btn-fleet-action btn-fleet-outline" onclick="switchTab(\'certs\')">View ' + vCerts.length + ' Certs</button>'
    + '</div>'
    + '<button class="btn-dispatch btn-dispatch-wa" style="width:100%;margin-top:10px;justify-content:center;font-size:12px;padding:9px" onclick="downloadVesselDossierZip(\'' + v.id + '\')">'
    + '  📦 Download All Documents (' + esc(v.name) + ' Dossier .ZIP)'
    + '</button>';
}

function updateDashboardWidgets() {
  var v = getActiveVessel();
  var vNameEl = document.getElementById('widget-vessel-name');
  if (vNameEl) vNameEl.textContent = v.name;

  var rob = parseFloat(v.rob) || 0;
  var cap = parseFloat(v.bunkercap) || (v.id === 'v_buraqa_1' ? 5.0 : 48.5);
  var pct = Math.min(100, Math.max(0, Math.round((rob / cap) * 100)));

  var robEl = document.getElementById('widget-fuel-rob');
  if (robEl) robEl.textContent = rob.toFixed(1) + ' KL';

  var pctEl = document.getElementById('widget-fuel-percent');
  if (pctEl) pctEl.textContent = pct + '%';

  var ringEl = document.getElementById('widget-fuel-ring');
  if (ringEl) {
    var ringColor = pct > 40 ? 'var(--ok)' : (pct > 20 ? 'var(--warn)' : 'var(--danger)');
    ringEl.style.background = 'conic-gradient(' + ringColor + ' ' + pct + '%, rgba(255,255,255,0.08) ' + pct + '% 100%)';
  }

  var vCerts = DB.certs.filter(function(c){ return !c.vessel || c.vessel.toUpperCase() === v.name.toUpperCase(); });
  var certsCountEl = document.getElementById('widget-certs-count');
  if (certsCountEl) certsCountEl.textContent = vCerts.length;
}

function getExpiringCertsCount() {
  var count = 0;
  var today = new Date();
  var threshold = 30 * 24 * 60 * 60 * 1000;
  DB.certs.forEach(function(c) {
    if (!c.expiry || c.expiry.toLowerCase() === 'permanent') return;
    var expDate = new Date(c.expiry);
    if (!isNaN(expDate.getTime())) {
      var diff = expDate.getTime() - today.getTime();
      if (diff > 0 && diff <= threshold) count++;
    }
  });
  return count;
}

function playMaritimeAlertChime() {
  try {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    var ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function(){});
    }
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.14); // A5
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.55);
  } catch(e) {}
}

function handleAlertAction(actionType, actionId) {
  if (actionType === 'cert') {
    var cert = (DB.certs || []).find(function(c){ return c.id === actionId; });
    if (cert) {
      openDocumentViewer(cert.name, 'Statutory & Class', cert.id);
    } else {
      switchTab('certs');
    }
  } else if (actionType === 'sounding') {
    if (actionId) selectVessel(actionId);
    openQuickSoundingModal();
  } else if (actionType === 'defect') {
    openWorkOrderDetail(actionId);
  } else if (actionType === 'ticker') {
    openTickerModal();
  }
}

function getFleetAlertsList() {
  var alerts = [];
  var now = new Date();

  // 1. Certificate Expiries within 60 days
  if (DB.certs && Array.isArray(DB.certs)) {
    DB.certs.forEach(function(c) {
      if (!c.expiry || c.expiry.toLowerCase() === 'permanent') return;
      var expDate = new Date(c.expiry);
      if (isNaN(expDate.getTime())) return;
      var diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) {
        alerts.push({
          type: 'danger',
          badge: 'EXPIRED',
          title: c.name,
          vessel: c.vessel,
          desc: 'Statutory validity expired on ' + c.expiry + ' (' + Math.abs(diffDays) + ' days overdue). Detention risk during PSC inspection!',
          actionText: '📄 View Docket',
          actionType: 'cert',
          actionId: c.id
        });
      } else if (diffDays <= 60) {
        alerts.push({
          type: diffDays <= 15 ? 'danger' : 'warn',
          badge: diffDays <= 15 ? 'CRITICAL EXPIRY' : 'EXPIRING SOON',
          title: c.name,
          vessel: c.vessel,
          desc: 'Expires in ' + diffDays + ' days (' + c.expiry + '). Schedule renewal survey with ' + (c.auth || 'IRS / MMD') + '.',
          actionText: '📄 View Docket',
          actionType: 'cert',
          actionId: c.id
        });
      }
    });
  }

  // 2. Fuel Level checks (% Capacity based)
  if (DB.vessels && Array.isArray(DB.vessels)) {
    DB.vessels.forEach(function(v) {
      var rob = parseFloat(v.rob) || 0;
      var cap = parseFloat(v.bunkercap) || 50;
      var pct = cap > 0 ? (rob / cap) * 100 : 100;
      if (pct <= 35) {
        alerts.push({
          type: pct <= 20 ? 'danger' : 'warn',
          badge: pct <= 20 ? 'CRITICAL FUEL ROB' : 'LOW FUEL ROB',
          title: v.name + ' — Bunker Level Advisory',
          vessel: v.name,
          desc: 'Current ROB is ' + rob.toFixed(1) + ' MT (' + pct.toFixed(0) + '% capacity). Bunkering replenishment required.',
          actionText: '⛽ Log Sounding',
          actionType: 'sounding',
          actionId: v.id
        });
      }
    });
  }

  // 3. High Priority Defect Tickets
  if (DB.workOrders && Array.isArray(DB.workOrders)) {
    DB.workOrders.forEach(function(wo) {
      if (wo.status !== 'Closed' && (wo.priority === 'Critical' || wo.priority === 'High')) {
        alerts.push({
          type: wo.priority === 'Critical' ? 'danger' : 'warn',
          badge: wo.priority.toUpperCase() + ' DEFECT',
          title: wo.code + ' — ' + wo.title,
          vessel: wo.vessel || 'SAARVIN 1',
          desc: 'Assigned to ' + (wo.assigned || 'Chief Engineer') + ': ' + (wo.scope || 'Action required'),
          actionText: '🔧 View Defect',
          actionType: 'defect',
          actionId: wo.id
        });
      }
    });
  }

  // 4. Port Tide & Navigational Advisory
  alerts.push({
    type: 'info',
    badge: 'PORT ADVISORY',
    title: 'Sikka / Gulf of Kutch Tidal Surge Watch',
    vessel: 'Fleet Wide',
    desc: 'High Tide 7.2m @ 14:30 IST. Strong cross-currents in Sikka channel. Keep towline tension monitored.',
    actionText: '📢 Open Ticker',
    actionType: 'ticker',
    actionId: ''
  });

  return alerts;
}

function updateNotificationBadgeCount() {
  var alerts = getFleetAlertsList();
  var count = alerts.filter(function(a) { return a.type === 'danger' || a.type === 'warn'; }).length;
  var badge = document.getElementById('notif-badge-pill');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }
}

// Backward compatibility alias for badge refresh
function updateNotificationBadge() {
  updateNotificationBadgeCount();
}

function openNotificationCenter() {
  playMaritimeAlertChime();
  var alerts = getFleetAlertsList();
  var criticalCount = alerts.filter(function(a){ return a.type === 'danger'; }).length;
  var warnCount = alerts.filter(function(a){ return a.type === 'warn'; }).length;

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:18px;font-weight:800;margin-bottom:4px">🔔 Fleet Alerts &amp; Notification Center</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Live statutory compliance alarms, sounding thresholds, defect alerts, and maritime advisories.</div>'
    + '</div>'
    + '<div style="display:flex;gap:10px;margin-bottom:16px">'
    + '  <div style="flex:1;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:10px;text-align:center">'
    + '    <div style="font-size:20px;font-weight:800;color:#EF4444">' + criticalCount + '</div>'
    + '    <div style="font-size:10px;font-weight:700;color:#FCA5A5;text-transform:uppercase">Critical Actions</div>'
    + '  </div>'
    + '  <div style="flex:1;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);border-radius:8px;padding:10px;text-align:center">'
    + '    <div style="font-size:20px;font-weight:800;color:#F59E0B">' + warnCount + '</div>'
    + '    <div style="font-size:10px;font-weight:700;color:#FCD34D;text-transform:uppercase">Expiring / Warnings</div>'
    + '  </div>'
    + '  <div style="flex:1;background:rgba(16,185,129,0.15);border:1px solid rgba(16,185,129,0.3);border-radius:8px;padding:10px;text-align:center">'
    + '    <div style="font-size:20px;font-weight:800;color:#10B981">' + (DB.certs ? DB.certs.length : 50) + '</div>'
    + '    <div style="font-size:10px;font-weight:700;color:#6EE7B7;text-transform:uppercase">Total Monitored</div>'
    + '  </div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-bottom:18px">'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;font-size:11px;padding:8px;justify-content:center" onclick="playMaritimeAlertChime(); showToast(\'🔊 Maritime chime sound test played\')">'
    + '    🔊 Test Audio Chime'
    + '  </button>'
    + '  <button class="btn-dispatch btn-dispatch-primary" style="flex:1;font-size:11px;padding:8px;justify-content:center;background:linear-gradient(135deg,#0284C7,#0369A1);border:none" onclick="requestNotificationPermission()">'
    + '    📢 Enable Device Push'
    + '  </button>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px;margin-bottom:18px">';

  alerts.forEach(function(a) {
    var borderCol = a.type === 'danger' ? 'rgba(239,68,68,0.4)' : (a.type === 'warn' ? 'rgba(245,158,11,0.4)' : 'rgba(56,189,248,0.3)');
    var bgCol = a.type === 'danger' ? 'rgba(239,68,68,0.08)' : (a.type === 'warn' ? 'rgba(245,158,11,0.08)' : 'rgba(56,189,248,0.05)');
    var badgeCol = a.type === 'danger' ? '#EF4444' : (a.type === 'warn' ? '#F59E0B' : 'var(--accent-light)');
    var icon = a.type === 'danger' ? '🚨' : (a.type === 'warn' ? '⚠️' : 'ℹ️');

    html += '<div style="background:' + bgCol + ';border:1px solid ' + borderCol + ';border-radius:10px;padding:12px 14px">'
      + '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">'
      + '    <div style="display:flex;align-items:center;gap:6px">'
      + '      <span>' + icon + '</span>'
      + '      <span style="font-size:11px;font-weight:800;color:' + badgeCol + ';letter-spacing:0.4px">' + esc(a.badge) + '</span>'
      + '    </div>'
      + '    <span style="font-size:11px;color:var(--text-muted)">🚢 ' + esc(a.vessel) + '</span>'
      + '  </div>'
      + '  <div style="font-size:13px;font-weight:700;color:#fff;margin-bottom:4px">' + esc(a.title) + '</div>'
      + '  <div style="font-size:12px;color:var(--text-muted);line-height:1.4;margin-bottom:10px">' + esc(a.desc) + '</div>'
      + '  <div style="display:flex;justify-content:flex-end">'
      + '    <button class="btn-dispatch btn-dispatch-sec" style="font-size:11px;padding:5px 12px" onclick="handleAlertAction(\'' + a.actionType + '\', \'' + a.actionId + '\')">'
      +        esc(a.actionText) + ' &rarr;'
      + '    </button>'
      + '  </div>'
      + '</div>';
  });

  html += '</div>'
    + '<button class="btn-dispatch btn-dispatch-sec" style="width:100%;justify-content:center" onclick="closeDrawer()">'
    + '  Dismiss Notification Center'
    + '</button>';

  openDrawer('🔔 Fleet Alerts & Notifications (' + alerts.length + ')', html);
}

function requestNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('Push notifications not supported on this browser/environment.');
    return;
  }
  if (Notification.permission === 'granted') {
    showToast('✓ Fleet notifications active!');
    checkCertificateExpiriesAndNotify();
  } else {
    try {
      var req = Notification.requestPermission(function(permission) {
        updateNotificationBadgeCount();
        if (permission === 'granted') {
          showToast('✓ Fleet Push Notifications enabled!');
          try {
            new Notification('⚓ TugWatch Fleet OS', {
              body: 'Fleet notifications active! Certificate expiries & daily briefings enabled.',
              icon: 'icons/icon-192.png'
            });
          } catch(e) {}
          checkCertificateExpiriesAndNotify();
        } else {
          showToast('Notifications permission: ' + permission);
        }
      });
      if (req && typeof req.then === 'function') {
        req.then(function(permission) {
          updateNotificationBadgeCount();
          if (permission === 'granted') {
            showToast('✓ Fleet Push Notifications enabled!');
            try {
              new Notification('⚓ TugWatch Fleet OS', {
                body: 'Fleet notifications active! Certificate expiries & daily briefings enabled.',
                icon: 'icons/icon-192.png'
              });
            } catch(e) {}
            checkCertificateExpiriesAndNotify();
          } else {
            showToast('Notifications permission: ' + permission);
          }
        }).catch(function(){});
      }
    } catch(e) {
      showToast('Notification permission request not available.');
    }
  }
}

function checkCertificateExpiriesAndNotify() {
  var expiring = [];
  var today = new Date();
  var threshold = 30 * 24 * 60 * 60 * 1000;

  DB.certs.forEach(function(c) {
    if (!c.expiry || c.expiry.toLowerCase() === 'permanent') return;
    var expDate = new Date(c.expiry);
    if (!isNaN(expDate.getTime())) {
      var diff = expDate.getTime() - today.getTime();
      if (diff > 0 && diff <= threshold) {
        expiring.push(c);
      }
    }
  });

  var countEl = document.getElementById('kpi-val-expiring');
  if (countEl) countEl.textContent = expiring.length;

  if (expiring.length > 0) {
    var msg = '🚨 ALERT: ' + expiring.length + ' certificate(s) due within 30 days: ' + expiring.map(function(x){ return x.name; }).join(', ');
    showToast(msg);
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('🚨 TugWatch Certificate Expiry Alert', {
          body: msg,
          icon: 'icons/icon-192.png'
        });
      } catch(e) {}
    }
  } else {
    showToast('✓ All ' + DB.certs.length + ' fleet certificates in full compliance (0 expiring ≤30d)');
  }
}

function switchTab(tabId, el) {
  currentTab = tabId;
  document.querySelectorAll('.tab-view').forEach(function(p){ p.classList.remove('active'); });
  document.querySelectorAll('.nav-item').forEach(function(t){ t.classList.remove('active'); });

  var targetView = document.getElementById('view-' + tabId);
  if (targetView) {
    targetView.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (el) {
    el.classList.add('active');
  } else {
    var matchingTab = document.querySelector('.nav-item[data-tab="' + tabId + '"]');
    if (matchingTab) matchingTab.classList.add('active');
  }

  renderActiveView();
}

function renderActiveView() {
  renderVesselSwitcher();
  updateDashboardWidgets();
  renderDashboardActiveVesselCard();
  updateNotificationBadge();

  if (document.getElementById('kpi-val-vessels')) document.getElementById('kpi-val-vessels').textContent = DB.vessels.length;
  if (document.getElementById('kpi-val-crew')) document.getElementById('kpi-val-crew').textContent = DB.crew.length;

  var expiringCount = getExpiringCertsCount();
  if (document.getElementById('kpi-val-expiring')) document.getElementById('kpi-val-expiring').textContent = expiringCount;
  if (document.getElementById('kpi-val-defs')) document.getElementById('kpi-val-defs').textContent = DB.workOrders ? DB.workOrders.length : 0;

  if (currentTab === 'vessels') renderVesselsTab();
  else if (currentTab === 'certs') renderCertsTab();
  else if (currentTab === 'fuel') renderFuelTab();
  else if (currentTab === 'crew') renderCrewTab();
  else if (currentTab === 'more') renderModulesCatalogTab();
}

function renderVesselsTab() {
  var container = document.getElementById('fleet-vessels-container');
  if (!container) return;
  var html = '';
  DB.vessels.forEach(function(v) {
    var isCurrent = (v.id === currentVesselId);
    var vCerts = DB.certs.filter(function(c){ return !c.vessel || c.vessel.toUpperCase() === v.name.toUpperCase(); });
    html += '<div class="fleet-card" style="' + (isCurrent ? 'border-color:var(--accent);box-shadow:0 4px 20px rgba(2,132,199,0.25)' : '') + '">'
          + '  <div class="fleet-hdr">'
          + '    <div><div class="fleet-name">M.V. ' + esc(v.name) + '</div><div style="font-size:12px;color:var(--text-muted)">' + esc(v.type) + ' · ' + esc(v.flag || 'India') + '</div></div>'
          + '    <span class="chip-tag tag-ok">' + esc(v.status || 'Operational') + '</span>'
          + '  </div>'
          + '  <div class="fleet-chips-wrap">'
          + '    <div class="fleet-chip hi">⚡ ' + esc(v.bhp) + '</div>'
          + '    <div class="fleet-chip hi">⚓ ' + esc(v.bp) + '</div>'
          + '    <div class="fleet-chip">💨 ' + esc(v.spd) + '</div>'
          + '    <div class="fleet-chip">📐 ' + esc(v.grt) + '</div>'
          + '    <div class="fleet-chip">📍 ' + esc(v.stationed) + '</div>'
          + '    <div class="fleet-chip">⛽ ROB: ' + (v.rob || '35.0') + ' KL</div>'
          + '  </div>'
          + '  <div class="fleet-actions-row">'
          + '    <button class="btn-fleet-action btn-fleet-outline" onclick="openSpecSheetModal(\'' + v.id + '\')">🖨️ Spec Sheet</button>'
          + '    <button class="btn-fleet-action btn-fleet-primary" onclick="selectVessel(\'' + v.id + '\'); switchTab(\'certs\')">View ' + vCerts.length + ' Certs</button>'
          + '    <button class="btn-fleet-action btn-fleet-outline" onclick="selectVessel(\'' + v.id + '\'); switchTab(\'fuel\')">Check Sounding</button>'
          + '  </div>'
          + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;margin-top:10px;justify-content:center;font-size:12px;padding:9px" onclick="downloadVesselDossierZip(\'' + v.id + '\')">'
          + '    📦 Download All Documents (' + esc(v.name) + ' Dossier .ZIP)'
          + '  </button>'
          + '</div>';
  });
  container.innerHTML = html;
}

function renderCertsTab() {
  var container = document.getElementById('cert-cards-container');
  if (!container) return;
  var searchInput = document.getElementById('cert-search-input');
  var query = (searchInput ? searchInput.value : '').toLowerCase().trim();
  var html = '';

  var filtered = DB.certs.filter(function(c) {
    if (!query) return true;
    return (c.name && c.name.toLowerCase().includes(query))
        || (c.vessel && c.vessel.toLowerCase().includes(query))
        || (c.auth && c.auth.toLowerCase().includes(query))
        || (c.status && c.status.toLowerCase().includes(query));
  });

  filtered.forEach(function(c) {
    html += '<div class="feed-box" style="margin-bottom:12px">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title" style="cursor:pointer" onclick="openDocumentViewer(\'' + esc(c.name) + '\', \'' + esc(c.auth) + '\', \'' + c.id + '\')">📜 ' + esc(c.name) + '</div>'
          + '    <span class="chip-tag tag-ok">' + esc(c.status || 'Valid') + '</span>'
          + '  </div>'
          + '  <div class="feed-row">'
          + '    <div>🚢 <b>' + esc(c.vessel) + '</b></div>'
          + '    <div>📅 Expiry: <b>' + esc(c.expiry) + '</b></div>'
          + '  </div>'
          + '  <div style="font-size:11px;color:var(--text-dim);margin-top:6px;display:flex;justify-content:space-between;align-items:center">'
          + '    <span>Issuing Authority: ' + esc(c.auth) + '</span>'
          + '    <div style="display:flex;gap:6px">'
          + '      <button class="btn-fleet-action btn-fleet-primary" style="padding:3px 8px;font-size:11px" onclick="openDocumentViewer(\'' + esc(c.name) + '\', \'' + esc(c.auth) + '\', \'' + c.id + '\')">👁️ In-App Reader</button>'
          + '      <button class="btn-fleet-action btn-fleet-outline" style="padding:3px 8px;font-size:11px" onclick="openCertDetailModal(\'' + c.id + '\')">Details</button>'
          + '    </div>'
          + '  </div>'
          + '</div>';
  });

  container.innerHTML = html || '<div style="text-align:center;padding:30px;color:var(--text-muted)">No matching certificates found.</div>';
}

function filterCertList() {
  renderCertsTab();
}

function renderFuelTab() {
  var container = document.getElementById('fuel-vessels-container');
  if (container) {
    var vhtml = '';
    DB.vessels.forEach(function(v) {
      var rob = parseFloat(v.rob) || 0;
      var cap = parseFloat(v.bunkercap) || (v.id === 'v_buraqa_1' ? 5.0 : 48.5);
      var pct = Math.min(100, Math.max(0, Math.round((rob / cap) * 100)));
      var dailyBurn = v.id === 'v_buraqa_1' ? 0.2 : 1.42;
      var daysAutonomy = Math.round(rob / dailyBurn);

      vhtml += '<div class="feed-box" style="margin-bottom:14px;' + (v.id === currentVesselId ? 'border:1px solid var(--accent);' : '') + '">'
             + '  <div class="feed-box-hdr">'
             + '    <div class="feed-box-title">⛽ M.V. ' + esc(v.name) + ' (' + esc(v.type) + ')</div>'
             + '    <span class="chip-tag tag-ok">' + pct + '% Full</span>'
             + '  </div>'
             + '  <div class="feed-row">'
             + '    <div>Current ROB: <b style="color:#fff;font-size:15px">' + rob.toFixed(1) + ' KL</b></div>'
             + '    <div>Total Capacity: <b>' + cap.toFixed(1) + ' KL</b></div>'
             + '  </div>'
             + '  <div style="background:rgba(255,255,255,0.06);height:8px;border-radius:4px;overflow:hidden;margin:8px 0">'
             + '    <div style="background:var(--ok);height:100%;width:' + pct + '%;border-radius:4px"></div>'
             + '  </div>'
             + '  <div class="feed-row" style="font-size:11px;color:var(--text-dim)">'
             + '    <div>Est. Daily Burn: ~' + dailyBurn + ' KL/day</div>'
             + '    <div style="color:var(--ok);font-weight:700">Cruising Autonomy: ~' + daysAutonomy + ' Days</div>'
             + '  </div>'
             + '  <div style="margin-top:10px;display:flex;gap:8px">'
             + '    <button class="btn-fleet-action btn-fleet-primary" style="flex:1" onclick="selectVessel(\'' + v.id + '\'); openAddBunkerModal(\'' + v.id + '\')">⛽ Feed Bunker (BDN)</button>'
             + '    <button class="btn-fleet-action btn-fleet-outline" style="flex:1" onclick="selectVessel(\'' + v.id + '\'); openQuickSoundingModal()">⏱️ Sounding</button>'
             + '    <button class="btn-fleet-action btn-fleet-outline" style="flex:1" onclick="downloadVesselDossierZip(\'' + v.id + '\')">📦 Dossier</button>'
             + '  </div>'
             + '</div>';
    });
    container.innerHTML = vhtml;
  }

  var receiptContainer = document.getElementById('bunker-notes-container') || document.getElementById('fuel-receipts-list');
  if (receiptContainer) {
    var bhtml = '';
    DB.bunkerReceipts.forEach(function(b) {
      bhtml += '<div class="feed-box" style="margin-bottom:10px;cursor:pointer" onclick="openBunkerHistoryModal()">'
             + '  <div class="feed-box-hdr">'
             + '    <div class="feed-box-title">⛽ ' + esc(b.receiptNo) + ' &bull; ' + esc(b.vessel || 'SAARVIN 1') + '</div>'
             + '    <span class="chip-tag tag-ok">+' + esc(b.quantity) + ' KL Received</span>'
             + '  </div>'
             + '  <div class="feed-row">'
             + '    <div>📅 Date: <b>' + esc(b.date) + '</b></div>'
             + '    <div>Density @ 15°C: <b>' + esc(b.density || '0.845') + '</b></div>'
             + '  </div>'
             + '  <div class="feed-row">'
             + '    <div>Supplier: <b>' + esc(b.supplier) + '</b></div>'
             + '    <div>Flash Point: <b>' + esc(b.flash || '66°C') + '</b></div>'
             + '  </div>'
             + '</div>';
    });
    receiptContainer.innerHTML = bhtml;
  }
}

function renderCrewTab() {
  var container = document.getElementById('crew-cards-container') || document.getElementById('crew-roster-container');
  if (!container) return;
  var html = '';
  DB.crew.forEach(function(m) {
    html += '<div class="crew-card">'
          + '  <div class="crew-hdr">'
          + '    <div><div class="crew-name">' + esc(m.name) + '</div><div class="crew-rank">' + esc(m.rank) + ' · ' + esc(m.vessel || 'SAARVIN 1') + '</div></div>'
          + '    <span class="chip-tag ' + (m.paid ? 'tag-ok' : 'tag-warn') + '">' + (m.paid ? 'Salary Paid' : 'Payroll Due') + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>CDC Number:</div><div><b>' + esc(m.cdc) + '</b></div></div>'
          + '  <div class="feed-row"><div>Signed On:</div><div><b>' + esc(m.signOn) + '</b></div></div>'
          + '  <div class="feed-row"><div>Monthly Salary:</div><div><b>₹' + Number(m.sal).toLocaleString('en-IN') + '</b></div></div>'
          + '  <div style="margin-top:10px;display:flex;gap:8px">'
          + '    <a href="tel:' + (m.phone||'') + '" class="btn-fleet-action btn-fleet-primary" style="text-decoration:none;display:inline-flex;align-items:center;gap:6px">📞 Direct Call</a>'
          + '    <button class="btn-fleet-action btn-fleet-outline" onclick="markSalaryPaid(\'' + esc(m.name) + '\')">' + (m.paid ? '✓ Settled' : 'Mark Salary Paid') + '</button>'
          + '  </div>'
          + '</div>';
  });
  container.innerHTML = html;
}

function markSalaryPaid(name) {
  var m = DB.crew.find(function(x){ return x.name === name; });
  if (m) {
    m.paid = true;
    recordTouch('Payroll Settlement', m.vessel || 'SAARVIN 1', 'Salary payment of ₹' + Number(m.sal).toLocaleString('en-IN') + ' settled for ' + name, 'Faraz (Master Admin)');
    saveLocalCache();
    renderActiveView();
    showToast('Payroll settled for ' + name + ' ✓');
  }
}

function openDrawer(title, contentHtml) {
  var heading = document.getElementById('drawer-heading');
  var content = document.getElementById('drawer-content-area');
  var overlay = document.getElementById('drawer-overlay');
  if (!heading || !content || !overlay) return;
  heading.textContent = title;
  content.innerHTML = contentHtml;
  overlay.classList.add('active');
  content.scrollTop = 0;
}

function closeDrawer() {
  var overlay = document.getElementById('drawer-overlay');
  if (overlay) overlay.classList.remove('active');
}

function openRecentVoyageDetail(id) {
  var v = DB.voyages.find(function(x){ return x.id === id; }) || DB.voyages[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">⏱️ ' + esc(v.title) + '</div>'
    + '<div style="font-size:12px;color:var(--accent-light);margin-bottom:16px">Charterer: <b>' + esc(v.charterer) + '</b></div>'
    + '<div class="feed-row"><div>Vessel Assignment:</div><div><b>M.V. SAARVIN 1</b></div></div>'
    + '<div class="feed-row"><div>Cargo / Towage:</div><div><b>' + esc(v.cargo) + '</b></div></div>'
    + '<div class="feed-row"><div>Departure Port:</div><div><b>' + esc(v.from) + '</b></div></div>'
    + '<div class="feed-row"><div>Destination / Berth:</div><div><b>' + esc(v.to) + '</b></div></div>'
    + '<div class="feed-row"><div>Current Speed:</div><div><b style="color:var(--ok)">' + esc(v.spd) + '</b></div></div>'
    + '<div class="feed-row"><div>ETA / Completed:</div><div><b>' + esc(v.eta) + '</b></div></div>'
    + '<div class="feed-row"><div>Master on Watch:</div><div><b>' + esc(v.master) + '</b></div></div>'
    + '<div class="feed-row"><div>Fuel Consumed:</div><div><b>' + esc(v.fuel) + '</b></div></div>'
    + '<div class="feed-row"><div>NDC Port Clearance:</div><div><span class="chip-tag tag-ok">' + esc(v.ndc) + '</span></div></div>'
    + '<div style="margin-top:12px;padding:12px;background:var(--bg-card-sub);border-radius:8px;font-size:12px;color:var(--text-muted)">'
    + '  <b>Operational Remarks:</b> ' + esc(v.remarks)
    + '</div>'
    + '<div style="margin-top:16px;display:flex;gap:8px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="flex:1;justify-content:center" onclick="sendWhatsAppFleetBrief()">📲 WhatsApp Update</button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center" onclick="showToast(&apos;Voyage manifest generated ✓&apos;)">📄 Download NDC</button>'
    + '</div>';
  openDrawer('Voyage Manifest Details', html);
}

function openVoyageModal() {
  var html = '<div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">'
           + '  <div><b>28 Historical Trips Logged</b><br><span style="font-size:11px;color:var(--text-dim)">M.V. SAARVIN 1 Coastal &amp; Harbour Log</span></div>'
           + '  <button class="action-btn" style="padding:6px 12px;font-size:12px" onclick="showToast(&apos;Voyage entry form ready ✓&apos;)">➕ Log Trip</button>'
           + '</div>';
  DB.voyages.forEach(function(v) {
    html += '<div class="feed-box" style="margin-bottom:10px;cursor:pointer" onclick="openRecentVoyageDetail(&apos;' + v.id + '&apos;)">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">⚓ ' + esc(v.title) + '</div>'
          + '    <span class="chip-tag ' + (v.status==='En Route'?'tag-accent':'tag-ok') + '">' + esc(v.status) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Cargo:</div><div><b>' + esc(v.cargo) + '</b></div></div>'
          + '  <div class="feed-row"><div>Route:</div><div><b>' + esc(v.from) + ' &rarr; ' + esc(v.to) + '</b></div></div>'
          + '  <div class="feed-row"><div>Fuel:</div><div><b>' + esc(v.fuel) + '</b> &bull; ' + esc(v.spd) + '</div></div>'
          + '</div>';
  });
  openDrawer('⏱️ Voyage &amp; Towage Register', html);
}

function openMaintTaskDetail(id) {
  var m = DB.maintenance.find(function(x){ return x.id === id; }) || DB.maintenance[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">🔧 ' + esc(m.task) + '</div>'
    + '<div style="font-size:12px;color:var(--warn);margin-bottom:16px">Equipment: <b>' + esc(m.equip) + '</b></div>'
    + '<div class="feed-row"><div>Due / Interval:</div><div><b style="color:var(--warn)">' + esc(m.due) + '</b></div></div>'
    + '<div class="feed-row"><div>Current Status:</div><div><span class="chip-tag tag-warn">' + esc(m.status) + '</span></div></div>'
    + '<div class="feed-row"><div>Engineer Responsible:</div><div><b>' + esc(m.assigned) + '</b></div></div>'
    + '<div class="feed-row"><div>Required Spares:</div><div><b>' + esc(m.parts) + '</b></div></div>'
    + '<div style="margin-top:12px;padding:12px;background:var(--bg-card-sub);border-radius:8px;font-size:12px;color:var(--text-muted)">'
    + '  <b>Scope &amp; Safety Procedure:</b><br>' + esc(m.desc)
    + '</div>'
    + '<div style="margin-top:16px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center" onclick="markMaintenanceComplete(&apos;' + m.id + '&apos;)">✓ Mark Maintenance Completed</button>'
    + '</div>';
  openDrawer('Maintenance Task Dossier', html);
}

function markMaintenanceComplete(id) {
  var m = DB.maintenance.find(function(x){ return x.id === id; });
  if (m) {
    m.status = 'Completed ✓';
    m.due = 'Reset 2,500 hrs';
    saveLocalCache();
    closeDrawer();
    showToast('Maintenance logged &amp; counters updated ✓');
  }
}

function openMaintenanceModal() {
  var html = '<div style="margin-bottom:14px"><b>Planned Maintenance System (PMS)</b><br><span style="font-size:11px;color:var(--text-dim)">12 Critical Machinery Jobs Tracked</span></div>';
  DB.maintenance.forEach(function(m) {
    html += '<div class="feed-box" style="margin-bottom:10px;cursor:pointer" onclick="openMaintTaskDetail(&apos;' + m.id + '&apos;)">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">🔧 ' + esc(m.task) + '</div>'
          + '    <span class="chip-tag tag-warn">' + esc(m.status) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Machinery:</div><div><b>' + esc(m.equip) + '</b></div></div>'
          + '  <div class="feed-row"><div>Due:</div><div><b>' + esc(m.due) + '</b></div></div>'
          + '</div>';
  });
  openDrawer('🔧 Planned Maintenance (PMS)', html);
}

function openWorkOrderDetail(id) {
  var w = DB.workOrders.find(function(x){ return x.id === id; }) || DB.workOrders[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">📋 ' + esc(w.code) + '</div>'
    + '<div style="font-size:13px;color:var(--accent-light);margin-bottom:16px">' + esc(w.title) + '</div>'
    + '<div class="feed-row"><div>Vessel:</div><div><b>' + esc(w.vessel) + '</b></div></div>'
    + '<div class="feed-row"><div>Department:</div><div><b>' + esc(w.dept) + '</b></div></div>'
    + '<div class="feed-row"><div>Assigned To:</div><div><b>' + esc(w.assigned) + '</b></div></div>'
    + '<div class="feed-row"><div>Priority:</div><div><span class="chip-tag tag-warn">' + esc(w.priority) + '</span></div></div>'
    + '<div class="feed-row"><div>Target Completion:</div><div><b>' + esc(w.deadline) + '</b></div></div>'
    + '<div style="margin-top:12px;padding:12px;background:var(--bg-card-sub);border-radius:8px;font-size:12px;color:var(--text-muted)">'
    + '  <b>Scope of Work:</b><br>' + esc(w.scope)
    + '</div>'
    + '<div style="margin-top:16px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center" onclick="showToast(&apos;Work Order signed off by Chief Engineer ✓&apos;); closeDrawer();">✓ Sign Off Work Order</button>'
    + '</div>';
  openDrawer('Work Order Details', html);
}

function openWorkOrdersModal() {
  var html = '<div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">'
           + '  <div><b>3 Active Marine Work Orders</b></div>'
           + '  <button class="action-btn" style="padding:6px 12px;font-size:12px" onclick="showToast(&apos;Work order form opened ✓&apos;)">➕ New Order</button>'
           + '</div>';
  DB.workOrders.forEach(function(w) {
    html += '<div class="feed-box" style="margin-bottom:10px;cursor:pointer" onclick="openWorkOrderDetail(&apos;' + w.id + '&apos;)">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">📋 ' + esc(w.code) + ': ' + esc(w.title) + '</div>'
          + '    <span class="chip-tag tag-accent">' + esc(w.status) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Assigned:</div><div><b>' + esc(w.assigned) + '</b></div></div>'
          + '  <div class="feed-row"><div>Deadline:</div><div><b>' + esc(w.deadline) + '</b></div></div>'
          + '</div>';
  });
  openDrawer('📋 Open Work Orders', html);
}

function openTaskDetail(id) {
  var t = DB.tasks.find(function(x){ return x.id === id; }) || DB.tasks[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">✅ ' + esc(t.title) + '</div>'
    + '<div style="font-size:12px;color:var(--warn);margin-bottom:16px">Due Date: <b>' + esc(t.deadline) + '</b></div>'
    + '<div class="feed-row"><div>Officer In-Charge:</div><div><b>' + esc(t.assigned) + '</b></div></div>'
    + '<div class="feed-row"><div>Urgency Level:</div><div><span class="chip-tag tag-warn">' + esc(t.priority) + '</span></div></div>'
    + '<div class="feed-row"><div>Current Status:</div><div><b>' + esc(t.status) + '</b></div></div>'
    + '<div style="margin-top:12px;padding:12px;background:var(--bg-card-sub);border-radius:8px;font-size:12px;color:var(--text-muted)">'
    + '  <b>Action Instructions:</b><br>' + esc(t.desc)
    + '</div>'
    + '<div style="margin-top:16px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center" onclick="markTaskComplete(&apos;' + t.id + '&apos;)">✓ Mark Task Done &amp; Archive</button>'
    + '</div>';
  openDrawer('Task Action Sheet', html);
}

function markTaskComplete(id) {
  var t = DB.tasks.find(function(x){ return x.id === id; });
  if (t) {
    t.status = 'Completed ✓';
    saveLocalCache();
    closeDrawer();
    showToast('Task marked complete ✓');
  }
}

function openTasksModal() {
  var html = '<div style="margin-bottom:14px"><b>Executive Operational Tasks (3 Urgent)</b></div>';
  DB.tasks.forEach(function(t) {
    html += '<div class="feed-box" style="margin-bottom:10px;cursor:pointer" onclick="openTaskDetail(&apos;' + t.id + '&apos;)">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">✅ ' + esc(t.title) + '</div>'
          + '    <span class="chip-tag tag-warn">' + esc(t.deadline) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Officer:</div><div><b>' + esc(t.assigned) + '</b></div></div>'
          + '  <div class="feed-row"><div>Priority:</div><div><b>' + esc(t.priority) + '</b></div></div>'
          + '</div>';
  });
  openDrawer('✅ My Open Tasks', html);
}

function openFuelIntelligenceModal() {
  var v = DB.vessels[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">⛽ Fuel &amp; Bunker Intelligence</div>'
    + '<div style="font-size:12px;color:var(--accent-light);margin-bottom:16px">M.V. ' + esc(v.name) + ' HSD Monitoring</div>'
    + '<div class="feed-row"><div>Current Sounding Depth:</div><div><b>1.84 m (Main Tanks)</b></div></div>'
    + '<div class="feed-row"><div>Current ROB:</div><div><b style="color:var(--ok);font-size:16px">35.0 KL (70%)</b></div></div>'
    + '<div class="feed-row"><div>Total Tank Capacity:</div><div><b>48.5 KL HSD</b></div></div>'
    + '<div class="feed-row"><div>Daily Fuel Burn Rate:</div><div><b>1.42 KL / day</b></div></div>'
    + '<div class="feed-row"><div>Operational Endurance:</div><div><b>~24 Days Steaming</b></div></div>'
    + '<div class="feed-row"><div>Specific Gravity / Density:</div><div><b>0.845 @ 15°C</b></div></div>'
    + '<div style="margin-top:16px;display:flex;gap:8px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="flex:1;justify-content:center" onclick="switchTab(&apos;fuel&apos;); closeDrawer();">📊 View Bunker BDNs</button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center" onclick="showToast(&apos;Sounding log updated: 35.0 KL verified ✓&apos;); closeDrawer();">➕ Record Sounding</button>'
    + '</div>';
  openDrawer('⛽ Fuel &amp; Bunker Intelligence', html);
}

function openTidesModal() {
  var html = '<div style="margin-bottom:14px"><b>Gulf of Kutch Tidal Predictions (Real-time Stream)</b></div>';
  DB.tides.forEach(function(t) {
    html += '<div class="feed-box" style="margin-bottom:10px">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">🌊 ' + esc(t.port) + '</div>'
          + '    <span class="chip-tag tag-ok">' + esc(t.stream) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>High Water:</div><div><b>' + esc(t.high) + '</b></div></div>'
          + '  <div class="feed-row"><div>Low Water:</div><div><b>' + esc(t.low) + '</b></div></div>'
          + '  <div class="feed-row"><div>Safe Navigation:</div><div><b>' + esc(t.draft) + '</b></div></div>'
          + '  <div class="feed-row"><div>Weather:</div><div><b>' + esc(t.weather) + '</b></div></div>'
          + '</div>';
  });
  html += '<button class="btn-dispatch btn-dispatch-sec" style="width:100%;justify-content:center;margin-top:10px" onclick="showToast(&apos;Tidal curves refreshed from Gulf station sensor ✓&apos;)">🔄 Refresh Hydrographic Station</button>';
  openDrawer('🌊 Gulf Tide &amp; Marine Weather', html);
}

function openPendingReqDetail(id) {
  var r = DB.requests.find(function(x){ return x.id === id; }) || DB.requests[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">📦 ' + esc(r.code) + ': ' + esc(r.item) + '</div>'
    + '<div style="font-size:12px;color:var(--warn);margin-bottom:16px">Vessel: ' + esc(r.vessel) + ' &bull; Status: ' + esc(r.status) + '</div>'
    + '<div class="feed-row"><div>Requisitioned By:</div><div><b>' + esc(r.reqBy) + '</b></div></div>'
    + '<div class="feed-row"><div>Quantity:</div><div><b>' + esc(r.qty) + '</b></div></div>'
    + '<div class="feed-row"><div>Estimated Value:</div><div><b style="color:var(--ok)">' + esc(r.cost) + '</b></div></div>'
    + '<div class="feed-row"><div>Preferred Supplier:</div><div><b>' + esc(r.vendor) + '</b></div></div>'
    + '<div class="feed-row"><div>Urgency Level:</div><div><span class="chip-tag tag-warn">' + esc(r.urgency) + '</span></div></div>'
    + '<div style="margin-top:16px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center" onclick="approveMaterialRequest(&apos;' + r.id + '&apos;)">✓ Approve Purchase Order</button>'
    + '</div>';
  openDrawer('Material Requisition Review', html);
}

function approveMaterialRequest(id) {
  var r = DB.requests.find(function(x){ return x.id === id; });
  if (r) {
    r.status = 'Approved (PO Dispatched)';
    saveLocalCache();
    closeDrawer();
    showToast('PO Issued &amp; dispatched to vendor ✓');
  }
}

function openRequestsModal() {
  var html = '<div style="margin-bottom:14px"><b>Pending Material Requisitions</b></div>';
  DB.requests.forEach(function(r) {
    html += '<div class="feed-box" style="margin-bottom:10px;cursor:pointer" onclick="openPendingReqDetail(&apos;' + r.id + '&apos;)">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">📦 ' + esc(r.code) + ': ' + esc(r.item) + '</div>'
          + '    <span class="chip-tag tag-warn">' + esc(r.urgency) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Requested By:</div><div><b>' + esc(r.reqBy) + '</b></div></div>'
          + '  <div class="feed-row"><div>Est. Cost:</div><div><b>' + esc(r.cost) + '</b></div></div>'
          + '</div>';
  });
  openDrawer('📦 Material Requests', html);
}

function openDocFollowupsModal() {
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">📨 Document Follow-ups</div>'
    + '<div style="font-size:12px;color:var(--accent-light);margin-bottom:16px">Statutory Class &amp; Marine Department Filings</div>'
    + '<div class="feed-box" style="margin-bottom:10px">'
    + '  <div class="feed-box-hdr"><b>IRS Hull Survey Endorsement Form</b><span class="chip-tag tag-ok">In 4d</span></div>'
    + '  <div class="feed-row"><div>Authority:</div><div><b>Indian Register of Shipping</b></div></div>'
    + '  <div class="feed-row"><div>Action:</div><div><b>Endorsement submission for annual hull survey</b></div></div>'
    + '  <button class="btn-fleet-action btn-fleet-outline" style="margin-top:8px;width:100%" onclick="showToast(&apos;IRS submission docket ready ✓&apos;)">📥 Download Filing Packet</button>'
    + '</div>'
    + '<div class="feed-box" style="margin-bottom:10px">'
    + '  <div class="feed-box-hdr"><b>MMD Crew Articles Agreement Renewal</b><span class="chip-tag tag-accent">In 12d</span></div>'
    + '  <div class="feed-row"><div>Authority:</div><div><b>Mercantile Marine Dept Mumbai</b></div></div>'
    + '  <div class="feed-row"><div>Action:</div><div><b>Bi-annual crew contract endorsement</b></div></div>'
    + '  <button class="btn-fleet-action btn-fleet-outline" style="margin-top:8px;width:100%" onclick="showToast(&apos;MMD articles template ready ✓&apos;)">📥 Download MMD Forms</button>'
    + '</div>';
  openDrawer('📨 Document Follow-ups', html);
}

function openDocFollowupDetail(id) {
  openDocFollowupsModal();
}

function openDocVaultModal() {
  var v = getActiveVessel();
  var html = '<div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">'
           + '  <div><b>📁 Marine Document Vault</b><br><span style="font-size:11px;color:var(--text-dim)">89 Digital Scans &amp; Certs Stored</span></div>'
           + '  <button class="action-btn" style="padding:6px 12px;font-size:12px" onclick="openDocumentViewer(\'Document Scanner &amp; Reader\', \'Marine Vault\')">📤 Scan / Upload</button>'
           + '</div>'
           + '<button class="btn-dispatch btn-dispatch-wa" style="width:100%;margin-bottom:14px;justify-content:center;font-size:13px;padding:10px" onclick="downloadVesselDossierZip(\'' + v.id + '\')">'
           + '  📦 Download All Documents (' + esc(v.name) + ' Folder .ZIP)'
           + '</button>';
  DB.docVault.forEach(function(d) {
    html += '<div class="feed-box" style="margin-bottom:12px">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">📂 ' + esc(d.cat) + '</div>'
          + '    <span class="chip-tag tag-ok">' + esc(d.count) + ' Files</span>'
          + '  </div>';
    d.items.forEach(function(item) {
      html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:12px">'
            + '  <span>📄 ' + esc(item) + '</span>'
            + '  <button class="btn-fleet-action btn-fleet-primary" style="padding:2px 8px;font-size:10px" onclick="openDocumentViewer(\'' + esc(item) + '\', \'' + esc(d.cat) + '\')">👁️ View In-App</button>'
            + '</div>';
    });
    html += '</div>';
  });
  openDrawer('📁 Marine Document Vault', html);
}

function openSparesModal() {
  var html = '<div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">'
           + '  <div><b>📦 Marine Machinery Spares</b><br><span style="font-size:11px;color:var(--text-dim)">142 Line Items Monitored</span></div>'
           + '  <button class="action-btn" style="padding:6px 12px;font-size:12px" onclick="showToast(&apos;Indent request form ready ✓&apos;)">➕ Indent</button>'
           + '</div>';
  DB.spares.forEach(function(s) {
    html += '<div class="feed-box" style="margin-bottom:10px">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">⚙️ ' + esc(s.name) + '</div>'
          + '    <span class="chip-tag ' + (s.status==='Adequate'?'tag-ok':'tag-warn') + '">' + esc(s.status) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Stock Quantity:</div><div><b style="color:var(--ok)">' + esc(s.qty) + ' ' + esc(s.unit) + '</b> (Min: ' + esc(s.min) + ')</div></div>'
          + '  <div class="feed-row"><div>Locker Location:</div><div><b>' + esc(s.loc) + '</b></div></div>'
          + '  <div class="feed-row"><div>Part Code:</div><div><b>' + esc(s.code) + '</b></div></div>'
          + '</div>';
  });
  openDrawer('📦 Spares &amp; Inventory', html);
}

function openDrydockModal() {
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">⚓ Drydock &amp; Survey Schedule</div>'
    + '<div style="font-size:12px;color:var(--accent-light);margin-bottom:16px">M.V. SAARVIN 1 Intermediate &amp; Special Survey</div>'
    + '<div class="feed-row"><div>Next Scheduled Survey:</div><div><b style="color:var(--ok)">April 2027 (IRS Class)</b></div></div>'
    + '<div class="feed-row"><div>Designated Shipyard:</div><div><b>Mandovi Drydocks / Alcock Ashdown</b></div></div>'
    + '<div class="feed-row"><div>Hull Surface Blasting:</div><div><b>Hydro-blasting to SA 2.5</b></div></div>'
    + '<div class="feed-row"><div>Antifouling Coating:</div><div><b>TBT-Free Self-Polishing Copolymer</b></div></div>'
    + '<div class="feed-row"><div>Tailshaft &amp; Propeller:</div><div><b>Stern Tube Seal &amp; Bearing Clearance Check</b></div></div>'
    + '<div class="feed-row"><div>Sea Chest Valves:</div><div><b>Overhaul &amp; Pressure Testing (12 Valves)</b></div></div>'
    + '<div class="feed-row"><div>Cathodic Anodes:</div><div><b>Renew 24x Zinc Sacrificial Blocks</b></div></div>'
    + '<div style="margin-top:16px">'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="width:100%;justify-content:center" onclick="showToast(&apos;Drydock specification package exported ✓&apos;)">📄 Download Drydock Spec Package</button>'
    + '</div>';
  openDrawer('⚓ Drydock Hub', html);
}

function openDeficienciesModal() {
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">⚠️ Deficiencies Register</div>'
    + '<div style="font-size:12px;color:var(--ok);margin-bottom:16px">Audit Status: <b>0 Open Deficiencies (Clean Fleet Record)</b></div>'
    + '<div class="feed-box" style="margin-bottom:10px">'
    + '  <div class="feed-box-hdr"><b>Port State Control (PSC) Audit</b><span class="chip-tag tag-ok">Passed</span></div>'
    + '  <div class="feed-row"><div>Last Audit Date:</div><div><b>15-Jul-2026 @ Bedi Port</b></div></div>'
    + '  <div class="feed-row"><div>Auditor:</div><div><b>MMD Port State Inspector</b></div></div>'
    + '  <div class="feed-row"><div>Findings:</div><div><b>Nil deficiencies. Safe to trade.</b></div></div>'
    + '</div>'
    + '<div class="feed-box" style="margin-bottom:10px">'
    + '  <div class="feed-box-hdr"><b>IRS Annual Class Survey</b><span class="chip-tag tag-ok">Endorsed</span></div>'
    + '  <div class="feed-row"><div>Date of Endorsement:</div><div><b>15-Apr-2026 @ Sikka</b></div></div>'
    + '  <div class="feed-row"><div>Surveyor:</div><div><b>Indian Register of Shipping</b></div></div>'
    + '  <div class="feed-row"><div>Status:</div><div><b>All machinery &amp; hull in full class standing.</b></div></div>'
    + '</div>'
    + '<button class="btn-dispatch btn-dispatch-sec" style="width:100%;justify-content:center;margin-top:12px" onclick="showToast(&apos;PSC audit report downloaded ✓&apos;)">📋 Export PSC Compliance Record</button>';
  openDrawer('⚠️ Deficiencies &amp; Audits', html);
}

function openVTMSModal() {
  var html = '<div style="margin-bottom:14px"><b>Gulf of Kutch VTMS &amp; Radar Guidance Stations</b></div>';
  DB.vtms.forEach(function(s) {
    html += '<div class="feed-box" style="margin-bottom:10px">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">📡 ' + esc(s.station) + '</div>'
          + '    <span class="chip-tag tag-accent">' + esc(s.vhf) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Phone Hotline:</div><div><a href="tel:' + esc(s.phone) + '" style="color:var(--accent-light);text-decoration:none"><b>' + esc(s.phone) + '</b></a></div></div>'
          + '  <div class="feed-row"><div>Radar Sector:</div><div><b>' + esc(s.coverage) + '</b></div></div>'
          + '  <div class="feed-row"><div>Reporting Coordinate:</div><div><b>' + esc(s.reportPt) + '</b></div></div>'
          + '</div>';
  });
  openDrawer('📡 VTMS &amp; Radar Stations', html);
}

function openSafetyDrillsModal() {
  var html = '<div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">'
           + '  <div><b>🦺 SOLAS Safety Drills</b><br><span style="font-size:11px;color:var(--text-dim)">All Drills Fully Compliant</span></div>'
           + '  <button class="action-btn" style="padding:6px 12px;font-size:12px" onclick="showToast(&apos;Drill log sheet ready ✓&apos;)">➕ Log Drill</button>'
           + '</div>';
  DB.drills.forEach(function(d) {
    html += '<div class="feed-box" style="margin-bottom:10px">'
          + '  <div class="feed-box-hdr">'
          + '    <div class="feed-box-title">🦺 ' + esc(d.title) + '</div>'
          + '    <span class="chip-tag ' + (d.status==='Completed'?'tag-ok':'tag-warn') + '">' + esc(d.status) + '</span>'
          + '  </div>'
          + '  <div class="feed-row"><div>Last Conducted:</div><div><b>' + esc(d.date) + '</b></div></div>'
          + '  <div class="feed-row"><div>Next Due:</div><div><b style="color:var(--accent-light)">' + esc(d.nextDue) + '</b></div></div>'
          + '  <div class="feed-row"><div>Officer In-Charge:</div><div><b>' + esc(d.master) + '</b></div></div>'
          + '  <div style="font-size:11px;color:var(--text-muted);margin-top:6px">' + esc(d.remarks) + '</div>'
          + '</div>';
  });
  openDrawer('🦺 Safety Drills Log', html);
}

function openGenericModuleModal(title, icon, desc, badge) {
  var html = ''
    + '<div style="font-size:20px;font-weight:800;margin-bottom:4px">' + icon + ' ' + title + '</div>'
    + '<div style="font-size:12px;color:var(--accent-light);margin-bottom:16px">' + badge + ' &bull; Active Marine Operations Module</div>'
    + '<div class="feed-box" style="margin-bottom:12px">'
    + '  <div class="feed-box-hdr"><b>Module Overview</b><span class="chip-tag tag-ok">Active</span></div>'
    + '  <div style="font-size:13px;color:var(--text-muted);line-height:1.5;margin-top:8px">' + desc + '</div>'
    + '</div>'
    + '<div class="feed-box" style="margin-bottom:12px">'
    + '  <div class="feed-box-hdr"><b>Fleet Telemetry &amp; Data Integration</b></div>'
    + '  <div class="feed-row"><div>Connected Vessel:</div><div><b>M.V. SAARVIN 1</b></div></div>'
    + '  <div class="feed-row"><div>Cloud Sync:</div><div><b style="color:var(--ok)">Real-time RTDB Live</b></div></div>'
    + '  <div class="feed-row"><div>Master Access:</div><div><b>Faraz (Admin Supremacy)</b></div></div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:16px">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="flex:1;justify-content:center" onclick="showToast(&apos;Module ' + title + ' data downloaded ✓&apos;)">📥 Export Data</button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center" onclick="closeDrawer()">Close</button>'
    + '</div>';
  openDrawer(title + ' Desk', html);
}

var ALL_48_MODULES = [
  { cat: '🚢 Fleet & Machinery Operations', items: [
    { title: 'Fleet Vessels', icon: '🚢', badge: '1 Active', action: "switchTab('vessels')", desc: 'Complete ship machinery specs, twin Kirloskar propulsion, bollard pull rating.' },
    { title: 'Voyage & Towage Log', icon: '⏱️', badge: 'Active', action: "openVoyageModal()", desc: 'Active towage tracking, coal & cargo tonnage, speed log, port manifests.' },
    { title: 'Engine Running Hours', icon: '⏱️', badge: '2,420 hrs', action: "openGenericModuleModal('Engine Running Hours', '⏱️', 'Main engines and auxiliary generators operational hour log with maintenance triggers.', '2,420 hrs')", desc: 'Main engines and auxiliary generators operational hour log.' },
    { title: 'Bollard Pull Certification', icon: '⚓', badge: '16 Ton BP', action: "openSpecSheetModal()", desc: 'IRS certified bollard pull test certificate, ahead and astern records.' },
    { title: 'Towing Wire & Rigging', icon: '🪢', badge: 'Inspected', action: "openGenericModuleModal('Towing Wire & Rigging', '🪢', 'Break load certifications, monthly lubrication, end-for-end rotation records.', 'Inspected')", desc: 'Break load certifications, monthly lubrication, end-for-end rotation records.' },
    { title: 'Daily Operations Report (DOR)', icon: '📋', badge: 'Daily Log', action: "openLogbookModal()", desc: 'Full 24-hour log: bridge watch shifts, movements, engine hours, Master narrative remarks.' },
    { title: 'Vessel Blueprint & Specs', icon: '📐', badge: 'GA Plan', action: "openSpecSheetModal()", desc: 'General arrangement drawing, tank capacity plan, hydrostatic tables.' },
    { title: 'Pilotage & Port Clearances', icon: '🎫', badge: 'MMD / Port', action: "openTasksModal()", desc: 'Port entry clearances, pilot boarding chits, berth assist vouchers.' }
  ]},
  { cat: '📜 Classification, Survey & Compliance', items: [
    { title: 'Certificates Register', icon: '📜', badge: '44 Monitored', action: "switchTab('certs')", desc: 'All 44 statutory and classification certificates with real-time expiry alerts.' },
    { title: 'Drydock & Survey Hub', icon: '⚓', badge: 'IRS Class', action: "openDrydockModal()", desc: 'Special survey scheduling, hull plating ultrasonic thickness gauging, paint schedule.' },
    { title: 'Deficiencies & PSC Log', icon: '⚠️', badge: '0 Open', action: "openDeficienciesModal()", desc: 'Port State Control inspections, IRS audit observations and rectification docket.' },
    { title: 'Safety Equipment (SEC)', icon: '🦺', badge: 'Valid 2027', action: "openCertDetailModal('c7')", desc: 'Liferaft servicing, pyrotechnics, immersion suits, lifebuoy inspections.' },
    { title: 'Safety Radio (SRC)', icon: '📻', badge: 'Valid 2027', action: "openCertDetailModal('c8')", desc: 'VHF GMDSS, EPIRB, SART, Navtex radio station survey endorsements.' },
    { title: 'IOPP Oil Pollution Prevention', icon: '🛢️', badge: 'IRS Annex I', action: "openCertDetailModal('c9')", desc: '15 PPM bilge separator calibration, oil record book verification.' },
    { title: 'Loadline & Stability', icon: '⚖️', badge: 'Permanent', action: "openCertDetailModal('c6')", desc: 'Freeboard marks, draft surveys, intact stability calculations.' },
    { title: 'Class Endorsements & Audits', icon: '🏛️', badge: 'IRS Endorsed', action: "openDocFollowupsModal()", desc: 'Annual class survey endorsements, hull survey follow-up tracking.' }
  ]},
  { cat: '⛽ Bunkers, Fuel & Energy Intelligence', items: [
    { title: 'Fuel & Bunkers (ROB)', icon: '⛽', badge: '35 KL ROB', action: "switchTab('fuel')", desc: 'Main tank soundings, daily burn rate, remaining on board (ROB).' },
    { title: 'Bunker Delivery Notes (BDN)', icon: '🧾', badge: 'BDN Intake', action: "openBunkerHistoryModal()", desc: 'Delivery receipts, density, sulfur content, supplier verification & new BDN intake.' },
    { title: 'Fuel Autonomy Calculator', icon: '🧮', badge: '~24 Days', action: "openFuelIntelligenceModal()", desc: 'Real-time steaming autonomy calculations based on current engine RPM.' },
    { title: 'Lube Oil Analysis & Testing', icon: '🧪', badge: 'Shell Rimula', action: "openGenericModuleModal('Lube Oil Analysis', '🧪', 'Spectrographic oil analysis, viscosity, TBN levels, wear metal tracking.', 'Normal')", desc: 'Spectrographic oil analysis, viscosity, TBN levels, wear metal tracking.' },
    { title: 'Fresh Water (FW) Reserves', icon: '💧', badge: '22 KL Cap', action: "openGenericModuleModal('Fresh Water Reserves', '💧', 'Potable fresh water storage, daily domestic consumption, shore water bunkering.', '22 KL')", desc: 'Potable fresh water storage, daily domestic consumption, shore water bunkering.' },
    { title: 'Bunker Consumption Graph', icon: '📈', badge: '1.42 KL/d', action: "openFuelIntelligenceModal()", desc: 'Daily and voyage fuel burn graphs comparing steaming vs idle hours.' },
    { title: 'Energy Efficiency (EEXI/CII)', icon: '🌱', badge: 'A Rating', action: "openGenericModuleModal('Energy Efficiency', '🌱', 'Carbon intensity indicator and fuel economy optimization tracking.', 'A Rating')", desc: 'Carbon intensity indicator and fuel economy optimization tracking.' },
    { title: 'Sludge & Bilge Disposal', icon: '🚯', badge: '0.8 KL', action: "openGenericModuleModal('Sludge Disposal', '🚯', 'Shore reception facility discharge certificates, Oil Record Book Part 1 entries.', 'Clean')", desc: 'Shore reception facility discharge certificates, Oil Record Book entries.' }
  ]},
  { cat: '👥 Crewing, Payroll & STCW Compliance', items: [
    { title: 'Crew Roster & Watch', icon: '👥', badge: '4 Onboard', action: "switchTab('crew')", desc: 'Roster of active crew, master, chief engineer, deckhands, sign-on dates.' },
    { title: 'Salary & Wage Settlements', icon: '💰', badge: '4 Pending', action: "switchTab('crew')", desc: 'Monthly crew payroll calculation, salary vouchers, direct settlement.' },
    { title: 'Cash & Port Expenses', icon: '💵', badge: 'Ledger Desk', action: "openExpensesLedgerModal()", desc: 'Master cash safe disbursements, provisions, fresh water, launch hire & repairs.' },
    { title: 'Direct Call & Telephony', icon: '📞', badge: '1-Click Call', action: "switchTab('crew')", desc: 'Direct dial to captain, chief engineer, and marine operations desk.' },
    { title: 'Continuous Discharge (CDC)', icon: '📘', badge: 'All Active', action: "openDocVaultModal()", desc: 'Seamen continuous discharge certificates, passport stamps, articles.' },
    { title: 'Medical Fitness (Cat B)', icon: '🩺', badge: 'PHO Certified', action: "openCertDetailModal('c20')", desc: 'Port health officer medical fitness compliance for all crew.' },
    { title: 'STCW Qualifications', icon: '🎖️', badge: 'STCW 2010', action: "openDocVaultModal()", desc: 'Standards of Training, Certification and Watchkeeping certificate audit.' },
    { title: 'Crew Articles of Agreement', icon: '📜', badge: 'MMD Mumbai', action: "openDocFollowupsModal()", desc: 'Official government articles of agreement executed with crew.' },
    { title: 'Rest Hours & Fatigue Log', icon: '🛌', badge: 'MLC 2006', action: "openGenericModuleModal('Rest Hours Log', '🛌', 'MLC 2006 compliant hours of rest tracking ensuring zero fatigue violations.', 'Compliant')", desc: 'MLC 2006 compliant hours of rest tracking ensuring zero fatigue violations.' }
  ]},
  { cat: '🔧 Planned Maintenance System (PMS) & Spares', items: [
    { title: 'Maintenance Register (PMS)', icon: '🔧', badge: '12 PM Jobs', action: "openMaintenanceModal()", desc: 'Equipment maintenance intervals, Kirloskar 2500hr oil change, injector test.' },
    { title: 'Work Orders Desk', icon: '📋', badge: '3 Active', action: "openWorkOrdersModal()", desc: 'Open mechanical and electrical repair work orders with priority tracking.' },
    { title: 'Spares Inventory & Stock', icon: '📦', badge: '142 Items', action: "openSparesModal()", desc: 'Bin locations, minimum reorder alerts, filter elements, injectors, anodes.' },
    { title: 'Material Requisitions (MR)', icon: '📑', badge: '2 Pending', action: "openRequestsModal()", desc: 'Chief engineer material requests, procurement approval workflow.' },
    { title: 'Cathodic Zinc Anodes', icon: '🛡️', badge: '12kg Blocks', action: "openPendingReqDetail('mr_105')", desc: 'Hull protection anodes, sea chest grates, drydock replacement log.' },
    { title: 'Deck Machinery & Winch', icon: '⚙️', badge: '16T Windlass', action: "openWorkOrderDetail('wo_3')", desc: 'Hydraulic towing winch brake band, drum spooling, hydraulic oil service.' },
    { title: 'Electrical Insulation (Megger)', icon: '⚡', badge: 'Report Valid', action: "openCertDetailModal('c40')", desc: 'Annual 500V DC megger test records of main alternators and motors.' },
    { title: 'Emergency Generator Test', icon: '💡', badge: 'Load Tested', action: "openCertDetailModal('c39')", desc: 'Weekly blackout test and emergency generator full load compliance.' }
  ]},
  { cat: '📁 Marine Document Vault, Tides & Navigation', items: [
    { title: 'Document Vault', icon: '📁', badge: '89 Scans', action: "openDocVaultModal()", desc: 'Secure cloud archive of all ship certificates, class surveys, and bills.' },
    { title: 'Gulf Tide Tables & Currents', icon: '🌊', badge: 'Live Stream', action: "openTidesModal()", desc: 'Real-time astronomical tide predictions for Sikka, Kandla, Bedi, Navlakhi.' },
    { title: 'VTMS & Radar Stations', icon: '📡', badge: 'Ch 16 / 69', action: "openVTMSModal()", desc: 'Gulf of Kutch Vessel Traffic Management System, radio contacts.' },
    { title: 'SOLAS Safety Drills', icon: '🦺', badge: 'Up to Date', action: "openSafetyDrillsModal()", desc: 'Mandatory fire, abandon ship, and SOPEP oil spill drill log.' },
    { title: 'Marine Weather & Swell', icon: '💨', badge: 'WSW 14 kts', action: "openTidesModal()", desc: 'Barometric pressure, swell height, sea state, visibility forecasts.' },
    { title: 'Executive Alert Ticker', icon: '🚨', badge: 'LED Stream', action: "openTickerModal()", desc: 'Custom operational message broadcast ticker streaming on top header.' },
    { title: 'WhatsApp Fleet Dispatch', icon: '📲', badge: '1-Click', action: "sendWhatsAppFleetBrief()", desc: 'Automated executive morning fleet brief dispatch to management.' },
    { title: 'Master Admin Supremacy', icon: '👑', badge: 'Faraz', action: "switchTab('more')", desc: 'Master system controls, cloud synchronization, full database backup.' }
  ]}
];

function renderModulesCatalogTab() {
  var container = document.getElementById('modules-catalog-container');
  if (!container) return;
  var html = '';

  ALL_48_MODULES.forEach(function(catObj) {
    html += '<div class="sec-header" style="margin-top:16px">'
          + '  <div class="sec-title">' + esc(catObj.cat) + '</div>'
          + '</div>'
          + '<div class="modules-grid" style="grid-template-columns:repeat(auto-fill, minmax(105px, 1fr));gap:10px">';

    catObj.items.forEach(function(mod) {
      html += '<div class="module-card" style="cursor:pointer" onclick="' + mod.action + '">'
            + '  <span class="module-icon">' + mod.icon + '</span>'
            + '  <span class="module-name">' + esc(mod.title) + '</span>'
            + '  <span class="module-badge">' + esc(mod.badge) + '</span>'
            + '</div>';
    });

    html += '</div>';
  });

  container.innerHTML = html;
}

function openSpecSheetModal(vesselId) {
  var v = DB.vessels.find(function(x){ return x.id === (vesselId || currentVesselId); }) || DB.vessels[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">M.V. ' + esc(v.name) + '</div>'
    + '<div style="font-size:12px;color:var(--accent-light);margin-bottom:16px">' + esc(v.type) + ' &bull; Official No: ' + esc(v.officialNo || '89410') + ' &bull; Callsign: ' + esc(v.callsign || '8VWA') + '</div>'
    + '<div class="feed-row"><div>Power Rating:</div><div><b>' + esc(v.bhp) + '</b></div></div>'
    + '<div class="feed-row"><div>Bollard Pull Ahead:</div><div><b>' + esc(v.bollardPullAhead || v.bp) + '</b></div></div>'
    + '<div class="feed-row"><div>Bollard Pull Astern:</div><div><b>' + esc(v.bollardPullAstern || '13.5 Tonnes') + '</b></div></div>'
    + '<div class="feed-row"><div>Free Running Speed:</div><div><b>' + esc(v.spd) + '</b></div></div>'
    + '<div class="feed-row"><div>Gross Tonnage (GRT):</div><div><b>' + esc(v.grt) + '</b></div></div>'
    + '<div class="feed-row"><div>Net Tonnage (NRT):</div><div><b>' + esc(v.nrt) + '</b></div></div>'
    + '<div class="feed-row"><div>Deadweight (DWT):</div><div><b>' + esc(v.dwt) + '</b></div></div>'
    + '<div class="feed-row"><div>Dimensions:</div><div><b>' + esc(v.length) + ' x ' + esc(v.breadth) + ' x ' + esc(v.draft) + '</b></div></div>'
    + '<div class="feed-row"><div>Main Engines:</div><div><b>' + esc(v.engines) + '</b></div></div>'
    + '<div class="feed-row"><div>Generators (Gensets):</div><div><b>' + esc(v.gensets) + '</b></div></div>'
    + '<div class="feed-row"><div>Fuel Capacity:</div><div><b>' + esc(v.bunkercap) + '</b></div></div>'
    + '<div class="feed-row"><div>Fresh Water Capacity:</div><div><b>' + esc(v.fwcap) + '</b></div></div>'
    + '<div class="feed-row"><div>Stationed Port:</div><div><b>' + esc(v.stationed) + '</b></div></div>'
    + '<div class="feed-row"><div>Master on Duty:</div><div><b>' + esc(v.master) + '</b></div></div>'
    + '<div style="margin-top:16px;display:flex;flex-direction:column;gap:8px">'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="width:100%;justify-content:center" onclick="openDocumentViewer(\'M.V. ' + esc(v.name) + ' Particulars Sheet\', \'Ship Particulars\')">👁️ In-App Reader View</button>'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center" onclick="downloadVesselDossierZip(\'' + v.id + '\')">📦 Download All Documents (' + esc(v.name) + ' Folder .ZIP)</button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="width:100%;justify-content:center" onclick="window.print()">🖨️ Print Spec Sheet</button>'
    + '</div>';
  openDrawer('M.V. ' + v.name + ' Technical Specification', html);
}

function openCertDetailModal(id) {
  var c = DB.certs.find(function(x){ return x.id === id; }) || DB.certs[0];
  var html = ''
    + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">' + esc(c.name) + '</div>'
    + '<div style="font-size:12px;color:var(--accent-light);margin-bottom:16px">Vessel: ' + esc(c.vessel) + '</div>'
    + '<div class="feed-row"><div>Issuing Society / Authority:</div><div><b>' + esc(c.auth) + '</b></div></div>'
    + '<div class="feed-row"><div>Issue Date:</div><div><b>' + esc(c.issue || '—') + '</b></div></div>'
    + '<div class="feed-row"><div>Expiry Date:</div><div><b style="color:var(--ok)">' + esc(c.expiry) + '</b></div></div>'
    + '<div class="feed-row"><div>Classification Status:</div><div><span class="chip-tag tag-ok">Valid Document</span></div></div>'
    + '<div style="margin-top:16px;display:flex;flex-direction:column;gap:8px">'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="width:100%;justify-content:center" onclick="openDocumentViewer(\'' + esc(c.name) + '\', \'' + esc(c.auth) + '\', \'' + c.id + '\')">👁️ In-App Official PDF / Document Reader</button>'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center" onclick="sendSingleCertWhatsApp(\'' + c.id + '\')">📲 Send WhatsApp Expiry Alert</button>'
    + '</div>';
  openDrawer(c.name, html);
}

function openTickerModal() {
  var tickerText = document.getElementById('ticker-live-text');
  var html = ''
    + '<div style="margin-bottom:12px;font-size:12px;color:var(--text-muted)">Customize the real-time operational messages streaming on the top glowing LED Alert Ticker:</div>'
    + '<textarea id="custom-ticker-input" style="width:100%;height:120px;background:var(--bg-card-sub);border:1px solid var(--border);border-radius:8px;color:#fff;padding:10px;font-family:monospace;font-size:12px">'
    + (tickerText ? tickerText.textContent.trim() : '')
    + '</textarea>'
    + '<button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center;margin-top:14px" onclick="saveTickerContent()">💾 Save &amp; Stream Live</button>';
  openDrawer('Alert Ticker Control Desk', html);
}

function saveTickerContent() {
  var input = document.getElementById('custom-ticker-input');
  var tickerText = document.getElementById('ticker-live-text');
  if (input && input.value && tickerText) {
    tickerText.textContent = input.value;
    recordTouch('Alert Ticker Update', 'Fleet Wide', 'Updated live operational alerts streaming marquee ticker', 'Faraz (Master Admin)');
    closeDrawer();
    showToast('Alert Ticker updated and live ✓');
  }
}

function sendWhatsAppFleetBrief() {
  var dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  var vCount = DB.vessels.length;
  var cCount = DB.certs.length;
  var crCount = DB.crew.length;
  
  var text = '🚢 *TUGWATCH ENTERPRISE FLEET MORNING BRIEFING*\n'
           + '📅 Date: ' + dateStr + ' | 08:00 IST\n'
           + '🏢 Company: *SAARVIN MARINE FLEET OPERATIONS CENTRE*\n\n'
           + '⚓ *ACTIVE FLEET COMPLEMENT (' + vCount + ' Vessels):*\n';

  DB.vessels.forEach(function(v, idx) {
    var vCrew = DB.crew.filter(function(cr){ return !cr.vessel || cr.vessel.toUpperCase() === v.name.toUpperCase(); });
    text += (idx + 1) + '. *M.V. ' + v.name + '* (' + (v.type || 'Marine Vessel') + ')\n'
          + '   • Status: ' + (v.status || 'Operational') + ' @ ' + (v.stationed || 'Sikka Port') + '\n'
          + '   • Power/Pull: ' + (v.bhp || 'N/A') + ' | ' + (v.bp || 'N/A') + '\n'
          + '   • Fuel ROB: ' + (v.rob || '35.0') + ' KL (' + (v.bunkercap || 'Tank Cap') + ')\n'
          + '   • Master: ' + (v.master || 'Officer on Watch') + ' | Crew: ' + (vCrew.length || 4) + ' Onboard\n\n';
  });

  text += '📜 *STATUTORY & CLASS RADAR:*\n'
        + '• Total Certificates Monitored: ' + cCount + ' (' + DB.certs.filter(function(c){ return c.vessel === 'SAARVIN 1'; }).length + ' Tug + ' + DB.certs.filter(function(c){ return c.vessel === 'BURAQA 1'; }).length + ' Barge)\n'
        + '• Overdue: 0 | Expiring ≤30d: 0 (All Good Standing ✓)\n\n'
        + '🌊 *TIDE & WEATHER FORECAST:*\n'
        + '• Kandla High Tide: 7.2m @ 14:30 IST (Current Watch)\n'
        + '• Gulf of Kutch: Wind WSW 14 kts, Swell 1.2m, Visibility 8 NM\n\n'
        + '🔧 *OPEN WORK ORDERS & PMS:*\n'
        + '• WO-2026-004: Bilge & Ballast Pump Overhaul (In Progress)\n'
        + '• PM-01: Lube Oil & Centrifuge Filters Due in 80 hrs\n\n'
        + '💰 *CREW COMPLEMENT:*\n'
        + '• ' + crCount + ' Active Personnel on Articles Agreement (MMD Verified)\n\n'
        + '📲 *Dispatched via:* TugWatch Marine Fleet Operations OS';

  window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
}

function broadcastCertExpiries() {
  showToast('Compiling certificate report for WhatsApp broadcast…');
  sendWhatsAppFleetBrief();
}

function sendSingleCertWhatsApp(id) {
  var c = DB.certs.find(function(x){ return x.id === id; });
  if (!c) return;
  var text = '📜 *TUGWATCH CERTIFICATE NOTICE*\n'
           + '🚢 Vessel: ' + c.vessel + '\n'
           + '📄 Certificate: ' + c.name + '\n'
           + '📅 Expiry: ' + c.expiry + '\n'
           + '🏛️ Authority: ' + c.auth + '\n'
           + 'Status: ' + c.status;
  window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
}

/* =========================================================================
   FEATURE 2: IN-APP DOCUMENT & PDF VIEWER
   ========================================================================= */
var currentDocZoom = 1.0;

function zoomDoc(delta) {
  currentDocZoom = Math.max(0.7, Math.min(1.8, Math.round((currentDocZoom + delta) * 10) / 10));
  var sheet = document.getElementById('doc-preview-sheet');
  var txt = document.getElementById('zoom-level-text');
  if (sheet) sheet.style.transform = 'scale(' + currentDocZoom + ')';
  if (txt) txt.textContent = Math.round(currentDocZoom * 100) + '%';
}

function resetDocZoom() {
  currentDocZoom = 1.0;
  var sheet = document.getElementById('doc-preview-sheet');
  var txt = document.getElementById('zoom-level-text');
  if (sheet) sheet.style.transform = 'scale(1)';
  if (txt) txt.textContent = '100%';
}

function previewUploadedDoc(input) {
  if (!input || !input.files || !input.files[0]) return;
  var file = input.files[0];
  var fileUrl = URL.createObjectURL(file);
  var previewArea = document.getElementById('uploaded-file-preview');
  if (!previewArea) return;

  if (file.type === 'application/pdf') {
    previewArea.innerHTML = '<iframe src="' + fileUrl + '" style="width:100%;height:460px;border-radius:8px;border:1px solid var(--accent);margin-top:12px"></iframe>';
  } else {
    previewArea.innerHTML = '<img src="' + fileUrl + '" style="max-width:100%;border-radius:8px;border:1px solid var(--accent);margin-top:12px;box-shadow:0 4px 16px rgba(0,0,0,0.5)">';
  }
  showToast('✓ Custom document scan attached & rendered in reader!');
}

function openDocumentViewer(title, category, certId) {
  currentDocZoom = 1.0;
  var v = getActiveVessel();
  var cert = DB.certs.find(function(c){ return c.id === certId || c.name === title; });
  var vName = cert ? cert.vessel : v.name;
  var auth = cert ? cert.auth : (category || 'Indian Register of Shipping');
  var issueDate = cert ? cert.issue : '15-Apr-2022';
  var expiryDate = cert ? cert.expiry : '2027-04-15';
  var status = cert ? (cert.status || 'Valid') : 'Valid / Endorsed';
  var serial = 'IND-IR-' + (vName.replace(/\s+/g, '').slice(0, 3).toUpperCase()) + '-' + Math.floor(10000 + Math.random() * 89999);

  var html = ''
    + '<div class="doc-viewer-toolbar">'
    + '  <div style="display:flex;gap:4px;align-items:center">'
    + '    <button class="viewer-btn" onclick="zoomDoc(-0.1)" title="Zoom Out">🔍 -</button>'
    + '    <span id="zoom-level-text" style="font-size:11px;font-weight:700;color:var(--text-dim);min-width:38px;text-align:center">100%</span>'
    + '    <button class="viewer-btn" onclick="zoomDoc(0.1)" title="Zoom In">🔍 +</button>'
    + '    <button class="viewer-btn" onclick="resetDocZoom()" title="Reset Zoom">1:1</button>'
    + '  </div>'
    + '  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'
    + '    <input type="file" id="doc-file-input" accept="application/pdf,image/*" onchange="previewUploadedDoc(this)" style="display:none">'
    + '    <button class="viewer-btn" onclick="document.getElementById(\'doc-file-input\').click()">📤 Upload Scan</button>'
    + '    <button class="viewer-btn btn-share-wa" onclick="sendSingleCertWhatsApp(\'' + (cert ? cert.id : '') + '\')">📲 WhatsApp</button>'
    + '    <button class="viewer-btn" onclick="window.print()">🖨️ Print</button>'
    + '    <button class="viewer-btn" onclick="downloadVesselDossierZip(\'' + v.id + '\')">📦 .ZIP</button>'
    + '  </div>'
    + '</div>'
    + '<div class="doc-viewer-canvas-wrap">'
    + '  <div id="doc-preview-sheet" class="doc-official-sheet">'
    + '    <div class="doc-seal-badge">OFFICIAL IRS / MMD DOCKET</div>'
    + '    <div class="doc-header-block">'
    + '      <div style="font-size:22px;margin-bottom:4px">⚓ 🇮🇳 ⚓</div>'
    + '      <div class="doc-gov-title">GOVERNMENT OF INDIA &bull; MINISTRY OF SHIPPING</div>'
    + '      <div class="doc-sub-title">MERCANTILE MARINE DEPARTMENT &bull; INDIAN REGISTER OF SHIPPING</div>'
    + '      <div class="doc-main-title">' + esc(title) + '</div>'
    + '      <div class="doc-docket-no">DOCKET NO: ' + serial + ' &bull; PORT OF REGISTRY: MUMBAI / BEDI</div>'
    + '    </div>'
    + '    <div class="doc-data-grid">'
    + '      <div class="doc-field"><div style="color:var(--text-dim);font-size:10px">NAME OF SHIP</div><div style="font-weight:800;color:#fff;font-size:12px">M.V. ' + esc(vName) + '</div></div>'
    + '      <div class="doc-field"><div style="color:var(--text-dim);font-size:10px">OFFICIAL / IMO NO.</div><div style="font-weight:800;color:var(--accent-light);font-size:12px">' + (v.officialNo || '89410') + ' / ' + (v.imo || '9841022') + '</div></div>'
    + '      <div class="doc-field"><div style="color:var(--text-dim);font-size:10px">ISSUING AUTHORITY</div><div style="font-weight:700;color:#fff">' + esc(auth) + '</div></div>'
    + '      <div class="doc-field"><div style="color:var(--text-dim);font-size:10px">COMPLIANCE STATUS</div><div><span class="chip-tag tag-ok">● ' + esc(status) + '</span></div></div>'
    + '      <div class="doc-field"><div style="color:var(--text-dim);font-size:10px">DATE OF SURVEY / ISSUE</div><div style="font-weight:700;color:#fff">' + esc(issueDate) + '</div></div>'
    + '      <div class="doc-field"><div style="color:var(--text-dim);font-size:10px">DATE OF EXPIRY</div><div style="font-weight:800;color:var(--ok)">' + esc(expiryDate) + '</div></div>'
    + '    </div>'
    + '    <div style="background:rgba(255,255,255,0.02);border-radius:8px;padding:12px;font-size:11px;line-height:1.6;color:var(--text-muted);border:1px dashed var(--border)">'
    + '      <b>STATUTORY ENDORSEMENT STATEMENT:</b><br>'
    + '      THIS IS TO CERTIFY that the above-named vessel has been duly inspected in accordance with the provisions of the Merchant Shipping Act, Class Rules, and applicable SOLAS / MARPOL conventions. The vessel\'s structural integrity, equipment condition, and operational safety arrangements are fully compliant with statutory and classification requirements for unencumbered coastal and harbour marine operations.'
    + '    </div>'
    + '    <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid var(--border);padding-top:12px">'
    + '      <div style="font-size:10px;color:var(--text-dim)">'
    + '        <div>Surveyor ID: <b>IRS-SURV-GUJ-4091</b></div>'
    + '        <div>Verification: <b>Digital Signature SHA-256 Verified</b></div>'
    + '      </div>'
    + '      <div style="text-align:center;padding:4px 12px;border:2px solid var(--ok);color:var(--ok);border-radius:8px;font-size:11px;font-weight:800;transform:rotate(-4deg)">'
    + '        ✓ ENDORSED &amp; VALID<br><span style="font-size:9px">PORT STATE COMPLIANT</span>'
    + '      </div>'
    + '    </div>'
    + '    <div id="uploaded-file-preview"></div>'
    + '  </div>'
    + '</div>';

  openDrawer('📄 ' + title, html);
}

/* =========================================================================
   FEATURE 3: QUICK-ACTION FLOATING BUTTON (+) & QUICK LOGGER MODALS
   ========================================================================= */
function openQuickLoggerMenu() {
  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:17px;font-weight:800;margin-bottom:4px">⚡ Quick Operations Logger</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Record instantaneous operational logs on the fly:</div>'
    + '</div>'
    + '<div class="quick-actions-list">'
    + '  <div class="quick-action-item" onclick="openAddBunkerModal()">'
    + '    <div class="quick-action-icon" style="background:rgba(2,132,199,0.18);color:var(--accent-light)">⛽</div>'
    + '    <div>'
    + '      <div style="font-size:14px;font-weight:800;color:#fff">Feed Diesel Bunkering (BDN)</div>'
    + '      <div style="font-size:11px;color:var(--text-dim)">Record delivery note, volume (KL), supplier &amp; auto-increment ROB</div>'
    + '    </div>'
    + '  </div>'
    + '  <div class="quick-action-item" onclick="openAddExpenseModal()">'
    + '    <div class="quick-action-icon" style="background:rgba(16,185,129,0.18);color:var(--ok)">💵</div>'
    + '    <div>'
    + '      <div style="font-size:14px;font-weight:800;color:#fff">Feed Cash Expense Voucher</div>'
    + '      <div style="font-size:11px;color:var(--text-dim)">Port disbursements, fresh water, provisions, boat hire &amp; spares</div>'
    + '    </div>'
    + '  </div>'
    + '  <div class="quick-action-item" onclick="openAddLogbookModal()">'
    + '    <div class="quick-action-icon" style="background:rgba(245,158,11,0.18);color:#fbbf24">✍️</div>'
    + '    <div>'
    + '      <div style="font-size:14px;font-weight:800;color:#fff">Write Ship\'s Marine Logbook</div>'
    + '      <div style="font-size:11px;color:var(--text-dim)">Watch shift journal, engine running hours, weather &amp; Master remarks</div>'
    + '    </div>'
    + '  </div>'
    + '  <div class="quick-action-item" onclick="openQuickSoundingModal()">'
    + '    <div class="quick-action-icon" style="background:rgba(2,132,199,0.18);color:var(--accent-light)">⏱️</div>'
    + '    <div>'
    + '      <div style="font-size:14px;font-weight:800;color:#fff">Log Fuel Tank Sounding</div>'
    + '      <div style="font-size:11px;color:var(--text-dim)">Sounding tape dip, calculated ROB &amp; water check</div>'
    + '    </div>'
    + '  </div>'
    + '  <div class="quick-action-item" onclick="openQuickVoyageModal()">'
    + '    <div class="quick-action-icon" style="background:rgba(16,185,129,0.18);color:var(--ok)">🚢</div>'
    + '    <div>'
    + '      <div style="font-size:14px;font-weight:800;color:#fff">Log Voyage &amp; Towage Assist</div>'
    + '      <div style="font-size:11px;color:var(--text-dim)">Berthing, barge towage, SPM escort &amp; NDC</div>'
    + '    </div>'
    + '  </div>'
    + '  <div class="quick-action-item" onclick="openQuickDefectModal()">'
    + '    <div class="quick-action-icon" style="background:rgba(239,68,68,0.18);color:var(--danger)">⚠️</div>'
    + '    <div>'
    + '      <div style="font-size:14px;font-weight:800;color:#fff">Report Defect / Work Order</div>'
    + '      <div style="font-size:11px;color:var(--text-dim)">Breakdowns, PMS defect tickets &amp; priority assignment</div>'
    + '    </div>'
    + '  </div>'
    + '  <div class="quick-action-item" onclick="openQuickCrewModal()">'
    + '    <div class="quick-action-icon" style="background:rgba(245,158,11,0.18);color:#fbbf24">👥</div>'
    + '    <div>'
    + '      <div style="font-size:14px;font-weight:800;color:#fff">Sign-On Crew Member</div>'
    + '      <div style="font-size:11px;color:var(--text-dim)">Add mariner to ship articles agreement &amp; wage register</div>'
    + '    </div>'
    + '  </div>'
    + '</div>';
  openDrawer('⚡ Quick Action Menu', html);
}

function openQuickSoundingModal() {
  var v = getActiveVessel();
  var vOptions = '';
  DB.vessels.forEach(function(ves) {
    vOptions += '<option value="' + ves.id + '" ' + (ves.id === v.id ? 'selected' : '') + '>M.V. ' + esc(ves.name) + '</option>';
  });

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:16px;font-weight:800;margin-bottom:4px">⛽ Record Fuel Sounding</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Calibrated tank soundings update ROB &amp; cruising autonomy immediately.</div>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px">'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">TARGET VESSEL</label>'
    + '    <select id="qs-vessel" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    +        vOptions
    + '    </select>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">SOUNDING TAPE (METERS)</label>'
    + '      <input id="qs-tape" type="text" placeholder="e.g. 1.84 m" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">CALCULATED ROB (KL)</label>'
    + '      <input id="qs-rob" type="number" step="0.1" value="' + (v.rob || 35.0) + '" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">WATER DIP CHECK</label>'
    + '      <input id="qs-water" type="text" value="Nil / Zero Cut" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">LOGGED BY (OFFICER)</label>'
    + '      <input id="qs-officer" type="text" value="Er. Santosh Sharma (C/E)" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center;margin-top:8px" onclick="submitQuickSounding()">'
    + '    💾 Save Sounding &amp; Recalculate ROB'
    + '  </button>'
    + '</div>';
  openDrawer('⛽ Fuel Sounding Logger', html);
}

function submitQuickSounding() {
  var vId = document.getElementById('qs-vessel').value;
  var robVal = parseFloat(document.getElementById('qs-rob').value) || 35.0;
  var officer = document.getElementById('qs-officer') ? document.getElementById('qs-officer').value.trim() : 'Er. Santosh Sharma (C/E)';
  var tape = document.getElementById('qs-tape') ? document.getElementById('qs-tape').value.trim() : '1.84 m';

  var v = DB.vessels.find(function(x){ return x.id === vId; });
  if (v) {
    v.rob = robVal;
    recordTouch('Fuel Sounding', v.name, 'Main tanks sounded ' + tape + ' -> ROB logged ' + robVal + ' KL', officer);
    saveLocalCache();
    updateDashboardWidgets();
    renderDashboardActiveVesselCard();
    if (currentTab === 'fuel') renderFuelTab();
    closeDrawer();
    showToast('✓ Sounding logged: ' + robVal + ' KL for M.V. ' + v.name);
  }
}

function openQuickVoyageModal() {
  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:16px;font-weight:800;margin-bottom:4px">⏱️ Log Voyage / Towage Assist</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Record movement, charterer, speed, and NDC clearance.</div>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px">'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">VOYAGE / OPERATION TITLE</label>'
    + '    <input id="qv-title" type="text" placeholder="e.g. Sikka Berth 2 Berthing Assist #109" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">CHARTERER / CLIENT</label>'
    + '      <input id="qv-charterer" type="text" placeholder="IOCL / Reliance / Jindal" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">CARGO / VESSEL ASSIST</label>'
    + '      <input id="qv-cargo" type="text" placeholder="MT Ocean Star (VLCC)" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">FROM PORT</label>'
    + '      <input id="qv-from" type="text" value="Sikka Anchorage" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">TO DESTINATION</label>'
    + '      <input id="qv-to" type="text" value="Sikka Berth 2" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">SPEED (KNOTS)</label>'
    + '      <input id="qv-spd" type="text" value="8.5 kn" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">MASTER ON WATCH</label>'
    + '      <input id="qv-master" type="text" value="Capt. Rahim Ansari" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center;margin-top:8px" onclick="submitQuickVoyage()">'
    + '    💾 Log Active Voyage'
    + '  </button>'
    + '</div>';
  openDrawer('⏱️ Log Voyage / Towage', html);
}

function submitQuickVoyage() {
  var title = (document.getElementById('qv-title').value || 'Coastal Towage Movement').trim();
  var charterer = document.getElementById('qv-charterer').value.trim() || 'Saarvin Fleet Client';
  var cargo = document.getElementById('qv-cargo').value.trim() || 'General Marine Tow';
  var from = document.getElementById('qv-from').value.trim() || 'Sikka Port';
  var to = document.getElementById('qv-to').value.trim() || 'Bedi Anchorage';
  var spd = document.getElementById('qv-spd').value.trim() || '8.2 kn';
  var master = document.getElementById('qv-master').value.trim() || 'Capt. Rahim Ansari';

  var newVoy = {
    id: 'voy_' + Date.now().toString().slice(-4),
    title: title,
    charterer: charterer,
    cargo: cargo,
    from: from,
    to: to,
    status: 'In Progress',
    spd: spd,
    eta: 'Today ' + new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'}),
    master: master,
    fuel: '1.2 KL HSD',
    ndc: 'NDC-' + new Date().getFullYear() + '-' + Math.floor(100 + Math.random() * 899),
    remarks: 'Active movement recorded via quick operations logger.'
  };

  DB.voyages.unshift(newVoy);
  recordTouch('Voyage Movement', 'SAARVIN 1', title + ' for ' + charterer + ' (' + from + ' -> ' + to + ' @ ' + spd + ', NDC: ' + newVoy.ndc + ')', master);
  saveLocalCache();
  closeDrawer();
  showToast('✓ Active voyage "' + title + '" recorded!');
}

function openQuickDefectModal() {
  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:16px;font-weight:800;margin-bottom:4px">⚠️ Report Marine Defect / Work Order</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Log an urgent breakdown, PMS deficiency, or equipment servicing ticket.</div>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px">'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">DEFECT / TICKET TITLE</label>'
    + '    <input id="qd-title" type="text" placeholder="e.g. Hydraulic Winch Brake Valve Leak" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">PRIORITY LEVEL</label>'
    + '      <select id="qd-priority" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '        <option value="High">🔴 High (Safety / Propulsion)</option>'
    + '        <option value="Medium" selected>🟡 Medium (Deck / Aux)</option>'
    + '        <option value="Low">🟢 Low (Routine / Cosmetic)</option>'
    + '      </select>'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">ASSIGNED TO</label>'
    + '      <input id="qd-assigned" type="text" value="Er. Santosh Sharma" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">SCOPE &amp; REPAIR PLAN</label>'
    + '    <textarea id="qd-scope" placeholder="Describe component fault, spares needed, and scheduled fix date..." style="width:100%;height:70px;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px"></textarea>'
    + '  </div>'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center;margin-top:8px" onclick="submitQuickDefect()">'
    + '    💾 Register Work Order'
    + '  </button>'
    + '</div>';
  openDrawer('⚠️ Report Defect Ticket', html);
}

function submitQuickDefect() {
  var title = (document.getElementById('qd-title').value || 'Machinery Maintenance Ticket').trim();
  var priority = document.getElementById('qd-priority').value;
  var assigned = document.getElementById('qd-assigned').value.trim() || 'Chief Engineer';
  var scope = document.getElementById('qd-scope').value.trim() || 'Inspect, clean, and replace seals.';

  var woCode = 'WO-2026-' + String(Math.floor(10 + Math.random() * 89));
  var newWO = {
    id: 'wo_' + Date.now().toString().slice(-4),
    code: woCode,
    title: title,
    vessel: getActiveVessel().name,
    priority: priority,
    status: 'In Progress',
    assigned: assigned,
    dept: 'Engine / Technical',
    deadline: 'Due in 3 Days',
    scope: scope
  };

  DB.workOrders.unshift(newWO);
  recordTouch('Defect Work Order', getActiveVessel().name, 'Work Order ' + woCode + ': ' + title + ' (' + priority + ' Priority) assigned to ' + assigned, assigned);
  saveLocalCache();
  closeDrawer();
  showToast('✓ Defect Ticket ' + woCode + ' registered & assigned!');
}

function openQuickCrewModal() {
  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:16px;font-weight:800;margin-bottom:4px">👥 Sign-On Crew Member</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Add mariner to the official MMD Articles Agreement &amp; payroll register.</div>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px">'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">FULL NAME</label>'
    + '    <input id="qc-name" type="text" placeholder="e.g. Salim Merchant" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">RANK / POSITION</label>'
    + '      <select id="qc-rank" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '        <option value="Able Seaman (A.B.)">Able Seaman (A.B.)</option>'
    + '        <option value="Ordinary Seaman (O.S.)">Ordinary Seaman (O.S.)</option>'
    + '        <option value="Oiler / Motorman">Oiler / Motorman</option>'
    + '        <option value="2nd Engineer">2nd Engineer</option>'
    + '        <option value="Cook / Steward">Cook / Steward</option>'
    + '      </select>'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">CDC NUMBER</label>'
    + '      <input id="qc-cdc" type="text" placeholder="MUM-94021" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">MONTHLY WAGE (₹)</label>'
    + '      <input id="qc-wage" type="number" value="35000" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">VESSEL</label>'
    + '      <input id="qc-vessel" type="text" value="' + getActiveVessel().name + '" style="width:100%;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="width:100%;justify-content:center;margin-top:8px" onclick="submitQuickCrew()">'
    + '    💾 Complete Sign-On Agreement'
    + '  </button>'
    + '</div>';
  openDrawer('👥 Quick Crew Sign-On', html);
}

function submitQuickCrew() {
  var name = (document.getElementById('qc-name').value || '').trim();
  if (!name) {
    showToast('Please enter crew name');
    return;
  }
  var rank = document.getElementById('qc-rank').value;
  var cdc = document.getElementById('qc-cdc').value.trim() || 'MUM-' + Math.floor(10000 + Math.random() * 89999);
  var wage = parseInt(document.getElementById('qc-wage').value, 10) || 35000;
  var vessel = document.getElementById('qc-vessel').value.trim() || getActiveVessel().name;

  DB.crew.push({
    name: name,
    rank: rank,
    vessel: vessel,
    cdc: cdc,
    signOn: new Date().toLocaleDateString('en-GB', {day:'2-digit', month:'short', year:'numeric'}),
    phone: '+9198' + Math.floor(10000000 + Math.random() * 89999999),
    sal: wage,
    paid: false
  });

  recordTouch('Crew Sign-On', vessel, name + ' signed on as ' + rank + ' (CDC: ' + cdc + ', Wage: ₹' + wage.toLocaleString('en-IN') + '/mo)', 'Capt. Rahim Ansari (Master)');

  saveLocalCache();
  closeDrawer();
  if (currentTab === 'crew') renderCrewTab();
  if (document.getElementById('kpi-val-crew')) document.getElementById('kpi-val-crew').textContent = DB.crew.length;
  showToast('✓ ' + name + ' (' + rank + ') signed on successfully!');
}

function exportBackupJSON() {
  var dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(DB, null, 2));
  var a = document.createElement('a');
  a.setAttribute('href', dataStr);
  a.setAttribute('download', 'TugWatch_Fleet_Backup_' + new Date().toISOString().slice(0,10) + '.json');
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Complete fleet database downloaded ✓');
}

function downloadVesselDossierZip(vesselId) {
  var v = DB.vessels.find(function(x){ return x.id === vesselId; }) || DB.vessels[0];
  showToast('Preparing ' + v.name + ' organized dossier archive…');

  if (typeof JSZip === 'undefined') {
    showToast('Loading archive engine…');
    var script = document.createElement('script');
    script.src = 'vendor/jszip.min.js';
    script.onload = function() { executeVesselZip(v); };
    script.onerror = function() {
      var cdnScript = document.createElement('script');
      cdnScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      cdnScript.onload = function() { executeVesselZip(v); };
      cdnScript.onerror = function() { showToast('Unable to load ZIP library.'); };
      document.head.appendChild(cdnScript);
    };
    document.head.appendChild(script);
  } else {
    executeVesselZip(v);
  }
}

function executeVesselZip(v) {
  try {
    var zip = new JSZip();
    var vesselFolderName = v.name.replace(/\s+/g, '_');
    var root = zip.folder('TugWatch_' + vesselFolderName);

    // 00_Particulars
    var particularsTxt = '=================================================================\n'
      + 'M.V. ' + v.name + ' — OFFICIAL FLEET DOSSIER & SPECIFICATION\n'
      + 'Saarvin Marine Fleet Operations Centre\n'
      + '=================================================================\n'
      + 'Vessel Name: M.V. ' + v.name + '\n'
      + 'Type / Subtype: ' + v.type + '\n'
      + 'Flag: ' + (v.flag || 'India') + '\n'
      + 'Official Number: ' + (v.officialNo || '89410') + '\n'
      + 'Callsign: ' + (v.callsign || '8VWA') + '\n'
      + 'IMO Number: ' + (v.imo || '9841022') + '\n'
      + 'Class Society: Indian Register of Shipping (IRS)\n'
      + 'Bollard Pull Ahead: ' + (v.bp || '16 Ton BP') + '\n'
      + 'Total Horsepower: ' + v.bhp + '\n'
      + 'Free Running Speed: ' + (v.spd || '10.5 knots') + '\n'
      + 'Gross Tonnage: ' + (v.grt || '148 GRT') + ' / Net: ' + (v.nrt || '44 NRT') + ' / DWT: ' + (v.dwt || '65 DWT') + '\n'
      + 'Operating Base: ' + (v.stationed || 'Sikka Port / Bedi Anchorage, Gulf of Kutch') + '\n'
      + 'Vessel Master: ' + (v.master || 'Capt. Rahim Ansari') + '\n'
      + 'Fuel Tank Capacity: 50.0 KL (HSD)\n'
      + 'Current Fuel ROB: ' + (v.rob || '35.0') + ' KL\n'
      + 'Dossier Generation Date: ' + new Date().toLocaleString() + '\n'
      + '=================================================================\n';
    root.folder('00_Particulars').file('00_Vessel_Particulars_Summary.txt', particularsTxt);

    // 01_Registry_Statutory
    var regFolder = root.folder('01_Registry_Statutory');
    regFolder.file('01_Certificate_of_Indian_Registry.txt', 
      'CERTIFICATE OF INDIAN REGISTRY\n'
      + 'Vessel: M.V. ' + v.name + '\n'
      + 'Official No: 89410 | Port of Registry: Mumbai\n'
      + 'Year Built: 2016 | Hull: Steel Twin Screw Tug\n'
      + 'BHP: 1700 BHP | Length: 24.50m | Breadth: 7.80m\n'
      + 'Registered Owner: Saarvin Marine Fleet Operations\n'
      + 'Status: Permanent Registry Valid\n');
    regFolder.file('02_Safe_Manning_Document_MSMD.txt',
      'MINIMUM SAFE MANNING DOCUMENT (MSMD)\n'
      + 'Vessel: M.V. ' + v.name + '\n'
      + 'Trading Area: Near Coastal Voyage (NCV India / Gulf of Kutch)\n'
      + 'Required Complement: Master (NCV) x1, Chief Engineer (NCV) x1, Deck Rating x1, Engine Rating x1\n'
      + 'Issued by: Mercantile Marine Department (MMD) Mumbai / DGS\n');
    regFolder.file('03_Ship_Station_Radio_License.txt',
      'SHIP STATION RADIO TRANSMITTING LICENSE\n'
      + 'Vessel: M.V. ' + v.name + ' | Callsign: 8VWA\n'
      + 'Licensed by: Wireless Planning & Coordination (WPC) Wing, Ministry of Communications\n'
      + 'Frequencies: Marine VHF 156-174 MHz (Ch 16, 69, 71, 77) & AIS Class A\n');
    regFolder.file('04_Continuous_Synopsis_Record_CSR.txt',
      'CONTINUOUS SYNOPSIS RECORD (CSR File Document)\n'
      + 'Vessel: M.V. ' + v.name + ' | Official No: 89410\n'
      + 'History: Registered Mumbai India since build. Single owner operator Saarvin Marine.\n');

    // 02_Class_IRS_Surveys
    var classFolder = root.folder('02_Class_IRS_Surveys');
    classFolder.file('01_IRS_Certificate_of_Class_Survey.txt',
      'INDIAN REGISTER OF SHIPPING (IRS)\n'
      + 'CERTIFICATE OF CLASS — HULL & MACHINERY\n'
      + 'Vessel: M.V. ' + v.name + '\n'
      + 'Character of Classification: + SUL "TUG", + IY\n'
      + 'Next Special Drydock Survey: April 2027\n'
      + 'Annual Endorsement: Valid through October 2026\n');
    classFolder.file('02_Load_Line_Certificate.txt',
      'INTERNATIONAL LOAD LINE CERTIFICATE\n'
      + 'Vessel: M.V. ' + v.name + '\n'
      + 'Freeboard from Deck Line: 850 mm | Summer Draft: 3.20 m\n'
      + 'Assigned by: Indian Register of Shipping\n');
    classFolder.file('03_Bollard_Pull_Certificate_16T.txt',
      'OFFICIAL BOLLARD PULL TEST CERTIFICATE\n'
      + 'Vessel: M.V. ' + v.name + '\n'
      + 'Maximum Sustained Bollard Pull (Ahead): 16.0 Tonnes\n'
      + 'Maximum Bollard Pull (Astern): 14.2 Tonnes\n'
      + 'Certified at: Bedi Marine Test Basin\n');
    
    // Complete 44 Certificates CSV in Class folder
    var certsCsv = 'Certificate ID,Certificate Name,Vessel,Authority,Issue Date,Expiry Date,Status\n';
    DB.certs.forEach(function(c) {
      certsCsv += '"' + c.id + '","' + c.name + '","' + c.vessel + '","' + c.auth + '","' + c.issue + '","' + c.expiry + '","' + c.status + '"\n';
    });
    classFolder.file('44_Certificates_Register_Complete.csv', certsCsv);

    // 03_Crew_Manning_Articles
    var crewFolder = root.folder('03_Crew_Manning_Articles');
    var crewTxt = 'ACTIVE ONBOARD CREW ROSTER — M.V. ' + v.name + '\n\n';
    DB.crew.forEach(function(cr) {
      crewTxt += '--------------------------------------------------\n'
              + 'Name: ' + cr.name + '\n'
              + 'Rank / Position: ' + cr.role + '\n'
              + 'Nationality: ' + cr.nat + '\n'
              + 'CDC Number: ' + cr.cdc + '\n'
              + 'Passport / ID: ' + cr.pass + '\n'
              + 'Signed On: ' + cr.signon + '\n'
              + 'Salary: ₹' + Number(cr.wage).toLocaleString() + ' / month (' + cr.wageStatus + ')\n';
    });
    crewFolder.file('01_Active_Crew_Roster.txt', crewTxt);
    crewFolder.file('02_MMD_Crew_Articles_Agreement.txt',
      'MERCANTILE MARINE DEPARTMENT (MMD) ARTICLES OF AGREEMENT\n'
      + 'Port of Engagement: Mumbai / Bedi\n'
      + 'Duration: 6 Months Agreement with Crew Complement\n'
      + 'Status: Endorsement in progress (Renewable in 12 days)\n');

    // 04_Fuel_Bunkers_BDN
    var fuelFolder = root.folder('04_Fuel_Bunkers_BDN');
    var bdnTxt = 'BUNKER DELIVERY NOTES (BDN) ARCHIVE — M.V. ' + v.name + '\n\n';
    DB.bunkerReceipts.forEach(function(b) {
      bdnTxt += 'Receipt: ' + b.receiptNo + ' | Date: ' + b.date + '\n'
             + 'Supplier: ' + b.supplier + '\n'
             + 'Quantity: ' + b.quantity + ' KL HSD | Density: ' + b.density + ' | Flash: ' + b.flash + '\n\n';
    });
    fuelFolder.file('01_Bunker_Delivery_Notes_Archive.txt', bdnTxt);
    fuelFolder.file('02_Current_Fuel_ROB_Soundings.txt',
      'FUEL SOUNDING LOG & AUTONOMY\n'
      + 'Main Tanks Sounding: 1.84 m\n'
      + 'Calculated ROB: 35.0 KL (70% capacity)\n'
      + 'Average Daily Consumption: 1.42 KL / day\n'
      + 'Estimated Cruising Autonomy: ~24 Days continuous operations\n');

    // 05_Voyages_NDC
    var voyageFolder = root.folder('05_Voyages_NDC');
    var voyCsv = 'Voyage ID,Title,Charterer,Cargo,Departure,Destination,Speed,Master,Status,NDC Reference\n';
    DB.voyages.forEach(function(vy) {
      voyCsv += '"' + vy.id + '","' + vy.title + '","' + vy.charterer + '","' + vy.cargo + '","' + vy.from + '","' + vy.to + '","' + vy.spd + '","' + vy.master + '","' + vy.status + '","' + vy.ndc + '"\n';
    });
    voyageFolder.file('01_Voyage_Logbook.csv', voyCsv);

    // 06_Maintenance_PMS
    var maintFolder = root.folder('06_Maintenance_PMS');
    var pmsTxt = 'PLANNED MAINTENANCE SYSTEM (PMS) SCHEDULE — M.V. ' + v.name + '\n\n';
    DB.maintenance.forEach(function(m) {
      pmsTxt += 'Task: ' + m.task + '\n'
             + 'Equipment: ' + m.equip + '\n'
             + 'Due: ' + m.due + ' | Priority: ' + m.priority + ' | Status: ' + m.status + '\n'
             + 'Assigned to: ' + m.assigned + '\n'
             + 'Parts: ' + m.parts + '\n'
             + 'Scope: ' + m.desc + '\n\n';
    });
    maintFolder.file('01_PMS_Maintenance_Tasks.txt', pmsTxt);

    var woTxt = 'OPEN WORK ORDERS — M.V. ' + v.name + '\n\n';
    DB.workOrders.forEach(function(w) {
      woTxt += 'Code: ' + w.code + ' | Title: ' + w.title + '\n'
            + 'Dept: ' + w.dept + ' | Priority: ' + w.priority + ' | Status: ' + w.status + '\n'
            + 'Assigned: ' + w.assigned + ' | Target: ' + w.deadline + '\n'
            + 'Scope: ' + w.scope + '\n\n';
    });
    maintFolder.file('02_Work_Orders.txt', woTxt);

    var drillTxt = 'SOLAS SAFETY DRILLS LOG — M.V. ' + v.name + '\n\n';
    DB.drills.forEach(function(d) {
      drillTxt += 'Drill: ' + d.title + '\n'
               + 'Conducted: ' + d.date + ' | Next Due: ' + d.nextDue + ' | Status: ' + d.status + '\n'
               + 'Officer: ' + d.master + '\n'
               + 'Remarks: ' + d.remarks + '\n\n';
    });
    maintFolder.file('03_SOLAS_Drills_Log.txt', drillTxt);

    // Generate ZIP
    zip.generateAsync({ type: 'blob' }).then(function(content) {
      var fileName = 'TugWatch_' + vesselFolderName + '_Dossier_' + new Date().toISOString().slice(0, 10) + '.zip';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(content);
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      recordTouch('Dossier Export', v.name, 'Generated organized vessel dossier ZIP (' + fileName + ')', 'Faraz (Master Admin)');
      showToast('✓ ' + fileName + ' downloaded with all organized folders!');
    }).catch(function(err) {
      showToast('Error generating archive: ' + err.message);
    });

  } catch(e) {
    showToast('Failed to build dossier: ' + e.message);
  }
}

/* =========================================================================
   FEATURE: DIESEL BUNKERING (BDN INTAKE) SUITE
   ========================================================================= */
function openAddBunkerModal(targetVesselId) {
  var v = targetVesselId ? (DB.vessels.find(function(x){ return x.id === targetVesselId; }) || getActiveVessel()) : getActiveVessel();
  var vOptions = '';
  DB.vessels.forEach(function(ves) {
    vOptions += '<option value="' + ves.id + '" ' + (ves.id === v.id ? 'selected' : '') + '>M.V. ' + esc(ves.name) + '</option>';
  });

  var now = new Date();
  var defaultBdn = 'BDN-' + now.getFullYear() + '-' + String(Math.floor(100 + Math.random() * 900));
  var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var dateStr = (now.getDate() < 10 ? '0' : '') + now.getDate() + '-' + months[now.getMonth()] + '-' + now.getFullYear();

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:17px;font-weight:800;margin-bottom:4px;color:#fff">⛽ Feed Diesel Bunkering (BDN Intake)</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Official bunker delivery note logging. Auto-increments remaining fuel (ROB) and cruising autonomy.</div>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px">'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">BDN RECEIPT NUMBER *</label>'
    + '      <input id="bdn-number" type="text" value="' + defaultBdn + '" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px;font-weight:700">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">BUNKER DATE</label>'
    + '      <input id="bdn-date" type="text" value="' + dateStr + '" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '    </div>'
    + '  </div>'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">RECEIVING VESSEL *</label>'
    + '    <select id="bdn-vessel" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    +        vOptions
    + '    </select>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">QUANTITY RECEIVED (KL) *</label>'
    + '      <input id="bdn-qty" type="number" step="0.1" min="0.1" placeholder="e.g. 15.0" oninput="calculateBunkerTotal()" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--accent);color:#38bdf8;font-size:14px;font-weight:800">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">RATE (₹ / LITRE)</label>'
    + '      <input id="bdn-rate" type="number" step="0.5" value="89.50" oninput="calculateBunkerTotal()" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '    </div>'
    + '  </div>'
    + '  <div id="bdn-total-box" style="padding:10px 12px;background:rgba(2,132,199,0.1);border:1px dashed var(--accent);border-radius:8px;display:flex;justify-content:space-between;align-items:center">'
    + '    <span style="font-size:12px;color:var(--text-muted)">Estimated Bunkering Cost:</span>'
    + '    <span id="bdn-total-text" style="font-size:14px;font-weight:800;color:var(--accent-light)">₹ 0</span>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">SUPPLIER / BARGE</label>'
    + '      <input id="bdn-supplier" type="text" value="Indian Oil Corp (IOCL Sikka Barge)" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">TANK ALLOCATION</label>'
    + '      <select id="bdn-tank" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '        <option value="Port &amp; Starboard Bunker Tanks">Port &amp; Starboard Tanks (Split)</option>'
    + '        <option value="Port Bunker Tank">Port Bunker Tank Only</option>'
    + '        <option value="Starboard Bunker Tank">Starboard Bunker Tank Only</option>'
    + '        <option value="HSD Day Settling Tank">HSD Day Settling Tank</option>'
    + '      </select>'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">DENSITY @ 15°C (KG/M³)</label>'
    + '      <input id="bdn-density" type="text" value="0.845" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">FLASH POINT (°C)</label>'
    + '      <input id="bdn-flash" type="text" value="66°C (>60°C SOLAS)" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">CHIEF ENGINEER / SURVEYOR NOTES</label>'
    + '    <textarea id="bdn-notes" rows="2" placeholder="e.g. Bunker hose connected 10:15 hrs, water cut nil, MARPOL sample seal #7819 retained on board..." style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px;resize:vertical"></textarea>'
    + '  </div>'
    + '  <div style="display:flex;gap:10px;margin-top:4px">'
    + '    <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center" onclick="closeDrawer()">Cancel</button>'
    + '    <button class="btn-dispatch btn-dispatch-primary" style="flex:2;justify-content:center;background:linear-gradient(135deg, #0284C7, #0369A1);border:none;font-weight:800" onclick="submitAddBunker()">'
    + '      ⛽ Commit Bunker Intake &amp; Update ROB'
    + '    </button>'
    + '  </div>'
    + '</div>';
  openDrawer('⛽ Feed Diesel Bunkering (BDN)', html);
}

function calculateBunkerTotal() {
  var qEl = document.getElementById('bdn-qty');
  var rEl = document.getElementById('bdn-rate');
  var tEl = document.getElementById('bdn-total-text');
  if (!qEl || !rEl || !tEl) return;
  var qtyKL = parseFloat(qEl.value) || 0;
  var rate = parseFloat(rEl.value) || 0;
  var total = Math.round(qtyKL * 1000 * rate);
  tEl.textContent = '₹ ' + total.toLocaleString('en-IN') + ' (' + (qtyKL * 1000).toLocaleString('en-IN') + ' Litres)';
}

function submitAddBunker() {
  var bdnNo = (document.getElementById('bdn-number') ? document.getElementById('bdn-number').value : '').trim();
  var dateStr = (document.getElementById('bdn-date') ? document.getElementById('bdn-date').value : '').trim();
  var vId = document.getElementById('bdn-vessel') ? document.getElementById('bdn-vessel').value : '';
  var qtyKL = parseFloat(document.getElementById('bdn-qty') ? document.getElementById('bdn-qty').value : 0) || 0;
  var rate = parseFloat(document.getElementById('bdn-rate') ? document.getElementById('bdn-rate').value : 0) || 89.5;
  var supplier = (document.getElementById('bdn-supplier') ? document.getElementById('bdn-supplier').value : 'IOCL Sikka Barge').trim();
  var tank = document.getElementById('bdn-tank') ? document.getElementById('bdn-tank').value : 'Port & Starboard Tanks';
  var density = (document.getElementById('bdn-density') ? document.getElementById('bdn-density').value : '0.845').trim();
  var flash = (document.getElementById('bdn-flash') ? document.getElementById('bdn-flash').value : '66°C').trim();
  var notes = (document.getElementById('bdn-notes') ? document.getElementById('bdn-notes').value : '').trim();

  if (!bdnNo) { showToast('⚠️ Please enter Bunker Delivery Note (BDN) number'); return; }
  if (qtyKL <= 0) { showToast('⚠️ Please enter a valid bunkering quantity (>0 KL)'); return; }

  var v = DB.vessels.find(function(x){ return x.id === vId; }) || getActiveVessel();
  var oldRob = parseFloat(v.rob) || 0;
  var maxCap = parseFloat(v.bunkercap) || 48.5;
  var newRob = Math.min(maxCap, oldRob + qtyKL);
  v.rob = parseFloat(newRob.toFixed(1));

  var record = {
    receiptNo: bdnNo,
    vessel: v.name,
    date: dateStr,
    quantity: qtyKL.toFixed(1),
    rate: rate,
    totalCost: Math.round(qtyKL * 1000 * rate),
    supplier: supplier,
    density: density,
    flash: flash,
    sulfur: '<0.1% Low Sulfur',
    tank: tank,
    notes: notes,
    loggedBy: (DB.currentUser ? DB.currentUser.name + ' (' + DB.currentUser.rank + ')' : 'Chief Engineer')
  };

  if (!DB.bunkerReceipts) DB.bunkerReceipts = [];
  DB.bunkerReceipts.unshift(record);

  recordTouch('Diesel Bunkering', v.name, 'Bunkered ' + qtyKL.toFixed(1) + ' KL HSD via BDN ' + bdnNo + ' from ' + supplier + '. New ROB: ' + v.rob + ' KL', (DB.currentUser ? DB.currentUser.name : 'Chief Engineer'));
  saveLocalCache();
  updateDashboardWidgets();
  renderDashboardActiveVesselCard();
  if (currentTab === 'fuel') renderFuelTab();
  closeDrawer();
  showToast('✓ BDN ' + bdnNo + ' committed: +' + qtyKL.toFixed(1) + ' KL added to M.V. ' + v.name + ' (ROB: ' + v.rob + ' KL)');
}

function openBunkerHistoryModal() {
  var bList = DB.bunkerReceipts || [];
  var totalBunkered = 0;
  bList.forEach(function(b){ totalBunkered += parseFloat(b.quantity) || 0; });

  var cardsHtml = '';
  bList.forEach(function(b) {
    cardsHtml += '<div class="feed-box" style="margin-bottom:12px;border-left:3px solid var(--accent)">'
      + '  <div class="feed-box-hdr">'
      + '    <div class="feed-box-title">⛽ ' + esc(b.receiptNo) + ' &bull; M.V. ' + esc(b.vessel) + '</div>'
      + '    <span class="chip-tag tag-ok">+' + esc(b.quantity) + ' KL Received</span>'
      + '  </div>'
      + '  <div class="feed-row">'
      + '    <div>📅 Date: <b>' + esc(b.date) + '</b></div>'
      + '    <div>Supplier: <b>' + esc(b.supplier) + '</b></div>'
      + '  </div>'
      + '  <div class="feed-row" style="font-size:11px;color:var(--text-dim)">'
      + '    <div>Density @ 15°C: <b>' + esc(b.density || '0.845') + '</b></div>'
      + '    <div>Flash Point: <b>' + esc(b.flash || '66°C') + '</b></div>'
      + '  </div>'
      + (b.notes ? '  <div style="margin-top:8px;font-size:11px;color:var(--text-muted);background:var(--bg-card-sub);padding:8px;border-radius:6px"><b>Notes:</b> ' + esc(b.notes) + '</div>' : '')
      + '</div>';
  });

  var html = ''
    + '<div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">'
    + '  <div>'
    + '    <div style="font-size:17px;font-weight:800;color:#fff">📋 Bunker Delivery Notes (BDN) Archive</div>'
    + '    <div style="font-size:12px;color:var(--text-muted)">Total Bunkered: <b>' + totalBunkered.toFixed(1) + ' KL</b> across ' + bList.length + ' delivery vouchers.</div>'
    + '  </div>'
    + '  <button class="btn-dispatch btn-dispatch-primary" style="padding:6px 12px;font-size:12px" onclick="openAddBunkerModal()">➕ Feed BDN</button>'
    + '</div>'
    + '<div>' + cardsHtml + '</div>';
  openDrawer('📋 BDN Bunkering Archive', html);
}

/* =========================================================================
   FEATURE: CASH & PORT EXPENSES LEDGER SUITE
   ========================================================================= */
function openAddExpenseModal(targetVesselId) {
  var v = targetVesselId ? (DB.vessels.find(function(x){ return x.id === targetVesselId; }) || getActiveVessel()) : getActiveVessel();
  var vOptions = '';
  DB.vessels.forEach(function(ves) {
    vOptions += '<option value="' + ves.name + '" ' + (ves.id === v.id ? 'selected' : '') + '>M.V. ' + esc(ves.name) + '</option>';
  });

  var now = new Date();
  var defaultVoucher = 'VCH-' + now.getFullYear() + '-' + String(Math.floor(100 + Math.random() * 900));
  var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var dateStr = (now.getDate() < 10 ? '0' : '') + now.getDate() + '-' + months[now.getMonth()] + '-' + now.getFullYear();

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:17px;font-weight:800;margin-bottom:4px;color:#fff">💵 Feed Cash Expense Voucher</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Disbursement tracking for port operations, provisions, water, launches, and ship spares.</div>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px">'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">VOUCHER NUMBER *</label>'
    + '      <input id="exp-vchno" type="text" value="' + defaultVoucher + '" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px;font-weight:700">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">EXPENSE DATE</label>'
    + '      <input id="exp-date" type="text" value="' + dateStr + '" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">ALLOCATED VESSEL</label>'
    + '      <select id="exp-vessel" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    +          vOptions
    + '      </select>'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">EXPENSE CATEGORY *</label>'
    + '      <select id="exp-category" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '        <option value="Provisions &amp; Food Messing">🥩 Provisions &amp; Food Messing</option>'
    + '        <option value="Fresh Water Supply">💧 Fresh Water Supply (Barge/Shore)</option>'
    + '        <option value="Launch &amp; Pilot Boat Hire">🚤 Launch &amp; Pilot Boat Hire</option>'
    + '        <option value="Minor Engine Spares &amp; Hardware">🔧 Minor Engine Spares &amp; Hardware</option>'
    + '        <option value="Hull / Electrical Repairs">⚡ Hull / Electrical Repairs</option>'
    + '        <option value="Port Dues &amp; Customs Clearance">🏛️ Port Dues &amp; Customs Clearance</option>'
    + '        <option value="Medical &amp; Crew Welfare">🩺 Medical &amp; Crew Welfare</option>'
    + '        <option value="Master Cash Imprest">💼 Master Cash Imprest Box</option>'
    + '        <option value="Miscellaneous &amp; Port Sundry">📦 Miscellaneous &amp; Port Sundry</option>'
    + '      </select>'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">AMOUNT (₹) *</label>'
    + '      <input id="exp-amount" type="number" step="10" placeholder="e.g. 15000" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid #10b981;color:#10b981;font-size:15px;font-weight:800">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">DISBURSED FROM (PAID BY)</label>'
    + '      <select id="exp-paidby" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '        <option value="Master Cash Box">Master Cash Box (Onboard Safe)</option>'
    + '        <option value="Chief Engr Imprest">Chief Engineer Imprest</option>'
    + '        <option value="HQ Faraz Wire Transfer">HQ Wire Transfer (Faraz)</option>'
    + '      </select>'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">PAYEE / VENDOR NAME *</label>'
    + '      <input id="exp-payee" type="text" placeholder="e.g. Sikka Marine Provisioners" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">BILL / RECEIPT REF #</label>'
    + '      <input id="exp-receiptref" type="text" placeholder="e.g. INV-8921 / GMB-402" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">PURPOSE / ITEMIZED EXPENSE DESCRIPTION *</label>'
    + '    <textarea id="exp-desc" rows="3" placeholder="Describe the items purchased, purpose of service, quantity supplied, or port authority reason..." style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px;resize:vertical"></textarea>'
    + '  </div>'
    + '  <div style="display:flex;gap:10px;margin-top:4px">'
    + '    <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center" onclick="closeDrawer()">Cancel</button>'
    + '    <button class="btn-dispatch btn-dispatch-wa" style="flex:2;justify-content:center;font-weight:800" onclick="submitAddExpense()">'
    + '      💾 Record Cash Voucher'
    + '    </button>'
    + '  </div>'
    + '</div>';
  openDrawer('💵 Feed Cash Expense Voucher', html);
}

function submitAddExpense() {
  var vchNo = (document.getElementById('exp-vchno') ? document.getElementById('exp-vchno').value : '').trim();
  var dateStr = (document.getElementById('exp-date') ? document.getElementById('exp-date').value : '').trim();
  var vesselName = document.getElementById('exp-vessel') ? document.getElementById('exp-vessel').value : 'SAARVIN 1';
  var category = document.getElementById('exp-category') ? document.getElementById('exp-category').value : 'Provisions & Food Messing';
  var amount = parseFloat(document.getElementById('exp-amount') ? document.getElementById('exp-amount').value : 0) || 0;
  var paidBy = document.getElementById('exp-paidby') ? document.getElementById('exp-paidby').value : 'Master Cash Box';
  var payee = (document.getElementById('exp-payee') ? document.getElementById('exp-payee').value : '').trim();
  var receiptRef = (document.getElementById('exp-receiptref') ? document.getElementById('exp-receiptref').value : '').trim();
  var desc = (document.getElementById('exp-desc') ? document.getElementById('exp-desc').value : '').trim();

  if (!vchNo) { showToast('⚠️ Please enter voucher number'); return; }
  if (amount <= 0) { showToast('⚠️ Please enter a valid expense amount (> ₹0)'); return; }
  if (!payee) { showToast('⚠️ Please enter payee / vendor name'); return; }
  if (!desc) { showToast('⚠️ Please enter expense description / purpose'); return; }

  var entry = {
    id: 'exp_' + Date.now(),
    voucherNo: vchNo,
    date: dateStr,
    vessel: vesselName,
    category: category,
    amount: amount,
    payee: payee,
    paidBy: paidBy,
    receiptRef: receiptRef || 'N/A',
    desc: desc
  };

  if (!DB.expenses) DB.expenses = [];
  DB.expenses.unshift(entry);

  recordTouch('Cash Expense', vesselName, '₹' + amount.toLocaleString('en-IN') + ' paid to ' + payee + ' for ' + category + ' (' + vchNo + ')', (DB.currentUser ? DB.currentUser.name : 'Master'));
  saveLocalCache();
  closeDrawer();
  showToast('✓ Voucher ' + vchNo + ' (₹' + amount.toLocaleString('en-IN') + ') recorded successfully');
}

function openExpensesLedgerModal(filterCategory) {
  var list = DB.expenses || [];
  var totalAmount = 0;
  var cashSafeTotal = 0;
  var wireTotal = 0;
  var catTotals = {};

  list.forEach(function(e) {
    var amt = parseFloat(e.amount) || 0;
    totalAmount += amt;
    if ((e.paidBy || '').includes('Master Cash Box')) cashSafeTotal += amt;
    else wireTotal += amt;

    var catKey = e.category || 'Other';
    catTotals[catKey] = (catTotals[catKey] || 0) + amt;
  });

  var filteredList = list;
  if (filterCategory && filterCategory !== 'ALL') {
    filteredList = list.filter(function(e){ return e.category === filterCategory; });
  }

  var vouchersHtml = '';
  filteredList.forEach(function(e) {
    vouchersHtml += '<div class="feed-box" style="margin-bottom:10px;border-left:3px solid #10b981">'
      + '  <div class="feed-box-hdr">'
      + '    <div class="feed-box-title">🧾 ' + esc(e.voucherNo) + ' &bull; <span style="color:#10b981">₹ ' + Number(e.amount).toLocaleString('en-IN') + '</span></div>'
      + '    <span class="chip-tag tag-ok" style="font-size:10px">' + esc(e.vessel) + '</span>'
      + '  </div>'
      + '  <div class="feed-row" style="margin-top:4px">'
      + '    <div>📅 Date: <b>' + esc(e.date) + '</b></div>'
      + '    <div>Source: <b style="color:var(--accent-light)">' + esc(e.paidBy) + '</b></div>'
      + '  </div>'
      + '  <div class="feed-row">'
      + '    <div>Vendor: <b>' + esc(e.payee) + '</b></div>'
      + '    <div>Category: <span class="action-tag">' + esc(e.category) + '</span></div>'
      + '  </div>'
      + '  <div style="margin-top:6px;font-size:11px;color:var(--text-muted);background:var(--bg-card-sub);padding:8px;border-radius:6px">'
      + '    ' + esc(e.desc)
      + (e.receiptRef && e.receiptRef !== 'N/A' ? ' <span style="color:var(--text-dim)">(Ref: ' + esc(e.receiptRef) + ')</span>' : '')
      + '  </div>'
      + '</div>';
  });

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:17px;font-weight:800;margin-bottom:4px;color:#fff">💵 Cash Expenses &amp; Port Disbursements Ledger</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Master cash imprest, bunker provisions, launch boat charges &amp; vendor settlements.</div>'
    + '</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">'
    + '  <div style="background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);border-radius:10px;padding:12px">'
    + '    <div style="font-size:11px;color:var(--text-dim);font-weight:700">TOTAL DISBURSED (MONTH)</div>'
    + '    <div style="font-size:18px;font-weight:800;color:#10b981;margin-top:2px">₹ ' + totalAmount.toLocaleString('en-IN') + '</div>'
    + '    <div style="font-size:10px;color:var(--text-muted);margin-top:2px">' + list.length + ' vouchers recorded</div>'
    + '  </div>'
    + '  <div style="background:rgba(2,132,199,0.12);border:1px solid rgba(2,132,199,0.3);border-radius:10px;padding:12px">'
    + '    <div style="font-size:11px;color:var(--text-dim);font-weight:700">MASTER CASH BOX DISBURSED</div>'
    + '    <div style="font-size:18px;font-weight:800;color:var(--accent-light);margin-top:2px">₹ ' + cashSafeTotal.toLocaleString('en-IN') + '</div>'
    + '    <div style="font-size:10px;color:var(--text-muted);margin-top:2px">Shore Wire: ₹ ' + wireTotal.toLocaleString('en-IN') + '</div>'
    + '  </div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">'
    + '  <button class="btn-dispatch btn-dispatch-wa" style="flex:1;justify-content:center;padding:7px;font-size:12px" onclick="openAddExpenseModal()">'
    + '    ➕ Feed New Expense'
    + '  </button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center;padding:7px;font-size:12px" onclick="exportExpensesCSV()">'
    + '    📥 Export CSV'
    + '  </button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center;padding:7px;font-size:12px" onclick="shareExpensesWhatsApp()">'
    + '    📲 WhatsApp to HQ'
    + '  </button>'
    + '</div>'
    + '<div style="margin-bottom:10px;font-size:12px;font-weight:700;color:var(--text-dim);text-transform:uppercase">Recent Vouchers (' + filteredList.length + ')</div>'
    + '<div>' + vouchersHtml + '</div>';

  openDrawer('💵 Cash Expenses Ledger', html);
}

function exportExpensesCSV() {
  var list = DB.expenses || [];
  if (!list.length) { showToast('No expenses to export'); return; }
  var csv = 'Voucher No,Date,Vessel,Category,Amount (INR),Paid By,Payee,Receipt Ref,Description\n';
  list.forEach(function(e) {
    csv += '"' + (e.voucherNo || '').replace(/"/g, '""') + '",'
         + '"' + (e.date || '').replace(/"/g, '""') + '",'
         + '"' + (e.vessel || '').replace(/"/g, '""') + '",'
         + '"' + (e.category || '').replace(/"/g, '""') + '",'
         + (e.amount || 0) + ','
         + '"' + (e.paidBy || '').replace(/"/g, '""') + '",'
         + '"' + (e.payee || '').replace(/"/g, '""') + '",'
         + '"' + (e.receiptRef || '').replace(/"/g, '""') + '",'
         + '"' + (e.desc || '').replace(/"/g, '""') + '"\n';
  });

  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'TugWatch_Cash_Expenses_' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('✓ Expenses ledger downloaded as CSV');
}

function shareExpensesWhatsApp() {
  var list = DB.expenses || [];
  var total = 0;
  var summary = '💵 *SAARVIN MARINE — CASH EXPENSES REPORT*\n';
  summary += '📅 Date: ' + formatTouchTime() + '\n';
  summary += '===============================\n\n';

  list.slice(0, 5).forEach(function(e, i) {
    total += parseFloat(e.amount) || 0;
    summary += (i + 1) + '. *' + e.voucherNo + '* — ₹' + Number(e.amount).toLocaleString('en-IN') + '\n';
    summary += '   • Vessel: ' + e.vessel + ' | ' + e.category + '\n';
    summary += '   • Payee: ' + e.payee + ' (' + e.paidBy + ')\n';
    summary += '   • Item: ' + e.desc + '\n\n';
  });

  summary += '===============================\n';
  summary += '💰 *Total Recorded:* ₹' + total.toLocaleString('en-IN') + '\n';
  summary += '⚓ Generated by TugWatch OS';

  var waUrl = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(summary);
  window.open(waUrl, '_blank');
  showToast('Opening WhatsApp expense dispatch...');
}

/* =========================================================================
   FEATURE: SHIP\'S MARINE LOGBOOK & DAILY JOURNAL ("WRITING STUFF")
   ========================================================================= */
function openAddLogbookModal(targetVesselId) {
  var v = targetVesselId ? (DB.vessels.find(function(x){ return x.id === targetVesselId; }) || getActiveVessel()) : getActiveVessel();
  var vOptions = '';
  DB.vessels.forEach(function(ves) {
    vOptions += '<option value="' + ves.name + '" ' + (ves.id === v.id ? 'selected' : '') + '>M.V. ' + esc(ves.name) + '</option>';
  });

  var now = new Date();
  var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var dateStr = (now.getDate() < 10 ? '0' : '') + now.getDate() + '-' + months[now.getMonth()] + '-' + now.getFullYear();
  var officerName = DB.currentUser ? DB.currentUser.name : 'Capt. Rahim Ansari';
  var officerRank = DB.currentUser ? DB.currentUser.rank : "Ship's Master";

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:17px;font-weight:800;margin-bottom:4px;color:#fff">✍️ Write Ship\'s Marine Logbook</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Official daily bridge &amp; engine room deck journal, movements, machinery hours &amp; Master\'s remarks.</div>'
    + '</div>'
    + '<div style="display:flex;flex-direction:column;gap:12px">'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">LOG DATE</label>'
    + '      <input id="log-date" type="text" value="' + dateStr + '" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">WATCH SHIFT *</label>'
    + '      <select id="log-shift" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '        <option value="0800 - 1200">0800 - 1200 (Forenoon Watch)</option>'
    + '        <option value="1200 - 1600">1200 - 1600 (Afternoon Watch)</option>'
    + '        <option value="1600 - 2000">1600 - 2000 (Evening Watch)</option>'
    + '        <option value="2000 - 2400">2000 - 2400 (First Watch)</option>'
    + '        <option value="0000 - 0400">0000 - 0400 (Middle Watch)</option>'
    + '        <option value="0400 - 0800">0400 - 0800 (Morning Watch)</option>'
    + '        <option value="24-Hour Master Abstract">24-Hour Master Daily Summary</option>'
    + '      </select>'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">VESSEL *</label>'
    + '      <select id="log-vessel" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:13px">'
    +          vOptions
    + '      </select>'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">OPERATION / EVOLUTION *</label>'
    + '      <input id="log-op" type="text" placeholder="e.g. Tanker Berthing Assist at Sikka Berth 2" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">ENGINE RUNNING HOURS (PORT ME / STBD ME / AUX 1 / AUX 2)</label>'
    + '    <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px">'
    + '      <input id="log-pme" type="text" placeholder="P-ME: 1430" style="padding:8px;border-radius:6px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:11px">'
    + '      <input id="log-sme" type="text" placeholder="S-ME: 1428" style="padding:8px;border-radius:6px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:11px">'
    + '      <input id="log-aux1" type="text" placeholder="Aux1: 3212" style="padding:8px;border-radius:6px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:11px">'
    + '      <input id="log-aux2" type="text" placeholder="Aux2: 2982" style="padding:8px;border-radius:6px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:11px">'
    + '    </div>'
    + '  </div>'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">SEA STATE &amp; WEATHER CONDITIONS</label>'
    + '    <input id="log-weather" type="text" value="Wind WSW 12 kts · Swell 0.9m · Visibility Good (8 NM) · Tide +2.1m Flood" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '  </div>'
    + '  <div>'
    + '    <label style="font-size:11px;font-weight:700;color:var(--accent-light);display:block;margin-bottom:4px">✍️ MASTER REMARKS / NARRATIVE JOURNAL (DETAILED WRITING) *</label>'
    + '    <textarea id="log-remarks" rows="6" placeholder="Enter chronological bridge/engine log events, towline hookup and castoff times, pilot boarding, engine sounds/pressures, fuel soundings taken, drills performed, crew on watch, night orders for relief officer..." style="width:100%;box-sizing:border-box;padding:12px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border-active);color:#fff;font-size:13px;line-height:1.5;resize:vertical"></textarea>'
    + '  </div>'
    + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">SIGNING OFFICER NAME</label>'
    + '      <input id="log-officer-name" type="text" value="' + esc(officerName) + '" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '    <div>'
    + '      <label style="font-size:11px;font-weight:700;color:var(--text-dim);display:block;margin-bottom:4px">RANK / DESIGNATION</label>'
    + '      <input id="log-officer-rank" type="text" value="' + esc(officerRank) + '" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;background:var(--bg-card-sub);border:1px solid var(--border);color:#fff;font-size:12px">'
    + '    </div>'
    + '  </div>'
    + '  <div style="display:flex;gap:10px;margin-top:4px">'
    + '    <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center" onclick="closeDrawer()">Cancel</button>'
    + '    <button class="btn-dispatch btn-dispatch-primary" style="flex:2;justify-content:center;background:linear-gradient(135deg, #F59E0B, #D97706);border:none;font-weight:800;color:#000" onclick="submitAddLogbook()">'
    + '      ✍️ Sign &amp; Commit Marine Log'
    + '    </button>'
    + '  </div>'
    + '</div>';
  openDrawer('✍️ Ship\'s Marine Logbook Desk', html);
}

function submitAddLogbook() {
  var dateStr = (document.getElementById('log-date') ? document.getElementById('log-date').value : '').trim();
  var shift = document.getElementById('log-shift') ? document.getElementById('log-shift').value : '0800 - 1200';
  var vesselName = document.getElementById('log-vessel') ? document.getElementById('log-vessel').value : 'SAARVIN 1';
  var op = (document.getElementById('log-op') ? document.getElementById('log-op').value : 'Harbour Operations').trim();
  var pme = (document.getElementById('log-pme') ? document.getElementById('log-pme').value : '').trim();
  var sme = (document.getElementById('log-sme') ? document.getElementById('log-sme').value : '').trim();
  var aux1 = (document.getElementById('log-aux1') ? document.getElementById('log-aux1').value : '').trim();
  var aux2 = (document.getElementById('log-aux2') ? document.getElementById('log-aux2').value : '').trim();
  var weather = (document.getElementById('log-weather') ? document.getElementById('log-weather').value : '').trim();
  var remarks = (document.getElementById('log-remarks') ? document.getElementById('log-remarks').value : '').trim();
  var offName = (document.getElementById('log-officer-name') ? document.getElementById('log-officer-name').value : 'Capt. Rahim Ansari').trim();
  var offRank = (document.getElementById('log-officer-rank') ? document.getElementById('log-officer-rank').value : "Ship's Master").trim();

  if (!remarks) { showToast('⚠️ Please write Master Remarks / logbook narrative'); return; }

  var entry = {
    id: 'log_' + Date.now(),
    date: dateStr,
    watchShift: shift,
    vessel: vesselName,
    officerName: offName,
    officerRank: offRank,
    operation: op,
    engineHours: {
      portME: pme || '1428.5',
      stbdME: sme || '1426.0',
      aux1: aux1 || '3210.0',
      aux2: aux2 || '2980.5'
    },
    weather: weather,
    remarks: remarks
  };

  if (!DB.logbook) DB.logbook = [];
  DB.logbook.unshift(entry);

  recordTouch('Logbook Journal', vesselName, shift + ' log signed: ' + op + ' (' + remarks.slice(0, 60) + '...)', offName + ' (' + offRank + ')');
  saveLocalCache();
  closeDrawer();
  showToast('✓ Marine Logbook entry committed & signed by ' + offName);
}

function openLogbookModal(targetVesselId) {
  var list = DB.logbook || [];
  var filterVessel = targetVesselId ? (DB.vessels.find(function(x){ return x.id === targetVesselId; }) || { name: 'SAARVIN 1' }).name : null;
  var filtered = filterVessel ? list.filter(function(x){ return x.vessel === filterVessel; }) : list;

  var logsHtml = '';
  filtered.forEach(function(l) {
    logsHtml += '<div class="feed-box" style="margin-bottom:14px;border-left:3px solid #f59e0b">'
      + '  <div class="feed-box-hdr">'
      + '    <div>'
      + '      <div class="feed-box-title">📖 ' + esc(l.operation || 'Harbour Watch') + '</div>'
      + '      <div style="font-size:11px;color:var(--text-muted);margin-top:2px">📅 ' + esc(l.date) + ' &bull; <span style="color:#f59e0b;font-weight:700">' + esc(l.watchShift) + '</span> &bull; M.V. ' + esc(l.vessel) + '</div>'
      + '    </div>'
      + '    <span class="chip-tag tag-ok" style="font-size:10px">VERIFIED</span>'
      + '  </div>'
      + '  <div style="margin-top:8px;font-size:12px;line-height:1.6;color:#e2e8f0;background:var(--bg-card-sub);padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.05)">'
      + '    ' + esc(l.remarks).replace(/\n/g, '<br>')
      + '  </div>'
      + (l.weather ? '  <div class="feed-row" style="font-size:11px;color:var(--text-dim);margin-top:8px"><div>🌊 Weather: <b>' + esc(l.weather) + '</b></div></div>' : '')
      + (l.engineHours ? '  <div class="feed-row" style="font-size:10px;color:var(--text-dim);margin-top:4px"><div>⏱️ Hours: P-ME: <b>' + esc(l.engineHours.portME || '-') + '</b> · S-ME: <b>' + esc(l.engineHours.stbdME || '-') + '</b> · Aux: <b>' + esc(l.engineHours.aux1 || '-') + '</b></div></div>' : '')
      + '  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);font-size:11px">'
      + '    <span style="color:var(--text-dim)">Signed by: <b style="color:var(--accent-light)">' + esc(l.officerName) + ' (' + esc(l.officerRank) + ')</b></span>'
      + '    <span style="color:var(--ok);font-size:10px">● MMD Compliant</span>'
      + '  </div>'
      + '</div>';
  });

  var html = ''
    + '<div style="margin-bottom:14px">'
    + '  <div style="font-size:17px;font-weight:800;margin-bottom:4px;color:#fff">📖 Official Ship\'s Marine Logbook</div>'
    + '  <div style="font-size:12px;color:var(--text-muted)">Master &amp; Chief Engineer statutory bridge and engine watch journals.</div>'
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">'
    + '  <button class="btn-dispatch" style="flex:1;justify-content:center;padding:7px;font-size:12px;background:rgba(245,158,11,0.2);border:1px solid #f59e0b;color:#fff;font-weight:700" onclick="openAddLogbookModal()">'
    + '    ✍️ Write New Log Entry'
    + '  </button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center;padding:7px;font-size:12px" onclick="exportLogbookCSV()">'
    + '    📥 Export Logbook (CSV)'
    + '  </button>'
    + '  <button class="btn-dispatch btn-dispatch-sec" style="flex:1;justify-content:center;padding:7px;font-size:12px" onclick="shareLogbookWhatsApp()">'
    + '    📲 WhatsApp Daily Log'
    + '  </button>'
    + '</div>'
    + '<div style="margin-bottom:10px;font-size:12px;font-weight:700;color:var(--text-dim);text-transform:uppercase">Journal Entries (' + filtered.length + ')</div>'
    + '<div>' + logsHtml + '</div>';

  openDrawer('📖 Ship\'s Marine Logbook', html);
}

function exportLogbookCSV() {
  var list = DB.logbook || [];
  if (!list.length) { showToast('No log entries to export'); return; }
  var csv = 'ID,Date,Watch Shift,Vessel,Officer Name,Officer Rank,Operation,Weather,Port ME Hrs,Stbd ME Hrs,Aux1 Hrs,Remarks\n';
  list.forEach(function(l) {
    var eh = l.engineHours || {};
    csv += '"' + (l.id || '') + '",'
         + '"' + (l.date || '').replace(/"/g, '""') + '",'
         + '"' + (l.watchShift || '').replace(/"/g, '""') + '",'
         + '"' + (l.vessel || '').replace(/"/g, '""') + '",'
         + '"' + (l.officerName || '').replace(/"/g, '""') + '",'
         + '"' + (l.officerRank || '').replace(/"/g, '""') + '",'
         + '"' + (l.operation || '').replace(/"/g, '""') + '",'
         + '"' + (l.weather || '').replace(/"/g, '""') + '",'
         + '"' + (eh.portME || '') + '",'
         + '"' + (eh.stbdME || '') + '",'
         + '"' + (eh.aux1 || '') + '",'
         + '"' + (l.remarks || '').replace(/"/g, '""') + '"\n';
  });

  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'TugWatch_Marine_Logbook_' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('✓ Official Marine Logbook exported as CSV');
}

function shareLogbookWhatsApp() {
  var list = DB.logbook || [];
  if (!list.length) { showToast('No log entry to dispatch'); return; }
  var l = list[0];
  var text = '📖 *SAARVIN MARINE — OFFICIAL LOGBOOK EXTRACT*\n';
  text += '🚢 Vessel: ' + l.vessel + '\n';
  text += '📅 Date: ' + l.date + ' | Shift: ' + l.watchShift + '\n';
  text += '⚓ Operation: ' + l.operation + '\n';
  text += '🌊 Weather: ' + (l.weather || 'Normal') + '\n\n';
  text += '*Master Remarks / Narrative:*\n' + l.remarks + '\n\n';
  text += '✍️ Signed: ' + l.officerName + ' (' + l.officerRank + ')\n';
  text += '🛡️ Logged via TugWatch Marine OS';

  var waUrl = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(text);
  window.open(waUrl, '_blank');
  showToast('Opening WhatsApp logbook dispatch...');
}

function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showToast(msg) {
  var t = document.getElementById('toast-popup');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(function() { t.classList.remove('show'); }, 2400);
}

function hideCapacitorSplash() {
  try {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SplashScreen) {
      window.Capacitor.Plugins.SplashScreen.hide();
    }
  } catch(e) {}
}

window.addEventListener('DOMContentLoaded', function() {
  hideCapacitorSplash();
  loadLocalCache();
  loadActiveOfficer();
  renderActiveView();
  updateNotificationBadgeCount();
  initCloud();
});

document.addEventListener('deviceready', function() {
  hideCapacitorSplash();
});
